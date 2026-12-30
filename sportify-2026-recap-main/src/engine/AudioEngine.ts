/**
 * Procedural Web Audio API synthesizer for Sportify Express 2027.
 * Zero external MP3 dependencies: synthesizes Vande Bharat aerodynamic hum,
 * rhythmic rail clatter, gorge wind, monsoon rain, ocean swell, tunnel whoosh,
 * Indian Railways dual-tone horn, station chime, TTE stamp thud, and thermal print feed.
 */
class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private humGain: GainNode | null = null;
  private humOsc: OscillatorNode | null = null;
  private humSubOsc: OscillatorNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private clatterTimer: number | null = null;
  private muted = false;
  private active = false;
  private clatterBeat = 0;

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.55;
      master.connect(ctx.destination);
      this.master = master;

      // 3-second seamless noise buffer
      const length = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        // Mild pink-ish tilt for richer wind/rain
        data[i] = (lastOut + 0.08 * white) / 1.08;
        lastOut = data[i];
      }
      this.noiseBuffer = buf;

      // 1. Vande Bharat aerodynamic electric hum (subtle warm harmonic drone)
      const humFilter = ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.value = 210;

      const humGain = ctx.createGain();
      humGain.gain.value = 0;

      const humOsc = ctx.createOscillator();
      humOsc.type = 'sawtooth';
      humOsc.frequency.value = 54;

      const humSubOsc = ctx.createOscillator();
      humSubOsc.type = 'triangle';
      humSubOsc.frequency.value = 27;

      const subGain = ctx.createGain();
      subGain.gain.value = 0.5;

      humOsc.connect(humFilter);
      humSubOsc.connect(subGain);
      subGain.connect(humFilter);
      humFilter.connect(humGain);
      humGain.connect(master);

      humOsc.start();
      humSubOsc.start();

      this.humGain = humGain;
      this.humOsc = humOsc;
      this.humSubOsc = humSubOsc;

      // 2. Gorge wind / rushing air noise bed
      const windSource = ctx.createBufferSource();
      windSource.buffer = buf;
      windSource.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 340;
      windFilter.Q.value = 1.2;

      const windGain = ctx.createGain();
      windGain.gain.value = 0;

      windSource.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      windSource.start();

      this.windGain = windGain;
      this.windFilter = windFilter;

      // 3. Monsoon rain filtered noise bed
      const rainSource = ctx.createBufferSource();
      rainSource.buffer = buf;
      rainSource.loop = true;

      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'highpass';
      rainFilter.frequency.value = 1400;

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;

      rainSource.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(master);
      rainSource.start();

      this.rainGain = rainGain;
      this.active = true;

      this.startClatterLoop();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    } catch {
      this.ctx = null;
    }
  }

  private startClatterLoop(): void {
    if (this.clatterTimer !== null) return;
    this.clatterTimer = window.setInterval(() => {
      if (!this.ctx || !this.master || this.muted || this.ctx.state !== 'running') return;
      if (!this.active) return;
      const pattern = [0, 110, 290, 400];
      const now = this.ctx.currentTime;
      const offset = pattern[this.clatterBeat % pattern.length] / 1000;
      this.clatterBeat++;
      if (this.clatterBeat % 4 === 0) {
        this.pulseClatter(now + 0.01, 0.035);
        this.pulseClatter(now + 0.13, 0.025);
        this.pulseClatter(now + 0.34, 0.03);
        this.pulseClatter(now + 0.46 + offset * 0.1, 0.02);
      }
    }, 520);
  }

  private pulseClatter(when: number, level: number): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 260;
    filter.Q.value = 2.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(level, when + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.055);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(when, Math.random() * 1.5, 0.08);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.08);
    }
  }

  /** Crossfade biome ambient beds smoothly based on station ID and time dilation. */
  updateAtmosphere(biome: string, phase: string, timeScale: number): void {
    if (!this.ctx || !this.humGain || !this.windGain || !this.rainGain || !this.windFilter || !this.humOsc || !this.humSubOsc) {
      return;
    }
    const t = this.ctx.currentTime;
    const stopped = phase === 'landing' || phase === 'climax';
    const rainBiome = biome === 'konkan_monsoon' || biome === 'western_ghats' || biome === 'dudhsagar_falls';
    const windyBiome = biome === 'chenab_bridge' || biome === 'kalka_shimla' || biome === 'pamban_bridge' || biome === 'thar_desert';
    const isTunnel = phase === 'tunnel';

    const humLevel = stopped ? 0.02 : isTunnel ? 0.14 : 0.085 * (0.45 + 0.55 * timeScale);
    const windLevel = stopped ? 0.08 : isTunnel ? 0.36 : windyBiome ? 0.28 : 0.16;
    const rainLevel = rainBiome ? (biome === 'konkan_monsoon' ? 0.34 : 0.18) : 0.0;

    this.active = !stopped;
    this.humGain.gain.setTargetAtTime(humLevel, t, 0.35);
    this.humOsc.frequency.setTargetAtTime(isTunnel ? 64 : 46 + timeScale * 18, t, 0.4);
    this.humSubOsc.frequency.setTargetAtTime(isTunnel ? 32 : 23 + timeScale * 9, t, 0.4);

    this.windGain.gain.setTargetAtTime(windLevel * (0.5 + 0.5 * timeScale), t, 0.45);
    this.windFilter.frequency.setTargetAtTime(isTunnel ? 190 : biome === 'pamban_bridge' ? 280 : 420, t, 0.5);
    this.rainGain.gain.setTargetAtTime(rainLevel, t, 0.55);
  }

  /** Warm dual-tone Indian Railways locomotive horn blast. */
  playHorn(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;
    const freqs = [293.66, 369.99, 440]; // D4 + F#4 + A4 warm horn chord
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 0.98, t);
      osc.frequency.exponentialRampToValueAtTime(f, t + 0.09);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 920;

      const gain = this.ctx.createGain();
      const peak = idx === 2 ? 0.065 : 0.09;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.14);
      gain.gain.setValueAtTime(peak * 0.9, t + 0.9);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.55);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + 1.6);
    });
  }

  /** Crisp railway platform arrival chime (C5–E5–G5). */
  playChime(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      const start = t + i * 0.16;
      osc.frequency.setValueAtTime(freq, start);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(start);
      osc.stop(start + 0.95);
    });
  }

  /** Heavy rubber-stamp thud for APPROVED • 2027. */
  playStampThud(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.16);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.42, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.26);

    // Crisp ink-pad slap transient
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 950;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.28, t);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.master);
      src.start(t, 0, 0.09);
    }
  }

  /** Thermal dot-matrix paper-feed printing burst. */
  playThermalPrint(): void {
    if (!this.ctx || !this.master || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 16; i++) {
      const when = t + i * 0.11;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1850 + (i % 3) * 340;
      filter.Q.value = 3.2;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.11, when + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.068);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(when, Math.random() * 1.2, 0.08);
    }
  }

  /** Tactile UI click / detent tick. */
  playTick(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.05);
  }
}

export const audioEngine = new ProceduralAudioEngine();
