import { memo } from 'react';

export interface IndianStationBoardProps {
  /** Official city / station name printed on the yellow concrete board (e.g. `HYDERABAD`, `AYODHYA`). */
  city: string;
  /** Short railway code (e.g. `HYB`, `AY`, `MAS`). */
  code: string;
  /** Optional mean sea level text (e.g. `542m MSL`). */
  msl?: string;
  /** Horizontal anchor on platform (`left` keeps board visible right beside the stopped train). */
  side?: 'left' | 'right';
}

const CITY_MSL: Record<string, string> = {
  HYB: '542m',
  SBC: '920m',
  BCT: '14m',
  ADI: '53m',
  JP: '431m',
  REASI: '1120m',
  NDLS: '216m',
  DDN: '640m',
  AY: '93m',
  PNBE: '53m',
  HWH: '9m',
  MAS: '7m',
};

/**
 * Authentic standalone Indian Railways yellow concrete platform nameboard
 * standing on twin pillars right beside the stopped train on Shot 4.
 * Intentionally separate from the upper month signboard so both stay crisp & iconic.
 */
export const IndianStationBoard = memo(function IndianStationBoard({
  city,
  code,
  msl,
  side = 'left',
}: IndianStationBoardProps) {
  const elev = msl ?? CITY_MSL[code] ?? '100m';
  const posStyle: React.CSSProperties =
    side === 'left'
      ? { left: 'max(10px, 3.2vw)' }
      : { right: 'max(10px, 3.2vw)' };

  return (
    <div
      className="ir-yellow-board"
      aria-label={`${city} railway station board`}
      style={{
        position: 'absolute',
        ...posStyle,
        bottom: 'max(112px, 18vh)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        zIndex: 6,
        pointerEvents: 'none',
      }}
    >
      {/* Classic mustard-yellow concrete trapezoid/slab signboard */}
      <div
        style={{
          background: 'linear-gradient(180deg, #ffd447 0%, #f4c430 62%, #d9a51a 100%)',
          border: '3px solid #181410',
          borderRadius: 3,
          padding: '4px 12px 3px',
          minWidth: 'clamp(96px, 14vw, 154px)',
          textAlign: 'center',
          position: 'relative',
          boxShadow: '0 8px 18px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.48), inset 0 -2px 0 rgba(0,0,0,0.18)',
        }}
      >
        {/* Top subtle railway stripe */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 3,
            right: 3,
            top: 2,
            height: 1.5,
            background: 'rgba(24,20,16,0.35)',
          }}
        />
        <div
          className="font-mono"
          style={{
            fontSize: 'clamp(7.5px, 0.9vw, 9px)',
            fontWeight: 700,
            letterSpacing: '0.16em',
            color: '#2b1e08',
            lineHeight: 1.15,
            marginTop: 1,
          }}
        >
          {code} • {elev} MSL
        </div>
        <div
          className="font-display"
          style={{
            fontSize: 'clamp(15px, 2.2vw, 22px)',
            color: '#14110e',
            letterSpacing: '0.07em',
            lineHeight: 1.04,
            whiteSpace: 'nowrap',
          }}
        >
          {city.toUpperCase()}
        </div>
        <div
          className="font-mono"
          style={{
            fontSize: 'clamp(6.8px, 0.78vw, 8px)',
            fontWeight: 700,
            letterSpacing: '0.12em',
            color: '#3c2b0e',
            lineHeight: 1.1,
            borderTop: '1px solid rgba(24,20,16,0.28)',
            marginTop: 2,
            paddingTop: 1,
          }}
        >
          INDIAN RAILWAYS
        </div>
      </div>

      {/* Twin concrete anchor pillars resting solidly on the platform floor */}
      <div
        aria-hidden="true"
        style={{
          width: '74%',
          display: 'flex',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            width: 8,
            height: 'clamp(28px, 5.2vh, 46px)',
            background: 'linear-gradient(90deg, #b8b3a8 0%, #f0ebe0 48%, #8f8a80 100%)',
            border: '1.5px solid #1e1b18',
            borderTop: 0,
          }}
        />
        <div
          style={{
            width: 8,
            height: 'clamp(28px, 5.2vh, 46px)',
            background: 'linear-gradient(90deg, #b8b3a8 0%, #f0ebe0 48%, #8f8a80 100%)',
            border: '1.5px solid #1e1b18',
            borderTop: 0,
          }}
        />
      </div>

      {/* Small ground contact shadow */}
      <div
        aria-hidden="true"
        style={{
          width: '92%',
          height: 4,
          borderRadius: '50%',
          background: 'rgba(0,0,0,0.48)',
          marginTop: -2,
        }}
      />
    </div>
  );
});
