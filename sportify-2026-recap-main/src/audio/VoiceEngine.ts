import { stationMusic } from './StationMusicEngine';
import { isConstrainedNetwork } from '../utils/network';

/**
 * Hybrid voice engine for Sportify 2026 Recap.
 * Prefers the recorded MP3 voice clips in `public/media/` and falls back
 * gracefully to native Web Speech API (`en-IN` when available) if a clip fails
 * to load or play (unless `noTtsFallback` is set, e.g., initial landing mount).
 * Automatically ducks city background music while voiceovers play.
 */
export const VOICE_CLIPS = {
  intro: '/media/intro-welcome.mp3',
  jan: '/media/q-01-jan.mp3',
  feb: '/media/q-02-feb.mp3',
  mar: '/media/q-03-mar.mp3',
  apr: '/media/q-04-apr.mp3',
  may: '/media/q-05-may.mp3',
  jun: '/media/q-06-jun.mp3',
  jul: '/media/q-07-jul.mp3',
  aug: '/media/q-08-aug.mp3',
  sep: '/media/q-09-sep.mp3',
  oct: '/media/q-10-oct.mp3',
  nov: '/media/q-11-nov.mp3',
  novRoast1: '/media/nov-roast-1.mp3',
  novRoast2: '/media/nov-roast-2.mp3',
  novRoast3: '/media/nov-roast-3.mp3',
  novRoast4: '/media/nov-roast-4.mp3',
  tteGreet: '/media/tte-greet.mp3',
  tteAsk: '/media/tte-ask.mp3',
  tteNo1: '/media/tte-no-1.mp3',
  tteNo2: '/media/tte-no-2.mp3',
  tteNo3: '/media/tte-no-3.mp3',
  tteNo4: '/media/tte-no-4.mp3',
  tteNo5: '/media/tte-no-5.mp3',
  tteYes: '/media/tte-yes.mp3',
} as const;

export interface VoicePlayOpts {
  rate?: number;
  pitch?: number;
  volume?: number;
  noTtsFallback?: boolean;
  onPlay?: () => void;
  onBlocked?: () => void;
  onEnd?: () => void;
}

class VoiceEngineImpl {
  private muted = false;
  private fallbackTimer: number | null = null;
  private activeAudio: HTMLAudioElement | null = null;
  private preloadCache = new Map<string, HTMLAudioElement>();
  private playToken = 0;

  /** Preload upcoming station question voiceovers so mobile playback starts immediately without lag. */
  preloadStationVoices(stationIndex: number): void {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    const ordered: readonly string[] = [
      VOICE_CLIPS.jan, VOICE_CLIPS.feb, VOICE_CLIPS.mar, VOICE_CLIPS.apr,
      VOICE_CLIPS.may, VOICE_CLIPS.jun, VOICE_CLIPS.jul, VOICE_CLIPS.aug,
      VOICE_CLIPS.sep, VOICE_CLIPS.oct, VOICE_CLIPS.nov, VOICE_CLIPS.tteGreet,
    ];
    const lookahead = isConstrainedNetwork() ? 0 : 1;
    for (let offset = 0; offset <= lookahead; offset++) {
      const src = ordered[stationIndex + offset];
      if (!src || this.preloadCache.has(src)) continue;
      const a = new Audio(src);
      a.preload = 'auto';
      try { a.load(); } catch { /* ignore */ }
      this.preloadCache.set(src, a);
    }
    if (stationIndex === 10) {
      for (const r of [VOICE_CLIPS.novRoast1, VOICE_CLIPS.novRoast2, VOICE_CLIPS.novRoast3, VOICE_CLIPS.novRoast4]) {
        if (this.preloadCache.has(r)) continue;
        const a = new Audio(r);
        a.preload = 'auto';
        try { a.load(); } catch { /* ignore */ }
        this.preloadCache.set(r, a);
      }
    }
  }

  private pickVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;
    const inMale = voices.find((v) => /en-IN/i.test(v.lang) && /ravi|prabhat|male|david|rishi|arjun/i.test(v.name));
    if (inMale) return inMale;
    const inAny = voices.find((v) => /en-IN/i.test(v.lang));
    if (inAny) return inAny;
    const enMale = voices.find((v) => /^en/i.test(v.lang) && /male|daniel|david|mark|alex|george|oliver/i.test(v.name));
    if (enMale) return enMale;
    return voices.find((v) => /^en/i.test(v.lang)) ?? voices[0];
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.cancel();
  }

  cancel(): void {
    this.playToken += 1;
    if (this.fallbackTimer !== null) {
      window.clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    if (this.activeAudio) {
      try {
        this.activeAudio.onended = null;
        this.activeAudio.onerror = null;
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {
        // Ignore restricted browser states
      }
      this.activeAudio = null;
    }
    stationMusic.setDucked(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore restricted browser states
      }
    }
  }

  playClip(src: string, fallbackText?: string, opts?: VoicePlayOpts): void {
    this.cancel();
    const token = this.playToken;

    if (this.muted || typeof window === 'undefined' || typeof Audio === 'undefined') {
      if (opts?.onEnd) {
        this.fallbackTimer = window.setTimeout(() => {
          if (this.playToken !== token) return;
          this.fallbackTimer = null;
          opts.onEnd?.();
        }, 1200);
      }
      return;
    }

    let settled = false;
    const fallback = () => {
      if (settled || this.playToken !== token) return;
      settled = true;
      if (this.activeAudio) {
        this.activeAudio.onended = null;
        this.activeAudio.onerror = null;
        this.activeAudio = null;
      }
      if (fallbackText && !opts?.noTtsFallback) {
        this.speak(fallbackText, opts);
      } else {
        opts?.onBlocked?.();
        opts?.onEnd?.();
      }
    };

    try {
      const cached = this.preloadCache.get(src);
      const audio = cached ?? new Audio(src);
      if (!cached) {
        audio.preload = 'auto';
      } else {
        try { audio.currentTime = 0; } catch { /* ignore */ }
      }
      audio.volume = Math.max(0, Math.min(1, opts?.volume ?? 1));
      this.activeAudio = audio;

      audio.onended = () => {
        if (settled || this.playToken !== token) return;
        settled = true;
        this.activeAudio = null;
        stationMusic.setDucked(false);
        opts?.onEnd?.();
      };
      audio.onerror = fallback;

      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (this.playToken !== token) return;
          stationMusic.setDucked(true);
          opts?.onPlay?.();
        }).catch(fallback);
      } else {
        stationMusic.setDucked(true);
        opts?.onPlay?.();
      }
    } catch {
      fallback();
    }
  }

  speak(
    text: string,
    opts?: VoicePlayOpts,
  ): void {
    this.cancel();
    const token = this.playToken;
    const estMs = Math.min(6200, Math.max(1800, text.length * 46));
    const scheduleFallback = () => {
      if (!opts?.onEnd) return;
      this.fallbackTimer = window.setTimeout(() => {
        if (this.playToken !== token) return;
        this.fallbackTimer = null;
        opts.onEnd?.();
      }, estMs);
    };

    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      scheduleFallback();
      return;
    }

    try {
      const utter = new SpeechSynthesisUtterance(text);
      const voice = this.pickVoice();
      if (voice) utter.voice = voice;
      utter.lang = voice?.lang || 'en-IN';
      utter.rate = opts?.rate ?? 0.96;
      utter.pitch = opts?.pitch ?? 0.95;
      utter.volume = Math.max(0, Math.min(1, opts?.volume ?? 0.95));

      let settled = false;
      const done = () => {
        if (settled || this.playToken !== token) return;
        settled = true;
        stationMusic.setDucked(false);
        if (this.fallbackTimer !== null) {
          window.clearTimeout(this.fallbackTimer);
          this.fallbackTimer = null;
        }
        opts?.onEnd?.();
      };

      utter.onend = done;
      utter.onerror = done;
      stationMusic.setDucked(true);
      window.speechSynthesis.speak(utter);

      // Guard against Chrome stalled utterances
      this.fallbackTimer = window.setTimeout(done, estMs + 2600);
    } catch {
      scheduleFallback();
    }
  }
}

export const voiceEngine = new VoiceEngineImpl();
