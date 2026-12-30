import { getAudioLookaheadCount } from '../utils/network';

/**
 * Low-network-resilient, zero-delay city background music engine for Sportify 2026 Recap.
 *
 * Root-cause fixes for Slow 2G / 3G / flaky mobile networks:
 * - All 12 tracks re-encoded to crisp 96 kbps stereo AAC-LC `.m4a` with `-movflags +faststart`
 *   (8.62 MB -> 5.67 MB, Patna & Mumbai loudness-matched cleanly) so audio streams from byte 0.
 * - Strictly prioritizes the active track FIRST: never fires 3 competing `audio.load()`
 *   calls together. Lookahead preloading (`i+1` on slow net, `i+1..i+2` on 4G) waits until
 *   the active track reaches `canplaythrough` (or a short grace timer).
 * - Automatic `canplay` / `canplaythrough` resume + exponential `error`/`stalled` retries
 *   (up to 3 attempts) so slow buffering never leaves a station permanently silent!
 */

const BASE = '/Station%20background%20music/';

export const STATION_MUSIC_TRACKS: readonly string[] = [
  `${BASE}Hyderabad.m4a`,   // 0 - JAN
  `${BASE}Bengaluru.m4a`,   // 1 - FEB
  `${BASE}Mumbai.m4a`,      // 2 - MAR
  `${BASE}Ahemdabad.m4a`,   // 3 - APR (exact disk spelling)
  `${BASE}Rajasthan.m4a`,   // 4 - MAY
  `${BASE}Kashmir.m4a`,     // 5 - JUN
  `${BASE}Delhi.m4a`,       // 6 - JUL
  `${BASE}dehradun.m4a`,    // 7 - AUG (exact disk casing)
  `${BASE}Ayodhya.m4a`,     // 8 - SEP
  `${BASE}Patna.m4a`,       // 9 - OCT
  `${BASE}kolkatta.m4a`,    // 10 - NOV (exact disk spelling/casing)
  `${BASE}Chennai.m4a`,     // 11 - DEC
];

const NORMAL_VOLUME = 0.22;
const DUCKED_VOLUME = 0.065;
const RAMP_TICK_MS = 20;
const RAMP_STEP = 0.045;
const RETRY_DELAYS_MS = [1000, 2500, 5000] as const;

class StationMusicEngineImpl {
  private cache = new Map<number, HTMLAudioElement>();
  private retryCounts = new Map<number, number>();
  private retryTimers = new Map<number, number>();
  private currentAudio: HTMLAudioElement | null = null;
  private currentIndex = -1;
  private muted = false;
  private ducked = false;
  private active = false;
  private rampTimer: number | null = null;
  private lookaheadTimer: number | null = null;

  private getTargetVolume(): number {
    if (!this.active || this.muted) return 0;
    return this.ducked ? DUCKED_VOLUME : NORMAL_VOLUME;
  }

  private tryPlayCurrent(audio: HTMLAudioElement, index: number): void {
    if (!this.active || this.muted || index !== this.currentIndex) return;
    if (!audio.paused) return;
    audio.volume = this.getTargetVolume();
    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Autoplay or buffering abort — `canplay` handler or next gesture will retry cleanly
      });
    }
    this.ensureRampLoop();
  }

  private scheduleRetry(audio: HTMLAudioElement, index: number, bustCache: boolean): void {
    if (typeof window === 'undefined') return;
    if (this.retryTimers.has(index)) return;
    const count = this.retryCounts.get(index) ?? 0;
    if (count >= RETRY_DELAYS_MS.length) return;
    this.retryCounts.set(index, count + 1);
    const delay = RETRY_DELAYS_MS[count];

    const tid = window.setTimeout(() => {
      this.retryTimers.delete(index);
      if (!this.active || index !== this.currentIndex) return;
      if (bustCache) {
        const base = STATION_MUSIC_TRACKS[index];
        audio.src = `${base}?r=${count + 1}`;
      }
      try {
        audio.load();
      } catch {
        // ignore
      }
      this.tryPlayCurrent(audio, index);
    }, delay);
    this.retryTimers.set(index, tid);
  }

  private attachResilience(audio: HTMLAudioElement, index: number): void {
    audio.addEventListener('canplay', () => {
      if (index === this.currentIndex && this.active && !this.muted && audio.paused) {
        this.tryPlayCurrent(audio, index);
      }
    });

    audio.addEventListener('canplaythrough', () => {
      this.retryCounts.delete(index);
      if (index === this.currentIndex && this.active) {
        this.scheduleLookahead(index, 120);
      }
    });

    audio.addEventListener('stalled', () => {
      if (index === this.currentIndex && this.active && !this.muted && audio.readyState < 3) {
        this.scheduleRetry(audio, index, false);
      }
    });

    audio.addEventListener('error', () => {
      if (index === this.currentIndex && this.active) {
        this.scheduleRetry(audio, index, true);
      }
    });
  }

  private getOrCreate(index: number): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (index < 0 || index >= STATION_MUSIC_TRACKS.length) return null;

    let audio = this.cache.get(index);
    if (!audio) {
      audio = new Audio(STATION_MUSIC_TRACKS[index]);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
      this.attachResilience(audio, index);
      this.cache.set(index, audio);
      try {
        audio.load();
      } catch {
        // ignore preload hiccups
      }
    }
    return audio;
  }

  private clearLookaheadTimer(): void {
    if (this.lookaheadTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.lookaheadTimer);
      this.lookaheadTimer = null;
    }
  }

  private scheduleLookahead(index: number, delayMs: number): void {
    if (typeof window === 'undefined') return;
    this.clearLookaheadTimer();
    this.lookaheadTimer = window.setTimeout(() => {
      this.lookaheadTimer = null;
      const ahead = getAudioLookaheadCount();
      for (let off = 1; off <= ahead; off++) {
        if (index + off < STATION_MUSIC_TRACKS.length) {
          this.getOrCreate(index + off);
        }
      }
    }, delayMs);
  }

  /** Preload ONLY the immediate target track (never steal slow-net bandwidth from active audio). */
  preload(index: number): void {
    this.getOrCreate(index);
  }

  /** Prime ONLY Station 0 (`Hyderabad.m4a`) inside the Entry user gesture so boarding is instant. */
  unlock(): void {
    this.getOrCreate(0);
  }

  private hardStop(audio: HTMLAudioElement | null): void {
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = 0;
    } catch {
      // ignore
    }
  }

  private ensureRampLoop(): void {
    if (this.rampTimer !== null || typeof window === 'undefined') return;
    this.rampTimer = window.setInterval(() => {
      const target = this.getTargetVolume();
      if (!this.currentAudio) {
        if (this.rampTimer !== null) {
          window.clearInterval(this.rampTimer);
          this.rampTimer = null;
        }
        return;
      }

      const diff = target - this.currentAudio.volume;
      if (Math.abs(diff) <= RAMP_STEP) {
        this.currentAudio.volume = target;
        if (target === 0 && !this.active) {
          this.hardStop(this.currentAudio);
        }
        if (this.rampTimer !== null) {
          window.clearInterval(this.rampTimer);
          this.rampTimer = null;
        }
      } else {
        this.currentAudio.volume = Math.max(
          0,
          Math.min(1, this.currentAudio.volume + Math.sign(diff) * RAMP_STEP),
        );
      }
    }, RAMP_TICK_MS);
  }

  /**
   * Immediately stops the previous station track and starts `index` with zero delay.
   * Safe to call directly inside `Board Express`, `STAMP & DEPART`, and `useEffect`.
   */
  setStation(index: number): void {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    if (index < 0 || index >= STATION_MUSIC_TRACKS.length) {
      this.stopImmediate();
      return;
    }

    this.active = true;
    this.clearLookaheadTimer();

    // Already on this exact track (e.g. `advanceTo(i)` fired on click, then `App` effect ran)
    if (index === this.currentIndex && this.currentAudio) {
      if (!this.muted && this.currentAudio.paused) {
        this.tryPlayCurrent(this.currentAudio, index);
      }
      if (this.currentAudio.readyState >= 3) {
        this.scheduleLookahead(index, 250);
      } else {
        this.scheduleLookahead(index, 3000);
      }
      this.ensureRampLoop();
      return;
    }

    // Stop previous track immediately so there is zero muddy bleed between cities
    if (this.currentAudio && this.currentAudio !== this.cache.get(index)) {
      this.hardStop(this.currentAudio);
    }

    this.currentIndex = index;
    const nextAudio = this.getOrCreate(index);
    this.currentAudio = nextAudio;
    if (!nextAudio) return;

    try {
      nextAudio.currentTime = 0;
    } catch {
      // safe before metadata loads
    }

    const startVol = this.muted ? 0 : Math.min(this.getTargetVolume(), 0.14);
    nextAudio.volume = startVol;

    if (!this.muted) {
      this.tryPlayCurrent(nextAudio, index);
    }

    // Defer lookahead download so the active track gets 100% of slow-net bandwidth first!
    this.scheduleLookahead(index, nextAudio.readyState >= 3 ? 300 : 3200);
    this.ensureRampLoop();
  }

  /** Alias for `setStation` intended to be called synchronously inside departure button clicks. */
  advanceTo(nextIndex: number): void {
    this.setStation(nextIndex);
  }

  resumeIfActive(): void {
    if (!this.active || this.muted || !this.currentAudio) return;
    if (this.currentAudio.paused) {
      this.tryPlayCurrent(this.currentAudio, this.currentIndex);
    }
    this.ensureRampLoop();
  }

  setDucked(ducked: boolean): void {
    if (this.ducked === ducked) return;
    this.ducked = ducked;
    this.ensureRampLoop();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted && this.currentAudio) {
      this.currentAudio.volume = 0;
    } else if (!muted && this.active && this.currentAudio) {
      this.tryPlayCurrent(this.currentAudio, this.currentIndex);
    }
    this.ensureRampLoop();
  }

  stopImmediate(): void {
    this.active = false;
    this.ducked = false;
    this.currentIndex = -1;
    this.clearLookaheadTimer();
    for (const tid of this.retryTimers.values()) {
      window.clearTimeout(tid);
    }
    this.retryTimers.clear();
    if (this.rampTimer !== null) {
      window.clearInterval(this.rampTimer);
      this.rampTimer = null;
    }
    if (this.currentAudio) {
      this.hardStop(this.currentAudio);
      this.currentAudio = null;
    }
  }

  stop(): void {
    this.stopImmediate();
  }
}

export const stationMusic = new StationMusicEngineImpl();
