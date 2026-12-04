'use client';
import { Label } from './components/ui/label';
import { NativeSelect, NativeSelectOption } from './components/ui/native-select';
import { Input } from './components/ui/input';
import { Button } from './components/ui/button';
import { Card } from './components/ui/card';
import { Checkbox } from './components/ui/checkbox';

import { CircleHelp, EllipsisVertical, Link2, LogOut, RefreshCw, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { Session, ShareBillApi } from './api-client';
import type { InviteDto, InvitePreview, Membership } from './api-data';
import { useApiPage } from './api-queries';
import { canWrite, dateRange, isOwner, memberFor, nameOf, type Demo } from './model';
import { InviteShare } from './invite-share';
import { Avatar, Dialog, Empty, PageTitle } from './ui';
import { tripHref } from './workspace-route';
import { inviteRoute } from './share-links';

export type RunMutation = <T>(operation: () => Promise<T>, onSaved?: (result: T) => void) => void;

const dateTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });

export function InviteManager({ data, tripId, api, epoch, run }: {
  data: Demo; tripId: string; api: ShareBillApi; epoch: number; run: RunMutation;
}) {
  const path = '/trips/' + tripId + '/invites';
  const owner = isOwner(data);
  const [refresh, setRefresh] = useState(0);
  const page = useApiPage<InviteDto>(api, owner ? path : undefined, { limit: '20' }, epoch + refresh);
  const [created, setCreated] = useState<InviteDto>();
  const [revoke, setRevoke] = useState<InviteDto>();
  const inviteToken = created?.shortToken ?? created?.token;
  const url = inviteToken ? new URL('/#' + inviteRoute(inviteToken), window.location.origin).href : '';
  const current = page.items.find(invite => invite.id === created?.id) ?? created;
  const createdStatus = current?.status;
  if (!owner) return <PageTitle title="Chỉ chủ chuyến có thể quản lý lời mời" back={tripHref(data, 'thanh-vien')} />;

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const body = { expiresInDays: Number(fields.get('days')), maxUses: Number(fields.get('limit')) };
    run(() => api.write<InviteDto>(path, body), setCreated);
  }

  const labels = { active: 'Còn hiệu lực', revoked: 'Đã thu hồi', invalidated: 'Mất hiệu lực', exhausted: 'Hết lượt', expired: 'Hết hạn' };
  return <div className="form-page invite-manager">
    <PageTitle title="Mời bạn vào chuyến đi" description={data.trip.name} back={tripHref(data, 'thanh-vien')} />
    {created && <Card asChild ><section className="card field-card invite-presentation">
      <div className="invite-presentation-heading"><div><h2>QR mời tham gia chuyến đi</h2><strong>{data.trip.name}</strong></div><span>{dateRange(data.trip)}</span></div>
      <p className="invite-presentation-note">{nameOf(data, data.ownerId ?? '')} mời bạn tham gia nhóm chi tiêu</p>
      {url && createdStatus === 'active' && canWrite(data) ? <InviteShare key={url} url={url} group={data.trip.name} dates={dateRange(data.trip)} inviter={nameOf(data, data.ownerId ?? '')} expiresAt={created.expiresAt}
        remaining={Math.max(0, (current?.maxUses ?? 0) - (current?.usedCount ?? 0))} maxUses={current?.maxUses ?? 0} />
        : <p role="status">{url ? 'Lời mời không còn hiệu lực. Hãy tạo liên kết mới để chia sẻ.' : created.message ?? 'Đường dẫn chỉ xuất hiện khi tạo. Hãy thu hồi lời mời này và tạo lời mời mới.'}</p>}
      <Button variant="ghost" type="button" className="text-button" disabled={page.loading} onClick={() => setRefresh(value => value + 1)}><RefreshCw size={17} aria-hidden /> Làm mới lời mời</Button>
    </section></Card>}
    {canWrite(data) && <form className="card field-card invite-create" onSubmit={create}>
      <h2><Link2 size={20} aria-hidden /> Tạo liên kết mời</h2>
      <div className="field-pair">
        <Label>Thời hạn<NativeSelect name="days" defaultValue="7"><NativeSelectOption value="1">1 ngày</NativeSelectOption><NativeSelectOption value="3">3 ngày</NativeSelectOption><NativeSelectOption value="7">7 ngày</NativeSelectOption></NativeSelect></Label>
        <Label>Số lượt tham gia<Input type="number" name="limit" min="1" max="20" defaultValue="5" required /></Label>
      </div>
      <Button variant="default" className="primary-button">Tạo liên kết</Button>
    </form>}

    <Card asChild ><section className="card field-card invite-history">
      <h2>Quản lý liên kết</h2>
      {page.loading && <p role="status">Đang tải lời mời…</p>}
      {page.error && <p role="alert" className="error">{page.error}</p>}
      {page.notice && <p role="status">{page.notice}</p>}
      {!page.loading && !page.error && !page.items.length && <p>Chưa tạo lời mời nào.</p>}
      {page.items.map(invite => <div className="idea-row" key={invite.id}>
        <div><strong>{labels[invite.status]}</strong><p>{invite.usedCount}/{invite.maxUses} lượt · Hạn {dateTime.format(new Date(invite.expiresAt))}</p></div>
        {invite.status === 'active' && <Button variant="ghost" className="text-button" onClick={() => setRevoke(invite)}>Thu hồi</Button>}
      </div>)}
      {page.more && <Button variant="outline" className="secondary-button" disabled={page.loading} onClick={() => void page.more?.()}>Tải thêm lời mời</Button>}
    </section></Card>
    {revoke && <Dialog title="Thu hồi lời mời?" onClose={() => setRevoke(undefined)}>
      <p>Liên kết sẽ hết hiệu lực ngay. Những người đã tham gia vẫn giữ quyền truy cập.</p>
      <Button variant="destructive" className="danger-button" onClick={() => run(() => api.write(path + '/' + revoke.id + '/revoke', {}, { version: revoke.version }), () => {
        if (created?.id === revoke.id) setCreated(undefined);
        setRevoke(undefined);
      })}>Thu hồi liên kết</Button>
    </Dialog>}
  </div>;
}

export function JoinPreview({ preview, onJoin }: { preview: InvitePreview; onJoin: () => void }) {
  return <div className="form-page join-preview-page">
    <PageTitle title="Lời mời tham gia" back="#chuyen-di" />
    <Card asChild ><section className="card field-card">
      <span className="tile-icon"><UserPlus size={21} aria-hidden /></span><h2>{preview.trip.name}</h2>
      {preview.alreadyMember ? <p>Bạn đã là thành viên của chuyến đi này.</p> : <>
        <p>{preview.inviter.displayName ?? 'Chủ chuyến'} đã mời bạn tham gia chuyến đi.</p>
        {preview.trip.sharingMode !== 'per-expense' && <p className="inline-note">Khoản chi mới chỉ tính cho những người được chọn. Các khoản cũ chia đều cho cả nhóm có thể được tính lại khi bạn tham gia. Tiền bạn ứng và đã chuyển vẫn được giữ.</p>}
        <p>Hết hạn {dateTime.format(new Date(preview.expiresAt))}</p>
      </>}
      <Button variant="default" className="primary-button" onClick={onJoin}>{preview.alreadyMember ? 'Mở chuyến đi' : 'Tham gia chuyến đi'}</Button>
    </section></Card>
  </div>;
}

type AccountAction = 'link' | 'remove' | 'restore' | 'transfer';
const actionTitle = {
  link: 'Liên kết người chia tiền', remove: 'Gỡ quyền truy cập', restore: 'Khôi phục quyền truy cập', transfer: 'Chuyển quyền chủ chuyến',
};

export function MemberAccounts({ data, accounts, tripId, api, run }: {
  data: Demo; accounts: Membership[]; tripId: string; api: ShareBillApi; run: RunMutation;
}) {
  const [chosen, setChosen] = useState<Membership & { tripVersion?: number }>();
  const [action, setAction] = useState<AccountAction>();
  const [error, setError] = useState('');
  const writable = canWrite(data);
  const owner = isOwner(data);
  const version = data.remote?.version;
  const root = '/trips/' + tripId;
  const ownUid = data.remote?.actorUid;
  const label = (account: Membership) => account.displayName || (account.participantId && nameOf(data, account.participantId)) || 'Tài khoản thành viên';
  const close = () => { setChosen(undefined); setAction(undefined); setError(''); };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!chosen || !action) return;
    const fields = new FormData(event.currentTarget);
    const reason = String(fields.get('reason')).trim();
    if (!reason) { setError('Nhập lý do để lưu vào lịch sử.'); return; }
    const memberPath = root + '/memberships/' + encodeURIComponent(chosen.uid);
    run(() => action === 'transfer' ? api.write(root + '/transfer-owner', { uid: chosen.uid, reason }, { version: chosen.tripVersion }) :
      api.write(memberPath + '/' + action, action === 'link' ? { reason, participantId: String(fields.get('participant') ?? '') || null } : { reason },
        { version: chosen.version }), close);
  }

  return <>
    <Card className="card rows member-account-list">
      {!accounts.length && <Empty>Chưa có tài khoản trong chuyến.</Empty>}
      {accounts.map(account => <div className="list-row member-row" id={'member-' + (account.participantId ?? account.uid)} tabIndex={-1} key={account.uid}>
        <Avatar member={account.participantId ? memberFor(data, account.participantId) : { id: account.uid, tone: 1, name: label(account) }} />
        <div className="row-text"><strong>{label(account)}{ownUid === account.uid && <span className="member-self-badge"> (bạn)</span>}</strong>
          <span>{account.status === 'removed' ? 'Đã gỡ quyền' : account.role === 'owner' ? 'Chủ chuyến' : 'Thành viên'}{data.remote?.sharingMode !== 'group-equal' && <> · {account.participantId ? 'Chia tiền với tên ' + nameOf(data, account.participantId) : 'Chưa liên kết người chia tiền'}</>}</span>
        </div>
        {account.participantId && memberFor(data, account.participantId)?.paymentQrReceiptId && <span className="member-qr-badge">Đã có QR</span>}
        {owner && account.role !== 'owner' && <Button variant="ghost" className="icon-button member-settings" aria-label={'Quản lý tài khoản ' + label(account)} onClick={() => setChosen({ ...account, tripVersion: version })}><EllipsisVertical size={18} aria-hidden /></Button>}
      </div>)}
    </Card>
    {chosen && !action && <Dialog title={'Quản lý ' + label(chosen)} onClose={close}>
      <div className="member-actions">
        {data.remote?.sharingMode !== 'group-equal' && writable && (chosen.status === 'active' || chosen.participantId) && <Button variant="outline" className="secondary-button" onClick={() => setAction('link')}>{actionTitle.link}</Button>}
        {writable && chosen.status === 'active' && chosen.participantId && !memberFor(data, chosen.participantId)?.inactive &&
          <Button variant="outline" className="secondary-button" onClick={() => setAction('transfer')}>{actionTitle.transfer}</Button>}
        {chosen.status === 'active' ? <Button variant="destructive" className="danger-button" onClick={() => setAction('remove')}>{actionTitle.remove}</Button>
          : writable ? <Button variant="outline" className="secondary-button" onClick={() => setAction('restore')}>{actionTitle.restore}</Button> : <p>Mở lại chuyến để khôi phục quyền truy cập.</p>}
      </div>
    </Dialog>}
    {chosen && action && <Dialog title={actionTitle[action]} onClose={close} key={action}>
      <form className="field-card dialog-fields" onSubmit={submit}>
        <p>{label(chosen)}</p>
        {action === 'link' && <Label>Người chia tiền<NativeSelect name="participant" aria-label="Người chia tiền" defaultValue={chosen.participantId ?? ''}>
          <NativeSelectOption value="">Bỏ liên kết</NativeSelectOption>
          {chosen.status === 'active' && data.members.filter(member => !member.inactive && (!member.linked || member.id === chosen.participantId))
            .map(member => <NativeSelectOption key={member.id} value={member.id}>{nameOf(data, member.id)}</NativeSelectOption>)}
        </NativeSelect></Label>}
        {action === 'remove' && <p>{data.remote?.sharingMode === 'group-equal' ? data.trip.closed
          ? 'Tài khoản sẽ mất quyền mở chuyến. Phần chia và số dư lúc chốt được giữ nguyên; mở lại chuyến sẽ chia lại cho các tài khoản còn trong nhóm.'
          : 'Tài khoản sẽ mất quyền mở chuyến. Các phần chia đã chọn cho người này được giữ; các khoản cũ chia đều sẽ tính lại cho người còn trong nhóm. Tiền đã ứng, đã chuyển và đã nhận vẫn được giữ, nên công nợ có thể thay đổi.'
          : 'Tài khoản sẽ mất quyền mở chuyến. Khoản chi và số dư đã ghi vẫn được giữ.'}</p>}
        {action === 'restore' && data.remote?.sharingMode === 'group-equal' && <p>Tài khoản sẽ vào lại nhóm và có thể được chọn cho khoản chi mới. Các phần chia đã chọn được giữ; các khoản cũ chia đều sẽ tính lại cho thành viên trong nhóm. Tiền đã ứng và các khoản chuyển đã xác nhận vẫn được giữ.</p>}
        {action === 'transfer' && <p>Thành viên này sẽ quản lý chuyến đi. Bạn sẽ chuyển thành thành viên.</p>}
        <Label>Lý do<Input name="reason" required maxLength={300} /></Label>
        {error && <p className="error" role="alert">{error}</p>}
        <Button variant="default" className={action === 'remove' || action === 'transfer' ? 'danger-button' : 'primary-button'}>Xác nhận</Button>
      </form>
    </Dialog>}
  </>;
}

export function LiveAccount({ session, signOut, trusted, onTrust }: {
  session: Session; signOut: () => void; trusted: boolean; onTrust: (trusted: boolean) => void;
}) {
  return <div className="form-page account-page">
    <PageTitle title="Tài khoản" back="#chuyen-di" />
    <Card asChild ><section className="card field-card">
      <div className="account-identity"><Avatar member={{ id: session.user.uid, name: session.user.displayName, tone: 0 }} /><div><h2>{session.user.displayName}</h2><p>{session.user.email}</p></div></div>
      <Button asChild variant="outline" ><a className="secondary-button" href="#tro-giup"><CircleHelp size={18} aria-hidden /> Trợ giúp và báo lỗi</a></Button>
      <Button variant="outline" className="secondary-button" onClick={signOut}><LogOut size={18} aria-hidden /> Đăng xuất</Button>
    </section></Card>
    <Card asChild ><section className="card field-card">
      <h2>Dữ liệu ngoại tuyến</h2>
      <p>Lưu bản nháp thêm khoản chi và số dư chuyến trên trình duyệt này trong 24 giờ. Tắt khi dùng thiết bị chung.</p>
      <Label className="checkbox-label"><Checkbox checked={trusted} onCheckedChange={checked => onTrust(checked === true)} /> Tin cậy thiết bị này</Label>
      {trusted && <Button variant="outline" className="secondary-button" onClick={() => onTrust(false)}>Tắt và xóa dữ liệu ngoại tuyến</Button>}
    </section></Card>
  </div>;
}
