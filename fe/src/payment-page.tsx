'use client';
import { Card } from './components/ui/card';
import { Button } from './components/ui/button';
import { Label } from './components/ui/label';
import { Input } from './components/ui/input';
import { ArrowRight, ChevronLeft, PlaneTakeoff, RefreshCw } from 'lucide-react';

import { useEffect, useRef, useState } from 'react';
import { ApiError, readPublic, type Session, type ShareBillApi } from './api-client';
import { receiptActions, type TripOverview } from './api-data';
import { BankPicker } from './bank-picker';
import { paymentRoute } from './share-links';
import { PaymentImagePicker } from './payments';
import { readQr } from './transfer-qr';
import { withVietQrAmount } from './vietqr';
import { bankQrDetails, prepareQrShare, QrBankDetails, QrShareActions, type PreparedQrShare } from './qr-share';
import { Amount, Dialog, TravelSky } from './ui';
import { today, type Receipt } from './model';
import { appName } from './brand';

type PaymentPreview = {
  tripId: string; group: string; from: { id: string; name: string }; to: { id: string; name: string };
  amountMinor: number; originalAmountMinor: number; status: 'payable' | 'pending' | 'settled';
  expiresAt: string; expenseTitle?: string; qr: { id: string } | null;
};

export function PaymentPage({ token, session, api, onSignIn }: {
  token: string; session: Session | null; api: ShareBillApi; onSignIn: () => void;
}) {
  const [preview, setPreview] = useState<PaymentPreview>();
  const [qr, setQr] = useState<{ prepared: PreparedQrShare; payload: string; metadata: string[] }>();
  const [error, setError] = useState('');
  const [attempt, retry] = useState(0);
  const [banks, setBanks] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [proof, setProof] = useState<Receipt>();
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [linkNotice, setLinkNotice] = useState('');
  const [manualLink, setManualLink] = useState('');
  const locked = useRef(false);
  const [access, setAccess] = useState<{ overview?: TripOverview; error?: string }>();

  useEffect(() => {
    setProof(undefined); setConfirming(false); setSaved(false);
  }, [session?.user.uid]);

  useEffect(() => {
    function revalidate() {
      if (document.visibilityState !== 'visible' || uploading || saving || confirming) return;
      setBanks(false);
      retry(value => value + 1);
    }
    document.addEventListener('visibilitychange', revalidate);
    window.addEventListener('pageshow', revalidate);
    return () => {
      document.removeEventListener('visibilitychange', revalidate);
      window.removeEventListener('pageshow', revalidate);
    };
  }, [uploading, saving, confirming]);

  async function copyLink() {
    const url = new URL(window.location.href);
    url.hash = paymentRoute(token);
    try {
      await navigator.clipboard.writeText(url.href);
      setManualLink(''); setLinkNotice('Đã sao chép liên kết thanh toán. Bạn có thể mở lại liên kết này sau khi chuyển tiền.');
    } catch {
      setManualLink(url.href); setLinkNotice('Chọn liên kết bên dưới để sao chép và mở lại sau khi chuyển tiền.');
    }
  }

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    setPreview(undefined); setQr(undefined); setError('');
    async function load() {
      const data = await readPublic<PaymentPreview>('/payment-links/preview', { token });
      if (!active) return;
      setPreview(data);
      if (data.status === 'payable' && data.qr) {
        const image = await readPublic<{ url: string }>('/payment-links/qr', { token });
        const payload = withVietQrAmount(await readQr(image.url, controller.signal), data.amountMinor);
        const metadata = bankQrDetails(payload, data.to.name);
        const url = new URL(window.location.href); url.hash = paymentRoute(token);
        const prepared = await prepareQrShare(url.href, { group: data.group, from: data.from.name, to: data.to.name, expenseTitle: data.expenseTitle }, data.amountMinor, payload, metadata);
        if (active) setQr({ payload, prepared, metadata });
      }
    }
    void load().catch(cause => { if (active) setError(cause instanceof ApiError ? cause.message : 'Chưa đọc được QR ngân hàng. Hãy thử tải lại.'); });
    return () => { active = false; controller.abort(); clearTimeout(timeout); };
  }, [token, attempt]);

  useEffect(() => {
    let active = true;
    setAccess(undefined);
    if (session && preview) void api.read<TripOverview>('/trips/' + preview.tripId + '/overview').then(
      overview => { if (active) setAccess({ overview }); },
      () => { if (active) setAccess({ error: 'Tài khoản này chưa có quyền xác nhận khoản chuyển trong nhóm.' }); },
    );
    return () => { active = false; };
  }, [api, session?.user.uid, preview, attempt]);

  const actions = useRef<{ tripId: string; actions: ReturnType<typeof receiptActions> } | undefined>(undefined);
  if (preview && actions.current?.tripId !== preview.tripId) actions.current = { tripId: preview.tripId, actions: receiptActions(api, preview.tripId) };
  const payer = access?.overview?.participants.find(person => person.id === preview?.from.id);
  const canConfirm = session && payer?.linkedUid === session.user.uid;

  async function confirm() {
    if (locked.current || !preview || !proof || !canConfirm || !access?.overview) return;
    locked.current = true; setSaving(true); setError('');
    try {
      // Re-read the link and ledger immediately before recording a payment.
      const current = await readPublic<PaymentPreview>('/payment-links/preview', { token });
      if (current.status !== 'payable' || current.amountMinor !== preview.amountMinor) {
        setConfirming(false); retry(value => value + 1); return;
      }
      const latest = await api.read<TripOverview>('/trips/' + preview.tripId + '/overview');
      await api.write('/trips/' + preview.tripId + '/settlements', {
        fromParticipantId: preview.from.id, toParticipantId: preview.to.id, amountMinor: preview.amountMinor,
        occurredOn: today(latest.trip.timezone), note: null, basedOnLedgerVersion: latest.trip.ledgerVersion, receiptIds: [proof.id],
      });
      setSaved(true); setConfirming(false); setProof(undefined); retry(value => value + 1);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Chưa gửi được xác nhận. Hãy thử lại.'); }
    finally { locked.current = false; setSaving(false); }
  }

  const back = session ? preview && access?.overview ? `#chuyen/${preview.tripId}/so-du` : '#chuyen-di?list=1' : '#dang-nhap';
  return <div className="form-page payment-page">
    <header className="travel-banner payment-banner"><TravelSky />
      <Button asChild variant="ghost"><a className="travel-header-button" href={back} aria-label="Quay lại"><ChevronLeft size={21} aria-hidden /></a></Button>
      <div><h1 className={preview ? 'sr-only' : undefined}>Thanh toán {appName}</h1>{preview && <strong><PlaneTakeoff size={18} aria-hidden /> {preview.group}</strong>}</div>
      <Button variant="ghost" type="button" className="travel-header-button" disabled={uploading || saving || confirming} onClick={() => retry(value => value + 1)} aria-label="Tải lại trạng thái công nợ"><RefreshCw size={19} aria-hidden /></Button>
    </header>
    {preview ? <Card asChild ><section className="card field-card payment-preview-card">
      <section className="payment-amount" aria-label="Thông tin khoản chuyển">
        <span className="payment-pair">{preview.from.name} <ArrowRight size={14} aria-label="chuyển cho" /> {preview.to.name}</span>
        <span>{preview.status === 'payable' ? 'Số tiền còn cần chuyển' : 'Số tiền của khoản chuyển'}</span>
        <strong><Amount value={preview.amountMinor} /></strong>
        {preview.expenseTitle && <span>{preview.expenseTitle}</span>}
      </section>
      {preview.amountMinor !== preview.originalAmountMinor && preview.status === 'payable' && <p role="status">Công nợ đã thay đổi. Trang đang hiển thị số tiền còn cần chuyển.</p>}
      {preview.status === 'payable' && <>
        {qr ? <div className="payment-image"><QrShareActions prepared={qr.prepared} downloadLabel="Tải QR ngân hàng" paymentPage><img src={qr.prepared.qrSrc} alt={'QR nhận tiền của ' + preview.to.name} width={512} height={512} /><QrBankDetails lines={qr.metadata} /></QrShareActions></div>
          : !error && <p role="status">Đang tải QR ngân hàng…</p>}
        <div className="payment-page-actions">
          <Button variant="default" className="primary-button" disabled={!qr} onClick={() => setBanks(true)}>Chuyển tiền</Button>
          <Button variant="outline" className="secondary-button" disabled={saving} onClick={() => session ? setConfirming(true) : onSignIn()}>Xác nhận đã chuyển</Button>
        </div>
        <p className="payment-confirmation-note">Chuyển tiền xong, quay lại đây để xác nhận.</p>
        {!qr && <>
          <Button variant="ghost" className="text-button" onClick={() => void copyLink()}>Sao chép liên kết thanh toán</Button>
          {linkNotice && <p role="status">{linkNotice}</p>}
          {manualLink && <Label>Liên kết thanh toán<Input readOnly value={manualLink} onFocus={event => event.currentTarget.select()} /></Label>}
        </>}
      </>}
      {(preview.status === 'pending' || saved) && <p role="status">Đã báo chuyển tiền, đang chờ {preview.to.name} xác nhận đã nhận.</p>}
      {preview.status === 'settled' && !saved && <p role="status">Khoản này hiện không còn số tiền cần chuyển.</p>}
      {session && preview.status !== 'payable' && <Button asChild variant="outline" ><a className="secondary-button" href={'#chuyen/' + preview.tripId + '/quyet-toan?status=pending'}>Xem lịch sử chuyển tiền</a></Button>}
    </section></Card> : !error && <p role="status">Đang tải thông tin thanh toán…</p>}
    {error && <Card className="card field-card"><p role="alert">{error}</p><Button variant="outline" className="secondary-button" onClick={() => retry(value => value + 1)}>Tải lại</Button></Card>}
    {banks && qr && preview && <BankPicker payload={qr.payload} amount={preview.amountMinor} token={token} expiresAt={preview.expiresAt}
      onClose={() => setBanks(false)} />}
    {confirming && preview && <Dialog title="Xác nhận đã chuyển" onClose={() => { if (!uploading && !saving) setConfirming(false); }} footer={canConfirm && <Button variant="default" className="primary-button" disabled={!proof || uploading || saving} onClick={() => void confirm()}>{saving ? 'Đang gửi…' : 'Gửi xác nhận đã chuyển'}</Button>}>
      <p>{preview.from.name} → {preview.to.name} · <Amount value={preview.amountMinor} /></p>
      {!access ? <p role="status">Đang kiểm tra tài khoản…</p> : canConfirm ? <PaymentImagePicker receipt={proof} onChange={setProof}
        actions={actions.current!.actions} label="Ảnh chuyển khoản" busy={uploading} onBusy={setUploading} disabled={saving} />
        : <p role="alert">{access.error ?? 'Hãy dùng tài khoản của ' + preview.from.name + ' để xác nhận khoản chuyển này.'}</p>}
      {error && <p role="alert">{error}</p>}
    </Dialog>}
  </div>;
}
