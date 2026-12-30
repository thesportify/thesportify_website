import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Maximize2, Minimize2, Play, RotateCcw, RotateCw, Ticket, Volume2, VolumeX } from 'lucide-react';
import { VandeBharat2D } from './VandeBharat2D';
import { AOContactBand, AnamorphicFlare, GodRays, HalationHalo, MistRibbons, VolumetricClouds } from './EnvVFX2D';
import { trainAudio } from '../audio/TrainAudioEngine';
import { voiceEngine, VOICE_CLIPS } from '../audio/VoiceEngine';
import { stationMusic } from '../audio/StationMusicEngine';
import { audioEngine } from '../engine/AudioEngine';
import { RailTrack2D } from './RailTrack2D';
import { useJourneyStore } from '../state/useJourneyStore';
import { useFullscreenRotate } from '../hooks/useFullscreenRotate';
import type { SavedTicketRecord } from '../state/ticketCache';

export interface ChennaiCentral2DProps {
  /** Path to Sportify logo image rendered cleanly inside the illuminated billboard. */
  logoUrl?: string;
  /** Cached final 2027 pass from localStorage, when the visitor already completed the recap. */
  savedTicket?: SavedTicketRecord | null;
  /** Opens the saved 2027 boarding pass directly on revisit. */
  onViewSavedPass?: () => void;
  /** Invoked once boarding completes and the train exits smoothly into January (Leg 01). */
  onComplete?: () => void;
  /** Optional legacy alias kept compatible with existing App wiring. */
  onDeparted?: () => void;
}

type EntryBeat = 'exterior' | 'walkin' | 'platform' | 'departing';

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  p: number;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function createMotes(count: number, w: number, h: number): DustMote[] {
  return Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * h * 0.88,
    vx: -8 + Math.random() * 18,
    vy: -6 - Math.random() * 12,
    r: 1.1 + Math.random() * 2.2,
    a: 0.22 + Math.random() * 0.48,
    p: Math.random() * Math.PI * 2,
  }));
}

const WALKIN_MS = 2200;

/**
 * Scene 00 — MGR Chennai Central (Cohesive Pure 2D 3-Beat First-Person Short Film Opening).
 * Matches Leg 01 (Pamban) and Leg 02 (Dudhsagar) with locked 60fps pure 2D SVG + CSS + Canvas FX.
 */
export function ChennaiCentral2D({
  logoUrl = '/sportify-official-logo.png',
  savedTicket = null,
  onViewSavedPass,
  onComplete,
  onDeparted,
}: ChennaiCentral2DProps) {
  const isMuted = useJourneyStore((s) => s.isMuted);
  const toggleMute = useJourneyStore((s) => s.toggleMute);
  const { isFullscreen, isPortrait, isTouchMobile, toggleFullscreenRotate } = useFullscreenRotate();

  const [beat, setBeat] = useState<EntryBeat>('exterior');
  const [doorsOpen, setDoorsOpen] = useState(true);
  const [headlightFlare, setHeadlightFlare] = useState(false);
  const [showBoardPrompt, setShowBoardPrompt] = useState(false);
  const [barsRetracted, setBarsRetracted] = useState(false);
  const [trainSpeed, setTrainSpeed] = useState(0);
  const [trainOffsetX, setTrainOffsetX] = useState(0);
  const [exitFade, setExitFade] = useState(false);
  const [introBlocked, setIntroBlocked] = useState(false);
  const [silhouetteKey, setSilhouetteKey] = useState(0);

  const skyLayerRef = useRef<HTMLDivElement>(null);
  const facadeLayerRef = useRef<HTMLDivElement>(null);
  const billboardLayerRef = useRef<HTMLDivElement>(null);
  const forecourtLayerRef = useRef<HTMLDivElement>(null);
  const shadowVeilRef = useRef<HTMLDivElement>(null);
  const platformLayerRef = useRef<HTMLDivElement>(null);
  const dustCanvasRef = useRef<HTMLCanvasElement>(null);

  const timersRef = useRef<number[]>([]);
  const walkRafRef = useRef<number | null>(null);
  const departRafRef = useRef<number | null>(null);
  const departingRef = useRef(false);
  const beatRef = useRef<EntryBeat>('exterior');
  const introStartedRef = useRef(false);
  const introEndedRef = useRef(false);
  const introBlockedRef = useRef(false);
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;
  beatRef.current = beat;

  const finishEntry = onComplete ?? onDeparted;

  const clearScheduled = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (walkRafRef.current !== null) {
      cancelAnimationFrame(walkRafRef.current);
      walkRafRef.current = null;
    }
    if (departRafRef.current !== null) {
      cancelAnimationFrame(departRafRef.current);
      departRafRef.current = null;
    }
  }, []);

  const resetLayerTransforms = useCallback(() => {
    if (skyLayerRef.current) skyLayerRef.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
    if (facadeLayerRef.current) facadeLayerRef.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
    if (billboardLayerRef.current) {
      billboardLayerRef.current.style.transform = 'translate3d(-50%, -50%, 0) scale(1)';
      billboardLayerRef.current.style.opacity = '1';
    }
    if (forecourtLayerRef.current) {
      forecourtLayerRef.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
      forecourtLayerRef.current.style.opacity = '1';
    }
    if (shadowVeilRef.current) shadowVeilRef.current.style.opacity = '0';
    if (platformLayerRef.current) {
      platformLayerRef.current.style.opacity = '0';
      platformLayerRef.current.style.transform = 'translate3d(0, 0, 0) scale(1.06)';
    }
  }, []);

  const playIntroClip = useCallback(() => {
    if (isMutedRef.current) return;
    introEndedRef.current = false;
    voiceEngine.playClip(VOICE_CLIPS.intro, undefined, {
      noTtsFallback: true,
      onPlay: () => {
        introStartedRef.current = true;
        introBlockedRef.current = false;
        setIntroBlocked(false);
      },
      onBlocked: () => {
        if (!introStartedRef.current) {
          introBlockedRef.current = true;
          setIntroBlocked(true);
        }
      },
      onEnd: () => {
        if (introStartedRef.current) {
          introEndedRef.current = true;
        }
      },
    });
  }, []);

  useEffect(() => {
    resetLayerTransforms();
    voiceEngine.setMuted(useJourneyStore.getState().isMuted);
    playIntroClip();

    const unlockOnGesture = (e: Event) => {
      if (beatRef.current !== 'exterior') return;
      if (!introBlockedRef.current || introStartedRef.current || isMutedRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button')) return;
      playIntroClip();
    };
    window.addEventListener('pointerdown', unlockOnGesture);
    window.addEventListener('keydown', unlockOnGesture);

    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      voiceEngine.cancel();
      clearScheduled();
    };
  }, [clearScheduled, playIntroClip, resetLayerTransforms]);

  useEffect(() => {
    const canvas = dustCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let motes = createMotes(34, w, h);

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      motes = createMotes(34, w, h);
    };
    resize();
    window.addEventListener('resize', resize);

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const isDim = beatRef.current === 'departing';
      for (const m of motes) {
        m.x += (m.vx + Math.sin(now / 1400 + m.p) * 8) * dt;
        m.y += m.vy * dt;
        if (m.y < -12) {
          m.y = h + 10;
          m.x = Math.random() * w;
        }
        if (m.x < -12) m.x = w + 10;
        if (m.x > w + 12) m.x = -10;

        const twinkle = 0.65 + 0.35 * Math.sin(now / 650 + m.p);
        const alpha = m.a * twinkle * (isDim ? 0.35 : 1);
        const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 3.2);
        grad.addColorStop(0, `rgba(255, 232, 168, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 200, 110, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handleToggleMute = () => {
    const next = !isMuted;
    trainAudio.unlock();
    trainAudio.setMuted(next);
    voiceEngine.setMuted(next);
    stationMusic.setMuted(next);
    audioEngine.unlock();
    audioEngine.setMuted(next);
    toggleMute();
  };

  const triggerDeparture = useCallback(() => {
    if (departingRef.current) return;
    departingRef.current = true;
    voiceEngine.cancel();
    clearScheduled();
    setShowBoardPrompt(false);
    setBeat('departing');
    setDoorsOpen(false);
    trainAudio.playDoorChime();
    stationMusic.advanceTo(0);

    const tFlare = window.setTimeout(() => {
      setHeadlightFlare(true);
    }, 360);

    const tHorn = window.setTimeout(() => {
      trainAudio.playHorn();
      trainAudio.setAmbient('coastal');
      setBarsRetracted(true);

      const start = performance.now();
      const duration = 2350;
      const step = (now: number) => {
        const u = Math.min(1, (now - start) / duration);
        const eased = u * u * u;
        const spd = Math.min(1, u * 1.45);
        setTrainSpeed(spd);
        setTrainOffsetX(eased * 130);
        trainAudio.setSpeed(spd);
        if (u > 0.68) setExitFade(true);
        if (u < 1) {
          departRafRef.current = requestAnimationFrame(step);
        } else {
          finishEntry?.();
        }
      };
      departRafRef.current = requestAnimationFrame(step);
    }, 920);

    timersRef.current.push(tFlare, tHorn);
  }, [clearScheduled, finishEntry]);

  const handleEnterStation = () => {
    if (beat !== 'exterior') return;
    clearScheduled();
    departingRef.current = false;

    // On desktop/laptop screens, automatically expand into fullscreen cinema mode
    // right as the user enters MGR Chennai Central (safe no-op if blocked).
    if (!isTouchMobile && window.innerWidth >= 900 && !document.fullscreenElement) {
      try {
        const el = document.documentElement;
        if (typeof el.requestFullscreen === 'function') {
          void el.requestFullscreen().catch(() => {});
        }
      } catch {
        // Ignore blocked fullscreen environments
      }
    }

    trainAudio.unlock();
    stationMusic.unlock();
    trainAudio.setMuted(isMuted);
    voiceEngine.setMuted(isMuted);
    stationMusic.setMuted(isMuted);
    audioEngine.unlock();
    audioEngine.setMuted(isMuted);
    trainAudio.setAmbient('city');
    trainAudio.playEntryChime();
    trainAudio.playFootsteps(4, 0.44);

    // If browser autoplay blocked the welcome voice on load, play it now on first click!
    const startedIntroHere = !introStartedRef.current && !isMuted;
    if (startedIntroHere) {
      playIntroClip();
    }

    setBeat('walkin');
    setSilhouetteKey((k) => k + 1);

    const start = performance.now();
    const walkLoop = (now: number) => {
      const raw = Math.min(1, (now - start) / WALKIN_MS);
      const e = easeInOutCubic(raw);
      const stepBob = Math.sin(raw * Math.PI * 4) * (1 - raw * 0.6) * 5.5;

      if (skyLayerRef.current) {
        skyLayerRef.current.style.transform = `translate3d(0, ${(e * -2.2 + stepBob * 0.15).toFixed(2)}%, 0) scale(${(1 + e * 0.12).toFixed(4)})`;
      }
      if (facadeLayerRef.current) {
        const s = 1 + e * 2.55;
        facadeLayerRef.current.style.transform = `translate3d(0, ${(e * 8.5 + stepBob * 0.35).toFixed(2)}%, 0) scale(${s.toFixed(4)})`;
      }
      if (billboardLayerRef.current) {
        const bs = 1 + e * 1.55;
        const by = -50 - e * 190;
        const op = raw < 0.42 ? 1 : Math.max(0, 1 - (raw - 0.42) / 0.3);
        billboardLayerRef.current.style.transform = `translate3d(-50%, ${by.toFixed(1)}%, 0) scale(${bs.toFixed(4)})`;
        billboardLayerRef.current.style.opacity = op.toFixed(3);
      }
      if (forecourtLayerRef.current) {
        const fs = 1 + e * 0.85;
        const fy = e * 24 + stepBob * 0.45;
        const op = raw < 0.55 ? 1 : Math.max(0, 1 - (raw - 0.55) / 0.28);
        forecourtLayerRef.current.style.transform = `translate3d(0, ${fy.toFixed(2)}%, 0) scale(${fs.toFixed(4)})`;
        forecourtLayerRef.current.style.opacity = op.toFixed(3);
      }

      let shadow = 0;
      if (raw >= 0.46 && raw <= 0.74) {
        shadow = (raw - 0.46) / 0.28;
      } else if (raw > 0.74) {
        shadow = Math.max(0, 1 - (raw - 0.74) / 0.24);
      }
      if (shadowVeilRef.current) {
        shadowVeilRef.current.style.opacity = Math.min(0.95, shadow * 1.05).toFixed(3);
      }

      const platOp = raw < 0.62 ? 0 : Math.min(1, (raw - 0.62) / 0.24);
      const platScale = 1.08 - platOp * 0.08;
      if (platformLayerRef.current) {
        platformLayerRef.current.style.opacity = platOp.toFixed(3);
        platformLayerRef.current.style.transform = `translate3d(0, ${((1 - platOp) * 2).toFixed(2)}%, 0) scale(${platScale.toFixed(4)})`;
      }

      if (raw < 1) {
        walkRafRef.current = requestAnimationFrame(walkLoop);
      } else {
        walkRafRef.current = null;
        if (shadowVeilRef.current) shadowVeilRef.current.style.opacity = '0';
        setBeat('platform');

        const tPrompt = window.setTimeout(() => setShowBoardPrompt(true), 1750);
        const autoDelay = startedIntroHere ? 7200 : 4600;
        const tAuto = window.setTimeout(() => triggerDeparture(), autoDelay);
        timersRef.current.push(tPrompt, tAuto);
      }
    };
    walkRafRef.current = requestAnimationFrame(walkLoop);
  };

  const handleReplayEntry = () => {
    clearScheduled();
    departingRef.current = false;
    trainAudio.setSpeed(0);
    setBeat('exterior');
    setDoorsOpen(true);
    setHeadlightFlare(false);
    setShowBoardPrompt(false);
    setBarsRetracted(false);
    setTrainSpeed(0);
    setTrainOffsetX(0);
    setExitFade(false);
    setSilhouetteKey((k) => k + 1);
    resetLayerTransforms();
    introStartedRef.current = false;
    introEndedRef.current = false;
    introBlockedRef.current = false;
    setIntroBlocked(false);
    voiceEngine.setMuted(isMuted);
    playIntroClip();
  };

  const showExterior = beat === 'exterior' || beat === 'walkin';

  return (
    <section
      aria-label="MGR Chennai Central Opening Sequence"
      style={{
        position: 'relative',
        width: '100%',
        height: '100dvh',
        overflow: 'hidden',
        background: '#080a16',
        opacity: exitFade ? 0 : 1,
        transition: 'opacity 680ms ease',
      }}
    >
      {/* ===================== BEAT 1 & 2: EXTERIOR ARRIVAL & FIRST-PERSON WALK-IN ===================== */}
      <div
        aria-hidden={!showExterior}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: beat === 'platform' || beat === 'departing' ? 0 : 1,
          pointerEvents: beat === 'exterior' ? 'auto' : 'none',
          overflow: 'hidden',
        }}
      >
        <div
          ref={skyLayerRef}
          style={{
            position: 'absolute',
            inset: '-3%',
            transformOrigin: '62% 38%',
            background:
              'linear-gradient(180deg, #151c3b 0%, #3d284a 32%, #a6574c 62%, #e89660 84%, #f9cf8c 100%)',
            willChange: 'transform',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'radial-gradient(circle at 82% 28%, rgba(255,238,186,0.72) 0%, rgba(255,176,98,0.28) 22%, rgba(235,120,72,0.06) 46%, transparent 68%)',
            }}
          />

          <svg
            viewBox="0 0 1600 900"
            preserveAspectRatio="xMidYMid slice"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
          >
            <defs>
              <linearGradient id="cc-beam-a" x1="1" y1="0" x2="0.15" y2="1">
                <stop offset="0%" stopColor="#ffebb8" stopOpacity="0.24" />
                <stop offset="55%" stopColor="#ffbe7a" stopOpacity="0.09" />
                <stop offset="100%" stopColor="#ff9a52" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="cc-beam-b" x1="1" y1="0" x2="0.3" y2="1">
                <stop offset="0%" stopColor="#fff2c8" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#ffaa66" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="cc-cloud-warm" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffe5c4" stopOpacity="0.52" />
                <stop offset="100%" stopColor="#8c5870" stopOpacity="0.24" />
              </linearGradient>
            </defs>

            <polygon points="1360,0 1580,0 920,900 540,900" fill="url(#cc-beam-a)" />
            <polygon points="1160,0 1320,0 440,900 180,900" fill="url(#cc-beam-b)" />
            <polygon points="1480,100 1600,190 1240,900 980,900" fill="url(#cc-beam-b)" />
            <circle cx="1310" cy="248" r="52" fill="#fff2c6" opacity="0.58" />

            <g style={{ animation: 'entryCloudSlow 34s ease-in-out infinite' }}>
              <path d="M120 205 Q175 162 260 176 Q320 134 404 166 Q458 176 476 205 Z" fill="url(#cc-cloud-warm)" />
              <path d="M520 134 Q572 104 636 120 Q684 96 742 122 Q776 126 786 138 Z" fill="url(#cc-cloud-warm)" opacity="0.72" />
              <path d="M1010 198 Q1074 156 1168 174 Q1240 138 1330 170 Q1390 180 1420 204 Z" fill="url(#cc-cloud-warm)" opacity="0.86" />
            </g>

            <g
              stroke="#241628"
              strokeWidth="2.4"
              fill="none"
              strokeLinecap="round"
              opacity="0.72"
              style={{ animation: 'entryBirdSoar 28s linear infinite' }}
            >
              <path d="M510 198 Q519 188 528 198 Q537 188 546 198" />
              <path d="M562 218 Q568 210 574 218 Q580 210 586 218" />
              <path d="M1040 196 Q1047 188 1054 196 Q1061 188 1068 196" />
            </g>
          </svg>
          <VolumetricClouds palette="dawn" opacity={0.62} speedSec={38} top="4%" height="30vh" />
          <GodRays originX="82%" originY="14%" color="rgba(255, 224, 152, 0.22)" angle={-28} opacity={0.9} zIndex={1} />
          <MistRibbons color="rgba(255, 214, 174, 0.16)" bottom="17vh" height="22vh" speedSec={30} />
        </div>

        <div
          ref={facadeLayerRef}
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: '50% 66%',
            willChange: 'transform',
          }}
        >
          <svg
            viewBox="0 0 1600 900"
            preserveAspectRatio="xMidYMid slice"
            style={{ width: '100%', height: '100%', display: 'block' }}
          >
            <defs>
              <linearGradient id="cc-brick" x1="0" y1="0" x2="1" y2="0.15">
                <stop offset="0%" stopColor="#611e18" />
                <stop offset="50%" stopColor="#842a21" />
                <stop offset="86%" stopColor="#a03c2a" />
                <stop offset="100%" stopColor="#b84b31" />
              </linearGradient>
              <linearGradient id="cc-brick-dark" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#4c1613" />
                <stop offset="100%" stopColor="#72231b" />
              </linearGradient>
              <linearGradient id="cc-arch-portal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#140b11" />
                <stop offset="50%" stopColor="#4f3524" />
                <stop offset="100%" stopColor="#f3bd70" />
              </linearGradient>
              <linearGradient id="cc-window-glow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5d2c1c" />
                <stop offset="65%" stopColor="#d98c45" />
                <stop offset="100%" stopColor="#ffdc96" />
              </linearGradient>
              <radialGradient id="cc-lantern-halo" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0%" stopColor="rgba(255, 232, 162, 0.78)" />
                <stop offset="38%" stopColor="rgba(255, 184, 86, 0.3)" />
                <stop offset="100%" stopColor="rgba(255, 156, 62, 0)" />
              </radialGradient>
              <radialGradient id="cc-clock-glow" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0%" stopColor="#fff7e2" />
                <stop offset="72%" stopColor="#f6dfae" />
                <stop offset="100%" stopColor="#d4aa6e" />
              </radialGradient>
            </defs>

            {[164, 1300].map((tx, idx) => (
              <g key={tx}>
                <rect x={tx} y="294" width="136" height="474" fill="url(#pbr-brick-shadow)" />
                <rect x={tx} y="294" width="136" height="474" fill="url(#pat-brick-grain)" opacity="0.72" />
                <rect x={tx + 126} y="294" width="10" height="474" fill="#d97b49" opacity={idx === 1 ? 0.42 : 0.2} />
                <rect x={tx - 10} y="284" width="156" height="14" rx="2" fill="#f0dfc6" />
                <rect x={tx - 4} y="438" width="144" height="7" fill="#e6cfa8" opacity="0.78" />
                <rect x={tx - 4} y="568" width="144" height="6" fill="#e6cfa8" opacity="0.62" />
                <path d={`M${tx + 8} 284 Q${tx + 68} 206 ${tx + 128} 284 Z`} fill="#4d1612" />
                <path d={`M${tx + 24} 284 Q${tx + 68} 226 ${tx + 112} 284 Z`} fill="#651e18" opacity="0.52" />
                <path d={`M${tx + 68} 206 Q${tx + 100} 236 ${tx + 120} 284`} fill="none" stroke="#ffba78" strokeWidth="2.5" opacity="0.48" />
                <line x1={tx + 68} y1="208" x2={tx + 68} y2="178" stroke="#f0dfc6" strokeWidth="3.5" />
                <circle cx={tx + 68} cy="176" r="4.5" fill="#ffe19e" />
                {/* Recessed pointed Indo-Saracenic twin tower windows */}
                <path d={`M${tx + 46} 398 V348 Q${tx + 68} 316 ${tx + 90} 348 V398 Z`} fill="#241013" />
                <path d={`M${tx + 51} 396 V350 Q${tx + 68} 326 ${tx + 85} 350 V396 Z`} fill="url(#cc-window-glow)" opacity="0.76" />
                <path d={`M${tx + 46} 534 V490 Q${tx + 68} 464 ${tx + 90} 490 V534 Z`} fill="#241013" />
                <path d={`M${tx + 51} 532 V492 Q${tx + 68} 472 ${tx + 85} 492 V532 Z`} fill="url(#cc-window-glow)" opacity="0.58" />
              </g>
            ))}

            <g>
              <rect x="724" y="158" width="152" height="202" fill="url(#pbr-brick)" />
              <rect x="724" y="158" width="152" height="202" fill="url(#pat-brick-grain)" opacity="0.76" />
              <rect x="862" y="158" width="14" height="202" fill="#f0a86d" opacity="0.34" />
              <rect x="712" y="148" width="176" height="14" rx="2" fill="#f0dfc6" />
              <rect x="708" y="144" width="184" height="5" fill="#fff1d6" opacity="0.75" />
              <rect x="724" y="202" width="152" height="6" fill="#ead4b2" />
              <rect x="724" y="302" width="152" height="6" fill="#ead4b2" />
              {/* Ornate crenellations flanking central clock tower */}
              {[732, 756, 828, 852].map((cx) => (
                <rect key={cx} x={cx} y="138" width="12" height="12" rx="1" fill="#f0dfc6" />
              ))}
              <polygon points="730,148 800,82 870,148" fill="#4f1713" />
              <polygon points="800,82 870,148 828,148" fill="#852b22" opacity="0.58" />
              <line x1="800" y1="82" x2="800" y2="58" stroke="#f7efdc" strokeWidth="3.5" />
              <circle cx="800" cy="56" r="4" fill="#ffe19e" />
              <circle cx="800" cy="252" r="42" fill="#501712" />
              <circle cx="800" cy="252" r="39" fill="none" stroke="#f0dfc6" strokeWidth="2.5" opacity="0.75" />
              <circle cx="800" cy="252" r="31.5" fill="url(#cc-clock-glow)" />
              <circle cx="800" cy="252" r="48" fill="url(#cc-lantern-halo)" opacity="0.45" />
              {Array.from({ length: 12 }, (_, k) => {
                const a = (k * Math.PI) / 6;
                return (
                  <line
                    key={k}
                    x1={800 + Math.cos(a) * 24}
                    y1={252 + Math.sin(a) * 24}
                    x2={800 + Math.cos(a) * 28}
                    y2={252 + Math.sin(a) * 28}
                    stroke="#3a1c1a"
                    strokeWidth="2"
                  />
                );
              })}
              <line x1="800" y1="252" x2="800" y2="231" stroke="#181c26" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="800" y1="252" x2="820" y2="252" stroke="#181c26" strokeWidth="3" strokeLinecap="round" />
              <circle cx="800" cy="252" r="3.5" fill="#8f2f24" />
            </g>

            <rect x="296" y="338" width="1008" height="430" fill="url(#pbr-brick)" />
            <rect x="296" y="338" width="1008" height="430" fill="url(#pat-brick-grain)" opacity="0.74" />
            <rect x="280" y="328" width="1040" height="14" rx="2" fill="#f0dfc6" />
            <rect x="280" y="324" width="1040" height="4" fill="#fff3dc" opacity="0.65" />
            <rect x="280" y="458" width="1040" height="9" fill="#f0dfc6" opacity="0.92" />
            {[508, 558, 608, 658, 708].map((y) => (
              <line key={y} x1="300" y1={y} x2="1300" y2={y} stroke="rgba(42,10,10,0.2)" strokeWidth="1.4" />
            ))}

            {Array.from({ length: 12 }, (_, i) => {
              const ax = 330 + i * 79;
              if (ax > 654 && ax < 890) return null;
              return (
                <g key={ax}>
                  {/* Recessed pointed Indo-Saracenic ground & upper colonnade arches */}
                  <path d={`M${ax - 3} 768 V546 Q${ax + 24} 504 ${ax + 51} 546 V768 Z`} fill="#261113" />
                  <path d={`M${ax - 3} 546 Q${ax + 24} 504 ${ax + 51} 546`} fill="none" stroke="#f0dfc6" strokeWidth="2.4" opacity="0.58" />
                  <path d={`M${ax + 6} 768 V550 Q${ax + 24} 516 ${ax + 42} 550 V768 Z`} fill="url(#cc-window-glow)" opacity={0.44 + (i % 2) * 0.16} />
                  <path d={`M${ax + 4} 446 V398 Q${ax + 24} 372 ${ax + 44} 398 V446 Z`} fill="#241013" />
                  <path d={`M${ax + 7} 446 V400 Q${ax + 24} 378 ${ax + 41} 400 V446 Z`} fill="url(#cc-window-glow)" opacity={0.36 + ((i + 1) % 2) * 0.2} />
                </g>
              );
            })}

            <path d="M674 768 V548 A126 126 0 0 1 926 548 V768 Z" fill="#1b0c12" />
            <path d="M690 768 V552 A110 110 0 0 1 910 552 V768 Z" fill="#2e1518" />
            <path d="M686 552 A114 114 0 0 1 914 552" fill="none" stroke="#f0dfc6" strokeWidth="5" opacity="0.7" />
            <rect x="790" y="428" width="20" height="22" rx="2" fill="#f0dfc6" />
            <path d="M706 768 V556 A94 94 0 0 1 894 556 V768 Z" fill="url(#cc-arch-portal)" opacity="0.88" />
            <rect x="720" y="644" width="160" height="6" fill="rgba(20,12,18,0.52)" />
            <rect x="738" y="650" width="5" height="118" fill="rgba(20,12,18,0.42)" />
            <rect x="857" y="650" width="5" height="118" fill="rgba(20,12,18,0.42)" />

            {[642, 958].map((lx, idx) => (
              <g key={lx} style={{ animation: `lanternFlicker ${3.1 + idx * 0.7}s ease-in-out infinite` }}>
                <line x1={lx} y1="538" x2={lx} y2="574" stroke="#181214" strokeWidth="3" />
                <circle cx={lx} cy="580" r="68" fill="url(#cc-lantern-halo)" />
                <rect x={lx - 9} y="572" width="18" height="22" rx="5" fill="#fff0b8" stroke="#2c1814" strokeWidth="2.5" />
              </g>
            ))}
          </svg>
        </div>

        <div
          ref={billboardLayerRef}
          style={{
            position: 'absolute',
            left: '50%',
            top: '41.8%',
            width: 'min(468px, 88vw)',
            padding: 'clamp(7px, 1.3vw, 11px) clamp(14px, 2.5vw, 22px)',
            borderRadius: 12,
            background: 'linear-gradient(180deg, #0b142c 0%, #050a18 100%)',
            border: '3px solid #f0dfc6',
            animation: beat === 'exterior' ? 'billboardGlowPulse 3.6s ease-in-out infinite' : 'none',
            boxShadow:
              '0 0 0 2.5px #ff6b1a inset, 0 0 32px rgba(255, 134, 34, 0.42), 0 14px 36px rgba(0, 0, 0, 0.62)',
            transformOrigin: '50% 50%',
            pointerEvents: 'none',
            willChange: 'transform, opacity',
          }}
        >
          <span aria-hidden="true" style={{ position: 'absolute', left: '14%', top: '100%', width: 6, height: 14, background: '#161b26' }} />
          <span aria-hidden="true" style={{ position: 'absolute', right: '14%', top: '100%', width: 6, height: 14, background: '#161b26' }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'clamp(10px, 2vw, 18px)' }}>
            <img
              src={logoUrl}
              alt="Sportify"
              style={{
                width: 'clamp(54px, 8.5vw, 76px)',
                height: 'clamp(54px, 8.5vw, 76px)',
                objectFit: 'contain',
                flexShrink: 0,
                display: 'block',
              }}
            />
            <div style={{ textAlign: 'left', lineHeight: 1.0 }}>
              <div className="font-display" style={{ fontSize: 'clamp(28px, 5vw, 44px)', color: '#fff4df', letterSpacing: '0.07em', textShadow: '0 0 18px rgba(255,140,42,0.5)' }}>
                SPORTIFY
              </div>
              <div className="font-mono" style={{ fontSize: 'clamp(8px, 1.3vw, 10.5px)', letterSpacing: '0.18em', color: '#ffd28a', marginTop: 3 }}>
                IIT MADRAS BS • SPORTS SOCIETY
              </div>
            </div>
          </div>
        </div>

        <div
          ref={forecourtLayerRef}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '20vh',
            minHeight: 120,
            transformOrigin: '50% 0%',
            willChange: 'transform, opacity',
            overflow: 'hidden',
          }}
        >
          <svg
            viewBox="0 0 1600 180"
            preserveAspectRatio="none"
            style={{ width: '100%', height: '100%', display: 'block' }}
          >
            <defs>
              <linearGradient id="cc-plaza" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2b2633" />
                <stop offset="40%" stopColor="#1b1c2a" />
                <stop offset="100%" stopColor="#0d101c" />
              </linearGradient>
              <linearGradient id="cc-ref-gold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffca78" stopOpacity="0.44" />
                <stop offset="65%" stopColor="#d97b42" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#111524" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="cc-ref-saffron" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ff7a14" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#ff7a14" stopOpacity="0" />
              </linearGradient>
            </defs>

            <rect x="0" y="0" width="1600" height="180" fill="url(#cc-plaza)" />
            <rect x="0" y="0" width="1600" height="4" fill="#d8a64e" opacity="0.58" />
            {[-420, -210, -70, 70, 210, 420, 640, 860, 1080, 1300, 1520, 1740].map((bx) => (
              <line key={bx} x1={800 + (bx - 800) * 0.45} y1="0" x2={bx} y2="180" stroke="rgba(255,216,162,0.09)" strokeWidth="2" />
            ))}
            {[28, 66, 114].map((y) => (
              <line key={y} x1="0" y1={y} x2="1600" y2={y} stroke="rgba(255,216,162,0.06)" strokeWidth="1.5" />
            ))}
            <polygon points="160,0 320,0 0,180 0,68" fill="rgba(5,7,16,0.46)" />
            <polygon points="1300,0 1460,0 920,180 680,180" fill="rgba(5,7,16,0.34)" />
            <polygon points="712,0 888,0 960,180 640,180" fill="url(#cc-ref-gold)" />
            <ellipse cx="628" cy="46" rx="44" ry="38" fill="url(#cc-ref-gold)" opacity="0.55" />
            <ellipse cx="972" cy="46" rx="44" ry="38" fill="url(#cc-ref-gold)" opacity="0.55" />
            <ellipse cx="800" cy="72" rx="185" ry="26" fill="url(#cc-ref-saffron)" />
            {/* Flipped low-opacity reflection of SPORTIFY LED billboard across damp tiles */}
            <rect x="652" y="96" width="296" height="50" rx="8" fill="#18223e" opacity="0.22" />
            <rect x="656" y="99" width="288" height="44" rx="6" fill="none" stroke="#ff8a34" strokeWidth="2" opacity="0.26" />
            <circle cx="718" cy="121" r="16" fill="#ff9d3b" opacity="0.16" />
            <rect x="748" y="112" width="152" height="10" rx="3" fill="#fff0cc" opacity="0.15" />
            <rect x="748" y="128" width="118" height="5" rx="2" fill="#ffd28a" opacity="0.12" />
            {/* Subtle wet stone horizontal sheen ripples */}
            {[22, 54, 92, 134].map((ry) => (
              <line key={ry} x1="560" y1={ry} x2="1040" y2={ry} stroke="rgba(255,228,176,0.08)" strokeWidth="1.2" />
            ))}
          </svg>
        </div>

        {/* Subtle anamorphic horizontal lens flare + soft halation bloom on billboard & clock tower */}
        {beat === 'exterior' && (
          <>
            <HalationHalo left="50%" top="25.8%" size={160} color="rgba(255, 224, 150, 0.34)" zIndex={10} />
            <HalationHalo left="50%" top="41.8%" size={340} color="rgba(255, 148, 42, 0.28)" zIndex={10} />
            <AnamorphicFlare x="50%" y="41.8%" color="#ff9d3b" width="min(680px, 86vw)" opacity={0.48} zIndex={12} />
          </>
        )}
        {/* Soft AO contact shadow seam where Chennai Central arches meet wet forecourt */}
        <AOContactBand bottom="18.6vh" height="3.2vh" opacity={0.62} zIndex={11} />

        <motion.div
          animate={{
            opacity: beat === 'exterior' ? 1 : 0,
            y: beat === 'exterior' ? 0 : 22,
          }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 28,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'flex-end',
            padding: '0 20px calc(56px + env(safe-area-inset-bottom))',
            pointerEvents: 'none',
            background: 'linear-gradient(180deg, transparent 58%, rgba(7,9,20,0.52) 100%)',
          }}
        >
          <p
            style={{
              margin: savedTicket ? '0 0 8px' : '0 0 14px',
              fontFamily: "'Playfair Display', Georgia, serif",
              fontStyle: 'italic',
              fontWeight: 500,
              fontSize: 'clamp(16px, 2.5vw, 23px)',
              letterSpacing: '0.06em',
              color: '#f9eed5',
              textShadow: '0 2px 16px rgba(0, 0, 0, 0.92), 0 0 28px rgba(255, 180, 96, 0.3)',
              textAlign: 'center',
            }}
          >
            {savedTicket
              ? `Welcome back, ${(savedTicket.passenger.name || 'Champion').split(' ')[0]} • 2027 Pass Saved`
              : 'Presented: Recap of 2026'}
          </p>

          {savedTicket && onViewSavedPass ? (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 10,
                maxWidth: '94vw',
                pointerEvents: beat === 'exterior' ? 'auto' : 'none',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  trainAudio.unlock();
                  voiceEngine.cancel();
                  trainAudio.playTicketPunch();
                  onViewSavedPass();
                }}
                className="font-display"
                style={{
                  position: 'relative',
                  padding: '10px 26px 9px',
                  borderRadius: 6,
                  border: '2px solid #f7efdc',
                  background: 'linear-gradient(180deg, #ff9130 0%, #cf5204 100%)',
                  color: '#0b0e18',
                  fontSize: 'clamp(18px, 2.6vw, 23px)',
                  letterSpacing: '0.07em',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  boxShadow: '0 0 0 3px rgba(11,14,24,0.88), 0 12px 32px rgba(0,0,0,0.68)',
                  whiteSpace: 'nowrap',
                }}
              >
                <Ticket size={18} /> View My 2027 Pass
              </button>

              <button
                type="button"
                onClick={handleEnterStation}
                className="font-display"
                style={{
                  position: 'relative',
                  padding: '10px 24px 9px',
                  borderRadius: 6,
                  border: '2px solid rgba(255, 216, 138, 0.85)',
                  background: 'rgba(11, 16, 30, 0.9)',
                  color: '#f7efdc',
                  fontSize: 'clamp(18px, 2.6vw, 23px)',
                  letterSpacing: '0.07em',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  boxShadow: '0 12px 28px rgba(0,0,0,0.6)',
                  whiteSpace: 'nowrap',
                }}
              >
                <RotateCcw size={17} /> Relive 2026 Recap
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleEnterStation}
              className="font-display"
              style={{
                position: 'relative',
                pointerEvents: beat === 'exterior' ? 'auto' : 'none',
                padding: '11px clamp(26px, 6vw, 42px) 9px',
                borderRadius: 6,
                border: '2px solid #f7efdc',
                background: 'linear-gradient(180deg, #ff9130 0%, #cf5204 100%)',
                color: '#0b0e18',
                fontSize: 'clamp(20px, 2.8vw, 27px)',
                letterSpacing: '0.09em',
                cursor: 'pointer',
                boxShadow: '0 0 0 3px rgba(11,14,24,0.88), 0 14px 36px rgba(0,0,0,0.68)',
                animation: beat === 'exterior' ? 'entryTicketShimmer 3.2s ease-in-out infinite' : 'none',
              }}
            >
              <span aria-hidden="true" style={{ position: 'absolute', left: -8, top: '50%', transform: 'translateY(-50%)', width: 14, height: 14, borderRadius: '50%', background: '#0d101c', border: '2px solid #f7efdc' }} />
              <span aria-hidden="true" style={{ position: 'absolute', right: -8, top: '50%', transform: 'translateY(-50%)', width: 14, height: 14, borderRadius: '50%', background: '#0d101c', border: '2px solid #f7efdc' }} />
              <span style={{ display: 'inline-block', borderBottom: '1.5px dashed rgba(11, 14, 24, 0.35)', paddingBottom: 1 }}>
                Enter the Station
              </span>
            </button>
          )}
        </motion.div>
      </div>

      {/* ===================== BEAT 3: PLATFORM 1 REVEAL & BOARDING ===================== */}
      <div
        ref={platformLayerRef}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0,
          transformOrigin: '50% 62%',
          willChange: 'transform, opacity',
          background: 'linear-gradient(180deg, #161f3f 0%, #3d2c4a 36%, #995849 72%, #d89062 86%, #181d2c 100%)',
          overflow: 'hidden',
        }}
      >
        {[12, 36, 64, 88].map((pct) => (
          <div
            key={pct}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: `${pct}%`,
              top: 0,
              bottom: '19vh',
              width: 11,
              zIndex: 1,
              transform: 'translateX(-50%)',
              background: 'linear-gradient(90deg, #0d1220, #252e45, #0d1220)',
            }}
          />
        ))}

        <svg
          viewBox="0 0 1600 420"
          preserveAspectRatio="xMidYMin slice"
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '56%', zIndex: 2, pointerEvents: 'none' }}
        >
          <defs>
            <linearGradient id="cc-truss-dark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f1424" />
              <stop offset="100%" stopColor="#232b42" />
            </linearGradient>
            <linearGradient id="cc-lamp-cone" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(255, 224, 152, 0.34)" />
              <stop offset="100%" stopColor="rgba(255, 198, 108, 0)" />
            </linearGradient>
          </defs>

          <path d="M0 190 Q800 -60 1600 190 V0 H0 Z" fill="url(#cc-truss-dark)" />
          <path d="M0 190 Q800 -60 1600 190 V0 H0 Z" fill="url(#pat-steel-rivet)" opacity="0.55" />
          <path d="M120 225 Q800 22 1480 225" fill="none" stroke="#182036" strokeWidth="14" />
          <path d="M230 250 Q800 84 1370 250" fill="none" stroke="#26314f" strokeWidth="8" opacity="0.72" />
          {[220, 420, 620, 800, 980, 1180, 1380].map((rx) => (
            <line key={rx} x1={rx} y1="0" x2={800 + (rx - 800) * 0.85} y2="168" stroke="#1c243b" strokeWidth="5" />
          ))}
          <path d="M0 190 Q800 -60 1600 190" fill="none" stroke="#c89a4c" strokeWidth="3.5" opacity="0.65" />

          {[320, 600, 1000, 1280].map((lx, idx) => (
            <g key={lx} style={{ animation: `lampFlickerSoft ${(3.8 + idx * 0.6).toFixed(1)}s ease-in-out ${(idx * 0.4).toFixed(2)}s infinite` }}>
              <line x1={lx} y1="95" x2={lx} y2="166" stroke="#141928" strokeWidth="3" />
              <polygon points={`${lx - 26},174 ${lx + 26},174 ${lx + 115},420 ${lx - 115},420`} fill="url(#cc-lamp-cone)" />
              <rect x={lx - 24} y="166" width="48" height="9" rx="4.5" fill="#ffe6ab" />
            </g>
          ))}
        </svg>

        {/* Ambient distant background commuter silhouettes for living Platform 1 scale */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1600 120"
          preserveAspectRatio="xMidYMax slice"
          style={{ position: 'absolute', left: 0, right: 0, bottom: '18.5vh', width: '100%', height: 92, zIndex: 2, opacity: 0.42, pointerEvents: 'none' }}
        >
          {[240, 274, 1310].map((cx, i) => (
            <g key={cx} transform={`translate(${cx}, ${i === 1 ? 42 : 34})`} fill="#0f1524">
              <circle cx="10" cy="10" r="6" />
              <path d="M4 18 H16 L18 48 H2 Z" />
              <rect x="4" y="48" width="4" height="24" rx="2" />
              <rect x="11" y="48" width="4" height="24" rx="2" />
            </g>
          ))}
        </svg>

        <MistRibbons color="rgba(255, 224, 174, 0.14)" bottom="17vh" height="18vh" speedSec={28} />

        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 'calc(18% + 26px)',
            transform: 'translateX(-50%)',
            background: '#f4c430',
            color: '#141414',
            border: '4px solid #141414',
            borderRadius: 6,
            padding: '7px 26px 6px',
            textAlign: 'center',
            boxShadow: '0 14px 34px rgba(0,0,0,0.58)',
            whiteSpace: 'nowrap',
            zIndex: 4,
          }}
        >
          <div className="font-mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.24em' }}>
            PLATFORM 01 • MAS
          </div>
          <div className="font-display" style={{ fontSize: 'clamp(22px, 3.6vw, 34px)', lineHeight: 1.04, letterSpacing: '0.06em' }}>
            CHENNAI CENTRAL
          </div>
        </div>

        <div
          className="mob-platform-floor"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '19vh',
            background: 'linear-gradient(180deg, #212639 0%, #141826 52%, #0c101b 100%)',
            borderTop: '5px solid #f5b82e',
            overflow: 'hidden',
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 'calc(50% - min(940px, 118vw) * 0.1062 * var(--vb-scale))',
              top: 0,
              width: 112,
              height: '92%',
              transform: 'translateX(-50%)',
              background: 'linear-gradient(180deg, rgba(255,214,128,0.44) 0%, rgba(255,180,82,0.12) 60%, transparent 100%)',
              opacity: doorsOpen ? 1 : 0,
              transition: 'opacity 480ms ease',
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(255,224,166,0.06) 0px, rgba(255,224,166,0.06) 1px, transparent 1px, transparent 74px)',
            }}
          />
          {/* Glossy sodium lamp reflection pools along wet Platform 1 tiles */}
          {[20, 38, 62, 80].map((pct) => (
            <div
              key={pct}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: `${pct}%`,
                top: 8,
                width: '12%',
                height: '62%',
                transform: 'translateX(-50%)',
                background: 'radial-gradient(ellipse at 50% 0%, rgba(255,222,148,0.2) 0%, transparent 72%)',
              }}
            />
          ))}
        </div>

        <RailTrack2D className="mob-rail-track" bottom="calc(19vh - 4px)" variant="platform" moving={trainSpeed >= 0.04} zIndex={4} />
        <div
          className="mob-train-anchor"
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 'calc(19vh - 8px)',
            width: 'min(940px, 118vw)',
            transform: `translate3d(calc(-50% + ${trainOffsetX}vw), 0, 0)`,
            willChange: 'transform',
            zIndex: 5,
          }}
        >
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={doorsOpen} overheadWire overheadWireColor="rgba(168, 182, 206, 0.42)" />

          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              right: '-24%',
              bottom: '8%',
              width: '44%',
              height: '62%',
              pointerEvents: 'none',
              background:
                'radial-gradient(ellipse at 12% 56%, rgba(255,244,196,0.72) 0%, rgba(255,204,112,0.32) 32%, transparent 72%)',
              opacity: headlightFlare ? 1 : 0,
              transition: 'opacity 520ms ease',
            }}
          />
        </div>

        {(beat === 'platform' || beat === 'departing') && doorsOpen && (
          <div
            aria-hidden="true"
            className="mob-platform-crowd"
            style={{
              position: 'absolute',
              left: 'calc(50% - min(940px, 118vw) * 0.1062 * var(--vb-scale))',
              bottom: 'calc(19vh - 2px)',
              height: 62,
              width: 30,
              marginLeft: -15,
              zIndex: 6,
              pointerEvents: 'none',
            }}
          >
            <svg
              key={silhouetteKey}
              viewBox="0 0 36 80"
              style={{
                height: '100%',
                width: 'auto',
                display: 'block',
                animation: 'entrySoloBoard 2.15s cubic-bezier(0.32, 0, 0.36, 1) forwards',
              }}
            >
              <circle cx="18" cy="14" r="7" fill="#0d111d" />
              <path d="M12 22 Q18 28 24 22 L28 33 L21 30 L14 27 Z" fill="#ff7a14" />
              <path d="M10 24 L26 24 L29 55 L7 55 Z" fill="#101522" />
              <rect x="4" y="27" width="6.5" height="17" rx="3" fill="#232c42" />
              <rect x="12" y="55" width="4.5" height="23" rx="2" fill="#0b0e18" />
              <rect x="19.5" y="55" width="4.5" height="23" rx="2" fill="#0b0e18" />
            </svg>
          </div>
        )}

        {showBoardPrompt && beat === 'platform' && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36 }}
            style={{
              position: 'fixed',
              left: 0,
              right: 0,
              bottom: 'calc(54px + env(safe-area-inset-bottom))',
              zIndex: 28,
              display: 'flex',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <button
              type="button"
              onClick={triggerDeparture}
              className="font-display"
              style={{
                pointerEvents: 'auto',
                padding: '9px 30px 7px',
                borderRadius: 5,
                border: '2px solid #f7efdc',
                borderBottom: '3px solid #ff7a14',
                background: 'rgba(8, 13, 28, 0.94)',
                color: '#f7efdc',
                fontSize: 21,
                letterSpacing: '0.1em',
                cursor: 'pointer',
                boxShadow: '0 10px 28px rgba(0,0,0,0.62)',
              }}
            >
              Board Express
            </button>
          </motion.div>
        )}
      </div>

      <div
        ref={shadowVeilRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 22,
          opacity: 0,
          pointerEvents: 'none',
          background: 'radial-gradient(circle at 50% 52%, rgba(28, 16, 18, 0.82) 0%, #05060c 68%)',
        }}
      />

      <canvas
        ref={dustCanvasRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 24,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
        }}
      />

      <div
        aria-hidden="true"
        className="entry-letterbox-bar"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          maxHeight: barsRetracted ? 0 : 40,
          background: '#030408',
          zIndex: 42,
          transition: 'max-height 700ms cubic-bezier(0.22, 1, 0.36, 1)',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        className="entry-letterbox-bar"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          maxHeight: barsRetracted ? 0 : 40,
          background: '#030408',
          zIndex: 42,
          transition: 'max-height 700ms cubic-bezier(0.22, 1, 0.36, 1)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'fixed',
          top: 'max(6px, env(safe-area-inset-top))',
          right: 'max(10px, env(safe-area-inset-right))',
          zIndex: 48,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          maxWidth: 'calc(100vw - 20px)',
        }}
      >
        {introBlocked && beat === 'exterior' && !isMuted && (
          <button
            type="button"
            onClick={() => {
              trainAudio.unlock();
              voiceEngine.setMuted(false);
              playIntroClip();
            }}
            className="font-mono cc-top-btn"
            title="Play welcome voice announcement"
            style={{
              borderRadius: 4,
              border: '1px solid #ff944d',
              background: 'rgba(232, 93, 4, 0.28)',
              color: '#ffe2ba',
              fontSize: 10.5,
              letterSpacing: '0.07em',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              cursor: 'pointer',
              boxShadow: '0 0 14px rgba(255, 138, 52, 0.35)',
              whiteSpace: 'nowrap',
            }}
          >
            <Play size={11} fill="currentColor" /> <span>PLAY WELCOME</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => void toggleFullscreenRotate()}
          className="font-mono cc-top-btn"
          aria-label={isTouchMobile && isPortrait ? 'Rotate phone and enter fullscreen' : isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          title={isTouchMobile && isPortrait ? 'Rotate & Fullscreen' : isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          style={{
            borderRadius: 4,
            border: `1px solid ${isTouchMobile && isPortrait ? '#ff944d' : 'rgba(200, 154, 76, 0.45)'}`,
            background: isTouchMobile && isPortrait ? 'rgba(232, 93, 4, 0.22)' : 'rgba(12, 16, 28, 0.65)',
            color: '#f7efdc',
            fontSize: 10.5,
            letterSpacing: '0.07em',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          {isTouchMobile && isPortrait ? <RotateCw size={12} /> : isFullscreen ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
          <span className="cc-top-btn-label">{isTouchMobile && isPortrait ? 'ROTATE' : isFullscreen ? 'EXIT FULL' : 'FULLSCREEN'}</span>
        </button>

        <button
          type="button"
          onClick={handleReplayEntry}
          className="font-mono cc-top-btn"
          title="Replay Entry Sequence"
          style={{
            borderRadius: 4,
            border: '1px solid rgba(200, 154, 76, 0.45)',
            background: 'rgba(12, 16, 28, 0.65)',
            color: 'rgba(247, 239, 220, 0.85)',
            fontSize: 10.5,
            letterSpacing: '0.07em',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          <RotateCcw size={12} /> <span className="cc-top-btn-label">REPLAY ENTRY</span>
        </button>

        <button
          type="button"
          onClick={handleToggleMute}
          aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
          style={{
            width: 28,
            height: 28,
            borderRadius: 4,
            border: '1px solid rgba(200, 154, 76, 0.45)',
            background: 'rgba(12, 16, 28, 0.65)',
            color: '#f7efdc',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
        </button>
      </div>
    </section>
  );
}
