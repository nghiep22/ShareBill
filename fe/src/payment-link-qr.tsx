'use client';
import { Card } from './components/ui/card';
import { Button } from './components/ui/button';

import { useEffect, useState } from 'react';
import { bankQrDetails, prepareQrShare, QrBankDetails, QrShareActions, type PreparedQrShare, type QrShareInfo } from './qr-share';
import type { Receipt } from './model';
import { readQr } from './transfer-qr';
import { withVietQrAmount } from './vietqr';
import type { ReceiptActions } from './trip-command';
import { Amount } from './ui';

export function PaymentLinkQr({ actions, from, to, amount, expenseId, info, receipt }: {
  actions?: ReceiptActions; from: string; to: string; amount: number; expenseId?: string; info: QrShareInfo; receipt: Receipt;
}) {
  const [result, setResult] = useState<{ prepared: PreparedQrShare; payable: number; metadata: string[] } | { error: string }>();
  const [attempt, retry] = useState(0);
  const { group, from: payer, to: recipient, expenseTitle, dates } = info;
  useEffect(() => {
    let active = true;
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 20_000);
    setResult(undefined);
    async function generate() {
      if (!actions?.paymentLink) throw new Error('Kết nối mạng để tạo QR thanh toán.');
      const link = await actions.paymentLink({ fromParticipantId: from, toParticipantId: to, amountMinor: amount, expenseId });
      const source = receipt.src ?? await actions.view(receipt.id);
      const payload = withVietQrAmount(await readQr(source, controller.signal), link.amount);
      if (!active) return;
      const metadata = bankQrDetails(payload, recipient);
      const prepared = await prepareQrShare(link.url, { group, from: payer, to: recipient, expenseTitle, dates }, link.amount, payload, metadata);
      if (active) setResult({ prepared, payable: link.amount, metadata });
    }
    void generate().catch(() => { if (active) setResult({ error: 'Chưa tạo được QR ngân hàng có sẵn số tiền. Hãy kiểm tra ảnh QR nhận tiền hoặc thử lại.' }); }).finally(() => clearTimeout(timeout));
    return () => { active = false; controller.abort(); clearTimeout(timeout); };
  }, [actions, from, to, amount, expenseId, group, payer, recipient, expenseTitle, dates, receipt.id, receipt.src, attempt]);
  if (!result) return <p role="status">Đang tạo QR…</p>;
  if ('error' in result) return <Card className="field-card">
    <p role="alert">{result.error}</p>
    <Button variant="outline" type="button" className="secondary-button" onClick={() => retry(value => value + 1)}>Thử tạo QR lại</Button>
  </Card>;
  return <div className="payment-image transfer-qr transfer-qr-share">
    {result.payable !== amount && <p className="payment-caption">Còn cần chuyển: <strong><Amount value={result.payable} /></strong></p>}
    <QrShareActions prepared={result.prepared}>
      <div className="repayment-qr-card">
        <div className="payment-preview-heading"><span>Thanh toán chuyến đi</span><strong>{group}</strong>{dates && <small>{dates}</small>}</div>
        <section className="payment-amount"><span>{payer} chuyển cho {recipient}</span><strong><Amount value={result.payable} /></strong>{expenseTitle && <span>{expenseTitle}</span>}</section>
        <img src={result.prepared.qrSrc} alt={'QR ' + payer + ' chuyển cho ' + recipient} width={512} height={512} />
        <QrBankDetails lines={result.metadata} />
      </div>
    </QrShareActions>
  </div>;
}
