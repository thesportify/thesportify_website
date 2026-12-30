/**
 * Tasteful minimalist 2D anime/game passenger silhouettes (Spiritfarer / Alto proportions).
 * Gently walk along the platform toward/away from the open Vande Bharat coach door.
 */
export function PassengerSilhouettes({
  mode,
}: {
  mode: 'waiting' | 'boarding' | 'offboarding';
}) {
  const figures = [
    { x: 24, delay: 0, height: 52, scarf: '#ff7a14', dir: 1 },
    { x: 38, delay: 0.4, height: 48, scarf: '#2fbf9b', dir: 1 },
    { x: 64, delay: 0.2, height: 54, scarf: '#f5b82e', dir: -1 },
    { x: 76, delay: 0.7, height: 49, scarf: '#8db4ff', dir: -1 },
  ];

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      {figures.map((f, i) => {
        const anim =
          mode === 'boarding'
            ? `silhouetteBoard${f.dir > 0 ? 'R' : 'L'} 2.4s ${f.delay}s ease-in forwards`
            : mode === 'offboarding'
              ? `silhouetteOffboard${f.dir > 0 ? 'R' : 'L'} 2.8s ${f.delay}s ease-out forwards`
              : `silhouetteBreath ${2.6 + i * 0.35}s ease-in-out infinite alternate`;
        return (
          <svg
            key={i}
            viewBox="0 0 36 80"
            style={{
              position: 'absolute',
              left: `${f.x}%`,
              bottom: 0,
              height: f.height,
              width: 'auto',
              animation: anim,
            }}
          >
            {/* Head */}
            <circle cx="18" cy="14" r="7" fill="#101522" />
            {/* Minimal scarf accent */}
            <path d="M12 22 Q18 27 24 22 L27 32 L21 30 L15 26 Z" fill={f.scarf} />
            {/* Slender coat torso */}
            <path d="M10 24 L26 24 L29 54 L7 54 Z" fill="#101522" />
            {/* Backpack / gym duffle silhouette */}
            {i % 2 === 0 && <rect x={f.dir > 0 ? 5 : 26} y="27" width="6" height="17" rx="3" fill="#232b40" />}
            {/* Legs */}
            <rect x="12" y="54" width="4.5" height="24" rx="2" fill="#0d111c" />
            <rect x="19.5" y="54" width="4.5" height="24" rx="2" fill="#0d111c" />
          </svg>
        );
      })}
    </div>
  );
}
