import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import type { Station2DConfig } from './types/scene2d';
import stationsData from './data/stations.json';
import { useJourneyStore } from './state/useJourneyStore';
import {
  loadGeneratedTicket,
  updateSavedTicketStyle,
  type SavedTicketRecord,
} from './state/ticketCache';
import { ChennaiCentral2D } from './scenes2d/ChennaiCentral2D';
import { Leg01Pamban } from './legs/Leg01Pamban';
import { Leg02Dudhsagar } from './legs/Leg02Dudhsagar';
import { Leg03Mumbai } from './legs/Leg03Mumbai';
import { Leg04Gujarat } from './legs/Leg04Gujarat';
import { Leg05Rajasthan } from './legs/Leg05Rajasthan';
import { Leg06Chenab } from './legs/Leg06Chenab';
import { Leg07Delhi } from './legs/Leg07Delhi';
import { Leg08Agra } from './legs/Leg08Agra';
import { Leg09Varanasi } from './legs/Leg09Varanasi';
import { Leg10Bogibeel } from './legs/Leg10Bogibeel';
import { Leg11Kolkata } from './legs/Leg11Kolkata';
import { Leg12ChennaiFinale } from './legs/Leg12ChennaiFinale';
import { trainAudio } from './audio/TrainAudioEngine';
import { voiceEngine } from './audio/VoiceEngine';
import { stationMusic } from './audio/StationMusicEngine';
import { preloadMonthGallery } from './data/monthGallery';
import { EnvPBRDefs } from './scenes2d/EnvVFX2D';
import { CinemaGrade, type CinemaMood } from './components/CinemaGrade';
import { RotatePhoneGate } from './ui/RotatePhoneGate';
import { RouteBar } from './ui/RouteBar';
import { TicketShowcaseOverlay } from './ui/TicketShowcaseOverlay';
import type { BoardingPassThemeId } from './ui/BoardingPass2027';

const STATIONS = stationsData as unknown as readonly Station2DConfig[];

const LEG_MOODS: readonly CinemaMood[] = [
  'coastal',  // JAN Pamban
  'monsoon',  // FEB Dudhsagar
  'golden',   // MAR Mumbai
  'golden',   // APR Gujarat
  'golden',   // MAY Rajasthan
  'alpine',   // JUN Chenab
  'monsoon',  // JUL Delhi
  'twilight', // AUG Agra
  'night',    // SEP Varanasi
  'night',    // OCT Bogibeel
  'golden',   // NOV Kolkata
  'night',    // DEC Chennai Finale
];

/**
 * Memoized leg switcher so 12Hz `speedKmph` updates in `RouteBar` NEVER
 * reconcile hundreds of SVG nodes inside the active railway leg!
 */
const ActiveLegStage = memo(function ActiveLegStage({
  stationIndex,
  onSpeedChange,
  onComplete,
  onReplay,
}: {
  stationIndex: number;
  onSpeedChange: (kmph: number) => void;
  onComplete: () => void;
  onReplay: () => void;
}) {
  if (stationIndex === 0) return <Leg01Pamban station={STATIONS[0]} onSpeedChange={onSpeedChange} onComplete={onComplete} />;
  if (stationIndex === 1) return <Leg02Dudhsagar station={STATIONS[1]} onSpeedChange={onSpeedChange} onComplete={onComplete} />;
  if (stationIndex === 2) return <Leg03Mumbai station={STATIONS[2]} onSpeedChange={onSpeedChange} onComplete={onComplete} />;
  if (stationIndex === 3) return <Leg04Gujarat station={STATIONS[3]} onSpeedChange={onSpeedChange} onComplete={onComplete} />;
  if (stationIndex === 4) return <Leg05Rajasthan station={STATIONS[4]} onSpeedChange={onSpeedChange} onComplete={onComplete} />;
  if (stationIndex === 5) return <Leg06Chenab station={STATIONS[5]} onSpeedChange={onSpeedChange} onComplete={onComplete} />;
  if (stationIndex === 6) return <Leg07Delhi station={STATIONS[6]} onSpeedChange={onSpeedChange} onComplete={onComplete} />;
  if (stationIndex === 7) return <Leg08Agra station={STATIONS[7]} onSpeedChange={onSpeedChange} onComplete={onComplete} />;
  if (stationIndex === 8) return <Leg09Varanasi station={STATIONS[8]} onSpeedChange={onSpeedChange} onComplete={onComplete} />;
  if (stationIndex === 9) return <Leg10Bogibeel station={STATIONS[9]} onSpeedChange={onSpeedChange} onComplete={onComplete} />;
  if (stationIndex === 10) return <Leg11Kolkata station={STATIONS[10]} onSpeedChange={onSpeedChange} onComplete={onComplete} />;
  return (
    <Leg12ChennaiFinale
      station={STATIONS[11]}
      stations={STATIONS}
      logoUrl="/sportify-official-logo.png"
      onSpeedChange={onSpeedChange}
      onReplay={onReplay}
    />
  );
});

export function App() {
  const phase = useJourneyStore((s) => s.phase);
  const currentStationIndex = useJourneyStore((s) => s.currentStationIndex);
  const startJourney = useJourneyStore((s) => s.startJourney);
  const advanceStation = useJourneyStore((s) => s.advanceStation);
  const resetJourney = useJourneyStore((s) => s.resetJourney);
  const [speedKmph, setSpeedKmph] = useState(0);
  const [curtainOpen, setCurtainOpen] = useState(false);
  const [savedTicket, setSavedTicket] = useState<SavedTicketRecord | null>(() => loadGeneratedTicket());
  const [viewingSavedPass, setViewingSavedPass] = useState(false);
  const curtainTimerRef = useRef<number | null>(null);
  const curtainEndRef = useRef<number | null>(null);

  useEffect(() => {
    if (phase === 'landing') {
      setSavedTicket(loadGeneratedTicket());
    }
  }, [phase]);

  useEffect(() => {
    return () => {
      if (curtainTimerRef.current !== null) window.clearTimeout(curtainTimerRef.current);
      if (curtainEndRef.current !== null) window.clearTimeout(curtainEndRef.current);
    };
  }, []);

  const handleSpeedChange = useCallback((kmph: number) => {
    setSpeedKmph((prev) => (prev === kmph ? prev : kmph));
  }, []);

  const handleAdvanceWithCurtain = useCallback(() => {
    if (curtainTimerRef.current !== null) return;
    trainAudio.fadeOutAmbience();
    setCurtainOpen(true);
    curtainTimerRef.current = window.setTimeout(() => {
      advanceStation();
      curtainTimerRef.current = null;
      curtainEndRef.current = window.setTimeout(() => {
        setCurtainOpen(false);
        curtainEndRef.current = null;
      }, 90);
    }, 400);
  }, [advanceStation]);

  const active = phase !== 'landing';
  const activeMood: CinemaMood = active
    ? LEG_MOODS[Math.min(LEG_MOODS.length - 1, Math.max(0, currentStationIndex))]
    : 'dawn';

  useEffect(() => {
    if (viewingSavedPass) {
      stationMusic.setStation(11); // Continue Chennai music behind cached 2027 pass
    } else if (active) {
      stationMusic.setStation(currentStationIndex); // Keep Chennai music playing through DEC, credits & ticket showcase
      preloadMonthGallery(currentStationIndex);
      voiceEngine.preloadStationVoices(currentStationIndex);
    } else {
      stationMusic.stop();
      preloadMonthGallery(0, { light: true });
    }
  }, [active, viewingSavedPass, currentStationIndex]);

  const handleReplay = useCallback(() => {
    voiceEngine.cancel();
    stationMusic.stop();
    trainAudio.setCreditsMusic(false);
    trainAudio.playHorn();
    setSpeedKmph(0);
    setCurtainOpen(false);
    setViewingSavedPass(false);
    resetJourney();
  }, [resetJourney]);

  const handleSavedStyleChange = useCallback((next: BoardingPassThemeId) => {
    const updated = updateSavedTicketStyle(next);
    setSavedTicket((prev) => (updated ?? (prev ? { ...prev, styleId: next } : null)));
  }, []);

  const handleStartFreshFromSaved = useCallback(() => {
    setViewingSavedPass(false);
    startJourney();
  }, [startJourney]);

  return (
    <main className="app-shell">
      <EnvPBRDefs />
      {active && (
        <ActiveLegStage
          stationIndex={currentStationIndex}
          onSpeedChange={handleSpeedChange}
          onComplete={handleAdvanceWithCurtain}
          onReplay={handleReplay}
        />
      )}

      <AnimatePresence>
        {phase === 'landing' && !viewingSavedPass && (
          <ChennaiCentral2D
            key="chennai-central"
            logoUrl="/sportify-official-logo.png"
            savedTicket={savedTicket}
            onViewSavedPass={() => {
              stationMusic.advanceTo(11);
              setViewingSavedPass(true);
            }}
            onComplete={startJourney}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {viewingSavedPass && savedTicket && (
          <TicketShowcaseOverlay
            key="saved-pass-showcase"
            passenger={savedTicket.passenger}
            styleId={savedTicket.styleId}
            onStyleChange={handleSavedStyleChange}
            onReplay={handleStartFreshFromSaved}
            logoUrl="/sportify-official-logo.png"
            eyebrow={`WELCOME BACK • PASS ${savedTicket.passId}`}
            headline="YOUR SAVED 2027 BOARDING PASS"
            savedHint="Loaded from your browser cache — switch themes, download, share, or relive the 2026 recap."
          />
        )}
      </AnimatePresence>

      {/* Station-to-station 0.8s dip-to-black transition curtain (pure CSS opacity transition) */}
      <div
        aria-hidden="true"
        className="no-print"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 45,
          background: '#050811',
          opacity: curtainOpen ? 1 : 0,
          transition: 'opacity 0.36s cubic-bezier(0.42, 0, 0.58, 1)',
          pointerEvents: curtainOpen ? 'auto' : 'none',
        }}
      />

      {active && <RouteBar stations={STATIONS} speedKmph={speedKmph} />}
      <CinemaGrade mood={activeMood} />
      <RotatePhoneGate isSavedPassOpen={viewingSavedPass} />
    </main>
  );
}
