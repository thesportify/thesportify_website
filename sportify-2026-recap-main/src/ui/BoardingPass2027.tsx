// From Uiverse.io by zeeshan_2112 - https://uiverse.io/zeeshan_2112/shy-rattlesnake-3
// MIT License, Copyright (c) zeeshan_2112 (zeeshan khan)

import type { CSSProperties } from 'react';
import type { PassengerData } from '../types/journey';
import './BoardingPass2027.css';

export type BoardingPassThemeId = 'cyber' | 'saffron' | 'gold' | 'cyan' | 'mono';

export interface BoardingPassTheme {
  id: BoardingPassThemeId;
  name: string;
  bg: string;
  bgLight: string;
  accent: string;
  glow: string;
  textMain: string;
  textMuted: string;
  grid: string;
  titleEnd: string;
  barcodeColor: string;
}

export const BOARDING_PASS_THEMES: Record<BoardingPassThemeId, BoardingPassTheme> = {
  cyber: {
    id: 'cyber',
    name: 'Cyber Violet',
    bg: '#1e1e24',
    bgLight: '#2b2b36',
    accent: '#7c3aed',
    glow: 'rgba(124, 58, 237, 0.55)',
    textMain: '#f8fafc',
    textMuted: '#94a3b8',
    grid: 'rgba(124, 58, 237, 0.16)',
    titleEnd: '#a5b4fc',
    barcodeColor: '#ffffff',
  },
  saffron: {
    id: 'saffron',
    name: 'Saffron Express',
    bg: '#1b2029',
    bgLight: '#272f3c',
    accent: '#ff7a14',
    glow: 'rgba(255, 122, 20, 0.52)',
    textMain: '#fff7ea',
    textMuted: '#b7c2d0',
    grid: 'rgba(255, 122, 20, 0.15)',
    titleEnd: '#ffd28a',
    barcodeColor: '#fff7ea',
  },
  gold: {
    id: 'gold',
    name: 'Midnight Gold',
    bg: '#0c101d',
    bgLight: '#171e31',
    accent: '#e2b14f',
    glow: 'rgba(226, 177, 79, 0.5)',
    textMain: '#f8eed6',
    textMuted: '#b5a888',
    grid: 'rgba(226, 177, 79, 0.14)',
    titleEnd: '#ffe6a3',
    barcodeColor: '#f8eed6',
  },
  cyan: {
    id: 'cyan',
    name: 'Neon 2027',
    bg: '#0a1526',
    bgLight: '#13233d',
    accent: '#38d6f5',
    glow: 'rgba(56, 214, 245, 0.5)',
    textMain: '#f0f9ff',
    textMuted: '#8eb6d4',
    grid: 'rgba(56, 214, 245, 0.14)',
    titleEnd: '#98eeff',
    barcodeColor: '#f0f9ff',
  },
  mono: {
    id: 'mono',
    name: 'Heritage Dark',
    bg: '#16161a',
    bgLight: '#232329',
    accent: '#e5e7eb',
    glow: 'rgba(229, 231, 235, 0.35)',
    textMain: '#ffffff',
    textMuted: '#9ca3af',
    grid: 'rgba(255, 255, 255, 0.08)',
    titleEnd: '#cbd5e1',
    barcodeColor: '#ffffff',
  },
};

export const BOARDING_PASS_THEME_LIST: readonly BoardingPassTheme[] = [
  BOARDING_PASS_THEMES.cyber,
  BOARDING_PASS_THEMES.saffron,
  BOARDING_PASS_THEMES.gold,
  BOARDING_PASS_THEMES.cyan,
  BOARDING_PASS_THEMES.mono,
];

export function buildPassId(passenger: Partial<PassengerData>): string {
  const clean = (passenger.name || 'SPF').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3).padEnd(3, 'X');
  const num = ((passenger.age ?? 20) * 17 + (passenger.eventsCount ?? 5) * 31 + (passenger.rating ?? 88)) % 9000 + 1000;
  return `SPF-27-${clean}${num}-MAS`;
}

export interface BoardingPass2027Props {
  passenger: Partial<PassengerData>;
  themeId?: BoardingPassThemeId;
  logoUrl?: string;
}

/**
 * Interactive 3D-tilting 2027 Sportify Express Boarding Pass adapted from Uiverse.io
 * (`zeeshan_2112/shy-rattlesnake-3`), enriched with full athlete profile & all journey answers.
 */
export function BoardingPass2027({
  passenger,
  themeId = 'cyber',
  logoUrl = '/sportify-official-logo.png',
}: BoardingPass2027Props) {
  const theme = BOARDING_PASS_THEMES[themeId];
  const passId = buildPassId(passenger);
  const genderLabel =
    passenger.gender === 'female' ? 'Female' : passenger.gender === 'male' ? 'Male' : 'Athlete';
  const profileValue = passenger.age ? `${passenger.age} yrs • ${genderLabel}` : genderLabel;
  const playedValue = `${passenger.sportsCount ?? 0} Sports • ${passenger.eventsCount ?? 0} Events`;
  const healthGoalsVal = `${passenger.goalsPct ?? 70}% survived`;
  const dailyPlayVal = `${passenger.dailyPlayTime ?? 60} min / day`;
  const ratingVal = passenger.rating ?? 88;
  const eventsList = passenger.eventsPlayed ?? [];
  const winSummary = passenger.everWon
    ? [passenger.wonGame?.trim(), passenger.wonWhen?.trim()].filter(Boolean).join(' • ') || 'Verified Winner'
    : '2027 Contender';

  const wrapperVars = {
    '--uiv-t-bg': theme.bg,
    '--uiv-t-bg-light': theme.bgLight,
    '--uiv-t-accent': theme.accent,
    '--uiv-t-accent-glow': theme.glow,
    '--uiv-t-text-main': theme.textMain,
    '--uiv-t-text-muted': theme.textMuted,
    '--uiv-t-grid': theme.grid,
    '--uiv-t-title-end': theme.titleEnd,
    '--uiv-t-barcode-color': theme.barcodeColor,
  } as CSSProperties;

  return (
    <div className="uiv-ticket-canvas">
      <div className="uiv-ticket-wrapper" style={wrapperVars}>
        <div className="uiv-ticket print-ticket-only">
          <div className="uiv-t-main">
            <div className="uiv-t-content">
              <div className="uiv-t-header">
                <div className="uiv-t-logo">
                  <img src={logoUrl} alt="Sportify" />
                  <span>SPORTIFY</span>
                </div>
                <div className="uiv-t-type">2027 Pass</div>
              </div>

              <div className="uiv-t-title">
                Boarded
                <br />
                Express &apos;27
              </div>
              <div className="uiv-t-subtitle">IIT Madras BS • Official Sports Society</div>

              <div className="uiv-t-details">
                <div className="uiv-t-detail-item">
                  <span className="uiv-t-label">Athlete</span>
                  <span className="uiv-t-value">{passenger.name || 'Sportify Champion'}</span>
                </div>
                <div className="uiv-t-detail-item">
                  <span className="uiv-t-label">Profile</span>
                  <span className="uiv-t-value">{profileValue}</span>
                </div>
                <div className="uiv-t-detail-item">
                  <span className="uiv-t-label">Fav Sport</span>
                  <span className="uiv-t-value">{passenger.favoriteSport || 'All-Rounder'}</span>
                </div>
                <div className="uiv-t-detail-item">
                  <span className="uiv-t-label">Sports / Events</span>
                  <span className="uiv-t-value">{playedValue}</span>
                </div>
                <div className="uiv-t-detail-item">
                  <span className="uiv-t-label">Health Goals &apos;26</span>
                  <span className="uiv-t-value">{healthGoalsVal}</span>
                </div>
                <div className="uiv-t-detail-item">
                  <span className="uiv-t-label">Daily Play Time</span>
                  <span className="uiv-t-value">{dailyPlayVal}</span>
                </div>
                <div className="uiv-t-detail-item uiv-t-span-2">
                  <span className="uiv-t-label">{passenger.everWon ? 'Championship Win' : 'Status'}</span>
                  <span className="uiv-t-value" style={{ color: passenger.everWon ? theme.accent : undefined }}>
                    {passenger.everWon ? `🏆 ${winSummary}` : winSummary}
                  </span>
                </div>
              </div>

              {eventsList.length > 0 && (
                <div className="uiv-t-events">
                  <span className="uiv-t-label">Events Joined ({eventsList.length})</span>
                  <div className="uiv-t-event-chips">
                    {eventsList.slice(0, 5).map((ev) => (
                      <span key={ev} className="uiv-t-chip">{ev}</span>
                    ))}
                    {eventsList.length > 5 && (
                      <span className="uiv-t-chip">+{eventsList.length - 5} more</span>
                    )}
                  </div>
                </div>
              )}

              <div className="uiv-t-memory">
                “{passenger.experience || 'Twelve unforgettable stops across India — boarded for 2027!'}”
              </div>

              <div className="uiv-t-route">
                HYB • SBC • BCT • ADI • JP • REASI • NDLS • DDN • AY • PNBE • HWH • MAS
              </div>
            </div>

            <div className="uiv-t-perforation">
              <div className="uiv-t-perf-line" />
            </div>
          </div>

          <div className="uiv-t-stub">
            <div className="uiv-t-barcode-container">
              <div className="uiv-t-barcode" />
              <div className="uiv-t-barcode-id">{passId}</div>
            </div>
            <div className="uiv-t-admit">
              <div className="uiv-t-admit-text">Score</div>
              <div className="uiv-t-admit-num">{ratingVal}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
