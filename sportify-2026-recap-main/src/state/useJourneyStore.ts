import { create } from 'zustand';
import type { JourneyPhase, PassengerData } from '../types/journey';

export const TOTAL_STATIONS = 12;

export type QualityTier = 'high' | 'medium' | 'low';

export interface TimeScale {
  current: number;
  target: number;
}

interface JourneyState {
  phase: JourneyPhase;
  currentStationIndex: number;
  stationProgress: number;
  timeScale: TimeScale;
  slowMoDone: boolean;
  isMuted: boolean;
  qualityTier: QualityTier;
  passenger: Partial<PassengerData>;
}

interface JourneyActions {
  startJourney: () => void;
  setAnswer: <K extends keyof PassengerData>(key: K, value: PassengerData[K]) => void;
  resumeFromSlowMo: () => void;
  advanceStation: () => void;
  setQualityTier: (tier: QualityTier) => void;
  toggleMute: () => void;
  resetJourney: () => void;
  /** Reserved for the Director's per-frame writes. */
  syncFrame: (frame: Pick<JourneyState, 'phase' | 'stationProgress' | 'timeScale'>) => void;
}

export type JourneyStore = JourneyState & JourneyActions;

const initialRun = (): Omit<JourneyState, 'isMuted' | 'qualityTier'> => ({
  phase: 'landing',
  currentStationIndex: 0,
  stationProgress: 0,
  timeScale: { current: 1, target: 1 },
  slowMoDone: false,
  passenger: {},
});

export const useJourneyStore = create<JourneyStore>()((set) => ({
  ...initialRun(),
  isMuted: false,
  qualityTier: 'high',

  startJourney: () => set((s) => (s.phase === 'landing' ? { phase: 'transit' } : s)),

  setAnswer: (key, value) =>
    set((s) => {
      const safe =
        key === 'rating' && typeof value === 'number'
          ? Math.min(100, Math.max(1, Math.round(value)))
          : value;
      return { passenger: { ...s.passenger, [key]: safe } };
    }),

  resumeFromSlowMo: () =>
    set((s) =>
      s.phase === 'slowmo'
        ? { phase: 'transit', slowMoDone: true, timeScale: { ...s.timeScale, target: 1 } }
        : s,
    ),

  advanceStation: () =>
    set((s) => {
      if (s.currentStationIndex >= TOTAL_STATIONS - 1) {
        return { phase: 'climax', stationProgress: 1 };
      }
      return {
        phase: 'transit',
        currentStationIndex: s.currentStationIndex + 1,
        stationProgress: 0,
        slowMoDone: false,
        timeScale: { current: 1, target: 1 },
      };
    }),

  setQualityTier: (qualityTier) => set({ qualityTier }),
  toggleMute: () => set((s) => ({ isMuted: !s.isMuted })),
  resetJourney: () => set(initialRun()),
  syncFrame: (frame) => set(frame),
}));
