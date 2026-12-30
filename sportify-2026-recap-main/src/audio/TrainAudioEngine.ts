import type { AmbientKind } from '../types/scene2d';

/**
 * Pure Web Audio API procedural sound engine for Sportify Express 2027.
 * Zero external MP3 dependencies. Unlocked cleanly on `Enter the Station`.
 * - Filtered pink/brown noise cabin hum scaled to live speed (km/h)
 * - Dynamic rhythmic "clack-clack... clack-clack" rail-joint pulse
 * - Dual-tone Vande Bharat departure horn
 * - Pneumatic air-brake hiss on station arrival
 * - Soft electronic sliding door chime
 * - Crisp metallic ticket-punch stamp click
 * - Subtle Indian Railways brass station bell + climate wind/rain bed
 */
class TrainAudioEngineImpl {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;

  private humGain: GainNode | null = null;
  private humFilter: BiquadFilterNode | null = null;
  private atmoGain: GainNode | null = null;
  private atmoFilter: BiquadFilterNode | null = null;
  private surfGain: GainNode | null = null;
  private waterfallGain: GainNode | null = null;
  private desertGain: GainNode | null = null;
  private alpineGain: GainNode | null = null;
  private riverGain: GainNode | null = null;
  private creditsTimer: number | null = null;
  private creditsStep = 0;

  private muted = false;
  private speed = 0; // 0..1 normalized (1.0 ≈ 160 km/h)
  private ambient: AmbientKind = 'city';
  private nextClackAt = 0;
  private clackTimer: number | null = null;

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.6;
      master.connect(ctx.destination);
      this.master = master;

      // Seamless 3.5s warm brown-pink noise buffer
      const len = Math.floor(ctx.sampleRate * 3.5);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = (b0 + 0.042 * w) / 1.042;
        b1 = (b1 + 0.14 * w) / 1.14;
        data[i] = (b0 * 2.3 + b1 * 0.62) * 0.52;
      }
      this.noiseBuf = buf;

      // Continuous cabin hum bed
      const humSrc = ctx.createBufferSource();
      humSrc.buffer = buf;
      humSrc.loop = true;

      const humFilter = ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.value = 175;

      const humGain = ctx.createGain();
      humGain.gain.value = 0.05;

      humSrc.connect(humFilter);
      humFilter.connect(humGain);
      humGain.connect(master);
      humSrc.start();

      this.humFilter = humFilter;
      this.humGain = humGain;

      // Tailored wind / rain / coastal hiss bed
      const atmoSrc = ctx.createBufferSource();
      atmoSrc.buffer = buf;
      atmoSrc.loop = true;

      const atmoFilter = ctx.createBiquadFilter();
      atmoFilter.type = 'bandpass';
      atmoFilter.frequency.value = 540;
      atmoFilter.Q.value = 0.65;

      const atmoGain = ctx.createGain();
      atmoGain.gain.value = 0.03;

      atmoSrc.connect(atmoFilter);
      atmoFilter.connect(atmoGain);
      atmoGain.connect(master);
      atmoSrc.start();

      this.atmoFilter = atmoFilter;
      this.atmoGain = atmoGain;

      // Subtle rolling ocean-surf bed (slow LFO modulating low-passed coastal noise)
      const surfSrc = ctx.createBufferSource();
      surfSrc.buffer = buf;
      surfSrc.loop = true;

      const surfFilter = ctx.createBiquadFilter();
      surfFilter.type = 'lowpass';
      surfFilter.frequency.value = 340;

      const surfGain = ctx.createGain();
      surfGain.gain.value = 0.0001;

      const surfLfo = ctx.createOscillator();
      surfLfo.type = 'sine';
      surfLfo.frequency.value = 0.14; // calm ~7s rolling wave swell
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 180;
      surfLfo.connect(lfoDepth);
      lfoDepth.connect(surfFilter.frequency);
      surfLfo.start();

      surfSrc.connect(surfFilter);
      surfFilter.connect(surfGain);
      surfGain.connect(master);
      surfSrc.start();
      this.surfGain = surfGain;

      // Rushing Dudhsagar waterfall + rainforest drizzle bed
      const wfSrc = ctx.createBufferSource();
      wfSrc.buffer = buf;
      wfSrc.loop = true;

      const wfFilter = ctx.createBiquadFilter();
      wfFilter.type = 'bandpass';
      wfFilter.frequency.value = 680;
      wfFilter.Q.value = 0.52;

      const wfGain = ctx.createGain();
      wfGain.gain.value = 0.0001;

      wfSrc.connect(wfFilter);
      wfFilter.connect(wfGain);
      wfGain.connect(master);
      wfSrc.start();
      this.waterfallGain = wfGain;

      // Subtle whistling open-plains & desert wind bed (Legs 04 & 05)
      const dSrc = ctx.createBufferSource();
      dSrc.buffer = buf;
      dSrc.loop = true;

      const dFilter = ctx.createBiquadFilter();
      dFilter.type = 'bandpass';
      dFilter.frequency.value = 410;
      dFilter.Q.value = 1.1;

      const dLfo = ctx.createOscillator();
      dLfo.type = 'sine';
      dLfo.frequency.value = 0.09;
      const dDepth = ctx.createGain();
      dDepth.gain.value = 140;
      dLfo.connect(dDepth);
      dDepth.connect(dFilter.frequency);
      dLfo.start();

      const dGain = ctx.createGain();
      dGain.gain.value = 0.0001;
      dSrc.connect(dFilter);
      dFilter.connect(dGain);
      dGain.connect(master);
      dSrc.start();
      this.desertGain = dGain;

      // Crisp high-altitude Chenab gorge wind bed (Leg 06)
      const aSrc = ctx.createBufferSource();
      aSrc.buffer = buf;
      aSrc.loop = true;

      const aFilter = ctx.createBiquadFilter();
      aFilter.type = 'bandpass';
      aFilter.frequency.value = 720;
      aFilter.Q.value = 1.65;

      const aLfo = ctx.createOscillator();
      aLfo.type = 'sine';
      aLfo.frequency.value = 0.16;
      const aDepth = ctx.createGain();
      aDepth.gain.value = 260;
      aLfo.connect(aDepth);
      aDepth.connect(aFilter.frequency);
      aLfo.start();

      const aGain = ctx.createGain();
      aGain.gain.value = 0.0001;
      aSrc.connect(aFilter);
      aFilter.connect(aGain);
      aGain.connect(master);
      aSrc.start();
      this.alpineGain = aGain;

      // Calm twilight river hush bed (Legs 08, 09, 10)
      const rSrc = ctx.createBufferSource();
      rSrc.buffer = buf;
      rSrc.loop = true;

      const rFilter = ctx.createBiquadFilter();
      rFilter.type = 'lowpass';
      rFilter.frequency.value = 290;

      const rLfo = ctx.createOscillator();
      rLfo.type = 'sine';
      rLfo.frequency.value = 0.11;
      const rDepth = ctx.createGain();
      rDepth.gain.value = 95;
      rLfo.connect(rDepth);
      rDepth.connect(rFilter.frequency);
      rLfo.start();

      const rGain = ctx.createGain();
      rGain.gain.value = 0.0001;
      rSrc.connect(rFilter);
      rFilter.connect(rGain);
      rGain.connect(master);
      rSrc.start();
      this.riverGain = rGain;

      this.startClackScheduler();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      this.applyAtmosphere();
    } catch {
      this.ctx = null;
    }
  }

  private startClackScheduler(): void {
    if (this.clackTimer !== null) return;
    this.clackTimer = window.setInterval(() => {
      if (!this.ctx || !this.master || !this.noiseBuf || this.muted || this.ctx.state !== 'running') return;
      if (this.speed < 0.08) return;
      const now = performance.now();
      if (now < this.nextClackAt) return;

      // Cadence & pitch follow actual train speed
      const intervalMs = 1180 - Math.min(1, this.speed) * 700;
      this.nextClackAt = now + intervalMs;

      const t = this.ctx.currentTime;
      const vol = 0.075 + this.speed * 0.14;
      const freq = 240 + this.speed * 155;
      this.pulseJoint(t + 0.005, vol, freq);
      this.pulseJoint(t + 0.092 - this.speed * 0.025, vol * 0.78, freq * 1.14);
      this.pulseJoint(t + 0.252 - this.speed * 0.075, vol * 0.92, freq * 0.96);
      this.pulseJoint(t + 0.335 - this.speed * 0.095, vol * 0.74, freq * 1.1);
    }, 40);
  }

  private pulseJoint(when: number, level: number, freq: number): void {
    if (!this.ctx || !this.master || !this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 3.0;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(level, when + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.056);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(when, Math.random() * 1.6, 0.08);
  }

  setSpeed(normalizedSpeed: number): void {
    this.speed = Math.max(0, Math.min(1.3, normalizedSpeed));
    if (!this.ctx || !this.humGain || !this.humFilter) return;
    const t = this.ctx.currentTime;
    const level = 0.048 + this.speed * 0.24;
    const cutoff = 155 + this.speed * 290;
    this.humGain.gain.setTargetAtTime(level, t, 0.14);
    this.humFilter.frequency.setTargetAtTime(cutoff, t, 0.16);
  }

  setAmbient(ambient: AmbientKind): void {
    if (this.ambient === ambient) return;
    this.ambient = ambient;
    this.applyAtmosphere();
  }

  private applyAtmosphere(): void {
    if (!this.ctx || !this.atmoGain || !this.atmoFilter) return;
    const t = this.ctx.currentTime;
    // 0.38s exponential constant ≈ smooth 1.2s perceptual crossfade
    switch (this.ambient) {
      case 'monsoon':
        this.atmoFilter.type = 'highpass';
        this.atmoFilter.frequency.setTargetAtTime(1180, t, 0.38);
        this.atmoGain.gain.setTargetAtTime(0.22, t, 0.38);
        break;
      case 'mountain':
        this.atmoFilter.type = 'bandpass';
        this.atmoFilter.frequency.setTargetAtTime(380, t, 0.38);
        this.atmoGain.gain.setTargetAtTime(0.16, t, 0.38);
        break;
      case 'coastal':
        this.atmoFilter.type = 'bandpass';
        this.atmoFilter.frequency.setTargetAtTime(290, t, 0.38);
        this.atmoGain.gain.setTargetAtTime(0.14, t, 0.38);
        break;
      case 'night':
        this.atmoFilter.type = 'lowpass';
        this.atmoFilter.frequency.setTargetAtTime(320, t, 0.38);
        this.atmoGain.gain.setTargetAtTime(0.08, t, 0.38);
        break;
      default:
        this.atmoFilter.type = 'bandpass';
        this.atmoFilter.frequency.setTargetAtTime(520, t, 0.38);
        this.atmoGain.gain.setTargetAtTime(0.055, t, 0.38);
    }
  }

  /** Smoothly fades every environmental ambience layer across a 1.2s transition. */
  fadeOutAmbience(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.surfGain?.gain.setTargetAtTime(0.0001, t, 0.36);
    this.waterfallGain?.gain.setTargetAtTime(0.0001, t, 0.36);
    this.desertGain?.gain.setTargetAtTime(0.0001, t, 0.36);
    this.alpineGain?.gain.setTargetAtTime(0.0001, t, 0.36);
    this.riverGain?.gain.setTargetAtTime(0.0001, t, 0.36);
    this.atmoGain?.gain.setTargetAtTime(0.03, t, 0.38);
  }

  /** Smoothly crossfades a quiet rolling ocean-wave bed beneath coastal scenes (Leg 01 Pamban). */
  setOceanSurf(level: number): void {
    if (!this.ctx || !this.surfGain) return;
    const clamped = Math.max(0.0001, Math.min(0.24, level));
    this.surfGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.38);
  }

  /** Smoothly crossfades rushing waterfall + soft drizzle bed (Leg 02 Dudhsagar). */
  setWaterfall(level: number): void {
    if (!this.ctx || !this.waterfallGain) return;
    const clamped = Math.max(0.0001, Math.min(0.32, level));
    this.waterfallGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.38);
  }

  /** Smoothly crossfades open-plains / Thar desert breeze bed (Legs 04 & 05). */
  setDesertWind(level: number): void {
    if (!this.ctx || !this.desertGain) return;
    const clamped = Math.max(0.0001, Math.min(0.24, level));
    this.desertGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.38);
  }

  /** Smoothly crossfades crisp high-altitude Chenab gorge wind (Leg 06). */
  setAlpineWind(level: number): void {
    if (!this.ctx || !this.alpineGain) return;
    const clamped = Math.max(0.0001, Math.min(0.26, level));
    this.alpineGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.38);
  }

  /** Smoothly crossfades calm twilight/night river bed (Legs 08, 09, 10). */
  setRiverNight(level: number): void {
    if (!this.ctx || !this.riverGain) return;
    const clamped = Math.max(0.0001, Math.min(0.22, level));
    this.riverGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.38);
  }

  /** Distant muffled monsoon thunder roll (Leg 07 Delhi). */
  playLightningThunder(): void {
    if (!this.ctx || !this.master || !this.noiseBuf || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(160, t);
    lp.frequency.exponentialRampToValueAtTime(75, t + 1.8);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    src.start(t, 0.1, 2.2);
  }

  /** Soft distant resonant brass temple bell along Varanasi ghats (Leg 09). */
  playTempleBell(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;
    [523.25, 1046.5, 1567.98].forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const g = this.ctx.createGain();
      const peak = i === 0 ? 0.12 : i === 1 ? 0.055 : 0.025;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4 - i * 0.4);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 2.45);
    });
  }

  /** Warm celebratory terminal chime chord upon return to Chennai (Leg 12 finale). */
  playCelebrationChime(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      const s = t + i * 0.12;
      osc.frequency.setValueAtTime(freq, s);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(0.11, s + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 1.6);
      osc.connect(g);
      g.connect(this.master);
      osc.start(s);
      osc.stop(s + 1.65);
    });
  }

  /** Brief echoed mountain-tunnel reverb sweep. */
  playTunnelEcho(): void {
    if (!this.ctx || !this.master || !this.noiseBuf || this.muted) return;
    const t = this.ctx.currentTime;
    [0, 0.19].forEach((delay, idx) => {
      if (!this.ctx || !this.master || !this.noiseBuf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(idx === 0 ? 185 : 240, t + delay);
      bp.Q.value = 1.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + delay);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.3 : 0.14, t + delay + 0.16);
      g.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.65);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(t + delay, 0.25, 0.72);
    });
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.6, this.ctx.currentTime, 0.08);
    }
  }

  /** Dual-tone Vande Bharat departure horn. */
  playHorn(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;
    [293.66, 369.99].forEach((freq) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq * 0.985, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.09);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(780, t);
      lp.frequency.exponentialRampToValueAtTime(980, t + 0.25);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.115, t + 0.11);
      g.gain.setValueAtTime(0.105, t + 0.95);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);

      osc.connect(lp);
      lp.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 1.65);
    });
  }

  /** Pneumatic air-brake hiss on station arrival. */
  playAirBrake(): void {
    if (!this.ctx || !this.master || !this.noiseBuf || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2800, t);
    bp.frequency.exponentialRampToValueAtTime(920, t + 1.15);
    bp.Q.value = 1.8;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(t, 0.2, 1.3);
  }

  /** Soft electronic sliding door chime. */
  playDoorChime(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;
    [659.25, 523.25].forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const s = t + i * 0.17;
      osc.frequency.setValueAtTime(freq, s);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(0.15, s + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.56);
      osc.connect(g);
      g.connect(this.master);
      osc.start(s);
      osc.stop(s + 0.6);
    });
  }

  /** Subtle Indian Railways brass platform bell on arrival. */
  playStationBell(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;
    [880, 1318.5].forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      const s = t + i * 0.02;
      osc.frequency.setValueAtTime(freq, s);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.13 : 0.07, s + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 1.25);
      osc.connect(g);
      g.connect(this.master);
      osc.start(s);
      osc.stop(s + 1.3);
    });
  }

  /** Crisp metallic ticket-punch stamp click when answering a station question. */
  playTicketPunch(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;

    // Punch body thud
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1420, t);
    osc.frequency.exponentialRampToValueAtTime(210, t + 0.055);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.085);

    // Metallic snap
    if (this.noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2400;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.32, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      src.connect(hp);
      hp.connect(ng);
      ng.connect(this.master);
      src.start(t, 0.1, 0.055);
    }
  }

  /** Soft ascending entry chime when stepping into MGR Chennai Central. */
  playEntryChime(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const s = t + i * 0.11;
      osc.frequency.setValueAtTime(freq, s);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(0.11 - i * 0.015, s + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.92);
      osc.connect(g);
      g.connect(this.master);
      osc.start(s);
      osc.stop(s + 0.96);
    });
  }

  /** Subtle wet-stone footsteps synchronized across the 2.2s first-person walk-in. */
  playFootsteps(count = 4, spacingSec = 0.44): void {
    if (!this.ctx || !this.master || !this.noiseBuf || this.muted) return;
    const t0 = this.ctx.currentTime;
    for (let i = 0; i < count; i++) {
      const s = t0 + 0.12 + i * spacingSec;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(i % 2 === 0 ? 480 : 540, s);
      bp.Q.value = 1.6;

      const g = this.ctx.createGain();
      const peak = 0.095 + (i / count) * 0.03;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(peak, s + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.13);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(s, Math.random() * 1.4, 0.16);
    }
  }

  /** Gentle ambient piano/chime progression played quietly during Post-Credits Roll. */
  setCreditsMusic(active: boolean): void {
    if (!active) {
      if (this.creditsTimer !== null) {
        window.clearInterval(this.creditsTimer);
        this.creditsTimer = null;
      }
      return;
    }
    if (this.creditsTimer !== null) return;

    const chords = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [146.83, 220.0, 261.63, 329.63], // Dm9
      [233.08, 293.66, 349.23, 440.0], // Bbmaj7
      [196.0, 261.63, 329.63, 392.0], // C/G
    ];
    const playChord = () => {
      if (!this.ctx || !this.master || this.muted || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const notes = chords[this.creditsStep % chords.length];
      this.creditsStep += 1;
      notes.forEach((freq, i) => {
        if (!this.ctx || !this.master) return;
        const osc = this.ctx.createOscillator();
        osc.type = i === 0 ? 'sine' : 'triangle';
        const s = t + i * 0.22;
        osc.frequency.setValueAtTime(freq, s);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1100, s);
        const g = this.ctx.createGain();
        const peak = i === 0 ? 0.048 : 0.026;
        g.gain.setValueAtTime(0.0001, s);
        g.gain.linearRampToValueAtTime(peak, s + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 2.8);
        osc.connect(lp);
        lp.connect(g);
        g.connect(this.master);
        osc.start(s);
        osc.stop(s + 2.85);
      });
    };

    playChord();
    this.creditsTimer = window.setInterval(playChord, 2650);
  }

  /** Subtle whoosh during climate-zone tunnel transitions. */
  playTunnelWhoosh(): void {
    if (!this.ctx || !this.master || !this.noiseBuf || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(210, t);
    bp.frequency.exponentialRampToValueAtTime(520, t + 0.4);
    bp.frequency.exponentialRampToValueAtTime(170, t + 1.0);
    bp.Q.value = 1.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.26, t + 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(t, 0.25, 1.1);
  }
}

export const trainAudio = new TrainAudioEngineImpl();
