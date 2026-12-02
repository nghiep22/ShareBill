import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { ApiError, requireUser } from './http.js';
import { createPaymentLink, paymentLinkInput, previewPaymentLink } from './services/payment-links.js';
import type { ReceiptService } from './services/receipts.js';

const tokenInput = z.strictObject({ token: z.string().min(1).max(2048) });

export async function registerPaymentLinkRoutes(app: FastifyInstance, receipts: ReceiptService) {
  app.post('/api/v1/trips/:tripId/payment-links', async request => {
    const uid = await requireUser(request);
    const path = z.object({ tripId: z.uuid() }).safeParse(request.params);
    const body = paymentLinkInput.safeParse(request.body);
    if (!path.success || !body.success) throw new ApiError(422, 'VALIDATION_ERROR', 'Chọn khoản chuyển hợp lệ.');
    return { data: await createPaymentLink(path.data.tripId, uid, body.data) };
  });
  for (const action of ['preview', 'qr'] as const) {
    app.post('/api/v1/payment-links/' + action, async request => {
      const body = tokenInput.safeParse(request.body);
      if (!body.success) throw new ApiError(404, 'PAYMENT_LINK_UNAVAILABLE', 'Liên kết thanh toán không hợp lệ.');
      const { creatorUid, receiptId, ...preview } = await previewPaymentLink(body.data.token);
      if (action === 'qr') {
        if (preview.status !== 'payable') throw new ApiError(409, 'PAYMENT_NOT_PAYABLE', 'Khoản chuyển đang chờ xác nhận hoặc đã cân bằng.');
        return { data: await receipts.viewUrl(preview.tripId, receiptId, creatorUid) };
      }
      return { data: { ...preview, qr: preview.status === 'payable' ? { id: receiptId } : null } };
    });
  }
}
