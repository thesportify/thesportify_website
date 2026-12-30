import { useState } from 'react';
import { Maximize2, RotateCw, Smartphone, X } from 'lucide-react';
import { useFullscreenRotate } from '../hooks/useFullscreenRotate';

/**
 * Mobile portrait rotation prompt showing a BIG unmistakable animated
 * "Rotate Your Phone" icon when a phone is held vertically.
 * One-tap `Rotate & Fullscreen` expands fullscreen + locks landscape;
 * `Continue in Portrait` lets users proceed if rotation lock is stuck on.
 */
export function RotatePhoneGate({ isSavedPassOpen = false }: { isSavedPassOpen?: boolean }) {
  const { isFullscreen, isPortrait, isTouchMobile, hint, toggleFullscreenRotate, dismissHint } =
    useFullscreenRotate();
  const [dismissed, setDismissed] = useState(false);

  // Never show while looking at the vertical-friendly saved boarding pass unless a hint fired
  const showOverlay = isTouchMobile && isPortrait && !dismissed && !isFullscreen && !isSavedPassOpen;
  const showHint = Boolean(hint);

  if (!showOverlay && !showHint) return null;

  return (
    <>
      {showOverlay && (
        <div
          className="no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Rotate your phone"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 92,
            background: 'radial-gradient(circle at 50% 40%, rgba(16, 26, 48, 0.96) 0%, rgba(5, 8, 18, 0.98) 100%)',
            color: '#f8fafc',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '28px 24px',
            textAlign: 'center',
            gap: 18,
          }}
        >
          {/* BIG animated Rotate-Your-Phone icon */}
          <div
            style={{
              position: 'relative',
              width: 118,
              height: 118,
              borderRadius: 28,
              border: '3px solid rgba(255, 148, 77, 0.78)',
              background: 'linear-gradient(145deg, rgba(232, 93, 4, 0.24) 0%, rgba(15, 23, 42, 0.72) 100%)',
              boxShadow: '0 0 42px rgba(255, 132, 42, 0.28), inset 0 0 18px rgba(255, 180, 96, 0.14)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                display: 'grid',
                placeItems: 'center',
                animation: 'rotatePhoneTilt 2.4s ease-in-out infinite',
              }}
            >
              <Smartphone size={64} strokeWidth={1.7} color="#fff4df" />
            </div>
            <div
              style={{
                position: 'absolute',
                right: -8,
                top: -8,
                width: 38,
                height: 38,
                borderRadius: '50%',
                background: '#E85D04',
                border: '2.5px solid #fff4df',
                display: 'grid',
                placeItems: 'center',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.5)',
              }}
            >
              <RotateCw size={20} color="#fff8ec" />
            </div>
          </div>

          <div style={{ maxWidth: 310 }}>
            <h2
              className="font-display"
              style={{
                margin: '0 0 6px',
                fontSize: 38,
                lineHeight: 1.02,
                letterSpacing: '0.07em',
                color: '#fff4df',
                textShadow: '0 2px 18px rgba(255, 138, 52, 0.35)',
              }}
            >
              Rotate Your Phone
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: 16.5,
                lineHeight: 1.38,
                color: 'rgba(247, 239, 220, 0.8)',
              }}
            >
              Turn your phone sideways for the full-screen cinematic Sportify Express journey.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: 'min(268px, 84vw)' }}>
            <button
              type="button"
              onClick={() => void toggleFullscreenRotate()}
              className="font-display"
              style={{
                height: 48,
                borderRadius: 8,
                border: '2px solid #f7efdc',
                background: 'linear-gradient(180deg, #ff8d30 0%, #cf5204 100%)',
                color: '#0b0e18',
                fontSize: 21,
                letterSpacing: '0.07em',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: 'pointer',
                boxShadow: '0 10px 26px rgba(232, 93, 4, 0.36)',
              }}
            >
              <Maximize2 size={18} /> Rotate &amp; Fullscreen
            </button>

            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="font-mono"
              style={{
                height: 36,
                borderRadius: 6,
                border: '1px solid rgba(255, 216, 138, 0.38)',
                background: 'transparent',
                color: 'rgba(247, 239, 220, 0.78)',
                fontSize: 11.5,
                letterSpacing: '0.08em',
                cursor: 'pointer',
              }}
            >
              Continue in Portrait Mode
            </button>
          </div>

          <p className="font-mono" style={{ margin: 0, fontSize: 11, color: 'rgba(247, 239, 220, 0.5)', maxWidth: 280 }}>
            {hint || 'If auto-rotate is off, disable rotation lock and tilt sideways.'}
          </p>
        </div>
      )}

      {showHint && !showOverlay && (
        <div
          className="no-print"
          role="status"
          style={{
            position: 'fixed',
            left: '50%',
            top: 'max(46px, calc(env(safe-area-inset-top) + 40px))',
            transform: 'translateX(-50%)',
            zIndex: 94,
            background: 'rgba(10, 16, 30, 0.94)',
            border: '1.5px solid rgba(255, 148, 77, 0.7)',
            color: '#ffd88a',
            borderRadius: 999,
            padding: '5px 12px',
            fontSize: 10.5,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            maxWidth: 'calc(100vw - 24px)',
          }}
        >
          <span className="font-mono">{hint}</span>
          <button
            type="button"
            onClick={dismissHint}
            aria-label="Dismiss hint"
            style={{ border: 0, background: 'none', color: '#ffd88a', padding: 0, cursor: 'pointer', display: 'grid' }}
          >
            <X size={13} />
          </button>
        </div>
      )}
    </>
  );
}
