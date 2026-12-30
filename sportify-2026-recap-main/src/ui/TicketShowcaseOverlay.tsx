import { useState, type CSSProperties } from 'react';
import { motion } from 'framer-motion';
import { Download, Printer, RotateCcw, Share2 } from 'lucide-react';
import type { PassengerData } from '../types/journey';
import { trainAudio } from '../audio/TrainAudioEngine';
import {
  BoardingPass2027,
  BOARDING_PASS_THEME_LIST,
  type BoardingPassThemeId,
} from './BoardingPass2027';
import {
  downloadBoardingPass2027,
  shareBoardingPass2027,
} from './exportBoardingPass2027';

export interface TicketShowcaseOverlayProps {
  passenger: Partial<PassengerData>;
  styleId: BoardingPassThemeId;
  onStyleChange: (next: BoardingPassThemeId) => void;
  onReplay: () => void;
  logoUrl?: string;
  eyebrow?: string;
  headline?: string;
  savedHint?: string;
}

const primaryBtn: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 7,
  height: 39,
  padding: '2px 18px 0',
  borderRadius: 6,
  border: '2px solid #f7efd8',
  background: '#E85D04',
  color: '#fff8ec',
  fontSize: 17.5,
  letterSpacing: '0.07em',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

const secondaryBtn: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 7,
  height: 39,
  padding: '2px 16px 0',
  borderRadius: 6,
  border: '2px solid rgba(255,216,138,0.68)',
  background: 'rgba(10,16,32,0.88)',
  color: '#f7efd8',
  fontSize: 17.5,
  letterSpacing: '0.07em',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

/**
 * Shared final 2027 Boarding Pass showcase used both at the end of
 * `Leg12ChennaiFinale` and immediately when a returning visitor opens
 * their cached pass from MGR Chennai Central.
 */
export function TicketShowcaseOverlay({
  passenger,
  styleId,
  onStyleChange,
  onReplay,
  logoUrl = '/sportify-official-logo.png',
  eyebrow = 'ALL ABOARD • SEASON 2027',
  headline = "YOU'VE BOARDED SPORTIFY EXPRESS 2027!",
  savedHint = 'Pass saved in this browser for instant access next visit.',
}: TicketShowcaseOverlayProps) {
  const [shareNote, setShareNote] = useState('');

  const flashNote = (msg: string, ms = 3200) => {
    setShareNote(msg);
    window.setTimeout(() => setShareNote(''), ms);
  };

  const handleDownload = async () => {
    trainAudio.playTicketPunch();
    setShareNote('Generating 1080×1920 PNG…');
    try {
      await downloadBoardingPass2027(passenger, styleId, logoUrl);
      flashNote('PNG downloaded!');
    } catch {
      flashNote('Download failed — try Print / PDF.');
    }
  };

  const handleShare = async () => {
    trainAudio.playTicketPunch();
    setShareNote('Preparing share card…');
    try {
      const outcome = await shareBoardingPass2027(passenger, styleId, logoUrl);
      flashNote(
        outcome === 'shared'
          ? 'Shared!'
          : 'PNG downloaded + caption copied for social media!',
        3600,
      );
    } catch {
      flashNote('PNG ready — click Download PNG.');
    }
  };

  const handlePrint = () => {
    trainAudio.playTicketPunch();
    window.print();
  };

  return (
    <motion.div
      className="uiv-showcase-overlay"
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 38,
        background: 'radial-gradient(circle at 50% 30%, #161d36 0%, #050812 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflowY: 'auto',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: '0 0 38% 0',
          pointerEvents: 'none',
          backgroundImage:
            'radial-gradient(rgba(255,244,218,0.8) 1px, transparent 1px), radial-gradient(rgba(255,214,152,0.55) 1.2px, transparent 1.2px)',
          backgroundSize: '124px 92px, 198px 136px',
          backgroundPosition: '0 0, 56px 38px',
          opacity: 0.68,
        }}
      />

      <div className="uiv-showcase-row" style={{ position: 'relative', zIndex: 2 }}>
        <BoardingPass2027 passenger={passenger} themeId={styleId} logoUrl={logoUrl} />

        <div className="no-print uiv-showcase-panel">
          <div>
            <div className="font-mono" style={{ fontSize: 10.5, letterSpacing: '0.24em', color: '#ffd88a', marginBottom: 4 }}>
              {eyebrow}
            </div>
            <div className="font-display" style={{ fontSize: 'clamp(24px, 3.8vw, 42px)', color: '#fff8ec', letterSpacing: '0.05em', lineHeight: 1.03 }}>
              {headline}
            </div>
          </div>

          <div className="uiv-showcase-swatches" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6, maxWidth: 430 }}>
            {BOARDING_PASS_THEME_LIST.map((tItem) => {
              const active = tItem.id === styleId;
              return (
                <button
                  key={tItem.id}
                  type="button"
                  onClick={() => {
                    onStyleChange(tItem.id);
                    trainAudio.playTicketPunch();
                  }}
                  style={{
                    padding: '5px 11px',
                    borderRadius: 6,
                    border: `2px solid ${active ? tItem.accent : 'rgba(247,239,220,0.24)'}`,
                    background: active ? tItem.accent : 'rgba(12,18,36,0.9)',
                    color: active && tItem.id === 'mono' ? '#0d0d10' : '#fff8ec',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {tItem.name}
                </button>
              );
            })}
          </div>

          <div className="uiv-showcase-actions" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8, maxWidth: 440 }}>
            <button type="button" onClick={handleShare} className="font-display" style={primaryBtn}>
              <Share2 size={15} /> Share to Social Media
            </button>
            <button type="button" onClick={handleDownload} className="font-display" style={secondaryBtn}>
              <Download size={15} /> Download PNG
            </button>
            <button type="button" onClick={handlePrint} className="font-display" style={secondaryBtn}>
              <Printer size={15} /> Print / PDF
            </button>
            <button type="button" onClick={onReplay} className="font-display" style={secondaryBtn}>
              <RotateCcw size={15} /> Relive 2026 Recap
            </button>
          </div>

          <div className="font-mono" style={{ fontSize: 10.5, color: shareNote ? '#ffd88a' : 'rgba(247,239,220,0.52)' }}>
            {shareNote || savedHint}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
