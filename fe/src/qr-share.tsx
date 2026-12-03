'use client';

import { Copy } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';

export type QrShareInfo = { group: string; from: string; to: string; expenseTitle?: string };
export type PreparedQrShare = {
  src: string; file: File; message: { text: string; title: string };
};

/** Export only the square QR and its quiet zone; screen labels stay outside the shared PNG. */
async function prepareSquareQr(url: string, filename: string): Promise<PreparedQrShare> {
  const { default: qr } = await import('qrcode');
  const canvas = document.createElement('canvas');
  await qr.toCanvas(canvas, url, { width: 768, margin: 4, errorCorrectionLevel: 'M' });
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value)
    : reject(new Error('Chưa tạo được ảnh QR.')), 'image/png'));
  return { src: canvas.toDataURL('image/png'), file: new File([blob], filename, { type: 'image/png' }),
    message: { title: 'ShareBill', text: url } };
}

export function prepareQrShare(url: string, info: QrShareInfo, amount: number): Promise<PreparedQrShare> {
  const safeName = info.from.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'thanh-vien';
  return prepareSquareQr(url, 'sharebill-' + safeName + '-' + amount + '.png');
}

export function prepareInviteQrShare(url: string): Promise<PreparedQrShare> {
  return prepareSquareQr(url, 'sharebill-loi-moi.png');
}

export function QrShareActions({ prepared, children, downloadLabel = 'Tải ảnh QR' }: {
  prepared: PreparedQrShare; children?: ReactNode; downloadLabel?: string;
}) {
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [manualCopy, setManualCopy] = useState(false);
  const locked = useRef(false);
  async function share() {
    if (locked.current) return;
    locked.current = true; setBusy(true); setNotice('');
    try {
      const image = { files: [prepared.file] };
      if (!navigator.share || !navigator.canShare?.(image)) {
        setNotice('Thiết bị chưa hỗ trợ chia sẻ ảnh trực tiếp. Bấm ' + downloadLabel + ' để gửi ảnh.'); return;
      }
      const data = { ...image, text: prepared.message.text };
      await navigator.share(navigator.canShare(data) ? data : image);
      setNotice('Đã mở chia sẻ ảnh.');
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'AbortError')) setNotice('Chưa chia sẻ được ảnh. Bấm ' + downloadLabel + ' để gửi ảnh.');
    } finally { locked.current = false; setBusy(false); }
  }

  return <div className="qr-share-actions">
    <div className="qr-file-actions">
      <button type="button" className="primary-button" disabled={busy} onClick={() => void share()}>Chia sẻ ảnh</button>
      <a className="secondary-button" href={prepared.src} download={prepared.file.name}>{downloadLabel}</a>
    </div>
    {children}
    <div className="qr-short-link">
      <a href={prepared.message.text} aria-label="Mở liên kết QR">{prepared.message.text}</a>
      <button type="button" className="icon-button" aria-label="Sao chép liên kết" onClick={async () => {
        try { await navigator.clipboard.writeText(prepared.message.text); setManualCopy(false); setNotice('Đã sao chép liên kết.'); }
        catch { setManualCopy(true); setNotice('Chọn liên kết bên dưới để sao chép.'); }
      }}><Copy size={18} aria-hidden /></button>
    </div>
    {manualCopy && <label>Liên kết QR<input readOnly value={prepared.message.text} onFocus={event => event.currentTarget.select()} /></label>}
    {notice && <p role="status">{notice}</p>}
  </div>;
}
