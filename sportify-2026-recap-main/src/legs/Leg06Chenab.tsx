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
  AOContactBand,
  AnamorphicFlare,
  DistanceHaze,
  GodRays,
  MistRibbons,
  ProceduralPines,
  VolumetricClouds,
} from '../scenes2d/EnvVFX2D';
import { PassengerSilhouettes } from '../scenes2d/PassengerSilhouettes';
import { BillboardParade, updateBillboardParade } from '../ui/BillboardMedia';
import { getLegSchedule } from '../data/monthGallery';
import { RailTrack2D } from '../scenes2d/RailTrack2D';
import { IndianStationBoard } from '../scenes2d/IndianStationBoard';
import { StationAmbience2D } from '../scenes2d/StationAmbience2D';

export interface Leg06ChenabProps {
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

const SCHED = getLegSchedule('JUN');
const S1_END = SCHED.s1End;
const S2_END = SCHED.s2End;
const S3_END = SCHED.s3End;
const ARRIVE_END = SCHED.arriveEnd;
const TICKET_DELAY_MS = 800;

/**
 * Bespoke Leg 06: JUNE — Rajasthan → Kashmir (Chenab Rail Bridge).
 * Atmosphere: Crisp alpine blue sky, snow-dusted peaks, deep turquoise gorge mist.
 */
export function Leg06Chenab({ station, onSpeedChange, onComplete }: Leg06ChenabProps) {
  const passenger = useJourneyStore((s) => s.passenger);
  const setAnswer = useJourneyStore((s) => s.setAnswer);

  const [trainSpeed, setTrainSpeed] = useState(0);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [showTicket, setShowTicket] = useState(false);
  const [departing, setDeparting] = useState(false);

  const s1Ref = useRef<HTMLDivElement>(null);
  const s1PeaksRef = useRef<HTMLDivElement>(null);
  const s1TrainRef = useRef<HTMLDivElement>(null);

  const s2Ref = useRef<HTMLDivElement>(null);
  const s2PinesBackRef = useRef<HTMLDivElement>(null);
  const s2PinesFrontRef = useRef<HTMLDivElement>(null);
  const s2BoardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const s3Ref = useRef<HTMLDivElement>(null);
  const s3ArchRef = useRef<HTMLDivElement>(null);
  const s3TrainRef = useRef<HTMLDivElement>(null);
  const beamWipeRef = useRef<HTMLDivElement>(null);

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
    trainAudio.setAmbient('mountain');
    trainAudio.setOceanSurf(0);
    trainAudio.setWaterfall(0);
    trainAudio.setDesertWind(0);
    trainAudio.setRiverNight(0);
    trainAudio.setAlpineWind(0.09);
    return () => {
      voiceEngine.cancel();
      trainAudio.setAlpineWind(0);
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
    const snow = Array.from({ length: 54 }, () => ({
      x: Math.random() * cw,
      y: Math.random() * ch,
      r: 1.4 + Math.random() * 2.4,
      vx: -38 - Math.random() * 54,
      vy: 28 + Math.random() * 38,
      a: 0.35 + Math.random() * 0.5,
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
        spd = easeInQuad(Math.min(1, (now - departStartRef.current) / 1600)) * 0.9;
      } else if (t < S1_END) {
        spd = easeInQuad(t / S1_END) * 0.84;
      } else if (t < S2_END) {
        spd = 0.84 + smoothstep(S1_END, 4.0, t) * 0.14;
      } else if (t < S3_END) {
        spd = 0.98 - smoothstep(S2_END, S3_END, t) * 0.1;
      } else if (t < ARRIVE_END) {
        spd = 0.88 * (1 - easeOutCubic((t - S3_END) / (ARRIVE_END - S3_END)));
      }

      distRef.current += spd * 260 * dt;
      const d = distRef.current;

      trainAudio.setSpeed(spd);
      trainAudio.setAlpineWind(t >= S2_END && t < S3_END ? 0.14 : 0.065 + spd * 0.04);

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
          voiceEngine.playClip(VOICE_CLIPS.jun, 'Have you ever won a Sportify event?');
        }, TICKET_DELAY_MS);
      }

      uiTick += dt;
      if (uiTick > 0.14) {
        uiTick = 0;
        const qSpd = spd < 0.015 ? 0 : spd < 0.4 ? 0.25 : 1;
        if (qSpd !== lastQSpd) { lastQSpd = qSpd; setTrainSpeed(qSpd); }
        const nextKmph = spd < 0.015 ? 0 : Math.round(spd * 138);
        if (nextKmph !== lastKmph) { lastKmph = nextKmph; onSpeedRef.current(nextKmph); }
      }

      // Shot 1: Leaving sandstone dunes into cool alpine ridges
      if (s1Ref.current) { const v = 1 - smoothstep(S1_END - 0.3, S1_END + 0.25, t); s1Ref.current.style.opacity = v.toFixed(3); s1Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s1PeaksRef.current) s1PeaksRef.current.style.transform = `translate3d(${(-(d * 0.28) % 1600).toFixed(1)}px, 0, 0)`;
      if (s1TrainRef.current) s1TrainRef.current.style.transform = `translate3d(calc(-56% + ${(smoothstep(0, S1_END, t) * 18).toFixed(2)}vw), 0, 0)`;

      // Shot 2: Elevated pine corridor + 2 frosted-steel Recap Billboards
      const s2In = smoothstep(S1_END - 0.3, S1_END + 0.25, t);
      const s2Out = 1 - smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s2Ref.current) { const v = s2In * s2Out; s2Ref.current.style.opacity = v.toFixed(3); s2Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s2PinesBackRef.current) s2PinesBackRef.current.style.transform = `translate3d(${(-(d * 0.24) % 1600).toFixed(1)}px, 0, 0)`;
      if (s2PinesFrontRef.current) s2PinesFrontRef.current.style.transform = `translate3d(${(-(d * 0.65) % 1600).toFixed(1)}px, 0, 0)`;
      updateBillboardParade(s2BoardRefs.current, t, SCHED);

      // Shot 3: Vertigo Chenab steel arch gorge reveal
      const s3In = smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s3Ref.current) { const v = t < S3_END - 0.04 ? s3In : 0; s3Ref.current.style.opacity = v.toFixed(3); s3Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s3ArchRef.current) {
        const sc = 0.94 + smoothstep(S2_END, S3_END, t) * 0.08;
        s3ArchRef.current.style.transform = `translate3d(-50%, 0, 0) scale(${sc.toFixed(3)})`;
      }
      if (s3TrainRef.current) {
        const p = Math.max(0, Math.min(1, (t - S2_END) / 4.4));
        s3TrainRef.current.style.transform = `translate3d(${(-46 + p * 44).toFixed(2)}vw, 0, 0)`;
      }

      // Passing steel arch truss beam wipe (15.46s – 16.08s)
      if (beamWipeRef.current) {
        if (t >= S3_END - 0.34 && t <= S3_END + 0.28) {
          const pw = (t - (S3_END - 0.34)) / 0.62;
          beamWipeRef.current.style.opacity = '1';
          beamWipeRef.current.style.transform = `translate3d(${(128 - pw * 256).toFixed(1)}vw, 0, 0) skewX(-8deg)`;
        } else {
          beamWipeRef.current.style.opacity = '0';
        }
      }

      // Shot 4: Braking into JUNE — KASHMIR
      if (s4Ref.current) { const show = t >= S3_END - 0.04; s4Ref.current.style.opacity = show ? '1' : '0'; s4Ref.current.style.visibility = show ? 'visible' : 'hidden'; }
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
        for (const f of snow) {
          f.x += (f.vx - spd * 85) * dt;
          f.y += f.vy * dt;
          if (f.x < -12) f.x = cw + 12;
          if (f.y > ch + 12) f.y = -12;
          ctx.fillStyle = `rgba(240, 250, 255, ${f.a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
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

  const handleStamp = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (departingRef.current) return;
    voiceEngine.cancel();
    departingRef.current = true;
    setDeparting(true);
    setShowTicket(false);
    setDoorsOpen(false);
    trainAudio.playTicketPunch();
    trainAudio.playDoorChime();
    stationMusic.advanceTo(6);
    window.setTimeout(() => trainAudio.playHorn(), 260);
    departStartRef.current = performance.now();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2, width: '100%', height: '100dvh', overflow: 'hidden', background: '#183d63' }}>
      {/* Shot 1: Leaving sandstone dunes into cool alpine slate & snow ridges */}
      <div ref={s1Ref} style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #1b4372 0%, #5b8fb8 54%, #d9eef8 88%, #284257 100%)', willChange: 'opacity' }}>
        <div ref={s1PeaksRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 340, display: 'flex', willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 340" preserveAspectRatio="none" style={{ width: 1600, height: 340, flexShrink: 0 }}>
              <path d="M0 248 L220 112 L390 198 L610 66 L850 184 L1080 90 L1320 188 L1600 248 V340 H0 Z" fill="#4f6d88" />
              <path d="M555 112 L610 66 L678 122 L636 112 L610 130 L584 106 Z" fill="#f3faff" />
              <path d="M1032 132 L1080 90 L1140 138 L1098 126 L1076 144 Z" fill="#f3faff" />
              <path d="M0 284 C320 220, 620 296, 980 246 C1260 206, 1440 278, 1600 284 V340 H0 Z" fill="#23404e" />
              <g transform="translate(180, 268)">
                <rect x="20" y="28" width="6" height="58" fill="#18242e" />
                <rect x="96" y="28" width="6" height="58" fill="#18242e" />
                <rect x="0" y="0" width="122" height="30" rx="4" fill="#f4c430" stroke="#2b120b" strokeWidth="2.5" />
                <text x="61" y="20" textAnchor="middle" fill="#2b120b" fontSize="13" style={{ fontFamily: 'var(--font-display)' }}>RAJASTHAN</text>
              </g>
            </svg>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #1d3544 0%, #09151d 100%)', borderTop: '4px solid #b4d4ea', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div ref={s1TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(920px, 116vw)', zIndex: 4, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 2: High-Altitude Pine Corridor + 2 Frosted-Steel Recap Billboards */}
      <div ref={s2Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #163d6e 0%, #4c8ec2 54%, #d6ecf8 88%, #1f3c4c 100%)', willChange: 'opacity' }}>
        <div ref={s2PinesBackRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 340, display: 'flex', zIndex: 1, willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 340" preserveAspectRatio="none" style={{ width: 1600, height: 340, flexShrink: 0 }}>
              <path d="M0 202 L190 92 L410 184 L680 70 L960 172 L1240 84 L1470 166 L1600 202 V340 H0 Z" fill="#5e7f9c" />
              <path d="M626 112 L680 70 L740 120 L696 108 L674 128 Z" fill="#f5fbff" />
              <path d="M1190 122 L1240 84 L1296 130 L1254 118 L1234 134 Z" fill="#f5fbff" />
            </svg>
          ))}
        </div>

        {/* Layered dark Himalayan pine silhouettes (behind billboard text & train) */}
        <div ref={s2PinesFrontRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 220, display: 'flex', zIndex: 2, willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 220" preserveAspectRatio="none" style={{ width: 1600, height: 220, flexShrink: 0 }}>
              <ProceduralPines seed={37 + dup * 9} count={22} width={1600} baseY={220} color="#17303d" snowColor="#e5f4ff" />
            </svg>
          ))}
        </div>

        {/* 2 UNIQUE Snow-Truss 2026 Recap Billboards (standing behind train track) */}
        <BillboardParade
          month="JUN"
          schedule={SCHED}
          boardRefs={s2BoardRefs}
          firstBoard={{ tag: 'JUNE 2026 • FLAGSHIP FEST', headline: "SPORTIFY × PARADOX'26", sub: 'Reaching New Heights Together' }}
          secondBoard={{ tag: 'JUNE 2026 • CHALLENGES', headline: 'STREAK LEADERS', sub: station.achievements[1] ?? 'Fitness Challenges & Streak Leaders Crowned' }}
          zIndex={3}
        />

        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #1b3140 0%, #09131a 100%)', borderTop: '4px solid #c5e3f6', zIndex: 4 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={4} />
        <div style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(840px, 108vw)', transform: 'translate3d(-50%, 0, 0)', zIndex: 5 }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 3: Vertigo Chenab Steel Arch Gorge Reveal */}
      <div ref={s3Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #143d70 0%, #4b8ec2 46%, #d5edf9 72%, #195f6e 86%, #0d3a46 100%)', willChange: 'opacity' }}>
        <VolumetricClouds palette="alpine" opacity={0.62} speedSec={40} top="2%" height="26vh" />
        <GodRays originX="72%" originY="16%" color="rgba(235, 248, 255, 0.22)" angle={-20} opacity={0.85} zIndex={2} />
        <AnamorphicFlare x="72%" y="24%" color="#bfe6ff" width="min(560px, 76vw)" opacity={0.48} zIndex={3} />
        <MistRibbons color="rgba(220, 244, 255, 0.24)" bottom="14vh" height="22vh" speedSec={28} />
        <DistanceHaze color="rgba(213, 237, 249, 0.28)" bottom="24vh" height="24vh" zIndex={2} />
        <AOContactBand bottom="20vh" height="3.8vh" opacity={0.44} zIndex={3} />
        <div aria-hidden="true" style={{ position: 'absolute', left: '72%', top: '24%', width: 112, height: 112, borderRadius: '50%', transform: 'translate(-50%, -50%)', background: '#fff7e0', boxShadow: '0 0 120px 44px rgba(255,244,210,0.48)' }} />
        {/* Deep turquoise Chenab river below gorge */}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '24vh', background: 'linear-gradient(180deg, #1d7e8d 0%, #0e444f 100%)' }}>
          <div style={{ position: 'absolute', left: '62%', top: '12%', width: '22%', height: '65%', background: 'radial-gradient(ellipse at 50% 0%, rgba(255,247,224,0.36) 0%, transparent 72%)' }} />
        </div>

        {/* Towering Chenab Canyon Cliffs + Steel Arch Truss Span */}
        <div ref={s3ArchRef} style={{ position: 'absolute', left: '50%', bottom: 0, width: '104vw', height: '88vh', transformOrigin: '50% 100%', willChange: 'transform' }}>
          <svg viewBox="0 0 1600 640" preserveAspectRatio="xMidYMax slice" style={{ width: '100%', height: '100%' }}>
            {/* Distant snow peaks */}
            <path d="M0 320 L210 160 L440 280 L760 120 L1080 268 L1360 140 L1600 280 V640 H0 Z" fill="#527896" opacity="0.58" />
            <path d="M708 164 L760 120 L822 172 L772 156 L750 176 Z" fill="#f2faff" opacity="0.82" />
            {/* Iconic Chenab double-rib steel arch with diagonal cross-bracing */}
            <path d="M292 544 Q800 184 1308 544" stroke="#dbeaf4" strokeWidth="14" fill="none" />
            <path d="M326 572 Q800 232 1274 572" stroke="#8fb3cb" strokeWidth="8" fill="none" />
            {[380, 460, 540, 620, 700, 780, 860, 940, 1020, 1100, 1180].map((x) => {
              const t1 = (x - 292) / 1016;
              const t2 = (x + 80 - 292) / 1016;
              const y1 = (1 - t1) * (1 - t1) * 544 + 2 * (1 - t1) * t1 * 184 + t1 * t1 * 544;
              const y2 = (1 - t2) * (1 - t2) * 544 + 2 * (1 - t2) * t2 * 184 + t2 * t2 * 544;
              return (
                <g key={`x-${x}`} stroke="#c7dfef" strokeWidth="2.4" opacity="0.72">
                  <line x1={x} y1={y1} x2={x + 40} y2={y2 + 24} />
                  <line x1={x + 40} y1={y2 + 24} x2={x + 80} y2={y2} />
                </g>
              );
            })}
            {/* Vertical steel spandrel piers up to high deck (y=282) */}
            {[460, 540, 620, 700, 780, 860, 940, 1020, 1100, 1140].map((x) => {
              const t = (x - 292) / 1016;
              const archY = (1 - t) * (1 - t) * 544 + 2 * (1 - t) * t * 184 + t * t * 544;
              return <line key={x} x1={x} y1="286" x2={x} y2={Math.max(288, archY)} stroke="#c7dfef" strokeWidth="5" />;
            })}
            {/* Left & Right steep rocky gorge cliffs (stone grain + pine tufts) */}
            <path d="M0 240 L260 286 L410 470 L460 640 H0 Z" fill="#2c4459" />
            <path d="M0 240 L260 286 L410 470 L460 640 H0 Z" fill="url(#pat-stone-grain)" opacity="0.45" />
            <path d="M1600 230 L1340 284 L1190 470 L1140 640 H1600 Z" fill="#273c4f" />
            <path d="M1600 230 L1340 284 L1190 470 L1140 640 H1600 Z" fill="url(#pat-stone-grain)" opacity="0.45" />
            {/* High steel rail bridge deck with rivet texture */}
            <rect x="296" y="286" width="28" height="220" fill="#a8bcca" />
            <rect x="1276" y="286" width="28" height="220" fill="#a8bcca" />
            <rect x="0" y="276" width="1600" height="14" fill="url(#pbr-steel)" />
            <rect x="0" y="276" width="1600" height="14" fill="url(#pat-steel-rivet)" opacity="0.52" />
            <rect x="0" y="276" width="1600" height="3" fill="#e5f4ff" />
          </svg>
        </div>

        {/* High Chenab steel bridge rail flush under train bogies */}
        <RailTrack2D bottom="45.8vh" variant="bridge" moving={trainSpeed >= 0.04} zIndex={4} />
        {/* Vande Bharat cruising across the high Chenab bridge deck */}
        <div ref={s3TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'calc(45.5vh)', width: 'min(480px, 68vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 4: Braking into JUNE — KASHMIR Alpine Platform */}
      <div ref={s4Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #163e6f 0%, #4e90c2 56%, #d9eef8 86%, #1f394c 100%)', willChange: 'opacity' }}>
        {/* Slanted alpine slate roof canopy */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: '16%', height: 24, background: 'linear-gradient(180deg, #273c4f 0%, #162430 100%)', borderBottom: '4px solid #d9eef8', zIndex: 4 }} />
        {[12, 37, 63, 88].map((pct) => (
          <div key={pct} style={{ position: 'absolute', left: `${pct}%`, top: 'calc(16% + 24px)', bottom: '18vh', width: 11, transform: 'translateX(-50%)', background: '#1e3040', zIndex: 2 }}>
            <div style={{ position: 'absolute', top: 6, left: '50%', transform: 'translateX(-50%)', width: 42, height: 8, borderRadius: 4, background: '#fff0be', boxShadow: '0 8px 36px 14px rgba(255,220,136,0.44)' }} />
          </div>
        ))}
        <div className="station-month-sign" style={{ position: 'absolute', left: '50%', top: 'calc(16% + 42px)', transform: 'translateX(-50%)', background: '#0f3b7c', color: '#f7f9fc', border: '4px solid #f7f9fc', borderRadius: 6, padding: '8px 28px 6px', textAlign: 'center', boxShadow: '0 14px 32px rgba(0,0,0,0.48)', whiteSpace: 'nowrap', zIndex: 5 }}>
          <div className="font-mono" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em', color: '#bfe3fa' }}>STOP 06 / 12 • 2026 RECAP</div>
          <div className="font-display" style={{ fontSize: 'clamp(22px, 3.8vw, 34px)', lineHeight: 1.04, letterSpacing: '0.07em' }}>JUNE</div>
        </div>
        <StationAmbience2D month="JUN" />
        <IndianStationBoard city="Kashmir" code="REASI" side="right" />
        <div className="mob-platform-floor" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #213748 0%, #0b161f 100%)', borderTop: '5px solid #f5b82e', zIndex: 3 }} />
        <RailTrack2D className="mob-rail-track" bottom="max(102px, calc(18vh - 8px))" variant="platform" moving={trainSpeed >= 0.04} zIndex={4} />
        <div ref={s4TrainRef} className="mob-train-anchor" style={{ position: 'absolute', left: 'calc(50% + min(52px, 4.5vw))', bottom: 'max(102px, calc(18vh - 14px))', width: 'min(820px, 92vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={doorsOpen} overheadWire overheadWireColor="rgba(22, 34, 48, 0.54)" />
        </div>
        {arrived && !departing && (
          <div className="mob-platform-crowd" style={{ position: 'absolute', left: 0, right: 0, bottom: 'max(106px, 18vh)', height: 66, zIndex: 6 }}>
            <PassengerSilhouettes mode="offboarding" />
          </div>
        )}
      </div>

      {/* Steel arch truss beam wipe (Shot 3 -> Shot 4) */}
      <div ref={beamWipeRef} aria-hidden="true" style={{ position: 'fixed', top: -20, bottom: -20, left: 0, width: '44vw', opacity: 0, zIndex: 15, pointerEvents: 'none', background: 'linear-gradient(90deg, #1b2c3b 0%, #4b6c87 46%, #1b2c3b 100%)', willChange: 'transform, opacity' }} />
      <canvas ref={fxCanvasRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 10, width: '100%', height: '100%', pointerEvents: 'none' }} />

      {/* Post-Halt Ticket Card (boolean Yes/No) */}
      <AnimatePresence>
        {showTicket && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 25, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: '0 12px max(10px, env(safe-area-inset-bottom))', pointerEvents: 'none' }}>
            <motion.form className="ticket-question-card" onSubmit={handleStamp} initial={{ opacity: 0, y: 38 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }} style={{ pointerEvents: 'auto', position: 'relative', width: 'min(820px, 100%)', background: '#f2f7fb', color: '#13314d', border: '2.5px solid #13314d', borderTop: '7px solid #0f3b7c', borderRadius: 6, padding: '9px 14px 10px', boxShadow: '0 14px 40px rgba(0,0,0,0.65)' }}>
              <div aria-hidden="true" className="font-mono ticket-corner-stamp" style={{ position: 'absolute', right: 12, top: 6, fontSize: 9, fontWeight: 700, letterSpacing: '0.14em', color: 'rgba(15,59,124,0.72)', border: '1.5px solid rgba(15,59,124,0.45)', borderRadius: 999, padding: '2px 8px', transform: 'rotate(-3deg)' }}>REASI • JUN 2026</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, borderBottom: '1.5px dashed rgba(19,49,77,0.28)', paddingBottom: 4, marginBottom: 8 }}>
                <span className="font-mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', color: '#0f3b7c' }}>JUNE STOP • CHENAB GORGE</span>
                <button type="button" onClick={() => handleStamp()} className="font-mono" style={{ border: 0, background: 'none', color: 'rgba(19,49,77,0.55)', fontSize: 10.5, textDecoration: 'underline', cursor: 'pointer' }}>SKIP</button>
              </div>
              {station.prompts.map((p) => {
                const val = Boolean(passenger[p.key]);
                return (
                  <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span className="font-display" style={{ fontSize: 'clamp(14px, 3vw, 16.5px)', color: '#13314d', lineHeight: 1.1 }}>{p.question}</span>
                    <div style={{ display: 'flex', flexWrap: 'nowrap', alignItems: 'center', gap: 8 }}>
                      <div style={{ display: 'flex', flex: '1 1 0', gap: 6 }}>
                        {[
                          { label: 'YES 🏆', v: true },
                          { label: 'NOT YET', v: false },
                        ].map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => {
                              trainAudio.playTicketPunch();
                              setAnswer(p.key, opt.v as never);
                            }}
                            style={{
                              flex: 1,
                              height: 36,
                              borderRadius: 4,
                              border: `2px solid ${val === opt.v ? '#0f3b7c' : 'rgba(19,49,77,0.38)'}`,
                              background: val === opt.v ? '#0f3b7c' : 'rgba(255,255,255,0.82)',
                              color: val === opt.v ? '#e6f5ff' : '#13314d',
                              fontSize: 13.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <button type="submit" className="font-display" style={{ flexShrink: 0, height: 36, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px clamp(11px, 3vw, 20px) 0', borderRadius: 4, border: '2px solid #13314d', background: '#13314d', color: '#cfe9ff', fontSize: 'clamp(15px, 3.6vw, 19px)', letterSpacing: '0.07em', whiteSpace: 'nowrap', cursor: 'pointer' }}>
                        <Stamp size={15} color="#cfe9ff" /> STAMP &amp; DEPART
                      </button>
                    </div>

                    {/* Conditional winner details revealed cleanly only when user picks YES */}
                    {val && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.28 }}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                          gap: 8,
                          padding: '7px 9px',
                          borderRadius: 5,
                          background: 'rgba(15, 59, 124, 0.08)',
                          border: '1.5px dashed rgba(15, 59, 124, 0.42)',
                        }}
                      >
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span className="font-mono" style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.12em', color: '#0f3b7c' }}>
                            WHICH GAME / EVENT?
                          </span>
                          <input
                            type="text"
                            maxLength={48}
                            placeholder="e.g. Badminton Singles, Chess…"
                            value={passenger.wonGame ?? ''}
                            onChange={(e) => setAnswer('wonGame', e.target.value)}
                            style={{
                              height: 32,
                              padding: '0 9px',
                              borderRadius: 4,
                              border: '1.5px solid rgba(19,49,77,0.42)',
                              background: '#ffffff',
                              color: '#13314d',
                              fontSize: 13.5,
                              fontWeight: 600,
                              fontFamily: 'var(--font-body)',
                              outline: 'none',
                            }}
                          />
                        </label>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span className="font-mono" style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.12em', color: '#0f3b7c' }}>
                            WHICH YEAR &amp; WHEN?
                          </span>
                          <input
                            type="text"
                            maxLength={32}
                            placeholder="e.g. May 2026 / Paradox '26"
                            value={passenger.wonWhen ?? ''}
                            onChange={(e) => setAnswer('wonWhen', e.target.value)}
                            style={{
                              height: 32,
                              padding: '0 9px',
                              borderRadius: 4,
                              border: '1.5px solid rgba(19,49,77,0.42)',
                              background: '#ffffff',
                              color: '#13314d',
                              fontSize: 13.5,
                              fontWeight: 600,
                              fontFamily: 'var(--font-body)',
                              outline: 'none',
                            }}
                          />
                        </label>
                      </motion.div>
                    )}
                  </div>
                );
              })}
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
