'use client';
import { Card } from './components/ui/card';
import { Button } from './components/ui/button';

import { useEffect, useState } from 'react';
import { prepareQrShare, QrShareActions, type PreparedQrShare, type QrShareInfo } from './qr-share';
import type { ReceiptActions } from './trip-command';
import { Amount } from './ui';

export function PaymentLinkQr({ actions, from, to, amount, expenseId, info }: {
  actions?: ReceiptActions; from: string; to: string; amount: number; expenseId?: string; info: QrShareInfo;
}) {
  const [result, setResult] = useState<{ prepared: PreparedQrShare; payable: number } | { error: string }>();
  const [attempt, retry] = useState(0);
  const { group, from: payer, to: recipient, expenseTitle } = info;
  useEffect(() => {
    let active = true;
    setResult(undefined);
    async function generate() {
      if (!actions?.paymentLink) throw new Error('Kết nối mạng để tạo QR thanh toán.');
      const link = await actions.paymentLink({ fromParticipantId: from, toParticipantId: to, amountMinor: amount, expenseId });
      const prepared = await prepareQrShare(link.url, { group, from: payer, to: recipient, expenseTitle }, link.amount);
      if (active) setResult({ prepared, payable: link.amount });
    }
    void generate().catch(cause => { if (active) setResult({ error: cause instanceof Error ? cause.message : 'Chưa tạo được QR thanh toán.' }); });
    return () => { active = false; };
  }, [actions, from, to, amount, expenseId, group, payer, recipient, expenseTitle, attempt]);
  if (!result) return <p role="status">Đang tạo QR…</p>;
  if ('error' in result) return <Card className="field-card">
    <p role="alert">{result.error}</p>
    <Button variant="outline" type="button" className="secondary-button" onClick={() => retry(value => value + 1)}>Thử tạo QR lại</Button>
  </Card>;
  return <div className="payment-image transfer-qr transfer-qr-share">
    {result.payable !== amount && <p className="payment-caption">Còn cần chuyển: <strong><Amount value={result.payable} /></strong></p>}
    <QrShareActions prepared={result.prepared}>
      <img src={result.prepared.src} alt={'QR ' + payer + ' chuyển cho ' + recipient} width={768} height={768} />
    </QrShareActions>
  </div>;
}
