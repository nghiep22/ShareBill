'use client';
import { Button } from './components/ui/button';
import { Label } from './components/ui/label';
import { Input } from './components/ui/input';

import { Copy, Download, Share2 } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { vietQrTransfer } from './vietqr';
import { bankNames } from './bank-names';

export type QrShareInfo = { group: string; from: string; to: string; expenseTitle?: string; dates?: string };
export type InviteQrInfo = { group: string; dates?: string; inviter?: string; expires: string; remaining: number; maxUses: number };
export type PreparedQrShare = {
  src: string; qrSrc: string; file: File; message: { text: string; title: string };
};

export function bankQrDetails(payload: string, recipient: string): string[] {
  const bank = vietQrTransfer(payload);
  return [(bankNames[bank.bankBin] || 'Ngân hàng ' + bank.bankBin) + ' · ' + (bank.accountName || recipient), 'STK: ' + bank.accountNumber,
    ...(bank.content ? ['Nội dung: ' + bank.content] : [])];
}

export function QrBankDetails({ lines }: { lines: string[] }) {
  return <div className="qr-payment-details"><div className="qr-scheme-brand" aria-hidden><img src="/images/vietqr-logo.png" alt="" width={112} height={39} /><img src="/images/napas247-logo.png" alt="" width={436} height={90} /></div><div className="qr-bank-details">{lines.map((line, index) => index === 0 ? <strong key={index}>{line}</strong> : <span key={index}>{line}</span>)}</div></div>;
}

/** Keep a full quiet zone around the bank/invite QR, including in the titled export. */
async function prepareCard(payload: string, url: string, filename: string, card: {
  title: string; group: string; dates?: string; subtitle: string; amount?: number; metadata: string[]; invite?: boolean;
}): Promise<PreparedQrShare> {
  const { default: qr } = await import('qrcode');
  await document.fonts.ready;
  const theme = getComputedStyle(document.documentElement);
  const primary = theme.getPropertyValue('--primary').trim();
  const primarySoft = theme.getPropertyValue('--primary-soft').trim();
  const muted = theme.getPropertyValue('--muted').trim();
  const code = document.createElement('canvas');
  await qr.toCanvas(code, payload, { width: 512, margin: 4, errorCorrectionLevel: 'M' });
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 4096;
  const drawing = canvas.getContext('2d');
  if (!drawing) throw new Error('Chưa tạo được ảnh QR.');
  const context = drawing;
  context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height);
  // Measure wrapped lines before drawing so long trip/member names never cover the QR.
  function lines(text: string, size: number, weight = 500): string[] {
    context.font = `${weight} ${size}px sans-serif`;
    const result: string[] = []; let line = '';
    for (const character of text) {
      if (context.measureText(line + character).width > 672 && line) { result.push(line.trim()); line = ''; }
      line += character;
    }
    if (line) result.push(line.trim());
    return result;
  }
  function text(value: string, y: number, size: number, color: string, weight = 500, center = false) {
    context.font = `${weight} ${size}px sans-serif`; context.fillStyle = color;
    context.textAlign = center ? 'center' : 'left'; context.textBaseline = 'top';
    for (const line of lines(value, size, weight)) { context.fillText(line, center ? 384 : 48, y); y += size * 1.45; }
    return y;
  }
  const headingHeight = 36 + lines(card.title, 22, 600).length * 32 + lines(card.group, 34, 700).length * 50 + (card.dates ? 38 : 0);
  const headingColor = card.invite ? '#ffffff' : primary;
  context.fillStyle = card.invite ? primary : primarySoft;
  context.fillRect(0, 0, 768, headingHeight);
  let y = text(card.title, 24, 22, headingColor, 600);
  y = text(card.group, y + 2, 34, headingColor, 700);
  if (card.dates) text(card.dates, y + 2, 20, card.invite ? headingColor : muted);
  y = text(card.subtitle, headingHeight + 30, 24, primary, 500, true);
  if (card.amount !== undefined) y = text(new Intl.NumberFormat('vi-VN').format(card.amount) + 'đ', y + 8, 48, primary, 700, true);
  y += 20;
  context.drawImage(code, 128, y); y += 532;
  if (!card.invite) {
    try {
      const brands = await Promise.all(['/images/vietqr-logo.png', '/images/napas247-logo.png'].map(async src => {
        const image = new Image(); image.src = src; await image.decode(); return image;
      }));
      brands.forEach((brand, index) => {
        const scale = Math.min(220 / brand.naturalWidth, 72 / brand.naturalHeight);
        const width = brand.naturalWidth * scale, height = brand.naturalHeight * scale;
        context.drawImage(brand, 144 + index * 260 + (220 - width) / 2, y + (72 - height) / 2, width, height);
      });
      y += 90;
    } catch { /* A missing decorative asset must not prevent sharing the bank QR. */ }
  }
  const metadataHeight = card.metadata.reduce((sum, value, index) => sum + lines(value, 21, !card.invite && index === 0 ? 700 : 500).length * 31, 0) + 28;
  context.fillStyle = primarySoft;
  context.fillRect(32, y, 704, metadataHeight);
  let metadataY = y + 14;
  for (const [index, value] of card.metadata.entries()) metadataY = text(value, metadataY, 21, primary, !card.invite && index === 0 ? 700 : 500, true);
  y += metadataHeight + 30;
  const output = document.createElement('canvas'); output.width = 768; output.height = y;
  output.getContext('2d')!.drawImage(canvas, 0, 0);
  const blob = await new Promise<Blob>((resolve, reject) => output.toBlob(value => value ? resolve(value)
    : reject(new Error('Chưa tạo được ảnh QR.')), 'image/png'));
  return { src: output.toDataURL('image/png'), qrSrc: code.toDataURL('image/png'), file: new File([blob], filename, { type: 'image/png' }),
    message: { title: 'ShareBill', text: url } };
}

export function prepareQrShare(url: string, info: QrShareInfo, amount: number, payload: string, metadata: string[]): Promise<PreparedQrShare> {
  const safeName = info.from.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'thanh-vien';
  return prepareCard(payload, url, 'sharebill-' + safeName + '-' + amount + '.png', {
    title: 'Thanh toán chuyến đi', group: info.group, dates: info.dates,
    subtitle: info.from + ' chuyển cho ' + info.to, amount, metadata: [...metadata, ...(info.expenseTitle ? ['Khoản chi: ' + info.expenseTitle] : [])],
  });
}

export function prepareInviteQrShare(url: string, info: InviteQrInfo): Promise<PreparedQrShare> {
  return prepareCard(url, url, 'sharebill-loi-moi.png', {
    title: 'QR mời tham gia chuyến đi', group: info.group, dates: info.dates, invite: true,
    subtitle: (info.inviter ? info.inviter + ' mời bạn' : 'Mời bạn') + ' tham gia nhóm chi tiêu',
    metadata: ['Hạn dùng: ' + info.expires, 'Lượt còn lại: ' + info.remaining + '/' + info.maxUses + ' lượt'],
  });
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
    {children}
    <div className="qr-file-actions">
      <Button variant="default" type="button" className="primary-button" disabled={busy} onClick={() => void share()}><Share2 size={15} aria-hidden />Chia sẻ ảnh</Button>
      <Button asChild variant="outline" ><a className="secondary-button" href={prepared.src} download={prepared.file.name} aria-label={downloadLabel}><Download size={15} aria-hidden />{downloadLabel === 'Tải QR ngân hàng' ? 'Tải ảnh' : downloadLabel}</a></Button>
      <Button variant="outline" type="button" className="secondary-button" aria-label="Sao chép liên kết" onClick={async () => {
        try { await navigator.clipboard.writeText(prepared.message.text); setManualCopy(false); setNotice('Đã sao chép liên kết.'); }
        catch { setManualCopy(true); setNotice('Chọn liên kết bên dưới để sao chép.'); }
      }}><Copy size={15} aria-hidden />Chép link</Button>
    </div>
    <div className="qr-short-link">
      <a href={prepared.message.text} aria-label="Mở liên kết QR">Mở liên kết</a>
    </div>
    {manualCopy && <Label>Liên kết QR<Input readOnly value={prepared.message.text} onFocus={event => event.currentTarget.select()} /></Label>}
    {notice && <p role="status">{notice}</p>}
  </div>;
}
