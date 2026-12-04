'use client';
import { Card } from './components/ui/card';
import { Button } from './components/ui/button';

import { useEffect, useState } from 'react';
import type { Receipt } from './model';
import { PaymentImage } from './payments';
import type { ReceiptActions } from './trip-command';
import { withVietQrAmount } from './vietqr';
import { bankQrDetails, QrBankDetails } from './qr-share';

import { readQr } from './qr-reader';
export { readQr } from './qr-reader';

export function TransferQr({ receipt, actions, amount, label, recipient, preview = false }: { receipt: Receipt; actions?: ReceiptActions; amount: number; label: string; recipient: string; preview?: boolean }) {
  const [result, setResult] = useState<{ source: string; amount: number; src?: string; metadata?: string[]; failed?: boolean }>();
  const [attempt, retry] = useState(0);
  const source = receipt.id + ':' + (receipt.src ?? '');
  useEffect(() => {
    let current = true;
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 20_000);
    async function generate() {
      try {
        const original = receipt.src ?? await actions?.view(receipt.id);
        if (!original || !current) throw new Error('IMAGE_UNAVAILABLE');
        const payload = withVietQrAmount(await readQr(original, controller.signal), amount);
        const { default: qr } = await import('qrcode');
        const src = await qr.toDataURL(payload, { width: 512, margin: 4, errorCorrectionLevel: 'M' });
        if (current) setResult({ source, amount, src, metadata: bankQrDetails(payload, recipient) });
      } catch { if (current) setResult({ source, amount, failed: true }); }
      finally { clearTimeout(timeout); }
    }
    setResult(undefined); void generate();
    return () => { current = false; controller.abort(); clearTimeout(timeout); };
  }, [receipt.id, receipt.src, source, actions, amount, recipient, attempt]);
  // Never show a previous recipient's QR while the current image/amount is loading.
  const active = result?.source === source && result.amount === amount ? result : undefined;
  if (active?.failed) return <Card className="field-card">
    <p role="status">Chưa tạo được QR có sẵn số tiền từ ảnh này. QR gốc chưa kèm số tiền cần chuyển.</p>
    {!preview && <PaymentImage receipt={receipt} actions={actions} label={label} />}
    <Button variant="ghost" type="button" className="text-button" onClick={() => retry(value => value + 1)}>Thử tạo QR lại</Button>
  </Card>;
  return <div className={'payment-image transfer-qr' + (preview ? ' transfer-qr-preview' : '')}>
    {!active?.src ? <p role="status">Đang tạo QR có sẵn số tiền…</p> : <>
        <img src={active.src} alt={label} width={512} height={512} />
        {active.metadata && <QrBankDetails lines={active.metadata} />}
        {!preview && <Button asChild variant="default" ><a className="primary-button compact" href={active.src} download={'sharebill-' + amount + '.png'}>Tải QR có sẵn số tiền</a></Button>}
      </>}
  </div>;
}
