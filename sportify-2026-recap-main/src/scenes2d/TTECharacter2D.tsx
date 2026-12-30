export type TTEPose =
  | 'walk'
  | 'walkIn'
  | 'greet'
  | 'askTicket'
  | 'laughNo'
  | 'salute'
  | 'saluteYes';

export interface TTECharacter2DProps {
  pose: TTEPose;
  facing?: 'left' | 'right';
}

/**
 * Dignified, articulated 2D Indian Railways Chief Ticket Examiner (TTE).
 * Dark navy double-breasted coat with brass buttons & collar badge, leather pouch,
 * clipboard, crisp peaked cap with sheen, neat mustache & glasses, and warm rim highlight.
 */
export function TTECharacter2D({ pose, facing = 'left' }: TTECharacter2DProps) {
  const flip = facing === 'left' ? -1 : 1;
  const isWalk = pose === 'walk' || pose === 'walkIn';
  const isAsk = pose === 'askTicket' || pose === 'greet';
  const isSalute = pose === 'salute' || pose === 'saluteYes';
  const isLaugh = pose === 'laughNo';

  const anim = isWalk
    ? 'charWalkBob 0.55s ease-in-out infinite'
    : isLaugh
    ? 'tteLaughShake 0.42s ease-in-out infinite'
    : 'charIdleBreath 2.9s ease-in-out infinite';

  return (
    <div
      className="char-tte-size"
      style={{
        transform: `scaleX(${flip})`,
        transformOrigin: '50% 100%',
        animation: anim,
        willChange: 'transform',
      }}
    >
      <svg viewBox="0 0 96 158" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
        <defs>
          <linearGradient id="tte-coat" x1="0" y1="0" x2="1" y2="0.15">
            <stop offset="0%" stopColor="#101829" />
            <stop offset="68%" stopColor="#1c2944" />
            <stop offset="100%" stopColor="#2f436b" />
          </linearGradient>
          <linearGradient id="tte-skin" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#bc845e" />
            <stop offset="68%" stopColor="#dca379" />
            <stop offset="100%" stopColor="#f0bd95" />
          </linearGradient>
          <linearGradient id="tte-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff0a6" />
            <stop offset="55%" stopColor="#f0be4d" />
            <stop offset="100%" stopColor="#b88424" />
          </linearGradient>
        </defs>

        {/* Soft pulsing elliptical AO contact shadow directly beneath both feet */}
        <g style={{ transformOrigin: '48px 153px', animation: isWalk ? 'shadowWalkPulse 0.55s ease-in-out infinite' : undefined }}>
          <ellipse cx="48" cy="153" rx="25" ry="5.5" fill="rgba(0,0,0,0.45)" />
          <ellipse cx="40" cy="152" rx="11" ry="3" fill="rgba(0,0,0,0.62)" />
          <ellipse cx="56" cy="152" rx="11.5" ry="3" fill="rgba(0,0,0,0.64)" />
        </g>

        {/* Back leg */}
        <g style={{ transformOrigin: '43px 96px', animation: isWalk ? 'charLegSwingB 0.55s ease-in-out infinite' : 'none' }}>
          <path d="M39 96 L35 140 L45 141 L49 96 Z" fill="#141b2c" />
          <path d="M33 140 H49 C52 140 53 146 50 148 H33 Z" fill="#11131a" />
        </g>

        {/* Front leg */}
        <g style={{ transformOrigin: '51px 96px', animation: isWalk ? 'charLegSwingA 0.55s ease-in-out infinite' : 'none' }}>
          <path d="M45 96 L51 140 L62 139 L56 96 Z" fill="#1f2942" />
          <line x1="56" y1="96" x2="61.5" y2="139" stroke="#ffd28a" strokeWidth="1" opacity="0.42" />
          <path d="M49 140 H66 C69 140 70 146 67 148 H49 Z" fill="#181c26" />
          <path d="M56 141 H65" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        </g>

        {/* Back arm holding wooden clipboard */}
        <g
          style={{
            transformOrigin: '39px 56px',
            animation: isLaugh ? 'tteClipWave 0.44s ease-in-out infinite' : 'none',
          }}
        >
          <path d="M38 55 L29 84 L36 87 L45 59 Z" fill="#141e33" />
          <circle cx="31" cy="86" r="4.3" fill="#c78d66" />
          <g transform="rotate(-12 26 84)">
            <rect x="18" y="72" width="16" height="22" rx="2.2" fill="#8b5a2b" stroke="#2c190b" strokeWidth="1.2" />
            <rect x="20.5" y="75.5" width="11" height="15" rx="1" fill="#f7efdc" />
            <line x1="22.5" y1="79" x2="29.5" y2="79" stroke="#6c5234" strokeWidth="1" />
            <line x1="22.5" y1="83" x2="28" y2="83" stroke="#6c5234" strokeWidth="1" />
          </g>
        </g>

        {/* Double-breasted dark navy railway coat */}
        <path
          d="M31 50 Q48 44 65 50 L62 100 Q48 104 34 100 Z"
          fill="url(#tte-coat)"
          stroke="#0b1120"
          strokeWidth="1.5"
        />
        <line x1="65" y1="50" x2="62" y2="100" stroke="#ffe5ad" strokeWidth="1.85" opacity="0.76" />

        {/* Leather ticket pouch on hip */}
        <rect x="31" y="84" width="12" height="13" rx="2.2" fill="#4f2c1b" stroke="#24120a" strokeWidth="1.1" />
        <rect x="31" y="84" width="12" height="4.5" rx="1.2" fill="#6b3d26" />
        <circle cx="37" cy="88.5" r="1.2" fill="url(#tte-gold)" />

        {/* Crisp white shirt V + maroon tie + lapels */}
        <polygon points="43,48 54,48 48.5,64" fill="#f6f2e8" />
        <polygon points="47,48 50,48 50.6,62 48.5,66 46.4,62" fill="#9c2a2a" />
        <polygon points="39,48 43,48 48.5,64 41,60" fill="#131c30" />
        <polygon points="58,48 54,48 48.5,64 56,60" fill="#233354" />

        {/* Brass collar badges, buttons & chest nameplate */}
        <rect x="39" y="51" width="3.6" height="2" rx="0.5" fill="url(#tte-gold)" />
        <rect x="54.4" y="51" width="3.6" height="2" rx="0.5" fill="url(#tte-gold)" />
        {[66, 75, 84].map((y) => (
          <g key={y} fill="url(#tte-gold)">
            <circle cx="43.5" cy={y} r="1.7" />
            <circle cx="53.5" cy={y} r="1.7" />
          </g>
        ))}
        <rect x="53" y="57.5" width="8.5" height="3.2" rx="0.7" fill="url(#tte-gold)" />

        {/* Neck */}
        <rect x="43" y="37" width="9.5" height="12" rx="3" fill="url(#tte-skin)" />

        {/* Dignified head, glasses, classic mustache & peaked Indian Railways cap */}
        <g
          style={{
            transformOrigin: '48px 36px',
            animation: isLaugh ? 'tteHeadLaugh 0.42s ease-in-out infinite' : 'none',
          }}
        >
          <path d="M35 26 C35 15, 61 15, 61 27 C61 36, 55 41, 48 41 C41 41, 35 36, 35 26 Z" fill="url(#tte-skin)" />
          {/* Full glasses frame with BOTH lenses, bridge, temple arm, two eyes, pupils & eyebrows */}
          <g>
            {/* Expressive eyebrows */}
            <path d="M40.2 22.8 Q43.5 21.3 46.6 22.7" fill="none" stroke="#1e1a22" strokeWidth="1.25" strokeLinecap="round" />
            <path d="M50.2 22.6 Q53.6 21.2 57.2 22.7" fill="none" stroke="#1e1a22" strokeWidth="1.25" strokeLinecap="round" />

            {/* Left eye (slightly narrower in 3/4 view) + lens */}
            <ellipse cx="43.6" cy="26.7" rx="2.6" ry="2.0" fill="#fbf8f2" />
            <ellipse cx="44.2" cy="26.7" rx="1.45" ry="1.8" fill="#17141f" />
            <circle cx="44.7" cy="26.0" r="0.55" fill="#ffffff" />
            <rect x="39.8" y="24.0" width="7.8" height="5.4" rx="1.6" fill="rgba(220,242,255,0.16)" stroke="#232838" strokeWidth="1.2" />

            {/* Right eye + lens */}
            <ellipse cx="53.8" cy="26.7" rx="2.8" ry="2.1" fill="#fbf8f2" />
            <ellipse cx="54.2" cy="26.7" rx="1.55" ry="1.9" fill="#17141f" />
            <circle cx="54.7" cy="26.0" r="0.58" fill="#ffffff" />
            <rect x="49.7" y="24.0" width="8.6" height="5.4" rx="1.6" fill="rgba(220,242,255,0.16)" stroke="#232838" strokeWidth="1.2" />

            {/* Nose bridge & side temple arm */}
            <line x1="47.6" y1="26.4" x2="49.7" y2="26.4" stroke="#232838" strokeWidth="1.2" />
            <line x1="39.8" y1="25.8" x2="35.6" y2="25.2" stroke="#232838" strokeWidth="1.15" />
          </g>
          {/* Classic neat mustache */}
          <path d="M47 32.5 Q52 29.8 58 33.2 Q53 34.8 48 33.6 Z" fill="#1e1a22" />
          {/* Expressive mouth */}
          {isLaugh || isSalute ? (
            <path d="M48 36 Q53 39.6 57.5 35.4" fill="none" stroke="#663924" strokeWidth="1.6" strokeLinecap="round" />
          ) : (
            <path d="M49 36.2 Q52.5 37.4 56 35.8" fill="none" stroke="#663924" strokeWidth="1.4" strokeLinecap="round" />
          )}

          {/* Crisp peaked railway cap with gold band & glossy visor sheen */}
          <path d="M32 20 L63 20 L59.5 8 Q47.5 4 36 8 Z" fill="#141e35" stroke="#0b1020" strokeWidth="1.1" />
          <path d="M52 6 Q58 8 61.5 18" fill="none" stroke="#ffe6ad" strokeWidth="1.35" opacity="0.68" />
          <rect x="33" y="16.8" width="29.5" height="3.6" fill="url(#tte-gold)" />
          <path d="M32 20 H69 L65.5 23.2 H32 Z" fill="#0d111a" />
          <line x1="42" y1="21.4" x2="62" y2="21.4" stroke="rgba(255,255,255,0.28)" strokeWidth="0.9" />
          <circle cx="48.5" cy="12" r="2.9" fill="url(#tte-gold)" />
        </g>

        {/* Expressive front arm per pose */}
        {isSalute ? (
          <g>
            <path d="M56 53 L73 48 L67 21 L59 23 L63 43 L52 48 Z" fill="#213152" stroke="#0c1220" strokeWidth="1.1" />
            <line x1="73" y1="48" x2="67" y2="21" stroke="#ffd894" strokeWidth="1.2" opacity="0.55" />
            <circle cx="62" cy="21" r="4.1" fill="url(#tte-skin)" />
          </g>
        ) : isAsk ? (
          <g>
            <path d="M54 53 L78 58 L76 66 L52 60 Z" fill="#213152" />
            <line x1="54" y1="53" x2="78" y2="58" stroke="#ffd894" strokeWidth="1.1" opacity="0.5" />
            <circle cx="78" cy="61.5" r="4.4" fill="url(#tte-skin)" />
          </g>
        ) : isLaugh ? (
          <g style={{ transformOrigin: '54px 54px', animation: 'tteWaveNo 0.42s ease-in-out infinite' }}>
            <path d="M54 54 L72 41 L75 47 L56 60 Z" fill="#213152" />
            <circle cx="74" cy="44" r="4.3" fill="url(#tte-skin)" />
          </g>
        ) : (
          <g style={{ transformOrigin: '54px 54px', animation: isWalk ? 'charArmSwingB 0.55s ease-in-out infinite' : 'none' }}>
            <path d="M54 53 L61 84 L54 87 L48 56 Z" fill="#213152" />
            <line x1="54" y1="53" x2="61" y2="84" stroke="#ffd894" strokeWidth="1.1" opacity="0.48" />
            <circle cx="58" cy="86" r="4.3" fill="url(#tte-skin)" />
          </g>
        )}
      </svg>
    </div>
  );
}
