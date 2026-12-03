import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Timestamp } from 'firebase-admin/firestore';
import { z } from 'zod';
import { db } from '../firebase.js';
import { ApiError } from '../http.js';
import { suggestSettlements } from '../domain/settlement.js';
import { splitEqual, type Balance, type Share } from '../domain/money.js';
import { readTripActor, requireWritable } from './trip-access.js';

export const paymentLinkInput = z.strictObject({
  fromParticipantId: z.uuid(), toParticipantId: z.uuid(), expenseId: z.uuid().optional(),
  amountMinor: z.int().min(1).max(1_000_000_000_000),
});
const payloadSchema = paymentLinkInput.extend({
  v: z.literal(1), tripId: z.uuid(), creatorUid: z.string().min(1).max(128).regex(/^[^/]+$/),
  receiptId: z.uuid(), expiresAt: z.int().positive(),
});
type Payload = z.infer<typeof payloadSchema>;
const shortTokenPattern = /^[A-Za-z0-9_-]{22}$/;
const shortLinkSchema = z.strictObject({
  schemaVersion: z.literal(1), signedToken: z.string().min(1).max(2048), expiresAt: z.instanceof(Timestamp),
});

export function paymentLinkTokenHash(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

async function resolveToken(token: string): Promise<Payload> {
  if (!shortTokenPattern.test(token)) return decode(token);
  const stored = shortLinkSchema.safeParse((await db().doc('paymentLinkTokens/' + paymentLinkTokenHash(token)).get()).data());
  if (!stored.success || stored.data.expiresAt.toMillis() <= Date.now()) return unavailable();
  return decode(stored.data.signedToken);
}

function unavailable(): never {
  throw new ApiError(404, 'PAYMENT_LINK_UNAVAILABLE', 'Liên kết thanh toán đã hết hạn hoặc không còn sử dụng được.');
}
function signature(body: string) {
  const secret = process.env.CURSOR_SIGNING_SECRET ?? (process.env.FIRESTORE_EMULATOR_HOST && 'sharebill-emulator-only-payment-link-key');
  if (!secret || secret.length < 32) throw new Error('CURSOR_SIGNING_SECRET is required');
  return createHmac('sha256', secret).update('sharebill-payment-link-v1\0' + body).digest();
}
function decode(token: string): Payload {
  if (token.length > 2048 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) return unavailable();
  const [body, mac] = token.split('.');
  const expected = signature(body!), supplied = Buffer.from(mac!, 'base64url');
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return unavailable();
  let raw: unknown;
  try { raw = JSON.parse(Buffer.from(body!, 'base64url').toString('utf8')); }
  catch { return unavailable(); }
  const result = payloadSchema.safeParse(raw);
  if (!result.success || result.data.expiresAt <= Date.now()) return unavailable();
  return result.data;
}

async function readPayment(tx: FirebaseFirestore.Transaction, input: Omit<Payload, 'v' | 'receiptId' | 'expiresAt'>) {
  const tripRef = db().doc('trips/' + input.tripId);
  const { trip } = await readTripActor(tx, tripRef, input.creatorUid);
  const [from, to, balances, pending, expense] = await Promise.all([
    tx.get(tripRef.collection('participants').doc(input.fromParticipantId)),
    tx.get(tripRef.collection('participants').doc(input.toParticipantId)),
    tx.get(tripRef.collection('balances')),
    tx.get(tripRef.collection('settlements').where('status', '==', 'pending')),
    input.expenseId ? tx.get(tripRef.collection('expenses').doc(input.expenseId)) : undefined,
  ]);
  if (!from.exists || !to.exists || from.id === to.id || !to.get('linkedUid') ||
      from.get('status') !== 'active' || to.get('status') !== 'active' || trip.get('moderationStatus') !== 'normal') return unavailable();
  const access = await Promise.all([from, to].filter(person => person.get('linkedUid')).flatMap(person => [
    tx.get(tripRef.collection('memberships').doc(person.get('linkedUid'))),
    tx.get(db().doc('users/' + person.get('linkedUid'))),
  ]));
  if (access.some(document => document.get('status') !== 'active')) return unavailable();
  const lines = balances.docs.map(row => row.data() as Balance);
  const owed = Math.max(0, -(lines.find(line => line.participantId === from.id)?.netMinor ?? 0));
  const receiving = Math.max(0, lines.find(line => line.participantId === to.id)?.netMinor ?? 0);
  let requested = suggestSettlements(lines).find(item => item.fromParticipantId === from.id && item.toParticipantId === to.id)?.amountMinor ?? 0;
  if (expense) {
    if (!expense.exists || expense.get('status') !== 'active' || expense.get('payerParticipantId') !== to.id) return unavailable();
    const shares: Share[] = trip.get('sharingMode') === 'group-equal' && expense.get('sharingScope') !== 'selected'
      ? splitEqual(expense.get('amountMinor'), trip.get('equalParticipantIds')) : expense.get('shares');
    requested = shares.find(share => share.participantId === from.id)?.amountMinor ?? 0;
  }
  const pendingPayment = pending.docs.find(row => row.get('fromParticipantId') === from.id && row.get('toParticipantId') === to.id);
  return { trip, from, to, requested, remaining: Math.min(owed, receiving), pendingPayment, expense };
}

export async function createPaymentLink(tripId: string, uid: string, input: z.infer<typeof paymentLinkInput>) {
  const payload = await db().runTransaction(async tx => {
    const current = await readPayment(tx, { ...input, tripId, creatorUid: uid });
    requireWritable(current.trip);
    if (current.pendingPayment) throw new ApiError(409, 'PAYMENT_ALREADY_PENDING', 'Cặp này đang có khoản chuyển chờ xác nhận.');
    if (current.requested !== input.amountMinor) throw new ApiError(409, 'LEDGER_CHANGED', 'Số tiền đã thay đổi. Tải lại để tạo QR mới.');
    const receiptId = current.to.get('paymentQrReceiptId');
    if (!receiptId) throw new ApiError(409, 'PAYMENT_QR_MISSING', 'Người nhận chưa thêm QR ngân hàng.');
    return payloadSchema.parse({ ...input, v: 1, tripId, creatorUid: uid, receiptId, expiresAt: Date.now() + 7 * 86400_000 });
  }, { readOnly: true });
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const token = body + '.' + signature(body).toString('base64url');
  const shortToken = randomBytes(16).toString('base64url');
  await db().doc('paymentLinkTokens/' + paymentLinkTokenHash(shortToken)).create(shortLinkSchema.parse({
    schemaVersion: 1, signedToken: token, expiresAt: Timestamp.fromMillis(payload.expiresAt),
  }));
  return { token, shortToken, expiresAt: new Date(payload.expiresAt).toISOString() };
}

export async function previewPaymentLink(token: string) {
  const payload = await resolveToken(token);
  return db().runTransaction(async tx => {
    const current = await readPayment(tx, payload);
    if (current.to.get('paymentQrReceiptId') !== payload.receiptId) return unavailable();
    const amountMinor = Math.min(payload.amountMinor, payload.expenseId ? current.requested : payload.amountMinor, current.remaining);
    const status = current.pendingPayment ? 'pending' : amountMinor <= 0 || current.trip.get('status') === 'archived' ? 'settled' : 'payable';
    return { tripId: payload.tripId, group: current.trip.get('name') as string,
      from: { id: current.from.id, name: current.from.get('displayName') as string },
      to: { id: current.to.id, name: current.to.get('displayName') as string },
      amountMinor: status === 'pending' ? current.pendingPayment!.get('amountMinor') as number : amountMinor,
      originalAmountMinor: payload.amountMinor, status, expenseTitle: current.expense?.get('title') as string | undefined,
      expiresAt: new Date(payload.expiresAt).toISOString(),
      receiptId: payload.receiptId, creatorUid: payload.creatorUid,
    };
  }, { readOnly: true });
}
