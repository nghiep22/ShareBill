'use client';
import { Button } from './components/ui/button';
import { Card } from './components/ui/card';
import { Label } from './components/ui/label';
import { Input } from './components/ui/input';
import { NativeSelect, NativeSelectOption } from './components/ui/native-select';
import { Badge } from './components/ui/badge';

import {
  ArrowDownLeft, ArrowDownUp, ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, ChevronRight,
  CircleCheck, History, MapPin, Plus, QrCode, ReceiptText, Search, Settings2, SlidersHorizontal, UserPlus, Wallet, X,
} from 'lucide-react';
import { useId, useRef, useState, type FormEvent } from 'react';
import {
  activeExpenses, balances, canWrite, categories, dateLabel, dateRange, isOwner, memberFor, money, nameOf, netLabel,
  newId, record, settlementStatus, sharingMembers, suggestions, today, viewerOf, type Demo, type Expense, type Receipt, type Settlement, type Transfer,
} from './model';
import { Amount, Avatar, balanceTone, CategoryIcon, Dialog, Disclosure, Empty, MoneyScreen, PageTitle, SectionLinks } from './ui';
import type { ReceiptActions, UpdateTrip } from './trip-command';
import { PaymentImage, PaymentImagePicker, PaymentQrCard } from './payments';
import { TransferQr } from './transfer-qr';
import { ShareRepaymentQrs } from './share-repayments';
import { tripHref } from './workspace-route';
import { financialSnapshot, transferLimit } from './finance-view';
import { maximumMoney, parsePositiveMoney } from './money-input';
import { usePhoneLayout } from './responsive';
import { StartGuide } from './start-guide';
import { expenseShares } from './expense-sharing';

const sortExpenses = (a: Expense, b: Expense) => b.date.localeCompare(a.date);

function ExpenseRow({ expense, data }: { expense: Expense; data: Demo }) {
  const phone = usePhoneLayout();
  const me = viewerOf(data);
  const shares = expenseShares(data, expense);
  const share = shares?.[me] ?? 0;
  const ownImpact = phone && me && shares && !expense.voided ? (expense.payer === me ? expense.amount : 0) - share : undefined;
  const signed = ownImpact !== undefined && ownImpact !== 0;
  const payer = expense.payer === me ? 'Bạn ứng' : nameOf(data, expense.payer) + ' ứng';
  return <a className={'list-row expense-row ' + (expense.voided ? 'voided' : balanceTone(ownImpact))} href={tripHref(data, 'khoan-chi', expense.id)}>
    <CategoryIcon category={expense.category} />
    <div className="row-text"><strong>{expense.title}</strong>
      <span>{expense.voided ? 'Đã hủy' : payer} <span aria-hidden>·</span> {phone ? dateLabel(expense.date).slice(0, 5) : categories[expense.category]}</span>
    </div>
    <div className="row-end expense-money"><strong className={signed ? 'expense-row-impact' : undefined}><Amount value={signed ? ownImpact : expense.amount} signed={signed} /></strong>
      {signed ? <small>Tổng <Amount value={expense.amount} /></small> : !expense.voided && me && shares && <small>Phần của bạn <Amount value={share} /></small>}
    </div>
    <ChevronRight className="row-chevron" size={16} aria-hidden />
  </a>;
}

function QuickPayment({ data, transfer, actions, balance = false }: { data: Demo; transfer: Transfer; actions: ReceiptActions; balance?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const opening = useRef(false);
  const receiver = memberFor(data, transfer.to);
  async function open() {
    if (!actions.paymentLink || opening.current) return;
    opening.current = true;
    setBusy(true);
    setError('');
    const source = window.location.hash;
    try {
      const link = await actions.paymentLink({ fromParticipantId: transfer.from, toParticipantId: transfer.to, amountMinor: transfer.amount });
      if (window.location.hash === source) window.location.hash = new URL(link.url).hash;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa mở được thanh toán.');
    } finally { opening.current = false; setBusy(false); }
  }
  return <div className={'quick-payment' + (balance ? ' quick-payment-balance' : '')}>
    {receiver?.paymentQrReceiptId && <TransferQr receipt={{ id: receiver.paymentQrReceiptId, name: 'QR nhận tiền' }} actions={actions}
      amount={transfer.amount} label={'QR thanh toán cho ' + receiver.name} recipient={receiver.name} preview />}
    <div className="quick-payment-actions">
      <Button type="button" className="primary-button compact" disabled={busy} onClick={() => void open()}>{busy ? 'Đang mở…' : balance ? 'Thanh toán' : 'Mở thanh toán'}</Button>
      {balance ? <ShareRepaymentQrs data={data} actions={actions} transfer={transfer} /> : <Button asChild variant="outline"><a className="secondary-button compact" href={tripHref(data, 'so-du')}>Số dư</a></Button>}
    </div>
    {error && <p role="alert" className="error">{error}</p>}
  </div>;
}

function TransferRow({ data, transfer }: { data: Demo; transfer: Transfer }) {
  return <>
    <Avatar member={memberFor(data, transfer.from)} />
    <div className="row-text"><strong className="transfer-names">{nameOf(data, transfer.from)} <ArrowRight size={13} aria-label="chuyển cho" /> {nameOf(data, transfer.to)}</strong></div>
    <strong className="row-end"><Amount value={transfer.amount} /></strong>
  </>;
}

export function Overview({ data, loadingExpenses, loadingTransfers }: { data: Demo; loadingExpenses?: boolean; loadingTransfers?: boolean }) {
  const { trip } = data;
  const members = sharingMembers(data);
  const expenses = activeExpenses(data).sort(sortExpenses);
  const me = viewerOf(data);
  const finance = financialSnapshot(data);
  const personal = finance.lines[me];
  const net = personal?.netMinor ?? 0;
  const transfers = suggestions(data);
  const pending = data.remote?.pendingCount ?? data.settlements.filter(item => settlementStatus(item) === 'pending').length;
  return <MoneyScreen label="Thông tin chuyến đi và giao dịch gần đây" header={<>
    <PageTitle title="Tổng quan">
      {canWrite(data) && <Button asChild variant="default" ><a className="primary-button compact overview-add" href={tripHref(data, 'them-khoan-chi')} aria-label="Thêm khoản chi"><Plus size={20} aria-hidden /> <span>Thêm khoản chi</span></a></Button>}
    </PageTitle>
    <div className="summary-grid overview-summary" aria-label="Tóm tắt chi tiêu">
      <a className="summary-card summary-total" href={tripHref(data, 'chi-tieu')}>
        <span className="summary-top"><span className="tile-icon summary-icon"><Wallet size={18} aria-hidden /></span><ArrowUpRight size={17} aria-hidden /></span>
        <span className="summary-label">Tổng chi tiêu</span>
        <strong>{finance.complete ? <Amount value={data.remote!.total} /> : 'Chưa đủ dữ liệu'}</strong>
      </a>
      <a className="summary-card" href={tripHref(data, 'chi-tieu')}>
        <span className="summary-top"><span className="tile-icon summary-icon"><ReceiptText size={18} aria-hidden /></span><ArrowUpRight size={17} aria-hidden /></span>
        <span className="summary-label">Phần chi của bạn</span>
        <strong>{!me ? 'Chưa liên kết' : personal ? <Amount value={personal.owedMinor} /> : 'Chưa đủ dữ liệu'}</strong>
      </a>
      <a className={'summary-card personal' + (net < 0 ? ' negative-card' : '')} href={tripHref(data, 'so-du')}>
        <span className="summary-top"><span className="tile-icon summary-icon"><ArrowDownLeft size={19} aria-hidden /></span><ArrowUpRight size={17} aria-hidden /></span>
        <span className="summary-label">{personal ? netLabel(net) : 'Số dư của bạn'}</span>
        <strong>{!me ? 'Chưa liên kết' : personal ? <Amount value={Math.abs(net)} /> : 'Chưa đủ dữ liệu'}</strong>
      </a>
    </div>
  </>}>
    <Card asChild ><section className="trip-card overview-cover" aria-label="Thông tin chuyến đi">
      <div className={'trip-cover' + (trip.cover ? '' : ' cover-plain')}>
        <div className="trip-cover-top">
          <Button asChild variant="ghost" ><a className="icon-button cover-settings" href={tripHref(data, 'cai-dat')} aria-label="Cài đặt chuyến đi"><Settings2 size={20} aria-hidden /></a></Button>
        </div>
        <div className="trip-cover-text">
          {trip.place && <p><MapPin size={15} aria-hidden /> {trip.place}</p>}
          <h2>{trip.name}</h2>
          <div className="trip-dates"><CalendarDays size={16} aria-hidden /> {dateRange(trip)}
            <span className="trip-status">{data.remote?.suspended ? 'Tạm khóa' : trip.closed ? 'Đã chốt chuyến' : 'Đang mở'}</span>
          </div>
        </div>
      </div>
      <div className="trip-members">
        <a href={tripHref(data, 'thanh-vien')} className="member-preview">
          <span className="avatar-stack">{members.slice(0, 3).map(member => <Avatar key={member.id} member={member} />)}</span>
          <strong>{members.length} thành viên</strong>
        </a>
        <div className="trip-quick-links">
          {canWrite(data) && isOwner(data) && <Button asChild variant="secondary" ><a className="soft-button invite-shortcut" href={tripHref(data, 'loi-moi')}><UserPlus size={17} aria-hidden /> Mời bạn</a></Button>}
          <Button asChild variant="outline" ><a className="secondary-button" href={tripHref(data, 'lich-trinh')}><CalendarDays size={17} aria-hidden /> Lịch trình</a></Button>
        </div>
      </div>
    </section></Card>
    {trip.note && <p className="inline-note trip-note">{trip.note}</p>}
    <div className="overview-sections">
      <Card asChild ><section className="card overview-section" aria-labelledby="recent-title">
        <div className="section-heading"><h2 id="recent-title">Chi tiêu gần đây</h2><Button asChild variant="ghost" ><a className="text-button" href={tripHref(data, 'chi-tieu')}>Xem tất cả <ChevronRight size={16} aria-hidden /></a></Button></div>
        <div className="rows">{loadingExpenses && !expenses.length ? <Empty>Đang tải chi tiêu…</Empty> : expenses.length
          ? expenses.slice(0, 3).map(expense => <ExpenseRow key={expense.id} expense={expense} data={data} />)
          : <Empty>Chuyến đi chưa có khoản chi nào.</Empty>}
        </div>
      </section></Card>
      <Card asChild ><section className="card overview-section" aria-labelledby="suggest-title">
        <div className="section-heading"><h2 id="suggest-title">Gợi ý quyết toán</h2><Button asChild variant="ghost" ><a className="text-button" href={tripHref(data, 'so-du')}>Xem số dư <ChevronRight size={16} aria-hidden /></a></Button></div>
        <div className="rows">{loadingTransfers ? <Empty>Đang tải gợi ý…</Empty> : transfers.length
          ? transfers.slice(0, 3).map(transfer => <div key={transfer.from + '-' + transfer.to} className="list-row"><TransferRow data={data} transfer={transfer} /></div>)
          : <Empty>{finance.balanced ? 'Các thành viên đã cân bằng.' : pending ? 'Có khoản chuyển đang chờ xác nhận.' : 'Chưa có gợi ý đầy đủ. Mở Số dư để kiểm tra và ghi khoản chuyển.'}</Empty>}
        </div>
      </section></Card>
    </div>
  </MoneyScreen>;
}

const normalize = (value: string) => value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

export type ExpenseFilters = { status: string; category: string; payer: string };

export function Expenses({ data, filters, onFilter, onMore, loading, receiptActions }: {
  data: Demo; filters?: ExpenseFilters; onFilter?: (filters: ExpenseFilters) => void; onMore?: () => void; loading?: boolean; receiptActions?: ReceiptActions;
}) {
  const phone = usePhoneLayout();
  const [query, setQuery] = useState('');
  const [localFilters, setLocalFilters] = useState<ExpenseFilters>({ status: 'all', category: '', payer: '' });
  const { status, category, payer } = filters ?? localFilters;
  const [limit, setLimit] = useState(30);
  const [filterOpen, setFilterOpen] = useState(false);
  const [draft, setDraft] = useState<ExpenseFilters>({ status, category, payer });
  function changeFilters(next: ExpenseFilters) {
    setLimit(30);
    (onFilter ?? setLocalFilters)(next);
  }
  const visible = onFilter ? data.expenses : data.expenses.filter(expense =>
    (status === 'all' || (status === 'voided' ? expense.voided : !expense.voided)) &&
    (!category || expense.category === category) && (!payer || expense.payer === payer) &&
    normalize(expense.title + ' ' + expense.note + ' ' + nameOf(data, expense.payer)).includes(normalize(query.trim()))
  ).sort(sortExpenses);
  const page = onFilter ? visible : visible.slice(0, limit);
  const dates = [...new Set(page.map(expense => expense.date))];
  const finance = financialSnapshot(data);
  const me = viewerOf(data);
  const personal = finance.complete ? finance.lines[me] : undefined;
  const members = sharingMembers(data);
  const expenseCount = data.remote?.expenseCount ?? activeExpenses(data).length;
  const payments = suggestions(data).filter(transfer => transfer.from === me &&
    !data.remote?.pendingTransfers?.some(item => item.from === me && item.to === transfer.to));
  const quickPayment = payments.find(transfer => transfer.amount <= maximumMoney && memberFor(data, transfer.to)?.paymentQrReceiptId);
  const count = Number(Boolean(category)) + Number(Boolean(payer)) + Number(status !== 'all');
  const openFilters = () => { setDraft({ status, category, payer }); setFilterOpen(true); };
  function filterFields(value: ExpenseFilters, change: (next: ExpenseFilters) => void) {
    return <>
      <div className="field-pair">
        <Label>Danh mục<NativeSelect aria-label="Danh mục" value={value.category} onChange={event => {
          const next = event.target.value;
          change({ category: next, payer: onFilter ? '' : value.payer, status: onFilter && next && value.status === 'all' ? 'active' : value.status });
        }}><NativeSelectOption value="">Tất cả</NativeSelectOption>
          {Object.entries(categories).filter(([id]) => !onFilter || id !== 'fun').map(([id, label]) => <NativeSelectOption key={id} value={id}>{label}</NativeSelectOption>)}</NativeSelect></Label>
        <Label>Người trả<NativeSelect aria-label="Người trả" value={value.payer} onChange={event => {
          const next = event.target.value;
          change({ category: onFilter ? '' : value.category, payer: next, status: onFilter && next && value.status === 'all' ? 'active' : value.status });
        }}><NativeSelectOption value="">Tất cả</NativeSelectOption>
          {data.members.map(member => <NativeSelectOption value={member.id} key={member.id}>{nameOf(data, member.id)}</NativeSelectOption>)}</NativeSelect></Label>
      </div>
      <div className="filters" aria-label="Trạng thái khoản chi">
        {[['all', 'Tất cả'], ['active', 'Có hiệu lực'], ['voided', 'Đã hủy']].map(([id, label]) =>
          <Button type="button" variant="ghost" key={id} className="pill" aria-pressed={value.status === id} onClick={() => {
            change({ status: id, category: onFilter && id === 'all' ? '' : value.category, payer: onFilter && id === 'all' ? '' : value.payer });
          }}>{label}</Button>)}
      </div>
    </>;
  }
  const filterPanel = <>
    {phone ? <section className="expense-filter-bar" aria-label="Tìm và lọc khoản chi">
      <div className="expense-filter-tools">
        {!onFilter && <Label className="search expense-search"><Search size={18} aria-hidden /><Input type="search" placeholder="Tìm khoản chi, người trả..." value={query} onChange={e => { setQuery(e.target.value); setLimit(30); }} aria-label="Tìm khoản chi hoặc người trả" /></Label>}
        <Button variant="outline" className="expense-filter-toggle" aria-label={count ? `Lọc khoản chi, ${count} bộ lọc đang bật` : 'Lọc khoản chi'} onClick={openFilters}><SlidersHorizontal size={16} aria-hidden />Lọc{count > 0 && <span>{count}</span>}</Button>
      </div>
      {count > 0 && <div className="expense-filter-chips">
        {category && <Button variant="ghost" onClick={() => changeFilters({ status, payer, category: '' })}>{categories[category as keyof typeof categories]}<X size={14} aria-label="Bỏ lọc danh mục" /></Button>}
        {payer && <Button variant="ghost" onClick={() => changeFilters({ status, category, payer: '' })}>{nameOf(data, payer)}<X size={14} aria-label="Bỏ lọc người trả" /></Button>}
        {status !== 'all' && <Button variant="ghost" onClick={() => changeFilters({ status: 'all', category: onFilter ? '' : category, payer: onFilter ? '' : payer })}>{status === 'active' ? 'Có hiệu lực' : 'Đã hủy'}<X size={14} aria-label="Bỏ lọc trạng thái" /></Button>}
      </div>}
      {filterOpen && <Dialog title="Lọc khoản chi" className="mobile-sheet expense-filter-sheet" onClose={() => setFilterOpen(false)} footer={<div className="button-pair"><Button variant="outline" onClick={() => setDraft({ status: 'all', category: '', payer: '' })}>Xóa lọc</Button><Button onClick={() => { changeFilters(draft); setFilterOpen(false); }}>Áp dụng</Button></div>}>
        <div className="field-card">{filterFields(draft, setDraft)}{onFilter && <p className="inline-note">Chọn Danh mục hoặc Người trả cho mỗi lần lọc. Chọn một trong hai sẽ chuyển trạng thái sang Có hiệu lực.</p>}</div>
      </Dialog>}
    </section> : <Card asChild ><section className="card field-card expense-filters" aria-label="Tìm và lọc khoản chi">
      {!onFilter && <Label className="search expense-search"><Search size={19} aria-hidden /><Input type="search" placeholder="Tìm khoản chi hoặc người trả" value={query} onChange={e => { setQuery(e.target.value); setLimit(30); }} aria-label="Tìm khoản chi hoặc người trả" /></Label>}
      {filterFields({ status, category, payer }, changeFilters)}
    </section></Card>}
  </>;
  const entries = <>
    {filterPanel}
    {dates.map(date => {
      const group = page.filter(expense => expense.date === date);
      const total = visible.filter(expense => expense.date === date && !expense.voided).reduce((sum, expense) => sum + expense.amount, 0);
      return <section className="expense-group" key={date} aria-label={phone ? dateLabel(date) : undefined}>
        {!phone && <div className="section-heading"><h2><CalendarDays size={17} aria-hidden /> {dateLabel(date)}</h2>{!onFilter && <Badge className="tag">{money(total)}</Badge>}</div>}
        <Card className="card rows">{group.map(expense => <ExpenseRow key={expense.id} expense={expense} data={data} />)}</Card>
      </section>;
    })}
    {loading && <p role="status">Đang tải khoản chi…</p>}
    {!dates.length && !loading && <Card className="card empty-stack"><ReceiptText size={26} aria-hidden /><Empty>{data.remote?.expenseCount || data.expenses.length ? 'Chưa có khoản chi phù hợp.' : 'Chuyến đi chưa có khoản chi nào.'}</Empty></Card>}
    {(onMore || (!onFilter && visible.length > limit)) && <Button variant="outline" className="secondary-button" disabled={loading} onClick={onMore ?? (() => setLimit(limit + 30))}>Tải thêm khoản chi</Button>}
  </>;
  return <MoneyScreen className="expenses-page" label="Bộ lọc và danh sách khoản chi" scrollKey={`${status}/${category}/${payer}`} header={<>
    <PageTitle title="Chi tiêu" description={expenseCount + ' khoản chi trong chuyến đi'}>
      {canWrite(data) && !phone && <Button asChild variant="default"><a className="primary-button compact" aria-label="Thêm khoản chi" href={tripHref(data, 'them-khoan-chi')}><Plus size={20} aria-hidden />Thêm khoản chi</a></Button>}
    </PageTitle>
    {!phone && <Card asChild><section className="card money-summary expense-overview" aria-label="Tổng chi tiêu của chuyến">
      <span>Tổng chi tiêu của chuyến</span><strong>{finance.complete ? <Amount value={data.remote!.total} /> : 'Chưa đủ dữ liệu'}</strong>
    </section></Card>}
  </>}>
    {phone && <>
      <Disclosure title={<h2 className="expense-summary-title"><span>Tổng chi</span> {finance.complete ? <Amount value={data.remote!.total} /> : 'Chưa đủ dữ liệu'}</h2>}>
        <div className="expense-personal-cards">
          <a href={tripHref(data, 'so-du')} className="money-state-receive"><span><ArrowDownLeft size={16} aria-hidden />Tiền vào</span>
            <strong>{personal ? <Amount value={Math.max(0, personal.netMinor)} signed /> : me ? 'Chưa đủ dữ liệu' : 'Chưa liên kết'}</strong><span className="sr-only">Còn được nhận</span></a>
          <a href={tripHref(data, 'so-du')} className="money-state-pay"><span><ArrowUpRight size={16} aria-hidden />Tiền ra</span>
            <strong>{personal ? <Amount value={Math.min(0, personal.netMinor)} signed /> : me ? 'Chưa đủ dữ liệu' : 'Chưa liên kết'}</strong><span className="sr-only">Còn cần trả</span></a>
        </div>
        <div className="expense-member-preview">
          <a className="avatar-stack" href={tripHref(data, 'thanh-vien')} aria-label="Xem thành viên chuyến đi">
            {members.slice(0, 4).map(member => <Avatar key={member.id} member={member} />)}
            {members.length > 4 && <span className="avatar">+{members.length - 4}</span>}
          </a>
          {canWrite(data) && isOwner(data) && <Button asChild variant="secondary"><a className="soft-button compact" href={tripHref(data, 'loi-moi')} aria-label="Mời bạn vào chuyến"><QrCode size={16} aria-hidden /> Mời nhóm</a></Button>}
        </div>
      </Disclosure>
      {receiptActions?.paymentLink && canWrite(data) && quickPayment && <Disclosure className="expense-quick-payment" title={<h2><QrCode size={19} aria-hidden /> QR thanh toán · <Amount value={quickPayment.amount} /></h2>}>
        <QuickPayment key={quickPayment.to + '/' + quickPayment.amount} data={data} transfer={quickPayment} actions={receiptActions} />
      </Disclosure>}
      {canWrite(data) && expenseCount === 0 && <StartGuide data={data} />}
    </>}
    {phone ? <Disclosure title={<h2>Khoản chi ({expenseCount})</h2>}>{entries}</Disclosure> : entries}
  </MoneyScreen>;
}

export function Balances({ data, update, loading, disabled, receiptActions }: { data: Demo; update: UpdateTrip; loading?: boolean; disabled?: boolean; receiptActions?: ReceiptActions }) {
  const phone = usePhoneLayout();
  const formId = useId();
  const [proof, setProof] = useState<Receipt>();
  const [uploading, setUploading] = useState(false);
  const [selected, setSelected] = useState<{ transfer?: Transfer; ledgerVersion?: number }>();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');
  const finance = financialSnapshot(data);
  const [receivingQrOpen, setReceivingQrOpen] = useState(false);
  const totals = finance.net;
  const me = viewerOf(data);
  const transfers = suggestions(data);
  const orderedTransfers = !phone ? transfers : [...transfers.filter(item => item.from === me || item.to === me), ...transfers.filter(item => item.from !== me && item.to !== me)];
  const transfersReady = !data.remote || data.remote.suggestionsReady === true;
  const pendingTransfers = data.remote?.pendingTransfers ?? data.settlements.filter(item => settlementStatus(item) === 'pending');
  const isPending = (item: Transfer) => pendingTransfers.some(pending => pending.from === item.from && pending.to === item.to);
  const net = totals[me] ?? 0;
  const complete = finance.complete;
  const hasPersonal = complete && Object.hasOwn(totals, me);
  const pending = data.remote?.pendingCount ?? data.settlements.filter(item => settlementStatus(item) === 'pending').length;
  const allSettled = finance.balanced;
  const groupEqual = data.remote?.sharingMode === 'group-equal';
  const allocatedTotal = Object.values(finance.lines).reduce((sum, row) => sum + (row.allocatedOwedMinor ?? 0), 0);
  const hasSelected = groupEqual && allocatedTotal > 0;
  const group = sharingMembers(data);
  const visibleMembers = data.members.filter(member => !groupEqual || group.some(person => person.id === member.id) ||
    finance.lines[member.id] && [finance.lines[member.id].paidMinor, finance.lines[member.id].owedMinor, finance.lines[member.id].sentMinor, finance.lines[member.id].receivedMinor].some(value => value > 0));
  const singleParticipant = complete && (groupEqual ? group.length : data.members.length) === 1 && data.remote!.total > 0 &&
    visibleMembers.every(member => member.id === (groupEqual ? group : data.members)[0].id);
  const withoutCosts = new Set((!groupEqual || hasSelected) && complete && data.remote!.total > 0 ? data.members.filter(member => {
    const row = finance.lines[member.id];
    return !member.inactive && [row.owedMinor, row.paidMinor, row.sentMinor, row.receivedMinor].every(value => value === 0);
  }).map(member => member.id) : []);
  const noPersonalCost = hasPersonal && withoutCosts.has(me);
  const withoutCostNames = [...withoutCosts].slice(0, 3).map(id => nameOf(data, id)).join(', ') +
    (withoutCosts.size > 3 ? ' và ' + (withoutCosts.size - 3) + ' người khác' : '');
  const emptyTransferTitle = singleParticipant ? 'Chưa có khoản cần chuyển giữa các thành viên' : !allSettled ? 'Chưa có gợi ý chuyển tiền' :
    withoutCosts.size > 0 ? 'Chưa có khoản cần chuyển theo phần chia đã lưu' : 'Mọi người đã cân bằng.';
  const debtors = data.members.filter(member => totals[member.id] < 0 && (isOwner(data) || member.id === me));
  const creditors = data.members.filter(member => totals[member.id] > 0);
  const cap = transferLimit(totals[from] ?? 0, totals[to] ?? 0);
  const transfer = selected?.transfer ?? (cap > 0 ? { from, to, amount: cap } : undefined);
  const ownPayment = Boolean(data.remote && transfer?.from === me);
  const matchingPending = transfer ? pendingTransfers.filter(item => item.from === transfer.from && item.to === transfer.to) : [];
  const alreadyRecorded = matchingPending.length > 0;
  const pendingHref = tripHref(data, 'quyet-toan') + '?status=pending';
  const stale = selected?.ledgerVersion !== undefined && selected.ledgerVersion !== data.remote?.ledgerVersion;
  const quickTransfer = receiptActions?.paymentLink && canWrite(data) && !disabled && transfers.find(item => item.from === me && item.amount <= maximumMoney && !isPending(item) &&
    memberFor(data, item.to)?.paymentQrReceiptId);

  function open(transfer?: Transfer) {
    if (!transfersReady || disabled || transfer && isPending(transfer)) return;
    setSelected({ transfer: transfer && { ...transfer, amount: Math.min(transfer.amount, maximumMoney) }, ledgerVersion: data.remote?.ledgerVersion });
    setFrom(debtors[0]?.id ?? '');
    setTo(creditors[0]?.id ?? '');
    setError('');
    setProof(undefined);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !transfer || stale || !complete || disabled || uploading || alreadyRecorded || !transfersReady) return;
    if (ownPayment && !proof) { setError('Thêm ảnh chuyển khoản trước khi báo đã chuyển.'); return; }
    const amount = parsePositiveMoney(String(new FormData(event.currentTarget).get('amount') ?? ''));
    if (amount === undefined || amount > transfer.amount) {
      setError('Nhập số nguyên VND từ 1đ đến ' + money(transfer.amount) + ', ví dụ 10.000.');
      const amountInput = event.currentTarget.elements.namedItem('amount');
      if (amountInput instanceof HTMLInputElement) {
        amountInput.focus({ preventScroll: true });
        amountInput.scrollIntoView({ block: 'center' });
      }
      return;
    }
    const entry: Settlement = { ...transfer, amount, id: newId(), confirmed: false, date: today(data.trip.timezone), recordedBy: me, receipts: proof ? [proof] : [] };
    update(record({ ...data, settlements: [entry, ...data.settlements] }, 'Ghi nhận chuyển tiền', nameOf(data, entry.from) + ' → ' + nameOf(data, entry.to) + ' · ' + money(amount), '#quyet-toan'),
      { type: 'record-settlement', transfer: entry, receipts: entry.receipts, ledgerVersion: selected.ledgerVersion }, () => { setSelected(undefined); setProof(undefined); window.location.hash = tripHref(data, 'quyet-toan'); });
  }
  const canRecord = complete && canWrite(data) && debtors.length > 0 && creditors.length > 0;
  return <MoneyScreen className="balance-page" label="Gợi ý chuyển tiền và số dư thành viên" header={<>
    <PageTitle title="Số dư & quyết toán">
      {!phone && <Button asChild variant="outline" ><a className="secondary-button compact" href={tripHref(data, 'quyet-toan')}><History size={18} aria-hidden /> Lịch sử</a></Button>}
    </PageTitle>
    <Card className={'summary-card money-summary balance-hero ' + balanceTone(hasPersonal ? net : undefined, noPersonalCost)}>
      <span className={phone ? 'balance-state-badge' : 'summary-label'}>{noPersonalCost ? 'Bạn chưa có chi phí phải chịu' : hasPersonal ? netLabel(net) : 'Số dư của bạn'}</span>
      <strong>{hasPersonal ? <Amount value={phone ? net : Math.abs(net)} signed={phone} /> : me ? 'Chưa đủ dữ liệu' : 'Chưa liên kết'}</strong>
      {phone && hasPersonal && <>
        <small>Số dư toàn chuyến của {nameOf(data, me)}</small>
        <dl className="balance-mini-ledger"><div><dt>Đã ứng</dt><dd><Amount value={finance.lines[me].paidMinor} /></dd></div><div><dt>Phải chịu</dt><dd><Amount value={finance.lines[me].owedMinor} /></dd></div></dl>
      </>}
      {phone && hasPersonal && <details className="balance-personal-details"><summary>Chi tiết số dư<ChevronDown size={16} aria-hidden /></summary><dl className="personal-ledger">{[['Đã ứng', finance.lines[me].paidMinor], ['Phải chịu', finance.lines[me].owedMinor], ['Đã chuyển', finance.lines[me].sentMinor], ['Đã nhận', finance.lines[me].receivedMinor]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd><Amount value={Number(value)} /></dd></div>)}</dl></details>}
    </Card>
    {!phone && <div className="balance-actions">
      <SectionLinks sections={[{ id: 'balance-transfers', label: 'Cần chuyển' }, { id: 'balance-members', label: 'Theo thành viên' }]} />
      {canRecord &&
        <Button variant="default" className="primary-button compact" disabled={disabled || !transfersReady} onClick={() => open()}>Chuyển trả</Button>}
    </div>}
  </>}>
    {noPersonalCost && <Button asChild variant="ghost" ><a className="text-button" href={tripHref(data, 'chi-tieu')}>Xem khoản chi để chia lại <ChevronRight size={15} aria-hidden /></a></Button>}
    {!me && <Card className="card field-card">
      <p className="balance-link-help">Tài khoản chưa liên kết với người chia tiền.</p>
      <Button asChild variant="ghost" ><a className="text-button" href={tripHref(data, 'thanh-vien', 'tai-khoan')}>Xem tài khoản trong chuyến <ChevronRight size={15} aria-hidden /></a></Button>
    </Card>}
    {pending > 0 && <Button asChild variant="ghost" ><a className="text-button" href={pendingHref}>{pending} khoản đang chờ xác nhận <ChevronRight size={15} aria-hidden /></a></Button>}
    <section aria-label="Số tiền cần chuyển" className={phone ? 'card balance-transfer-panel' : undefined}>
      <div className="section-heading"><h2 id="balance-transfers" tabIndex={-1} aria-label="Số tiền cần chuyển">{phone ? 'Gợi ý chuyển khoản' : 'Số tiền cần chuyển'}</h2>
        {phone && <Button asChild variant="ghost"><a className="text-button" href={tripHref(data, 'quyet-toan')}>Lịch sử chuyển tiền <ChevronRight size={15} aria-hidden /></a></Button>}
      </div>
      {loading && <p role="status">Đang tải gợi ý chuyển tiền…</p>}
      {!loading && !transfers.length && <Card className="card field-card transfer-empty">
        <h3>{allSettled && !withoutCosts.size ? <CircleCheck size={23} aria-hidden /> : <Wallet size={23} aria-hidden />}{emptyTransferTitle}</h3>
        {allSettled && !singleParticipant && withoutCosts.size > 0 && <p><b>Chưa có chi phí phải chịu:</b> {withoutCostNames}.</p>}
        {singleParticipant ? <>
          <p>Hiện chuyến chỉ có 1 người chia tiền là <b>{nameOf(data, (groupEqual ? group : data.members)[0].id)}</b>. Toàn bộ <Amount value={data.remote!.total} /> được tính cho người này nên số cần chuyển là <Amount value={0} />.</p>
        </> : allSettled && data.remote!.total > 0 ?
          <p>Không còn khoản cần chuyển theo phần chia đã lưu.</p> :
          <p>{!complete ? 'Chưa đủ dữ liệu số dư.' : pending ? 'Có khoản chuyển đang chờ xác nhận.' : allSettled ? 'Chuyến chưa có khoản chi.' : 'Chưa có gợi ý chuyển tiền.'}</p>}
        {complete && !data.trip.closed && <div className="money-actions">
          {singleParticipant && isOwner(data) && canWrite(data) && <Button asChild variant="default" ><a className="primary-button compact" href={tripHref(data, groupEqual ? 'loi-moi' : 'thanh-vien', groupEqual ? undefined : 'them-nguoi')}>{groupEqual ? 'Mời bạn vào nhóm' : 'Thêm người chia tiền'}</a></Button>}
          {data.remote!.total > 0 && <Button asChild variant="outline" ><a className="secondary-button compact" href={tripHref(data, 'chi-tieu')}>{groupEqual ? 'Xem khoản chi' : 'Xem và sửa khoản chi'}</a></Button>}
          {data.remote!.total === 0 && canWrite(data) && <Button asChild variant="default" ><a className="primary-button compact" href={tripHref(data, 'them-khoan-chi')}>Thêm khoản chi</a></Button>}
          {allSettled && !singleParticipant && isOwner(data) && <Button asChild variant="outline" ><a className="secondary-button compact" href={tripHref(data, 'cai-dat')}>Chốt chuyến đi</a></Button>}
        </div>}
      </Card>}
      {!phone && complete && transfers.length > 0 && <ShareRepaymentQrs data={data} actions={receiptActions} disabled={disabled || loading} />}
      <div className={phone ? 'balance-suggestion-list' : 'transfer-grid'}>{!loading && complete && orderedTransfers.map(suggestion => phone ? <Card className="balance-suggestion-row" key={suggestion.from + '-' + suggestion.to}>
        <span className="transfer-avatars"><Avatar member={memberFor(data, suggestion.from)} /><ArrowRight size={14} aria-hidden /><Avatar member={memberFor(data, suggestion.to)} /></span>
        {canWrite(data) && (isOwner(data) || suggestion.from === me) && !isPending(suggestion) ? <Button variant="ghost" className="balance-suggestion-info" disabled={disabled} aria-label={suggestion.from === me ? 'Chuyển khoản' : 'Ghi nhận thay'} title={suggestion.from === me ? 'Chuyển khoản' : 'Ghi nhận thay'} onClick={() => open(suggestion)}>
          <span>{nameOf(data, suggestion.from)} → {nameOf(data, suggestion.to)}</span><strong><Amount value={suggestion.amount} /></strong><ChevronRight size={16} aria-hidden />
        </Button> : <div className="balance-suggestion-info"><span>{nameOf(data, suggestion.from)} → {nameOf(data, suggestion.to)}</span><strong><Amount value={suggestion.amount} /></strong></div>}
        {isPending(suggestion) ? <Button asChild variant="ghost"><a className="text-button" href={pendingHref}>Xem khoản đang chờ</a></Button> : suggestion === quickTransfer && receiptActions ?
          <QuickPayment key={suggestion.to + '/' + suggestion.amount} data={data} actions={receiptActions} transfer={suggestion} balance /> :
          <ShareRepaymentQrs data={data} actions={receiptActions} disabled={disabled || loading} transfer={suggestion} />}
      </Card> : <Card className="card transfer-card" key={suggestion.from + '-' + suggestion.to}>
        <div className="list-row"><TransferRow data={data} transfer={suggestion} /></div>
        {canWrite(data) && (isOwner(data) || suggestion.from === me) && (isPending(suggestion)
          ? <Button asChild variant="secondary" ><a className="soft-button transfer-button" href={pendingHref}><History size={16} aria-hidden /> Xem khoản đang chờ</a></Button>
          : <Button variant="secondary" className="soft-button transfer-button" disabled={disabled} onClick={() => open(suggestion)}><ArrowDownUp size={16} aria-hidden /> {data.remote ? suggestion.from === me ? 'Chuyển khoản' : 'Ghi nhận thay' : 'Ghi nhận đã chuyển'}</Button>)}
      </Card>)}</div>
      {phone && <div className="balance-transfer-actions">
        {canRecord && <Button variant="ghost" className="text-button" disabled={disabled || !transfersReady} onClick={() => open()}>Chuyển trả</Button>}
        {data.remote && memberFor(data, me) && <Button variant="ghost" className="text-button" onClick={() => {
          setReceivingQrOpen(true);
          const target = document.getElementById('balance-payment-qr');
          target?.focus({ preventScroll: true });
          target?.scrollIntoView({ block: 'start' });
        }}><QrCode size={17} aria-hidden />QR nhận tiền</Button>}
      </div>}
    </section>
    <section className={phone ? 'card balance-members-panel' : undefined}>
      <div className="section-heading"><h2 id="balance-members" tabIndex={-1} aria-label="Số tiền của từng thành viên">{phone ? 'Số dư từng người' : 'Số tiền của từng thành viên'}</h2><Badge className="tag">{visibleMembers.length} người</Badge></div>
      <Card className="card rows">{visibleMembers.map(member => {
        const total = totals[member.id];
        const row = finance.lines[member.id];
        if (total === undefined) return <div className="list-row" key={member.id}><Avatar member={member} />
          <div className="row-text"><strong>{member.name}</strong><span>Chưa có dữ liệu số dư</span></div></div>;
        return <section className={'balance-member ' + balanceTone(total, withoutCosts.has(member.id))} aria-label={'Số dư của ' + nameOf(data, member.id)} key={member.id}>
          {phone ? <details className="balance-member-disclosure"><summary className="list-row">
            <Avatar member={member} />
            <span className="row-text"><strong className="balance-member-name">{nameOf(data, member.id)}{member.id === me ? ' (bạn)' : ''}{member.inactive && ' · Ngừng dùng'}</strong><small>Ứng {money(row.paidMinor)} · Chịu {money(row.owedMinor)}</small></span>
            <span className="balance-member-end"><strong><Amount value={total} signed /></strong><span className="balance-member-status">{total > 0 ? 'Được nhận' : total < 0 ? 'Cần trả' : withoutCosts.has(member.id) ? 'Chưa có chi phí phải chịu' : 'Đã cân bằng'}</span></span><ChevronDown className="balance-expand-icon" size={16} aria-hidden />
          </summary><dl className="balance-breakdown">{[['Phải chịu', row.owedMinor], ['Đã ứng', row.paidMinor], ['Đã chuyển', row.sentMinor], ['Đã nhận', row.receivedMinor]].map(([label, value]) =>
            <div key={label}><dt>{label}</dt><dd><Amount value={Number(value)} /></dd></div>)}</dl></details> : <><div className="list-row"><Avatar member={member} />
            <span className="row-text"><strong>{nameOf(data, member.id)}{member.id === me ? ' (bạn)' : ''}{member.inactive && ' · Ngừng dùng'}</strong><span>{total > 0 ? 'Được nhận' : total < 0 ? 'Cần trả' : withoutCosts.has(member.id) ? 'Chưa có chi phí phải chịu' : 'Đã cân bằng'}</span></span>
            <strong className={'row-end ' + (total < 0 ? 'negative' : total > 0 ? 'positive' : '')}><Amount value={Math.abs(total)} /></strong>
          </div>
          <dl className="balance-breakdown">{[['Phải chịu', row.owedMinor], ['Đã ứng', row.paidMinor], ['Đã chuyển', row.sentMinor], ['Đã nhận', row.receivedMinor]].map(([label, value]) =>
            <div key={label}><dt>{label}</dt><dd><Amount value={Number(value)} /></dd></div>)}</dl></>}
        </section>;
      })}</Card>
    </section>
    <div id="balance-payment-qr" className="balance-payment-qr" tabIndex={-1}>{phone && data.remote && memberFor(data, me) ? <details className="balance-receiving-qr" open={receivingQrOpen} onToggle={event => setReceivingQrOpen(event.currentTarget.open)}>
      <summary><QrCode size={20} aria-hidden /><span>QR nhận tiền của bạn</span><ChevronDown size={18} aria-hidden /></summary>
      <PaymentQrCard data={data} update={update} actions={receiptActions} disabled={disabled} />
    </details> : <PaymentQrCard data={data} update={update} actions={receiptActions} disabled={disabled} />}</div>
    {selected && <Dialog title={ownPayment ? 'Chuyển khoản trả thành viên' : 'Ghi nhận đã chuyển tiền'} onClose={() => { if (!uploading) setSelected(undefined); }} summary={transfer && <section className="payment-amount" aria-label="Số tiền cần chuyển cho người nhận">
      <span>Số tiền cần chuyển</span>
      <strong><Amount value={transfer.amount} /></strong>
      <span>{nameOf(data, transfer.from)} → {nameOf(data, transfer.to)}</span>
    </section>} footer={alreadyRecorded
      ? <Button asChild variant="default" ><a className="primary-button" href={pendingHref}>Xem và xử lý khoản đang chờ</a></Button>
      : <>
        {ownPayment && !proof && <p role="status">Thiếu ảnh chuyển khoản.</p>}
        {uploading && <p role="status">Đang xử lý ảnh, vui lòng chờ…</p>}
        <Button variant="default" type="submit" form={formId} className="primary-button" disabled={disabled || uploading || stale || !transfer || !complete || !transfersReady || Boolean(ownPayment && !proof)}>{ownPayment ? 'Gửi báo đã chuyển khoản' : 'Ghi nhận'}</Button>
      </>}>
      <form id={formId} className="field-card dialog-fields" onSubmit={save}>
        {!selected.transfer && <div className="field-pair">
          <Label>Người chuyển<NativeSelect aria-label="Người chuyển" value={from} disabled={uploading || Boolean(proof)} onChange={event => setFrom(event.target.value)}>{debtors.map(member => <NativeSelectOption value={member.id} key={member.id}>{nameOf(data, member.id)}</NativeSelectOption>)}</NativeSelect></Label>
          <Label>Người nhận<NativeSelect aria-label="Người nhận" value={to} disabled={uploading || Boolean(proof)} onChange={event => setTo(event.target.value)}>{creditors.map(member => <NativeSelectOption value={member.id} key={member.id}>{nameOf(data, member.id)}</NativeSelectOption>)}</NativeSelect></Label>
        </div>}
        {alreadyRecorded ? <Card asChild ><section className="field-card payment-pending" aria-label="Khoản chuyển đang chờ xác nhận">
          <h3>Đã có khoản chuyển đang chờ xác nhận</h3>
          <p>Khoản chuyển này đã được ghi nhận và đang chờ xác nhận.</p>
          <ul>{matchingPending.map((item, index) => <li key={index}>Số tiền đã ghi nhận: <b><Amount value={item.amount} /></b></li>)}</ul>
        </section></Card> : <>
        {ownPayment && transfer && <Card asChild ><section className="field-card payment-qr-section">
          <h3>QR nhận tiền của {nameOf(data, transfer.to)}</h3>
          {memberFor(data, transfer.to)?.paymentQrReceiptId ? <TransferQr receipt={{ id: memberFor(data, transfer.to)!.paymentQrReceiptId!, name: 'QR người nhận' }} actions={receiptActions} amount={transfer.amount} recipient={nameOf(data, transfer.to)} label={'QR nhận tiền của ' + nameOf(data, transfer.to)} />
            : <p>Người nhận chưa thêm QR.</p>}
        </section></Card>}
        {transfer && <Label>Số tiền đã chuyển (VND)<Input key={transfer.from + '/' + transfer.to} inputMode="numeric" name="amount" defaultValue={new Intl.NumberFormat('vi-VN').format(transfer.amount)} onChange={() => setError('')} required /></Label>}
        {error && <p className="error" role="alert">{error}</p>}
        {ownPayment && receiptActions && <PaymentImagePicker receipt={proof} onChange={setProof} actions={receiptActions} label="Ảnh chuyển khoản" busy={uploading} onBusy={setUploading} disabled={disabled} />}
        {ownPayment && !receiptActions && <p role="status">Cần kết nối mạng để tải ảnh chuyển khoản.</p>}
        {data.remote && !ownPayment && <p>Đang ghi nhận thay người chuyển.</p>}
        </>}
        {stale && <p className="error" role="alert">Số dư đã thay đổi. Đóng hộp thoại rồi kiểm tra khoản chuyển mới.</p>}
      </form>
    </Dialog>}
  </MoneyScreen>;
}

export type SettlementFilter = 'pending' | 'confirmed' | 'cancelled' | 'void';

export function Settlements({ data, update, onMore, loading, remoteFilter, onFilter, disabled, receiptActions }: {
  data: Demo; update: UpdateTrip; onMore?: () => void; loading?: boolean; remoteFilter?: SettlementFilter; onFilter?: (status: SettlementFilter) => void; disabled?: boolean;
  receiptActions?: ReceiptActions;
}) {
  const formId = useId();
  const [viewing, setViewing] = useState<Settlement>();
  const [localFilter, setLocalFilter] = useState<SettlementFilter>('pending');
  const filter = remoteFilter ?? localFilter;
  const setFilter = onFilter ?? setLocalFilter;
  const [selected, setSelected] = useState<{ item: Settlement; status: 'confirmed' | 'cancelled' | 'void'; ledgerVersion?: number } | null>(null);
  const [error, setError] = useState('');
  const totals = balances(data);
  const finance = financialSnapshot(data);
  const me = viewerOf(data);
  const owner = isOwner(data);
  const actor = data.remote?.actorUid ?? me;
  const recipient = (item: Settlement) => item.to === me && (owner || !data.remote || item.recordedBy !== actor);
  const stale = selected?.status === 'confirmed' && selected.ledgerVersion !== data.remote?.ledgerVersion;
  const entries = data.settlements.filter(item => settlementStatus(item) === filter || (!onFilter && filter === 'cancelled' && settlementStatus(item) === 'void'));
  const labels = { pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', cancelled: 'Đã hủy', void: 'Đã hủy hiệu lực' };
  const actions = { confirmed: 'Xác nhận đã nhận tiền', cancelled: 'Hủy khoản chuyển', void: 'Hủy hiệu lực khoản chuyển' };

  function open(item: Settlement, status: 'confirmed' | 'cancelled' | 'void') {
    setSelected({ item, status, ledgerVersion: data.remote?.ledgerVersion });
    setError('');
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || stale || disabled || !financialSnapshot(data).complete) return;
    const { item, status } = selected;
    if (status === 'confirmed' && ((totals[item.from] ?? 0) > -item.amount || (totals[item.to] ?? 0) < item.amount)) {
      setError('Số dư đã thay đổi. Hãy hủy khoản chuyển này và xem gợi ý mới.');
      return;
    }
    const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim();
    if (status === 'void' && !reason) { setError('Nhập lý do hủy hiệu lực.'); return; }
    const entry = { ...item, status, confirmed: status === 'confirmed', reason, confirmedBy: status === 'confirmed' ? me : item.confirmedBy };
    update(record({ ...data, settlements: data.settlements.map(item => item.id === entry.id ? entry : item) }, actions[status], nameOf(data, entry.from) + ' → ' + nameOf(data, entry.to) + ' · ' + money(entry.amount), '#quyet-toan'),
      { type: 'settlement-status', item, status, reason, ledgerVersion: selected.ledgerVersion },
      () => { setSelected(null); setFilter(!onFilter && status === 'void' ? 'cancelled' : status); });
  }

  return <MoneyScreen className="settlement-history-page" label="Danh sách giao dịch" scrollKey={filter} header={<>
    <PageTitle title="Lịch sử chuyển tiền" back={tripHref(data, 'so-du')} />
    {finance.complete && Object.hasOwn(finance.net, me) && <Card asChild ><section className={'card money-summary settlement-summary ' + balanceTone(finance.net[me])} aria-label="Công nợ còn lại của bạn">
      <h2>{finance.net[me] > 0 ? 'Còn được nhận' : finance.net[me] < 0 ? 'Còn cần trả' : 'Đã cân bằng'}</h2>
      <strong><Amount value={Math.abs(finance.net[me])} /></strong>
    </section></Card>}
    <div className={'segmented compact-segments ' + (onFilter ? 'four-segments' : 'three-segments')} aria-label="Trạng thái chuyển tiền">
      {(onFilter ? ['pending', 'confirmed', 'cancelled', 'void'] as const : ['pending', 'confirmed', 'cancelled'] as const).map(status =>
        <Button variant="ghost" key={status} aria-pressed={filter === status} onClick={() => setFilter(status)}>{labels[status]}</Button>)}
    </div>
  </>}>
    {loading && <p role="status">Đang tải giao dịch…</p>}
    {!entries.length && !loading && <Card className="card empty-stack"><History size={25} aria-hidden /><Empty>Chưa có khoản chuyển trong trạng thái này.</Empty></Card>}
    <div className="transfer-grid">{entries.map(item => {
      const status = settlementStatus(item);
      return <Card className="card transfer-card" key={item.id}>
        <div className="list-row"><TransferRow data={data} transfer={item} /></div>
        {status === 'pending' && <p className="settlement-amount-note">Số tiền ghi nhận cho khoản chuyển này: <b><Amount value={item.amount} /></b></p>}
        <div className="settlement-meta">{item.date && <span>{dateLabel(item.date)}</span>}{item.recordedBy && <span>{nameOf(data, item.recordedBy)} ghi nhận</span>}
          {item.confirmedBy && <span>{nameOf(data, item.confirmedBy)} {item.confirmationMode === 'owner_on_behalf' ? 'xác nhận thay' : 'xác nhận đã nhận'}{item.confirmedAt && ' · ' + dateLabel(item.confirmedAt.slice(0, 10))}</span>}</div>
        {item.reason && <p className="settlement-meta">Lý do: {item.reason}</p>}
        {item.receipts?.length && (item.from === me || item.to === me) ? <Button variant="ghost" className="text-button payment-proof-button" onClick={() => setViewing(item)}><ReceiptText size={16} aria-hidden /> Xem ảnh chuyển khoản</Button> : null}
        <div className="transfer-footer">
          <Badge className={'tag ' + (status === 'confirmed' ? 'money-state-balanced' : status === 'pending' ? 'money-state-pending' : 'money-state-cancelled')}>{labels[status]}</Badge>
          {canWrite(data) && status === 'pending' && <>
            {(owner || (item.recordedBy ?? item.from) === actor) && <Button variant="ghost" className="text-button muted" onClick={() => open(item, 'cancelled')}>Hủy</Button>}
            {(recipient(item) || owner && !item.receipts?.length) && <Button variant="ghost" className="text-button" onClick={() => open(item, 'confirmed')}><CircleCheck size={16} aria-hidden /> {recipient(item) ? 'Xác nhận đã nhận tiền' : 'Xác nhận thay'}</Button>}
          </>}
          {canWrite(data) && owner && status === 'confirmed' && <Button variant="ghost" className="text-button" onClick={() => open(item, 'void')}>Hủy hiệu lực</Button>}
        </div>
      </Card>;
    })}</div>
    {onMore && <Button variant="outline" className="secondary-button" disabled={loading} onClick={onMore}>Tải thêm giao dịch</Button>}
    {viewing && <Dialog title="Ảnh chuyển khoản" onClose={() => setViewing(undefined)} summary={<section className="payment-amount">
      <span>Số tiền đã ghi nhận</span><strong><Amount value={viewing.amount} /></strong><span>{nameOf(data, viewing.from)} → {nameOf(data, viewing.to)}</span>
    </section>} footer={canWrite(data) && recipient(viewing) && settlementStatus(viewing) === 'pending' && <Button variant="default" className="primary-button" disabled={disabled} onClick={() => { setViewing(undefined); open(viewing, 'confirmed'); }}>Xác nhận đã nhận tiền</Button>}>
      {viewing.receipts?.map(receipt => <PaymentImage key={receipt.id} receipt={receipt} actions={receiptActions} label={receipt.name} />)}
    </Dialog>}
    {selected && <Dialog title={selected.status === 'confirmed' && !recipient(selected.item) ? 'Xác nhận thay người nhận?' : actions[selected.status] + '?'} onClose={() => setSelected(null)} summary={<section className="payment-amount" aria-label="Số tiền xác nhận của khoản chuyển">
        <span>{selected.status === 'confirmed' ? 'Số tiền xác nhận cho khoản này' : 'Số tiền của khoản chuyển'}</span>
        <strong><Amount value={selected.item.amount} /></strong>
        <span>{nameOf(data, selected.item.from)} → {nameOf(data, selected.item.to)}</span>
        {selected.item.date && <span>Khoản ghi nhận ngày {dateLabel(selected.item.date)}</span>}
      </section>} footer={<div className="button-pair"><Button variant="outline" type="button" className="secondary-button" onClick={() => setSelected(null)}>Quay lại</Button><Button variant="default" type="submit" form={formId} disabled={disabled || Boolean(stale) || !financialSnapshot(data).complete} className={selected.status === 'confirmed' ? 'primary-button' : 'danger-button'}>Xác nhận</Button></div>}>
      {selected.status === 'confirmed' && selected.item.receipts?.map(receipt => <PaymentImage key={receipt.id} receipt={receipt} actions={receiptActions} label={receipt.name} />)}
      {selected.status === 'confirmed' ? !recipient(selected.item) && <p>Đang xác nhận thay người nhận.</p>
        : <p>{selected.status === 'void' ? 'Số dư sẽ được tính lại sau khi hủy hiệu lực.' : 'Khoản chuyển sẽ được hủy và giữ trong lịch sử.'}</p>}
      <form id={formId} className="field-card dialog-fields" onSubmit={save}>
        {selected.status === 'void' && <Label>Lý do<Input name="reason" maxLength={300} required /></Label>}
        {(error || stale) && <p className="error" role="alert">{stale ? 'Số dư đã thay đổi. Đóng hộp thoại và kiểm tra lại.' : error}</p>}
      </form>
    </Dialog>}
  </MoneyScreen>;
}
