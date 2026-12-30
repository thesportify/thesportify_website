import type { PassengerData } from '../types/journey';
import { generatePNR, getCoachBadge, hashString } from '../engine/TTESequence';

type Passenger = Partial<PassengerData>;
type Ctx = CanvasRenderingContext2D;

export interface TicketOptions {
  stamped?: boolean;
  /** Pixel density multiplier; layout stays 1200×640 */
  scale?: number;
}

export type ExportMode = 'ticket' | 'story';
export type ShareResult = 'shared' | 'downloaded' | 'cancelled';

const W = 1200;
const H = 640;
const TEAR = 880;
const CREAM = '#f7efdc';
const INK = '#17181d';
const NAVY = '#0b1c48';
const SAFFRON = '#ff7a14';
const SANS = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const MONO = '"SFMono-Regular", Consolas, "Courier New", monospace';

function context(canvas: HTMLCanvasElement): Ctx {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available');
  return ctx;
}

/** Seeded generator so the same passenger always gets the same grain. */
function seeded(seed: number): () => number {
  let s = seed || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

interface TextStyle {
  size: number;
  colour: string;
  weight?: number;
  font?: string;
  align?: CanvasTextAlign;
  maxWidth?: number;
}

/** Draws text, shrinking it until it fits `maxWidth`. */
function text(ctx: Ctx, value: string, x: number, y: number, s: TextStyle): void {
  const { weight = 600, font = SANS, align = 'left', maxWidth } = s;
  let size = s.size;
  ctx.font = `${weight} ${size}px ${font}`;
  while (maxWidth && size > 11 && ctx.measureText(value).width > maxWidth) {
    ctx.font = `${weight} ${--size}px ${font}`;
  }
  ctx.fillStyle = s.colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y, maxWidth);
}

function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fill(ctx: Ctx, colour: string | CanvasGradient, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w, h);
}

function drawRoute(ctx: Ctx): void {
  const y = 300;
  const nodes = [
    { x: 80, label: 'JAN ’26', align: 'left' as const },
    { x: 450, label: 'DEC ’26', align: 'center' as const },
    { x: 802, label: '2027 EXPRESS', align: 'right' as const },
  ];
  fill(ctx, NAVY, 80, y - 3, 370, 6);
  fill(ctx, SAFFRON, 450, y - 3, 352, 6);
  // Month ticks between January and December
  for (let i = 1; i < 11; i++) fill(ctx, NAVY, 80 + (i * 370) / 11 - 2, y - 8, 4, 16);
  text(ctx, '➔', 635, y - 12, { size: 26, colour: SAFFRON, align: 'center' });
  nodes.forEach((n, i) => {
    ctx.beginPath();
    ctx.arc(n.x, y, 13, 0, Math.PI * 2);
    ctx.fillStyle = i === 2 ? SAFFRON : CREAM;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = i === 2 ? SAFFRON : NAVY;
    ctx.stroke();
    const x = n.align === 'left' ? n.x - 14 : n.align === 'right' ? n.x + 14 : n.x;
    text(ctx, n.label, x, y + 46, { size: 22, colour: INK, weight: 800, align: n.align });
  });
}

function drawStats(ctx: Ctx, p: Passenger): void {
  const stats: readonly [string, string][] = [
    ['Favorite sport', p.favoriteSport?.trim() || '—'],
    ['Events played', p.eventsCount?.toString() ?? '—'],
    ['Goals achieved', p.goalsPct === undefined ? '—' : `${p.goalsPct}%`],
    ['Sportify rating', p.rating === undefined ? '—' : `${p.rating}/100`],
  ];
  stats.forEach(([label, value], i) => {
    const x = 40 + i * 199;
    box(ctx, x, 385, 185, 150, 14);
    ctx.lineWidth = 2;
    ctx.strokeStyle = NAVY;
    ctx.stroke();
    fill(ctx, i % 2 ? SAFFRON : NAVY, x + 18, 385, 60, 8);
    text(ctx, label, x + 92, 428, { size: 18, colour: '#6a5f4c', align: 'center', maxWidth: 165 });
    text(ctx, value, x + 92, 498, { size: 46, colour: INK, weight: 800, align: 'center', maxWidth: 160 });
  });
}

function drawStub(ctx: Ctx, p: Passenger, pnr: string): void {
  const badge = getCoachBadge(p);
  const mid = (TEAR + W) / 2;
  fill(ctx, '#111218', TEAR, 122, W - TEAR, H - 122);
  text(ctx, 'Coach', mid, 164, { size: 20, colour: '#a9a9b4', align: 'center' });
  text(ctx, badge.coach, mid, 226, { size: 58, colour: badge.accent, weight: 900, align: 'center', maxWidth: 270 });
  text(ctx, badge.title, mid, 262, { size: 20, colour: CREAM, align: 'center', maxWidth: 270 });
  fill(ctx, badge.accent, mid - 40, 284, 80, 4);
  text(ctx, p.rating?.toString() ?? '—', mid, 374, { size: 80, colour: '#ffffff', weight: 900, align: 'center' });
  text(ctx, 'out of 100', mid, 402, { size: 18, colour: '#a9a9b4', align: 'center' });

  // Decorative barcode, not machine readable
  fill(ctx, '#ffffff', 918, 428, 244, 112);
  const random = seeded(hashString(pnr));
  for (let x = 932; x < 1146; ) {
    const bar = 2 + Math.floor(random() * 3) * 2;
    fill(ctx, INK, x, 440, Math.min(bar, 1148 - x), 88);
    x += bar + 2 + Math.floor(random() * 2) * 2;
  }
  text(ctx, pnr, mid, 580, { size: 24, colour: CREAM, weight: 700, font: MONO, align: 'center' });
}

function drawStamp(ctx: Ctx): void {
  ctx.save();
  ctx.translate(636, 266);
  ctx.rotate(-0.09);
  ctx.scale(0.76, 0.76);
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = '#c9261d';
  ctx.lineWidth = 7;
  box(ctx, -190, -48, 380, 96, 14);
  ctx.stroke();
  ctx.lineWidth = 2;
  box(ctx, -178, -36, 356, 72, 8);
  ctx.stroke();
  text(ctx, 'APPROVED • 2027', 0, 13, { size: 36, colour: '#c9261d', weight: 900, align: 'center', maxWidth: 336 });
  ctx.restore();
}

export function renderTicketCard(canvas: HTMLCanvasElement, passenger: Passenger, options: TicketOptions = {}): void {
  const scale = options.scale ?? 1;
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = context(canvas);
  const pnr = generatePNR(passenger);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  ctx.save();
  box(ctx, 0, 0, W, H, 34);
  ctx.clip();
  fill(ctx, CREAM, 0, 0, W, H);

  // Woven paper: fine cross threads plus dot-matrix grain
  for (let y = 0; y < H; y += 4) fill(ctx, 'rgba(120,90,40,0.045)', 0, y, W, 1);
  for (let x = 0; x < W; x += 4) fill(ctx, 'rgba(255,255,255,0.22)', x, 0, 1, H);
  const random = seeded(hashString(pnr) ^ 0x9e3779b9);
  for (let i = 0; i < 9000; i++) fill(ctx, 'rgba(70,50,20,0.13)', random() * W, random() * H, 1.3, 1.3);

  fill(ctx, NAVY, 0, 0, W, 112);
  fill(ctx, '#ffffff', 0, 112, W, 4);
  fill(ctx, SAFFRON, 0, 116, W, 8);
  text(ctx, 'SPORTIFY 2027 EXPRESS', 40, 66, { size: 44, colour: '#ffffff', weight: 900, maxWidth: 700 });
  text(ctx, 'Vande Bharat class boarding pass', 42, 96, { size: 19, colour: '#ffb46b' });
  text(ctx, 'PNR', 1160, 45, { size: 17, colour: '#aab4d0', align: 'right' });
  text(ctx, pnr, 1160, 84, { size: 32, colour: '#ffffff', weight: 700, font: MONO, align: 'right' });

  const label = { size: 17, colour: '#6a5f4c' };
  const value = { colour: INK, weight: 800 };
  text(ctx, 'Passenger name', 40, 165, label);
  text(ctx, passenger.name?.trim() || 'Passenger', 40, 218, { ...value, size: 54, maxWidth: 530 });
  text(ctx, 'Age', 610, 165, label);
  text(ctx, passenger.age?.toString() ?? '—', 610, 214, { ...value, size: 40 });
  text(ctx, 'Class of', 710, 165, label);
  text(ctx, passenger.boardingYear?.toString() ?? '—', 710, 214, { ...value, size: 40 });

  drawRoute(ctx);
  drawStats(ctx, passenger);
  text(ctx, 'Issued at 2026 Terminal Junction. Valid for one full year of sport.', 40, 586, { size: 18, colour: '#6a5f4c' });
  fill(ctx, SAFFRON, 0, 614, TEAR, 26);
  fill(ctx, NAVY, 0, 606, TEAR, 8);
  drawStub(ctx, passenger, pnr);

  ctx.setLineDash([9, 11]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#8c8270';
  ctx.beginPath();
  ctx.moveTo(TEAR, 140);
  ctx.lineTo(TEAR, H - 30);
  ctx.stroke();
  ctx.setLineDash([]);
  if (options.stamped) drawStamp(ctx);
  ctx.restore();

  // Punch the tear notches through to transparency
  ctx.globalCompositeOperation = 'destination-out';
  for (const y of [0, H]) {
    ctx.beginPath();
    ctx.arc(TEAR, y, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG export failed'))), 'image/png');
  });
}

export function renderStoryExport(passenger: Passenger): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = context(canvas);

  const sky = ctx.createLinearGradient(0, 0, 0, 1920);
  sky.addColorStop(0, '#050816');
  sky.addColorStop(0.55, '#101f52');
  sky.addColorStop(0.72, '#3a1b2e');
  sky.addColorStop(1, '#050507');
  fill(ctx, sky, 0, 0, 1080, 1920);
  const glow = ctx.createRadialGradient(540, 1330, 0, 540, 1330, 700);
  glow.addColorStop(0, 'rgba(255,122,20,0.55)');
  glow.addColorStop(1, 'rgba(255,122,20,0)');
  fill(ctx, glow, 0, 0, 1080, 1920);

  // Rails running to the horizon
  ctx.strokeStyle = 'rgba(255,200,140,0.35)';
  ctx.lineWidth = 6;
  for (const x of [180, 900]) {
    ctx.beginPath();
    ctx.moveTo(540 + (x - 540) * 0.04, 1330);
    ctx.lineTo(x, 1920);
    ctx.stroke();
  }
  for (let t = 0.08; t < 1; t *= 1.32) {
    const half = 30 + t * 400;
    fill(ctx, `rgba(255,200,140,${0.08 + t * 0.12})`, 540 - half, 1330 + t * 590, half * 2, 3 + t * 12);
  }

  text(ctx, 'Next stop', 540, 370, { size: 46, colour: '#ffb46b', align: 'center' });
  text(ctx, '2027', 540, 560, { size: 220, colour: '#ffffff', weight: 900, align: 'center' });

  const ticket = document.createElement('canvas');
  renderTicketCard(ticket, passenger, { stamped: true, scale: 2 });
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 30;
  ctx.drawImage(ticket, 40, 690, 1000, (1000 * H) / W);
  ctx.restore();

  text(ctx, '#SportifyExpress2027', 540, 1550, { size: 52, colour: '#ffffff', weight: 800, align: 'center' });
  text(ctx, '#IITMadrasBS  #TheSportify', 540, 1620, { size: 38, colour: '#ffb46b', align: 'center' });

  return toBlob(canvas);
}

function download(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give slower mobile browsers time to start the download.
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Call directly from a click or tap: the share sheet needs a user gesture. */
export async function shareOrDownloadTicket(passenger: Passenger, mode: ExportMode): Promise<ShareResult> {
  let blob: Blob;
  if (mode === 'story') {
    blob = await renderStoryExport(passenger);
  } else {
    const canvas = document.createElement('canvas');
    renderTicketCard(canvas, passenger, { stamped: true, scale: 2 });
    blob = await toBlob(canvas);
  }
  const filename = `${generatePNR(passenger)}-${mode}.png`;
  const files = [new File([blob], filename, { type: 'image/png' })];

  const mobile = window.matchMedia('(pointer: coarse)').matches;
  if (mobile && navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files, title: 'Sportify 2027 Express' });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    }
  }
  download(blob, filename);
  return 'downloaded';
}
