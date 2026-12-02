'use client';

import { useEffect, useState } from 'react';
import { prepareQrShare, QrShareActions, type PreparedQrShare, type QrShareInfo } from './qr-share';
import type { ReceiptActions } from './trip-command';
import { Amount } from './ui';

export function PaymentLinkQr({ actions, from, to, amount, expenseId, info }: {
  actions?: ReceiptActions; from: string; to: string; amount: number; expenseId?: string; info: QrShareInfo;
}) {
  const [result, setResult] = useState<{ prepared: PreparedQrShare; url: string; payable: number } | { error: string }>();
  const [attempt, retry] = useState(0);
  const { group, from: payer, to: recipient, expenseTitle } = info;
  useEffect(() => {
    let active = true;
    setResult(undefined);
    async function generate() {
      if (!actions?.paymentLink) throw new Error('Kết nối mạng để tạo QR thanh toán.');
      const link = await actions.paymentLink({ fromParticipantId: from, toParticipantId: to, amountMinor: amount, expenseId });
      const prepared = await prepareQrShare(link.url, { group, from: payer, to: recipient, expenseTitle }, link.amount);
      if (active) setResult({ prepared, url: link.url, payable: link.amount });
    }
    void generate().catch(cause => { if (active) setResult({ error: cause instanceof Error ? cause.message : 'Chưa tạo được QR thanh toán.' }); });
    return () => { active = false; };
  }, [actions, from, to, amount, expenseId, group, payer, recipient, expenseTitle, attempt]);
  if (!result) return <p role="status">Đang tạo QR mở trang thanh toán…</p>;
  if ('error' in result) return <div className="field-card">
    <p role="alert">{result.error}</p>
    <button type="button" className="secondary-button" onClick={() => retry(value => value + 1)}>Thử tạo QR lại</button>
  </div>;
  return <div className="payment-image transfer-qr transfer-qr-share">
    {result.payable !== amount && <p className="payment-caption">Số tiền trên trang thanh toán theo công nợ còn lại là <strong><Amount value={result.payable} /></strong>.</p>}
    <QrShareActions prepared={result.prepared} downloadLabel="Tải ảnh QR">
      <img src={result.prepared.src} alt={'QR ' + payer + ' chuyển cho ' + recipient} width={900} height={1400} />
      <a className="text-button" href={result.url} target="_blank" rel="noopener noreferrer">Mở trang thanh toán</a>
    </QrShareActions>
  </div>;
}
