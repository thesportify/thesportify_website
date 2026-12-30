import type { PassengerData } from '../types/journey';

export type TTEBeatId =
  | 'disembark' | 'tte_approach' | 'dialogue_1' | 'dialogue_2' | 'kiosk_print'
  | 'show_ticket' | 'stamp_approved' | 'board_2027' | 'credits' | 'post_credit';

export type Speaker = 'ANNOUNCER' | 'TTE' | 'KIOSK';
type Passenger = Partial<PassengerData>;

export interface TTELine {
  speaker: Speaker;
  /** Seconds after the beat starts */
  at: number;
  text: (p: Passenger) => string;
}

export interface TTEBeat {
  id: TTEBeatId;
  /** Scene seconds. For manual beats, the earliest moment input is accepted. */
  durationSec: number;
  autoAdvance: boolean;
  /** Button label for manual beats */
  action?: string;
  lines: readonly TTELine[];
}

export interface CoachBadge {
  coach: 'MVP' | 'GRINDER' | 'ALL-ROUNDER' | 'RISING STAR';
  title: string;
  accent: string;
}

/** First match wins. `dailyPlayTime` is read as minutes per day. */
export function getCoachBadge(passenger: Passenger): CoachBadge {
  if (passenger.everWon) return { coach: 'MVP', title: 'Most Valuable Player', accent: '#f5b82e' };
  if ((passenger.dailyPlayTime ?? 0) >= 60) return { coach: 'GRINDER', title: 'Every Single Day', accent: '#ff6b1a' };
  if ((passenger.sportsCount ?? 0) >= 3) return { coach: 'ALL-ROUNDER', title: 'Master of Many', accent: '#2fbf9b' };
  return { coach: 'RISING STAR', title: 'Just Getting Started', accent: '#5b8cff' };
}

/** 32-bit FNV-1a */
export function hashString(value: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash = Math.imul(hash ^ value.charCodeAt(i), 0x01000193);
  }
  return hash >>> 0;
}

/** Built from identity fields only, so later stats never change a passenger's PNR. */
export function generatePNR(passenger: Passenger): string {
  const { name = '', age = '', gender = '', boardingYear = '' } = passenger;
  let hash = hashString([name.trim().toLowerCase(), age, gender, boardingYear].join('|'));
  const alphabet = '0123456789ABCDEFGHJKLMNPQRSTUVWX';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += alphabet.charAt(hash & 31);
    hash >>>= 5;
  }
  return `SPT-2027-${code}`;
}

const firstName = (p: Passenger): string => p.name?.trim().split(/\s+/)[0] || 'champion';

function ratingLine({ rating }: Passenger): string {
  if (rating === undefined) return 'No rating? Then 2027 gets to see it first-hand.';
  if (rating >= 85) return `${rating} out of 100. I have checked many tickets. Very few shine like this.`;
  if (rating >= 60) return `${rating} out of 100. A solid year. The next one has your name on it.`;
  return `${rating} out of 100. A tough year, and still you showed up. That counts.`;
}

const line = (speaker: Speaker, at: number, text: string | TTELine['text']): TTELine => ({
  speaker,
  at,
  text: typeof text === 'function' ? text : () => text,
});

export const TTE_BEATS: readonly TTEBeat[] = [
  { id: 'disembark', durationSec: 5, autoAdvance: true, lines: [
    line('ANNOUNCER', 0.8, '2026 Terminal Junction. This train goes no further.'),
  ] },
  { id: 'tte_approach', durationSec: 4, autoAdvance: true, lines: [
    line('TTE', 1.2, (p) => `One moment, ${firstName(p)}. Nobody walks into a new year unchecked.`),
  ] },
  { id: 'dialogue_1', durationSec: 8, autoAdvance: true, lines: [
    line('TTE', 0.3, 'Ticket for the 2027 Express, please.'),
    line('TTE', 4, 'Twelve months on board, and no ticket for the next one?'),
  ] },
  { id: 'dialogue_2', durationSec: 7, autoAdvance: false, action: 'Print my ticket', lines: [
    line('TTE', 0.3, 'Sportify Kiosk, right behind you. It remembers every match.'),
    line('TTE', 3.8, 'Go on. The signal will not stay green forever.'),
  ] },
  { id: 'kiosk_print', durationSec: 5, autoAdvance: true, lines: [
    line('KIOSK', 0.3, 'Reading your season…'),
    line('KIOSK', 2.6, (p) => `Printing ${generatePNR(p)}.`),
  ] },
  { id: 'show_ticket', durationSec: 6, autoAdvance: false, action: 'Show ticket', lines: [
    line('TTE', 0.5, (p) => `Coach ${getCoachBadge(p).coach}. “${getCoachBadge(p).title}.”`),
    line('TTE', 3.2, ratingLine),
  ] },
  { id: 'stamp_approved', durationSec: 3.5, autoAdvance: true, lines: [
    line('TTE', 1, 'Approved.'),
  ] },
  { id: 'board_2027', durationSec: 4, autoAdvance: false, action: 'Board 2027', lines: [
    line('TTE', 0.3, (p) =>
      p.board2027 === false
        ? 'Not sure yet? Your seat is held. Board when you are ready.'
        : `The 2027 Express is waiting. Play big, ${firstName(p)}.`),
  ] },
  { id: 'credits', durationSec: 24, autoAdvance: true, lines: [] },
  { id: 'post_credit', durationSec: 6, autoAdvance: false, action: 'Ride again', lines: [
    line('TTE', 1.5, 'And next December, I will be checking.'),
  ] },
];

export interface TTEState {
  index: number;
  elapsed: number;
}

export const createTTEState = (): TTEState => ({ index: 0, elapsed: 0 });

export const getBeat = (state: TTEState): TTEBeat => TTE_BEATS[state.index]!;

/** Pure clock step. Overflow carries forward, so frame size does not change the outcome. */
export function tickTTE(state: TTEState, delta: number): TTEState {
  let { index } = state;
  let elapsed = state.elapsed + Math.max(0, delta);
  let beat = TTE_BEATS[index]!;
  while (beat.autoAdvance && elapsed >= beat.durationSec && index < TTE_BEATS.length - 1) {
    elapsed -= beat.durationSec;
    beat = TTE_BEATS[++index]!;
  }
  return { index, elapsed };
}

export const canAdvance = (state: TTEState): boolean => {
  const beat = getBeat(state);
  return !beat.autoAdvance && state.elapsed >= beat.durationSec;
};

/** Player input. At the final beat it returns the state unchanged; the UI then resets the journey. */
export function advanceTTE(state: TTEState): TTEState {
  if (!canAdvance(state) || state.index >= TTE_BEATS.length - 1) return state;
  return { index: state.index + 1, elapsed: 0 };
}

export function getActiveLine(state: TTEState, passenger: Passenger): { speaker: Speaker; text: string } | null {
  const active = [...getBeat(state).lines].reverse().find((l) => state.elapsed >= l.at);
  return active ? { speaker: active.speaker, text: active.text(passenger) } : null;
}
