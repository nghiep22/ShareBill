'use client';
import { Button } from './components/ui/button';

import { useEffect, useState } from 'react';
import { prepareInviteQrShare, QrShareActions, type PreparedQrShare } from './qr-share';

export function InviteShare({ url, group, expiresAt }: { url: string; group: string; expiresAt: string }) {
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
    if (!expired) void prepareInviteQrShare(url).then(result => {
      if (current) setPrepared(result);
    }).catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [url, expired, attempt]);

  if (expired) return <p role="status">Lời mời đã hết hạn. Hãy tạo liên kết mới.</p>;
  return prepared ? <div className="payment-image invite-qr">
    <QrShareActions prepared={prepared}>
      <img src={prepared.src} alt={'QR mời tham gia chuyến đi ' + group} width={768} height={768} />
    </QrShareActions>
  </div> : failed ? <>
    <p role="alert">Chưa tạo được QR lời mời.</p>
    <Button asChild variant="ghost" ><a className="text-button" href={url}>Mở liên kết mời</a></Button>
    <Button variant="ghost" type="button" className="text-button" onClick={() => retry(value => value + 1)}>Thử lại</Button>
  </> : <p role="status">Đang tạo QR…</p>;
}
