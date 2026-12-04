import { appName, planePath } from './brand';

export type InviteQrInfo = { group: string; dates?: string; inviter?: string; expires: string; remaining: number; maxUses: number };

const width = 768;
const navy = '#25437d';
const blue = '#235de5';
const ink = '#111d32';
const muted = '#485b75';

export function drawInviteQrCard(code: HTMLCanvasElement, info: InviteQrInfo): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const drawing = canvas.getContext('2d');
  if (!drawing) throw new Error('Chưa tạo được ảnh QR.');
  const context = drawing;

  const labelFont = '500 23px sans-serif';
  const tripFont = '700 32px sans-serif';
  const dateFont = '600 25px sans-serif';
  const noteFont = '500 22px sans-serif';

  function wrap(value: string, font: string, available: number) {
    context.font = font;
    const lines: string[] = [];
    let line = '';
    for (const word of value.trim().split(/\s+/u)) {
      const next = line ? `${line} ${word}` : word;
      if (context.measureText(next).width <= available) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const character of word) {
        if (line && context.measureText(line + character).width > available) {
          lines.push(line);
          line = '';
        }
        line += character;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  const trip = wrap(info.group, tripFont, 496);
  const dates = info.dates ? wrap(info.dates, dateFont, 496) : [];
  const inviter = info.inviter ? wrap(`Người mời: ${info.inviter}`, noteFont, 656) : [];
  const qrSize = code.width;
  const frame = qrSize + 16;
  const frameX = (width - frame) / 2;
  const frameY = 163;
  const hintY = frameY + frame + 28;
  const detailsY = hintY + 91;
  const dateY = detailsY + trip.length * 40 + 18;
  const noteY = dateY + (dates.length ? dates.length * 33 + 18 : 0);
  const footerY = noteY + 58 + inviter.length * 30;
  canvas.width = width;
  canvas.height = footerY + 97;

  function panel(x: number, y: number, w: number, h: number, radius: number, fill: string | CanvasGradient) {
    context.beginPath();
    context.roundRect(x, y, w, h, radius);
    context.fillStyle = fill;
    context.fill();
  }

  function write(lines: string[], x: number, y: number, font: string, color: string, leading: number) {
    context.font = font;
    context.fillStyle = color;
    context.textBaseline = 'top';
    lines.forEach((line, i) => context.fillText(line, x, y + i * leading));
  }

  context.fillStyle = '#e5efff';
  context.fillRect(0, 0, width, canvas.height);
  const sky = context.createLinearGradient(12, 140, width - 12, 12);
  sky.addColorStop(0, navy);
  sky.addColorStop(.7, blue);
  sky.addColorStop(1, '#217fe0');
  panel(8, 8, width - 16, 166, 24, sky);
  context.save();
  context.clip();
  context.fillStyle = 'rgba(143, 205, 255, .24)';
  context.beginPath();
  context.arc(605, 151, 70, 0, 2 * Math.PI);
  context.arc(741, 145, 54, 0, 2 * Math.PI);
  context.fill();
  context.transform(2.6, -.38, .38, 2.6, 638, 36);
  context.fillStyle = '#f0f7ff';
  const plane = new Path2D(planePath);
  context.fill(plane);
  context.restore();
  context.save();
  context.translate(58, 49);
  context.rotate(-32 * Math.PI / 180);
  context.scale(1.5, 1.5);
  context.translate(-12, -12);
  context.fillStyle = '#ffffff';
  context.fill(plane);
  context.restore();
  write([appName], 87, 27, '700 38px sans-serif', '#ffffff', 48);
  write(['Mời bạn tham gia chuyến đi'], 42, 80, '500 24px sans-serif', '#f0f7ff', 30);

  panel(8, 129, width - 16, canvas.height - 137, 24, '#ffffff');
  panel(frameX, frameY, frame, frame, 24, '#f0f6ff');
  context.drawImage(code, (width - qrSize) / 2, frameY + 8);
  context.strokeStyle = '#2186df';
  context.lineWidth = 3;
  context.lineCap = 'round';
  const corner = new Path2D('M 0 39 V 22 Q 0 0 22 0 H 39');
  for (const [x, dx] of [[frameX, 1], [frameX + frame, -1]]) {
    for (const [y, dy] of [[frameY, 1], [frameY + frame, -1]]) {
      context.save();
      context.translate(x, y);
      context.scale(dx, dy);
      context.stroke(corner);
      context.restore();
    }
  }

  panel(40, hintY, 688, 65, 17, '#e2edff');
  context.save();
  context.translate(60, hintY + 19);
  context.strokeStyle = blue;
  context.stroke(new Path2D('M 0 7 V 0 H 7 M 21 0 H 28 V 7 M 28 21 V 28 H 21 M 7 28 H 0 V 21 M 5 14 H 23'));
  context.restore();
  write(['Quét mã QR để mở lời mời và tham gia chuyến đi.'], 107, hintY + 19, noteFont, navy, 28);

  write(['Chuyến đi'], 54, detailsY + 5, labelFont, muted, 30);
  write(trip, 224, detailsY, tripFont, navy, 40);
  if (dates.length) {
    write(['Lịch trình'], 54, dateY, labelFont, muted, 30);
    write(dates, 224, dateY, dateFont, navy, 33);
  }
  write(inviter, 54, noteY, noteFont, muted, 30);
  write([`Đăng nhập ${appName} để xác nhận tham gia.`], 54, noteY + inviter.length * 30 + 4, noteFont, ink, 30);

  panel(40, footerY, 688, 62, 17, navy);
  write([`Hạn dùng: ${info.expires}`], 60, footerY + 19, noteFont, '#ffffff', 28);
  context.textAlign = 'right';
  write([`Còn ${info.remaining}/${info.maxUses} lượt tham gia`], 708, footerY + 19, noteFont, '#ffffff', 28);
  return canvas;
}
