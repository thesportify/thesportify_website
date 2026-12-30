import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Share2, Stamp } from 'lucide-react';
import type { PassengerData } from '../types/journey';
import { renderTicketCard, shareOrDownloadTicket } from './TicketCanvas';
import { audioEngine } from '../engine/AudioEngine';

export interface TicketPrinterProps {
  passenger: Partial<PassengerData>;
  printing: boolean;
  stamped: boolean;
  showStampButton: boolean;
  onShowTicket?: () => void;
}

export function TicketPrinter({
  passenger,
  printing,
  stamped,
  showStampButton,
  onShowTicket,
}: TicketPrinterProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<string>('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderTicketCard(canvas, passenger, { stamped, scale: 2 });
  }, [passenger, stamped]);

  const handleExport = async (mode: 'ticket' | 'story') => {
    if (busy) return;
    setBusy(true);
    setStatus(mode === 'story' ? 'Rendering 1080×1920 story…' : 'Preparing PNG…');
    try {
      const result = await shareOrDownloadTicket(passenger, mode);
      setStatus(
        result === 'shared'
          ? 'Shared!'
          : result === 'cancelled'
            ? ''
            : mode === 'story'
              ? 'Story PNG downloaded!'
              : 'Ticket PNG downloaded!',
      );
    } catch {
      setStatus('Export failed. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ width: 'min(680px, 100%)', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Thermal paper feed slot */}
      <div
        style={{
          height: 16,
          width: '86%',
          margin: '0 auto -8px',
          borderRadius: 999,
          background: 'linear-gradient(180deg, #252a38, #070a14)',
          border: '1px solid rgba(247,239,220,0.28)',
          position: 'relative',
          zIndex: 2,
          boxShadow: '0 6px 18px rgba(0,0,0,0.65)',
        }}
      />

      <div style={{ overflow: 'hidden', borderRadius: 16, position: 'relative' }}>
        <motion.div
          initial={printing ? { y: '-102%' } : false}
          animate={{ y: '0%' }}
          transition={{ duration: printing ? 3.2 : 0.4, ease: [0.2, 0.7, 0.25, 1] }}
        >
          <canvas
            ref={canvasRef}
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
              borderRadius: 16,
              boxShadow: stamped
                ? '0 0 0 2px rgba(245,184,46,0.55), 0 18px 46px rgba(0,0,0,0.75)'
                : '0 18px 46px rgba(0,0,0,0.75)',
            }}
          />
        </motion.div>

        {stamped && (
          <motion.div
            initial={{ scale: 2.1, opacity: 0 }}
            animate={{ scale: [2.1, 0.94, 1], opacity: [0, 0.9, 0] }}
            transition={{ duration: 0.55 }}
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background: 'radial-gradient(circle at 53% 42%, rgba(255,92,138,0.45), transparent 60%)',
            }}
          />
        )}
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
        {showStampButton && onShowTicket && (
          <button
            type="button"
            className="font-display"
            onClick={() => {
              audioEngine.playStampThud();
              onShowTicket();
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '12px 26px 10px',
              borderRadius: 12,
              border: '2px solid #f7efdc',
              background: 'linear-gradient(135deg, #ff902e, #ff5c8a)',
              color: '#050816',
              fontSize: 23,
              cursor: 'pointer',
              boxShadow: '0 8px 26px rgba(255,92,138,0.4)',
            }}
          >
            <Stamp size={20} /> Show Ticket to TTE
          </button>
        )}

        {stamped && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleExport('ticket')}
              style={secondaryBtn}
            >
              <Download size={17} /> Download PNG
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleExport('story')}
              style={{ ...secondaryBtn, background: 'rgba(255,122,20,0.18)', borderColor: '#ff7a14' }}
            >
              <Share2 size={17} /> Share Story (1080×1920)
            </button>
          </>
        )}
      </div>

      {status && (
        <p style={{ margin: 0, textAlign: 'center', fontSize: 15, color: '#ffb46b' }} role="status">
          {status}
        </p>
      )}
    </div>
  );
}

const secondaryBtn: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  padding: '10px 18px',
  borderRadius: 11,
  border: '1px solid rgba(247,239,220,0.34)',
  background: 'rgba(8,12,26,0.82)',
  color: '#f7efdc',
  fontSize: 16,
  fontWeight: 600,
  cursor: 'pointer',
};
