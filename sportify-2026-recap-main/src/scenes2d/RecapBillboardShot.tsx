import type { Station2DConfig } from '../types/scene2d';

/**
 * Shot 3 — Passenger Window POV / 2026 Recap Billboard Pass.
 * Authentic rounded Vande Bharat interior window frame looking out at the passing sky/horizon
 * as a large illuminated trackside `2026 RECAP BILLBOARD` glides smoothly past.
 */
export function RecapBillboardShot({ station }: { station: Station2DConfig }) {
  const { sky } = station;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 3,
        overflow: 'hidden',
        background: `linear-gradient(180deg, ${sky.top} 0%, ${sky.mid} 56%, ${sky.bottom} 100%)`,
      }}
    >
      {/* Distant horizon scrolling softly outside window */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: '44%',
          background: `linear-gradient(180deg, transparent 0%, ${sky.horizonFill} 35%, ${sky.groundFill} 100%)`,
        }}
      />

      {/* Large illuminated trackside 2026 Recap Billboard gliding across cleanly */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
          padding: '0 24px',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 'min(760px, 88vw)',
            transform: 'perspective(1100px) rotateY(-4deg)',
            animation: 'billboardGlide 3.2s cubic-bezier(0.22, 1, 0.36, 1) forwards',
          }}
        >
          {/* Steel billboard gantry legs plunging toward track bed */}
          <div style={{ position: 'absolute', left: '16%', top: '98%', width: 16, height: '42vh', background: '#141926' }} />
          <div style={{ position: 'absolute', right: '16%', top: '98%', width: 16, height: '42vh', background: '#141926' }} />

          {/* Glowing overhead billboard lamps */}
          <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: -4 }}>
            {[0, 1, 2].map((k) => (
              <div
                key={k}
                style={{
                  width: 34,
                  height: 10,
                  borderRadius: 4,
                  background: '#ffe6ab',
                  boxShadow: '0 10px 36px 12px rgba(255, 214, 130, 0.45)',
                }}
              />
            ))}
          </div>

          {/* Diegetic dark steel LED billboard frame */}
          <div
            style={{
              background: '#080e20',
              border: '4px solid #c89a4c',
              borderRadius: 12,
              padding: 'clamp(22px, 4vw, 38px) clamp(20px, 4vw, 44px)',
              boxShadow: '0 24px 60px rgba(0,0,0,0.68), 0 0 0 6px #151b2b',
              textAlign: 'center',
            }}
          >
            <div
              className="font-mono"
              style={{
                fontSize: 'clamp(11px, 1.5vw, 13px)',
                letterSpacing: '0.28em',
                color: '#ffb46b',
                marginBottom: 8,
              }}
            >
              {station.fullMonth} 2026 • SPORTIFY RECAP
            </div>
            <div
              className="font-display"
              style={{
                fontSize: 'clamp(34px, 7vw, 68px)',
                lineHeight: 0.96,
                color: '#f7efdc',
                letterSpacing: '0.05em',
                marginBottom: 14,
                textShadow: '0 0 26px rgba(255, 180, 96, 0.35)',
              }}
            >
              {station.recapStat}
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                color: 'rgba(247,239,220,0.88)',
                fontSize: 'clamp(16px, 2.2vw, 22px)',
              }}
            >
              {station.achievements.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Authentic rounded Vande Bharat Passenger Window Frame Vignette */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          boxShadow: 'inset 0 0 0 clamp(22px, 4vw, 56px) #161a24, inset 0 0 90px rgba(0,0,0,0.72)',
          borderRadius: 0,
        }}
      />
      {/* Inner curved bezel */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 'clamp(18px, 3.6vw, 48px)',
          borderRadius: 'clamp(28px, 5vw, 58px)',
          border: '6px solid #2b313e',
          boxShadow: 'inset 0 0 0 2px rgba(255,220,165,0.22)',
          pointerEvents: 'none',
        }}
      />
      {/* Subtle diagonal glass sheen */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background:
            'linear-gradient(122deg, transparent 22%, rgba(255,255,255,0.06) 34%, rgba(255,255,255,0.015) 42%, transparent 56%)',
        }}
      />
      {/* Tiny seat sill / window ledge reflection */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 'clamp(28px, 5vh, 52px)',
          background: 'linear-gradient(180deg, #272d3a 0%, #11151f 100%)',
          borderTop: '2px solid rgba(255,140,60,0.38)',
        }}
      />
    </div>
  );
}
