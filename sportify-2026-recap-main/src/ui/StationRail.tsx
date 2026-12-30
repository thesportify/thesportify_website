import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, VolumeX } from 'lucide-react';
import type { StationConfig } from '../types/journey';
import { useJourneyStore } from '../state/useJourneyStore';
import { audioEngine } from '../engine/AudioEngine';

export function StationRail({ stations }: { stations: readonly StationConfig[] }) {
  const index = useJourneyStore((s) => s.currentStationIndex);
  const phase = useJourneyStore((s) => s.phase);
  const isMuted = useJourneyStore((s) => s.isMuted);
  const toggleMute = useJourneyStore((s) => s.toggleMute);
  const station = stations[index];

  const handleToggleMute = () => {
    const next = !isMuted;
    audioEngine.unlock();
    audioEngine.setMuted(next);
    toggleMute();
  };

  if (!station) return null;

  return (
    <header
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 20,
        padding: 'max(10px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) 12px max(14px, env(safe-area-inset-left))',
        background: 'linear-gradient(180deg, rgba(5,8,22,0.88) 0%, rgba(5,8,22,0.52) 65%, rgba(5,8,22,0) 100%)',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          maxWidth: 1180,
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) auto',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div style={{ minWidth: 0 }}>
          {/* JAN -> DEC progress rail */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'clamp(4px, 1vw, 10px)',
              marginBottom: 8,
              overflow: 'hidden',
            }}
          >
            {stations.map((st, i) => {
              const active = i === index;
              const visited = i < index;
              return (
                <div
                  key={st.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 3,
                    flex: active ? '0 0 auto' : '1 1 0',
                    minWidth: 0,
                  }}
                >
                  <div
                    style={{
                      width: active ? 12 : 7,
                      height: active ? 12 : 7,
                      borderRadius: '50%',
                      background: active ? '#ff7a14' : visited ? '#f7efdc' : 'rgba(247,239,220,0.28)',
                      boxShadow: active ? '0 0 12px rgba(255,122,20,0.9)' : 'none',
                      transition: 'all 0.35s ease',
                    }}
                  />
                  <span
                    className="font-mono"
                    style={{
                      fontSize: 'clamp(8px, 1.1vw, 10px)',
                      color: active ? '#ffb46b' : visited ? 'rgba(247,239,220,0.72)' : 'rgba(247,239,220,0.34)',
                      letterSpacing: '0.04em',
                      display: active || i % 2 === 0 || i === stations.length - 1 ? 'block' : 'none',
                    }}
                  >
                    {st.month}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Station Title / Location */}
          <AnimatePresence mode="wait">
            <motion.div
              key={station.id}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.45 }}
              style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '4px 12px' }}
            >
              <span
                className="font-display"
                style={{ fontSize: 'clamp(20px, 3vw, 28px)', color: '#f7efdc', lineHeight: 1 }}
              >
                {String(station.id).padStart(2, '0')} • {station.title}
              </span>
              <span style={{ fontSize: 'clamp(13px, 1.8vw, 16px)', color: 'rgba(247,239,220,0.68)' }}>
                {station.location}
              </span>
              {phase === 'transit' && (
                <span
                  style={{
                    fontSize: 13,
                    padding: '2px 9px',
                    borderRadius: 999,
                    background: 'rgba(255,122,20,0.18)',
                    border: '1px solid rgba(255,122,20,0.45)',
                    color: '#ffc68c',
                  }}
                >
                  {station.highlight}
                </span>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Mute Toggle */}
        <button
          type="button"
          onClick={handleToggleMute}
          aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
          aria-pressed={!isMuted}
          style={{
            pointerEvents: 'auto',
            width: 42,
            height: 42,
            borderRadius: '50%',
            border: '1px solid rgba(247,239,220,0.32)',
            background: 'rgba(8,12,26,0.72)',
            backdropFilter: 'blur(10px)',
            color: '#f7efdc',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </div>
    </header>
  );
}
