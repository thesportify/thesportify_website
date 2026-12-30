import { memo, useEffect, useMemo, useRef, type ReactNode } from 'react';

/** Deterministic seeded PRNG so procedural foliage/skylines never flicker between renders. */
export function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Shared 2D PBR-inspired material gradients, subtle static procedural surface patterns
 * (brick, riveted steel, wet basalt, warm sandstone, polished marble, monsoon concrete),
 * and rim-light defs. Mounted once in `App.tsx` inside a 0x0 SVG so every scene reuses
 * them with zero runtime blur or WebGL cost.
 */
export const EnvPBRDefs = memo(function EnvPBRDefs() {
  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      style={{ position: 'fixed', width: 0, height: 0, overflow: 'hidden', pointerEvents: 'none' }}
    >
      <defs>
        {/* 1. Weathered Red Brick (Chennai Central) */}
        <linearGradient id="pbr-brick" x1="0" y1="0" x2="1" y2="0.18">
          <stop offset="0%" stopColor="#4f1713" />
          <stop offset="42%" stopColor="#7e281f" />
          <stop offset="78%" stopColor="#9c3927" />
          <stop offset="100%" stopColor="#be5334" />
        </linearGradient>
        <linearGradient id="pbr-brick-shadow" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3c110f" />
          <stop offset="65%" stopColor="#651e18" />
          <stop offset="100%" stopColor="#82291f" />
        </linearGradient>
        <pattern id="pat-brick-grain" width="44" height="20" patternUnits="userSpaceOnUse">
          <rect width="44" height="20" fill="none" />
          <path d="M0 10 H44 M22 0 V10 M0 10 V20 M44 10 V20" stroke="rgba(26,6,6,0.28)" strokeWidth="0.9" />
          <path d="M0 0.7 H44 M0 10.7 H44" stroke="rgba(255,198,148,0.07)" strokeWidth="0.7" />
        </pattern>

        {/* 2. Riveted Structural Steel (Pamban, Chenab, Bogibeel, Howrah, Terminal) */}
        <linearGradient id="pbr-steel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4d5c73" />
          <stop offset="32%" stopColor="#283447" />
          <stop offset="75%" stopColor="#172030" />
          <stop offset="100%" stopColor="#0f1624" />
        </linearGradient>
        <linearGradient id="pbr-steel-warm" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2d262c" />
          <stop offset="52%" stopColor="#4a3c3c" />
          <stop offset="100%" stopColor="#7a5844" />
        </linearGradient>
        <pattern id="pat-steel-rivet" width="24" height="12" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="3" r="0.95" fill="rgba(255,235,205,0.22)" />
          <circle cx="16" cy="3" r="0.95" fill="rgba(255,235,205,0.22)" />
          <circle cx="4" cy="9" r="0.95" fill="rgba(10,14,22,0.45)" />
          <circle cx="16" cy="9" r="0.95" fill="rgba(10,14,22,0.45)" />
        </pattern>

        {/* 3. Wet Basalt Cliff & Stone Masonry (Dudhsagar) */}
        <linearGradient id="pbr-basalt" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#101f1c" />
          <stop offset="48%" stopColor="#1d352e" />
          <stop offset="86%" stopColor="#2d4c42" />
          <stop offset="100%" stopColor="#42695b" />
        </linearGradient>
        <pattern id="pat-stone-grain" width="48" height="28" patternUnits="userSpaceOnUse">
          <path d="M0 14 H48 M18 0 V14 M36 14 V28" stroke="rgba(8,16,14,0.34)" strokeWidth="1" />
          <path d="M0 14.8 H48" stroke="rgba(205,244,232,0.08)" strokeWidth="0.8" />
        </pattern>

        {/* 4. Warm Sandstone & Carved Lattice (Rajasthan, Agra, Varanasi) */}
        <linearGradient id="pbr-sandstone" x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0%" stopColor="#4e2620" />
          <stop offset="52%" stopColor="#854233" />
          <stop offset="88%" stopColor="#bd6b47" />
          <stop offset="100%" stopColor="#e59a62" />
        </linearGradient>
        <linearGradient id="pbr-sandstone-pink" x1="0" y1="0" x2="1" y2="0.15">
          <stop offset="0%" stopColor="#3c1b22" />
          <stop offset="55%" stopColor="#6e2c2e" />
          <stop offset="90%" stopColor="#a8483c" />
          <stop offset="100%" stopColor="#de7d52" />
        </linearGradient>
        <pattern id="pat-sandstone-grain" width="32" height="16" patternUnits="userSpaceOnUse">
          <rect width="32" height="16" fill="none" />
          <path d="M0 8 H32 M16 0 V8 M8 8 V16" stroke="rgba(32,10,8,0.22)" strokeWidth="0.8" />
          <circle cx="4" cy="4" r="0.6" fill="rgba(255,220,176,0.12)" />
          <circle cx="24" cy="12" r="0.7" fill="rgba(255,220,176,0.1)" />
        </pattern>

        {/* 5. Polished White Marble (Taj Mahal) */}
        <linearGradient id="pbr-marble" x1="0" y1="0" x2="1" y2="0.15">
          <stop offset="0%" stopColor="#ceb4c2" />
          <stop offset="34%" stopColor="#f8e8ee" />
          <stop offset="68%" stopColor="#fff8fa" />
          <stop offset="100%" stopColor="#d9b0c0" />
        </linearGradient>
        <pattern id="pat-marble-vein" width="60" height="40" patternUnits="userSpaceOnUse">
          <path d="M0 28 Q22 14 40 24 T60 12" fill="none" stroke="rgba(166,120,144,0.12)" strokeWidth="1" />
          <path d="M6 4 Q28 18 52 6" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
        </pattern>

        {/* 6. Glossy Monsoon Concrete (Mumbai, Delhi) */}
        <linearGradient id="pbr-concrete" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3c445c" />
          <stop offset="48%" stopColor="#252c40" />
          <stop offset="100%" stopColor="#141826" />
        </linearGradient>
        <pattern id="pat-concrete-grain" width="40" height="24" patternUnits="userSpaceOnUse">
          <line x1="0" y1="12" x2="40" y2="12" stroke="rgba(255,255,255,0.045)" strokeWidth="0.7" />
          <line x1="20" y1="0" x2="20" y2="24" stroke="rgba(0,0,0,0.16)" strokeWidth="0.7" />
        </pattern>
      </defs>
    </svg>
  );
});

/* =========================== PROCEDURAL FOLIAGE & TERRAIN =========================== */

export function ProceduralPalms({
  seed = 11,
  count = 12,
  width = 1600,
  height = 320,
  baseY = 278,
  color = '#0f4438',
  rimColor = '#5ab89d',
}: {
  seed?: number;
  count?: number;
  width?: number;
  height?: number;
  baseY?: number;
  color?: string;
  rimColor?: string;
}) {
  const palms = useMemo(() => {
    const rng = seededRng(seed);
    return Array.from({ length: count }, (_, i) => {
      const x = ((i + 0.2 + rng() * 0.6) / count) * width;
      const h = 95 + rng() * 92;
      const lean = (rng() - 0.5) * 44;
      const fronds = 5 + Math.floor(rng() * 3);
      return { x, h, lean, fronds, flip: rng() > 0.5 ? 1 : -1 };
    });
  }, [seed, count, width]);

  return (
    <g>
      {palms.map((p, idx) => {
        const tx = p.x + p.lean;
        const ty = baseY - p.h;
        return (
          <g key={idx}>
            <path
              d={`M${p.x - 4} ${baseY} Q${p.x + p.lean * 0.35} ${baseY - p.h * 0.52} ${tx - 2} ${ty} L${tx + 5} ${ty} Q${p.x + p.lean * 0.35 + 8} ${baseY - p.h * 0.52} ${p.x + 6} ${baseY} Z`}
              fill={color}
            />
            <path
              d={`M${p.x + 5} ${baseY} Q${p.x + p.lean * 0.35 + 8} ${baseY - p.h * 0.52} ${tx + 5} ${ty}`}
              fill="none"
              stroke={rimColor}
              strokeWidth="1.2"
              opacity="0.45"
            />
            <g
              style={{
                transformOrigin: `${tx + 2}px ${ty + 2}px`,
                animation: `palmSway ${(4.4 + (idx % 4) * 0.7).toFixed(1)}s ease-in-out ${(idx * 0.35).toFixed(2)}s infinite`,
              }}
            >
              {Array.from({ length: p.fronds }, (_, f) => {
                const ang = -145 + (f / Math.max(1, p.fronds - 1)) * 210;
                const rad = (ang * Math.PI) / 180;
                const ex = tx + Math.cos(rad) * (42 + (f % 2) * 14);
                const ey = ty + Math.sin(rad) * 26 + 16;
                return (
                  <path
                    key={f}
                    d={`M${tx + 2} ${ty + 2} Q${tx + Math.cos(rad) * 26} ${ty + Math.sin(rad) * 28 - 10} ${ex} ${ey}`}
                    stroke={color}
                    strokeWidth={idx % 2 === 0 ? 7.5 : 6}
                    strokeLinecap="round"
                    fill="none"
                  />
                );
              })}
              <path
                d={`M${tx + 2} ${ty + 2} Q${tx + 22} ${ty - 20} ${tx + 46} ${ty + 8}`}
                stroke={rimColor}
                strokeWidth="1.4"
                fill="none"
                opacity="0.38"
              />
            </g>
          </g>
        );
      })}
    </g>
  );
}

export function ProceduralJungle({
  seed = 23,
  count = 26,
  width = 1600,
  baseY = 300,
  backColor = '#143c32',
  frontColor = '#0c2620',
  rimColor = '#66b599',
}: {
  seed?: number;
  count?: number;
  width?: number;
  baseY?: number;
  backColor?: string;
  frontColor?: string;
  rimColor?: string;
}) {
  const trees = useMemo(() => {
    const rng = seededRng(seed);
    return Array.from({ length: count }, (_, i) => ({
      x: ((i + rng() * 0.7) / count) * width,
      r: 28 + rng() * 34,
      h: 22 + rng() * 58,
      layer: i % 2,
    }));
  }, [seed, count, width]);

  return (
    <g>
      {trees
        .filter((t) => t.layer === 0)
        .map((t, i) => (
          <g key={`b-${i}`}>
            <circle cx={t.x} cy={baseY - t.h} r={t.r} fill={backColor} />
            <path
              d={`M${t.x - t.r * 0.7} ${baseY - t.h - t.r * 0.45} A${t.r} ${t.r} 0 0 1 ${t.x + t.r * 0.72} ${baseY - t.h - t.r * 0.4}`}
              fill="none"
              stroke={rimColor}
              strokeWidth="1.4"
              opacity="0.32"
            />
          </g>
        ))}
      {trees
        .filter((t) => t.layer === 1)
        .map((t, i) => (
          <circle key={`f-${i}`} cx={t.x} cy={baseY - t.h * 0.42 + 18} r={t.r * 0.9} fill={frontColor} />
        ))}
    </g>
  );
}

export function ProceduralPines({
  seed = 37,
  count = 24,
  width = 1600,
  baseY = 300,
  color = '#12293e',
  snowColor = '#dcefff',
}: {
  seed?: number;
  count?: number;
  width?: number;
  baseY?: number;
  color?: string;
  snowColor?: string;
}) {
  const pines = useMemo(() => {
    const rng = seededRng(seed);
    return Array.from({ length: count }, (_, i) => ({
      x: ((i + rng() * 0.75) / count) * width,
      h: 72 + rng() * 88,
      w: 18 + rng() * 14,
      snow: rng() > 0.35,
    }));
  }, [seed, count, width]);

  return (
    <g>
      {pines.map((p, i) => (
        <g
          key={i}
          transform={`translate(${p.x}, ${baseY})`}
          style={{
            transformOrigin: '0px 0px',
            animation: `pineSway ${(5.2 + (i % 4) * 0.65).toFixed(1)}s ease-in-out ${(i * 0.25).toFixed(2)}s infinite`,
          }}
        >
          <polygon points={`0,${-p.h} ${-p.w * 0.65},${-p.h * 0.52} ${p.w * 0.65},${-p.h * 0.52}`} fill={color} />
          <polygon points={`0,${-p.h * 0.76} ${-p.w * 0.85},${-p.h * 0.26} ${p.w * 0.85},${-p.h * 0.26}`} fill={color} />
          <polygon points={`0,${-p.h * 0.5} ${-p.w},0 ${p.w},0`} fill={color} />
          {p.snow && (
            <path
              d={`M0,${-p.h} L${p.w * 0.46},${-p.h * 0.66} Q0,${-p.h * 0.72} ${-p.w * 0.44},${-p.h * 0.68} Z`}
              fill={snowColor}
              opacity="0.52"
            />
          )}
        </g>
      ))}
    </g>
  );
}

export function ProceduralDunes({
  seed = 53,
  width = 1600,
  height = 240,
  backFill = '#8c4b30',
  frontFill = '#5a2d1d',
  rimColor = '#ffd088',
  scrubColor = '#331c12',
}: {
  seed?: number;
  width?: number;
  height?: number;
  backFill?: string;
  frontFill?: string;
  rimColor?: string;
  scrubColor?: string;
}) {
  const tufts = useMemo(() => {
    const rng = seededRng(seed);
    return Array.from({ length: 14 }, () => ({
      x: rng() * width,
      y: height - 24 - rng() * 34,
      s: 0.7 + rng() * 0.65,
    }));
  }, [seed, width, height]);

  return (
    <g>
      <path
        d={`M0 ${height * 0.62} C${width * 0.2} ${height * 0.42}, ${width * 0.44} ${height * 0.72}, ${width * 0.68} ${height * 0.5} C${width * 0.84} ${height * 0.36}, ${width * 0.94} ${height * 0.66}, ${width} ${height * 0.62} V${height} H0 Z`}
        fill={backFill}
      />
      <path
        d={`M0 ${height * 0.62} C${width * 0.2} ${height * 0.42}, ${width * 0.44} ${height * 0.72}, ${width * 0.68} ${height * 0.5} C${width * 0.84} ${height * 0.36}, ${width * 0.94} ${height * 0.66}, ${width} ${height * 0.62}`}
        fill="none"
        stroke={rimColor}
        strokeWidth="1.6"
        opacity="0.48"
      />
      <path
        d={`M0 ${height * 0.76} C${width * 0.24} ${height * 0.6}, ${width * 0.5} ${height * 0.86}, ${width * 0.78} ${height * 0.68} C${width * 0.9} ${height * 0.62}, ${width * 0.96} ${height * 0.78}, ${width} ${height * 0.76} V${height} H0 Z`}
        fill={frontFill}
      />
      {tufts.map((t, i) => (
        <path
          key={i}
          d={`M${t.x} ${t.y} l${-5 * t.s} ${-8 * t.s} m${5 * t.s} ${8 * t.s} l0 ${-11 * t.s} m0 ${11 * t.s} l${6 * t.s} ${-7 * t.s}`}
          stroke={scrubColor}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.72"
        />
      ))}
    </g>
  );
}

/* =========================== PROCEDURAL CITY SKYLINE =========================== */

export function ProceduralCitySkyline({
  seed = 71,
  width = 1600,
  height = 300,
  color = '#1b162a',
  backColor = '#2d2342',
  litColor = '#ffd88a',
  accentColor = '#ff8a34',
  rimColor = '#ffbe82',
}: {
  seed?: number;
  width?: number;
  height?: number;
  color?: string;
  backColor?: string;
  litColor?: string;
  accentColor?: string;
  rimColor?: string;
}) {
  const { far, near } = useMemo(() => {
    const rng = seededRng(seed);
    const makeLayer = (count: number, minH: number, maxH: number, minW: number, maxW: number) => {
      const list: Array<{
        x: number;
        w: number;
        h: number;
        stepped: boolean;
        tank: boolean;
        antenna: boolean;
        wins: Array<{ wx: number; wy: number; warm: boolean; op: number }>;
      }> = [];
      let cx = 6;
      for (let i = 0; i < count && cx < width - 20; i++) {
        const w = minW + rng() * (maxW - minW);
        const h = minH + rng() * (maxH - minH);
        const wins: Array<{ wx: number; wy: number; warm: boolean; op: number }> = [];
        const cols = Math.max(2, Math.floor((w - 16) / 14));
        const rows = Math.max(2, Math.floor((h - 24) / 18));
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (rng() > 0.56) {
              wins.push({
                wx: cx + 9 + c * 14,
                wy: height - h + 14 + r * 18,
                warm: rng() > 0.28,
                op: 0.35 + rng() * 0.5,
              });
            }
          }
        }
        list.push({
          x: cx,
          w,
          h,
          stepped: rng() > 0.52,
          tank: rng() > 0.72,
          antenna: rng() > 0.78,
          wins,
        });
        cx += w + 8 + rng() * 18;
      }
      return list;
    };
    return {
      far: makeLayer(24, 95, 225, 42, 86),
      near: makeLayer(18, 65, 175, 58, 108),
    };
  }, [seed, width, height]);

  return (
    <g>
      {far.map((b, i) => (
        <g key={`f-${i}`}>
          <rect x={b.x} y={height - b.h} width={b.w} height={b.h} fill={backColor} opacity="0.72" />
          {b.stepped && (
            <rect x={b.x + b.w * 0.2} y={height - b.h - 14} width={b.w * 0.6} height={14} fill={backColor} opacity="0.72" />
          )}
          {b.antenna && (
            <line x1={b.x + b.w * 0.5} y1={height - b.h - 14} x2={b.x + b.w * 0.5} y2={height - b.h - 38} stroke={backColor} strokeWidth="2" />
          )}
        </g>
      ))}
      {near.map((b, i) => (
        <g key={`n-${i}`}>
          <rect x={b.x} y={height - b.h} width={b.w} height={b.h} fill={color} />
          <line x1={b.x} y1={height - b.h} x2={b.x + b.w} y2={height - b.h} stroke={rimColor} strokeWidth="1" opacity="0.34" />
          {b.stepped && (
            <rect x={b.x + b.w * 0.16} y={height - b.h - 12} width={b.w * 0.68} height={12} fill={color} />
          )}
          {b.tank && (
            <g fill={color}>
              <rect x={b.x + 12} y={height - b.h - 20} width="14" height="10" rx="1" />
              <line x1={b.x + 15} y1={height - b.h - 10} x2={b.x + 15} y2={height - b.h} stroke={color} strokeWidth="2" />
              <line x1={b.x + 23} y1={height - b.h - 10} x2={b.x + 23} y2={height - b.h} stroke={color} strokeWidth="2" />
            </g>
          )}
          {b.wins.map((w, j) => (
            <rect
              key={j}
              x={w.wx}
              y={w.wy}
              width="6"
              height="8"
              rx="0.8"
              fill={w.warm ? litColor : accentColor}
              opacity={w.op}
              style={
                (i + j) % 5 === 0
                  ? { animation: `winTwinkle ${(3.4 + ((i + j) % 3) * 1.1).toFixed(1)}s ease-in-out ${((i * 0.37) % 2).toFixed(2)}s infinite` }
                  : undefined
              }
            />
          ))}
        </g>
      ))}
    </g>
  );
}

/* =========================== VOLUMETRIC CLOUDS & MIST =========================== */

const CLOUD_PALETTES = {
  dawn: { top: '#ffe8c8', mid: '#d89a84', bottom: '#68405c' },
  coastal: { top: '#fffef8', mid: '#d6f0f5', bottom: '#629db2' },
  monsoon: { top: '#a8b8c4', mid: '#566875', bottom: '#26343d' },
  golden: { top: '#fff1c8', mid: '#e8aa62', bottom: '#7e4838' },
  alpine: { top: '#ffffff', mid: '#d4e8f7', bottom: '#6a90b0' },
  twilight: { top: '#ffd8e4', mid: '#b67da4', bottom: '#4d2c58' },
  night: { top: '#4a5a82', mid: '#263052', bottom: '#10152a' },
} as const;

export function VolumetricClouds({
  palette,
  opacity = 0.72,
  speedSec = 36,
  top = '4%',
  height = '34vh',
}: {
  palette: keyof typeof CLOUD_PALETTES;
  opacity?: number;
  speedSec?: number;
  top?: string;
  height?: string;
}) {
  const pal = CLOUD_PALETTES[palette];
  const gradId = `vc-grad-${palette}`;
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: '-4%',
        right: '-4%',
        top,
        height,
        opacity,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      <svg
        viewBox="0 0 1600 280"
        preserveAspectRatio="xMidYMin slice"
        style={{
          width: '108%',
          height: '100%',
          display: 'block',
          animation: `envCloudDrift ${speedSec}s ease-in-out infinite`,
          willChange: 'transform',
        }}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={pal.top} stopOpacity="0.92" />
            <stop offset="56%" stopColor={pal.mid} stopOpacity="0.68" />
            <stop offset="100%" stopColor={pal.bottom} stopOpacity="0.28" />
          </linearGradient>
        </defs>
        <g fill={`url(#${gradId})`}>
          <path d="M80 124 Q122 86 184 98 Q232 58 308 82 Q368 62 420 96 Q470 98 492 124 Z" />
          <path d="M560 88 Q610 56 680 70 Q736 36 812 64 Q876 54 918 88 Z" opacity="0.78" />
          <path d="M1010 132 Q1072 90 1154 106 Q1220 62 1316 96 Q1396 86 1448 132 Z" />
          <path d="M290 190 Q340 166 404 176 Q448 150 510 174 Q550 172 570 190 Z" opacity="0.48" />
        </g>
        {/* Inner sunlit upper puff highlights matched seamlessly inside cloud silhouettes */}
        <g fill={pal.top} opacity="0.26">
          <ellipse cx="290" cy="96" rx="108" ry="18" />
          <ellipse cx="770" cy="64" rx="102" ry="15" />
          <ellipse cx="1260" cy="100" rx="124" ry="18" />
        </g>
      </svg>
    </div>
  );
}

export function MistRibbons({
  color = 'rgba(220, 240, 236, 0.24)',
  bottom = '16vh',
  height = '26vh',
  speedSec = 24,
}: {
  color?: string;
  bottom?: string;
  height?: string;
  speedSec?: number;
}) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom,
        height,
        pointerEvents: 'none',
        overflow: 'hidden',
        zIndex: 2,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          width: '200%',
          background: `radial-gradient(ellipse 26% 62% at 14% 72%, ${color}, transparent 72%), radial-gradient(ellipse 30% 56% at 44% 58%, ${color}, transparent 74%), radial-gradient(ellipse 24% 64% at 72% 76%, ${color}, transparent 72%), radial-gradient(ellipse 28% 58% at 92% 64%, ${color}, transparent 74%)`,
          animation: `envMistDrift ${speedSec}s linear infinite`,
          willChange: 'transform',
        }}
      />
    </div>
  );
}

/* =========================== GOD RAYS, HAZE & ANAMORPHIC FLARE =========================== */

export function GodRays({
  originX = '76%',
  originY = '18%',
  color = 'rgba(255, 224, 152, 0.2)',
  angle = -24,
  opacity = 0.85,
  zIndex = 2,
}: {
  originX?: string;
  originY?: string;
  color?: string;
  angle?: number;
  opacity?: number;
  zIndex?: number;
}) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        opacity,
        zIndex,
      }}
    >
      {[
        { rot: angle - 16, w: '22vw', a: 0.72 },
        { rot: angle - 2, w: '16vw', a: 0.88 },
        { rot: angle + 14, w: '24vw', a: 0.56 },
        { rot: angle + 30, w: '14vw', a: 0.6 },
      ].map((r, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: originX,
            top: originY,
            width: r.w,
            height: '120vh',
            transformOrigin: '50% 0%',
            transform: `translate(-50%, 0) rotate(${r.rot}deg)`,
            clipPath: 'polygon(42% 0%, 58% 0%, 100% 100%, 0% 100%)',
            background: `radial-gradient(ellipse 52% 86% at 50% 12%, ${color} 0%, transparent 78%)`,
            opacity: r.a,
          }}
        />
      ))}
      {/* Subtle sunbeam dust sparkles drifting slowly inside the cones */}
      {[
        { dx: -44, dy: 110, s: 2.5, d: 6.2, delay: 0.1 },
        { dx: -12, dy: 190, s: 1.9, d: 7.4, delay: 1.4 },
        { dx: 18, dy: 145, s: 2.2, d: 6.8, delay: 0.6 },
        { dx: 52, dy: 240, s: 2.6, d: 8.1, delay: 2.1 },
        { dx: -26, dy: 280, s: 1.8, d: 7.0, delay: 3.0 },
        { dx: 34, dy: 96, s: 2.1, d: 5.9, delay: 1.8 },
      ].map((sp, i) => (
        <div
          key={`sp-${i}`}
          style={{
            position: 'absolute',
            left: `calc(${originX} + ${sp.dx}px)`,
            top: `calc(${originY} + ${sp.dy}px)`,
            width: sp.s,
            height: sp.s,
            borderRadius: '50%',
            background: '#fff4d2',
            boxShadow: '0 0 8px 2px rgba(255, 226, 152, 0.72)',
            animation: `sunDustDrift ${sp.d}s ease-in-out ${sp.delay}s infinite`,
            willChange: 'transform, opacity',
          }}
        />
      ))}
    </div>
  );
}

export function DistanceHaze({
  color = 'rgba(182, 228, 228, 0.34)',
  bottom = '16vh',
  height = '22vh',
  zIndex = 2,
}: {
  color?: string;
  bottom?: string;
  height?: string;
  zIndex?: number;
}) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom,
        height,
        background: `linear-gradient(180deg, transparent 0%, ${color} 72%, transparent 100%)`,
        pointerEvents: 'none',
        zIndex,
      }}
    />
  );
}

export function AnamorphicFlare({
  x = '68%',
  y = '28%',
  color = '#ffcf7a',
  width = 'min(520px, 68vw)',
  opacity = 0.55,
  zIndex = 3,
}: {
  x?: string;
  y?: string;
  color?: string;
  width?: string;
  opacity?: number;
  zIndex?: number;
}) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height: 8,
        transform: 'translate(-50%, -50%)',
        borderRadius: 999,
        pointerEvents: 'none',
        opacity,
        zIndex,
        background: `linear-gradient(90deg, transparent 0%, ${color} 32%, rgba(255,255,255,0.9) 50%, ${color} 68%, transparent 100%)`,
        animation: 'envFlareBreath 5.2s ease-in-out infinite',
        willChange: 'transform, opacity',
      }}
    />
  );
}

export function AOContactBand({
  bottom,
  height = '3.5vh',
  opacity = 0.52,
  zIndex = 3,
}: {
  bottom: string;
  height?: string;
  opacity?: number;
  zIndex?: number;
}) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom,
        height,
        opacity,
        pointerEvents: 'none',
        zIndex,
        background: 'linear-gradient(180deg, rgba(4, 8, 18, 0.78) 0%, rgba(4, 8, 18, 0) 100%)',
      }}
    />
  );
}

export function HalationHalo({
  left,
  top,
  size = 160,
  color = 'rgba(255, 206, 118, 0.42)',
  zIndex = 4,
}: {
  left: string;
  top: string;
  size?: number;
  color?: string;
  zIndex?: number;
}) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        left,
        top,
        width: size,
        height: size,
        transform: 'translate(-50%, -50%)',
        borderRadius: '50%',
        pointerEvents: 'none',
        zIndex,
        background: `radial-gradient(circle, ${color} 0%, transparent 72%)`,
        animation: 'lampFlickerSoft 4.6s ease-in-out infinite',
      }}
    />
  );
}

/* =========================== SCREEN-SPACE WATER REFLECTION =========================== */

export function WaterReflection({
  top,
  height,
  tint = 'rgba(255, 226, 178, 0.24)',
  glintX = '64%',
  children,
}: {
  top: string;
  height: string;
  tint?: string;
  glintX?: string;
  children?: ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top,
        height,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 2,
      }}
    >
      {/* Flipped monument/bridge reflection (origin centered so it stays visibly inside water plane!) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformOrigin: '50% 50%',
          transform: 'scaleY(-1)',
          opacity: 0.36,
          maskImage: 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.85) 68%, rgba(0,0,0,0.95) 100%)',
          WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.85) 68%, rgba(0,0,0,0.95) 100%)',
        }}
      >
        {children}
      </div>

      {/* Multi-speed sine-wave foam shimmer overlay */}
      <svg
        viewBox="0 0 1600 120"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          inset: 0,
          width: '200%',
          height: '100%',
          animation: 'envWaveSlide 9s linear infinite',
          willChange: 'transform',
        }}
      >
        {[14, 34, 56, 78, 98].map((y, idx) => (
          <path
            key={y}
            d={`M0 ${y} Q100 ${y - 4} 200 ${y} T400 ${y} T600 ${y} T800 ${y} T1000 ${y} T1200 ${y} T1400 ${y} T1600 ${y}`}
            fill="none"
            stroke={tint}
            strokeWidth={idx % 2 === 0 ? 1.8 : 1.1}
            opacity={0.7 - idx * 0.08}
          />
        ))}
      </svg>

      {/* Sparkling sun/moon specular glint column */}
      <div
        style={{
          position: 'absolute',
          left: glintX,
          top: 0,
          bottom: 0,
          width: 'min(260px, 34vw)',
          transform: 'translateX(-50%)',
          background: `radial-gradient(ellipse at 50% 10%, ${tint} 0%, transparent 72%)`,
          animation: 'envGlintTwinkle 4.2s ease-in-out infinite',
        }}
      />
    </div>
  );
}

/* =========================== UNIFIED CANVAS PARTICLE SYSTEM =========================== */

export type ParticleMode =
  | 'dust'
  | 'spray'
  | 'waterfall'
  | 'sand'
  | 'snow'
  | 'rainSplash'
  | 'fireflies'
  | 'sparks';

export function ParticleLayer2D({
  mode,
  count = 44,
  zIndex = 9,
  color,
  splashRatio = 0.82,
}: {
  mode: ParticleMode;
  count?: number;
  zIndex?: number;
  color?: string;
  splashRatio?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const make = () =>
      Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx:
          mode === 'sand'
            ? -180 - Math.random() * 110
            : mode === 'rainSplash'
            ? -95 - Math.random() * 65
            : mode === 'spray'
            ? -65 - Math.random() * 50
            : mode === 'snow'
            ? -22 - Math.random() * 28
            : mode === 'sparks'
            ? -10 + Math.random() * 22
            : -18 + Math.random() * 32,
        vy:
          mode === 'rainSplash'
            ? 440 + Math.random() * 180
            : mode === 'snow'
            ? 42 + Math.random() * 52
            : mode === 'waterfall'
            ? 32 + Math.random() * 56
            : mode === 'sparks'
            ? -28 - Math.random() * 44
            : -6 + Math.random() * 16,
        r:
          mode === 'waterfall'
            ? 2.2 + Math.random() * 3.8
            : mode === 'snow'
            ? 1.2 + Math.random() * 2.2
            : mode === 'sand'
            ? 1.2 + Math.random() * 1.8
            : 1.2 + Math.random() * 2.4,
        a: 0.22 + Math.random() * 0.45,
        p: Math.random() * Math.PI * 2,
      }));

    let pts = make();
    const splashes: Array<{ x: number; y: number; life: number }> = [];

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      pts = make();
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const splashY = h * splashRatio;

      for (const p of pts) {
        p.x += (p.vx + (mode === 'snow' || mode === 'fireflies' ? Math.sin(now / 900 + p.p) * 14 : 0)) * dt;
        p.y += p.vy * dt;

        if (mode === 'rainSplash' && p.y >= splashY) {
          if (splashes.length < 24) {
            splashes.push({ x: p.x, y: splashY + Math.random() * 10, life: 1 });
          }
          p.y = -20;
          p.x = Math.random() * (w + 120);
        }
        if (p.x < -30) p.x = w + 24;
        if (p.x > w + 30) p.x = -24;
        if (p.y < -30) p.y = h + 20;
        if (p.y > h + 30) p.y = -20;

        if (mode === 'rainSplash') {
          ctx.strokeStyle = color ?? `rgba(218, 232, 255, ${(p.a * 0.65).toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 5, p.y + 15);
          ctx.stroke();
        } else if (mode === 'sand') {
          ctx.strokeStyle = color ?? `rgba(255, 208, 134, ${(p.a * 0.42).toFixed(3)})`;
          ctx.lineWidth = p.r * 0.7;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + 18, p.y - 2);
          ctx.stroke();
        } else {
          const twinkle = mode === 'fireflies' || mode === 'sparks' ? 0.55 + 0.45 * Math.sin(now / 420 + p.p) : 1;
          ctx.fillStyle =
            color ??
            (mode === 'sparks'
              ? `rgba(255, 198, 92, ${(p.a * twinkle).toFixed(3)})`
              : mode === 'fireflies'
              ? `rgba(255, 234, 152, ${(p.a * twinkle).toFixed(3)})`
              : mode === 'snow' || mode === 'spray' || mode === 'waterfall'
              ? `rgba(235, 248, 255, ${(p.a * 0.75).toFixed(3)})`
              : `rgba(255, 224, 152, ${(p.a * 0.65).toFixed(3)})`);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (mode === 'rainSplash') {
        ctx.strokeStyle = 'rgba(220, 238, 255, 0.48)';
        ctx.lineWidth = 1.1;
        for (let i = splashes.length - 1; i >= 0; i--) {
          const s = splashes[i];
          s.life -= dt * 3.8;
          if (s.life <= 0) {
            splashes.splice(i, 1);
            continue;
          }
          const r = (1 - s.life) * 8;
          ctx.globalAlpha = s.life;
          ctx.beginPath();
          ctx.moveTo(s.x - r, s.y);
          ctx.lineTo(s.x - r - 2, s.y - 3 * s.life);
          ctx.moveTo(s.x + r, s.y);
          ctx.lineTo(s.x + r + 2, s.y - 3 * s.life);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [mode, count, color, splashRatio]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    />
  );
}
