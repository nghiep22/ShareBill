'use client';

import { useEffect, useState } from 'react';
import { Dialog } from './ui';
import { vietQrTransfer } from './vietqr';

type BankApp = { appId: string; appName: string };
type Bank = { bin: string; code: string; shortName: string };

export function BankPicker({ payload, amount, onClose }: { payload: string; amount: number; onClose: () => void }) {
  const [result, setResult] = useState<{ apps: BankApp[]; bank: Bank }>();
  const [error, setError] = useState('');
  const [attempt, retry] = useState(0);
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
      if (active) setResult({ bank, apps: supported });
    }
    void load().catch(() => { if (active) setError('Chưa tải được danh sách ngân hàng. Bạn có thể lưu QR và mở từ ứng dụng ngân hàng.'); }).finally(() => clearTimeout(timer));
    return () => { active = false; controller.abort(); clearTimeout(timer); };
  }, [transfer.bankBin, attempt]);

  return <Dialog title="Chọn ngân hàng chuyển tiền" onClose={onClose}>
    {result && <>
      <p>Chuyển tới {transfer.accountNumber} · {result.bank.shortName}.</p>
      <p className="payment-caption">Ngân hàng hỗ trợ sẽ điền sẵn thông tin. Bạn kiểm tra người nhận và số tiền trong ứng dụng trước khi xác nhận.</p>
      <div className="bank-app-list">{result.apps.map(app => {
        const query = new URLSearchParams({ app: app.appId, ba: transfer.accountNumber + '@' + result.bank.code.toLowerCase(),
          am: String(amount), tn: transfer.content || 'ShareBill', url: window.location.origin });
        if (transfer.accountName) query.set('bn', transfer.accountName);
        return <a key={app.appId} className="secondary-button" href={'https://dl.vietqr.io/pay?' + query} target="_blank" rel="noopener noreferrer">{app.appName}</a>;
      })}</div>
    </>}
    {!result && !error && <p role="status">Đang tải danh sách ngân hàng…</p>}
    {error && <><p role="alert">{error}</p><button className="secondary-button" onClick={() => retry(value => value + 1)}>Thử tải lại</button></>}
    <p className="payment-caption">Mở ứng dụng qua VietQR. Khi chuyển xong, quay lại trang này và bấm Xác nhận đã chuyển.</p>
  </Dialog>;
}
