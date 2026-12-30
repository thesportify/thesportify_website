import { motion } from 'framer-motion';
import { Volume2 } from 'lucide-react';
import { audioEngine } from '../engine/AudioEngine';
import { useJourneyStore } from '../state/useJourneyStore';

export function EntryOverlay() {
  const startJourney = useJourneyStore((s) => s.startJourney);
  const isMuted = useJourneyStore((s) => s.isMuted);

  const handleBoard = () => {
    audioEngine.unlock();
    audioEngine.setMuted(isMuted);
    audioEngine.playHorn();
    window.setTimeout(() => audioEngine.playChime(), 550);
    startJourney();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.9, ease: 'easeInOut' } }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 30,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 'clamp(28px, 6vh, 64px) 20px clamp(32px, 7vh, 72px)',
        background:
          'linear-gradient(180deg, rgba(5,8,22,0.72) 0%, rgba(5,8,22,0.16) 42%, rgba(5,8,22,0.18) 60%, rgba(5,8,22,0.82) 100%)',
        pointerEvents: 'auto',
      }}
    >
      {/* Top branding */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25, duration: 0.9 }}
        style={{ textAlign: 'center' }}
      >
        <div
          style={{
            fontSize: 'clamp(12px, 1.8vw, 15px)',
            letterSpacing: '0.32em',
            textTransform: 'uppercase',
            color: '#ffb46b',
            fontWeight: 600,
            marginBottom: 8,
          }}
        >
          Sportify • IIT Madras BS
        </div>
        <h1
          className="font-display sportify-text-glow"
          style={{
            margin: 0,
            fontSize: 'clamp(44px, 10vw, 108px)',
            lineHeight: 0.88,
            color: '#f7efdc',
            letterSpacing: '0.03em',
          }}
        >
          Sportify Express <span style={{ color: '#ff7a14' }}>2027</span>
        </h1>
        <p
          style={{
            margin: '12px auto 0',
            maxWidth: 460,
            fontSize: 'clamp(16px, 2.4vw, 22px)',
            color: 'rgba(247,239,220,0.84)',
            lineHeight: 1.25,
            textShadow: '0 2px 14px rgba(0,0,0,0.9)',
          }}
        >
          A 12-station cinematic journey across 2026 aboard the Vande Bharat Express
        </p>
      </motion.div>

      {/* Bottom single entry trigger */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.55, duration: 0.8 }}
        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}
      >
        <button
          type="button"
          onClick={handleBoard}
          className="font-display"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 12,
            padding: '15px 34px 13px',
            borderRadius: 999,
            border: '2px solid #f7efdc',
            background: 'linear-gradient(135deg, #ff8f2e 0%, #ff6b14 100%)',
            color: '#050816',
            fontSize: 'clamp(22px, 3vw, 28px)',
            letterSpacing: '0.06em',
            cursor: 'pointer',
            boxShadow: '0 0 0 6px rgba(5,8,22,0.55), 0 12px 38px rgba(255,122,20,0.45)',
            transition: 'transform 0.18s ease, box-shadow 0.18s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'scale(1.04)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'scale(1)';
          }}
        >
          <Volume2 size={22} strokeWidth={2.4} />
          Board the Express (Sound On)
        </button>
        <span
          style={{
            fontSize: 13,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: 'rgba(247,239,220,0.62)',
          }}
        >
          100% Autopilot • Zero Scroll • Headphones Recommended
        </span>
      </motion.div>
    </motion.div>
  );
}
