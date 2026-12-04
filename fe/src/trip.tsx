'use client';
import { Button } from './components/ui/button';
import { Card } from './components/ui/card';
import { Label } from './components/ui/label';
import { Input } from './components/ui/input';
import { NativeSelect, NativeSelectOption } from './components/ui/native-select';
import { Badge } from './components/ui/badge';
import { Textarea } from './components/ui/textarea';

import { CalendarDays, Check, ChevronLeft, ChevronRight, History, Lightbulb, Link2, LockKeyhole, MapPin, Pencil, Plus, RotateCcw, Send, Smartphone, Trash2, Users } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  canWrite, dateLabel, dateRange, isOwner, nameOf, newId, ownerOf, record,
  today, viewerOf, type Demo, type Plan,
} from './model';
import { readTripFields, TripFields } from './screens';
import { Dialog, Empty, PageTitle } from './ui';
import { usePhoneLayout } from './responsive';
import type { ItineraryChange, UpdateTrip } from './trip-command';
import { tripHref } from './workspace-route';
import { financialSnapshot } from './finance-view';
import { appName } from './brand';

export function Itinerary({ data, update, loading, disabled, saving, readError, selectedDay, onDayChange }: {
  data: Demo; update: UpdateTrip; loading?: boolean; disabled?: boolean; saving?: boolean;
  readError?: string;
  selectedDay?: string; onDayChange?: (day: string) => void;
}) {
  const phone = usePhoneLayout();
  const first = data.trip.start || data.plans.map(plan => plan.day).sort()[0] || today(data.trip.timezone);
  const [localDay, setLocalDay] = useState(first);
  const day = selectedDay ?? localDay;
  const selectDay = onDayChange ?? setLocalDay;
  const dayStrip = useRef<HTMLDivElement>(null);
  const suggestionsPanel = useRef<HTMLDetailsElement>(null);
  const [editing, setEditing] = useState<(Partial<Plan> & { ideaId?: string; version?: number }) | null>(null);
  const [remove, setRemove] = useState<(Plan & { version?: number }) | null>(null);
  const [viewingId, setViewingId] = useState<string>();
  const viewing = data.plans.find(plan => plan.id === viewingId);
  const [memberView, setMemberView] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const ownerView = isOwner(data) && !memberView;
  const writable = canWrite(data) && (!data.remote || data.remote.itineraryVersion !== undefined);
  const managing = ownerView && writable;
  const locked = Boolean(disabled || loading);
  const version = data.remote?.itineraryVersion;
  const itineraryChanged = Boolean(editing && editing.version !== undefined && editing.version !== version);
  const serverActivity = editing?.id ? data.plans.find(plan => plan.id === editing.id) : undefined;
  const removalChanged = Boolean(remove && remove.version !== undefined && remove.version !== version);
  const currentRemoval = remove ? data.plans.find(plan => plan.id === remove.id) : undefined;
  const days = new Set([first, day, ...data.plans.map(plan => plan.day)]);
  const cursor = new Date(first + 'T00:00:00Z');
  for (let index = 0; index < 14 && cursor.toISOString().slice(0, 10) <= data.trip.end; index++) {
    days.add(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  const dayOptions = [...days].sort();
  const dayIndex = dayOptions.indexOf(day);
  const plans = data.plans.filter(plan => plan.day === day).sort((a, b) => a.time.localeCompare(b.time));
  const scheduledDays = [...new Set(data.plans.map(plan => plan.day))].sort();
  const tripDays = data.trip.start && data.trip.end ? Math.round((Date.parse(data.trip.end) - Date.parse(data.trip.start)) / 86400000) + 1 : undefined;
  const tripDay = Math.round((Date.parse(day) - Date.parse(first)) / 86400000) + 1;

  function stepDay(direction: number) {
    const date = new Date(day + 'T00:00:00Z');
    date.setUTCDate(date.getUTCDate() + direction);
    if (date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999) return;
    selectDay(date.toISOString().slice(0, 10));
  }

  useEffect(() => {
    const strip = dayStrip.current;
    const selected = strip?.children[dayIndex];
    if (!strip || !selected) return;
    const track = strip.getBoundingClientRect();
    const button = selected.getBoundingClientRect();
    const inset = 5;
    if (button.left < track.left + inset) strip.scrollLeft += button.left - track.left - inset;
    else if (button.right > track.right - inset) strip.scrollLeft += button.right - track.right + inset;
  }, [day, dayIndex]);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || !managing || locked || itineraryChanged) return;
    const fields = new FormData(event.currentTarget);
    const title = String(fields.get('title')).trim();
    if (!title) { setError('Nhập tên hoạt động.'); return; }
    const activity = { day: String(fields.get('day')), title,
      time: String(fields.get('time')), place: String(fields.get('place')).trim(), note: String(fields.get('note')).trim() };
    const plan = { ...activity, id: editing.id ?? newId(), suggestionId: editing.ideaId ?? editing.suggestionId };
    const change: ItineraryChange = editing.id ? { ...activity, action: 'edit-activity', id: editing.id }
      : { ...activity, action: 'add-activity', suggestionId: editing.ideaId };
    update(record({ ...data, plans: editing.id ? data.plans.map(item => item.id === plan.id ? plan : item) : [...data.plans, plan],
      ideas: editing.ideaId ? (data.ideas ?? []).map(idea => idea.id === editing.ideaId ? { ...idea, scheduled: true } : idea) : data.ideas },
      editing.id ? 'Sửa lịch trình' : 'Thêm hoạt động vào lịch trình', title, '#lich-trinh'),
      { type: 'itinerary', change, version: editing.version }, () => { selectDay(plan.day); setEditing(null); });
  }

  function suggest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!writable || locked) return;
    const form = event.currentTarget;
    const title = String(new FormData(form).get('title')).trim();
    if (!title) { setNotice('Nhập điểm đến hoặc hoạt động đề xuất.'); return; }
    const by = data.remote?.actorUid ?? (ownerView || !isOwner(data) ? viewerOf(data) : data.members.find(member => member.id !== ownerOf(data) && !member.inactive && member.linked)?.id);
    if (!by) return;
    const idea = { id: newId(), title, by };
    const next = record({ ...data, viewerId: by, ideas: [...(data.ideas ?? []), idea] }, 'Đề xuất điểm đến', title, '#lich-trinh');
    update({ ...next, viewerId: data.viewerId }, { type: 'itinerary', change: { action: 'suggest', title } },
      () => { form.reset(); setNotice('Đã lưu đề xuất.'); });
  }

  return <div className="itinerary-page">
    <PageTitle title="Lịch trình chuyến đi" description={data.trip.name} back={tripHref(data, 'tong-quan')}>
      {phone && tripDays && tripDays > 0 && <Badge className="trip-duration">{tripDays} ngày</Badge>}
      {!phone && managing && <Button variant="default" className="primary-button compact" disabled={locked} onClick={() => { setError(''); setEditing({ version }); }}><Plus size={18} aria-hidden /> Thêm hoạt động</Button>}
    </PageTitle>
    {isOwner(data) && !data.remote && <div className="segmented compact-segments" aria-label="Góc nhìn lịch trình">
      <Button variant="ghost" aria-pressed={!memberView} onClick={() => { setMemberView(false); setNotice(''); }}>Chủ chuyến</Button>
      <Button variant="ghost" aria-pressed={memberView} onClick={() => { setMemberView(true); setNotice(''); }}>Góc nhìn thành viên</Button>
    </div>}
    {loading && <p className="inline-note" role="status">Đang cập nhật lịch trình…</p>}
    <Card asChild ><section className="card field-card itinerary-controls" aria-label="Chọn ngày xem lịch trình">
      {!phone && <Label className="itinerary-day-picker">Ngày xem lịch trình
        <Input type="date" data-pwa-view-control disabled={saving} value={day} onChange={event => { if (event.target.value) selectDay(event.target.value); }} />
      </Label>}
      {phone ? <>
        <div className="itinerary-date-row" role="group" aria-label="Chuyển ngày lịch trình">
          <Button variant="secondary" type="button" className="icon-button" aria-label="Ngày trước" disabled={saving} onClick={() => stepDay(-1)}><ChevronLeft size={18} aria-hidden /></Button>
          <Label className="itinerary-current-date"><CalendarDays size={17} aria-hidden /><span aria-hidden>{dateLabel(day)}{tripDay > 0 && ` · Ngày ${tripDay}`}</span><Input type="date" aria-label="Ngày xem lịch trình" data-pwa-view-control disabled={saving} value={day} onChange={event => { if (event.target.value) selectDay(event.target.value); }} /></Label>
          <Button variant="secondary" type="button" className="icon-button" aria-label="Ngày sau" disabled={saving} onClick={() => stepDay(1)}><ChevronRight size={18} aria-hidden /></Button>
        </div>
        {scheduledDays.length > 0 && <div className="itinerary-scheduled-days"><span>Ngày có lịch</span><div className="itinerary-day-chips">{scheduledDays.map(date => <Button variant="ghost" key={date} type="button" aria-pressed={date === day} disabled={saving} onClick={() => selectDay(date)}>{dateLabel(date).slice(0, 5)}</Button>)}</div><Label className="itinerary-scheduled-picker"><span className="visually-hidden">Ngày có hoạt động</span><NativeSelect data-pwa-view-control aria-label="Ngày có hoạt động" value={scheduledDays.includes(day) ? day : ''} disabled={saving}
          onChange={event => { if (event.target.value) selectDay(event.target.value); }}>
          <NativeSelectOption value="" disabled>Chọn ngày có lịch</NativeSelectOption>{scheduledDays.map(date => <NativeSelectOption key={date} value={date}>{dateLabel(date)}</NativeSelectOption>)}
        </NativeSelect></Label></div>}
      </> : <div className="filters itinerary-days" role="group" aria-label="Ngày trong lịch trình" ref={dayStrip}>
        {dayOptions.map(date => <Button variant="ghost" className="pill" key={date} disabled={saving} aria-pressed={date === day} onClick={() => selectDay(date)}><CalendarDays size={15} aria-hidden /> {dateLabel(date)}</Button>)}
      </div>}
    </section></Card>
    {phone && <div className="itinerary-actions">
      {managing && <Button className="primary-button" disabled={locked} onClick={() => { setError(''); setEditing({ version }); }}><Plus size={18} aria-hidden />Thêm hoạt động</Button>}
      <Button variant="outline" className="secondary-button" onClick={() => {
        if (suggestionsPanel.current) { suggestionsPanel.current.open = true; suggestionsPanel.current.scrollIntoView({ block: 'start' }); }
      }}><Lightbulb size={18} aria-hidden />Đề xuất</Button>
    </div>}
    <section className="itinerary-sheet">
      <div className="section-heading"><h2>{phone ? 'Hoạt động trong ngày' : `Lộ trình ngày ${dateLabel(day)}`}</h2><Badge className="tag">{plans.length} {phone ? 'điểm đến' : 'hoạt động'}</Badge></div>
      <div className="timeline">
        {plans.map(plan => <article className="timeline-event" key={plan.id}>
          <time dateTime={plan.time}>{plan.time}</time><span className="timeline-dot" />
          {phone ? <Card asChild ><Button variant="ghost" type="button" className="card timeline-card timeline-open" aria-label={'Xem hoạt động ' + plan.title} onClick={() => setViewingId(plan.id)}>
            <div><h3>{plan.title}</h3>{plan.place && <p><MapPin size={15} aria-hidden /> {plan.place}</p>}</div><ChevronRight size={18} aria-hidden />
          </Button></Card> : <Card className="card timeline-card">
            <div><h3>{plan.title}</h3>{plan.place && <p><MapPin size={15} aria-hidden /> {plan.place}</p>}{plan.note && <p>{plan.note}</p>}</div>
            {managing && <div className="row-controls"><Button variant="ghost" className="icon-button" disabled={locked} aria-label={'Sửa ' + plan.title} onClick={() => { setError(''); setEditing({ ...plan, version }); }}><Pencil size={17} aria-hidden /></Button>
              <Button variant="ghost" className="icon-button" disabled={locked} aria-label={'Xóa ' + plan.title} onClick={() => setRemove({ ...plan, version })}><Trash2 size={17} aria-hidden /></Button></div>}
          </Card>}
        </article>)}
        {!plans.length && <Card className="card"><Empty>Chưa có hoạt động cho ngày này.</Empty></Card>}
      </div>
    </section>
    <details className="itinerary-proposals" open={!phone} ref={suggestionsPanel}>
    <summary><Lightbulb size={18} aria-hidden />Đề xuất điểm đến</summary>
    <Card asChild ><section className="card field-card itinerary-suggestions">
      <h2>Đề xuất điểm đến</h2>
      {!ownerView && writable && (!memberView || data.members.some(member => member.id !== ownerOf(data) && !member.inactive && member.linked)) &&
        <form className="inline-form" onSubmit={suggest}><Input name="title" aria-label="Điểm đến đề xuất" placeholder="Bạn muốn ghé đâu?" maxLength={100} required disabled={locked} /><Button variant="default" className="primary-button" disabled={locked}><Send size={16} aria-hidden /> Gửi đề xuất</Button></form>}
      {notice && <p role="status">{notice}</p>}
      {!(data.ideas ?? []).length && <p>Chưa có đề xuất.</p>}
      {(data.ideas ?? []).map(idea => <div className="idea-row" key={idea.id}>
        <div><strong>{idea.title}</strong><p>{idea.author ?? nameOf(data, idea.by)}{idea.declined ? ' · Đã từ chối' : idea.scheduled ? ' · Đã lên lịch' : ' · Đang chờ duyệt'}</p></div>
        {managing && !idea.declined && !idea.scheduled && <Button variant="ghost" className="text-button" disabled={locked} onClick={() => update(record({
          ...data, ideas: (data.ideas ?? []).map(entry => entry.id === idea.id ? { ...entry, declined: true } : entry),
        }, 'Từ chối đề xuất', idea.title, '#lich-trinh'), { type: 'itinerary', change: { action: 'decline-suggestion', id: idea.id } })}>Từ chối</Button>}
        {managing && !idea.declined && !idea.scheduled && <Button variant="secondary" className="soft-button" disabled={locked} onClick={() => { setError(''); setEditing({ ideaId: idea.id, title: idea.title, note: 'Đề xuất của ' + (idea.author ?? nameOf(data, idea.by)), version }); }}>Lên lịch</Button>}
      </div>)}
    </section></Card>
    </details>
    {viewingId && <Dialog title="Chi tiết hoạt động" onClose={() => setViewingId(undefined)}>
      {viewing ? <>
        <h3>{viewing.title}</h3><p>{dateLabel(viewing.day)} · {viewing.time}</p>
        {viewing.place && <p><MapPin size={18} aria-hidden /> {viewing.place}</p>}
        {viewing.note && <p className="support-message">{viewing.note}</p>}
        {readError && <p role="alert">{readError}</p>}
        {managing && <div className="button-pair">
          <Button variant="outline" className="secondary-button" disabled={locked} onClick={() => { setViewingId(undefined); setError(''); setEditing({ ...viewing, version }); }}><Pencil size={18} aria-hidden /> Sửa hoạt động</Button>
          <Button variant="destructive" className="danger-button" disabled={locked} onClick={() => { setViewingId(undefined); setRemove({ ...viewing, version }); }}><Trash2 size={18} aria-hidden /> Xóa hoạt động</Button>
        </div>}
      </> : <p>Hoạt động đã được gỡ khỏi lịch trình.</p>}
    </Dialog>}
    {editing && <Dialog title={editing.id ? 'Sửa hoạt động' : 'Thêm hoạt động'} onClose={() => setEditing(null)}>
      {readError && <p className="inline-note error" role="alert">{readError}</p>}
      <form className="field-card dialog-fields" onSubmit={save}>
        {itineraryChanged && <section className="inline-note" aria-label="Xung đột lịch trình">
          <p>Lịch trình đã thay đổi. Kiểm tra dữ liệu mới trước khi áp lại phần đang nhập.</p>
          {serverActivity && <p>{serverActivity.title} · {dateLabel(serverActivity.day)} · {serverActivity.time} · {serverActivity.place}</p>}
          {editing.id && !serverActivity ? <p>Hoạt động đã được gỡ khỏi lịch trình.</p>
            : <Button variant="outline" className="secondary-button" type="button" disabled={locked || !managing} onClick={() => setEditing({ ...editing, version })}>Áp bản nhập lên lịch mới</Button>}
        </section>}
        <Label>Hoạt động<Input name="title" maxLength={100} defaultValue={editing.title} required disabled={locked} /></Label>
        <div className="field-pair"><Label>Ngày<Input name="day" type="date" defaultValue={editing.day ?? day} required disabled={locked} /></Label>
          <Label>Giờ<Input name="time" type="time" defaultValue={editing.time} required disabled={locked} /></Label></div>
        <Label>Địa điểm<Input name="place" maxLength={150} defaultValue={editing.place} disabled={locked} /></Label>
        <Label>Ghi chú<Textarea name="note" rows={2} maxLength={500} defaultValue={editing.note} disabled={locked} /></Label>
        {error && <p className="error" role="alert">{error}</p>}
        <Button variant="default" className="primary-button" disabled={locked || !managing || itineraryChanged}>Lưu hoạt động</Button>
      </form>
    </Dialog>}
    {remove && <Dialog title="Xóa hoạt động?" onClose={() => setRemove(null)}>
      {readError && <p className="inline-note error" role="alert">{readError}</p>}
      <p>{remove.title} sẽ được gỡ khỏi lịch trình ngày {dateLabel(remove.day)}.</p>
      {removalChanged && <section className="inline-note" aria-label="Thay đổi trước khi xóa">
        {currentRemoval ? <>
          <p>Lịch trình vừa thay đổi. Kiểm tra hoạt động mới nhất trước khi xóa.</p>
          <p>{currentRemoval.title} · {dateLabel(currentRemoval.day)} · {currentRemoval.time}</p>
          <Button variant="outline" className="secondary-button" disabled={locked || !managing} onClick={() => setRemove({ ...currentRemoval, version })}>Kiểm tra hoạt động mới nhất</Button>
        </> : <p>Hoạt động này đã được gỡ khỏi lịch trình.</p>}
      </section>}
      <Button variant="destructive" className="danger-button" disabled={locked || !managing || removalChanged || !currentRemoval} onClick={() => {
        if (locked || !managing || removalChanged || !currentRemoval) return;
        update(record({
          ...data, plans: data.plans.filter(item => item.id !== remove.id),
          ideas: data.ideas?.map(idea => idea.id === remove.suggestionId ? { ...idea, scheduled: false } : idea),
        }, 'Xóa hoạt động khỏi lịch trình', remove.title, '#lich-trinh'),
        { type: 'itinerary', change: { action: 'remove-activity', id: remove.id }, version: remove.version }, () => setRemove(null));
      }}>Xóa hoạt động</Button>
    </Dialog>}
  </div>;
}

export function Settings({ data, update, disabled }: { data: Demo; update: UpdateTrip; disabled?: boolean }) {
  const phone = usePhoneLayout();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<{ closing: boolean; version?: number }>();
  const [form, setForm] = useState(() => ({ base: data.trip, values: data.trip, version: data.remote?.version }));
  const formRef = useRef<HTMLFormElement>(null);
  const owner = isOwner(data);
  const editing = owner && canWrite(data);
  const conflict = Boolean(form.version !== undefined && data.remote && data.remote.version > form.version);
  const settled = financialSnapshot(data).balanced;

  function loadVersion(keepChanges: boolean) {
    const server = data.trip;
    const values = { ...server };
    const draft = keepChanges && formRef.current ? new FormData(formRef.current) : null;
    for (const key of ['name', 'place', 'start', 'end', 'note', 'timezone'] as const) {
      const value = draft?.get(key);
      if (typeof value === 'string' && value.trim() !== (form.base[key] ?? '')) values[key] = value;
    }
    setForm({ base: server, values, version: data.remote?.version });
    setError('');
    setMessage('');
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || conflict || !editing) return;
    const trip = readTripFields(event.currentTarget, form.base);
    if (typeof trip === 'string') { setError(trip); setMessage(''); return; }
    setError('');
    setMessage('');
    update(record({ ...data, trip }, 'Cập nhật chuyến đi', trip.name, '#cai-dat'), { type: 'save-trip', trip, version: form.version },
      () => {
        setForm({ base: trip, values: trip, version: form.version === undefined ? undefined : form.version + 1 });
        setMessage('Đã lưu thông tin chuyến đi.');
      });
  }
  return <div className="form-page detail-page trip-settings-page">
    <PageTitle title="Cài đặt chuyến đi" back={tripHref(data, 'tong-quan')} />
    {editing && conflict && <Card asChild ><section className="card field-card">
      <h2>Thông tin chuyến đi đã thay đổi</h2>
      <p>{data.trip.name} · {data.trip.place || 'Chưa chọn địa điểm'} · {dateRange(data.trip)}</p>
      {data.trip.note && <p>{data.trip.note}</p>}
      <div className="button-pair">
        <Button variant="outline" className="secondary-button" disabled={disabled} onClick={() => loadVersion(false)}>Dùng bản máy chủ</Button>
        <Button variant="default" className="primary-button" disabled={disabled} onClick={() => loadVersion(true)}>Áp lại phần tôi đã sửa</Button>
      </div>
    </section></Card>}
    {phone && !owner ? <Card asChild ><section className="card field-card">
      <h2>{data.trip.name}</h2>
      <p>{data.trip.place || 'Chưa chọn địa điểm'} · {dateRange(data.trip)}</p>
      <p>{data.trip.timezone || 'Asia/Ho_Chi_Minh'}</p>
      {data.trip.note && <p className="support-message">{data.trip.note}</p>}
    </section></Card> : <form className="card field-card" onSubmit={save} ref={formRef}>
      <h2>Thông tin chuyến đi</h2>
      <TripFields key={editing ? form.version : data.remote?.version} trip={editing ? form.values : data.trip} disabled={!editing} />
      <p>Đơn vị chi tiêu: VND</p>
      {editing && <Button variant="default" className="primary-button" disabled={disabled || conflict}><Check size={18} aria-hidden /> Lưu thông tin</Button>}
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="positive" role="status">{message}</p>}
    </form>}
    <Card asChild ><section className="card field-card">
      <h2>Thành viên và lịch sử</h2>
      <Button asChild variant="outline" ><a className="secondary-button" href={tripHref(data, 'thanh-vien')}><Users size={17} aria-hidden /> Thành viên và phân quyền</a></Button>
      {owner && <Button asChild variant="outline" ><a className="secondary-button" href={tripHref(data, 'loi-moi')}><Link2 size={17} aria-hidden /> Quản lý lời mời</a></Button>}
      <Button asChild variant="outline" ><a className="secondary-button" href={tripHref(data, 'hoat-dong')}><History size={17} aria-hidden /> Hoạt động chuyến đi</a></Button>
      {data.remote && <Button asChild variant="outline" ><a className="secondary-button" href={tripHref(data, 'tro-giup')}>Báo lỗi về chuyến đi</a></Button>}
    </section></Card>
    {owner && !data.remote?.suspended && (editing || data.trip.closed) && <Card asChild ><section className="card field-card">
      <h2>{data.trip.closed ? 'Chuyến đi đã chốt' : 'Chốt chuyến đi'}</h2>
      <p>{data.trip.closed ? 'Mở lại để tiếp tục ghi chi tiêu.' : settled ? 'Tất cả thành viên đã cân bằng. Bạn có thể chốt chuyến đi.' : 'Xác nhận các khoản chuyển và đưa số dư về 0 trước khi chốt.'}</p>
      {data.trip.closed || settled
        ? <Button variant="outline" className="secondary-button" disabled={disabled} onClick={() => setConfirmation({ closing: !data.trip.closed, version: data.remote?.version })}>{data.trip.closed ? <><RotateCcw size={17} aria-hidden /> Mở lại chuyến đi</> : <><LockKeyhole size={17} aria-hidden /> Chốt chuyến đi</>}</Button>
        : <Button asChild variant="outline" ><a className="secondary-button" href={tripHref(data, 'so-du')}>Xem số dư</a></Button>}
    </section></Card>}
    <Card asChild ><section className="card field-card">
      <h2><Smartphone size={18} aria-hidden /> Cài {appName}</h2>
      <p>Chọn <strong>Cài đặt ứng dụng</strong> trong menu trình duyệt. Trên iPhone, trong Safari chọn <strong>Chia sẻ</strong> rồi chọn <strong>Thêm vào màn hình chính</strong>.</p>
    </section></Card>
    {confirmation && <Dialog title={confirmation.closing ? 'Chốt chuyến đi?' : 'Mở lại chuyến đi?'} onClose={() => setConfirmation(undefined)}>
      <p>{confirmation.closing ? 'Các khoản chi và lịch trình chuyển sang chế độ chỉ xem cho đến khi mở lại chuyến đi.' : 'Thành viên có thể tiếp tục thêm khoản chi và ghi nhận chuyển tiền.'}</p>
      <div className="button-pair"><Button variant="outline" className="secondary-button" onClick={() => setConfirmation(undefined)}>Quay lại</Button>
        <Button variant="default" className="primary-button" disabled={disabled || (confirmation.closing && !settled)} onClick={() => {
          const trip = { ...data.trip, closed: confirmation.closing };
          update(record({ ...data, trip }, confirmation.closing ? 'Chốt chuyến đi' : 'Mở lại chuyến đi', data.trip.name, '#cai-dat'),
            { type: 'close-trip', closed: confirmation.closing, version: confirmation.version }, () => {
              setConfirmation(undefined);
              setMessage('');
              setForm({ base: trip, values: trip, version: confirmation.version === undefined ? undefined : confirmation.version + 1 });
            });
        }}>Xác nhận</Button></div>
    </Dialog>}
  </div>;
}
