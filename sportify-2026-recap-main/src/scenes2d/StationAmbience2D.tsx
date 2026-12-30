import { memo } from 'react';
import type { MonthCode } from '../data/billboards';

export type StallShape =
  | 'iraniArch'      // JAN Hyderabad: scalloped mint/cream arch + brass samovar
  | 'darshini'       // FEB Bengaluru: green sloped tiled roof + coffee davara
  | 'thelaCart'      // MAR Mumbai: wheeled wooden street cart + hanging bulbs
  | 'heritageStep'   // APR Ahmedabad: stepped saffron-blue tiled Gujarat canopy
  | 'chhatri'        // MAY Rajasthan: pink sandstone domed chhatri + earthen matkas
  | 'alpineChalet'   // JUN Kashmir: steep snow-dusted timber A-frame + chimney
  | 'metroCorner'    // JUL Delhi: flat cantilevered steel visor + wet umbrellas
  | 'hillCabin'      // AUG Dehradun: sloped tin roof Maggi cabin + fairy lights
  | 'templeMandap'   // SEP Ayodhya: Nagara shikhara dome + brass bell + marigolds
  | 'tandoorCart'    // OCT Patna: earthen domed litti tandoor cart + wheels
  | 'victorianStand' // NOV Kolkata: cast-iron scalloped sweet shop + glass case
  | 'kaapiMandap';   // DEC Chennai: terracotta temple-trim filter kaapi mandapam

interface CityTheme {
  stallTitle: string;
  stallSub: string;
  stallSide: 'left' | 'right';
  shape: StallShape;
  awningA: string;
  awningB: string;
  bodyBg: string;
  counterBg: string;
  signBg: string;
  signFg: string;
  accent: string;
  canopyAccent: string;
  crowdSide: 'left' | 'right' | 'center';
  crowdColors: readonly [string, string, string];
  hasUmbrellas?: boolean;
  hasTurbans?: boolean;
  hasShawls?: boolean;
  hasSteam?: boolean;
  extraProp: 'palm' | 'bicycle' | 'clock' | 'bench' | 'matka' | 'pine' | 'lamp' | 'rucksack' | 'diyas' | 'wicker' | 'vintageLamp' | 'suitcases';
}

/**
 * 12 genuinely distinct station identities: alternating stall/board sides,
 * unique architectural stall shapes, distinct props, garlands & local crowds.
 */
export const CITY_THEMES: Record<MonthCode, CityTheme> = {
  JAN: {
    stallTitle: 'IRANI CHAI • SAMOSA',
    stallSub: 'Osmania • Samovar',
    stallSide: 'right',
    shape: 'iraniArch',
    awningA: '#c94a1f',
    awningB: '#fff3d6',
    bodyBg: 'linear-gradient(180deg, #ffe2a4 0%, #df9442 66%, #7c3c16 100%)',
    counterBg: '#4c2614',
    signBg: '#123859',
    signFg: '#ffe49e',
    accent: '#2fbf9b',
    canopyAccent: '#f4c430',
    crowdSide: 'left',
    crowdColors: ['#2a3d52', '#7c2f1f', '#1c3b36'],
    hasSteam: true,
    extraProp: 'palm',
  },
  FEB: {
    stallTitle: 'FILTER KAAPI • DOSA',
    stallSub: 'Hot Idli • Darshini',
    stallSide: 'left',
    shape: 'darshini',
    awningA: '#1d6847',
    awningB: '#f4ead2',
    bodyBg: 'linear-gradient(180deg, #ffe7a8 0%, #d49642 68%, #4d3319 100%)',
    counterBg: '#244032',
    signBg: '#0f3626',
    signFg: '#ffd88a',
    accent: '#5cd1a4',
    canopyAccent: '#75b899',
    crowdSide: 'right',
    crowdColors: ['#1b332e', '#4f3a29', '#2b4754'],
    hasSteam: true,
    extraProp: 'bicycle',
  },
  MAR: {
    stallTitle: 'VADA PAV THELA',
    stallSub: 'Cutting Chai • Bun',
    stallSide: 'right',
    shape: 'thelaCart',
    awningA: '#e85d04',
    awningB: '#ffe9b8',
    bodyBg: 'linear-gradient(180deg, #ffd88a 0%, #e08232 68%, #5e2912 100%)',
    counterBg: '#312338',
    signBg: '#1d142c',
    signFg: '#ffb84d',
    accent: '#ff944d',
    canopyAccent: '#ff944d',
    crowdSide: 'left',
    crowdColors: ['#2d2038', '#9c3626', '#22364d'],
    hasSteam: true,
    extraProp: 'clock',
  },
  APR: {
    stallTitle: 'DHOKLA • FAFDA',
    stallSub: 'Jalebi • Masala Chai',
    stallSide: 'left',
    shape: 'heritageStep',
    awningA: '#d98a1c',
    awningB: '#fff8e0',
    bodyBg: 'linear-gradient(180deg, #fff0ba 0%, #e3a23c 68%, #734016 100%)',
    counterBg: '#184073',
    signBg: '#103c75',
    signFg: '#ffe6a8',
    accent: '#f5c04f',
    canopyAccent: '#f2c268',
    crowdSide: 'right',
    crowdColors: ['#3b2c1a', '#8c3d1e', '#1a3859'],
    hasSteam: true,
    extraProp: 'bench',
  },
  MAY: {
    stallTitle: 'KACHORI • LASSI',
    stallSub: 'Kulhad Chai • Mirchi',
    stallSide: 'right',
    shape: 'chhatri',
    awningA: '#b83227',
    awningB: '#fce4a6',
    bodyBg: 'linear-gradient(180deg, #ffdca0 0%, #d97a46 68%, #632418 100%)',
    counterBg: '#5e2816',
    signBg: '#471a0e',
    signFg: '#ffd87a',
    accent: '#f0906a',
    canopyAccent: '#f4c430',
    crowdSide: 'left',
    crowdColors: ['#5c1f1a', '#9c4e1a', '#3c2538'],
    hasTurbans: true,
    extraProp: 'matka',
  },
  JUN: {
    stallTitle: 'KAHWA • SHEERMAL',
    stallSub: 'Saffron Tea • Warm',
    stallSide: 'left',
    shape: 'alpineChalet',
    awningA: '#1d4d70',
    awningB: '#eaf6ff',
    bodyBg: 'linear-gradient(180deg, #ffe2ae 0%, #c98642 68%, #3c2618 100%)',
    counterBg: '#273a48',
    signBg: '#10293d',
    signFg: '#e2f4ff',
    accent: '#c4e6ff',
    canopyAccent: '#bfe3fa',
    crowdSide: 'right',
    crowdColors: ['#1e3547', '#5c2c2c', '#2a4a3f'],
    hasShawls: true,
    hasSteam: true,
    extraProp: 'pine',
  },
  JUL: {
    stallTitle: 'CHOLE BHATURE',
    stallSub: 'Garam Samosa • Chai',
    stallSide: 'right',
    shape: 'metroCorner',
    awningA: '#2b4772',
    awningB: '#e6edf8',
    bodyBg: 'linear-gradient(180deg, #ffdfb0 0%, #c48446 68%, #2e3240 100%)',
    counterBg: '#1d2638',
    signBg: '#111b2e',
    signFg: '#ffd98a',
    accent: '#7aa7d9',
    canopyAccent: '#7f9bb8',
    crowdSide: 'left',
    crowdColors: ['#1c273b', '#3f3047', '#263d3f'],
    hasUmbrellas: true,
    hasSteam: true,
    extraProp: 'lamp',
  },
  AUG: {
    stallTitle: 'BUN MASKA • MAGGI',
    stallSub: 'Pahadi Chai • Toast',
    stallSide: 'left',
    shape: 'hillCabin',
    awningA: '#6b3a66',
    awningB: '#f9e8ee',
    bodyBg: 'linear-gradient(180deg, #ffe0b8 0%, #cf8258 68%, #47253a 100%)',
    counterBg: '#36213b',
    signBg: '#25152e',
    signFg: '#ffd8e2',
    accent: '#f4bfd0',
    canopyAccent: '#f4bfd0',
    crowdSide: 'right',
    crowdColors: ['#2d1f3d', '#5c3450', '#24364a'],
    hasShawls: true,
    hasSteam: true,
    extraProp: 'rucksack',
  },
  SEP: {
    stallTitle: 'PRASAD • PEDHA',
    stallSub: 'Kesar Chai • Samosa',
    stallSide: 'right',
    shape: 'templeMandap',
    awningA: '#e86a12',
    awningB: '#fff0c4',
    bodyBg: 'linear-gradient(180deg, #ffe8a6 0%, #e09234 68%, #73300d 100%)',
    counterBg: '#4c260d',
    signBg: '#5e1e08',
    signFg: '#ffe49e',
    accent: '#ffb52e',
    canopyAccent: '#ffaa38',
    crowdSide: 'left',
    crowdColors: ['#6e2b0d', '#9c4e12', '#382214'],
    hasSteam: true,
    extraProp: 'diyas',
  },
  OCT: {
    stallTitle: 'LITTI CHOKHA',
    stallSub: 'Tandoor • Chai',
    stallSide: 'left',
    shape: 'tandoorCart',
    awningA: '#265378',
    awningB: '#eef4ff',
    bodyBg: 'linear-gradient(180deg, #ffd694 0%, #d47134 68%, #4f1e14 100%)',
    counterBg: '#1d2b44',
    signBg: '#11213d',
    signFg: '#ffd88a',
    accent: '#ff9044',
    canopyAccent: '#9eb8de',
    crowdSide: 'right',
    crowdColors: ['#1b2c4a', '#4f3224', '#263c3e'],
    hasSteam: true,
    extraProp: 'wicker',
  },
  NOV: {
    stallTitle: 'ROSOGOLLA • CHAI',
    stallSub: 'Jhalmuri • Singara',
    stallSide: 'right',
    shape: 'victorianStand',
    awningA: '#99221d',
    awningB: '#fff0cc',
    bodyBg: 'linear-gradient(180deg, #ffe7b8 0%, #d48942 68%, #4f2114 100%)',
    counterBg: '#3b1e14',
    signBg: '#26120c',
    signFg: '#ffd98a',
    accent: '#f0c06c',
    canopyAccent: '#f0c06c',
    crowdSide: 'left',
    crowdColors: ['#4a1f1b', '#2b2a40', '#5c3c1e'],
    hasSteam: true,
    extraProp: 'vintageLamp',
  },
  DEC: {
    stallTitle: 'IDLI • FILTER KAAPI',
    stallSub: 'Medu Vada • Pongal',
    stallSide: 'left',
    shape: 'kaapiMandap',
    awningA: '#1d4d80',
    awningB: '#ffe9b8',
    bodyBg: 'linear-gradient(180deg, #ffe4a4 0%, #d98e38 68%, #262244 100%)',
    counterBg: '#1d2440',
    signBg: '#0c1733',
    signFg: '#ffd88a',
    accent: '#f5b82e',
    canopyAccent: '#f5b82e',
    crowdSide: 'right',
    crowdColors: ['#1a2542', '#6e2d1e', '#1c4048'],
    hasSteam: true,
    extraProp: 'suitcases',
  },
};

export interface StationAmbience2DProps {
  month: MonthCode;
}

/**
 * Unique architectural roof ornament SVG rendered above each station's local stall
 * so no two Indian railway platforms look identical.
 */
function StallRoofOrnament({ theme }: { theme: CityTheme }) {
  if (theme.shape === 'chhatri') {
    return (
      <svg viewBox="0 0 180 28" style={{ width: '104%', height: 22, display: 'block', marginBottom: -2 }}>
        <path d="M12 28 Q90 -6 168 28 Z" fill="#a84032" stroke="#36140c" strokeWidth="2.5" />
        <ellipse cx="90" cy="6" rx="18" ry="6" fill="#f4c430" stroke="#36140c" strokeWidth="1.5" />
        <line x1="90" y1="0" x2="90" y2="-4" stroke="#f4c430" strokeWidth="3" />
        <path d="M16 26 H164" stroke="#fce4a6" strokeWidth="2" strokeDasharray="6 6" />
      </svg>
    );
  }
  if (theme.shape === 'templeMandap') {
    return (
      <svg viewBox="0 0 180 32" style={{ width: '104%', height: 26, display: 'block', marginBottom: -2 }}>
        <polygon points="36,32 90,2 144,32" fill="#d96214" stroke="#421908" strokeWidth="2.2" />
        <polygon points="10,32 34,14 58,32" fill="#e87a24" stroke="#421908" strokeWidth="2" />
        <polygon points="122,32 146,14 170,32" fill="#e87a24" stroke="#421908" strokeWidth="2" />
        <circle cx="90" cy="4" r="3.5" fill="#ffd84d" />
        <line x1="90" y1="16" x2="90" y2="26" stroke="#3c1b0a" strokeWidth="2" />
        <path d="M84 26 Q90 31 96 26 Z" fill="#ffd252" />
      </svg>
    );
  }
  if (theme.shape === 'alpineChalet') {
    return (
      <svg viewBox="0 0 180 30" style={{ width: '108%', height: 24, display: 'block', marginBottom: -2 }}>
        <rect x="128" y="2" width="12" height="16" fill="#4f362b" stroke="#181210" strokeWidth="1.5" />
        <polygon points="4,30 90,2 176,30" fill="#2c4454" stroke="#12202b" strokeWidth="2.5" />
        <polygon points="14,29 90,5 166,29 152,29 90,11 28,29" fill="#eef7ff" opacity="0.92" />
      </svg>
    );
  }
  if (theme.shape === 'iraniArch') {
    return (
      <svg viewBox="0 0 180 18" style={{ width: '104%', height: 15, display: 'block', marginBottom: -1 }}>
        <path d="M0 18 Q30 0 60 12 Q90 -2 120 12 Q150 0 180 18 Z" fill="#186058" stroke="#0d2c28" strokeWidth="2" />
        <path d="M12 16 Q90 4 168 16" fill="none" stroke="#ffd98a" strokeWidth="1.6" strokeDasharray="4 4" />
      </svg>
    );
  }
  if (theme.shape === 'darshini' || theme.shape === 'hillCabin') {
    return (
      <svg viewBox="0 0 180 20" style={{ width: '108%', height: 16, display: 'block', marginBottom: -1 }}>
        <polygon points="2,20 18,4 162,4 178,20" fill={theme.awningA} stroke="#141816" strokeWidth="2.2" />
        {[34, 62, 90, 118, 146].map((x) => (
          <line key={x} x1={x} y1="4" x2={x + (x < 90 ? -6 : 6)} y2="20" stroke={theme.awningB} strokeWidth="2" opacity="0.65" />
        ))}
      </svg>
    );
  }
  if (theme.shape === 'metroCorner') {
    return (
      <svg viewBox="0 0 180 12" style={{ width: '110%', height: 10, display: 'block', marginBottom: 0 }}>
        <rect x="0" y="2" width="180" height="8" rx="3" fill="#2c3e5a" stroke="#0f1726" strokeWidth="2" />
        <line x1="8" y1="6" x2="172" y2="6" stroke="#7ec4ff" strokeWidth="2" opacity="0.85" />
      </svg>
    );
  }
  if (theme.shape === 'heritageStep') {
    return (
      <svg viewBox="0 0 180 18" style={{ width: '106%', height: 15, display: 'block', marginBottom: -1 }}>
        <rect x="24" y="2" width="132" height="6" rx="2" fill="#103c75" stroke="#0a2447" strokeWidth="1.5" />
        <rect x="4" y="8" width="172" height="9" rx="2" fill="#d98a1c" stroke="#3c2208" strokeWidth="1.8" />
        {[22, 54, 90, 126, 158].map((x) => <circle key={x} cx={x} cy="12.5" r="2" fill="#fff3c4" />)}
      </svg>
    );
  }
  if (theme.shape === 'victorianStand') {
    return (
      <svg viewBox="0 0 180 16" style={{ width: '108%', height: 14, display: 'block', marginBottom: -1 }}>
        <rect x="4" y="0" width="172" height="8" fill="#6b1a16" stroke="#220c0a" strokeWidth="1.5" />
        {[12, 36, 60, 84, 108, 132, 156].map((x) => (
          <path key={x} d={`M${x} 8 Q${x + 12} 18 ${x + 24} 8 Z`} fill="#99221d" stroke="#f0c06c" strokeWidth="1.2" />
        ))}
      </svg>
    );
  }
  if (theme.shape === 'kaapiMandap') {
    return (
      <svg viewBox="0 0 180 20" style={{ width: '106%', height: 16, display: 'block', marginBottom: -1 }}>
        <polygon points="8,20 28,6 152,6 172,20" fill="#183d68" stroke="#0a162b" strokeWidth="2" />
        {[24, 52, 80, 108, 136, 158].map((x) => <circle key={x} cx={x} cy="19" r="3.2" fill="#f5b82e" />)}
      </svg>
    );
  }
  // `thelaCart` & `tandoorCart` striped canvas canopy
  return (
    <div
      style={{
        width: '108%',
        height: 11,
        borderRadius: '3px 3px 2px 2px',
        background: `repeating-linear-gradient(90deg, ${theme.awningA} 0px, ${theme.awningA} 14px, ${theme.awningB} 14px, ${theme.awningB} 28px)`,
        border: '1.5px solid #161210',
      }}
    />
  );
}

/**
 * Unique city-customized railway platform props for Shot 4 of every station:
 * - Alternating stall/board sides (`JAN`/`MAR`/`MAY`/`JUL`/`SEP`/`NOV` stall RIGHT;
 *   `FEB`/`APR`/`JUN`/`AUG`/`OCT`/`DEC` stall LEFT!)
 * - 12 distinct architectural stall shapes (chhatri, temple mandap, alpine chalet,
 *   wheeled vada-pav thela, earthen tandoor cart, Victorian sweet stand, metro kiosk…)
 * - Crisp zIndex 6 + safe `bottom: max(112px, 18vh)` so stalls NEVER clip on mobile or desktop!
 */
export const StationAmbience2D = memo(function StationAmbience2D({ month }: StationAmbience2DProps) {
  const c = CITY_THEMES[month];
  const isCart = c.shape === 'thelaCart' || c.shape === 'tandoorCart';
  const stallPos: React.CSSProperties =
    c.stallSide === 'right'
      ? { right: 'max(8px, 2vw)' }
      : { left: 'max(8px, 2vw)' };
  const crowdPos: React.CSSProperties =
    c.crowdSide === 'left'
      ? { left: 'clamp(132px, 21vw, 236px)' }
      : { right: 'clamp(132px, 21vw, 236px)' };

  return (
    <div
      aria-hidden="true"
      className="station-ambience-layer"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      {/* Hanging garlands / festoon lights customized per city */}
      <svg
        viewBox="0 0 1200 44"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 'calc(18% + 18px)',
          width: '100%',
          height: 36,
          zIndex: 3,
          opacity: month === 'SEP' || month === 'MAY' || month === 'NOV' || month === 'DEC' || month === 'OCT' ? 0.94 : 0.48,
        }}
      >
        {[0, 300, 600, 900].map((sx) => (
          <g key={sx}>
            <path
              d={`M${sx} 2 Q${sx + 150} 36 ${sx + 300} 2`}
              fill="none"
              stroke={month === 'SEP' ? '#ff9d1c' : c.canopyAccent}
              strokeWidth={month === 'SEP' ? '5' : '2'}
              strokeDasharray={month === 'SEP' ? '8 4' : '10 6'}
            />
            {[60, 150, 240].map((dx) => (
              <circle
                key={dx}
                cx={sx + dx}
                cy={dx === 150 ? 19 : 12}
                r={month === 'SEP' ? 4.8 : 3.2}
                fill={month === 'SEP' ? '#ffbe2e' : c.awningA}
              />
            ))}
          </g>
        ))}
      </svg>

      {/* Local commuter silhouettes placed behind the stopping train */}
      <svg
        className="mob-platform-crowd"
        viewBox="0 0 220 96"
        style={{
          position: 'absolute',
          ...crowdPos,
          bottom: 'max(108px, 18vh)',
          height: 'clamp(42px, 8.2vh, 70px)',
          width: 'auto',
          opacity: 0.78,
          zIndex: 4,
        }}
      >
        {/* Person 1 */}
        <g transform="translate(10, 18)">
          <circle cx="14" cy="11" r="7" fill="#1b1416" />
          {c.hasTurbans && <ellipse cx="14" cy="6" rx="9" ry="4.5" fill="#e86f1c" />}
          {c.hasShawls && <path d="M5 24 Q14 19 23 24 L25 42 H3 Z" fill="#8c3b34" />}
          <path d="M6 21 Q14 18 22 21 L24 54 H4 Z" fill={c.crowdColors[0]} />
          <rect x="6" y="54" width="6" height="24" rx="2" fill="#121218" />
          <rect x="16" y="54" width="6" height="24" rx="2" fill="#121218" />
          {c.hasUmbrellas && (
            <g>
              <line x1="22" y1="30" x2="22" y2="-4" stroke="#181b22" strokeWidth="2" />
              <path d="M-2 -2 Q14 -20 34 -2 Z" fill="#2c4d75" />
            </g>
          )}
        </g>

        {/* Person 2 with backpack */}
        <g transform="translate(64, 24)">
          <rect x="-3" y="20" width="9" height="22" rx="3" fill="#4f3322" />
          <circle cx="14" cy="10" r="6.5" fill="#1b1416" />
          <path d="M6 20 H22 L25 50 H3 Z" fill={c.crowdColors[1]} />
          <rect x="7" y="50" width="5.5" height="22" rx="2" fill="#111116" />
          <rect x="15.5" y="50" width="5.5" height="22" rx="2" fill="#111116" />
        </g>

        {/* Person 3 */}
        <g transform="translate(116, 20)">
          <circle cx="14" cy="11" r="6.8" fill="#1b1416" />
          {c.hasTurbans && <ellipse cx="14" cy="6" rx="8.5" ry="4.2" fill="#f4b938" />}
          <path d="M5 22 Q14 19 23 22 L26 52 H2 Z" fill={c.crowdColors[2]} />
          <rect x="7" y="52" width="5.5" height="24" rx="2" fill="#121218" />
          <rect x="15.5" y="52" width="5.5" height="24" rx="2" fill="#121218" />
          {c.hasUmbrellas && (
            <g>
              <line x1="6" y1="30" x2="6" y2="-6" stroke="#181b22" strokeWidth="2" />
              <path d="M-12 -4 Q6 -22 24 -4 Z" fill="#9c3232" />
            </g>
          )}
        </g>

        {/* Unique local platform accent props */}
        {c.extraProp === 'bicycle' && (
          <g transform="translate(154, 54)" stroke="#1b2420" strokeWidth="2" fill="none">
            <circle cx="8" cy="16" r="8" />
            <circle cx="34" cy="16" r="8" />
            <polyline points="8,16 20,6 34,16 22,16 20,6" />
          </g>
        )}
        {c.extraProp === 'matka' && (
          <g transform="translate(156, 56)">
            <ellipse cx="12" cy="16" rx="10" ry="8" fill="#b85a2e" stroke="#421c0c" strokeWidth="1.2" />
            <rect x="7" y="6" width="10" height="4" rx="1" fill="#d9723c" />
          </g>
        )}
        {c.extraProp === 'diyas' && (
          <g transform="translate(152, 68)">
            {[0, 18, 36].map((dx) => (
              <g key={dx}>
                <ellipse cx={dx + 6} cy="8" rx="6" ry="3" fill="#a84c18" />
                <ellipse cx={dx + 6} cy="3" rx="2.5" ry="4" fill="#ffce44" />
              </g>
            ))}
          </g>
        )}
        {c.extraProp !== 'bicycle' && c.extraProp !== 'matka' && c.extraProp !== 'diyas' && (
          <g>
            <rect x="152" y="64" width="22" height="14" rx="2.5" fill="#3a2a24" stroke="#141010" strokeWidth="1.5" />
            <rect x="159" y="60" width="8" height="4" fill="none" stroke="#141010" strokeWidth="1.5" />
          </g>
        )}
      </svg>

      {/* City-unique foreground food & tea stall (zIndex: 6, unclipped on desktop AND mobile!) */}
      <div
        className="ir-food-stall"
        style={{
          position: 'absolute',
          ...stallPos,
          bottom: 'max(112px, 18vh)',
          width: 'clamp(124px, 15vw, 168px)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          zIndex: 6,
        }}
      >
        <StallRoofOrnament theme={c} />

        {/* Illuminated stall fascia board */}
        <div
          style={{
            width: '100%',
            background: c.signBg,
            border: `2px solid ${c.canopyAccent}`,
            borderRadius: '3px 3px 0 0',
            padding: '2.5px 6px',
            textAlign: 'center',
          }}
        >
          <div
            className="font-display"
            style={{
              fontSize: 'clamp(9.5px, 1.25vw, 13.5px)',
              color: c.signFg,
              letterSpacing: '0.06em',
              lineHeight: 1.05,
              whiteSpace: 'nowrap',
            }}
          >
            {c.stallTitle}
          </div>
        </div>

        {/* Warm lit stall window + city-specific counter prop */}
        <div
          style={{
            width: '94%',
            height: 36,
            background: c.bodyBg,
            borderLeft: '2.5px solid #1b1614',
            borderRight: '2.5px solid #1b1614',
            position: 'relative',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-around',
            padding: '0 8px 3px',
            boxShadow: '0 8px 16px rgba(0,0,0,0.38)',
          }}
        >
          {c.hasSteam && (
            <div
              style={{
                position: 'absolute',
                left: '26%',
                top: -8,
                width: 14,
                height: 14,
                borderRadius: '50%',
                background: 'rgba(255,250,240,0.45)',
                animation: 'wheelSteamPuff 2.4s ease-out infinite',
              }}
            />
          )}
          {/* Vendor silhouette */}
          <svg viewBox="0 0 28 30" style={{ height: '82%', width: 'auto' }}>
            <circle cx="14" cy="8" r="5" fill="#2c1d18" />
            {c.hasTurbans && <ellipse cx="14" cy="4" rx="6.5" ry="3" fill="#e86f1c" />}
            <path d="M5 30 Q7 15 14 15 Q21 15 23 30 Z" fill="#1e2433" />
          </svg>
          {/* Distinct counter silhouette (tandoor vs brass kettle & samosas vs sweet tray) */}
          <svg viewBox="0 0 46 22" style={{ height: '58%', width: 'auto' }}>
            {c.shape === 'tandoorCart' ? (
              <>
                <ellipse cx="14" cy="14" rx="10" ry="8" fill="#8c3b1c" stroke="#2c1108" strokeWidth="1.2" />
                <ellipse cx="14" cy="8" rx="4.5" ry="2.2" fill="#ff9e38" />
                <circle cx="32" cy="17" r="4" fill="#d9942a" />
                <circle cx="39" cy="17" r="4" fill="#e6a638" />
              </>
            ) : c.shape === 'victorianStand' ? (
              <>
                <rect x="3" y="8" width="40" height="14" rx="2" fill="rgba(255,252,240,0.72)" stroke="#5c2816" strokeWidth="1.2" />
                {[10, 18, 26, 34].map((x) => <circle key={x} cx={x} cy="16" r="3" fill="#fffaf0" stroke="#c8b8a0" strokeWidth="0.8" />)}
                {[14, 22, 30].map((x) => <circle key={x} cx={x} cy="11.5" r="2.8" fill="#fff4d6" />)}
              </>
            ) : (
              <>
                <rect x="2" y="10" width="14" height="12" rx="3" fill="#b86b24" stroke="#2c190b" strokeWidth="1.2" />
                <path d="M5 10 Q9 3 13 10" fill="none" stroke="#2c190b" strokeWidth="1.5" />
                <polygon points="22,22 27,13 32,22" fill="#d9942a" stroke="#5e340c" strokeWidth="1" />
                <polygon points="28,22 33,13 38,22" fill="#e6a638" stroke="#5e340c" strokeWidth="1" />
                <polygon points="25,15 30,7 35,15" fill="#f0b646" stroke="#5e340c" strokeWidth="1" />
                <rect x="39" y="11" width="6" height="11" rx="1" fill="#fff3d6" opacity="0.88" />
              </>
            )}
          </svg>
        </div>

        {/* Lower counter slab */}
        <div
          style={{
            width: '98%',
            height: 24,
            background: c.counterBg,
            border: '2px solid #161210',
            borderRadius: '0 0 3px 3px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 4px',
            boxShadow: '0 8px 18px rgba(0,0,0,0.5)',
          }}
        >
          <span
            className="font-mono"
            style={{
              fontSize: 'clamp(6.5px, 0.72vw, 8px)',
              fontWeight: 700,
              letterSpacing: '0.1em',
              color: 'rgba(255,240,210,0.9)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {c.stallSub}
          </span>
        </div>

        {/* Wooden spoked wheels underneath rolling carts (`thelaCart` & `tandoorCart`) */}
        {isCart && (
          <div style={{ width: '80%', display: 'flex', justifyContent: 'space-between', marginTop: -5 }}>
            {[0, 1].map((w) => (
              <svg key={w} viewBox="0 0 22 22" style={{ width: 17, height: 17 }}>
                <circle cx="11" cy="11" r="9" fill="#3a2314" stroke="#180e08" strokeWidth="2" />
                <line x1="11" y1="2" x2="11" y2="20" stroke="#c8924c" strokeWidth="1.4" />
                <line x1="2" y1="11" x2="20" y2="11" stroke="#c8924c" strokeWidth="1.4" />
                <circle cx="11" cy="11" r="2.5" fill="#e6b05c" />
              </svg>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});
