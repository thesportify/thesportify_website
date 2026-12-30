import type { Station2DConfig } from '../types/scene2d';
import { PassengerSilhouettes } from './PassengerSilhouettes';

/**
 * Authentic 2D Indian Railways Station Platform overlay shown during `arrival`, `slowmo`, and December finale.
 * Features riveted steel canopy arches, glowing warm pendant lamps, wooden benches,
 * waiting/boarding/offboarding passenger silhouettes, and authentic Yellow/Black or Blue/White Station Signboard!
 */
export function StationPlatform({
  station,
  visible,
  passengerMode,
}: {
  station: Station2DConfig;
  visible: boolean;
  passengerMode: 'waiting' | 'boarding' | 'offboarding';
}) {
  const isYellow = station.signStyle === 'yellow';
  const signBg = isYellow ? '#f4c430' : '#0f3b7c';
  const signText = isYellow ? '#141414' : '#f7f9fc';
  const signBorder = isYellow ? '#141414' : '#f7f9fc';

  return (
    <div
      aria-hidden={!visible}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 6,
        pointerEvents: 'none',
        opacity: visible ? 1 : 0,
        transition: 'opacity 520ms ease',
      }}
    >
      {/* Overhead steel platform canopy roof */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: '19%',
          height: 18,
          background: 'linear-gradient(180deg, #272f42 0%, #141926 100%)',
          borderBottom: '4px solid #c89a4c',
          boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
        }}
      />

      {/* Canopy pillars & warm pendant lamps */}
      {[12, 37, 63, 88].map((pct) => (
        <div
          key={pct}
          style={{
            position: 'absolute',
            left: `${pct}%`,
            top: 'calc(19% + 18px)',
            bottom: '16vh',
            width: 10,
            transform: 'translateX(-50%)',
            background: 'linear-gradient(90deg, #101522, #263046, #101522)',
          }}
        >
          {/* Warm station lantern beneath canopy */}
          <div
            style={{
              position: 'absolute',
              top: 6,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 44,
              height: 8,
              borderRadius: 4,
              background: '#ffe6ad',
              boxShadow: '0 10px 44px 16px rgba(255, 212, 128, 0.34)',
            }}
          />
        </div>
      ))}

      {/* Authentic Indian Railways Platform Signboard (Yellow/Black or Blue/White) */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 'calc(19% + 36px)',
          transform: 'translateX(-50%)',
          background: signBg,
          color: signText,
          border: `3.5px solid ${signBorder}`,
          borderRadius: 6,
          padding: '8px 24px 7px',
          minWidth: 'min(320px, 84vw)',
          textAlign: 'center',
          boxShadow: '0 12px 32px rgba(0,0,0,0.55), inset 0 0 0 2px rgba(0,0,0,0.12)',
        }}
      >
        <div
          className="font-mono"
          style={{
            fontSize: 10.5,
            fontWeight: 700,
            letterSpacing: '0.24em',
            opacity: 0.82,
          }}
        >
          {station.fullMonth} • {station.stationCode}
        </div>
        <div
          className="font-display"
          style={{
            fontSize: 'clamp(22px, 3.6vw, 32px)',
            lineHeight: 1.05,
            letterSpacing: '0.06em',
          }}
        >
          {station.platformName}
        </div>
      </div>

      {/* Platform passenger silhouettes (positioned right along the rail deck!) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 'max(106px, 18vh)',
          height: 68,
        }}
      >
        <PassengerSilhouettes mode={passengerMode} />
      </div>
    </div>
  );
}
