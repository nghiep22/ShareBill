'use client';
import { Button } from './components/ui/button';
import { Card } from './components/ui/card';
import { Label } from './components/ui/label';
import { Input } from './components/ui/input';
import { Textarea } from './components/ui/textarea';
import { NativeSelect, NativeSelectOption } from './components/ui/native-select';

import { ArrowRight, CalendarDays, ChevronRight, CircleHelp, Eye, EyeOff, History, LockKeyhole, Luggage, Mail, MapPin, Plus, RefreshCw, UserRound } from 'lucide-react';
import { useContext, useId, useState, type FormEvent } from 'react';
import type { LocalWorkspace, Profile } from './local-workspace';
import { activeExpenses, dateRange, defaultTimezone, nameOf, type Demo, type Trip } from './model';
import { Amount, Empty, MutationFeedback, PageTitle, TravelSky } from './ui';
import { usePhoneLayout } from './responsive';
import { authRoute, tripHref } from './workspace-route';
import { appName } from './brand';
import { AppWordmark } from './app-wordmark';

function compactDates(trip: Trip) {
  const label = dateRange(trip);
  return trip.start && trip.end && trip.start !== trip.end && trip.start.slice(0, 4) === trip.end.slice(0, 4)
    ? label.replace('/' + trip.start.slice(0, 4), '') : label;
}

export function Trips({ state, onOpen, onStatus, remoteArchived, onMore, loading, onRefresh }: {
  state: LocalWorkspace; onOpen: (id: string) => void; onStatus?: (archived: boolean) => void;
  remoteArchived?: boolean; onMore?: () => void; loading?: boolean; onRefresh?: () => void;
}) {
  const phone = usePhoneLayout();
  const [localArchived, setLocalArchived] = useState(false);
  const archived = remoteArchived ?? localArchived;
  const setArchived = onStatus ?? setLocalArchived;
  const trips = Object.entries(state.trips).filter(([, data]) => data.trip.closed === archived);
  return <>
    <PageTitle title="Chuyến đi của tôi">
      {phone ? <div className="page-actions">
        <Button variant="ghost" type="button" className="icon-button" onClick={onRefresh} disabled={loading} aria-label="Làm mới chuyến đi"><RefreshCw size={19} aria-hidden /></Button>
        <Button asChild variant="ghost" ><a className="icon-button" href="#tro-giup?from=chuyen-di" aria-label="Trợ giúp"><CircleHelp size={19} aria-hidden /></a></Button>
        <Button asChild variant="ghost" ><a className="icon-button" href="#tai-khoan" aria-label="Tài khoản"><UserRound size={19} aria-hidden /></a></Button>
      </div> : <Button asChild variant="default" ><a className="primary-button compact" href="#tao-chuyen"><Plus size={19} aria-hidden /> Tạo chuyến đi</a></Button>}
    </PageTitle>
    <div className="segmented compact-segments" aria-label="Trạng thái chuyến đi">
      <Button variant="ghost" aria-pressed={!archived} onClick={() => setArchived(false)}>Đang mở</Button>
      <Button variant="ghost" aria-pressed={archived} onClick={() => setArchived(true)}>Đã chốt</Button>
    </div>
    <div className="trip-grid">
      {trips.map(([id, data]) => <Card asChild key={id}><Button variant="ghost" key={id} className="trip-card trip-tile" onClick={() => onOpen(id)}>
        {phone ? <>
          <span className="trip-tile-heading"><strong>{data.trip.name}</strong><span className="trip-state-badge" data-status={data.remote?.suspended ? 'suspended' : data.trip.closed ? 'archived' : 'active'}>{data.remote?.suspended ? 'Tạm khóa' : data.trip.closed ? 'Đã chốt' : 'Đang mở'}</span></span>
          <span className="trip-tile-location"><MapPin size={15} aria-hidden />{data.trip.place || 'Chưa chọn địa điểm'}</span>
          <span className="trip-tile-metrics"><span><small>Thời gian</small><span>{compactDates(data.trip)}</span></span><span><small>Tổng chi ({data.remote?.equalParticipantIds?.length ?? data.remote?.participantCount ?? data.members.filter(member => !member.inactive).length} người)</small><strong><Amount value={data.remote?.total ?? activeExpenses(data).reduce((sum, expense) => sum + expense.amount, 0)} /></strong></span></span>
        </> : <><span className={`trip-cover ${data.trip.cover ? '' : 'cover-plain'}`}>
          <span className="trip-status" data-status={data.remote?.suspended ? 'suspended' : data.trip.closed ? 'archived' : 'active'}><span />{data.remote?.suspended ? 'Tạm khóa' : data.trip.closed ? 'Đã chốt' : 'Đang mở'}</span>
          <strong>{data.trip.name}</strong>
        </span>
        <span className="trip-tile-body">
          <span><MapPin size={15} aria-hidden /> {data.trip.place || 'Chưa chọn địa điểm'}</span>
          <span><CalendarDays size={15} aria-hidden /> {dateRange(data.trip)}</span>
          <span className="trip-tile-total"><span>{data.remote?.equalParticipantIds?.length ?? data.remote?.participantCount ?? data.members.filter(member => !member.inactive).length} thành viên <span aria-hidden>·</span> <Amount value={data.remote?.total ?? activeExpenses(data).reduce((sum, expense) => sum + expense.amount, 0)} /></span><ChevronRight size={18} aria-hidden /></span>
        </span></>}
      </Button></Card>)}
    </div>
    {loading && <p role="status">Đang tải chuyến đi…</p>}
    {!trips.length && !loading && !onMore && <Card className="card empty-stack"><Luggage size={27} aria-hidden /><Empty>{archived ? 'Chưa có chuyến đi đã chốt.' : 'Bạn chưa có chuyến đi đang mở.'}</Empty>
      {!archived && <Button asChild variant="outline" ><a className="secondary-button" href="#tao-chuyen">Tạo chuyến đầu tiên</a></Button>}
    </Card>}
    {onMore && <Button variant="outline" className="secondary-button" disabled={loading} onClick={onMore}>Tải thêm chuyến đi</Button>}
    {phone && <div className="trip-list-action form-action"><Button asChild variant="default" ><a className="primary-button" href="#tao-chuyen"><Plus size={20} aria-hidden /> Tạo chuyến đi</a></Button></div>}
  </>;
}

export function TripFields({ trip, disabled, optionalCollapsed }: { trip?: Trip; disabled?: boolean; optionalCollapsed?: boolean }) {
  const timezone = trip?.timezone ?? defaultTimezone;
  const supported = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
  const timezones = [...new Set([defaultTimezone, 'UTC', timezone, ...supported])];
  const planning = <>
    <Label>Địa điểm<Input name="place" defaultValue={trip?.place} placeholder="Thành phố hoặc khu vực" maxLength={150} disabled={disabled} /></Label>
    <div className="field-pair">
      <Label>Ngày bắt đầu<Input name="start" type="date" defaultValue={trip?.start} disabled={disabled} /></Label>
      <Label>Ngày kết thúc<Input name="end" type="date" defaultValue={trip?.end} disabled={disabled} /></Label>
    </div>
    <Label>Ghi chú<Textarea name="note" defaultValue={trip?.note} maxLength={1000} rows={3} disabled={disabled} /></Label>
    <Label>Múi giờ<NativeSelect name="timezone" aria-label="Múi giờ" defaultValue={timezone} disabled={disabled}>
      {timezones.map(item => <NativeSelectOption key={item} value={item}>{item === defaultTimezone ? 'Giờ Việt Nam' : item.replaceAll('_', ' ')}</NativeSelectOption>)}
    </NativeSelect></Label>
  </>;
  return <>
    <Label>Tên chuyến đi<Input name="name" defaultValue={trip?.name} placeholder="Ví dụ: Cuối tuần ở Đà Lạt" maxLength={100} required disabled={disabled} /></Label>
    {optionalCollapsed ? <details className="optional-fields"><summary>Ngày, địa điểm và múi giờ</summary><Card className="field-card">{planning}</Card></details> : planning}
  </>;
}

export function readTripFields(form: HTMLFormElement, previous?: Trip): Trip | string {
  const fields = new FormData(form);
  const name = String(fields.get('name')).trim();
  const start = String(fields.get('start'));
  const end = String(fields.get('end'));
  if (!name) return 'Nhập tên chuyến đi.';
  if (Boolean(start) !== Boolean(end)) return 'Chọn cả ngày bắt đầu và ngày kết thúc.';
  if (start > end) return 'Ngày kết thúc cần từ ngày bắt đầu trở đi.';
  return { ...previous, name, start, end, closed: previous?.closed ?? false, place: String(fields.get('place')).trim(),
    note: String(fields.get('note')).trim(), timezone: String(fields.get('timezone') ?? defaultTimezone) };
}

export function CreateTrip({ profile, onCreate, remote }: { profile?: Profile; onCreate: (trip: Trip, name: string) => void; remote?: boolean }) {
  const [error, setError] = useState('');
  const { busy } = useContext(MutationFeedback);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trip = readTripFields(event.currentTarget);
    if (typeof trip === 'string') { setError(trip); return; }
    const name = String(new FormData(event.currentTarget).get('owner')).trim();
    if (!name) { setError('Nhập tên của bạn trong chuyến.'); return; }
    onCreate(trip, name);
  }
  return <div className="form-page create-trip-page">
    <PageTitle title="Tạo chuyến đi" back="#chuyen-di?list=1" />
    <form className="card field-card" onSubmit={submit}>
      <TripFields optionalCollapsed={remote} />
      <Label>Tên của bạn trong chuyến<Input name="owner" defaultValue={profile?.name} maxLength={80} required /></Label>
      <p className="inline-note">Đơn vị chi tiêu: VND</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="form-action"><Button variant="default" className="primary-button" disabled={busy}><Plus size={19} aria-hidden />{busy ? 'Đang tạo chuyến…' : 'Tạo chuyến đi'}</Button></div>
    </form>
  </div>;
}

function AuthHero({ title }: { title: string }) {
  return <header className="travel-banner auth-hero"><TravelSky />
    <div className="brand auth-brand"><AppWordmark /></div><h1>{title}</h1>
  </header>;
}

export function SignIn({ registering, onSubmit, busy = false, invite, payment }: {
  registering: boolean; onSubmit: (profile: Profile, password: string) => void; busy?: boolean; invite?: string; payment?: string;
}) {
  const [error, setError] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const passwordId = useId();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get('email')).trim();
    const name = registering ? String(fields.get('name')).trim() : email.split('@')[0];
    if (!name) { setError('Nhập tên hiển thị.'); return; }
    onSubmit({ name, email }, String(fields.get('password')));
  }
  const loginHref = '#' + authRoute('dang-nhap', invite, payment);
  const registerHref = '#' + authRoute('dang-ky', invite, payment);
  return <div className="form-page auth-page">
    <AuthHero title={registering ? 'Tạo tài khoản' : 'Đăng nhập'} />
    <section className="auth-sheet">
      <nav className="segmented auth-mode" aria-label="Tài khoản"><a href={loginHref} aria-current={!registering ? 'page' : undefined}>Đăng nhập</a><a href={registerHref} aria-current={registering ? 'page' : undefined}>Đăng ký</a></nav>
      <form className="auth-fields" onSubmit={submit} aria-busy={busy}>
        {registering && <Label>Tên hiển thị<span className="auth-input"><UserRound size={16} aria-hidden /><Input name="name" placeholder="Ví dụ Minh Anh" autoComplete="name" maxLength={80} required disabled={busy} /></span></Label>}
        <Label>Email<span className="auth-input"><Mail size={16} aria-hidden /><Input name="email" type="email" autoComplete="email" placeholder="ban@example.com" maxLength={254} required disabled={busy} /></span></Label>
        <div className="password-field">
          <div className="auth-password-heading"><Label htmlFor={passwordId}>Mật khẩu</Label>
            {!registering && <a href={'#' + authRoute('quen-mat-khau', invite, payment)}>Quên mật khẩu?</a>}
          </div>
          <div className="password-control auth-input">
            <LockKeyhole size={16} aria-hidden />
            <Input id={passwordId} name="password" type={passwordVisible ? 'text' : 'password'} placeholder={registering ? 'Tối thiểu 8 ký tự' : undefined} minLength={registering ? 8 : 1} maxLength={128} autoComplete={registering ? 'new-password' : 'current-password'} required disabled={busy} />
            <Button variant="ghost" className="password-toggle" type="button" disabled={busy} aria-label={passwordVisible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={passwordVisible} aria-controls={passwordId} onClick={() => setPasswordVisible(visible => !visible)}>
              {passwordVisible ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
            </Button>
          </div>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <Button variant="default" className="primary-button" disabled={busy}>{busy ? registering ? 'Đang tạo tài khoản…' : 'Đang đăng nhập…' : registering ? 'Tạo tài khoản' : 'Đăng nhập'} <ArrowRight size={17} aria-hidden /></Button>
      </form>
      <p className="auth-switch"><a href={registering ? loginHref : registerHref}><span>{registering ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}</span> {registering ? 'Đăng nhập' : 'Đăng ký'}</a></p>
    </section>
  </div>;
}

export function PasswordReset({ busy, onSubmit, invite, payment }: { busy: boolean; onSubmit: (email: string, onSent: () => void) => void; invite?: string; payment?: string }) {
  const [sent, setSent] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const email = String(new FormData(event.currentTarget).get('email')).trim();
    onSubmit(email, () => setSent(true));
  }
  return <div className="form-page auth-page">
    <AuthHero title="Quên mật khẩu" />
    <section className="auth-sheet">
      {sent ? <p role="status">Nếu email này đã được đăng ký, hướng dẫn đặt lại mật khẩu sẽ được gửi tới hộp thư của bạn. Hãy kiểm tra cả thư rác.</p> : <>
        <p>Nhập email dùng cho tài khoản {appName} để nhận hướng dẫn đặt lại mật khẩu.</p>
        <form className="form-stack field-card auth-fields" onSubmit={submit} aria-busy={busy}>
          <Label>Email đăng ký<Input name="email" type="email" autoComplete="email" placeholder="ban@example.com" maxLength={254} required disabled={busy} /></Label>
          <Button variant="default" className="primary-button" disabled={busy}>{busy ? 'Đang gửi yêu cầu…' : 'Gửi hướng dẫn'} <ArrowRight size={17} aria-hidden /></Button>
        </form>
      </>}
      <Button asChild variant="ghost" ><a className="text-button" href={'#' + authRoute('dang-nhap', invite, payment)}>Về đăng nhập</a></Button>
    </section>
  </div>;
}

const activityTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });

export function ActivityScreen({ data, onMore, loading }: { data: Demo; onMore?: () => void; loading?: boolean }) {
  const [limit, setLimit] = useState(30);
  const items = data.activity ?? [];
  return <>
    <PageTitle title="Hoạt động chuyến đi" description={data.trip.name} back={tripHref(data, 'tong-quan')} />
    <Card className="card rows activity-list">
      {!items.length && <Empty>Chưa có hoạt động trong chuyến đi.</Empty>}
      {(data.remote ? items : items.slice(0, limit)).map(item => <article className="list-row" key={item.id}>
        <span className="tile-icon"><History size={19} aria-hidden /></span>
        <div className="row-text"><strong>{item.href ? <a href={item.href}>{item.title}</a> : item.title}</strong>
          {item.detail && <span>{item.detail}</span>}<span>{item.actorName ?? nameOf(data, item.actor)} · <time dateTime={item.at}>{activityTime.format(new Date(item.at))}</time></span></div>
      </article>)}
    </Card>
    {(onMore || (!data.remote && items.length > limit)) && <Button variant="outline" className="secondary-button" disabled={loading} onClick={onMore ?? (() => setLimit(limit + 30))}>Tải thêm hoạt động</Button>}
  </>;
}
