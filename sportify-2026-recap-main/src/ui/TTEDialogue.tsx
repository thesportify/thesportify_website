import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import {
  advanceTTE,
  canAdvance,
  getActiveLine,
  getBeat,
  type TTEBeatId,
  type TTEState,
} from '../engine/TTESequence';
import { useJourneyStore } from '../state/useJourneyStore';
import { audioEngine } from '../engine/AudioEngine';
import { TicketPrinter } from './TicketPrinter';

export interface TTEDialogueProps {
  tteState: TTEState;
  setTTEState: React.Dispatch<React.SetStateAction<TTEState>>;
  onBeatChange?: (beatId: TTEBeatId) => void;
}

export function TTEDialogue({ tteState, setTTEState, onBeatChange }: TTEDialogueProps) {
  const passenger = useJourneyStore((s) => s.passenger);
  const beat = getBeat(tteState);
  const line = getActiveLine(tteState, passenger);
  const readyToAdvance = canAdvance(tteState);
  const lastBeat = useRef<TTEBeatId | null>(null);

  useEffect(() => {
    if (lastBeat.current === beat.id) return;
    lastBeat.current = beat.id;
    onBeatChange?.(beat.id);

    if (beat.id === 'disembark') audioEngine.playChime();
    if (beat.id === 'kiosk_print') audioEngine.playThermalPrint();
    if (beat.id === 'stamp_approved') audioEngine.playStampThud();
    if (beat.id === 'board_2027') audioEngine.playHorn();
  }, [beat.id, onBeatChange]);

  const handleAction = () => {
    audioEngine.playTick();
    setTTEState((prev) => advanceTTE(prev));
  };

  // Credits & Post-credit are handled by CreditsRoll.tsx
  if (beat.id === 'credits' || beat.id === 'post_credit') return null;

  const showTicket =
    beat.id === 'kiosk_print' ||
    beat.id === 'show_ticket' ||
    beat.id === 'stamp_approved' ||
    beat.id === 'board_2027';

  const stamped = beat.id === 'stamp_approved' || beat.id === 'board_2027';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 25,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: showTicket ? 'center' : 'flex-end',
        alignItems: 'center',
        padding: '76px 16px max(24px, env(safe-area-inset-bottom))',
        pointerEvents: 'none',
        gap: 16,
      }}
    >
      {/* Ticket printer modal */}
      <AnimatePresence>
        {showTicket && (
          <motion.div
            key="ticket-wrap"
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ duration: 0.45 }}
            style={{
              width: 'min(700px, 100%)',
              pointerEvents: 'auto',
              background: 'rgba(8, 12, 26, 0.72)',
              backdropFilter: 'blur(12px)',
              borderRadius: 22,
              padding: '16px 16px 14px',
              border: '1px solid rgba(247,239,220,0.2)',
            }}
          >
            <TicketPrinter
              passenger={passenger}
              printing={beat.id === 'kiosk_print'}
              stamped={stamped}
              showStampButton={beat.id === 'show_ticket'}
              onShowTicket={handleAction}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Speech Bubble */}
      <AnimatePresence mode="wait">
        {line && (
          <motion.div
            key={`${beat.id}-${line.text}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35 }}
            style={{
              pointerEvents: 'auto',
              width: 'min(620px, 100%)',
              background: 'rgba(8, 12, 26, 0.88)',
              backdropFilter: 'blur(14px)',
              border: '1px solid rgba(247, 239, 220, 0.24)',
              borderLeft: `4px solid ${
                line.speaker === 'TTE' ? '#f5b82e' : line.speaker === 'KIOSK' ? '#2fbf9b' : '#ff7a14'
              }`,
              borderRadius: 16,
              padding: '14px 18px',
              boxShadow: '0 14px 36px rgba(0,0,0,0.6)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                className="font-mono"
                style={{
                  fontSize: 11,
                  letterSpacing: '0.18em',
                  color:
                    line.speaker === 'TTE'
                      ? '#f5b82e'
                      : line.speaker === 'KIOSK'
                        ? '#2fbf9b'
                        : '#ffb46b',
                }}
              >
                {line.speaker}
              </span>
            </div>
            <p
              style={{
                margin: 0,
                fontSize: 'clamp(19px, 2.6vw, 24px)',
                lineHeight: 1.28,
                color: '#f7efdc',
              }}
            >
              {line.text}
            </p>

            {/* Manual Advance Button (hidden on show_ticket since TicketPrinter renders Show Ticket to TTE) */}
            {!beat.autoAdvance && beat.id !== 'show_ticket' && (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  disabled={!readyToAdvance}
                  onClick={handleAction}
                  className="font-display"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 22px 8px',
                    borderRadius: 10,
                    border: 0,
                    background: readyToAdvance
                      ? 'linear-gradient(135deg, #ff902e, #ff6b14)'
                      : 'rgba(247,239,220,0.16)',
                    color: readyToAdvance ? '#050816' : 'rgba(247,239,220,0.45)',
                    fontSize: 21,
                    cursor: readyToAdvance ? 'pointer' : 'not-allowed',
                    transition: 'all 0.25s ease',
                  }}
                >
                  {beat.action ?? 'Continue'} <ArrowRight size={17} />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
