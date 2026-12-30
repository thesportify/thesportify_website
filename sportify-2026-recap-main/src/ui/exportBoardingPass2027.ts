// From Uiverse.io by zeeshan_2112 - https://uiverse.io/zeeshan_2112/shy-rattlesnake-3
// MIT License, Copyright (c) zeeshan_2112 (zeeshan khan)

import type { PassengerData } from '../types/journey';
import {
  BOARDING_PASS_THEMES,
  buildPassId,
  type BoardingPassThemeId,
} from './BoardingPass2027';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 2): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}

/**
 * Renders a razor-sharp 1080×1920 shareable social story PNG matching the Uiverse
 * 2027 Sportify Express Boarding Pass design with full athlete profile, win details,
 * events joined, 12-stop route, memory quote & barcode.
 */
export async function renderBoardingPass2027Blob(
  passenger: Partial<PassengerData>,
  themeId: BoardingPassThemeId,
  logoUrl = '/sportify-official-logo.png'
): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const theme = BOARDING_PASS_THEMES[themeId];
  const passId = buildPassId(passenger);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Atmospheric dark gradient story backdrop
  const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.25, 80, W * 0.5, H * 0.5, H * 0.72);
  bgGrad.addColorStop(0, '#182038');
  bgGrad.addColorStop(0.55, '#090d1b');
  bgGrad.addColorStop(1, '#04060d');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle accent glow aura behind card
  const aura = ctx.createRadialGradient(W * 0.5, H * 0.49, 40, W * 0.5, H * 0.49, 540);
  aura.addColorStop(0, theme.glow);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, W, H);

  // Top social headline
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd28a';
  ctx.font = '700 28px monospace';
  ctx.fillText('ALL ABOARD • SEASON 2027', W / 2, 148);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 54px "Space Grotesk", "Segoe UI", sans-serif';
  ctx.fillText("I'VE BOARDED THE EXPRESS!", W / 2, 214);

  // Card geometry (generous space for enriched profile ticket!)
  const cx = 100;
  const cw = W - 200;
  const topY = 264;
  const mainH = 1080;
  const stubH = 266;
  const notchR = 34;

  // Main upper body
  ctx.save();
  roundRect(ctx, cx, topY, cw, mainH, 36);
  ctx.clip();
  ctx.fillStyle = theme.bg;
  ctx.fillRect(cx, topY, cw, mainH);

  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1.6;
  for (let gx = cx; gx <= cx + cw; gx += 62) {
    ctx.beginPath();
    ctx.moveTo(gx, topY);
    ctx.lineTo(gx, topY + mainH);
    ctx.stroke();
  }
  for (let gy = topY; gy <= topY + mainH; gy += 62) {
    ctx.beginPath();
    ctx.moveTo(cx, gy);
    ctx.lineTo(cx + cw, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Stub body
  ctx.save();
  roundRect(ctx, cx, topY + mainH, cw, stubH, 36);
  ctx.clip();
  ctx.fillStyle = theme.bgLight;
  ctx.fillRect(cx, topY + mainH, cw, stubH);
  ctx.restore();

  // Outer subtle border highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2.5;
  roundRect(ctx, cx, topY, cw, mainH + stubH, 36);
  ctx.stroke();

  // Perforation cutouts & dashed line
  const perfY = topY + mainH;
  ctx.fillStyle = '#080c19';
  ctx.beginPath();
  ctx.arc(cx, perfY, notchR, 0, Math.PI * 2);
  ctx.arc(cx + cw, perfY, notchR, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(cx + 50, perfY);
  ctx.lineTo(cx + cw - 50, perfY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Header: logo + SPORTIFY + 2027 PASS pill
  const px = cx + 60;
  const logo = await loadImage(logoUrl);
  if (logo) {
    ctx.drawImage(logo, px, topY + 48, 84, 84);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.textMain;
  ctx.font = '900 40px "Space Grotesk", "Segoe UI", sans-serif';
  ctx.fillText('SPORTIFY', px + (logo ? 102 : 0), topY + 104);

  const pillW = 190;
  const pillH = 48;
  const pillX = cx + cw - 60 - pillW;
  const pillY = topY + 66;
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 3;
  roundRect(ctx, pillX, pillY, pillW, pillH, 24);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = theme.accent;
  ctx.font = '800 21px "Space Grotesk", "Segoe UI", sans-serif';
  ctx.fillText('2027 PASS', pillX + pillW / 2, pillY + 32);

  // Hero title
  ctx.textAlign = 'left';
  const tGrad = ctx.createLinearGradient(px, topY + 190, px + 560, topY + 336);
  tGrad.addColorStop(0, theme.textMain);
  tGrad.addColorStop(1, theme.titleEnd);
  ctx.fillStyle = tGrad;
  ctx.font = '900 78px "Space Grotesk", "Segoe UI", sans-serif';
  ctx.fillText('BOARDED', px, topY + 236);
  ctx.fillText("EXPRESS '27", px, topY + 314);

  ctx.fillStyle = theme.textMuted;
  ctx.font = '600 26px "Space Grotesk", "Segoe UI", sans-serif';
  ctx.fillText('IIT Madras BS • Official Sports Society', px, topY + 362);

  // Detailed Profile Grid (2×3 + full-width Championship Win row)
  const genderLabel =
    passenger.gender === 'female' ? 'Female' : passenger.gender === 'male' ? 'Male' : 'Athlete';
  const winSummary = passenger.everWon
    ? [passenger.wonGame?.trim(), passenger.wonWhen?.trim()].filter(Boolean).join(' • ') || 'Verified Winner'
    : '2027 Contender';

  const fields: Array<[string, string]> = [
    ['ATHLETE', passenger.name || 'Sportify Champion'],
    ['PROFILE', passenger.age ? `${passenger.age} yrs • ${genderLabel}` : genderLabel],
    ['FAVORITE SPORT', passenger.favoriteSport || 'All-Rounder'],
    ['SPORTS / EVENTS', `${passenger.sportsCount ?? 0} Sports • ${passenger.eventsCount ?? 0} Events`],
    ['HEALTH GOALS \'26', `${passenger.goalsPct ?? 70}% survived`],
    ['DAILY PLAY TIME', `${passenger.dailyPlayTime ?? 60} min / day`],
  ];

  const colW = (cw - 120 - 36) / 2;
  fields.forEach(([label, val], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const fx = px + col * (colW + 36);
    const fy = topY + 428 + row * 108;
    ctx.fillStyle = theme.textMuted;
    ctx.font = '700 18px monospace';
    ctx.fillText(label, fx, fy);
    ctx.fillStyle = theme.textMain;
    ctx.font = '700 30px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText(val.slice(0, 24), fx, fy + 40);
  });

  // Full-width Championship Win / Status row
  const winY = topY + 754;
  ctx.fillStyle = theme.textMuted;
  ctx.font = '700 18px monospace';
  ctx.fillText(passenger.everWon ? 'CHAMPIONSHIP WIN' : 'STATUS', px, winY);
  ctx.fillStyle = passenger.everWon ? theme.accent : theme.textMain;
  ctx.font = '700 30px "Space Grotesk", "Segoe UI", sans-serif';
  ctx.fillText((passenger.everWon ? `🏆 ${winSummary}` : winSummary).slice(0, 46), px, winY + 40);

  // Events joined summary
  const evList = passenger.eventsPlayed ?? [];
  const evLine = evList.length > 0 ? evList.slice(0, 5).join(' • ') + (evList.length > 5 ? ` +${evList.length - 5}` : '') : '';
  if (evLine) {
    ctx.fillStyle = theme.textMuted;
    ctx.font = '700 17px monospace';
    ctx.fillText(`EVENTS JOINED (${evList.length})`, px, topY + 840);
    ctx.fillStyle = theme.textMain;
    ctx.font = '600 22px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText(evLine.slice(0, 62), px, topY + 872);
  }

  // Memory quote box
  const memY = topY + 902;
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  roundRect(ctx, px, memY, cw - 120, 96, 14);
  ctx.fill();
  ctx.fillStyle = theme.accent;
  ctx.fillRect(px, memY, 8, 96);
  ctx.fillStyle = theme.textMain;
  ctx.font = '600 23px "Space Grotesk", "Segoe UI", sans-serif';
  const memLines = wrapText(
    ctx,
    `“${passenger.experience || 'Twelve unforgettable stops across India — boarded for 2027!'}”`,
    cw - 170,
    2
  );
  memLines.forEach((ln, i) => ctx.fillText(ln, px + 26, memY + 38 + i * 30));

  // Route strip inside bottom of main panel
  ctx.textAlign = 'center';
  ctx.fillStyle = theme.textMuted;
  ctx.font = '600 17px monospace';
  ctx.fillText('HYB • SBC • BCT • ADI • JP • REASI • NDLS • DDN • AY • PNBE • HWH • MAS', W / 2, topY + 1044);

  // Stub barcode + ID
  ctx.textAlign = 'left';
  const barX = px;
  const barY = perfY + 62;
  const bars = [4, 4, 8, 3, 6, 3, 10, 4, 6, 4, 8, 3, 6, 6, 4, 8, 4, 3, 10, 5, 4, 6, 3, 8, 4];
  let bx = barX;
  ctx.fillStyle = theme.barcodeColor;
  bars.forEach((bw, idx) => {
    if (idx % 2 === 0) ctx.fillRect(bx, barY, bw * 2.2, 88);
    bx += bw * 2.2 + 7;
  });
  ctx.fillStyle = theme.textMuted;
  ctx.font = '700 21px monospace';
  ctx.fillText(passId, barX, barY + 128);

  // Stub big glowing score
  ctx.textAlign = 'right';
  ctx.fillStyle = theme.textMuted;
  ctx.font = '700 21px monospace';
  ctx.fillText('SCORE', cx + cw - 60, perfY + 88);
  ctx.fillStyle = theme.accent;
  ctx.font = '900 108px "Space Grotesk", "Segoe UI", sans-serif';
  ctx.fillText(String(passenger.rating ?? 88), cx + cw - 60, perfY + 194);

  // Footer credits line
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.font = '600 23px monospace';
  ctx.fillText('12 STATIONS ACROSS INDIA • 2026 RECAP', W / 2, 1694);
  ctx.fillStyle = '#ffd28a';
  ctx.font = '700 26px "Space Grotesk", "Segoe UI", sans-serif';
  ctx.fillText('SPORTIFY • IIT MADRAS BS SPORTS SOCIETY', W / 2, 1748);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.78)';
  ctx.font = '600 20px monospace';
  ctx.fillText('#Sportify #SportifyExpress2027 #IITMadrasBS', W / 2, 1800);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to export boarding pass PNG'));
    }, 'image/png');
  });
}

export async function downloadBoardingPass2027(
  passenger: Partial<PassengerData>,
  themeId: BoardingPassThemeId,
  logoUrl = '/sportify-official-logo.png'
): Promise<void> {
  const blob = await renderBoardingPass2027Blob(passenger, themeId, logoUrl);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sportify-express-2027-${(passenger.name || 'pass').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function shareBoardingPass2027(
  passenger: Partial<PassengerData>,
  themeId: BoardingPassThemeId,
  logoUrl = '/sportify-official-logo.png'
): Promise<'shared' | 'downloaded'> {
  const blob = await renderBoardingPass2027Blob(passenger, themeId, logoUrl);
  const file = new File([blob], 'sportify-express-2027.png', { type: 'image/png' });
  const shareText = `I've boarded Sportify Express 2027! 🚂✨ Rating: ${passenger.rating ?? 88}/100 • Fav Sport: ${passenger.favoriteSport || 'All-Rounder'} — Sportify, IIT Madras BS Official Sports Society #Sportify #SportifyExpress2027`;

  try {
    if (navigator.share) {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Sportify Express 2027 Boarding Pass',
          text: shareText,
          files: [file],
        });
        return 'shared';
      }
      await navigator.share({
        title: 'Sportify Express 2027 Boarding Pass',
        text: shareText,
      });
      return 'shared';
    }
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') return 'shared';
  }

  try {
    await navigator.clipboard?.writeText(shareText);
  } catch {
    // ignore clipboard restrictions
  }
  await downloadBoardingPass2027(passenger, themeId, logoUrl);
  return 'downloaded';
}
