import type { MonthCode } from './billboards';
import { getImageConcurrency, isConstrainedNetwork } from '../utils/network';

export interface CuratedMediaItem {
  src: string;
  /** Exact measured intrinsic aspect ratio (`naturalWidth / naturalHeight`). */
  ratio: number;
  tag: string;
  headline: string;
  sub: string;
}

export interface MonthGalleryEntry {
  /** Primary wide banner (`ratio >= 1.5`) when the folder includes one. */
  banner?: string;
  bannerRatio?: number;
  bannerCopy?: { tag: string; headline: string; sub: string };
  /** Additional wide banners (e.g. NOV has 3 horizontal banners). */
  extraBanners?: readonly CuratedMediaItem[];
  /** Browser-safe portrait & square posters (all optimized WebP, zero HEIC/duplicates). */
  posters: readonly string[];
  posterItems: readonly CuratedMediaItem[];
  /** Optional editorial plaque copy for single-poster months (APR). */
  statPlaque?: { tag: string; headline: string; sub: string };
}

const enc = (folder: string, file: string): string =>
  `/${encodeURIComponent(folder)}/${encodeURIComponent(file)}`;

const item = (
  folder: string,
  file: string,
  ratio: number,
  tag: string,
  headline: string,
  sub: string,
): CuratedMediaItem => ({
  src: enc(folder, file),
  ratio,
  tag,
  headline,
  sub,
});

/**
 * Curated browser-safe banner & poster manifest — ALL raster assets optimized to
 * Retina-sharp WebP with exact measured aspect ratios AND individually verified
 * tag/headline/sub copy matching the actual artwork on every single slide!
 */
export const MONTH_GALLERY: Record<MonthCode, MonthGalleryEntry> = {
  JAN: {
    banner: enc('jan', 'jan.webp'),
    bannerRatio: 1.78, // 640×360 (16:9)
    bannerCopy: {
      tag: 'JAN 2026 • COLLAB',
      headline: 'PARADOX IN MARGAZHI × SPORTIFY',
      sub: 'IIT Madras BS Sports Society',
    },
    posters: [
      enc('jan', 'jan (1).webp'),
      enc('jan', 'jan (2).webp'),
      enc('jan', 'jan (3).webp'),
      enc('jan', 'jan (6).webp'),
      enc('jan', 'jan (8).webp'),
    ],
    posterItems: [
      item('jan', 'jan (1).webp', 0.80, 'JAN 2026 • MARGAZHI', 'THE TRAITORS', 'Find the Truth Before It Finds You'),
      item('jan', 'jan (2).webp', 0.80, 'JAN 2026 • MARGAZHI', 'SPORTS TRIVIA SHOWDOWN', 'Fast Mind • Fierce Competition'),
      item('jan', 'jan (3).webp', 0.80, 'JAN 2026 • MARGAZHI', 'IPL AUCTION SHOWDOWN', 'Bid. Strategise. Conquer.'),
      item('jan', 'jan (6).webp', 1.00, 'JAN 2026 • MEETUP #495', 'AGRA SPORTS MEETUP', 'Sportify × Kaziranga House'),
      item('jan', 'jan (8).webp', 0.75, 'JAN 2026 • 23 JAN', 'SPORTS MEETUP AGRA', 'Kothi Meena Bazaar Ground • 10 AM'),
    ],
  },
  FEB: {
    banner: enc('fab', 'fab.webp'),
    bannerRatio: 4.34, // 482×111 (ultra-wide ribbon)
    bannerCopy: {
      tag: 'FEB 2026 • FLAGSHIP',
      headline: 'RASHTRIYA KHEL MAHOTSAV 2026',
      sub: 'Sportify Nationwide Sports Series',
    },
    posters: [
      enc('fab', 'fab-1-square.webp'),
      enc('fab', 'fab (1).webp'),
      enc('fab', 'fab (2).webp'),
      enc('fab', 'fab (3).webp'),
    ],
    posterItems: [
      item('fab', 'fab (1).webp', 0.80, 'FEB 2026 • MEETUP #523', 'RKM — JAIPUR CHAPTER', 'Sundarbans × Nallamala × Sportify'),
      item('fab', 'fab-1-square.webp', 1.00, 'FEB 2026 • MEETUP #516', 'PICKLEBALL NAGPUR MEETUP', 'Sportify × Sundarbans House'),
      item('fab', 'fab (2).webp', 0.80, 'FEB 2026 • MEETUP #534', 'RKM — KOLKATA CHAPTER', 'Sundarbans × Kaziranga × Nallamala'),
      item('fab', 'fab (3).webp', 0.80, 'FEB 2026 • MEETUP #520', 'RKM — LUCKNOW CHAPTER', 'Sundarbans × Nallamala × Sportify'),
    ],
  },
  MAR: {
    posters: [
      enc('march', 'march-main.webp'),
      enc('march', 'march.webp'),
    ],
    posterItems: [
      item('march', 'march-main.webp', 1.00, 'MAR 2026 • WATCH PARTY', 'IND VS WI LIVE SCREENING', 'Sun 01 Mar • 7:00 PM IST • Google Meet'),
      item('march', 'march.webp', 1.00, '15 FEB 2026 • NAGPUR', 'PICKLEBALL POWER PULSE', 'Prism Court • 4:30 PM Onwards'),
    ],
  },
  APR: {
    posters: [
      enc('apr', 'April.webp'),
    ],
    posterItems: [
      item('apr', 'April.webp', 1.00, 'APR 2026 • MEETUP #595', 'PUNE BADMINTON MEETUP', 'Multi-House Meetup × Sportify'),
    ],
    statPlaque: {
      tag: 'APR 2026 • COMMUNITY',
      headline: 'PLAY • MEET • BELONG',
      sub: 'Students Connecting Across India Through Sport',
    },
  },
  MAY: {
    banner: enc('may', 'may-banner.webp'),
    bannerRatio: 4.34, // 850×196 (ultra-wide ribbon)
    bannerCopy: {
      tag: 'MAY 2026 • QUIZ LEAGUE',
      headline: 'SPORTIFY QUIZ LEAGUE (SQL) S2',
      sub: 'Season 2 Trivia Showdown',
    },
    posters: [
      enc('may', 'May  (1).webp'),
      enc('may', 'May  (2).webp'),
      enc('may', 'may-square.webp'),
    ],
    posterItems: [
      item('may', 'May  (1).webp', 1.00, 'MAY 2026 • SQL SEASON 2', 'FEMALE WINNER: MUSKAN AGRAWAL', 'Sportify Quiz League Champion'),
      item('may', 'May  (2).webp', 1.00, 'MAY 2026 • SQL SEASON 2', 'SQL SEASON 2 WINNERS', '1st Sayantan • 2nd Saurabh • 3rd Aakash'),
      item('may', 'may-square.webp', 1.00, 'MAY 2026 • SESSION 02', 'SPORTIFY QUIZ LEAGUE (SQL)', 'Every Saturday • Sportify Instagram'),
    ],
  },
  JUN: {
    banner: enc('june', 'june.webp'),
    bannerRatio: 3.87, // 735×190 (wide ribbon)
    bannerCopy: {
      tag: 'JUN 2026 • COLLAB',
      headline: "SPORTIFY SOCIETY × PARADOX'26",
      sub: 'Official Fest Event Lineup',
    },
    posters: [
      enc('june', 'june (1).webp'),
      enc('june', 'june (2).webp'),
      enc('june', 'june (3).webp'),
      enc('june', 'june (4).webp'),
      enc('june', 'june (5).webp'),
      enc('june', 'june (6).webp'),
      enc('june', 'june (7).webp'),
    ],
    posterItems: [
      item('june', 'june (2).webp', 0.85, "JUN 2026 • PARADOX'26", 'PARADOX CHAMPIONS LEAGUE', 'Dribble, Dash, and Dominate'),
      item('june', 'june (1).webp', 0.90, "JUN 2026 • PARADOX'26", 'ECHO // PROMETHEUS', 'Women in Tech × Tech Society × Sportify'),
      item('june', 'june (3).webp', 0.85, "JUN 2026 • PARADOX'26", 'THE BURN CLUB', 'Zumba. Sweat. Repeat • Pravaha × Sportify'),
      item('june', 'june (4).webp', 0.85, "JUN 2026 • PARADOX'26", 'IPL AUCTION SHOWDOWN 4.0', 'Bid. Strategise. Conquer.'),
      item('june', 'june (5).webp', 0.86, "JUN 2026 • PARADOX'26", 'VOLLEY VIBES', 'Spike the Rivalry'),
      item('june', 'june (6).webp', 0.85, "JUN 2026 • PARADOX'26", 'PARADOX BADMINTON LEAGUE', 'Smash, Serve and Dominate'),
      item('june', 'june (7).webp', 0.84, "JUN 2026 • PARADOX'26", 'KAMPUS RUN', 'Miles With Purpose • 3 KM & 5 KM'),
    ],
  },
  JUL: {
    banner: enc('july', 'jul.svg'),
    bannerRatio: 2.65, // 300×113
    bannerCopy: {
      tag: 'JUL 2026 • SCREENING',
      headline: 'MOVIE NIGHT',
      sub: 'Iconic Sports Films • Popcorn • Watch Party',
    },
    posters: [
      enc('july', 'july.webp'),
    ],
    posterItems: [
      item('july', 'july.webp', 0.71, 'JUL 2026 • COMMUNITY', 'SPORTIFY GAME NIGHT', 'Dice, Trivia & Squad Showdowns'),
    ],
  },
  AUG: {
    posters: [
      enc('aug', 'aug.webp'),
      enc('aug', 'aug 1.webp'),
    ],
    posterItems: [
      item('aug', 'aug.webp', 1.00, 'AUG 2026 • 20 AUG', 'SPORTIFY ORIENTATION SESSION', '20th August 2026 • 7:00 PM'),
      item('aug', 'aug 1.webp', 1.00, 'AUG 2026 • 23 AUG', 'SPORTIFY GAME NIGHT', 'Sun 23 Aug • 8:30 PM • Google Meet'),
    ],
  },
  SEP: {
    posters: [
      enc('sep', 'sep.webp'),
      enc('sep', 'sep 1.webp'),
      enc('sep', 'sep 2.webp'),
      enc('sep', 'sep 3.webp'),
      enc('sep', 'sep 4.webp'),
      enc('sep', 'sep - (1).webp'),
      enc('sep', 'sep - (2).webp'),
      enc('sep', 'sep - (3).webp'),
      enc('sep', 'sep - (4).webp'),
    ],
    posterItems: [
      item('sep', 'sep.webp', 0.80, 'SEP 2026 • 1–3 SEP', 'COLOURS IN MOTION', 'Sportify Her Mini-Challenge'),
      item('sep', 'sep 1.webp', 0.80, 'SEP 2026 • TESSERACT × PARADOX', 'BACK 2 BACHPAN', 'A Ticket Back to Childhood'),
      item('sep', 'sep 2.webp', 0.80, 'SEP 2026 • PARADOX EVENT', 'IPL AUCTION SHOWDOWN', 'Build the Squad, Win the Glory'),
      item('sep', 'sep 3.webp', 0.80, 'SEP 2026 • PARADOX EVENT', 'SPORTS TRIVIA SHOWDOWN 2.0', 'Where Sports Meets Fun'),
      item('sep', 'sep 4.webp', 0.80, 'SEP 2026 • PARADOX EVENT', 'TRAITORS', 'Every Word Is a Clue, Every Silence Is a Lie'),
      item('sep', 'sep - (1).webp', 1.00, 'SEP 2026 • 14 SEP', 'PATNA CRICKET MEETUP', 'Urja Turf Stadium • 11:30 AM – 4 PM'),
      item('sep', 'sep - (2).webp', 0.78, 'SEP 2026 • 14 SEP', 'KANPUR CRICKET MEETUP', 'Turf Arena • 11:30 AM – 3:00 PM'),
      item('sep', 'sep - (3).webp', 1.00, 'SEP 2026 • MEETUP #783', 'DELHI BADMINTON MEETUP', 'Sportify × Gir × Bandipur × Pichavaram'),
      item('sep', 'sep - (4).webp', 0.80, 'SEP 2026 • 14 SEP', 'DELHI BADMINTON EDITION', 'DTA Academy, Rohini • 11:00 AM'),
    ],
  },
  OCT: {
    banner: enc('oct', 'oct 1.webp'),
    bannerRatio: 1.51, // 545×361 (3:2 landscape editorial photo)
    bannerCopy: {
      tag: 'OCT 2026 • 10–24 OCT',
      headline: 'SPORTIFY HER MINI SERIES',
      sub: 'Speak Up • Live Fun Quiz • Know the Unknown',
    },
    posters: [
      enc('oct', 'oct 1 .webp'),
      enc('oct', 'oct.webp'),
    ],
    posterItems: [
      item('oct', 'oct 1 .webp', 0.80, 'OCT 2026 • 31 OCT', 'KABADDI FINAL: IND VS SL', 'Commonwealth Kabaddi • 9:00 PM Meet'),
      item('oct', 'oct.webp', 0.80, 'OCT 2026 • NEWSLETTER', 'THE PODIUM — OCTOBER 2026', 'Asian Games • Chicago Marathon • US GP'),
    ],
  },
  NOV: {
    banner: enc('nov', 'nov-banner.webp'),
    bannerRatio: 2.72, // 768×282
    bannerCopy: {
      tag: 'NOV 2026 • SPORTIFY',
      headline: 'SPORTIFY SAAVAN EDITION',
      sub: 'Sportify 2026 Recap',
    },
    extraBanners: [
      item('nov', 'nov2.webp', 2.77, 'NOV 2026 • EDITORIAL', 'THE PODIUM IS BACK', 'Sportify Newsletter • 2026 Edition'),
      item('nov', 'nov3.webp', 2.58, 'NOV 2026 • SERIES', 'BEYOND THE GAME SERIES', 'Stories Beyond the Scoreboard'),
    ],
    posters: [
      enc('nov', 'nov-poster.webp'),
    ],
    posterItems: [
      item('nov', 'nov-poster.webp', 0.80, 'NOV 2026 • NEWSLETTER', 'THE PODIUM — NOVEMBER 2026', "Men's Hockey • Shooting • IPL 2027 • Sindhu"),
    ],
  },
  DEC: {
    banner: enc('dec', 'dec.webp'),
    bannerRatio: 1.91, // 764×401
    bannerCopy: {
      tag: 'DEC 2026 • SERIES',
      headline: 'BEYOND THE GAME: F1 SERIES',
      sub: 'Sportify F1 Deep Dive',
    },
    posters: [
      enc('dec', 'dec 1.webp'),
      enc('dec', 'dec 2.webp'),
      enc('dec', 'dec-7.webp'),
      enc('dec', 'dec 3.webp'),
      enc('dec', 'dec 5.webp'),
    ],
    posterItems: [
      item('dec', 'dec 1.webp', 1.01, 'DEC 2026 • 6 DEC', 'ABU DHABI GP WATCH PARTY', 'Final Race • 6:15 PM IST'),
      item('dec', 'dec 2.webp', 0.75, 'DEC 2026 • 16 DEC', 'IPL AUCTION PREDICTION LEAGUE', 'Pitch Perfect Predictions • 10:45 AM'),
      item('dec', 'dec-7.webp', 0.57, 'DEC 2026 • WINNERS', 'IPL AUCTION PREDICTION WINNERS', '1st Abhishek D • 2nd Santhos • 3rd Additya'),
      item('dec', 'dec 3.webp', 0.80, 'DEC 2026 • 27 DEC', 'DATE AMONG SPORTIFY HER', 'Never Have I Ever + Among Us'),
      item('dec', 'dec 5.webp', 1.00, 'DEC 2026 • 13 DEC', 'BEYOND THE GAME: KABADDI', 'Kabaddi Edition • From 6:00 PM'),
    ],
  },
};

const MONTH_CODES: readonly MonthCode[] = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
];

export interface MonthMediaSlide {
  key: string;
  kind: 'banner' | 'poster' | 'stat';
  src?: string;
  ratio?: number;
  tag: string;
  headline: string;
  sub: string;
  /** 1-based position in this month's full trackside lineup. */
  index: number;
  total: number;
}

export interface LegParadeSchedule {
  month: MonthCode;
  slides: MonthMediaSlide[];
  /** Start offset (seconds after `s1End`) for each slide in the line. */
  offsets: number[];
  passSec: number;
  s1End: number;
  s2End: number;
  s3End: number;
  arriveEnd: number;
}

/**
 * Returns every single browser-safe banner and poster for a month in display order
 * (no poster hidden behind a stack!) with its own artwork-matched caption.
 */
export function getMonthSlides(month: MonthCode): MonthMediaSlide[] {
  const entry = MONTH_GALLERY[month];
  const raw: Array<{
    key: string;
    kind: 'banner' | 'poster' | 'stat';
    src?: string;
    ratio?: number;
    tag: string;
    headline: string;
    sub: string;
  }> = [];

  if (entry.banner && entry.bannerRatio) {
    raw.push({
      key: `${month}-banner-0`,
      kind: 'banner',
      src: entry.banner,
      ratio: entry.bannerRatio,
      tag: entry.bannerCopy?.tag ?? `${month} 2026`,
      headline: entry.bannerCopy?.headline ?? month,
      sub: entry.bannerCopy?.sub ?? 'Sportify 2026 Recap',
    });
  }
  if (entry.extraBanners) {
    entry.extraBanners.forEach((b, i) => {
      raw.push({
        key: `${month}-xbanner-${i}`,
        kind: 'banner',
        src: b.src,
        ratio: b.ratio,
        tag: b.tag,
        headline: b.headline,
        sub: b.sub,
      });
    });
  }
  entry.posterItems.forEach((p, i) => {
    raw.push({
      key: `${month}-poster-${i}`,
      kind: 'poster',
      src: p.src,
      ratio: p.ratio,
      tag: p.tag,
      headline: p.headline,
      sub: p.sub,
    });
  });

  if (raw.length === 1 && entry.statPlaque) {
    raw.push({
      key: `${month}-stat-plaque`,
      kind: 'stat',
      ...entry.statPlaque,
    });
  }

  const total = raw.length;
  return raw.map((slide, idx) => ({ ...slide, index: idx + 1, total }));
}

const scheduleCache = new Map<MonthCode, LegParadeSchedule>();

/**
 * Computes the unhurried Shot-2 parade timeline for a month so every single banner
 * and poster glides past in one continuous, readable line without overlapping on
 * desktop, mobile landscape, or mobile portrait.
 */
export function getLegSchedule(month: MonthCode): LegParadeSchedule {
  const cached = scheduleCache.get(month);
  if (cached) return cached;

  const slides = getMonthSlides(month);
  const s1End = 3.0;
  // Calm, unhurried gallery cruise: ~4 full seconds in the readable center zone per poster
  const passSec = 7.2;
  const offsets: number[] = [];

  for (let i = 0; i < slides.length; i++) {
    if (i === 0) {
      offsets.push(0);
    } else {
      const prev = slides[i - 1];
      const gap = prev.kind === 'banner'
        ? (prev.ratio && prev.ratio >= 3.2 ? 5.5 : 5.0)
        : 4.5;
      offsets.push(Number((offsets[i - 1] + gap).toFixed(2)));
    }
  }

  const lastStart = offsets[offsets.length - 1] ?? 0;
  const paradeDur = Math.max(9.0, Number((lastStart + 6.9).toFixed(2)));
  const s2End = Number((s1End + paradeDur).toFixed(2));
  const s3End = Number((s2End + 4.4).toFixed(2));
  const arriveEnd = Number((s3End + 3.0).toFixed(2));

  const schedule: LegParadeSchedule = {
    month,
    slides,
    offsets,
    passSec,
    s1End,
    s2End,
    s3End,
    arriveEnd,
  };
  scheduleCache.set(month, schedule);
  return schedule;
}

/* ==================== PRIORITY CONCURRENCY-CAPPED PRELOADER ==================== */

const preloadedImgs = new Set<string>();
const queuedSet = new Set<string>();
const loadQueue: string[] = [];
let activeLoads = 0;

function pumpQueue(): void {
  const limit = getImageConcurrency();
  while (activeLoads < limit && loadQueue.length > 0) {
    const url = loadQueue.shift()!;
    queuedSet.delete(url);
    if (preloadedImgs.has(url)) continue;
    activeLoads += 1;
    const img = new Image();
    img.decoding = 'async';
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      activeLoads -= 1;
      pumpQueue();
    };
    img.onload = () => {
      preloadedImgs.add(url);
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(finish);
      } else {
        finish();
      }
    };
    img.onerror = finish;
    img.src = url;
  }
}

function enqueueUrls(urls: readonly string[], highPriority: boolean): void {
  const fresh = urls.filter((u) => !preloadedImgs.has(u) && !queuedSet.has(u));
  if (highPriority) {
    for (let i = fresh.length - 1; i >= 0; i--) {
      queuedSet.add(fresh[i]);
      loadQueue.unshift(fresh[i]);
    }
  } else {
    for (const u of fresh) {
      queuedSet.add(u);
      loadQueue.push(u);
    }
  }
  pumpQueue();
}

function getMonthUrls(code: MonthCode): string[] {
  const entry = MONTH_GALLERY[code];
  const urls: string[] = [];
  if (entry.banner) urls.push(entry.banner);
  if (entry.extraBanners) urls.push(...entry.extraBanners.map((b) => b.src));
  urls.push(...entry.posterItems.map((p) => p.src));
  return urls;
}

/**
 * Network-aware priority preloader:
 * - On constrained links (`slow-2g`, `2g`, `3g`, `saveData`), caps concurrency to 2
 *   and prioritizes the active station's slides in exact viewing order so images never
 *   starve the background music or drop out during Shot 2!
 * - On `landing` (`light: true`), only primes JAN's first 3 images so the welcome screen
 *   and `Hyderabad.m4a` load instantly.
 */
export function preloadMonthGallery(index: number, opts?: { light?: boolean }): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  const activeCode = MONTH_CODES[index];
  if (!activeCode) return;

  if (opts?.light) {
    enqueueUrls(getMonthUrls(activeCode).slice(0, 3), true);
    return;
  }

  // Always prioritize the current station's FULL lineup first (in display order)
  enqueueUrls(getMonthUrls(activeCode), true);

  // Then look ahead cleanly (next station's first 3 slides on slow net; full next station on 4G)
  const constrained = isConstrainedNetwork();
  const nextCode = MONTH_CODES[index + 1];
  if (nextCode) {
    const urls = getMonthUrls(nextCode);
    enqueueUrls(constrained ? urls.slice(0, 3) : urls, false);
  }
  if (!constrained) {
    const afterNext = MONTH_CODES[index + 2];
    if (afterNext) enqueueUrls(getMonthUrls(afterNext).slice(0, 2), false);
  }
}
