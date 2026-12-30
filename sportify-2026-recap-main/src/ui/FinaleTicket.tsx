import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, RotateCcw, Share2 } from 'lucide-react';
import { renderTicketCard, shareOrDownloadTicket } from './TicketCanvas';
import { useJourneyStore } from '../state/useJourneyStore';
import { trainAudio } from '../audio/TrainAudioEngine';

/**
 * Offboarding Finale (DECEMBER — IIT Madras Terminal).
 * Zero awkward character speech or text dumps: passengers step off onto the platform
 * while the stamped 2026 Sportify Express Ticket prints smoothly with download / IG Story share.
 */
export function FinaleTicket({ onReplay }: { onReplay: () => void }) {
  const passenger = useJourneyStore((s) => s.passenger);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    renderTicketCard(c, passenger, { stamped: true, scale: 2 });
    const t = window.setTimeout(() => trainAudio.playTicketPunch(), 600);
    return () => window.clearTimeout(t);
  }, [passenger]);

  const handleExport = async (mode: 'ticket' | 'story') => {
    if (busy) return;
    setBusy(true);
    setStatus(mode === 'story' ? 'Generating 1080×1920 story…' : 'Preparing PNG…');
    try {
      const r = await shareOrDownloadTicket(passenger, mode);
      setStatus(r === 'shared' ? 'Shared!' : r === 'cancelled' ? '' : mode === 'story' ? 'Story PNG saved!' : 'Ticket PNG saved!');
    } catch {
      setStatus('Export failed. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.7 }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 28,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '74px 16px max(24px, env(safe-area-inset-bottom))',
        background: 'radial-gradient(circle at 50% 42%, rgba(12,18,36,0.48) 0%, rgba(5,8,18,0.88) 100%)',
        gap: 14,
      }}
    >
      <div className="font-mono" style={{ fontSize: 11, letterSpacing: '0.26em', color: '#ffd88a', textTransform: 'uppercase' }}>
        DECEMBER • ARRIVED AT IIT MADRAS TERMINAL
      </div>

      {/* Smooth thermal print slot reveal */}
      <div style={{ width: 'min(700px, 100%)', overflow: 'hidden', borderRadius: 12 }}>
        <motion.div
          initial={{ y: '-104%' }}
          animate={{ y: '0%' }}
          transition={{ duration: 2.2, ease: [0.22, 0.72, 0.28, 1] }}
        >
          <canvas
            ref={canvasRef}
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
              borderRadius: 12,
              boxShadow: '0 0 0 2px rgba(200,154,76,0.65), 0 20px 54px rgba(0,0,0,0.82)',
            }}
          />
        </motion.div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
        <button type="button" disabled={busy} onClick={() => handleExport('ticket')} style={finaleBtn}>
          <Download size={16} /> Download Ticket
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => handleExport('story')}
          style={{ ...finaleBtn, background: '#E85D04', borderColor: '#f4ead2', color: '#0b0e18' }}
        >
          <Share2 size={16} /> Share Story (1080×1920)
        </button>
        <button type="button" onClick={onReplay} style={finaleBtn}>
          <RotateCcw size={16} /> Ride Again
        </button>
      </div>

      {status && (
        <p className="font-mono" style={{ margin: 0, fontSize: 12, color: '#ffd88a' }} role="status">
          {status}
        </p>
      )}
    </motion.div>
  );
}

const finaleBtn: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  padding: '10px 18px',
  borderRadius: 5,
  border: '1.5px solid rgba(200,154,76,0.72)',
  background: 'rgba(12,16,28,0.88)',
  color: '#f4ead2',
  fontSize: 15,
  fontWeight: 700,
  cursor: 'pointer',
};
