'use client';
import { Button } from './components/ui/button';
import { CalendarDays, MapPin, ScanLine } from 'lucide-react';

import { useEffect, useState } from 'react';
import { prepareInviteQrShare, QrShareActions, type InviteQrInfo, type PreparedQrShare } from './qr-share';

export function InviteShare({ url, group, expiresAt, dates, inviter, remaining, maxUses }: { url: string; expiresAt: string } & Omit<InviteQrInfo, 'expires'>) {
  const [prepared, setPrepared] = useState<PreparedQrShare>();
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [expired, setExpired] = useState(() => Date.parse(expiresAt) <= Date.now());

  useEffect(() => {
    const remaining = Date.parse(expiresAt) - Date.now();
    setExpired(remaining <= 0);
    if (remaining <= 0) return;
    const timer = setTimeout(() => setExpired(true), remaining);
    return () => clearTimeout(timer);
  }, [expiresAt]);

  useEffect(() => {
    let current = true;
    setPrepared(undefined); setFailed(false);
    if (!expired) void prepareInviteQrShare(url, { group, dates, inviter, remaining, maxUses,
      expires: new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(expiresAt)) }).then(result => {
      if (current) setPrepared(result);
    }).catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [url, group, dates, inviter, remaining, maxUses, expiresAt, expired, attempt]);

  if (expired) return <p role="status">Lời mời đã hết hạn. Hãy tạo liên kết mới.</p>;
  return prepared ? <div className="payment-image invite-qr">
    <QrShareActions prepared={prepared} openLabel="Mở trên My Travel">
      <div className="invite-qr-frame"><img src={prepared.qrSrc} alt={'QR mời tham gia chuyến đi ' + group} width={416} height={416} /></div>
      <p className="inline-note invite-qr-hint"><ScanLine size={18} aria-hidden /> Quét mã QR để mở lời mời.</p>
      <dl className="invite-trip-meta"><div><dt><MapPin size={16} aria-hidden /> Chuyến đi</dt><dd>{group}</dd></div>
        {dates && <div><dt><CalendarDays size={16} aria-hidden /> Lịch trình</dt><dd>{dates}</dd></div>}</dl>
      <div className="invite-presentation-meta"><span>Hạn dùng<strong>{new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(expiresAt))}</strong></span><span>Lượt còn lại<strong>{remaining}/{maxUses} lượt</strong></span></div>
    </QrShareActions>
  </div> : failed ? <>
    <p role="alert">Chưa tạo được QR lời mời.</p>
    <Button asChild variant="ghost" ><a className="text-button" href={url}>Mở liên kết mời</a></Button>
    <Button variant="ghost" type="button" className="text-button" onClick={() => retry(value => value + 1)}>Thử lại</Button>
  </> : <p role="status">Đang tạo QR…</p>;
}
