import { paymentTokenPattern } from './share-links';

const storageKey = 'sharebill-payment-returns-v1';
const maxAge = 24 * 60 * 60 * 1000;
const idPattern = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const tokenPattern = paymentTokenPattern;

type PaymentReturn = { id: string; token: string; expiresAt: number };

export class PaymentReturnError extends Error {}

function readReturns(): PaymentReturn[] {
  try {
    const entries: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (!Array.isArray(entries) || entries.length > 20) return [];
    const now = Date.now();
    return entries.filter((entry): entry is PaymentReturn => entry && typeof entry === 'object' &&
      typeof entry.id === 'string' && idPattern.test(entry.id) &&
      typeof entry.token === 'string' && entry.token.length <= 2048 && tokenPattern.test(entry.token) &&
      Number.isFinite(entry.expiresAt) && entry.expiresAt > now && entry.expiresAt <= now + maxAge);
  } catch { return []; }
}

/** Only the return ID leaves ShareBill; the signed payment token stays in this browser. */
export function rememberPaymentReturn(token: string, expiresAt: string): string {
  const expiry = Math.min(Date.parse(expiresAt), Date.now() + maxAge);
  if (!tokenPattern.test(token) || token.length > 2048 || !Number.isFinite(expiry) || expiry <= Date.now()) {
    throw new PaymentReturnError('Liên kết thanh toán đã hết hạn. Hãy mở lại QR thanh toán.');
  }
  const entries = readReturns();
  const entry = { id: entries.find(row => row.token === token)?.id ?? crypto.randomUUID(), token, expiresAt: expiry };
  try {
    localStorage.setItem(storageKey, JSON.stringify([...entries.filter(row => row.id !== entry.id).slice(-19), entry]));
  } catch {
    throw new PaymentReturnError('Chưa lưu được trang để quay lại. Hãy cho phép lưu dữ liệu trang web hoặc tải QR và mở từ ứng dụng ngân hàng.');
  }
  const url = new URL(window.location.href);
  url.hash = 'quay-lai-thanh-toan/' + entry.id;
  return url.href;
}

export function paymentReturnToken(id: string | undefined): string | undefined {
  if (!id || !idPattern.test(id)) return undefined;
  return readReturns().find(entry => entry.id === id)?.token;
}

