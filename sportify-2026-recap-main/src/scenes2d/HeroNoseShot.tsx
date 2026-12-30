import type { Station2DConfig } from '../types/scene2d';

/**
 * Shot 2 — Low-Angle Hero Nose Shot.
 * Dramatic perspective along converging steel rails looking UP at the Saffron-Orange & Slate-Grey
 * Vande Bharat Express nose cone charging forward with volumetric dual headlights cutting through haze.
 */
export function HeroNoseShot({ station }: { station: Station2DConfig }) {
  const { sky } = station;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 3,
        overflow: 'hidden',
        background: `linear-gradient(180deg, ${sky.top} 0%, ${sky.mid} 48%, ${sky.bottom} 82%, ${sky.groundFill} 100%)`,
      }}
    >
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <defs>
          <radialGradient id="nose-beam-l" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor="rgba(255,244,200,0.92)" />
            <stop offset="40%" stopColor="rgba(255,212,130,0.42)" />
            <stop offset="100%" stopColor="rgba(255,200,110,0)" />
          </radialGradient>
          <linearGradient id="nose-cone" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff8829" />
            <stop offset="52%" stopColor="#E85D04" />
            <stop offset="100%" stopColor="#8c3200" />
          </linearGradient>
          <linearGradient id="nose-body" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#656e78" />
            <stop offset="50%" stopColor="#3D434A" />
            <stop offset="100%" stopColor="#23282e" />
          </linearGradient>
          <linearGradient id="rail-glint" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8ea0b5" />
            <stop offset="55%" stopColor="#ffdca6" />
            <stop offset="100%" stopColor="#c4d0df" />
          </linearGradient>
          <clipPath id="nose-shell-clip">
            <path d="M584,616 C572,442 624,228 800,206 C976,228 1028,442 1016,616 Q994,658 800,662 Q606,658 584,616 Z" />
          </clipPath>
        </defs>

        {/* Atmospheric distant ridges */}
        <path
          d="M0 530 L260 390 L510 470 L780 350 L1080 445 L1360 370 L1600 480 V900 H0 Z"
          fill={sky.horizonBackFill}
          opacity="0.65"
        />

        {/* Perspective gravel ballast bed */}
        <polygon points="740,510 860,510 1600,900 0,900" fill="#171b26" />

        {/* Converging timber sleepers rushing toward camera */}
        <g style={{ animation: 'noseSleeperRush 0.48s linear infinite' }}>
          {[0.18, 0.28, 0.4, 0.54, 0.7, 0.88].map((t) => {
            const y = 510 + t * t * 420;
            const halfW = 70 + t * t * 720;
            return (
              <line
                key={t}
                x1={800 - halfW}
                y1={y}
                x2={800 + halfW}
                y2={y}
                stroke="#2d2622"
                strokeWidth={3 + t * 14}
              />
            );
          })}
        </g>

        {/* Converging gleaming steel rails */}
        <line x1="766" y1="510" x2="290" y2="900" stroke="url(#rail-glint)" strokeWidth="10" />
        <line x1="834" y1="510" x2="1310" y2="900" stroke="url(#rail-glint)" strokeWidth="10" />

        {/* Perspective overhead catenary poles */}
        {[-1, 1].map((side) => (
          <g key={side} opacity="0.68">
            <rect x={800 + side * 460} y="40" width="22" height="860" fill="#0d1220" />
            <rect x={800 + side * (side > 0 ? 180 : 482)} y="150" width="300" height="10" fill="#13192a" />
          </g>
        ))}

        {/* Hero Vande Bharat Express Low-Angle Nose (scaling smoothly forward!) */}
        <g style={{ transformOrigin: '800px 460px', animation: 'noseCharge 2.4s ease-out forwards' }}>
          {/* Contact shadow grounded cleanly on sleepers */}
          <ellipse cx="800" cy="664" rx="250" ry="24" fill="rgba(0,0,0,0.68)" />

          {/* Subtle recessed pantograph silhouette rising to overhead wire */}
          <g transform="translate(800, 210)" stroke="#7f8b9a" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.82">
            <polyline points="-44,8 0,-42 44,8" />
            <line x1="-68" y1="-42" x2="68" y2="-42" stroke="#cbd5e1" strokeWidth="7" />
          </g>

          {/* Main sculpted Vande Bharat aerodynamic cab shell */}
          <path
            d="M584,616 C572,442 624,228 800,206 C976,228 1028,442 1016,616 Q994,658 800,662 Q606,658 584,616 Z"
            fill="url(#nose-body)"
          />

          {/* Clipped livery bands & nose cone so every edge follows the rounded dome smoothly! */}
          <g clipPath="url(#nose-shell-clip)">
            {/* Flush Saffron-Orange aerodynamic roof crown */}
            <path d="M580,200 H1020 V266 Q800,234 580,266 Z" fill="#E85D04" />
            {/* Side Saffron-Orange speed cheek stripes */}
            <polygon points="560,486 640,420 634,548 560,572" fill="#E85D04" opacity="0.88" />
            <polygon points="1040,486 960,420 966,548 1040,572" fill="#E85D04" opacity="0.88" />
            {/* Sculptural Saffron-Orange nose mask */}
            <path
              d="M618,604 C612,486 668,364 800,350 C932,364 988,486 982,604 C930,644 670,644 618,604 Z"
              fill="url(#nose-cone)"
            />
            {/* Wrap-around dark tinted driver windshield */}
            <path
              d="M622,364 C660,282 940,282 978,364 C946,404 654,404 622,364 Z"
              fill="#09101d"
            />
            {/* Windshield specular diagonal sheen */}
            <path d="M674,310 L748,298 L720,382 L652,374 Z" fill="rgba(255,255,255,0.22)" />
            {/* Subtle recessed centre seam & lower grille line */}
            <line x1="800" y1="412" x2="800" y2="594" stroke="rgba(110,36,0,0.34)" strokeWidth="3" />
          </g>

          {/* Subtle rim highlight tracing left/right shoulders */}
          <path
            d="M584,616 C572,442 624,228 800,206 C976,228 1028,442 1016,616"
            fill="none"
            stroke="rgba(255,220,175,0.26)"
            strokeWidth="4"
          />

          {/* Centre coupler housing */}
          <rect x="742" y="612" width="116" height="42" rx="14" fill="#171b22" stroke="#363d48" strokeWidth="3" />
          {/* Top-centre high-beam marker lamp */}
          <circle cx="800" cy="276" r="13" fill="#fff7dc" />
          <circle cx="800" cy="276" r="46" fill="url(#nose-beam-l)" opacity="0.65" style={{ mixBlendMode: 'screen' }} />

          {/* Twin blazing volumetric LED headlights */}
          {[676, 924].map((hx) => (
            <g key={hx}>
              <ellipse cx={hx} cy="524" rx="34" ry="14" fill="#fffbe8" />
              <ellipse cx={hx} cy="524" rx="148" ry="74" fill="url(#nose-beam-l)" style={{ mixBlendMode: 'screen' }} />
            </g>
          ))}
        </g>

        {/* Ground speed streaks */}
        {[120, 310, 1290, 1460].map((x, i) => (
          <line
            key={x}
            x1={x}
            y1={560 + i * 24}
            x2={x + (x < 800 ? -180 : 180)}
            y2={740 + i * 24}
            stroke="rgba(255,232,190,0.34)"
            strokeWidth="2.5"
            strokeDasharray="60 40"
            style={{ animation: 'speedStreak 0.35s linear infinite' }}
          />
        ))}
      </svg>
    </div>
  );
}
