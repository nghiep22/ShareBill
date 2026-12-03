'use client';
import { Button } from './components/ui/button';
import { Card } from './components/ui/card';

import { useState } from 'react';
import { financialSnapshot, validSuggestions } from './finance-view';
import { canWrite, dateRange, memberFor, nameOf, type Demo, type Expense, type Transfer } from './model';
import { expenseRepayments } from './expense-sharing';
import type { ReceiptActions } from './trip-command';
import { PaymentLinkQr } from './payment-link-qr';
import { Amount, Dialog } from './ui';
import { tripHref } from './workspace-route';

export function ShareRepaymentQrs({ data, actions, disabled, expense, transfer }: { data: Demo; actions?: ReceiptActions; disabled?: boolean; expense?: Expense; transfer?: Transfer }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState('');
  if (!data.remote || !canWrite(data)) return null;
  const bill = expense && expenseRepayments(data, expense);
  const finance = financialSnapshot(data), ready = (expense ? bill !== undefined : finance.complete && data.remote.suggestionsReady === true) && !disabled;
  const transfers = ready ? expense ? bill! : validSuggestions(data) : [];
  const pending = data.remote.pendingTransfers ?? [];
  const blocked = (from: string, to: string) => pending.some(item => item.from === from && item.to === to);
  const selection = transfer ? transfer.from + '/' + transfer.to : selected;
  const chosen = transfers.find(item => item.from + '/' + item.to === selection && !blocked(item.from, item.to));
  const receiver = chosen && memberFor(data, chosen.to);
  return <>
    <Button variant={transfer ? 'secondary' : 'outline'} type="button" className={transfer ? 'soft-button balance-share-qr' : 'secondary-button compact'} disabled={disabled || Boolean(transfer && (!ready || blocked(transfer.from, transfer.to)))} onClick={() => { setSelected(''); setOpen(true); }}>{transfer ? 'Chia sẻ QR' : 'Chia sẻ ảnh QR'}</Button>
    {open && <Dialog title={expense ? 'QR theo khoản chi' : transfer ? 'Chia sẻ QR chuyển khoản' : 'QR trả tiền cho từng người'} onClose={() => setOpen(false)} summary={chosen && !receiver?.paymentQrReceiptId && <section className="payment-amount share-chosen"><span>Số tiền còn cần chuyển</span><strong><Amount value={chosen.amount} /></strong><span>{nameOf(data, chosen.from)} → {nameOf(data, chosen.to)}</span></section>} footer={<div className="button-pair">
      {chosen && !transfer && <Button variant="outline" type="button" className="secondary-button" onClick={() => setSelected('')}>Chọn người khác</Button>}
      <Button variant="outline" type="button" className="secondary-button" onClick={() => setOpen(false)}>Xong</Button>
    </div>}>
      {!ready ? <p role="status">Đang cập nhật số tiền cần chuyển…</p> : chosen ? <>
        {receiver?.paymentQrReceiptId ? <PaymentLinkQr key={chosen.from + '/' + chosen.to + '/' + chosen.amount + '/' + receiver.paymentQrReceiptId} actions={actions}
          from={chosen.from} to={chosen.to} amount={chosen.amount} expenseId={expense?.id} receipt={{ id: receiver.paymentQrReceiptId, name: 'QR người nhận' }}
          info={{ group: data.trip.name, dates: dateRange(data.trip), from: nameOf(data, chosen.from), to: nameOf(data, chosen.to), expenseTitle: expense?.title }} />
          : <p role="status">{nameOf(data, chosen.to)} chưa thêm QR nhận tiền.</p>}
      </> : transfer ? <p role="status">Khoản chuyển đã thay đổi hoặc đang chờ xác nhận. Đóng để xem số dư mới nhất.</p> : transfers.length ? <div className="share-recipient-list">{transfers.map(item => <Card asChild key={item.from + '/' + item.to}><section className="field-card share-recipient" key={item.from + '/' + item.to} aria-label={'Khoản cần trả của ' + nameOf(data, item.from)}>
        <strong>{nameOf(data, item.from)} → {nameOf(data, item.to)}</strong><Amount value={item.amount} />
        {blocked(item.from, item.to) ? <>
          <p>Đang chờ xác nhận.</p>
          <Button asChild variant="ghost" ><a className="text-button" href={tripHref(data, 'quyet-toan') + '?status=pending'}>Xem khoản đang chờ</a></Button>
        </> : <Button variant="outline" type="button" className="secondary-button" onClick={() => setSelected(item.from + '/' + item.to)}>Tạo QR cho {nameOf(data, item.from)}</Button>}
      </section></Card>)}</div> : <p>{expense ? 'Khoản này không có phần cần trả cho người ứng tiền.' : 'Nhóm hiện không còn khoản cần chuyển để tạo QR.'}</p>}
    </Dialog>}
  </>;
}
