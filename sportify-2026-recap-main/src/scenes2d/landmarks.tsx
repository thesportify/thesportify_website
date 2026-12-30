import type { LandmarkId } from '../types/scene2d';

/**
 * 12 unmistakable, minimal, high-craft pure 2D SVG Indian landmark silhouettes.
 * Each renders inside a seamless 1600×460 tile aligned so the ground/water horizon meets y=430.
 */
export function LandmarkArt({ id }: { id: LandmarkId }) {
  switch (id) {
    case 'pamban':
      return <PambanSVG />;
    case 'dudhsagar':
      return <DudhsagarSVG />;
    case 'mumbai':
      return <MumbaiSVG />;
    case 'gujarat':
      return <GujaratSVG />;
    case 'rajasthan':
      return <RajasthanSVG />;
    case 'chenab':
      return <ChenabSVG />;
    case 'delhi':
      return <DelhiSVG />;
    case 'agra':
      return <AgraSVG />;
    case 'varanasi':
      return <VaranasiSVG />;
    case 'bogibeel':
      return <BogibeelSVG />;
    case 'kolkata':
      return <KolkataSVG />;
    case 'chennai_return':
      return <ChennaiReturnSVG />;
  }
}

/** 01 JAN — Pamban Sea Bridge + distant Rameswaram temple gopuram + turquoise sea shimmer. */
function PambanSVG() {
  return (
    <svg viewBox="0 0 1600 460" style={tileSvg}>
      {/* Calm turquoise Palk Strait water */}
      <rect x="0" y="346" width="1600" height="114" fill="rgba(11, 88, 112, 0.72)" />
      {/* Sunlit sea shimmer bars */}
      {[120, 420, 740, 1080, 1290].map((x, i) => (
        <rect key={x} x={x} y={362 + (i % 3) * 18} width={110 - (i % 2) * 30} height="4" rx="2" fill="rgba(220,255,250,0.45)" />
      ))}
      {/* Distant low island + Rameswaram temple gopuram silhouette */}
      <path d="M980 348 Q1120 326 1280 340 L1460 348 Z" fill="#176175" />
      <g transform="translate(1165, 224)" fill="#124e61">
        <polygon points="10,122 50,122 42,20 18,20" />
        {[0, 16, 32, 48, 64, 80, 96].map((dy) => (
          <rect key={dy} x={14 - dy * 0.08} y={24 + dy} width={32 + dy * 0.16} height="7" rx="2" />
        ))}
        <circle cx="22" cy="18" r="3" />
        <circle cx="30" cy="16" r="3" />
        <circle cx="38" cy="18" r="3" />
      </g>
      {/* Distant long viaduct piers */}
      <rect x="0" y="302" width="1600" height="12" fill="#1e5466" />
      {Array.from({ length: 24 }, (_, i) => (
        <rect key={i} x={i * 68 + 18} y="314" width="16" height="44" rx="2" fill="#164657" />
      ))}
      {/* Iconic red vertical-lift steel span & twin towers */}
      <g fill="none" stroke="#c94a38" strokeWidth="6">
        <rect x="500" y="148" width="44" height="162" stroke="#184354" fill="rgba(24,67,84,0.35)" />
        <rect x="760" y="148" width="44" height="162" stroke="#184354" fill="rgba(24,67,84,0.35)" />
        {/* Lattice diagonals on towers */}
        {[156, 196, 236, 276].map((y) => (
          <g key={y} stroke="#235568" strokeWidth="3">
            <line x1="500" y1={y} x2="544" y2={y + 36} />
            <line x1="544" y1={y} x2="500" y2={y + 36} />
            <line x1="760" y1={y} x2="804" y2={y + 36} />
            <line x1="804" y1={y} x2="760" y2={y + 36} />
          </g>
        ))}
        {/* Red truss lift span */}
        <path d="M544 260 H760 V302 H544 Z" fill="rgba(201,74,56,0.18)" />
        {[544, 580, 616, 652, 688, 724].map((x) => (
          <polyline key={x} points={`${x},302 ${x + 18},260 ${x + 36},302`} />
        ))}
      </g>
      {/* Lift cables */}
      <line x1="522" y1="148" x2="652" y2="260" stroke="#0f313e" strokeWidth="3" />
      <line x1="782" y1="148" x2="652" y2="260" stroke="#0f313e" strokeWidth="3" />
    </svg>
  );
}

/** 02 FEB — Western Ghats / Dudhsagar animated cascading white waterfall + emerald misty cliffs. */
function DudhsagarSVG() {
  return (
    <svg viewBox="0 0 1600 460" style={tileSvg}>
      <defs>
        <linearGradient id="ds-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#d8f7ee" stopOpacity="0.82" />
        </linearGradient>
      </defs>
      {/* Seamless towering forested cliff walls matching y=110 at left & right edges */}
      <path d="M0 460 L0 110 L260 65 L560 95 L720 120 L920 110 L1180 60 L1460 105 L1600 110 L1600 460 Z" fill="#174437" />
      <path d="M0 460 L0 212 Q180 185 360 220 L580 190 L690 225 L940 205 L1210 175 L1600 212 L1600 460 Z" fill="#103227" />
      {/* 4-tier cascading Dudhsagar white waterfall */}
      <path d="M742 110 C754 170 726 210 738 265 C750 320 715 375 724 440 L892 440 C882 370 865 320 854 260 C844 210 832 165 824 110 Z" fill="url(#ds-water)" opacity="0.88" />
      {/* Animated vertical waterfall streaks tucked cleanly inside cascade banks */}
      {[756, 774, 792, 808, 822].map((x, i) => (
        <line
          key={x}
          x1={x}
          y1="115"
          x2={x + (i - 2) * 3}
          y2="435"
          stroke="#ffffff"
          strokeWidth={i % 2 === 0 ? 7 : 4}
          strokeDasharray="34 26"
          style={{ animation: `waterfallFlow ${1.1 + i * 0.14}s linear infinite` }}
        />
      ))}
      {/* Misty plunge pool cloud */}
      <ellipse cx="805" cy="432" rx="185" ry="34" fill="rgba(232,252,246,0.52)" />
      {/* Iconic multi-arch masonry railway bridge across the falls */}
      <rect x="0" y="256" width="1600" height="18" fill="#1f312d" />
      {Array.from({ length: 18 }, (_, i) => {
        const ax = i * 94;
        return (
          <path
            key={i}
            d={`M${ax} 274 H${ax + 94} V342 H${ax + 78} V312 A31 31 0 0 0 ${ax + 16} 312 V342 H${ax} Z`}
            fill="#243833"
          />
        );
      })}
    </svg>
  );
}

/** 03 MAR — Mumbai Bandra–Worli Sea Link cable-stayed pylons + curved coastal skyline. */
function MumbaiSVG() {
  return (
    <svg viewBox="0 0 1600 460" style={tileSvg}>
      {/* Coastal skyline far left & right */}
      <g fill="#3a2740" opacity="0.88">
        {[
          [40, 260, 44], [92, 232, 34], [134, 248, 52], [198, 198, 38], [244, 236, 48],
          [300, 268, 42], [1220, 252, 48], [1278, 210, 40], [1328, 178, 38], [1374, 224, 52],
          [1436, 192, 36], [1480, 242, 46], [1534, 264, 50],
        ].map(([x, y, w]) => (
          <rect key={x} x={x} y={y} width={w} height={352 - y} rx="2" />
        ))}
      </g>
      {/* Distant twilight tower lights */}
      {[106, 214, 1294, 1344, 1392, 1450].map((x, i) => (
        <rect key={x} x={x} y={226 + (i % 3) * 18} width="4" height="4" fill="#ffd99a" opacity="0.7" />
      ))}
      {/* Arabian Sea water plane + amber reflection */}
      <rect x="0" y="346" width="1600" height="114" fill="rgba(42, 28, 48, 0.8)" />
      <ellipse cx="1024" cy="368" rx="180" ry="18" fill="rgba(255, 194, 112, 0.28)" />
      {/* Curved Bandra–Worli Sea Link deck */}
      <path d="M220 346 Q680 310 1280 346" stroke="#241a2e" strokeWidth="12" fill="none" />
      {/* Twin iconic cable-stayed pylons */}
      {[560, 860].map((px, idx) => {
        const topY = idx === 0 ? 118 : 154;
        return (
          <g key={px}>
            <path d={`M${px - 18} 348 L${px - 4} ${topY} L${px + 6} ${topY} L${px + 18} 348 Z`} fill="#24182e" />
            {/* Fan stay cables */}
            {Array.from({ length: 8 }, (_, k) => {
              const span = 22 + k * 24;
              const cy = topY + 8 + k * 14;
              return (
                <g key={k} stroke="#ffd1a1" strokeOpacity="0.52" strokeWidth="1.6">
                  <line x1={px - 2} y1={cy} x2={px - span} y2={332 - Math.abs(k - 3) * 1.5} />
                  <line x1={px + 2} y1={cy} x2={px + span} y2={332 - Math.abs(k - 3) * 1.5} />
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

/** 04 APR — Gujarat (Statue of Unity monumental silhouette + wide flat golden horizon). */
function GujaratSVG() {
  return (
    <svg viewBox="0 0 1600 460" style={tileSvg}>
      {/* Wide golden plain & distant Narmada river */}
      <path d="M0 344 Q420 326 840 342 T1600 338 L1600 460 L0 460 Z" fill="#6b4725" />
      <rect x="0" y="368" width="1600" height="92" fill="rgba(214, 152, 68, 0.32)" />
      {/* Low Satpura hills */}
      <path d="M0 344 Q180 310 380 338 Q620 318 890 342 Q1220 302 1600 340 Z" fill="#82562d" opacity="0.65" />
      {/* Iconic towering Statue of Unity silhouette */}
      <g transform="translate(880, 38)" fill="#3b2615">
        {/* Stepped pedestal base on island */}
        <polygon points="36,306 164,306 150,248 50,248" />
        <rect x="58" y="232" width="84" height="20" rx="2" />
        {/* Standing draped silhouette (unmistakable wide shoulders + dhoti + walking stride) */}
        <path d="M74 232 L68 156 L58 148 L56 96 C58 80 76 74 88 74 L92 60 C84 56 84 36 100 34 C116 36 116 56 108 60 L112 74 C126 74 144 82 146 98 L144 150 L134 158 L128 232 L106 232 L102 164 L96 232 Z" />
        {/* Subtle warm golden rim highlight on right side */}
        <path d="M112 74 C126 74 144 82 146 98 L144 150 L134 158 L128 232" fill="none" stroke="#ffd885" strokeWidth="2.5" opacity="0.58" />
      </g>
      {/* Distant river bridge */}
      <rect x="160" y="328" width="520" height="8" fill="#4f331b" />
      {[200, 290, 380, 470, 560, 650].map((x) => (
        <rect key={x} x={x} y="336" width="12" height="32" fill="#4f331b" />
      ))}
    </svg>
  );
}

/** 05 MAY — Rajasthan (Hawa Mahal facade + hilltop fort ridge + sweeping desert dunes). */
function RajasthanSVG() {
  return (
    <svg viewBox="0 0 1600 460" style={tileSvg}>
      {/* Far sweeping golden dunes */}
      <path d="M0 320 Q280 245 580 315 T1220 295 T1600 325 L1600 460 L0 460 Z" fill="#a85026" opacity="0.82" />
      {/* Hilltop Fort Ridge (Mehrangarh / Jaisalmer style) */}
      <g transform="translate(180, 152)" fill="#703018">
        <path d="M0 190 L40 120 L480 116 L540 190 Z" />
        <rect x="92" y="72" width="290" height="48" />
        {[98, 128, 158, 188, 218, 248, 278, 308, 338].map((x) => (
          <rect key={x} x={x} y="60" width="16" height="14" rx="2" />
        ))}
        {/* Corner chhatri domes */}
        <path d="M84 72 Q100 42 116 72 Z" />
        <path d="M362 72 Q378 42 394 72 Z" />
        <rect x="210" y="32" width="52" height="40" />
        <path d="M204 34 Q236 0 268 34 Z" />
      </g>
      {/* Iconic scalloped Hawa Mahal palace silhouette */}
      <g transform="translate(920, 140)" fill="#7e311d">
        <rect x="0" y="130" width="300" height="90" />
        <rect x="30" y="88" width="240" height="46" />
        <rect x="64" y="52" width="172" height="40" />
        <rect x="108" y="22" width="84" height="32" />
        {/* Curved Bangla domes */}
        {[60, 110, 150, 190, 240].map((cx) => (
          <path key={cx} d={`M${cx - 20} ${cx === 150 ? 22 : cx === 110 || cx === 190 ? 52 : 88} Q${cx} ${cx === 150 ? -6 : cx === 110 || cx === 190 ? 26 : 64} ${cx + 20} ${cx === 150 ? 22 : cx === 110 || cx === 190 ? 52 : 88} Z`} />
        ))}
        {/* Lit warm jharokha arches */}
        {[34, 74, 114, 154, 194, 234].map((x) => (
          <g key={x} fill="#f9cf7e" opacity="0.58">
            <rect x={x} y="150" width="22" height="22" rx="11" />
            <rect x={x + 2} y="182" width="18" height="20" rx="9" />
          </g>
        ))}
        {[82, 122, 162, 202].map((x) => (
          <rect key={x} x={x} y="102" width="18" height="18" rx="9" fill="#f9cf7e" opacity="0.62" />
        ))}
      </g>
      {/* Foreground swept dune */}
      <path d="M0 375 Q460 302 960 378 T1600 344 L1600 460 L0 460 Z" fill="#5e2a16" />
    </svg>
  );
}

/** 06 JUN — Kashmir (Chenab Rail Bridge towering steel arch spanning deep turquoise gorge). */
function ChenabSVG() {
  return (
    <svg viewBox="0 0 1600 460" style={tileSvg}>
      {/* Deep turquoise Chenab river peeking through the gorge floor */}
      <rect x="640" y="388" width="320" height="72" fill="#177880" />
      {/* Steep Himalayan canyon walls with alpine snow caps */}
      <path d="M0 460 L0 100 L180 65 L350 155 L460 220 L580 398 L580 460 Z" fill="#2c465e" />
      <path d="M1600 460 L1600 95 L1400 72 L1230 165 L1120 220 L1010 398 L1010 460 Z" fill="#2c465e" />
      {/* Snow cap accents */}
      <polygon points="180,65 130,115 215,105" fill="#f2f8fc" opacity="0.82" />
      <polygon points="1400,72 1340,124 1460,114" fill="#f2f8fc" opacity="0.82" />
      {/* Iconic towering Chenab parabolic steel arch */}
      <rect x="0" y="196" width="1600" height="12" fill="#1f3447" />
      <path d="M402 404 Q800 108 1198 404" stroke="#2c4c63" strokeWidth="16" fill="none" />
      <path d="M428 404 Q800 144 1172 404" stroke="#395f78" strokeWidth="8" fill="none" />
      {/* Vertical spandrel columns connecting deck to arch */}
      {Array.from({ length: 15 }, (_, i) => {
        const t = i / 14;
        const x = 440 + t * 720;
        const archY = 404 - 4 * (t * (1 - t)) * 276;
        if (archY < 210) return null;
        return <line key={i} x1={x} y1="208" x2={x} y2={archY} stroke="#2a485e" strokeWidth="6" />;
      })}
      {/* Approach concrete piers */}
      {[160, 290, 1310, 1440].map((x) => (
        <rect key={x} x={x} y="208" width="24" height="252" fill="#22384c" />
      ))}
    </svg>
  );
}

/** 07 JUL — New Delhi (India Gate + Lotus Temple in monsoon dusk haze). */
function DelhiSVG() {
  return (
    <svg viewBox="0 0 1600 460" style={tileSvg}>
      <rect x="0" y="388" width="1600" height="72" fill="#121a28" />
      {/* Iconic India Gate triumphal arch */}
      <g transform="translate(360, 118)" fill="#202b40">
        <rect x="44" y="0" width="192" height="24" rx="2" />
        <rect x="26" y="24" width="228" height="22" />
        <rect x="38" y="46" width="204" height="228" />
        {/* Tall central arch cutout */}
        <path d="M98 274 V142 A42 42 0 0 1 182 142 V274 Z" fill="#4f647e" opacity="0.72" />
        {/* Glowing Amar Jawan Jyoti flame inside arch */}
        <ellipse cx="140" cy="244" rx="18" ry="12" fill="rgba(255, 180, 72, 0.35)" />
        <path d="M140 232 Q148 244 140 250 Q132 244 140 232 Z" fill="#ffcf70" />
        {/* Flank stepped plinths */}
        <rect x="14" y="256" width="252" height="18" />
      </g>
      {/* Iconic Lotus Temple sculpted white petals */}
      <g transform="translate(940, 212)">
        <ellipse cx="180" cy="176" rx="190" ry="16" fill="rgba(160,185,215,0.22)" />
        {/* Outer petals */}
        <path d="M40 176 Q10 95 72 64 Q102 118 118 176 Z" fill="#7c90a8" />
        <path d="M320 176 Q350 95 288 64 Q258 118 242 176 Z" fill="#7c90a8" />
        {/* Mid petals */}
        <path d="M78 176 Q66 70 132 32 Q154 96 154 176 Z" fill="#9fb2c8" />
        <path d="M282 176 Q294 70 228 32 Q206 96 206 176 Z" fill="#9fb2c8" />
        {/* Tall central blooming petal */}
        <path d="M132 176 Q128 52 180 8 Q232 52 228 176 Z" fill="#c7d6e6" />
        <rect x="26" y="172" width="308" height="14" rx="3" fill="#202b40" />
      </g>
    </svg>
  );
}

/** 08 AUG — Agra (Taj Mahal marble dome & 4 minarets reflected upside-down over twilight river). */
function AgraSVG() {
  const TajSilhouette = ({ opacity = 1, fill = '#f2dbe3' }: { opacity?: number; fill?: string }) => (
    <g opacity={opacity} fill={fill}>
      {/* Plinth terrace */}
      <rect x="20" y="218" width="440" height="22" rx="2" />
      {/* Four slender minarets */}
      {[42, 110, 370, 438].map((mx, i) => (
        <g key={mx}>
          <rect x={mx - 6} y={i === 0 || i === 3 ? 66 : 92} width="12" height={i === 0 || i === 3 ? 152 : 126} />
          <path d={`M${mx - 8} ${i === 0 || i === 3 ? 66 : 92} Q${mx} ${i === 0 || i === 3 ? 52 : 78} ${mx + 8} ${i === 0 || i === 3 ? 66 : 92} Z`} />
        </g>
      ))}
      {/* Main marble tomb block */}
      <rect x="148" y="138" width="184" height="80" />
      {/* Side chhatri domes */}
      {[178, 302].map((cx) => (
        <g key={cx}>
          <rect x={cx - 12} y="114" width="24" height="24" />
          <path d={`M${cx - 18} 116 Q${cx} 92 ${cx + 18} 116 Z`} />
        </g>
      ))}
      {/* Iconic central onion dome + finial spire */}
      <rect x="200" y="106" width="80" height="34" />
      <path d="M196 108 C192 60 220 34 240 24 C260 34 288 60 284 108 Z" />
      <line x1="240" y1="26" x2="240" y2="2" stroke={fill} strokeWidth="3.2" />
      {/* Arched central iwan */}
      <path d="M214 218 V176 Q240 152 266 176 V218 Z" fill="rgba(96,52,96,0.58)" />
    </g>
  );

  return (
    <svg viewBox="0 0 1600 460" style={tileSvg}>
      {/* Calm twilight Yamuna river */}
      <rect x="0" y="346" width="1600" height="114" fill="rgba(46, 26, 62, 0.72)" />
      {/* Distant low riverbank trees */}
      <path d="M0 348 Q200 320 420 344 T1060 346 T1600 330 L1600 352 L0 352 Z" fill="#3a2348" />
      {/* Upright Taj Mahal */}
      <g transform="translate(560, 108)">
        <TajSilhouette fill="#f4dde4" />
      </g>
      {/* Upside-down shimmering reflection in the river */}
      <g transform="translate(560, 588) scale(1, -0.45)">
        <TajSilhouette fill="#f0b6ca" opacity={0.34} />
      </g>
      {/* Subtle water ripples */}
      {[680, 740, 810, 710, 860].map((x, i) => (
        <rect key={`${x}-${i}`} x={x} y={366 + i * 16} width={92 - i * 8} height="2.5" rx="1" fill="rgba(255,212,226,0.34)" />
      ))}
    </svg>
  );
}

/** 09 SEP — Varanasi Ghats (tiered temple spires + glowing floating lantern reflections at night). */
function VaranasiSVG() {
  return (
    <svg viewBox="0 0 1600 460" style={tileSvg}>
      {/* Night Ganga river */}
      <rect x="0" y="344" width="1600" height="116" fill="#081028" />
      {/* Tiered stone ghat steps */}
      {[308, 320, 332].map((y, idx) => (
        <rect key={y} x="160" y={y} width={1280} height="13" fill={idx % 2 === 0 ? '#1b2038' : '#141930'} />
      ))}
      {/* Nagara tiered temple spires */}
      {[
        [280, 118, 72], [440, 154, 54], [620, 92, 86], [820, 138, 62],
        [980, 108, 78], [1160, 148, 58], [1310, 126, 68],
      ].map(([x, y, w]) => (
        <g key={x} fill="#141830">
          <rect x={x} y={y + 84} width={w} height={310 - (y + 84)} />
          <path d={`M${x + 6} ${y + 86} Q${x + w / 2} ${y - 10} ${x + w - 6} ${y + 86} Z`} />
          <circle cx={x + w / 2} cy={y + 24} r="4" fill="#ffbe55" opacity="0.85" />
          {/* Warm glowing doorway lamp */}
          <rect x={x + w / 2 - 8} y={266} width="16" height="22" rx="8" fill="#ffb84d" opacity="0.6" />
        </g>
      ))}
      {/* Glowing diya lanterns on the ghats + vertical shimmering river reflections */}
      {Array.from({ length: 18 }, (_, i) => {
        const lx = 210 + i * 68;
        const ly = 338 + (i % 3) * 16;
        return (
          <g key={lx}>
            <circle cx={lx} cy={ly} r="4.5" fill="#ffd275" opacity="0.92" />
            <ellipse cx={lx} cy={ly + 24} rx="14" ry="4" fill="rgba(255,184,77,0.28)" />
            <line x1={lx} y1={ly + 6} x2={lx} y2={ly + 42} stroke="rgba(255,196,92,0.22)" strokeWidth="3" />
          </g>
        );
      })}
    </svg>
  );
}

/** 10 OCT — Bogibeel Bridge (massive double-deck steel truss span over wide indigo river mist). */
function BogibeelSVG() {
  return (
    <svg viewBox="0 0 1600 460" style={tileSvg}>
      {/* Wide misty Brahmaputra river */}
      <rect x="0" y="346" width="1600" height="114" fill="rgba(16, 26, 56, 0.85)" />
      {/* Double-deck Warren steel truss span */}
      <rect x="0" y="218" width="1600" height="10" fill="#2d3e66" />
      <rect x="0" y="294" width="1600" height="12" fill="#243356" />
      {Array.from({ length: 24 }, (_, i) => {
        const x = i * 68;
        return (
          <g key={i} stroke="#3c5280" strokeWidth="4" fill="none">
            <line x1={x} y1="228" x2={x} y2="294" />
            <line x1={x} y1={i % 2 === 0 ? 294 : 228} x2={x + 68} y2={i % 2 === 0 ? 228 : 294} />
          </g>
        );
      })}
      {/* Heavy river concrete piers */}
      {[140, 460, 780, 1100, 1420].map((x) => (
        <g key={x}>
          <rect x={x} y="306" width="38" height="154" rx="4" fill="#1e2948" />
          <ellipse cx={x + 19} cy="350" rx="44" ry="5" fill="rgba(180,202,240,0.22)" />
        </g>
      ))}
      {/* Glowing upper road deck streetlights + reflection pools */}
      {Array.from({ length: 14 }, (_, i) => {
        const lx = 60 + i * 116;
        return (
          <g key={lx}>
            <line x1={lx} y1="218" x2={lx} y2="196" stroke="#3c5280" strokeWidth="2" />
            <circle cx={lx} cy="194" r="4" fill="#ffd98a" />
            <rect x={lx - 12} y="352" width="24" height="58" fill="rgba(255,212,130,0.09)" />
          </g>
        );
      })}
    </svg>
  );
}

/** 11 NOV — Kolkata (Howrah Bridge iconic cantilever steel arch over golden-hour Hooghly River haze). */
function KolkataSVG() {
  return (
    <svg viewBox="0 0 1600 460" style={tileSvg}>
      {/* Golden-hour Hooghly River */}
      <rect x="0" y="346" width="1600" height="114" fill="rgba(68, 36, 26, 0.72)" />
      <ellipse cx="940" cy="368" rx="220" ry="20" fill="rgba(255, 206, 122, 0.25)" />
      {/* Iconic Howrah Bridge cantilever towers + arching lattice truss */}
      <g fill="none" stroke="#2c1d18" strokeWidth="8">
        {/* Main towers */}
        <path d="M460 346 L480 120 L512 120 L532 346" strokeWidth="10" />
        <path d="M1068 346 L1088 120 L1120 120 L1140 346" strokeWidth="10" />
        {/* Cantilever upper chords dipping in middle and sweeping down at flanks */}
        <path d="M220 302 L480 120 Q800 264 1120 120 L1380 302" strokeWidth="9" />
        <path d="M0 302 H1600" strokeWidth="11" />
      </g>
      {/* Lattice verticals & diagonals */}
      {Array.from({ length: 18 }, (_, i) => {
        const x = 260 + i * 62;
        let topY = 236;
        if (x < 480) topY = 302 - ((x - 220) / 260) * 182;
        else if (x > 1120) topY = 120 + ((x - 1120) / 260) * 182;
        else {
          const t = (x - 480) / 640;
          topY = 120 + Math.sin(t * Math.PI) * 92;
        }
        return (
          <g key={x} stroke="#38251e" strokeWidth="3">
            <line x1={x} y1="302" x2={x} y2={topY} />
            {i < 17 && <line x1={x} y1={topY} x2={x + 62} y2="302" opacity="0.72" />}
          </g>
        );
      })}
    </svg>
  );
}

/** 12 DEC — Return to Chennai (IIT Madras Terminal modern illuminated evening station). */
function ChennaiReturnSVG() {
  return (
    <svg viewBox="0 0 1600 460" style={tileSvg}>
      {/* Modern vaulted glass canopy */}
      <path d="M120 388 L120 202 Q800 84 1480 202 L1480 388 Z" fill="rgba(22, 34, 68, 0.72)" stroke="#3e568c" strokeWidth="4" />
      {/* Warm architectural ribs */}
      {[280, 480, 680, 920, 1120, 1320].map((x) => (
        <line key={x} x1={x} y1="158" x2={x} y2="388" stroke="#2c3e6b" strokeWidth="6" />
      ))}
      {/* Glowing warm pendant lights */}
      {[340, 560, 800, 1040, 1260].map((x) => (
        <g key={x}>
          <rect x={x - 36} y="218" width="72" height="7" rx="3.5" fill="#ffd98a" />
          <polygon points={`${x - 36},225 ${x + 36},225 ${x + 92},388 ${x - 92},388`} fill="rgba(255,214,128,0.08)" />
        </g>
      ))}
      {/* Illuminated modern terminal sign */}
      <rect x="610" y="256" width="380" height="58" rx="10" fill="#070d20" stroke="#ff7a14" strokeWidth="3" />
      <text x="800" y="294" textAnchor="middle" fill="#f7efdc" fontSize="28" letterSpacing="4" style={{ fontFamily: 'var(--font-display)' }}>
        SPORTIFY • CHENNAI
      </text>
      {/* Polished platform floor */}
      <rect x="0" y="384" width="1600" height="76" fill="#18203a" />
      <rect x="0" y="384" width="1600" height="5" fill="#f5b82e" opacity="0.85" />
    </svg>
  );
}

const tileSvg: React.CSSProperties = {
  width: 1600,
  height: 460,
  display: 'block',
  overflow: 'visible',
};
