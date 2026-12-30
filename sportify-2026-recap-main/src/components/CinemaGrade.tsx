import { memo } from 'react';

export type CinemaMood =
  | 'dawn'
  | 'coastal'
  | 'monsoon'
  | 'golden'
  | 'alpine'
  | 'twilight'
  | 'night';

const SPLIT_TONES: Record<CinemaMood, { grad: string; opacity: number }> = {
  dawn: {
    grad: 'linear-gradient(180deg, rgba(255, 198, 120, 0.36) 0%, rgba(164, 112, 138, 0.12) 52%, rgba(56, 26, 82, 0.38) 100%)',
    opacity: 0.18,
  },
  coastal: {
    grad: 'linear-gradient(180deg, rgba(255, 224, 168, 0.28) 0%, rgba(72, 186, 206, 0.12) 54%, rgba(10, 56, 78, 0.34) 100%)',
    opacity: 0.16,
  },
  monsoon: {
    grad: 'linear-gradient(180deg, rgba(212, 228, 240, 0.28) 0%, rgba(72, 122, 138, 0.14) 50%, rgba(8, 42, 50, 0.38) 100%)',
    opacity: 0.18,
  },
  golden: {
    grad: 'linear-gradient(180deg, rgba(255, 208, 118, 0.34) 0%, rgba(212, 108, 62, 0.12) 56%, rgba(52, 18, 22, 0.36) 100%)',
    opacity: 0.18,
  },
  alpine: {
    grad: 'linear-gradient(180deg, rgba(235, 248, 255, 0.26) 0%, rgba(108, 160, 202, 0.12) 54%, rgba(14, 42, 74, 0.36) 100%)',
    opacity: 0.16,
  },
  twilight: {
    grad: 'linear-gradient(180deg, rgba(255, 198, 212, 0.32) 0%, rgba(154, 96, 150, 0.12) 54%, rgba(34, 16, 56, 0.38) 100%)',
    opacity: 0.18,
  },
  night: {
    grad: 'linear-gradient(180deg, rgba(255, 206, 126, 0.22) 0%, rgba(28, 44, 88, 0.14) 48%, rgba(6, 14, 38, 0.42) 100%)',
    opacity: 0.18,
  },
};

/**
 * Rock-steady 60fps atmospheric color-grade & vignette overlay.
 * - Mounted at `zIndex: 18` BELOW question cards (`zIndex: 25`), `RouteBar`, and tickets
 *   so interactive UI text stays razor-sharp with zero grain or flicker.
 * - Removed tiled grain PNG and full-screen CSS background transitions that caused
 *   GPU tile flickering on deployed mobile & desktop browsers.
 */
export const CinemaGrade = memo(function CinemaGrade({ mood }: { mood: CinemaMood }) {
  const tone = SPLIT_TONES[mood];

  return (
    <div
      aria-hidden="true"
      className="no-print"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 18,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: tone.grad,
          opacity: tone.opacity,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse 86% 80% at 50% 48%, transparent 58%, rgba(4, 7, 16, 0.38) 100%)',
        }}
      />
    </div>
  );
});
