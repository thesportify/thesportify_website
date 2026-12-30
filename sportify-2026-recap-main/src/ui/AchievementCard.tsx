import { AnimatePresence, motion } from 'framer-motion';
import { Award } from 'lucide-react';
import type { Station2DConfig } from '../types/scene2d';
import { useJourneyStore } from '../state/useJourneyStore';

export function AchievementCard({ stations }: { stations: readonly Station2DConfig[] }) {
  const phase = useJourneyStore((s) => s.phase);
  const index = useJourneyStore((s) => s.currentStationIndex);
  const slowMoDone = useJourneyStore((s) => s.slowMoDone);
  const station = stations[index];

  // Show strictly during pure-cinema transit (never during question stops, tunnel wipe, landing, or climax)
  const visible = phase === 'transit' && !slowMoDone && Boolean(station?.achievements?.length);

  return (
    <AnimatePresence>
      {visible && station && (
        <motion.aside
          key={`ach-${station.id}`}
          initial={{ opacity: 0, x: -24, y: 10 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          exit={{ opacity: 0, x: -16, y: 6 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          aria-live="polite"
          style={{
            position: 'fixed',
            left: 'max(16px, env(safe-area-inset-left))',
            top: 'max(98px, env(safe-area-inset-top))',
            zIndex: 20,
            maxWidth: 'min(410px, calc(100vw - 32px))',
            pointerEvents: 'none',
            background: 'rgba(6, 10, 24, 0.64)',
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
            border: '1px solid rgba(247, 239, 220, 0.2)',
            borderLeft: '3px solid #ff6b1a',
            borderRadius: 14,
            padding: '12px 16px',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.42)',
          }}
        >
          <div
            className="font-mono"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              fontSize: 10,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: '#ffb46b',
              marginBottom: 6,
            }}
          >
            <Award size={13} color="#ff6b1a" />
            <span>
              {station.month} 2026 • {station.prompts.length === 0 ? 'Scenic Breather' : 'Milestone'}
            </span>
          </div>

          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {station.achievements.map((line, i) => (
              <motion.li
                key={line}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.16 + i * 0.2, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  fontSize: 'clamp(15px, 2vw, 18px)',
                  lineHeight: 1.28,
                  color: '#f7efdc',
                  fontWeight: 500,
                }}
              >
                {line}
              </motion.li>
            ))}
          </ul>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
