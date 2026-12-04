'use client';
import { Card } from './components/ui/card';
import { Label } from './components/ui/label';
import { Input } from './components/ui/input';
import { Button } from './components/ui/button';
import { Textarea } from './components/ui/textarea';
import { Badge } from './components/ui/badge';
import { Checkbox } from './components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from './components/ui/radio-group';

import { Camera, Check, ImagePlus, Pencil, QrCode, ReceiptText, Trash2, X } from 'lucide-react';
import { useContext, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  canEditExpense, canWrite, categories, dateLabel, money, nameOf, newId, ownerOf, record, sharingMembers, splitEqually, today, viewerOf,
  type Category, type Demo, type Expense, type Receipt,
} from './model';
import { Amount, Avatar, CategorySelect, Dialog, Disclosure, MoneyNotices, MoneyScreen, PageTitle, SectionLinks } from './ui';
import type { ReceiptActions, UpdateTrip } from './trip-command';
import { tripHref } from './workspace-route';
import { maximumMoney as maximum, parseMoney } from './money-input';
import { clearExpenseDraft, getExpenseDraft, saveExpenseDraft, type DeviceScope, type ExpenseDraft } from './private-device';
import { PaymentImage } from './payments';
import { ShareRepaymentQrs } from './share-repayments';
import { expenseShares } from './expense-sharing';

const receiptTypes = ['image/jpeg', 'image/png', 'image/webp'];
const amountSteps = [[100_000, '+100k'], [500_000, '+500k'], [1_000_000, '+1tr']] as const;
type ExpenseFormError = { section: 'total' | 'details' | 'payer' | 'split' | 'receipts'; message: string; input?: string };

function revealExpenseSection(element: Element | null | undefined) {
  const details = element?.closest('details');
  if (details) details.open = true;
}

async function readReceipt(file: File): Promise<Receipt> {
  const incoming = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = incoming;
    await image.decode();
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Không mở được ảnh.');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return { id: newId(), name: file.name, src: canvas.toDataURL('image/jpeg', 0.88) };
  } finally {
    URL.revokeObjectURL(incoming);
  }
}

function expenseFields(expense?: Expense, timezone?: string) {
  return { title: expense?.title ?? '', date: expense?.date ?? today(timezone), category: expense?.category ?? 'other' as Category, note: expense?.note ?? '' };
}

export function ExpenseForm({ data, expense: latest, update, receiptActions, disabled, device, focusReceipts }: {
  data: Demo; expense?: Expense; update: UpdateTrip; receiptActions?: ReceiptActions; disabled?: boolean; device?: DeviceScope; focusReceipts?: boolean;
}) {
  const [expense, setExpense] = useState(latest);
  const [fields, setFields] = useState(() => expenseFields(expense, data.trip.timezone));
  const conflict = Boolean(expense && latest && latest.version !== expense.version);
  const writable = canWrite(data);
  const { messages } = useContext(MoneyNotices);
  const back = expense ? tripHref(data, 'khoan-chi', expense.id) : tripHref(data, 'chi-tieu');
  const me = viewerOf(data);
  const groupEqual = data.remote?.sharingMode === 'group-equal';
  const [customSplit, setCustomSplit] = useState(!groupEqual || !expense || expense.sharingScope === 'selected');
  const automatic = groupEqual && !customSplit;
  const active = sharingMembers(data);
  const [amount, setAmount] = useState(expense ? String(expense.amount) : '');
  const [amountEntry, setAmountEntry] = useState<string>();
  const [payer, setPayer] = useState(expense?.payer ?? (active.some(member => member.id === me) ? me : ''));
  const [selectedMode, setMode] = useState(expense?.mode ?? 'equal');
  const mode = automatic ? 'equal' : selectedMode;
  const [selected, setSelected] = useState<string[]>(expense ? Object.keys(expense.shares) : active.map(member => member.id));
  const eligible = data.members.filter(member => (groupEqual ? active.some(person => person.id === member.id) : !member.inactive) ||
    selected.includes(member.id) || expense?.payer === member.id || member.id in (expense?.shares ?? {}));
  const [exact, setExact] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(expense?.shares ?? {}).map(([id, share]) => [id, String(share)])),
  );
  const [receipts, setReceipts] = useState(expense?.receipts ?? []);
  const [image, setImage] = useState<Receipt | null>(null);
  const [reading, setReading] = useState(false);
  const [receiptError, setReceiptError] = useState('');
  const [progress, setProgress] = useState('');
  const retryFile = useRef<File[]>([]);
  const [invalid, setInvalid] = useState<string[]>([]);
  const [error, setError] = useState<ExpenseFormError>();
  const form = useRef<HTMLFormElement>(null);
  const receiptSection = useRef<HTMLElement>(null);
  const [outsideDate, setOutsideDate] = useState<Expense>();
  const filePicker = useRef<HTMLInputElement>(null);
  const cameraPicker = useRef<HTMLInputElement>(null);
  const [draftChecking, setDraftChecking] = useState(Boolean(device));
  const [savedDraft, setSavedDraft] = useState<{ value: ExpenseDraft; at: number }>();
  const [draftError, setDraftError] = useState(false);
  const firstForm = useRef<ExpenseDraft>({ fields, amount, payer, mode, selected, exact });
  const ids = (automatic ? active : eligible.filter(member => selected.includes(member.id))).map(member => member.id);
  if (data.remote) ids.sort();
  const total = Number(amount);
  const amountText = amountEntry ?? (amount ? money(total).slice(0, -1) : '');
  const originalSplit = !automatic && expense && total === expense.amount && mode === expense.mode &&
    ids.length === Object.keys(expense.shares).length && ids.every(id => id in expense.shares);
  const shares = mode === 'exact' ? Object.fromEntries(ids.map(id => [id, Number(exact[id] ?? 0)])) :
    originalSplit ? expense.shares : splitEqually(total, ids);
  const assigned = Object.values(shares).reduce((sum, share) => sum + share, 0);
  const difference = total - assigned;

  useEffect(() => {
    if (!device) return;
    let active = true;
    getExpenseDraft(device).then(draft => { if (active) setSavedDraft(draft); }, () => {
      if (active) setDraftError(true);
    }).finally(() => { if (active) setDraftChecking(false); });
    return () => { active = false; };
  }, [device]);

  useEffect(() => {
    if (!device || draftChecking || savedDraft || !writable) return;
    const draft = { fields, amount, payer, mode, selected, exact };
    if (JSON.stringify(draft) === JSON.stringify(firstForm.current)) return;
    let active = true;
    saveExpenseDraft(device, draft).catch(() => { if (active) setDraftError(true); });
    return () => { active = false; };
  }, [device, draftChecking, savedDraft, fields, amount, payer, mode, selected, exact, writable]);

  useEffect(() => {
    if (!error) return;
    const section = form.current?.querySelector<HTMLElement>('#expense-' + error.section);
    const input = error.input ? section?.querySelector<HTMLElement>(error.input) : undefined;
    const target = input || section;
    revealExpenseSection(target);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: input ? 'center' : 'start' });
  }, [error]);

  useEffect(() => {
    if (!focusReceipts) return;
    const frame = requestAnimationFrame(() => {
      revealExpenseSection(receiptSection.current);
      receiptSection.current?.focus({ preventScroll: true });
      receiptSection.current?.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusReceipts]);

  const errorIn = (section: ExpenseFormError['section']) => error?.section === section &&
    <p className="inline-note error" role="alert">{error.message}</p>;

  if (!writable || (latest && !canEditExpense(data, latest) && !conflict)) {
    return <><PageTitle title="Khoản chi chỉ có thể xem" back={back} />{messages}</>;
  }

  function loadVersion(keepChanges: boolean) {
    if (!expense || !latest || reading) return;
    const start = expenseFields(expense);
    const server = expenseFields(latest);
    setFields({
      title: keepChanges && fields.title !== start.title ? fields.title : server.title,
      date: keepChanges && fields.date !== start.date ? fields.date : server.date,
      category: keepChanges && fields.category !== start.category ? fields.category : server.category,
      note: keepChanges && fields.note !== start.note ? fields.note : server.note,
    });
    const changedShares = automatic ? total !== expense.amount || payer !== expense.payer :
      groupEqual && expense.sharingScope !== 'selected' ||
      !originalSplit || payer !== expense.payer || Object.entries(shares).some(([id, share]) => expense.shares[id] !== share);
    if (!keepChanges || !changedShares) {
      setAmount(String(latest.amount));
      setPayer(latest.payer);
      setMode(latest.mode);
      setSelected(Object.keys(latest.shares));
      setExact(Object.fromEntries(Object.entries(latest.shares).map(([id, share]) => [id, String(share)])));
      setCustomSplit(!groupEqual || latest.sharingScope === 'selected');
    }
    const originalIds = new Set(expense.receipts?.map(item => item.id));
    const localIds = new Set(receipts.map(item => item.id));
    const additions = receipts.filter(item => !originalIds.has(item.id));
    const current = latest.receipts ?? [];
    setReceipts(keepChanges ? [...current.filter(item => !originalIds.has(item.id) || localIds.has(item.id)),
      ...additions.filter(item => !current.some(serverItem => serverItem.id === item.id))] : current);
    setExpense(latest);
    if (!keepChanges || !changedShares) setInvalid([]);
    setError(undefined);
  }

  function enterMoney(field: string, value: string, set: (value: string) => void) {
    const parsed = parseMoney(value);
    setInvalid(current => parsed === undefined ? [...new Set([...current, field])] : current.filter(id => id !== field));
    if (parsed !== undefined) set(parsed);
  }

  async function addImages(files: File[]) {
    if (!files.length || reading || disabled) return;
    setReceiptError('');
    if (data.remote && !receiptActions) { setReceiptError('Cần kết nối mạng để tải ảnh hóa đơn.'); return; }
    if (receipts.length + files.length > 3) { setReceiptError('Chọn tối đa 3 ảnh cho mỗi khoản chi.'); return; }
    if (files.some(file => !receiptTypes.includes(file.type) || file.size === 0 || file.size > 5 * 1024 * 1024)) {
      setReceiptError('Chọn ảnh JPG, PNG hoặc WebP có dung lượng tối đa 5 MiB mỗi ảnh.');
      return;
    }
    setReading(true);
    setProgress('Đang chuẩn bị ảnh…');
    retryFile.current = [...files];
    try {
      for (const file of files) {
        const receipt = receiptActions ? await receiptActions.upload(file, setProgress) : await readReceipt(file);
        retryFile.current.shift();
        setReceipts(current => [...current, receipt]);
      }
    } catch (cause) {
      setReceiptError(cause instanceof Error && receiptActions ? cause.message : 'Ảnh không đọc được. Hãy chọn một ảnh khác.');
    } finally {
      setReading(false);
    }
  }

  function attach(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = '';
    void addImages(files);
  }

  async function removeReceipt(receipt: Receipt) {
    setReceiptError('');
    setReading(true);
    setProgress('Đang bỏ ảnh…');
    try {
      if (receipt.version) await receiptActions?.discard(receipt);
      setReceipts(previous => previous.filter(item => item.id !== receipt.id));
    } catch (cause) {
      setReceiptError(cause instanceof Error ? cause.message : 'Chưa bỏ được ảnh.');
    } finally {
      setReading(false);
    }
  }

  function persist(item: Expense) {
    if (disabled || conflict) return;
    const changes = expense && expense.amount !== item.amount ? money(expense.amount) + ' → ' + money(item.amount) : money(item.amount);
    update(record({
      ...data,
      expenses: expense ? data.expenses.map(entry => entry.id === expense.id ? item : entry) : [item, ...data.expenses],
    }, expense ? 'Sửa khoản chi' : 'Thêm khoản chi', item.title + ' · ' + changes, '#khoan-chi/' + item.id),
    { type: 'save-expense', expense: item, previous: expense }, id => {
      setOutsideDate(undefined);
      window.location.hash = tripHref(data, 'khoan-chi', id ?? item.id);
    });
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reading || disabled || conflict) return;
    const title = fields.title.trim();
    if (invalid.includes('amount') || total < 1 || total > maximum) {
      setError({ section: 'total', input: '#expense-amount', message: 'Nhập số tiền đã trả hợp lệ.' });
      return;
    }
    if (!title) { setError({ section: 'details', input: '[name="title"]', message: 'Nhập tên khoản chi.' }); return; }
    if (!payer) { setError({ section: 'payer', input: '[name="payer"]', message: 'Chọn người đã trả tiền.' }); return; }
    if (!ids.length) { setError({ section: 'split', message: 'Chọn ít nhất một người để chia khoản chi.' }); return; }
    if (mode === 'exact' && selected.some(id => invalid.includes(id))) {
      setError({ section: 'split', input: '[aria-invalid="true"]', message: 'Sửa số tiền chưa đúng định dạng.' });
      return;
    }
    if (difference !== 0 || Object.values(shares).some(share => share < (data.remote ? 0 : 1))) {
      setError({ section: 'split', message: 'Tổng phần chia cần khớp số tiền đã trả.' });
      return;
    }
    if (receipts.length > 3) { setError({ section: 'receipts', message: 'Giữ tối đa 3 ảnh trước khi lưu.' }); return; }
    const sameSplit = expense && (automatic ? total === expense.amount && payer === expense.payer :
      originalSplit && payer === expense.payer && ids.every(id => shares[id] === expense.shares[id]));
    const validPeople = automatic ? payer === expense?.payer || active.some(member => member.id === payer) :
      sameSplit || [payer, ...selected].every(id => active.some(member => member.id === id) ||
        expense && (id === payer && id === expense.payer || shares[id] === expense.shares[id] && id in expense.shares));
    if (!validPeople) {
      setError({ section: 'split', message: 'Chọn người trả và người chia đang hoạt động để thay đổi số tiền hoặc cách chia.' });
      return;
    }
    setError(undefined);

    const item: Expense = {
      id: expense?.id ?? newId(), title, payer, amount: total,
      mode: automatic && sameSplit ? expense.mode : mode,
      shares: automatic && sameSplit ? expense.shares : shares, receipts,
      ...(groupEqual && !automatic && { sharingScope: 'selected' as const }),
      date: fields.date, category: fields.category, note: fields.note.trim(),
      createdBy: expense ? (expense.createdBy ?? ownerOf(data)) : me, editedBy: expense ? me : undefined,
    };
    if (data.remote && item.date !== expense?.date &&
        ((data.trip.start && item.date < data.trip.start) || (data.trip.end && item.date > data.trip.end))) {
      setOutsideDate(item);
      return;
    }
    persist(item);
  }

  return <>
    <MoneyScreen label="Chi tiết và phần chia khoản chi" className="form-page expense-form-page" dirty={amount !== firstForm.current.amount}
      form={{ ref: form, onChange: () => { if (error) setError(undefined); },
        onInvalidCapture: event => { if (event.target instanceof Element) revealExpenseSection(event.target); }, onSubmit: save }}
      header={<PageTitle title={expense ? 'Sửa khoản chi' : 'Thêm khoản chi'} description={data.trip.name} back={back} />}
      footer={<div className="form-action"><Button variant="default" type="submit" className="primary-button" disabled={reading || disabled || conflict}>
        <Check size={19} aria-hidden /> Lưu khoản chi{total > 0 && <span className="save-expense-amount"> · {money(total)}</span>}
      </Button></div>}>
    {device && savedDraft && <Card asChild ><section className="card field-card">
      <h2>Bản nháp trên thiết bị</h2>
      <p>Cập nhật lúc {new Date(savedDraft.at).toLocaleString('vi-VN')}. Kiểm tra lại người trả, người chia và số tiền trước khi gửi.</p>
      <div className="button-pair">
        <Button variant="outline" type="button" className="secondary-button" onClick={() => {
          const value = savedDraft.value;
          setFields(value.fields);
          setAmount(value.amount);
          setPayer(value.payer);
          setMode(value.mode);
          const allowed = value.selected.filter(id => active.some(member => member.id === id));
          setSelected(allowed);
          if (allowed.length !== value.selected.length) setError({ section: 'split', message: 'Danh sách người chia đã thay đổi. Hãy kiểm tra phần chia trước khi gửi.' });
          setExact(value.exact);
          setInvalid([]);
          setSavedDraft(undefined);
        }}>Tiếp tục bản nháp</Button>
        <Button variant="ghost" type="button" className="text-button" onClick={() => {
          void clearExpenseDraft(device).then(() => setSavedDraft(undefined), () => setDraftError(true));
        }}>Xóa bản nháp</Button>
      </div>
    </section></Card>}
    {device && draftError && <p className="inline-note error" role="status">Thiết bị chưa lưu hoặc đọc được bản nháp. Bản nhập vẫn ở tab này; hãy giữ tab mở tới khi lưu khoản chi thành công.</p>}
    {conflict && latest && <Card asChild ><section className="card field-card" aria-label="Xung đột khoản chi">
      <h2>Bản trên máy chủ đã thay đổi</h2>
      <p>Bản nhập vẫn ở bên dưới. Hãy chọn dữ liệu để tiếp tục, rồi kiểm tra trước khi lưu.</p>
      <details open><summary>Bản mới nhất trên máy chủ</summary>
        <p>{latest.title} · {money(latest.amount)} · {dateLabel(latest.date)} · {categories[latest.category]}</p>
        <p>{nameOf(data, latest.payer)} đã trả · {latest.mode === 'equal' ? 'Chia đều' : 'Nhập riêng'}</p>
        <ul>{Object.entries(latest.shares).map(([id, share]) => <li key={id}>{nameOf(data, id)} · {money(share)}</li>)}</ul>
        {latest.note && <p>{latest.note}</p>}
        <p>{latest.receipts?.length ?? 0} ảnh hóa đơn</p>
      </details>
      {canEditExpense(data, latest) ? <div className="button-pair">
        <Button variant="outline" className="secondary-button" type="button" disabled={reading || disabled} onClick={() => loadVersion(false)}>Dùng bản máy chủ</Button>
        <Button variant="default" className="primary-button" type="button" disabled={reading || disabled} onClick={() => loadVersion(true)}>Áp lại phần tôi đã sửa</Button>
      </div> : <p>Khoản chi hiện chuyển sang chế độ chỉ xem.</p>}
    </section></Card>}
      <Card className="card expense-total-field" id="expense-total" tabIndex={-1}>
        <Label htmlFor="expense-amount">Số tiền khoản chi (VND)</Label>
        <div className="money-field">
          <div className="expense-amount-entry" data-amount={amountText || '0'}>
            <Input id="expense-amount" aria-label="Số tiền đã trả" placeholder="0" inputMode="numeric" value={amountText}
              required aria-invalid={invalid.includes('amount') || error?.section === 'total'} onFocus={event => event.currentTarget.select()} onBlur={() => setAmountEntry(undefined)}
              onChange={event => {
                const entry = event.target.value;
                enterMoney('amount', entry, value => { setAmount(value); setAmountEntry(entry); });
              }} />
          </div>
          <span className="expense-amount-unit" aria-hidden>đ</span>
        </div>
        <div className="expense-amount-steps">{amountSteps.map(([step, label]) => <Button key={step} variant="secondary" type="button" disabled={total + step > maximum}
          onClick={() => { setError(undefined); enterMoney('amount', String(total + step), setAmount); }}>{label}</Button>)}</div>
        {error?.section === 'total' ? errorIn('total') : invalid.includes('amount') && <p className="inline-note error" role="alert">Nhập số nguyên, ví dụ 150.000.</p>}
      </Card>
      <div className="expense-entry">
        <Disclosure title={<h2>Thông tin khoản chi</h2>}>
          <div className="expense-basics" id="expense-details" tabIndex={-1}>
            {errorIn('details')}
            <Label>Tên khoản chi<Input name="title" placeholder="Ví dụ: Ăn tối ở Đà Lạt" value={fields.title} onChange={event => setFields({ ...fields, title: event.target.value })} maxLength={120} required /></Label>
            <div className="field-pair expense-date-category">
              <Label>Danh mục<CategorySelect value={fields.category} onChange={category => setFields({ ...fields, category })} remote={Boolean(data.remote)} /></Label>
              <Label>Ngày chi<Input name="date" type="date" value={fields.date} onChange={event => setFields({ ...fields, date: event.target.value })} required /></Label>
            </div>
          </div>
          <fieldset className="expense-payer" id="expense-payer" tabIndex={-1}>
            <legend aria-label="Ai đã trả tiền?">Người ứng tiền</legend>
            {errorIn('payer')}
            <RadioGroup className="payer-options" name="payer" value={payer} onValueChange={setPayer} aria-label="Người trả">
              {eligible.filter(member => active.some(person => person.id === member.id) || member.id === expense?.payer).map(member => <Label className="payer-option" key={member.id}>
                <RadioGroupItem value={member.id} />
                <Avatar member={member} /><span>{nameOf(data, member.id)}{member.id === me ? ' (bạn)' : ''}{!active.some(person => person.id === member.id) ? groupEqual ? ' · Đã rời nhóm' : ' · Ngừng dùng' : ''}</span>
              </Label>)}
            </RadioGroup>
          </fieldset>
        </Disclosure>
        <Disclosure title={<h2>{automatic ? 'Người chia' : `Người chia (${ids.length}/${eligible.length})`}</h2>}>
        {automatic ? <section className="expense-split-fields" aria-label="Chia đều tự động" id="expense-split" tabIndex={-1}>
          <h2>Khoản cũ chia đều cho cả nhóm</h2>
          {errorIn('split')}
          <Button variant="outline" type="button" className="secondary-button" onClick={() => { setSelected(active.map(member => member.id)); setMode('equal'); setCustomSplit(true); }}>Chọn người cho khoản này</Button>
          <Button asChild variant="ghost" ><a className="text-button" href={tripHref(data, 'so-du')}>Xem số tiền của từng người</a></Button>
        </section> : <fieldset className="expense-split-fields" id="expense-split" aria-label="Chia cho ai?" tabIndex={-1}>
          {errorIn('split')}
          <div className="split-heading">
            <Button variant="ghost" type="button" className="text-button" onClick={() => setSelected(active.every(member => selected.includes(member.id)) ? [] : [...new Set([...selected, ...active.map(member => member.id)])])}>
              {active.every(member => selected.includes(member.id)) ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
            </Button></div>
          <div className="segmented" aria-label="Cách chia">
            <Button variant="ghost" type="button" aria-pressed={mode === 'equal'} onClick={() => setMode('equal')}>Chia đều</Button>
            <Button variant="ghost" type="button" aria-pressed={mode === 'exact'} onClick={() => {
              if (mode === 'equal' && !Object.keys(exact).length) setExact(Object.fromEntries(Object.entries(shares).map(([id, share]) => [id, String(share)])));
              setMode('exact');
            }}>Nhập từng phần</Button>
          </div>
          <div className="split-list">
            {eligible.map(member => <div className="split-row" aria-label={'Phần chia dự kiến của ' + nameOf(data, member.id)} key={member.id}>
              <Label><Checkbox checked={selected.includes(member.id)} onCheckedChange={checked =>
                setSelected(checked === true ? [...selected, member.id] : selected.filter(id => id !== member.id))
              } /><Avatar member={member} /> {nameOf(data, member.id)}{!active.some(person => person.id === member.id) && <small>{groupEqual ? 'Đã rời nhóm' : 'Ngừng dùng'}</small>}</Label>
              {selected.includes(member.id) && (mode === 'equal'
                ? <strong><span className="split-caption">Phải chịu </span><Amount value={shares[member.id]} /></strong>
                : <Input className="split-input" aria-label={'Phần chia của ' + nameOf(data, member.id)} aria-invalid={invalid.includes(member.id)} inputMode="numeric" placeholder="0"
                  value={exact[member.id] ?? ''}
                  onChange={e => enterMoney(member.id, e.target.value, value => setExact(current => ({ ...current, [member.id]: value })))} />
              )}
            </div>)}
          </div>
          {mode === 'equal' && ids.length > 0 && total > 0 && Number.isSafeInteger(total) && <p className="inline-note" aria-live="polite">
            {money(total)} chia đều {ids.length} người. Tổng phần chia {money(assigned)}.
            {total % ids.length !== 0 && ' Phần lẻ được phân bổ theo thứ tự thành viên cố định; chênh lệch tối đa 1đ.'}
          </p>}
          {mode === 'exact' && <p className={'inline-note ' + (difference ? 'error' : 'positive')} aria-live="polite">
            Đã chia {money(assigned)} / {money(total)}. {difference > 0 ? 'Còn thiếu ' + money(difference) : difference < 0 ? 'Vượt ' + money(-difference) : 'Tổng phần chia đã khớp.'}
          </p>}
        </fieldset>}
        </Disclosure>
      </div>
      <Disclosure title={<h2>Ghi chú & hóa đơn</h2>}>
        <Label><span>Ghi chú <span className="optional">(tùy chọn)</span></span><Textarea name="note" placeholder="Thêm ghi chú nếu cần…" value={fields.note} onChange={event => setFields({ ...fields, note: event.target.value })} maxLength={1000} rows={2} /></Label>
      <section className="expense-receipt-fields" aria-label="Ảnh hóa đơn của khoản chi" id="expense-receipts" ref={receiptSection} tabIndex={-1}>
        <h2>Ảnh hóa đơn <span className="optional receipt-counter">{receipts.length}/3 ảnh</span></h2>
        {errorIn('receipts')}
        <p>Tối đa 3 ảnh JPG, PNG hoặc WebP, mỗi ảnh tối đa 5 MiB.</p>
        <Input type="file" accept={receiptTypes.join(',')} multiple hidden disabled={reading || disabled} ref={filePicker} onChange={attach} aria-label="Tệp ảnh hóa đơn" />
        <Input type="file" accept={receiptTypes.join(',')} capture="environment" hidden disabled={reading || disabled} ref={cameraPicker} onChange={attach} aria-label="Máy ảnh hóa đơn" />
        {receipts.length > 0 && <div className="receipt-grid">{receipts.map(receipt => <div key={receipt.id} className="receipt-item">
          <PaymentImage receipt={receipt} actions={receiptActions} label={receipt.name} onOpen={() => setImage(receipt)} />
          <Button variant="ghost" type="button" className="icon-button receipt-remove" disabled={reading || disabled} aria-label={'Bỏ ảnh ' + receipt.name} onClick={() => void removeReceipt(receipt)}><X size={18} aria-hidden /></Button>
        </div>)}</div>}
        {receipts.length < 3 && (!data.remote || receiptActions) && <div className="button-pair">
          <Button variant="outline" type="button" className="secondary-button" disabled={reading || disabled} onClick={() => filePicker.current?.click()}><ImagePlus size={18} aria-hidden /> Tải ảnh hóa đơn</Button>
          <Button variant="outline" type="button" className="secondary-button" disabled={reading || disabled} onClick={() => cameraPicker.current?.click()}><Camera size={18} aria-hidden /> Chụp ảnh</Button>
        </div>}
        {data.remote && !receiptActions && <p role="status">Cần kết nối mạng để tải ảnh hóa đơn.</p>}
        {reading && <p role="status">{progress}</p>}
        {receiptError && <p className="error" role="alert">{receiptError}</p>}
        {receiptError && receiptActions && retryFile.current.length > 0 &&
          <Button variant="outline" type="button" className="secondary-button" disabled={reading || disabled} onClick={() => void addImages(retryFile.current)}>Thử tải ảnh lại</Button>}
      </section>
      </Disclosure>

    </MoneyScreen>
    {image && <Dialog title="Ảnh hóa đơn" onClose={() => setImage(null)}><PaymentImage receipt={image} actions={receiptActions} label={image.name} /></Dialog>}
    {outsideDate && <Dialog title="Ngày chi nằm ngoài ngày của chuyến" onClose={() => setOutsideDate(undefined)}>
      <p>Khoản chi ngày {dateLabel(outsideDate.date)} sẽ được ghi vào chuyến {data.trip.name}.</p>
      <div className="button-pair">
        <Button variant="outline" className="secondary-button" onClick={() => setOutsideDate(undefined)}>Kiểm tra lại</Button>
        <Button variant="default" className="primary-button" disabled={disabled || conflict} onClick={() => persist(outsideDate)}>Lưu với ngày này</Button>
      </div>
    </Dialog>}
  </>;
}

export function ExpenseDetail({ data, expense, update, receiptActions }: { data: Demo; expense: Expense; update: UpdateTrip; receiptActions?: ReceiptActions }) {
  const [voiding, setVoiding] = useState(false);
  const [image, setImage] = useState<Receipt | null>(null);
  const [error, setError] = useState('');
  const receipts = expense.receipts ?? [];
  const shares = expenseShares(data, expense);
  const active = sharingMembers(data);
  const editable = canEditExpense(data, expense);
  const editHref = tripHref(data, 'sua-khoan-chi', expense.id);
  const receiptsHref = editHref + (editHref.includes('?') ? '&' : '?') + 'section=hoa-don';
  function voidExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = String(new FormData(event.currentTarget).get('reason')).trim();
    if (!reason) { setError('Nhập lý do hủy khoản chi.'); return; }
    update(record({ ...data, expenses: data.expenses.map(entry => entry.id === expense.id ? { ...entry, voided: true, voidReason: reason } : entry) },
      'Hủy khoản chi', expense.title + ' · ' + money(expense.amount), '#khoan-chi/' + expense.id),
    { type: 'void-expense', expense, reason }, () => setVoiding(false));
  }

  const personalShare = shares?.[viewerOf(data)];
  return <MoneyScreen className="form-page detail-page expense-detail-page" label="Phần chia và hóa đơn của khoản chi"
    header={<PageTitle title="Chi tiết khoản chi" back={tripHref(data, 'chi-tieu')}>
      <div className="detail-jump"><SectionLinks sections={[{ id: 'bill-receipts', label: 'Hóa đơn' }]} /></div>
    </PageTitle>}>
    <Card asChild ><section className="card field-card detail-summary">
      <Badge className={'tag ' + (expense.voided ? '' : 'mint')}>{expense.voided ? 'Đã hủy' : categories[expense.category]}</Badge>
      <h2>{expense.title}</h2>
      <strong><Amount value={expense.amount} /></strong>
      <dl className="expense-detail-meta"><div><dt>Người ứng tiền</dt><dd>{nameOf(data, expense.payer)}</dd></div><div><dt>Ngày chi</dt><dd>{dateLabel(expense.date)}</dd></div></dl>
      {expense.note && <p className="expense-note"><ReceiptText size={17} aria-hidden /> {expense.note}</p>}
      {expense.voidReason && <p>Lý do hủy: {expense.voidReason}</p>}
      <p>{expense.createdBy && 'Được tạo bởi ' + nameOf(data, expense.createdBy)}{expense.editedBy && ' · Sửa lần cuối bởi ' + nameOf(data, expense.editedBy)}</p>
    </section></Card>
    <section className="card field-card expense-detail-shares" aria-labelledby="bill-shares">
      <div className="section-heading"><h2 id="bill-shares" tabIndex={-1}>Mỗi người phải chịu</h2><Badge className="tag">{shares && `${Object.keys(shares).length} người · `}{expense.mode === 'equal' ? 'Chia đều' : 'Theo số tiền'}</Badge></div>
      {!shares && <p className="inline-note error" role="alert">Chưa đủ dữ liệu phần chia. Tải lại khoản chi để kiểm tra.</p>}
      <div className="detail-share-list">{data.members.filter(member => shares && Object.hasOwn(shares, member.id)).map(member => {
        const value = shares![member.id];
        const historical = !active.some(person => person.id === member.id);
        const payer = member.id === expense.payer;
        return <div key={member.id} className="detail-share" aria-label={'Phần phải chịu của ' + nameOf(data, member.id)}>
          <div className="list-row"><Avatar member={member} /><span className="row-text"><strong>{nameOf(data, member.id)}{member.id === viewerOf(data) && ' (bạn)'}</strong>
            {(payer || historical) && <span>{payer ? 'Đã ứng' : 'Phần được chia'}{historical && (data.remote?.sharingMode === 'group-equal' ? ' · Đã rời nhóm' : ' · Ngừng dùng')}</span>}</span>
            <strong className="row-end"><Amount value={value} /></strong></div>
          <progress aria-label={'Tỷ lệ phần chi của ' + nameOf(data, member.id)} value={value} max={expense.amount} />
        </div>;
      })}</div>
    </section>
    {!expense.voided && <section className="card field-card expense-detail-qr">
      <h2><QrCode size={18} aria-hidden /> QR theo phần chia khoản này</h2>
      {personalShare !== undefined && <p>Phần chia của bạn <strong><Amount value={personalShare} /></strong></p>}
      <p className="inline-note">Xem số dư toàn chuyến để kiểm tra số tiền còn phải chuyển trước khi thanh toán.</p>
      <div className="button-pair">
        <Button asChild variant="outline"><a className="secondary-button compact" href={tripHref(data, 'so-du')} aria-label="Xem số tiền còn cần trả / được nhận">Xem số dư</a></Button>
        <ShareRepaymentQrs data={data} expense={expense} actions={receiptActions} />
      </div>
    </section>}
    <Card asChild ><section className="card field-card" aria-label="Ảnh hóa đơn của khoản chi">
      <h2 id="bill-receipts" tabIndex={-1}><ReceiptText size={18} aria-hidden /> Ảnh hóa đơn <Badge className="tag">{receipts.length}/3 ảnh</Badge></h2>
      {receipts.length ? <>
        <div className="receipt-grid">{receipts.map(receipt => <PaymentImage key={receipt.id} receipt={receipt} actions={receiptActions} label={receipt.name} onOpen={() => setImage(receipt)} />)}</div>
      </> : <p>Khoản chi này chưa có ảnh hóa đơn.</p>}
      {editable && <Button asChild variant="outline" ><a className="secondary-button" href={receiptsHref}>
        <ImagePlus size={18} aria-hidden /> {receipts.length ? 'Quản lý ảnh hóa đơn' : 'Thêm ảnh hóa đơn'}
      </a></Button>}
    </section></Card>
    {editable && <div className="button-pair detail-actions">
      <Button asChild variant="outline"><a className="secondary-button" href={editHref} aria-label="Sửa khoản chi"><Pencil size={17} aria-hidden /> Sửa khoản chi</a></Button>
      <Button variant="destructive" className="danger-button" onClick={() => { setError(''); setVoiding(true); }}><Trash2 size={17} aria-hidden /> Hủy khoản chi</Button>
    </div>}
    {voiding && <Dialog title="Hủy khoản chi?" onClose={() => setVoiding(false)}>
      <p>{nameOf(data, expense.payer)} đã trả {money(expense.amount)} cho khoản này. Số dư của nhóm sẽ được tính lại.</p>
      <form className="field-card dialog-fields" onSubmit={voidExpense}>
        <Label>Lý do hủy<Input name="reason" maxLength={300} required /></Label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="button-pair"><Button variant="outline" type="button" className="secondary-button" onClick={() => setVoiding(false)}>Quay lại</Button><Button variant="destructive" className="danger-button">Xác nhận hủy</Button></div>
      </form>
    </Dialog>}
    {image && <Dialog title="Ảnh hóa đơn" onClose={() => setImage(null)}><PaymentImage receipt={image} actions={receiptActions} label={image.name} /></Dialog>}
  </MoneyScreen>;
}
