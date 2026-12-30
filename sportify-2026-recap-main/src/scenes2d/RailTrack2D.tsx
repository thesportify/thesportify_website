import { memo } from 'react';

export interface RailTrack2DProps {
  /** Positioning mode: `overlay` anchors across viewport bottom; `inline` sits flush inside a tilted container. */
  mode?: 'overlay' | 'inline';
  /** CSS `bottom` value for `overlay` mode — set flush to the train wheel bottom! */
  bottom?: string;
  /** Visual variant matching bridges, platforms, or earthen ballast embankments. */
  variant?: 'ballast' | 'platform' | 'bridge';
  /** Optional scroll offset class or style for subtle motion feel. */
  moving?: boolean;
  zIndex?: number;
  className?: string;
}

/**
 * Shared crisp twin-rail steel track + concrete sleepers + ballast bed.
 * Ensures every Vande Bharat shot (Shots 1–4 across all 12 legs) sits flush on
 * continuous visible railway tracks regardless of `.vb-train-scale`.
 */
export const RailTrack2D = memo(function RailTrack2D({
  mode = 'overlay',
  bottom = 'max(102px, calc(18vh - 12px))',
  variant = 'ballast',
  moving = false,
  zIndex = 3,
  className,
}: RailTrack2DProps) {
  const railColor = variant === 'bridge' ? '#c5d6e6' : '#a8b7c6';
  const railHighlight = variant === 'bridge' ? '#edf6ff' : '#e0ebf5';
  const sleeperColor = variant === 'platform' ? '#2c292b' : variant === 'bridge' ? '#2d3744' : '#3a2d24';
  const bedBg =
    variant === 'platform'
      ? 'linear-gradient(180deg, rgba(16,18,26,0.92) 0%, rgba(10,12,18,0.98) 100%)'
      : variant === 'bridge'
      ? 'linear-gradient(180deg, #273342 0%, #151e28 100%)'
      : 'linear-gradient(180deg, #3b322b 0%, #201a16 62%, #130f0d 100%)';

  const baseStyle: React.CSSProperties =
    mode === 'overlay'
      ? {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom,
          height: variant === 'bridge' ? 14 : 20,
          pointerEvents: 'none',
          zIndex,
          overflow: 'hidden',
        }
      : {
          position: 'relative',
          width: '100%',
          height: variant === 'bridge' ? 14 : 20,
          pointerEvents: 'none',
          zIndex,
          overflow: 'hidden',
        };

  return (
    <div aria-hidden="true" className={className} style={baseStyle}>
      {/* Gravel ballast / track bed slab */}
      <div
        style={{
          position: 'absolute',
          inset: '4px 0 0 0',
          background: bedBg,
        }}
      />

      {/* Crushed stone texture flecks for embankments */}
      {variant === 'ballast' && (
        <div
          style={{
            position: 'absolute',
            inset: '6px 0 0 0',
            backgroundImage:
              'radial-gradient(rgba(195,180,162,0.16) 1px, transparent 1px), radial-gradient(rgba(0,0,0,0.28) 1px, transparent 1px)',
            backgroundSize: '12px 7px, 17px 8px',
            backgroundPosition: '0 0, 6px 3px',
          }}
        />
      )}

      {/* Repeating concrete/timber sleepers (scroll gently when train moves) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: -360,
          top: 5,
          height: 9,
          backgroundImage: `repeating-linear-gradient(90deg, ${sleeperColor} 0px, ${sleeperColor} 12px, transparent 12px, transparent 30px)`,
          animation: moving ? 'railDrift 1.15s linear infinite' : undefined,
        }}
      />

      {/* Back steel rail */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 1,
          height: 3,
          background: `linear-gradient(180deg, ${railHighlight} 0%, ${railColor} 58%, #475360 100%)`,
          boxShadow: '0 1px 0 rgba(0,0,0,0.45)',
        }}
      />

      {/* Front steel rail */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 7,
          height: 2.5,
          background: `linear-gradient(180deg, ${railHighlight} 0%, ${railColor} 65%, #37414d 100%)`,
          opacity: 0.85,
        }}
      />
    </div>
  );
});
