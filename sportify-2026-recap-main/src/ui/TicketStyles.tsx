import type { PassengerData } from '../types/journey';
import type { Station2DConfig } from '../types/scene2d';

export type TicketStyleId = 'classic' | 'saffron' | 'midnight' | 'monograph' | 'neon';

export interface TicketTheme {
  id: TicketStyleId;
  name: string;
  tagline: string;
  bg: string;
  fg: string;
  muted: string;
  accent: string;
  border: string;
  topBar: string;
  stampBg: string;
  stampFg: string;
  stampBorder: string;
  logoBg: string;
  logoBorder: string;
  memoryBg: string;
  shadow: string;
}

export const TICKET_THEMES: Record<TicketStyleId, TicketTheme> = {
  classic: {
    id: 'classic',
    name: 'Classic Heritage',
    tagline: 'Vintage Indian Railways Parchment',
    bg: '#f7efd8',
    fg: '#111b36',
    muted: 'rgba(17,27,54,0.6)',
    accent: '#b45309',
    border: '#111b36',
    topBar: '#d49428',
    stampBg: 'rgba(180,83,9,0.1)',
    stampFg: '#92400e',
    stampBorder: 'rgba(180,83,9,0.58)',
    logoBg: '#0c1226',
    logoBorder: '#d49428',
    memoryBg: 'rgba(17,27,54,0.06)',
    shadow: '0 22px 60px rgba(0,0,0,0.75)',
  },
  saffron: {
    id: 'saffron',
    name: 'Saffron & Slate',
    tagline: 'Vande Bharat Express Livery',
    bg: '#2c333d',
    fg: '#f7f1e3',
    muted: 'rgba(247,241,227,0.68)',
    accent: '#ff7a14',
    border: '#E85D04',
    topBar: '#E85D04',
    stampBg: 'rgba(232,93,4,0.2)',
    stampFg: '#ffd09c',
    stampBorder: 'rgba(255,138,52,0.7)',
    logoBg: '#181d24',
    logoBorder: '#ff7a14',
    memoryBg: 'rgba(255,255,255,0.07)',
    shadow: '0 22px 60px rgba(0,0,0,0.82)',
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Gold VIP',
    tagline: 'Obsidian & Brushed Gold',
    bg: '#0c101d',
    fg: '#f8eed6',
    muted: 'rgba(248,238,214,0.64)',
    accent: '#e2b14f',
    border: '#e2b14f',
    topBar: 'linear-gradient(90deg, #b88424, #f5d076, #b88424)',
    stampBg: 'rgba(226,177,79,0.14)',
    stampFg: '#f6d482',
    stampBorder: 'rgba(226,177,79,0.68)',
    logoBg: '#070a12',
    logoBorder: '#e2b14f',
    memoryBg: 'rgba(226,177,79,0.09)',
    shadow: '0 0 38px rgba(226,177,79,0.24), 0 22px 60px rgba(0,0,0,0.86)',
  },
  monograph: {
    id: 'monograph',
    name: 'White Monograph',
    tagline: 'Minimalist Editorial Print',
    bg: '#ffffff',
    fg: '#0d0d10',
    muted: 'rgba(13,13,16,0.58)',
    accent: '#0d0d10',
    border: '#0d0d10',
    topBar: '#0d0d10',
    stampBg: 'rgba(13,13,16,0.06)',
    stampFg: '#0d0d10',
    stampBorder: '#0d0d10',
    logoBg: '#0d0d10',
    logoBorder: '#0d0d10',
    memoryBg: 'rgba(13,13,16,0.04)',
    shadow: '0 22px 60px rgba(0,0,0,0.72)',
  },
  neon: {
    id: 'neon',
    name: 'Neon Express 2027',
    tagline: 'Dark Glass • Saffron & Cyan',
    bg: 'linear-gradient(135deg, #071122 0%, #10162c 100%)',
    fg: '#f2f9ff',
    muted: 'rgba(210,235,255,0.66)',
    accent: '#38d6f5',
    border: '#38d6f5',
    topBar: 'linear-gradient(90deg, #ff6b1a, #38d6f5)',
    stampBg: 'rgba(56,214,245,0.14)',
    stampFg: '#96eeff',
    stampBorder: 'rgba(56,214,245,0.68)',
    logoBg: '#060c18',
    logoBorder: '#ff6b1a',
    memoryBg: 'rgba(56,214,245,0.08)',
    shadow: '0 0 36px rgba(56,214,245,0.28), 0 0 22px rgba(255,107,26,0.2), 0 22px 60px rgba(0,0,0,0.88)',
  },
};

export const TICKET_THEME_LIST: readonly TicketTheme[] = [
  TICKET_THEMES.classic,
  TICKET_THEMES.saffron,
  TICKET_THEMES.midnight,
  TICKET_THEMES.monograph,
  TICKET_THEMES.neon,
];

export interface CommemorativeTicketCardProps {
  theme: TicketTheme;
  passenger: Partial<PassengerData>;
  stations: readonly Station2DConfig[];
  logoUrl: string;
  compact?: boolean;
}

/**
 * Reusable printable Commemorative 2026 Sportify Express Ticket.
 * Used live in the 5-Style Customizer, Beat 3 reveal, and `@media print` export.
 */
export function CommemorativeTicketCard({
  theme,
  passenger,
  stations,
  logoUrl,
  compact = false,
}: CommemorativeTicketCardProps) {
  const genderLabel =
    passenger.gender === 'female'
      ? 'FEMALE ATHLETE'
      : passenger.gender === 'male'
      ? 'MALE ATHLETE'
      : 'SPORTIFY ATHLETE';

  return (
    <article
      className="print-ticket-only"
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: 740,
        background: theme.bg,
        color: theme.fg,
        border: `2.5px solid ${theme.border}`,
        borderRadius: 10,
        overflow: 'hidden',
        boxShadow: theme.shadow,
      }}
    >
      <div style={{ height: compact ? 7 : 9, background: theme.topBar }} />
      <div style={{ padding: compact ? '11px 14px 10px' : '15px 20px 14px' }}>
        {/* Header with pure SPORTIFY seal */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            borderBottom: `1.5px dashed ${theme.muted}`,
            paddingBottom: compact ? 8 : 10,
            marginBottom: compact ? 8 : 12,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div className="font-mono" style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.18em', color: theme.accent }}>
              {genderLabel} • 2026 RECAP
            </div>
            <div className="font-display" style={{ fontSize: compact ? 'clamp(20px, 4vw, 28px)' : 'clamp(22px, 4.4vw, 34px)', lineHeight: 1.0, letterSpacing: '0.05em', color: theme.fg }}>
              SPORTIFY EXPRESS 2027
            </div>
            <div className="font-mono" style={{ fontSize: 9.5, fontWeight: 700, color: theme.muted, marginTop: 2 }}>
              CHENNAI → 12 STATIONS → CHENNAI
            </div>
          </div>
          <div
            style={{
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: theme.logoBg,
              padding: compact ? '4px 8px' : '5px 10px',
              borderRadius: 8,
              border: `1.5px solid ${theme.logoBorder}`,
            }}
          >
            <img
              src={logoUrl}
              alt="Sportify Seal"
              style={{
                width: compact ? 38 : 48,
                height: compact ? 38 : 48,
                objectFit: 'contain',
                display: 'block',
              }}
            />
            <div style={{ lineHeight: 1.02, paddingRight: 2 }}>
              <div className="font-display" style={{ fontSize: compact ? 15 : 18, color: '#fff5e0', letterSpacing: '0.06em' }}>SPORTIFY</div>
              <div className="font-mono" style={{ fontSize: 7, color: '#ffd28a', letterSpacing: '0.14em' }}>OFFICIAL SEAL</div>
            </div>
          </div>
        </div>

        {/* Symmetric 3×3 Athlete Stats Grid */}
        <div className="ticket-stats-grid" style={{ gap: compact ? '6px 10px' : '8px 14px', marginBottom: compact ? 8 : 11 }}>
          {[
            ['ATHLETE', passenger.name || 'Sportify Runner'],
            ['AGE', passenger.age ? `${passenger.age} yrs` : 'ATHLETE'],
            ['FAVORITE SPORT', passenger.favoriteSport || 'All-Rounder'],
            ['SPORTS PLAYED', String(passenger.sportsCount ?? 0)],
            ['EVENTS PLAYED', String(passenger.eventsCount ?? 0)],
            ['EVENT WINNER', passenger.everWon ? 'YES' : 'CHASING'],
            ['GOALS HIT', `${passenger.goalsPct ?? 70}%`],
            ['DAILY PLAY', `${passenger.dailyPlayTime ?? 60} mins`],
            ['YEAR RATING', `${passenger.rating ?? 88} / 100`],
          ].map(([label, value]) => (
            <div key={label} style={{ borderBottom: `1px solid ${theme.muted}`, paddingBottom: 2 }}>
              <div className="font-mono" style={{ fontSize: 8, fontWeight: 700, letterSpacing: '0.14em', color: theme.muted }}>{label}</div>
              <div style={{ fontSize: compact ? 13 : 14.5, fontWeight: 700, color: theme.fg, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {value}
              </div>
            </div>
          ))}
        </div>

        {/* Signature Memory */}
        <div style={{ background: theme.memoryBg, borderLeft: `4px solid ${theme.accent}`, padding: '6px 10px', borderRadius: 4, marginBottom: compact ? 8 : 11 }}>
          <div className="font-mono" style={{ fontSize: 8.5, fontWeight: 700, letterSpacing: '0.16em', color: theme.accent }}>2026 SIGNATURE MEMORY</div>
          <div style={{ fontSize: compact ? 12.5 : 13.5, fontWeight: 600, color: theme.fg, marginTop: 1 }}>
            {passenger.experience || 'Twelve unforgettable stops across India with Sportify.'}
          </div>
        </div>

        {/* 12 Punched Stamps */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4, marginBottom: compact ? 7 : 9 }}>
          {stations.map((st) => (
            <div
              key={st.id}
              className="font-mono"
              style={{
                textAlign: 'center',
                fontSize: 9,
                fontWeight: 700,
                letterSpacing: '0.06em',
                padding: '3px 2px',
                borderRadius: 4,
                border: `1.5px solid ${theme.stampBorder}`,
                background: theme.stampBg,
                color: theme.stampFg,
              }}
            >
              ✓ {st.month}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: `1.5px dashed ${theme.muted}`, paddingTop: 6 }}>
          <span className="font-mono" style={{ fontSize: 9, color: theme.muted, letterSpacing: '0.14em' }}>
            STYLE: {theme.name.toUpperCase()}
          </span>
          <span className="font-mono" style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.14em', color: theme.stampFg, border: `1.5px solid ${theme.stampBorder}`, borderRadius: 999, padding: '2px 10px', transform: 'rotate(-2deg)' }}>
            APPROVED • {passenger.board2027 ? '2027 BOUND' : '2026 COMPLETE'}
          </span>
        </div>
      </div>
    </article>
  );
}
