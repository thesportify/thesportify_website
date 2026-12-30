export type MonthCode =
  | 'JAN' | 'FEB' | 'MAR' | 'APR' | 'MAY' | 'JUN'
  | 'JUL' | 'AUG' | 'SEP' | 'OCT' | 'NOV' | 'DEC';

/** Single official Sportify circular crest logo (500×500 transparent PNG). */
export const OFFICIAL_LOGO = '/sportify-official-logo.png';

/** Primary fallback banner paths (optimized crisp WebP + SVG; live billboards use `MONTH_GALLERY`). */
export const MONTH_BILLBOARDS: Record<MonthCode, string> = {
  JAN: '/jan/jan.webp',
  FEB: '/fab/fab.webp',
  MAR: '/march/march-main.webp',
  APR: '/apr/April.webp',
  MAY: '/may/may-banner.webp',
  JUN: '/june/june.webp',
  JUL: '/july/jul.svg',
  AUG: '/aug/aug.webp',
  SEP: '/sep/sep.webp',
  OCT: '/oct/oct%201.webp',
  NOV: '/nov/nov-banner.webp',
  DEC: '/dec/dec.webp',
};

export type FrameStyle =
  | 'gantry'
  | 'neonArcade'
  | 'rooftop'
  | 'aframe'
  | 'monolith'
  | 'snowTruss'
  | 'cinemaMarquee'
  | 'stadiumGlow'
  | 'lanternAwning'
  | 'teaSlate'
  | 'castIron'
  | 'festivalLed';

export interface BillboardDesign {
  month: MonthCode;
  style: FrameStyle;
  /** Staggered vertical position offset so billboards sit naturally up & down along the track. */
  yShiftPx: number;
  /** Subtle mounting tilt in degrees for authentic roadside variety. */
  tiltDeg: number;
  /** Second billboard opposite vertical stagger. */
  altYShiftPx: number;
  altTiltDeg: number;
  cardBg: string;
  bannerBg: string;
  accent: string;
  fg: string;
  subFg: string;
  postColor: string;
  tag: string;
  headline: string;
  sub: string;
}

export const BILLBOARD_DESIGNS: Record<MonthCode, BillboardDesign> = {
  JAN: {
    month: 'JAN',
    style: 'gantry',
    yShiftPx: -26,
    tiltDeg: -1.0,
    altYShiftPx: 18,
    altTiltDeg: 0.9,
    cardBg: 'linear-gradient(180deg, #1b1610 0%, #0d0b08 100%)',
    bannerBg: '#090b10',
    accent: '#e2b14f',
    fg: '#fff6e0',
    subFg: 'rgba(255,242,214,0.88)',
    postColor: '#1d2430',
    tag: 'JAN 2026 • COLLAB',
    headline: 'PARADOX IN MARGAZHI × SPORTIFY',
    sub: 'IIT Madras BS Sports Society',
  },
  FEB: {
    month: 'FEB',
    style: 'neonArcade',
    yShiftPx: 20,
    tiltDeg: 1.2,
    altYShiftPx: -22,
    altTiltDeg: -1.0,
    cardBg: 'linear-gradient(180deg, #0d1630 0%, #080d1e 100%)',
    bannerBg: '#0c132d',
    accent: '#2ee6ff',
    fg: '#f2fbff',
    subFg: 'rgba(204,242,255,0.88)',
    postColor: '#172329',
    tag: 'FEB 2026 • FLAGSHIP',
    headline: 'RASHTRIYA KHEL MAHOTSAV 2026',
    sub: 'Sportify Nationwide Sports Series',
  },
  MAR: {
    month: 'MAR',
    style: 'rooftop',
    yShiftPx: -28,
    tiltDeg: -0.9,
    altYShiftPx: 16,
    altTiltDeg: 1.0,
    cardBg: 'linear-gradient(180deg, #1a1214 0%, #0d080a 100%)',
    bannerBg: '#1d1414',
    accent: '#ff944d',
    fg: '#fff4e6',
    subFg: 'rgba(255,232,208,0.88)',
    postColor: '#1b1424',
    tag: 'MAR 2026 • WATCH PARTY',
    headline: 'IND VS WI LIVE SCREENING',
    sub: 'Sun 01 Mar • 7:00 PM IST • Google Meet',
  },
  APR: {
    month: 'APR',
    style: 'aframe',
    yShiftPx: 18,
    tiltDeg: 1.0,
    altYShiftPx: -24,
    altTiltDeg: -0.8,
    cardBg: 'linear-gradient(180deg, #15213d 0%, #0a1226 100%)',
    bannerBg: '#8c99d4',
    accent: '#f2c86e',
    fg: '#f5f8ff',
    subFg: 'rgba(224,234,255,0.9)',
    postColor: '#362316',
    tag: 'APR 2026 • MEETUP #595',
    headline: 'PUNE BADMINTON MEETUP',
    sub: 'Multi-House Meetup × Sportify',
  },
  MAY: {
    month: 'MAY',
    style: 'monolith',
    yShiftPx: -24,
    tiltDeg: 0,
    altYShiftPx: 20,
    altTiltDeg: 1.1,
    cardBg: 'linear-gradient(180deg, #1f1916 0%, #100c0a 100%)',
    bannerBg: '#e8e6e1',
    accent: '#e6b25c',
    fg: '#faf6ef',
    subFg: 'rgba(244,234,218,0.88)',
    postColor: '#331a10',
    tag: 'MAY 2026 • QUIZ LEAGUE',
    headline: 'SPORTIFY QUIZ LEAGUE (SQL) S2',
    sub: 'Season 2 Trivia Showdown',
  },
  JUN: {
    month: 'JUN',
    style: 'snowTruss',
    yShiftPx: 18,
    tiltDeg: -1.1,
    altYShiftPx: -26,
    altTiltDeg: 0.9,
    cardBg: 'linear-gradient(180deg, #0b1420 0%, #050a12 100%)',
    bannerBg: '#000000',
    accent: '#bfe3fa',
    fg: '#f2faff',
    subFg: 'rgba(218,240,255,0.9)',
    postColor: '#25394b',
    tag: 'JUN 2026 • COLLAB',
    headline: "SPORTIFY SOCIETY × PARADOX'26",
    sub: 'Official Fest Event Lineup',
  },
  JUL: {
    month: 'JUL',
    style: 'cinemaMarquee',
    yShiftPx: -26,
    tiltDeg: 0.9,
    altYShiftPx: 18,
    altTiltDeg: -1.0,
    cardBg: 'linear-gradient(180deg, #24111a 0%, #10080e 100%)',
    bannerBg: '#1c0d14',
    accent: '#ffd06b',
    fg: '#fff5e2',
    subFg: 'rgba(255,236,198,0.9)',
    postColor: '#141a2b',
    tag: 'JUL 2026 • SCREENING',
    headline: 'MOVIE NIGHT',
    sub: 'Iconic Sports Films • Popcorn • Watch Party',
  },
  AUG: {
    month: 'AUG',
    style: 'stadiumGlow',
    yShiftPx: 20,
    tiltDeg: -0.7,
    altYShiftPx: -22,
    altTiltDeg: 0.9,
    cardBg: 'linear-gradient(180deg, #241838 0%, #110b1f 100%)',
    bannerBg: '#2b3036',
    accent: '#f4bfd0',
    fg: '#fff3f7',
    subFg: 'rgba(255,232,240,0.88)',
    postColor: '#261736',
    tag: 'AUG 2026 • 20 AUG',
    headline: 'SPORTIFY ORIENTATION SESSION',
    sub: '20th August 2026 • 7:00 PM',
  },
  SEP: {
    month: 'SEP',
    style: 'lanternAwning',
    yShiftPx: -24,
    tiltDeg: 1.0,
    altYShiftPx: 18,
    altTiltDeg: -0.8,
    cardBg: 'linear-gradient(180deg, #1f140d 0%, #100904 100%)',
    bannerBg: '#24140a',
    accent: '#f5b84b',
    fg: '#fff6e4',
    subFg: 'rgba(255,232,196,0.9)',
    postColor: '#2a160c',
    tag: 'SEP 2026 • 1–3 SEP',
    headline: 'COLOURS IN MOTION',
    sub: 'Sportify Her Mini-Challenge',
  },
  OCT: {
    month: 'OCT',
    style: 'teaSlate',
    yShiftPx: 18,
    tiltDeg: -1.0,
    altYShiftPx: -24,
    altTiltDeg: 0.8,
    cardBg: 'linear-gradient(180deg, #11262c 0%, #09151c 100%)',
    bannerBg: '#0f2830',
    accent: '#6ee6d0',
    fg: '#f2fffd',
    subFg: 'rgba(210,248,242,0.88)',
    postColor: '#162138',
    tag: 'OCT 2026 • 10–24 OCT',
    headline: 'SPORTIFY HER MINI SERIES',
    sub: 'Speak Up • Live Fun Quiz • Know the Unknown',
  },
  NOV: {
    month: 'NOV',
    style: 'castIron',
    yShiftPx: -26,
    tiltDeg: 0.8,
    altYShiftPx: 18,
    altTiltDeg: -1.0,
    cardBg: 'linear-gradient(180deg, #2b1212 0%, #140808 100%)',
    bannerBg: '#5c0e14',
    accent: '#f2c45a',
    fg: '#fff4dc',
    subFg: 'rgba(255,234,194,0.9)',
    postColor: '#24140f',
    tag: 'NOV 2026 • SPORTIFY',
    headline: 'SPORTIFY SAAVAN EDITION',
    sub: 'Sportify 2026 Recap',
  },
  DEC: {
    month: 'DEC',
    style: 'festivalLed',
    yShiftPx: 16,
    tiltDeg: 0,
    altYShiftPx: -22,
    altTiltDeg: 0.7,
    cardBg: 'linear-gradient(180deg, #0b1020 0%, #050811 100%)',
    bannerBg: '#000000',
    accent: '#ff944d',
    fg: '#fff5e2',
    subFg: 'rgba(255,238,212,0.9)',
    postColor: '#161b34',
    tag: 'DEC 2026 • SERIES',
    headline: 'BEYOND THE GAME: F1 SERIES',
    sub: 'Sportify F1 Deep Dive',
  },
};
