import type { PassengerData } from '../types/journey';
import { buildPassId, type BoardingPassThemeId } from '../ui/BoardingPass2027';

export const TICKET_CACHE_KEY = 'sportify_2026_recap_ticket_v1';

export interface SavedTicketRecord {
  passenger: Partial<PassengerData>;
  styleId: BoardingPassThemeId;
  passId: string;
  generatedAt: string;
}

const VALID_THEMES = new Set<BoardingPassThemeId>(['cyber', 'saffron', 'gold', 'cyan', 'mono']);

export function saveGeneratedTicket(
  passenger: Partial<PassengerData>,
  styleId: BoardingPassThemeId,
): SavedTicketRecord | null {
  if (typeof window === 'undefined') return null;
  const record: SavedTicketRecord = {
    passenger: { ...passenger },
    styleId: VALID_THEMES.has(styleId) ? styleId : 'cyber',
    passId: buildPassId(passenger),
    generatedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(TICKET_CACHE_KEY, JSON.stringify(record));
    return record;
  } catch {
    return null;
  }
}

export function loadGeneratedTicket(): SavedTicketRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(TICKET_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedTicketRecord>;
    if (!parsed || typeof parsed !== 'object' || !parsed.passenger || !parsed.generatedAt) {
      return null;
    }
    const styleId: BoardingPassThemeId =
      parsed.styleId && VALID_THEMES.has(parsed.styleId) ? parsed.styleId : 'cyber';
    return {
      passenger: parsed.passenger,
      styleId,
      passId: typeof parsed.passId === 'string' && parsed.passId ? parsed.passId : buildPassId(parsed.passenger),
      generatedAt: parsed.generatedAt,
    };
  } catch {
    return null;
  }
}

export function updateSavedTicketStyle(styleId: BoardingPassThemeId): SavedTicketRecord | null {
  const existing = loadGeneratedTicket();
  if (!existing) return null;
  return saveGeneratedTicket(existing.passenger, styleId);
}

export function clearGeneratedTicket(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(TICKET_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}
