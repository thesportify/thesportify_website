import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Stamp } from 'lucide-react';
import type { Station2DConfig } from '../types/scene2d';
import { useJourneyStore } from '../state/useJourneyStore';
import { trainAudio } from '../audio/TrainAudioEngine';
import { stationMusic } from '../audio/StationMusicEngine';
import { voiceEngine, VOICE_CLIPS } from '../audio/VoiceEngine';
import { VandeBharat2D } from '../scenes2d/VandeBharat2D';
import {
  AnamorphicFlare,
  DistanceHaze,
  GodRays,
  ProceduralDunes,
  VolumetricClouds,
} from '../scenes2d/EnvVFX2D';
import { PassengerSilhouettes } from '../scenes2d/PassengerSilhouettes';
import { BillboardParade, updateBillboardParade } from '../ui/BillboardMedia';
import { getLegSchedule } from '../data/monthGallery';
import { RailTrack2D } from '../scenes2d/RailTrack2D';
import { IndianStationBoard } from '../scenes2d/IndianStationBoard';
import { StationAmbience2D } from '../scenes2d/StationAmbience2D';

export interface Leg04GujaratProps {
  station: Station2DConfig;
  onSpeedChange: (kmph: number) => void;
  onComplete: () => void;
}

function easeInQuad(t: number): number { return t * t; }
function easeOutCubic(t: number): number { return 1 - Math.pow(1 - t, 3); }
function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

const SCHED = getLegSchedule('APR');
const S1_END = SCHED.s1End;
const S2_END = SCHED.s2End;
const S3_END = SCHED.s3End;
const ARRIVE_END = SCHED.arriveEnd;
const TICKET_DELAY_MS = 800;

/**
 * Bespoke Leg 04: APRIL — Mumbai → Gujarat (Statue of Unity & Golden Horizon).
 * Atmosphere: Vast open flatlands, crisp high-contrast sunrise-to-gold sky, minimal haze.
 */
export function Leg04Gujarat({ station, onSpeedChange, onComplete }: Leg04GujaratProps) {
  const passenger = useJourneyStore((s) => s.passenger);
  const setAnswer = useJourneyStore((s) => s.setAnswer);

  const [trainSpeed, setTrainSpeed] = useState(0);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [showTicket, setShowTicket] = useState(false);
  const [departing, setDeparting] = useState(false);

  const s1Ref = useRef<HTMLDivElement>(null);
  const s1CityRef = useRef<HTMLDivElement>(null);
  const s1TrainRef = useRef<HTMLDivElement>(null);

  const s2Ref = useRef<HTMLDivElement>(null);
  const s2FlatsRef = useRef<HTMLDivElement>(null);
  const s2BoardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const s3Ref = useRef<HTMLDivElement>(null);
  const s3StatueRef = useRef<HTMLDivElement>(null);
  const s3TrainRef = useRef<HTMLDivElement>(null);
  const flareWipeRef = useRef<HTMLDivElement>(null);

  const s4Ref = useRef<HTMLDivElement>(null);
  const s4TrainRef = useRef<HTMLDivElement>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement>(null);

  const startRef = useRef(0);
  const distRef = useRef(0);
  const brakeRef = useRef(false);
  const arriveRef = useRef(false);
  const departingRef = useRef(false);
  const departStartRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const onSpeedRef = useRef(onSpeedChange);
  onSpeedRef.current = onSpeedChange;

  useEffect(() => {
    trainAudio.setAmbient('city');
    trainAudio.setOceanSurf(0);
    trainAudio.setWaterfall(0);
    trainAudio.setDesertWind(0.06);
    return () => {
      voiceEngine.cancel();
      trainAudio.setDesertWind(0);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    startRef.current = performance.now();
    let last = startRef.current;
    let uiTick = 0;
    let lastQSpd = -1;
    let lastKmph = -1;

    const canvas = fxCanvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;
    let cw = window.innerWidth;
    let ch = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const lines = Array.from({ length: 28 }, (_, i) => ({
      x: Math.random() * cw,
      y: Math.random() * ch,
      len: i < 12 ? 90 + Math.random() * 140 : 2.2,
      speed: i < 12 ? 520 + Math.random() * 340 : 80 + Math.random() * 60,
      a: i < 12 ? 0.14 : 0.34,
      isStreak: i < 12,
    }));

    const resize = () => {
      cw = window.innerWidth;
      ch = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (canvas) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
        canvas.style.width = `${cw}px`;
        canvas.style.height = `${ch}px`;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - startRef.current) / 1000;

      let spd = 0;
      if (departingRef.current) {
        spd = easeInQuad(Math.min(1, (now - departStartRef.current) / 1600)) * 0.92;
      } else if (t < S1_END) {
        spd = easeInQuad(t / S1_END) * 0.9;
      } else if (t < S2_END) {
        spd = 0.9 + smoothstep(S1_END, 4.2, t) * 0.12;
      } else if (t < S3_END) {
        spd = 1.0 - smoothstep(S2_END, S3_END, t) * 0.08;
      } else if (t < ARRIVE_END) {
        spd = 0.92 * (1 - easeOutCubic((t - S3_END) / (ARRIVE_END - S3_END)));
      }

      distRef.current += spd * 295 * dt;
      const d = distRef.current;

      trainAudio.setSpeed(spd);
      trainAudio.setDesertWind(0.05 + spd * 0.06);

      if (t >= S3_END + 0.05 && !brakeRef.current) {
        brakeRef.current = true;
        trainAudio.playAirBrake();
      }
      if (t >= ARRIVE_END && !arriveRef.current && !departingRef.current) {
        arriveRef.current = true;
        setArrived(true);
        setDoorsOpen(true);
        trainAudio.playStationBell();
        trainAudio.playDoorChime();
        timerRef.current = window.setTimeout(() => {
          setShowTicket(true);
          voiceEngine.playClip(VOICE_CLIPS.apr, 'How many sports did you play in 2026?');
        }, TICKET_DELAY_MS);
      }

      uiTick += dt;
      if (uiTick > 0.14) {
        uiTick = 0;
        const qSpd = spd < 0.015 ? 0 : spd < 0.4 ? 0.25 : 1;
        if (qSpd !== lastQSpd) { lastQSpd = qSpd; setTrainSpeed(qSpd); }
        const nextKmph = spd < 0.015 ? 0 : Math.round(spd * 155);
        if (nextKmph !== lastKmph) { lastKmph = nextKmph; onSpeedRef.current(nextKmph); }
      }

      // Shot 1: Leaving Mumbai glow behind
      if (s1Ref.current) { const v = 1 - smoothstep(S1_END - 0.3, S1_END + 0.25, t); s1Ref.current.style.opacity = v.toFixed(3); s1Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s1CityRef.current) s1CityRef.current.style.transform = `translate3d(${(-(d * 0.22) % 1600).toFixed(1)}px, 0, 0)`;
      if (s1TrainRef.current) {
        const sc = 1.06 - smoothstep(0, S1_END, t) * 0.08;
        s1TrainRef.current.style.transform = `translate3d(calc(-46% + ${(smoothstep(0, S1_END, t) * 10).toFixed(2)}vw), 0, 0) scale(${sc.toFixed(3)})`;
      }

      // Shot 2: Symmetrical ultra-wide flatland dolly + 2 freestanding Recap Billboards
      const s2In = smoothstep(S1_END - 0.3, S1_END + 0.25, t);
      const s2Out = 1 - smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s2Ref.current) { const v = s2In * s2Out; s2Ref.current.style.opacity = v.toFixed(3); s2Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s2FlatsRef.current) s2FlatsRef.current.style.transform = `translate3d(${(-(d * 0.65) % 1600).toFixed(1)}px, 0, 0)`;
      updateBillboardParade(s2BoardRefs.current, t, SCHED);

      // Shot 3: Monumental Statue of Unity scale reveal (slow vertical tilt up!)
      const s3In = smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s3Ref.current) { const v = t < S3_END + 0.05 ? s3In : 0; s3Ref.current.style.opacity = v.toFixed(3); s3Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s3StatueRef.current) {
        const tilt = smoothstep(S2_END, S3_END, t) * 26;
        s3StatueRef.current.style.transform = `translate3d(-50%, ${(-tilt).toFixed(1)}px, 0) scale(${(0.95 + smoothstep(S2_END, S3_END, t) * 0.08).toFixed(3)})`;
      }
      if (s3TrainRef.current) {
        const p = Math.max(0, Math.min(1, (t - S2_END) / 4.4));
        s3TrainRef.current.style.transform = `translate3d(${(-40 + p * 38).toFixed(2)}vw, 0, 0)`;
      }

      // Golden sun-flare bloom wipe (15.42s – 16.18s)
      if (flareWipeRef.current) {
        if (t >= S3_END - 0.38 && t <= S3_END + 0.38) {
          const fw = (t - (S3_END - 0.38)) / 0.76;
          const op = fw < 0.48 ? fw / 0.48 : (1 - fw) / 0.52;
          flareWipeRef.current.style.opacity = Math.max(0, Math.min(0.96, op)).toFixed(3);
        } else {
          flareWipeRef.current.style.opacity = '0';
        }
      }

      // Shot 4: Braking into APRIL — AHMEDABAD
      if (s4Ref.current) { const show = t >= S3_END; s4Ref.current.style.opacity = show ? '1' : '0'; s4Ref.current.style.visibility = show ? 'visible' : 'hidden'; }
      if (s4TrainRef.current) {
        let tx = 0;
        let dipY = 0;
        let dipRot = 0;
        if (departingRef.current) {
          tx = easeInQuad(Math.min(1, (now - departStartRef.current) / 1600)) * 125;
        } else if (t < ARRIVE_END) {
          const u = Math.max(0, Math.min(1, (t - S3_END) / (ARRIVE_END - S3_END)));
          tx = -76 * (1 - easeOutCubic(u));
          if (u > 0.86) {
            const p = (u - 0.86) / 0.14;
            dipY = Math.sin(p * Math.PI) * 3.8;
            dipRot = Math.sin(p * Math.PI) * 0.3;
          }
        }
        s4TrainRef.current.style.transform = `translate3d(calc(-50% + ${tx.toFixed(2)}vw), ${dipY.toFixed(2)}px, 0) rotate(${dipRot.toFixed(3)}deg)`;
        if (departingRef.current && now - departStartRef.current >= 1580) {
          cancelAnimationFrame(raf);
          onCompleteRef.current();
          return;
        }
      }

      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, ch);
        const speedMode = t >= S1_END && t < S2_END;
        for (const l of lines) {
          l.x -= (l.speed * (0.4 + spd * 0.9)) * dt;
          if (l.x < -160) l.x = cw + 40;
          if (l.isStreak && speedMode) {
            ctx.strokeStyle = `rgba(255, 240, 190, ${l.a})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(l.x, l.y);
            ctx.lineTo(l.x + l.len, l.y);
            ctx.stroke();
          } else if (!l.isStreak) {
            ctx.fillStyle = `rgba(255, 232, 168, ${l.a})`;
            ctx.beginPath();
            ctx.arc(l.x, l.y, l.len, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handleStamp = (e: React.FormEvent) => {
    e.preventDefault();
    if (departingRef.current) return;
    voiceEngine.cancel();
    departingRef.current = true;
    setDeparting(true);
    setShowTicket(false);
    setDoorsOpen(false);
    trainAudio.playTicketPunch();
    trainAudio.playDoorChime();
    stationMusic.advanceTo(4);
    window.setTimeout(() => trainAudio.playHorn(), 260);
    departStartRef.current = performance.now();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2, width: '100%', height: '100dvh', overflow: 'hidden', background: '#2f3e66' }}>
      {/* Shot 1: Leaving Mumbai lights into golden dawn plains */}
      <div ref={s1Ref} style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #27345a 0%, #996a3b 52%, #f8d888 88%, #342317 100%)', willChange: 'opacity' }}>
        <div ref={s1CityRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 260, display: 'flex', willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 260" preserveAspectRatio="none" style={{ width: 1600, height: 260, flexShrink: 0 }}>
              <path d="M0 260 V210 Q400 185 820 218 T1600 210 V260 Z" fill="#6b4b2a" opacity="0.7" />
              <g fill="#2b2436" opacity="0.76">
                {[[64, 118, 48], [126, 146, 44], [186, 104, 54], [254, 138, 46]].map(([x, y, w], i) => (
                  <g key={x}>
                    <rect x={x} y={y} width={w} height={260 - y} />
                    {[0, 1, 2].map((r) => (
                      <rect key={r} x={x + 10 + ((r + i) % 2) * 16} y={y + 18 + r * 30} width="9" height="10" fill="#ffd282" opacity={0.42 + ((i + r) % 3) * 0.16} />
                    ))}
                  </g>
                ))}
              </g>
            </svg>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #3c2614 0%, #140c06 100%)', borderTop: '4px solid #e0b35e' }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div ref={s1TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(920px, 116vw)', willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 2: Symmetrical ultra-wide flatland dolly + 2 freestanding Recap Billboards */}
      <div ref={s2Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #2b3f6b 0%, #c9862d 50%, #fde6a6 82%, #7c562c 83%, #3b2615 100%)', willChange: 'opacity' }}>
        <div aria-hidden="true" style={{ position: 'absolute', left: '78%', top: '30%', width: 108, height: 108, borderRadius: '50%', transform: 'translate(-50%, -50%)', background: '#fff3c4', boxShadow: '0 0 110px 44px rgba(255, 232, 168, 0.56)' }} />
        <div ref={s2FlatsRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 120, display: 'flex', willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 120" preserveAspectRatio="none" style={{ width: 1600, height: 120, flexShrink: 0 }}>
              <ProceduralDunes seed={41 + dup * 9} width={1600} height={120} backFill="#8c5f2c" frontFill="#5b3a1c" rimColor="#ffe29c" scrubColor="#2e1d0f" />
            </svg>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #4f331c 0%, #170e07 100%)', borderTop: '4px solid #f0c26c', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(840px, 108vw)', transform: 'translate3d(-50%, 0, 0)', zIndex: 4 }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
        {/* 2 UNIQUE A-Frame 2026 Recap Billboards (standing behind train track) */}
        <BillboardParade
          month="APR"
          schedule={SCHED}
          boardRefs={s2BoardRefs}
          firstBoard={{ tag: 'APRIL 2026 • ON GROUND', headline: 'CRICKET MEETUP', sub: 'Play • Meet • Belong — Good Players, Better People' }}
          secondBoard={{ tag: 'APRIL 2026 • TRIALS', headline: 'REGIONAL TRIALS', sub: station.achievements[1] ?? 'Regional Trials Across Every BS Hub' }}
        />
      </div>

      {/* Shot 3: Monumental Statue of Unity Vertical Tilt Reveal */}
      <div ref={s3Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #2b3c66 0%, #c98026 48%, #fde49f 76%, #7d5428 77%, #2f1e10 100%)', willChange: 'opacity' }}>
        <VolumetricClouds palette="golden" opacity={0.56} speedSec={38} top="3%" height="28vh" />
        <GodRays originX="52%" originY="28%" color="rgba(255, 232, 156, 0.24)" angle={-16} opacity={0.86} zIndex={2} />
        <AnamorphicFlare x="52%" y="34%" color="#ffe28a" width="min(620px, 82vw)" opacity={0.52} zIndex={3} />
        <DistanceHaze color="rgba(253, 228, 159, 0.26)" bottom="18vh" height="24vh" zIndex={4} />
        <div aria-hidden="true" style={{ position: 'absolute', left: '52%', top: '34%', width: 180, height: 180, borderRadius: '50%', transform: 'translate(-50%, -50%)', background: '#fff5ca', boxShadow: '0 0 150px 70px rgba(255, 224, 138, 0.56)' }} />
        <div ref={s3StatueRef} style={{ position: 'absolute', left: '50%', bottom: 'calc(18vh - 28px)', width: 'min(580px, 78vw)', height: 'min(76vh, 690px)', transformOrigin: '50% 100%', willChange: 'transform', zIndex: 3 }}>
          <svg viewBox="0 0 400 500" style={{ width: '100%', height: '100%' }} aria-label="Statue of Unity">
            <defs>
              <linearGradient id="sou-bronze" x1="0" y1="0" x2="1" y2="0.15">
                <stop offset="0%" stopColor="#1f140c" />
                <stop offset="32%" stopColor="#4f331b" />
                <stop offset="68%" stopColor="#825329" />
                <stop offset="92%" stopColor="#c9883e" />
                <stop offset="100%" stopColor="#ffd98a" />
              </linearGradient>
              <linearGradient id="sou-copper" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#2e1d11" />
                <stop offset="55%" stopColor="#694322" />
                <stop offset="100%" stopColor="#e2a856" />
              </linearGradient>
              <linearGradient id="sou-podium" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#825c36" />
                <stop offset="50%" stopColor="#4d341c" />
                <stop offset="100%" stopColor="#211409" />
              </linearGradient>
            </defs>

            {/* Distant Narmada riverfront mountain ridge & Sadhu Bet island base */}
            <path d="M0 442 Q90 422 200 434 T400 426 V500 H0 Z" fill="#4f331a" opacity="0.6" />
            <rect x="0" y="470" width="400" height="30" fill="#2c3e52" opacity="0.58" />
            <line x1="0" y1="470" x2="400" y2="470" stroke="#ffe49e" strokeWidth="1.5" opacity="0.45" />

            {/* Stepped Monumental Podium & Star-shaped Base */}
            <polygon points="74,474 326,474 282,366 118,366" fill="url(#sou-podium)" />
            <polygon points="74,474 326,474 282,366 118,366" fill="url(#pat-stone-grain)" opacity="0.42" />
            {/* Vertical concrete flutes & grand terrace arches on podium */}
            {[114, 148, 182, 218, 252, 286].map((fx) => (
              <line key={fx} x1={fx} y1="474" x2={200 + (fx - 200) * 0.72} y2="366" stroke="rgba(255,220,148,0.18)" strokeWidth="2.5" />
            ))}
            <rect x="128" y="346" width="144" height="22" rx="3" fill="#322012" stroke="#d49c52" strokeWidth="1.2" />
            {/* Pedestal lotus base rings */}
            <rect x="140" y="334" width="120" height="14" rx="2" fill="#4f341b" />
            <line x1="140" y1="335" x2="260" y2="335" stroke="#ffd885" strokeWidth="1.4" opacity="0.62" />

            {/* Sculpted Statue of Sardar Vallabhbhai Patel (bronze panels & iconic silhouette) */}
            <g>
              {/* Legs & flowing dhoti base */}
              <path
                d="M158 334 L152 246 L160 218 L240 218 L248 246 L242 334 L212 334 L206 254 L194 254 L188 334 Z"
                fill="url(#sou-bronze)"
              />
              {/* Crisp dhoti vertical pleat creases & shadow split */}
              <path d="M174 252 L170 332 M186 244 L182 332 M214 244 L218 332 M226 252 L230 332" stroke="#1e1209" strokeWidth="2.2" opacity="0.62" />
              {/* Shoes on pedestal */}
              <ellipse cx="172" cy="333" rx="14" ry="4" fill="#1b1109" />
              <ellipse cx="228" cy="333" rx="14" ry="4" fill="#1b1109" />

              {/* Broad torso, kurtā jacket & arms resting naturally alongside dhoti */}
              <path
                d="M150 226 L138 214 C132 178 134 134 146 112 C156 96 174 90 184 88 L216 88 C226 90 244 96 254 112 C266 134 268 178 262 214 L250 226 Z"
                fill="url(#sou-bronze)"
              />
              {/* Sculpted left & right jacket sleeves + subtle bronze panel seams */}
              <path d="M152 114 L144 204 L158 210 L166 128 Z" fill="#2a1a0e" opacity="0.45" />
              <path d="M248 114 L256 204 L242 210 L234 128 Z" fill="#d99a4a" opacity="0.28" />
              <path d="M196 100 V218" stroke="#241509" strokeWidth="2.2" opacity="0.55" />
              {/* Viewing gallery horizontal chest band (subtle realistic architectural detail!) */}
              <rect x="176" y="142" width="48" height="4.5" rx="2" fill="#1d1209" opacity="0.72" />
              <rect x="180" y="143" width="40" height="1.6" rx="0.8" fill="#ffe6a6" opacity="0.5" />

              {/* Iconic draped shoulder shawl falling diagonally from left shoulder across chest */}
              <path
                d="M168 88 C158 112 166 154 198 188 C218 210 236 226 244 266 L256 254 C250 218 240 198 222 174 C194 138 184 114 190 88 Z"
                fill="url(#sou-copper)"
                stroke="#ffd885"
                strokeWidth="1.6"
                strokeOpacity="0.58"
              />
              {/* Flowing diagonal shawl fold creases */}
              <path d="M174 102 C174 132 194 166 224 196 M182 96 C186 124 204 156 232 184" fill="none" stroke="#221308" strokeWidth="2" opacity="0.55" />

              {/* Sculpted hands */}
              <ellipse cx="146" cy="216" rx="7" ry="10" fill="#52331b" />
              <ellipse cx="254" cy="216" rx="7" ry="10" fill="#9e6b34" />

              {/* Neck & dignified sculpted head (distinct brow, jaw, ears & hairline) */}
              <rect x="188" y="72" width="24" height="20" rx="4" fill="url(#sou-bronze)" />
              <path
                d="M180 48 C180 30 220 30 220 48 C222 60 216 74 200 78 C184 74 178 60 180 48 Z"
                fill="url(#sou-bronze)"
              />
              {/* Ears */}
              <ellipse cx="179" cy="54" rx="3.2" ry="6" fill="#2c1b0e" />
              <ellipse cx="221" cy="54" rx="3.2" ry="6" fill="#b87c38" />
              {/* Sculpted forehead, nose ridge, brow & serene expression shading */}
              <path d="M186 46 Q200 41 214 46" fill="none" stroke="#26160a" strokeWidth="2" opacity="0.55" />
              <line x1="200" y1="48" x2="200" y2="61" stroke="#ffe4a0" strokeWidth="1.6" opacity="0.45" />
              <path d="M192 66 Q200 69 208 66" fill="none" stroke="#26160a" strokeWidth="1.8" opacity="0.52" />
              {/* Crisp sun-facing bronze rim light down right shoulder, shawl & crown */}
              <path d="M210 34 C222 40 222 58 214 74 L218 88 C236 92 252 104 256 126 C264 156 264 188 260 214" fill="none" stroke="#ffebae" strokeWidth="2.8" opacity="0.72" strokeLinecap="round" />
            </g>
          </svg>
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #4f331b 0%, #160d06 100%)', borderTop: '4px solid #f2c268' }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={4} />
        <div ref={s3TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(640px, 90vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 4: Braking into APRIL — GUJARAT */}
      <div ref={s4Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #2d3e68 0%, #cc842b 52%, #fde49f 86%, #382414 100%)', willChange: 'opacity' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: '18%', height: 18, background: '#162442', borderBottom: '4px solid #f2c268', zIndex: 4 }} />
        {[12, 37, 63, 88].map((pct) => (
          <div key={pct} style={{ position: 'absolute', left: `${pct}%`, top: 'calc(18% + 18px)', bottom: '18vh', width: 10, transform: 'translateX(-50%)', background: '#182542', zIndex: 2 }}>
            <div style={{ position: 'absolute', top: 6, left: '50%', transform: 'translateX(-50%)', width: 42, height: 8, borderRadius: 4, background: '#fff0be', boxShadow: '0 8px 36px 14px rgba(255,222,138,0.4)' }} />
          </div>
        ))}
        <div className="station-month-sign" style={{ position: 'absolute', left: '50%', top: 'calc(18% + 36px)', transform: 'translateX(-50%)', background: '#0f3b7c', color: '#f7f9fc', border: '4px solid #f7f9fc', borderRadius: 6, padding: '8px 28px 6px', textAlign: 'center', boxShadow: '0 14px 32px rgba(0,0,0,0.48)', whiteSpace: 'nowrap', zIndex: 5 }}>
          <div className="font-mono" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em', color: '#ffe6a8' }}>STOP 04 / 12 • 2026 RECAP</div>
          <div className="font-display" style={{ fontSize: 'clamp(22px, 3.8vw, 34px)', lineHeight: 1.04, letterSpacing: '0.07em' }}>APRIL</div>
        </div>
        <StationAmbience2D month="APR" />
        <IndianStationBoard city="Ahmedabad" code="ADI" side="right" />
        <div className="mob-platform-floor" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #402a17 0%, #140c06 100%)', borderTop: '5px solid #f5b82e', zIndex: 3 }} />
        <RailTrack2D className="mob-rail-track" bottom="max(102px, calc(18vh - 8px))" variant="platform" moving={trainSpeed >= 0.04} zIndex={4} />
        <div ref={s4TrainRef} className="mob-train-anchor" style={{ position: 'absolute', left: 'calc(50% + min(52px, 4.5vw))', bottom: 'max(102px, calc(18vh - 14px))', width: 'min(820px, 92vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={doorsOpen} overheadWire overheadWireColor="rgba(26, 20, 14, 0.54)" />
        </div>
        {arrived && !departing && (
          <div className="mob-platform-crowd" style={{ position: 'absolute', left: 0, right: 0, bottom: 'max(106px, 18vh)', height: 66, zIndex: 6 }}>
            <PassengerSilhouettes mode="offboarding" />
          </div>
        )}
      </div>

      {/* Golden sun-flare bloom wipe (Shot 3 -> Shot 4) */}
      <div ref={flareWipeRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, opacity: 0, zIndex: 16, pointerEvents: 'none', background: 'radial-gradient(circle at 50% 42%, #fff8dc 0%, #ffd278 46%, rgba(204,132,43,0.4) 100%)', willChange: 'opacity' }} />
      <canvas ref={fxCanvasRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 10, width: '100%', height: '100%', pointerEvents: 'none' }} />

      {/* Post-Halt Ticket Card */}
      <AnimatePresence>
        {showTicket && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 25, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: '0 12px max(10px, env(safe-area-inset-bottom))', pointerEvents: 'none' }}>
            <motion.form className="ticket-question-card" onSubmit={handleStamp} initial={{ opacity: 0, y: 38 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }} style={{ pointerEvents: 'auto', position: 'relative', width: 'min(820px, 100%)', background: '#f7efd8', color: '#0f284c', border: '2.5px solid #0f284c', borderTop: '7px solid #0f3b7c', borderRadius: 6, padding: '9px 14px 10px', boxShadow: '0 14px 40px rgba(0,0,0,0.65)' }}>
              <div aria-hidden="true" className="font-mono ticket-corner-stamp" style={{ position: 'absolute', right: 12, top: 6, fontSize: 9, fontWeight: 700, letterSpacing: '0.14em', color: 'rgba(15,59,124,0.72)', border: '1.5px solid rgba(15,59,124,0.45)', borderRadius: 999, padding: '2px 8px', transform: 'rotate(3deg)' }}>ADI • APR 2026</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, borderBottom: '1.5px dashed rgba(15,40,76,0.28)', paddingBottom: 4, marginBottom: 8 }}>
                <span className="font-mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', color: '#0f3b7c' }}>APRIL STOP • AHMEDABAD</span>
                <button type="button" onClick={handleStamp} className="font-mono" style={{ border: 0, background: 'none', color: 'rgba(15,40,76,0.55)', fontSize: 10.5, textDecoration: 'underline', cursor: 'pointer' }}>SKIP</button>
              </div>
              {station.prompts.map((p) => (
                <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <label htmlFor={`leg04-${p.id}`} className="font-display" style={{ fontSize: 'clamp(14px, 3vw, 16.5px)', color: '#0f284c', lineHeight: 1.1 }}>{p.question}</label>
                  <div style={{ display: 'flex', flexWrap: 'nowrap', alignItems: 'center', gap: 8 }}>
                    <input id={`leg04-${p.id}`} type="number" inputMode="numeric" min={p.min} max={p.max} placeholder={p.placeholder ?? ''} value={(passenger[p.key] as number | undefined) ?? ''} onChange={(e) => { if (e.target.value === '') { setAnswer(p.key, undefined as never); return; } const n = parseFloat(e.target.value); if (Number.isFinite(n)) setAnswer(p.key, n as never); }} style={{ flex: '1 1 0', minWidth: 0, height: 36, padding: '0 10px', borderRadius: 4, border: '2px solid rgba(15,40,76,0.45)', background: 'rgba(255,255,255,0.75)', color: '#0f284c', fontSize: 15, fontWeight: 600, fontFamily: 'var(--font-body)', outline: 'none' }} />
                    <button type="submit" className="font-display" style={{ flexShrink: 0, height: 36, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px clamp(11px, 3vw, 20px) 0', borderRadius: 4, border: '2px solid #0f284c', background: '#0f3b7c', color: '#ffe6a8', fontSize: 'clamp(15px, 3.6vw, 19px)', letterSpacing: '0.07em', whiteSpace: 'nowrap', cursor: 'pointer' }}>
                      <Stamp size={15} color="#ffe6a8" /> STAMP &amp; DEPART
                    </button>
                  </div>
                </div>
              ))}
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
