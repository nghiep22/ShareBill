'use client';

import { useEffect, useState } from 'react';
import { prepareQrShare, QrShareActions, type PreparedQrShare, type QrShareInfo } from './qr-share';
import type { ReceiptActions } from './trip-command';

export function PaymentLinkQr({ actions, from, to, amount, expenseId, info }: {
  actions?: ReceiptActions; from: string; to: string; amount: number; expenseId?: string; info: QrShareInfo;
}) {
  const [result, setResult] = useState<{ prepared?: PreparedQrShare; error?: string; url?: string }>();
  const [attempt, retry] = useState(0);
  const infoKey = JSON.stringify(info);
  useEffect(() => {
    let active = true;
    setResult(undefined);
    async function generate() {
      if (!actions?.paymentLink) throw new Error('Kết nối mạng để tạo QR thanh toán.');
      const url = await actions.paymentLink({ fromParticipantId: from, toParticipantId: to, amountMinor: amount, expenseId });
      const { default: qr } = await import('qrcode');
      const image = await qr.toDataURL(url, { width: 512, margin: 4, errorCorrectionLevel: 'M' });
      const prepared = await prepareQrShare(image, JSON.parse(infoKey), amount);
      if (active) setResult({ prepared, url });
    }
    void generate().catch(cause => { if (active) setResult({ error: cause instanceof Error ? cause.message : 'Chưa tạo được QR thanh toán.' }); });
    return () => { active = false; };
  }, [actions, from, to, amount, expenseId, infoKey, attempt]);
  if (result?.error) return <div className="field-card">
    <p role="alert">{result.error}</p>
    <button type="button" className="secondary-button" onClick={() => retry(value => value + 1)}>Thử tạo QR lại</button>
  </div>;
  if (!result?.prepared) return <p role="status">Đang tạo QR mở trang thanh toán…</p>;
  return <div className="payment-image transfer-qr transfer-qr-share">
    <QrShareActions prepared={result.prepared}>
      <img src={result.prepared.src} alt={'QR ' + info.from + ' chuyển cho ' + info.to} width={900} height={1400} />
      <a className="text-button" href={result.url} target="_blank" rel="noopener noreferrer">Mở trang thanh toán</a>
    </QrShareActions>
  </div>;
}
