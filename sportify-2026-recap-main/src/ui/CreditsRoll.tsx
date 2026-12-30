import { useState } from 'react';
import { motion } from 'framer-motion';
import { Download, RotateCcw, Share2, Trophy } from 'lucide-react';
import { generatePNR, getCoachBadge, type TTEBeatId } from '../engine/TTESequence';
import { shareOrDownloadTicket } from './TicketCanvas';
import { useJourneyStore } from '../state/useJourneyStore';

export interface CreditsRollProps {
  beatId: TTEBeatId;
  onReplay: () => void;
}

export function CreditsRoll({ beatId, onReplay }: CreditsRollProps) {
  const passenger = useJourneyStore((s) => s.passenger);
  const [exportStatus, setExportStatus] = useState('');
  const badge = getCoachBadge(passenger);
  const pnr = generatePNR(passenger);
  const displayName = passenger.name?.trim() || 'Champion';

  const handleExport = async (mode: 'ticket' | 'story') => {
    setExportStatus('Preparing PNG…');
    try {
      const res = await shareOrDownloadTicket(passenger, mode);
      setExportStatus(
        res === 'shared'
          ? 'Shared!'
          : res === 'cancelled'
            ? ''
            : mode === 'story'
              ? 'Story 1080×1920 saved!'
              : 'Ticket PNG saved!',
      );
    } catch {
      setExportStatus('Could not export. Try again.');
    }
  };

  if (beatId === 'post_credit') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.9 }}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 28,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          textAlign: 'center',
          background:
            'radial-gradient(circle at 50% 42%, rgba(245,184,46,0.22) 0%, rgba(5,8,22,0.82) 55%, rgba(5,8,22,0.94) 100%)',
        }}
      >
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          style={{
            width: 86,
            height: 86,
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            background: 'radial-gradient(circle, rgba(245,184,46,0.38), rgba(255,122,20,0.08))',
            border: '2px solid #f5b82e',
            boxShadow: '0 0 42px rgba(245,184,46,0.55)',
            marginBottom: 18,
          }}
        >
          <Trophy size={42} color="#f5b82e" />
        </motion.div>

        <span
          className="font-mono"
          style={{ fontSize: 12, letterSpacing: '0.28em', color: '#ffb46b', textTransform: 'uppercase' }}
        >
          Post-Credit Teaser • 2027 Season
        </span>
        <h2
          className="font-display sportify-text-glow"
          style={{ margin: '10px 0 8px', fontSize: 'clamp(40px, 8vw, 76px)', lineHeight: 0.92, color: '#f7efdc' }}
        >
          The Trophy Awaits
        </h2>
        <p style={{ margin: '0 auto 22px', maxWidth: 460, fontSize: 20, color: 'rgba(247,239,220,0.82)' }}>
          “And next December, I will be checking.” — See you on the 2027 Express, {displayName}.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
          <button type="button" onClick={() => handleExport('ticket')} style={btnStyle}>
            <Download size={17} /> Download PNG
          </button>
          <button
            type="button"
            onClick={() => handleExport('story')}
            style={{ ...btnStyle, background: 'rgba(255,122,20,0.22)', borderColor: '#ff7a14' }}
          >
            <Share2 size={17} /> Share Story (1080×1920)
          </button>
          <button
            type="button"
            onClick={onReplay}
            className="font-display"
            style={{
              ...btnStyle,
              background: 'linear-gradient(135deg, #f5b82e, #ff7a14)',
              borderColor: '#f7efdc',
              color: '#050816',
              fontSize: 20,
              padding: '10px 22px 8px',
            }}
          >
            <RotateCcw size={17} /> Replay Journey
          </button>
        </div>

        {exportStatus && (
          <p style={{ marginTop: 12, color: '#ffb46b', fontSize: 15 }} role="status">
            {exportStatus}
          </p>
        )}
      </motion.div>
    );
  }

  // Rolling Movie Credits
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.9 }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 26,
        overflow: 'hidden',
        background: 'linear-gradient(180deg, rgba(5,8,22,0.52) 0%, rgba(5,8,22,0.8) 45%, rgba(5,8,22,0.92) 100%)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <motion.div
        initial={{ y: '75vh' }}
        animate={{ y: '-115%' }}
        transition={{ duration: 22, ease: 'linear' }}
        style={{
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 28,
          padding: '0 24px',
          maxWidth: 620,
        }}
      >
        <div>
          <div style={creditLabel}>Directed & Produced by</div>
          <div className="font-display" style={creditBig}>Sportify</div>
          <div style={creditSub}>Sports Society of IIT Madras BS</div>
        </div>

        <div>
          <div style={creditLabel}>Featuring</div>
          <div className="font-display" style={{ ...creditBig, color: '#ff7a14' }}>{displayName}</div>
          <div style={creditSub}>
            Coach {badge.coach} • “{badge.title}” • PNR {pnr}
          </div>
        </div>

        <div>
          <div style={creditLabel}>2026 Season Highlights</div>
          <div style={creditSub}>
            Favorite Sport: {passenger.favoriteSport || 'All of them'}
            <br />
            Sports Played: {passenger.sportsCount ?? '—'} • Events: {passenger.eventsCount ?? '—'}
            <br />
            Goals Achieved: {passenger.goalsPct !== undefined ? `${passenger.goalsPct}%` : '—'} • Rating:{' '}
            {passenger.rating !== undefined ? `${passenger.rating}/100` : '—'}
          </div>
        </div>

        <div>
          <div style={creditLabel}>Iconic Route</div>
          <div style={creditSub}>
            Chenab • Kalka–Shimla • Pamban • Thar Desert • Dudhsagar • Konkan Monsoon
            <br />
            Western Ghats • Bogibeel • Araku Valley • Himalayan Tunnels • Bhor Ghat • Terminal 2026
          </div>
        </div>

        <div>
          <div style={creditLabel}>Now Boarding</div>
          <div className="font-display" style={{ ...creditBig, color: '#f5b82e' }}>
            Sportify Express 2027
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

const btnStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  padding: '10px 18px',
  borderRadius: 11,
  border: '1px solid rgba(247,239,220,0.34)',
  background: 'rgba(8,12,26,0.86)',
  color: '#f7efdc',
  fontSize: 16,
  fontWeight: 600,
  cursor: 'pointer',
};

const creditLabel: React.CSSProperties = {
  fontSize: 13,
  letterSpacing: '0.26em',
  textTransform: 'uppercase',
  color: '#ffb46b',
  marginBottom: 6,
};

const creditBig: React.CSSProperties = {
  fontSize: 'clamp(36px, 7vw, 62px)',
  lineHeight: 0.94,
  color: '#f7efdc',
};

const creditSub: React.CSSProperties = {
  fontSize: 'clamp(16px, 2.2vw, 20px)',
  color: 'rgba(247,239,220,0.78)',
  lineHeight: 1.5,
  marginTop: 6,
};
