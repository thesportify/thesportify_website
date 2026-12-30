import type { Gender } from '../types/journey';

export type PlayerPose = 'idle' | 'walk' | 'showTicket' | 'holdTicket' | 'enterTrain';

export interface PlayerCharacter2DProps {
  gender?: Gender;
  pose: PlayerPose;
  facing?: 'right' | 'left';
  ticketBg?: string;
  ticketAccent?: string;
}

/**
 * Grounded anime / indie-rail-game articulated 2D Player Character.
 * Proper ~1:5.5 proportions, 2-tone clothing shadows, warm platform rim highlight,
 * travel backpack, sneakers, and distinct styled hair for male / female / neutral.
 * Supports: `idle`, `walk`, `showTicket` (`holdTicket` alias), and `enterTrain`.
 */
export function PlayerCharacter2D({
  gender = 'prefer-not-to-say',
  pose,
  facing = 'right',
  ticketBg = '#f7efd8',
  ticketAccent = '#E85D04',
}: PlayerCharacter2DProps) {
  const isFemale = gender === 'female';
  const flip = facing === 'left' ? -1 : 1;
  const showingTicket = pose === 'showTicket' || pose === 'holdTicket';
  const walking = pose === 'walk' || pose === 'enterTrain';

  return (
    <div
      className="char-player-size"
      style={{
        transform: `scaleX(${flip})${pose === 'enterTrain' ? ' scale(0.92)' : ''}`,
        transformOrigin: '50% 100%',
        transition: 'transform 420ms ease',
        animation: walking
          ? 'charWalkBob 0.52s ease-in-out infinite'
          : 'charIdleBreath 2.7s ease-in-out infinite',
        willChange: 'transform',
      }}
    >
      <svg viewBox="0 0 92 152" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
        <defs>
          <linearGradient id="pc-jacket" x1="0" y1="0" x2="1" y2="0.2">
            <stop offset="0%" stopColor="#131c2f" />
            <stop offset="68%" stopColor="#1f2d49" />
            <stop offset="100%" stopColor="#354b73" />
          </linearGradient>
          <linearGradient id="pc-saffron" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#b84404" />
            <stop offset="72%" stopColor="#e85d04" />
            <stop offset="100%" stopColor="#ff944d" />
          </linearGradient>
          <linearGradient id="pc-skin" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#c78f69" />
            <stop offset="68%" stopColor="#e4b08b" />
            <stop offset="100%" stopColor="#f5c9a4" />
          </linearGradient>
          <linearGradient id="pc-pants" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1a2130" />
            <stop offset="75%" stopColor="#2c374d" />
            <stop offset="100%" stopColor="#435473" />
          </linearGradient>
        </defs>

        {/* Soft pulsing elliptical AO contact shadow directly beneath both feet */}
        <g style={{ transformOrigin: '46px 147px', animation: walking ? 'shadowWalkPulse 0.52s ease-in-out infinite' : undefined }}>
          <ellipse cx="46" cy="147" rx="22" ry="5" fill="rgba(0,0,0,0.44)" />
          <ellipse cx="38" cy="146" rx="10" ry="2.8" fill="rgba(0,0,0,0.6)" />
          <ellipse cx="54" cy="146" rx="11" ry="2.8" fill="rgba(0,0,0,0.62)" />
        </g>

        {/* Travel backpack behind shoulder */}
        <g transform={walking ? 'translate(0, -1)' : undefined}>
          <path d="M22 50 Q16 52 16 62 L17 85 Q17 92 25 92 L35 90 L34 49 Z" fill="#182235" stroke="#0c1220" strokeWidth="1.4" />
          <path d="M18 64 H32" stroke="#e85d04" strokeWidth="2.5" />
          <rect x="20" y="72" width="10" height="12" rx="2" fill="#253450" />
        </g>

        {/* Back leg (upper + lower articulated look + sneaker) */}
        <g style={{ transformOrigin: '42px 92px', animation: walking ? 'charLegSwingB 0.52s ease-in-out infinite' : 'none' }}>
          <path d="M39 92 L35 132 L45 133 L49 92 Z" fill="#1d2436" />
          <path d="M33 132 H49 C52 132 54 138 51 141 H33 Z" fill="#e6dfd0" />
          <rect x="33" y="138" width="18" height="3.2" rx="1" fill="#e85d04" />
          <line x1="33" y1="136.5" x2="51" y2="136.5" stroke="#181f2e" strokeWidth="1" />
        </g>

        {/* Front leg with warm rim edge */}
        <g style={{ transformOrigin: '50px 92px', animation: walking ? 'charLegSwingA 0.52s ease-in-out infinite' : 'none' }}>
          <path d="M44 92 L49 132 L59 131 L54 92 Z" fill="url(#pc-pants)" />
          <line x1="54" y1="92" x2="58.5" y2="131" stroke="#ffd294" strokeWidth="1.1" opacity="0.48" />
          <path d="M47 131 H65 C68 131 69 138 66 141 H47 Z" fill="#f7f2e4" />
          <rect x="47" y="138" width="19" height="3.2" rx="1" fill="#e85d04" />
          <path d="M56 131 L60 135" stroke="#222a3d" strokeWidth="1.2" />
        </g>

        {/* Back arm */}
        <g style={{ transformOrigin: '39px 53px', animation: walking ? 'charArmSwingA 0.52s ease-in-out infinite' : 'none' }}>
          <path d="M37 51 L29 82 L36 85 L44 55 Z" fill="#b44204" />
          <circle cx="32" cy="85" r="4.3" fill="#cb936e" />
        </g>

        {/* Layered athletic varsity jacket torso */}
        <path
          d={
            isFemale
              ? 'M33 49 Q46 44 59 49 L55 74 L58 94 Q46 98 34 94 L37 74 Z'
              : 'M31 48 Q46 43 61 48 L59 95 Q46 99 33 95 Z'
          }
          fill="url(#pc-jacket)"
          stroke="#0c1220"
          strokeWidth="1.4"
        />
        {/* Inner hoodie tee V & trim */}
        <path d="M41 47 L51 47 L48 64 L44 64 Z" fill="#f5eedb" />
        {/* Saffron varsity shoulder panel + rim highlight */}
        <path d="M33 48 L41 48 L40 94 L34 93 Z" fill="url(#pc-saffron)" />
        <path d="M52 48 L59 48 L57 94 L51 94 Z" fill="url(#pc-saffron)" opacity="0.92" />
        <path d="M59.5 48 L57.5 94" stroke="#ffe5ad" strokeWidth="1.9" opacity="0.82" />
        {/* Varsity ribbed collar & waist hem */}
        <rect x="40" y="45" width="12" height="5" rx="2.5" fill="#f7efdc" />
        <rect x="33" y="91" width="26" height="4.5" rx="1.5" fill="#f5eedb" opacity="0.88" />
        {/* Backpack strap over chest */}
        <path d="M37 48 Q40 66 37 82" fill="none" stroke="#0d1322" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />

        {/* Neck + soft chin shadow */}
        <rect x="42" y="36" width="8.5" height="12" rx="3" fill="url(#pc-skin)" />
        <ellipse cx="46.2" cy="39.5" rx="4.2" ry="2" fill="rgba(120,66,42,0.28)" />

        {/* Grounded anime head & expressive hair */}
        <g transform={pose === 'enterTrain' ? 'translate(1, 0) rotate(2 46 25)' : undefined}>
          {isFemale && (
            <path
              d="M32 23 Q20 26 19 49 Q26 48 31 38 Q34 32 36 28 Z"
              fill="#191522"
            />
          )}
          <path
            d="M34 25 C34 14, 58 14, 58 26 C58 34, 53 39, 46 39 C39 39, 34 34, 34 25 Z"
            fill="url(#pc-skin)"
          />
          {/* Subtle blush/warm cheek */}
          <ellipse cx="51" cy="30" rx="2.6" ry="1.3" fill="#e5876e" opacity="0.28" />
          {/* Styled Hair Cap */}
          <path
            d={
              isFemale
                ? 'M32 26 C31 11, 59 9, 60 22 C56 17, 46 16, 40 20 C36 22, 34 25, 32 26 Z'
                : 'M33 24 C32 10, 60 8, 61 20 C56 15, 45 14, 39 18 C36 20, 34 22, 33 24 Z'
            }
            fill="#171420"
          />
          {/* Warm overhead lamp hair rim light */}
          <path
            d="M42 12 C50 10, 58 14, 60 20"
            fill="none"
            stroke="#ffe6ad"
            strokeWidth="1.75"
            opacity="0.78"
          />
          {/* Crisp brow, expressive eye & gentle smile */}
          <path d="M49 21.5 Q52.5 20.5 55 21.5" fill="none" stroke="#1e1722" strokeWidth="1.2" strokeLinecap="round" />
          <ellipse cx="52.2" cy="25.2" rx="1.6" ry="2.2" fill="#171420" />
          <circle cx="52.8" cy="24.5" r="0.6" fill="#ffffff" />
          <path d="M49.5 32.5 Q53 34.5 55.8 31.8" fill="none" stroke="#854b32" strokeWidth="1.4" strokeLinecap="round" />
        </g>

        {/* Front arm: idle/walk OR presenting customized ticket */}
        {showingTicket ? (
          <g style={{ transformOrigin: '52px 52px', animation: 'charTicketLift 1.8s ease-in-out infinite' }}>
            <path d="M51 50 L74 41 L77 48 L53 58 Z" fill="url(#pc-saffron)" />
            <circle cx="76" cy="44" r="4.4" fill="url(#pc-skin)" />
            <g transform="translate(70, 22) rotate(-12)">
              <rect x="0" y="0" width="28" height="19" rx="2.8" fill={ticketBg} stroke={ticketAccent} strokeWidth="2.1" />
              <rect x="0" y="0" width="28" height="5" rx="1.5" fill={ticketAccent} />
              <line x1="4" y1="9.5" x2="22" y2="9.5" stroke={ticketAccent} strokeWidth="1.3" opacity="0.72" />
              <line x1="4" y1="13.5" x2="16" y2="13.5" stroke={ticketAccent} strokeWidth="1.2" opacity="0.52" />
            </g>
          </g>
        ) : (
          <g style={{ transformOrigin: '52px 52px', animation: walking ? 'charArmSwingB 0.52s ease-in-out infinite' : 'none' }}>
            <path d="M51 50 L59 82 L52 84 L44 55 Z" fill="url(#pc-saffron)" />
            <line x1="51" y1="50" x2="59" y2="82" stroke="#ffd89a" strokeWidth="1.15" opacity="0.58" />
            <circle cx="56" cy="85" r="4.3" fill="url(#pc-skin)" />
          </g>
        )}
      </svg>
    </div>
  );
}
