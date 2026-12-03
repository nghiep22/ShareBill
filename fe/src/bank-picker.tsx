'use client';
import { Label } from './components/ui/label';
import { Input } from './components/ui/input';
import { Button } from './components/ui/button';

import { useEffect, useState } from 'react';
import { Amount, Dialog } from './ui';
import { vietQrTransfer } from './vietqr';
import { PaymentReturnError, rememberPaymentReturn } from './payment-return';

type BankApp = { appId: string; appName: string; appLogo?: string };
type Bank = { bin: string; code: string; shortName: string };

function BankAppLogo({ app }: { app: BankApp }) {
  const [failed, setFailed] = useState(false);
  let logo: string | undefined;
  try {
    const url = new URL(app.appLogo ?? '');
    if (url.protocol === 'https:' && !url.username && !url.password &&
      (['cdn.vietqr.io', 'api.vietqr.io', 'play-lh.googleusercontent.com'].includes(url.hostname) || /(^|\.)mzstatic\.com$/.test(url.hostname))) logo = url.href;
  } catch { /* Older API responses may not include a logo. */ }
  return <span className="bank-app-mark" aria-hidden>{logo && !failed
    ? <img src={logo} alt="" width={36} height={36} referrerPolicy="no-referrer" onError={() => setFailed(true)} />
    : app.appName.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase()}</span>;
}

export function BankPicker({ payload, amount, token, expiresAt, onClose }: {
  payload: string; amount: number; token: string; expiresAt: string; onClose: () => void;
}) {
  const [result, setResult] = useState<{ apps: BankApp[]; bank: Bank; returnUrl: string }>();
  const [error, setError] = useState('');
  const [attempt, retry] = useState(0);
  const [search, setSearch] = useState('');
  const normalize = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();
  const apps = result?.apps.filter(app => normalize(app.appName + ' ' + app.appId).includes(normalize(search.trim()))) ?? [];
  const transfer = vietQrTransfer(payload);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let active = true;
    setError(''); setResult(undefined);
    const platform = /iPad|iPhone|iPod/.test(navigator.userAgent) ? 'ios' : 'android';
    async function load() {
      const responses = await Promise.all(['banks', platform + '-app-deeplinks'].map(path =>
        fetch('https://api.vietqr.io/v2/' + path, { signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })));
      if (responses.some(response => !response.ok)) throw new Error('BANK_LIST_UNAVAILABLE');
      const [banks, apps] = await Promise.all(responses.map(response => response.json()));
      const bank = (banks.data as Bank[]).find(row => row.bin === transfer.bankBin && /^[A-Za-z0-9]+$/.test(row.code));
      const supported = (apps.apps as BankApp[]).filter(row => /^[a-z0-9-]{1,30}$/.test(row.appId) && typeof row.appName === 'string').slice(0, 50);
      if (!bank || !supported.length) throw new Error('BANK_UNSUPPORTED');
      if (active) {
        const returnUrl = rememberPaymentReturn(token, expiresAt);
        setResult({ bank, apps: supported, returnUrl });
      }
    }
    void load().catch(cause => { if (active) setError(cause instanceof PaymentReturnError
      ? cause.message : 'Chưa mở được ngân hàng. Bạn có thể tải QR và mở từ ứng dụng ngân hàng.'); }).finally(() => clearTimeout(timer));
    return () => { active = false; controller.abort(); clearTimeout(timer); };
  }, [transfer.bankBin, token, expiresAt, attempt]);

  return <Dialog title="Chọn ngân hàng chuyển tiền" className="mobile-sheet bank-picker-sheet" onClose={onClose}>
    {result && <>
      <div className="bank-transfer-summary"><div><strong>{result.bank.shortName} · {transfer.accountNumber}</strong><strong><Amount value={amount} /></strong></div><p>Chuyển xong, bấm “Quay lại App trước” để xác nhận.</p></div>
      <Label>Tìm ngân hàng<Input type="search" aria-label="Tìm ngân hàng" placeholder="Tên hoặc mã ngân hàng" value={search} onChange={event => setSearch(event.target.value)} /></Label>
      {!apps.length && <p role="status">Chưa tìm thấy ngân hàng phù hợp.</p>}
      <div className="bank-app-list">{apps.map(app => {
        const query = new URLSearchParams({ app: app.appId, ba: transfer.accountNumber + '@' + result.bank.code.toLowerCase(),
          am: String(amount), tn: transfer.content || 'ShareBill', url: result.returnUrl });
        if (transfer.accountName) query.set('bn', transfer.accountName);
        return <Button asChild variant="outline" key={app.appId}><a key={app.appId} className="secondary-button" href={'https://dl.vietqr.io/pay?' + query} rel="noreferrer"><BankAppLogo key={app.appLogo} app={app} /><span>{app.appName}</span></a></Button>;
      })}</div>
    </>}
    {!result && !error && <p role="status">Đang tải danh sách ngân hàng…</p>}
    {error && <><p role="alert">{error}</p><Button variant="outline" className="secondary-button" onClick={() => retry(value => value + 1)}>Thử tải lại</Button></>}
  </Dialog>;
}
