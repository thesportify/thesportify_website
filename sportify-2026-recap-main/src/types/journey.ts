export type Vec3 = readonly [x: number, y: number, z: number];

export type Gender = 'female' | 'male' | 'non-binary' | 'prefer-not-to-say';

export interface PassengerData {
  name: string;
  age: number;
  gender: Gender;
  boardingYear: number;
  favoriteSport: string;
  sportsCount: number;
  eventsCount: number;
  eventsPlayed?: string[];
  everWon: boolean;
  /** Game/sport won (asked conditionally when everWon === true) */
  wonGame?: string;
  /** Year & month won (asked conditionally when everWon === true) */
  wonWhen?: string;
  /** 0–100 */
  goalsPct: number;
  /** Hours per day */
  dailyPlayTime: number;
  experience: string;
  /** 1–100 */
  rating: number;
  board2027: boolean;
}

export type PromptInput = 'text' | 'number' | 'choice' | 'boolean' | 'range';

export interface StationPrompt {
  id: string;
  key: keyof PassengerData;
  question: string;
  input: PromptInput;
  options?: readonly string[];
  placeholder?: string;
  min?: number;
  max?: number;
}

export type StationId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export interface StationConfig {
  id: StationId;
  month: string;
  biome: string;
  title: string;
  location: string;
  /** Scene seconds at timeScale 1 */
  durationSec: number;
  /** Station progress (0–0.85) at which slow motion begins */
  slowMoAt: number;
  highlight: string;
  audioStem: string;
  /** Vertical FOV in degrees at 16:9 */
  cameraFov: readonly [start: number, end: number];
  trainPoints: readonly Vec3[];
  cameraPoints: readonly Vec3[];
  prompts: readonly StationPrompt[];
}

export type JourneyPhase = 'landing' | 'transit' | 'slowmo' | 'tunnel' | 'climax' | 'credits';
