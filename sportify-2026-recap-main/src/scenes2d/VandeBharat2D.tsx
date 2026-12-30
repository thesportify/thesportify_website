import { memo } from 'react';

export interface VandeBharat2DProps {
  /** Normalized speed (0 = idling, 1 = cruise). */
  speed: number;
  headlightOn?: boolean;
  doorOpen?: boolean;
  /** Set true only if a scene intentionally pins a custom train size. */
  disableResponsiveScale?: boolean;
  /** Render a full-width overhead catenary contact wire locked exactly to the pantograph strip (y = -28). */
  overheadWire?: boolean;
  overheadWireColor?: string;
  className?: string;
}

/**
 * Pure 2D SVG side-profile Vande Bharat Express (authentic Saffron-Orange & Slate-Grey livery).
 * Optimized for locked 60fps on real deployed desktop & mobile devices:
 * - Zero `<feGaussianBlur>` filters (uses radial gradient halos)
 * - Zero `mix-blend-mode: screen` compositor readbacks
 * - Zero per-instance `requestAnimationFrame` loops (pure GPU-composited CSS animations)
 * - `--vb-scale`: true 2× height on desktop/laptop, 0.75× on mobile to reveal monuments!
 * - Optional `overheadWire` locks strictly to pantograph strip `y = -28` at any scale or width.
 */
export const VandeBharat2D = memo(function VandeBharat2D({
  speed,
  headlightOn = true,
  doorOpen = false,
  disableResponsiveScale = false,
  overheadWire = false,
  overheadWireColor = 'rgba(20, 26, 38, 0.56)',
  className,
}: VandeBharat2DProps) {
  const isMoving = speed >= 0.04;
  const coachPositions = [0, 324, 648];
  const wheelCenters = [52, 94, 232, 274, 376, 418, 556, 598, 700, 742, 880, 922];
  const outerClass = [disableResponsiveScale ? '' : 'vb-train-scale', className ?? '']
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={outerClass || undefined}
      style={{
        position: 'relative',
        width: '100%',
        transformOrigin: '50% 91.16%',
        pointerEvents: 'none',
      }}
    >
      <svg
        viewBox="-30 -60 1290 215"
        style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
        aria-label="Vande Bharat Express"
      >
        <defs>
          <linearGradient id="vb-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#656e78" />
            <stop offset="28%" stopColor="#525A63" />
            <stop offset="72%" stopColor="#3D434A" />
            <stop offset="100%" stopColor="#262b30" />
          </linearGradient>

          <linearGradient id="vb-saffron" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FF7A24" />
            <stop offset="55%" stopColor="#E85D04" />
            <stop offset="100%" stopColor="#c44700" />
          </linearGradient>

          <linearGradient id="vb-cabin" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffe7b0" />
            <stop offset="55%" stopColor="#f8c36e" />
            <stop offset="100%" stopColor="#b8762c" />
          </linearGradient>

          <linearGradient id="vb-beam" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(255, 240, 195, 0.56)" />
            <stop offset="38%" stopColor="rgba(255, 214, 145, 0.22)" />
            <stop offset="100%" stopColor="rgba(255, 200, 120, 0)" />
          </linearGradient>

          <linearGradient id="vb-door-spill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(255, 214, 128, 0.78)" />
            <stop offset="100%" stopColor="rgba(255, 196, 102, 0)" />
          </linearGradient>

          <radialGradient id="vb-halation" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor="rgba(255, 246, 206, 0.62)" />
            <stop offset="36%" stopColor="rgba(255, 196, 102, 0.22)" />
            <stop offset="100%" stopColor="rgba(255, 168, 64, 0)" />
          </radialGradient>

          <radialGradient id="vb-red-halo" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor="rgba(255, 86, 72, 0.85)" />
            <stop offset="45%" stopColor="rgba(255, 52, 42, 0.34)" />
            <stop offset="100%" stopColor="rgba(255, 42, 32, 0)" />
          </radialGradient>

          <linearGradient id="vb-ao-strip" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(0,0,0,0.78)" />
            <stop offset="50%" stopColor="rgba(0,0,0,0.38)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </linearGradient>

          <radialGradient id="vb-steam" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor="rgba(232, 242, 250, 0.44)" />
            <stop offset="65%" stopColor="rgba(210, 226, 240, 0.14)" />
            <stop offset="100%" stopColor="rgba(200, 218, 234, 0)" />
          </radialGradient>
        </defs>

        {/* Deep undercarriage contact AO shadow strip grounding bogies tightly to rails */}
        <ellipse cx="520" cy="136" rx="540" ry="11" fill="rgba(0,0,0,0.44)" />
        <rect x="6" y="128" width="1028" height="14" rx="7" fill="url(#vb-ao-strip)" />

        {/* Brake steam puffs (pure alpha, zero blend-mode readback) */}
        {speed < 0.4 && (
          <g style={{ pointerEvents: 'none' }}>
            {[74, 398, 722].map((sx, idx) => (
              <ellipse
                key={sx}
                cx={sx}
                cy={127}
                rx={20}
                ry={7}
                fill="url(#vb-steam)"
                style={{
                  transformOrigin: `${sx}px 127px`,
                  animation: `wheelSteamPuff ${2.2 + idx * 0.35}s ease-out ${(idx * 0.4).toFixed(2)}s infinite`,
                }}
              />
            ))}
          </g>
        )}

        {/* Wheels & bogies (CSS-composited spin, zero per-frame JS overhead) */}
        <g>
          {coachPositions.map((cx) => (
            <g key={`bog-${cx}`}>
              <rect x={cx + 34} y="109" width="78" height="16" rx="5" fill="#181c22" />
              <rect x={cx + 214} y="109" width="78" height="16" rx="5" fill="#181c22" />
            </g>
          ))}
          {wheelCenters.map((wx) => (
            <g
              key={wx}
              className={isMoving ? 'vb-wheel-spin' : undefined}
              style={{ transformOrigin: `${wx}px 125px` }}
            >
              <circle cx={wx} cy="125" r="11" fill="#111419" stroke="#6f7884" strokeWidth="2.4" />
              <circle cx={wx} cy="125" r="4" fill="#8f9aa6" />
              <line x1={wx - 7} y1="125" x2={wx + 7} y2="125" stroke="#4f5761" strokeWidth="1.5" />
            </g>
          ))}
        </g>

        {/* Suspended Car Bodies (pure GPU CSS suspension bob) */}
        <g className={isMoving ? 'vb-body-moving' : 'vb-body-idle'}>
          {/* Pantograph on middle coach */}
          <g transform="translate(476, 18)" stroke="#9ca6b3" strokeWidth="3.2" fill="none" strokeLinecap="round">
            <line x1="-18" y1="0" x2="18" y2="0" stroke="#22272e" strokeWidth="5" />
            <polyline points="-10,0 16,-24 -22,-46" />
            <line x1="-42" y1="-46" x2="-2" y2="-46" stroke="#d5dde8" strokeWidth="3.8" />
          </g>

          <rect x="306" y="34" width="22" height="72" rx="3" fill="#1b1f26" />
          <rect x="630" y="34" width="22" height="72" rx="3" fill="#1b1f26" />

          {coachPositions.slice(0, 2).map((cx, ci) => (
            <g key={`c-${cx}`} transform={`translate(${cx}, 0)`}>
              <rect x="52" y="17" width="84" height="10" rx="4" fill="#2c3138" />
              <rect x="180" y="17" width="84" height="10" rx="4" fill="#2c3138" />

              <rect x="4" y="25" width="306" height="86" rx="10" fill="url(#vb-body)" />
              <path d="M12 25 H302 Q310 25 310 31 H4 Q4 25 12 25 Z" fill="url(#vb-saffron)" />
              <rect x="4" y="88" width="306" height="9" fill="url(#vb-saffron)" />
              <polygon points="228,88 262,88 294,40 278,40" fill="#FF6B1A" opacity="0.88" />
              <polygon points="24,88 46,88 68,40 56,40" fill="#FF6B1A" opacity="0.5" />

              <rect x="14" y="42" width="286" height="32" rx="4" fill="#0d1522" />
              {[22, 62, 102, 142, 182, 222, 262].map((wx) => (
                <rect
                  key={wx}
                  x={wx}
                  y="46"
                  width="32"
                  height="24"
                  rx="2.5"
                  fill="url(#vb-cabin)"
                  opacity={0.78}
                />
              ))}
              <polygon points="88,42 114,42 96,74 70,74" fill="rgba(255,255,255,0.12)" />
              <polygon points="200,42 222,42 204,74 182,74" fill="rgba(255,255,255,0.09)" />

              <g transform="translate(132, 39)">
                {ci === 1 && (
                  <>
                    <rect
                      x="3"
                      y="3"
                      width="38"
                      height="68"
                      rx="2"
                      fill="url(#vb-cabin)"
                      opacity={doorOpen ? 1 : 0}
                      style={{ transition: 'opacity 450ms ease' }}
                    />
                    <polygon
                      points="0,72 44,72 62,102 -18,102"
                      fill="url(#vb-door-spill)"
                      opacity={doorOpen ? 0.85 : 0}
                      style={{ transition: 'opacity 500ms ease' }}
                    />
                  </>
                )}
                <g
                  style={{
                    transform: ci === 1 && doorOpen ? 'translateX(-17px)' : 'translateX(0px)',
                    transition: 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <rect x="2" y="2" width="19" height="68" rx="1.5" fill="#2f353d" stroke="#1d2229" strokeWidth="1" />
                  <rect x="6" y="7" width="11" height="24" rx="1.5" fill="#ffd98a" opacity="0.65" />
                  <rect x="2" y="49" width="19" height="8" fill="#E85D04" />
                </g>
                <g
                  style={{
                    transform: ci === 1 && doorOpen ? 'translateX(17px)' : 'translateX(0px)',
                    transition: 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <rect x="23" y="2" width="19" height="68" rx="1.5" fill="#2f353d" stroke="#1d2229" strokeWidth="1" />
                  <rect x="27" y="7" width="11" height="24" rx="1.5" fill="#ffd98a" opacity="0.65" />
                  <rect x="23" y="49" width="19" height="8" fill="#E85D04" />
                </g>
              </g>

              <rect x="28" y="106" width="258" height="7" rx="3" fill="#22262c" />

              {ci === 0 && (
                <>
                  <circle cx="8" cy="86" r="14" fill="url(#vb-red-halo)" />
                  <circle cx="8" cy="86" r="4.2" fill="#ff453a" />
                </>
              )}
            </g>
          ))}

          {/* Aerodynamic Lead Driving Coach (facing right) */}
          <g transform="translate(648, 0)">
            <rect x="44" y="17" width="84" height="10" rx="4" fill="#2c3138" />
            <path
              d="M4,33 Q4,25 14,25 H228 C272,25 322,38 360,64 C382,79 392,94 390,104 C388,110 374,111 356,111 H14 Q4,111 4,102 Z"
              fill="url(#vb-body)"
            />
            <path
              d="M14,25 H228 C272,25 322,38 360,64 C378,76 388,88 390,99 L378,101 C350,86 300,48 238,34 H4 Q4,25 14,25 Z"
              fill="url(#vb-saffron)"
            />
            <path
              d="M4,88 H344 C362,88 378,92 388,101 L384,107 C368,100 350,97 330,97 H4 Z"
              fill="url(#vb-saffron)"
            />
            <polygon points="214,88 248,88 292,42 272,42" fill="#FF6B1A" />
            <path d="M256,42 C294,42 326,52 346,66 L262,74 Z" fill="#0b1320" />
            <rect x="14" y="42" width="234" height="32" rx="4" fill="#0d1522" />
            {[22, 62, 102, 142, 182].map((wx) => (
              <rect
                key={wx}
                x={wx}
                y="46"
                width="32"
                height="24"
                rx="2.5"
                fill="url(#vb-cabin)"
                opacity="0.82"
              />
            ))}
            <path d="M276,45 L302,48 L292,69 L270,69 Z" fill="rgba(255,255,255,0.22)" />
            <rect x="224" y="44" width="22" height="65" rx="2" fill="#2c323a" stroke="#181d23" strokeWidth="1" />
            <rect x="228" y="48" width="14" height="22" rx="1.5" fill="#ffd98a" opacity="0.58" />
            <rect x="224" y="88" width="22" height="9" fill="#E85D04" />
            <rect x="304" y="81" width="22" height="4" rx="2" fill="#f7efdc" opacity="0.8" />
            <rect x="26" y="106" width="320" height="7" rx="3" fill="#20242a" />

            {headlightOn && <circle cx="374" cy="91" r="22" fill="url(#vb-halation)" />}
            <ellipse
              cx="374"
              cy="91"
              rx="10"
              ry="4.5"
              fill={headlightOn ? '#fff7d6' : '#858d96'}
            />
          </g>
        </g>

        {/* Single razor-sharp overhead catenary contact wire locked flush to pantograph strip (y = -29) */}
        {overheadWire && (
          <line
            x1="-4500"
            y1="-29"
            x2="4500"
            y2="-29"
            stroke={overheadWireColor}
            strokeWidth="2.1"
            vectorEffect="non-scaling-stroke"
            style={{ pointerEvents: 'none' }}
          />
        )}

        {/* Headlight beam cone (pure alpha gradient — zero blend-mode GPU stall) */}
        {headlightOn && (
          <g style={{ pointerEvents: 'none' }}>
            <circle cx="1022" cy="91" r="46" fill="url(#vb-halation)" />
            <polygon points="1026,88 1280,18 1280,136 1026,95" fill="url(#vb-beam)" />
          </g>
        )}
      </svg>
    </div>
  );
});
