'use client';

import { useRef, useState, type ReactNode } from 'react';
import { money } from './model';

export type QrShareInfo = { group: string; from: string; to: string; expenseTitle?: string };
export type PreparedQrShare = {
  src: string; file: File; message: { text: string; title: string };
  paymentLink?: { url: string; text: string };
};

function drawLines(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, lineHeight: number, limit = 2) {
  const words = Array.from(text.replace(/\s+/g, ' ').trim());
  const lines: string[] = []; let line = '';
  for (const character of words) {
    if (ctx.measureText(line + character).width > width && line) { lines.push(line.trim()); line = ''; }
    line += character;
  }
  if (line) lines.push(line.trim());
  lines.slice(0, limit).forEach((value, index) => {
    let label = value;
    if (index === limit - 1 && lines.length > limit) {
      while (label && ctx.measureText(label + '…').width > width) label = label.slice(0, -1);
      label += '…';
    }
    ctx.fillText(label, x, y + index * lineHeight);
  });
}

/** One payment-page QR per PNG, with the payer and amount outside its quiet zone. */
export async function prepareQrShare(url: string, info: QrShareInfo, amount: number): Promise<PreparedQrShare> {
  const { default: qr } = await import('qrcode');
  const qrSrc = await qr.toDataURL(url, { width: 512, margin: 4, errorCorrectionLevel: 'M' });
  await document.fonts.ready;
  const image = new Image(); image.src = qrSrc; await image.decode();
  const canvas = document.createElement('canvas'); canvas.width = 900; canvas.height = 1400;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Chưa tạo được ảnh chia sẻ.');
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 900, 1400);
  ctx.fillStyle = '#006c62'; ctx.fillRect(0, 0, 900, 138);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 40px sans-serif'; ctx.fillText('ShareBill', 56, 62);
  ctx.font = '24px sans-serif'; drawLines(ctx, info.group, 56, 105, 788, 30, 1);
  ctx.fillStyle = '#14243a'; ctx.font = '600 27px sans-serif';
  drawLines(ctx, info.expenseTitle ? 'Khoản chi: ' + info.expenseTitle : 'Quyết toán chi tiêu của nhóm', 56, 188, 788, 36);
  ctx.fillStyle = '#53647a'; ctx.font = '22px sans-serif'; ctx.fillText('NGƯỜI CHUYỂN', 56, 278);
  ctx.fillStyle = '#14243a'; ctx.font = '600 32px sans-serif'; drawLines(ctx, info.from, 56, 324, 788, 38);
  ctx.fillStyle = '#53647a'; ctx.font = '22px sans-serif'; ctx.fillText('NGƯỜI NHẬN', 56, 410);
  ctx.fillStyle = '#14243a'; ctx.font = '600 32px sans-serif'; drawLines(ctx, info.to, 56, 456, 788, 38);
  ctx.fillStyle = '#53647a'; ctx.font = '24px sans-serif'; ctx.fillText('SỐ TIỀN CẦN CHUYỂN', 56, 548);
  ctx.fillStyle = '#006c62'; ctx.font = '700 64px sans-serif'; ctx.fillText(money(amount), 56, 626);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(image, 194, 650, 512, 512);
  ctx.fillStyle = '#53647a'; ctx.font = '22px sans-serif';
  ctx.fillText('Quét bằng camera hoặc Zalo để mở trang thanh toán.', 56, 1210);
  ctx.font = '20px sans-serif';
  ctx.fillText('Xem số tiền cập nhật trên trang thanh toán trước khi chuyển.', 56, 1250);
  ctx.fillText('Chọn ngân hàng trên trang thanh toán để chuyển tiền.', 56, 1284);
  ctx.font = '18px sans-serif';
  ctx.fillText('Tạo lúc ' + new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }), 56, 1344);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Chưa tạo được ảnh chia sẻ.')), 'image/png'));
  const safeName = info.from.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'thanh-vien';
  const lines = [
    info.from + ' cần chuyển ' + money(amount) + ' cho ' + info.to + '.',
    info.expenseTitle ? info.expenseTitle + ' · ' + info.group : info.group,
    'Mở trang thanh toán ShareBill',
  ];
  return { src: canvas.toDataURL('image/png'), file: new File([blob], 'sharebill-' + safeName + '-' + amount + '.png', { type: 'image/png' }),
    message: { title: 'ShareBill · Chuyển ' + money(amount) + ' cho ' + info.to, text: [...lines, url].join('\n') },
    paymentLink: { url, text: lines.join('\n') } };
}

/** The invite capability stays in the URL fragment and is encoded locally. */
export async function prepareInviteQrShare(url: string, group: string, expiresAt: string): Promise<PreparedQrShare> {
  const { default: qr } = await import('qrcode');
  const src = await qr.toDataURL(url, { width: 620, margin: 4, errorCorrectionLevel: 'M' });
  await document.fonts.ready;
  const image = new Image(); image.src = src; await image.decode();
  const canvas = document.createElement('canvas'); canvas.width = 900; canvas.height = 1120;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Chưa tạo được QR lời mời.');
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 900, 1120);
  ctx.fillStyle = '#006c62'; ctx.fillRect(0, 0, 900, 138);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 40px sans-serif'; ctx.fillText('ShareBill', 56, 62);
  ctx.font = '26px sans-serif'; ctx.fillText('Mời bạn vào chuyến đi', 56, 108);
  ctx.fillStyle = '#14243a'; ctx.font = '700 36px sans-serif'; drawLines(ctx, group, 56, 202, 788, 46);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(image, 140, 294, 620, 620);
  ctx.fillStyle = '#53647a'; ctx.font = '25px sans-serif';
  ctx.fillText('Quét QR để mở lời mời và tham gia chuyến đi.', 56, 964);
  const expiry = new Date(expiresAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  ctx.font = '22px sans-serif'; ctx.fillText('Hết hạn: ' + expiry, 56, 1016);
  ctx.fillText('Đăng nhập ShareBill rồi xác nhận tham gia.', 56, 1060);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Chưa tạo được QR lời mời.')), 'image/png'));
  return { src: canvas.toDataURL('image/png'), file: new File([blob], 'sharebill-loi-moi.png', { type: 'image/png' }),
    message: { title: 'ShareBill · Mời vào chuyến đi', text: ['Mời bạn tham gia chuyến đi ' + group + '.', 'Hết hạn: ' + expiry, url].join('\n') } };
}

export function QrShareActions({ prepared, children, downloadLabel = 'Tải ảnh gửi Zalo' }: {
  prepared: PreparedQrShare; children?: ReactNode; downloadLabel?: string;
}) {
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [manualCopy, setManualCopy] = useState(false);
  const [manualLink, setManualLink] = useState(false);
  const locked = useRef(false);
  async function share() {
    if (locked.current) return;
    locked.current = true; setBusy(true); setNotice('');
    try {
      const image = { files: [prepared.file] };
      if (!navigator.share || !navigator.canShare?.(image)) {
        setNotice('Thiết bị chưa hỗ trợ chia sẻ ảnh trực tiếp. Hãy tải hoặc sao chép ảnh rồi gửi trong Zalo.'); return;
      }
      const data = { ...image, ...prepared.message };
      const canShareMessage = navigator.canShare(data);
      await navigator.share(canShareMessage ? data : image);
      setNotice(canShareMessage ? 'Đã mở chia sẻ ảnh. Chọn Zalo và cuộc trò chuyện muốn gửi.' :
        'Đã mở chia sẻ ảnh. Bấm Sao chép nội dung gửi nhóm để gửi kèm tin nhắn.');
    }
    catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'AbortError')) setNotice('Chưa chia sẻ được ảnh. Hãy tải hoặc sao chép ảnh rồi gửi trong Zalo.');
    } finally { locked.current = false; setBusy(false); }
  }

  async function shareLink() {
    if (locked.current || !prepared.paymentLink) return;
    locked.current = true; setBusy(true); setNotice('');
    try {
      const data = { title: prepared.message.title, ...prepared.paymentLink };
      if (!navigator.share || (navigator.canShare && !navigator.canShare(data))) {
        setNotice('Thiết bị chưa hỗ trợ chia sẻ liên kết trực tiếp. Sao chép liên kết thanh toán rồi mở Zalo để gửi.'); return;
      }
      await navigator.share(data);
      setNotice('Đã mở chia sẻ liên kết. Chọn Zalo và cuộc trò chuyện muốn gửi.');
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'AbortError')) {
        setNotice('Chưa chia sẻ được liên kết. Sao chép liên kết thanh toán rồi gửi trong Zalo.');
      }
    } finally { locked.current = false; setBusy(false); }
  }
  return <div className="qr-share-actions">
    <div className="qr-file-actions">
      <button type="button" className="primary-button" disabled={busy} onClick={() => void share()}>Chia sẻ ảnh</button>
      <a className="secondary-button" href={prepared.src} download={prepared.file.name}>{downloadLabel}</a>
    </div>
    {notice && <p role="status">{notice}</p>}
    {prepared.paymentLink && <>
      <button type="button" className="secondary-button" disabled={busy} onClick={() => void shareLink()}>Chia sẻ liên kết qua Zalo</button>
      <button type="button" className="text-button" onClick={async () => {
        try {
          await navigator.clipboard.writeText(prepared.paymentLink!.url);
          setNotice('Đã sao chép liên kết thanh toán. Mở Zalo để dán và gửi.');
        } catch { setManualLink(true); setNotice('Chọn đường dẫn thanh toán bên dưới để sao chép rồi gửi trong Zalo.'); }
      }}>Sao chép liên kết thanh toán</button>
      {manualLink && <label>Đường dẫn thanh toán<input readOnly value={prepared.paymentLink.url} onFocus={event => event.currentTarget.select()} /></label>}
    </>}
    <button type="button" className="text-button" onClick={async () => {
      try { await navigator.clipboard.writeText(prepared.message.text); setNotice('Đã sao chép nội dung.'); }
      catch { setManualCopy(true); setNotice('Không thể sao chép tự động.'); }
    }}>Sao chép nội dung gửi nhóm</button>
    {manualCopy && <label>Nội dung gửi nhóm Zalo<textarea readOnly value={prepared.message.text} rows={6} onFocus={event => event.currentTarget.select()} /></label>}
    {children}
    <button type="button" className="secondary-button" onClick={async () => {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': prepared.file })]);
        setNotice('Đã sao chép ảnh. Mở Zalo, dán ảnh vào cuộc trò chuyện rồi bấm gửi.');
      } catch { setNotice('Chưa sao chép được ảnh. Bấm ' + downloadLabel + ' rồi đính kèm ảnh trong cuộc trò chuyện.'); }
    }}>Sao chép ảnh</button>
    <a className="secondary-button" href="https://chat.zalo.me/" target="_blank" rel="noopener noreferrer">Mở Zalo Web</a>
    <p className="payment-caption">Nếu Zalo chỉ nhận ảnh, dùng Sao chép nội dung gửi nhóm rồi dán vào cuộc trò chuyện.</p>
  </div>;
}
