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
  HalationHalo,
  VolumetricClouds,
  WaterReflection,
} from '../scenes2d/EnvVFX2D';
import { PassengerSilhouettes } from '../scenes2d/PassengerSilhouettes';
import { BillboardParade, updateBillboardParade } from '../ui/BillboardMedia';
import { getLegSchedule } from '../data/monthGallery';
import { RailTrack2D } from '../scenes2d/RailTrack2D';
import { IndianStationBoard } from '../scenes2d/IndianStationBoard';
import { StationAmbience2D } from '../scenes2d/StationAmbience2D';

export interface Leg09VaranasiProps {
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

const SCHED = getLegSchedule('SEP');
const S1_END = SCHED.s1End;
const S2_END = SCHED.s2End;
const S3_END = SCHED.s3End;
const ARRIVE_END = SCHED.arriveEnd;
const TICKET_DELAY_MS = 800;

/**
 * Bespoke Leg 09: SEPTEMBER — Agra → Varanasi (Illuminated River Ghats).
 * Atmosphere: Deep indigo-navy night sky, glowing amber oil lamps (diyas), gold water reflections.
 */
export function Leg09Varanasi({ station, onSpeedChange, onComplete }: Leg09VaranasiProps) {
  const passenger = useJourneyStore((s) => s.passenger);
  const setAnswer = useJourneyStore((s) => s.setAnswer);

  const [trainSpeed, setTrainSpeed] = useState(0);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [showTicket, setShowTicket] = useState(false);
  const [departing, setDeparting] = useState(false);

  const s1Ref = useRef<HTMLDivElement>(null);
  const s1RidgeRef = useRef<HTMLDivElement>(null);
  const s1TrainRef = useRef<HTMLDivElement>(null);

  const s2Ref = useRef<HTMLDivElement>(null);
  const s2GhatsRef = useRef<HTMLDivElement>(null);
  const s2BoardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const s3Ref = useRef<HTMLDivElement>(null);
  const s3TrainRef = useRef<HTMLDivElement>(null);
  const glowWipeRef = useRef<HTMLDivElement>(null);

  const s4Ref = useRef<HTMLDivElement>(null);
  const s4TrainRef = useRef<HTMLDivElement>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement>(null);

  const startRef = useRef(0);
  const distRef = useRef(0);
  const bellRef = useRef(false);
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
    trainAudio.setAmbient('night');
    trainAudio.setOceanSurf(0);
    trainAudio.setWaterfall(0);
    trainAudio.setDesertWind(0);
    trainAudio.setAlpineWind(0);
    trainAudio.setRiverNight(0.11);
    return () => {
      voiceEngine.cancel();
      trainAudio.setRiverNight(0);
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
    const sparks = Array.from({ length: 42 }, () => ({
      x: Math.random() * cw,
      y: Math.random() * ch,
      r: 1.4 + Math.random() * 2.2,
      vx: -26 - Math.random() * 38,
      vy: -14 - Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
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
        spd = easeInQuad(Math.min(1, (now - departStartRef.current) / 1600)) * 0.88;
      } else if (t < S1_END) {
        spd = easeInQuad(t / S1_END) * 0.84;
      } else if (t < S2_END) {
        spd = 0.84 + smoothstep(S1_END, 4.2, t) * 0.14;
      } else if (t < S3_END) {
        spd = 0.98 - smoothstep(S2_END, S3_END, t) * 0.16;
      } else if (t < ARRIVE_END) {
        spd = 0.82 * (1 - easeOutCubic((t - S3_END) / (ARRIVE_END - S3_END)));
      }

      distRef.current += spd * 250 * dt;
      const d = distRef.current;
      trainAudio.setSpeed(spd);

      if (t >= S2_END + 0.6 && !bellRef.current) {
        bellRef.current = true;
        trainAudio.playTempleBell();
      }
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
          voiceEngine.playClip(
            VOICE_CLIPS.sep,
            'What is your daily sports play time, in minutes?',
          );
        }, TICKET_DELAY_MS);
      }

      uiTick += dt;
      if (uiTick > 0.14) {
        uiTick = 0;
        const qSpd = spd < 0.015 ? 0 : spd < 0.4 ? 0.25 : 1;
        if (qSpd !== lastQSpd) { lastQSpd = qSpd; setTrainSpeed(qSpd); }
        const nextKmph = spd < 0.015 ? 0 : Math.round(spd * 134);
        if (nextKmph !== lastKmph) { lastKmph = nextKmph; onSpeedRef.current(nextKmph); }
      }

      // Shot 1: Twilight deepens to starry indigo night
      if (s1Ref.current) { const v = 1 - smoothstep(S1_END - 0.3, S1_END + 0.25, t); s1Ref.current.style.opacity = v.toFixed(3); s1Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s1RidgeRef.current) s1RidgeRef.current.style.transform = `translate3d(${(-(d * 0.26) % 1600).toFixed(1)}px, 0, 0)`;
      if (s1TrainRef.current) s1TrainRef.current.style.transform = `translate3d(calc(-54% + ${(smoothstep(0, S1_END, t) * 16).toFixed(2)}vw), 0, 0)`;

      // Shot 2: Lantern-lit corridor + 2 warm backlit brass Recap Billboards
      const s2In = smoothstep(S1_END - 0.3, S1_END + 0.25, t);
      const s2Out = 1 - smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s2Ref.current) { const v = s2In * s2Out; s2Ref.current.style.opacity = v.toFixed(3); s2Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s2GhatsRef.current) s2GhatsRef.current.style.transform = `translate3d(${(-(d * 0.36) % 1600).toFixed(1)}px, 0, 0)`;
      updateBillboardParade(s2BoardRefs.current, t, SCHED);

      // Shot 3: Grand Ayodhya Ram Mandir evening illumination hero shot
      const s3In = smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s3Ref.current) { const v = t < S3_END + 0.02 ? s3In : 0; s3Ref.current.style.opacity = v.toFixed(3); s3Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s3TrainRef.current) {
        const p = Math.max(0, Math.min(1, (t - S2_END) / 4.4));
        s3TrainRef.current.style.transform = `translate3d(${(-42 + p * 40).toFixed(2)}vw, 0, 0)`;
      }

      // Warm golden temple-glow bloom wipe (15.46s – 16.10s)
      if (glowWipeRef.current) {
        if (t >= S3_END - 0.34 && t <= S3_END + 0.3) {
          const fw = (t - (S3_END - 0.34)) / 0.64;
          const op = fw < 0.48 ? fw / 0.48 : (1 - fw) / 0.52;
          glowWipeRef.current.style.opacity = Math.max(0, Math.min(0.92, op)).toFixed(3);
        } else {
          glowWipeRef.current.style.opacity = '0';
        }
      }

      // Shot 4: Braking into SEPTEMBER — AYODHYA
      if (s4Ref.current) { const show = t >= S3_END - 0.02; s4Ref.current.style.opacity = show ? '1' : '0'; s4Ref.current.style.visibility = show ? 'visible' : 'hidden'; }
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
            dipY = Math.sin(p * Math.PI) * 3.4;
            dipRot = Math.sin(p * Math.PI) * 0.28;
          }
        }
        s4TrainRef.current.style.transform = `translate3d(calc(-50% + ${tx.toFixed(2)}vw), ${dipY.toFixed(2)}px, 0) rotate(${dipRot.toFixed(3)}deg)`;
        if (departingRef.current && now - departStartRef.current >= 1580) {
          cancelAnimationFrame(raf);
          onCompleteRef.current();
          return;
        }
      }

      // Floating warm lantern sparks / diyas rising softly
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, ch);
        for (const s of sparks) {
          s.x += (s.vx - spd * 45) * dt;
          s.y += s.vy * dt;
          if (s.y < -16) { s.y = ch + 16; s.x = Math.random() * cw; }
          if (s.x < -16) s.x = cw + 16;
          const a = 0.28 + (0.5 + 0.5 * Math.sin(t * 4 + s.phase)) * 0.56;
          ctx.fillStyle = `rgba(255, 198, 92, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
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
    stationMusic.advanceTo(9);
    window.setTimeout(() => trainAudio.playHorn(), 260);
    departStartRef.current = performance.now();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2, width: '100%', height: '100dvh', overflow: 'hidden', background: '#070d24' }}>
      {/* Shot 1: Twilight deepens into starry indigo night */}
      <div ref={s1Ref} style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #070d24 0%, #1c244b 54%, #4f3554 88%, #0c1021 100%)', willChange: 'opacity' }}>
        <StarField />
        <div ref={s1RidgeRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 240, display: 'flex', willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 240" preserveAspectRatio="none" style={{ width: 1600, height: 240, flexShrink: 0 }}>
              <path d="M0 176 C300 132, 640 202, 980 164 C1260 132, 1460 184, 1600 176 V240 H0 Z" fill="#182040" />
            </svg>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #10142a 0%, #050814 100%)', borderTop: '4px solid #e0a64c', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div ref={s1TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(920px, 116vw)', zIndex: 4, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 2: Lantern-lit corridor + 2 warm backlit brass Recap Billboards */}
      <div ref={s2Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #060c22 0%, #19244b 54%, #473252 88%, #0a0f22 100%)', willChange: 'opacity' }}>
        <StarField />
        <div ref={s2GhatsRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 260, display: 'flex', zIndex: 1, willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 260" preserveAspectRatio="none" style={{ width: 1600, height: 260, flexShrink: 0 }}>
              {[120, 380, 680, 960, 1280, 1490].map((x, idx) => (
                <g key={x} fill="#121833">
                  <rect x={x} y={140 + (idx % 2) * 18} width="64" height="120" />
                  <polygon points={`${x + 32},${78 + (idx % 2) * 16} ${x + 6},${142 + (idx % 2) * 18} ${x + 58},${142 + (idx % 2) * 18}`} />
                  <circle cx={x + 32} cy={196} r="4.5" fill="#ffcf6b" opacity="0.82" />
                </g>
              ))}
            </svg>
          ))}
        </div>

        {/* 2 UNIQUE Lantern-Awning 2026 Recap Billboards (standing behind track) */}
        <BillboardParade
          month="SEP"
          schedule={SCHED}
          boardRefs={s2BoardRefs}
          firstBoard={{ tag: 'SEPTEMBER 2026 • AYODHYA', headline: 'RAM MANDIR & MEETUPS', sub: 'City Grounds • Evening Lights & Team Spirit' }}
          secondBoard={{ tag: 'SEPTEMBER 2026 • FRESHERS', headline: 'NEW CHAMPIONS', sub: station.achievements[1] ?? 'Golden Lamps • New Champions Emerged' }}
        />

        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #11152c 0%, #050814 100%)', borderTop: '4px solid #e6b058', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(840px, 108vw)', transform: 'translate3d(-50%, 0, 0)', zIndex: 4 }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 3: Wide Ganges Ghat & Flickering Diya Reflections */}
      <div ref={s3Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #060c22 0%, #19244b 44%, #3c2f50 62%, #0e1430 63%, #040814 100%)', willChange: 'opacity' }}>
        <StarField />
        <VolumetricClouds palette="night" opacity={0.55} speedSec={44} top="4%" height="26vh" />
        <AnamorphicFlare x="78%" y="20%" color="#ffd074" width="min(460px, 64vw)" opacity={0.44} zIndex={3} />
        <HalationHalo left="50%" top="62%" size={240} color="rgba(255, 198, 92, 0.22)" zIndex={4} />
        <DistanceHaze color="rgba(60, 47, 80, 0.26)" bottom="34vh" height="20vh" zIndex={4} />
        <div aria-hidden="true" style={{ position: 'absolute', left: '78%', top: '20%', width: 78, height: 78, borderRadius: '50%', transform: 'translate(-50%, -50%)', background: '#ffe4a2', boxShadow: '0 0 90px 32px rgba(255, 208, 118, 0.36)' }} />
        {/* GRAND AYODHYA RAM MANDIR (Nagara-style pink Bansi Paharpur sandstone illumination!) */}
        <svg viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" aria-label="Ayodhya Ram Mandir" style={{ position: 'absolute', left: 0, right: 0, bottom: '36.2%', width: '100%', height: '58vh', zIndex: 3 }}>
          <defs>
            <linearGradient id="rm-stone" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f5c086" />
              <stop offset="48%" stopColor="#d9874c" />
              <stop offset="100%" stopColor="#85421f" />
            </linearGradient>
            <linearGradient id="rm-stone-dark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#b86634" />
              <stop offset="100%" stopColor="#542712" />
            </linearGradient>
            <radialGradient id="rm-glow" cx="0.5" cy="0.6" r="0.55">
              <stop offset="0%" stopColor="rgba(255, 206, 108, 0.45)" />
              <stop offset="100%" stopColor="rgba(255, 148, 48, 0)" />
            </radialGradient>
          </defs>

          {/* Warm golden evening aura behind the main Shikhara */}
          <ellipse cx="800" cy="240" rx="490" ry="180" fill="url(#rm-glow)" />

          {/* Wide carved sandstone Jagati plinth terrace & grand central steps */}
          <rect x="200" y="346" width="1200" height="74" fill="url(#rm-stone-dark)" stroke="#ffd28a" strokeWidth="1.2" strokeOpacity="0.45" />
          <rect x="230" y="330" width="1140" height="20" fill="url(#rm-stone)" />
          {/* Grand ceremonial central steps glowing amber */}
          <polygon points="736,346 864,346 894,420 706,420" fill="#a85c2d" />
          {[356, 370, 384, 398, 412].map((sy) => (
            <line key={sy} x1={736 - (sy - 346) * 0.4} y1={sy} x2={864 + (sy - 346) * 0.4} y2={sy} stroke="#ffd28a" strokeWidth="1.4" opacity="0.48" />
          ))}

          {/* Colonnaded lower galleries & pillared mandapa base */}
          <rect x="278" y="276" width="1044" height="58" fill="url(#rm-stone)" />
          <rect x="266" y="270" width="1068" height="10" rx="2" fill="#f5c88e" />
          {Array.from({ length: 24 }, (_, i) => (
            <rect key={i} x={300 + i * 42} y="286" width="12" height="48" fill="#5e2a14" rx="2" />
          ))}
          {/* Glowing warm interior colonnade light */}
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={320 + i * 84} y="294" width="22" height="32" rx="10" fill="#ffd27a" opacity="0.62" />
          ))}

          {/* Outer stepping mandapa domes: Nritya, Rang, Gudha & Prarthana Mandapas */}
          {[
            { cx: 360, w: 126, h: 64 },
            { cx: 510, w: 154, h: 92 },
            { cx: 1090, w: 154, h: 92 },
            { cx: 1240, w: 126, h: 64 },
          ].map((m) => (
            <g key={m.cx}>
              <rect x={m.cx - m.w * 0.52} y={272 - m.h * 0.3} width={m.w * 1.04} height={m.h * 0.34} fill="url(#rm-stone)" />
              <path
                d={`M${m.cx - m.w * 0.46} ${272 - m.h * 0.28} Q${m.cx - m.w * 0.16} ${272 - m.h * 0.96} ${m.cx} ${272 - m.h} Q${m.cx + m.w * 0.16} ${272 - m.h * 0.96} ${m.cx + m.w * 0.46} ${272 - m.h * 0.28} Z`}
                fill="url(#rm-stone)"
                stroke="#ffe2a8"
                strokeWidth="1.2"
                strokeOpacity="0.65"
              />
              {/* Stepped Nagara horizontal tiers */}
              {[0.45, 0.62, 0.78].map((f) => (
                <line
                  key={f}
                  x1={m.cx - m.w * (0.44 - f * 0.32)}
                  y1={272 - m.h * f}
                  x2={m.cx + m.w * (0.44 - f * 0.32)}
                  y2={272 - m.h * f}
                  stroke="#7a3b1b"
                  strokeWidth="1.8"
                  opacity="0.58"
                />
              ))}
              {/* Golden kalash finial */}
              <circle cx={m.cx} cy={272 - m.h - 4} r="4" fill="#ffd970" />
              <line x1={m.cx} y1={272 - m.h - 8} x2={m.cx} y2={272 - m.h - 20} stroke="#ffd970" strokeWidth="2" />
            </g>
          ))}

          {/* Grand Central Sanctum (Garbhagriha) Tiered Nagara Shikhara! */}
          <g>
            {/* Second-level colonnade above main entrance */}
            <rect x="618" y="214" width="364" height="62" fill="url(#rm-stone)" />
            <rect x="604" y="206" width="392" height="10" rx="2" fill="#fae0aa" />
            {[648, 692, 736, 780, 824, 868, 912].map((cx) => (
              <rect key={cx} x={cx} y="222" width="14" height="50" fill="#5e2b14" rx="2" />
            ))}
            {/* Warm sanctum arch glow */}
            <path d="M768 332 V284 Q800 256 832 284 V332 Z" fill="#ffe194" opacity="0.82" />

            {/* Side urushringa miniature spires hugging main tower */}
            {[696, 904].map((sx) => (
              <g key={sx}>
                <path d={`M${sx - 38} 214 Q${sx - 18} 134 ${sx} 118 Q${sx + 18} 134 ${sx + 38} 214 Z`} fill="url(#rm-stone-dark)" stroke="#ffe0a0" strokeWidth="1" strokeOpacity="0.45" />
                <circle cx={sx} cy="114" r="4" fill="#ffd970" />
              </g>
            ))}

            {/* Soaring primary main Shikhara spire */}
            <path
              d="M726 210 C730 144, 756 82, 800 38 C844 82, 870 144, 874 210 Z"
              fill="url(#rm-stone)"
              stroke="#ffe7b0"
              strokeWidth="1.6"
              strokeOpacity="0.72"
            />
            {/* Carved vertical ratha ribs & horizontal cornice bands */}
            {[-26, -13, 0, 13, 26].map((dx) => (
              <path key={dx} d={`M${800 + dx * 1.9} 208 Q${800 + dx} 118 ${800 + dx * 0.25} 48`} fill="none" stroke="#85401b" strokeWidth="2" opacity="0.52" />
            ))}
            {[88, 114, 140, 166, 190].map((ry) => (
              <line key={ry} x1={800 - (ry - 38) * 0.44} y1={ry} x2={800 + (ry - 38) * 0.44} y2={ry} stroke="#733516" strokeWidth="2.2" opacity="0.5" />
            ))}

            {/* Golden Amalaka, Kalash & Fluttering Saffron Dhwaj Flag! */}
            <ellipse cx="800" cy="40" rx="18" ry="6" fill="#ffd466" />
            <ellipse cx="800" cy="33" rx="10" ry="6" fill="#ffe694" />
            <line x1="800" y1="27" x2="800" y2="2" stroke="#ffd970" strokeWidth="3" />
            <polygon points="800,4 852,16 800,26" fill="#ff6b0f" stroke="#ffe49e" strokeWidth="1" />
          </g>

          {/* Warm flickering diyas lining the ceremonial Ram Mandir terrace */}
          {Array.from({ length: 36 }, (_, i) => (
            <circle
              key={i}
              cx={218 + i * 33}
              cy={346 + (i % 2) * 8}
              r={2.4}
              fill="#ffd86e"
              style={{
                transformOrigin: `${218 + i * 33}px ${346 + (i % 2) * 8}px`,
                animation: `diyaBreath ${(1.8 + (i % 4) * 0.4).toFixed(2)}s ease-in-out ${((i * 0.14) % 1.2).toFixed(2)}s infinite`,
              }}
            />
          ))}
        </svg>

        {/* Vertical golden diya reflections across the Saryu River */}
        <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: '63.5%', height: '36vh', overflow: 'hidden', zIndex: 2, pointerEvents: 'none' }}>
          {Array.from({ length: 28 }, (_, i) => (
            <div key={i} style={{ position: 'absolute', left: `${(i * 3.6 + 1.2).toFixed(1)}%`, top: 4, width: 3 + (i % 3) * 2, height: `${56 + (i % 5) * 22}px`, borderRadius: 99, background: 'linear-gradient(180deg, rgba(255,198,84,0.72) 0%, rgba(255,148,48,0) 100%)' }} />
          ))}
        </div>
        <WaterReflection top="63.5%" height="36vh" tint="rgba(255, 204, 96, 0.24)" glintX="50%" />

        {/* Upper midground viaduct carrying Vande Bharat */}
        <RailTrack2D bottom="36vh" variant="bridge" moving={trainSpeed >= 0.04} zIndex={4} />
        <div ref={s3TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'calc(36vh + 2px)', width: 'min(520px, 76vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 4: Braking into SEPTEMBER — VARANASI */}
      <div ref={s4Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #070d24 0%, #1c244b 54%, #523656 88%, #0e1226 100%)', willChange: 'opacity' }}>
        <StarField />
        <div style={{ position: 'absolute', left: 0, right: 0, top: '18%', height: 18, background: '#2b1922', borderBottom: '4px solid #f4c430', zIndex: 4 }} />
        {[12, 37, 63, 88].map((pct) => (
          <div key={pct} style={{ position: 'absolute', left: `${pct}%`, top: 'calc(18% + 18px)', bottom: '18vh', width: 10, transform: 'translateX(-50%)', background: '#26161e', zIndex: 2 }}>
            <div style={{ position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)', width: 18, height: 24, borderRadius: 6, background: '#ffe4a2', border: '2px solid #26161e', boxShadow: '0 8px 36px 14px rgba(255,196,92,0.48)' }} />
          </div>
        ))}
        <div className="station-month-sign" style={{ position: 'absolute', left: '50%', top: 'calc(18% + 36px)', transform: 'translateX(-50%)', background: '#f4c430', color: '#1a120a', border: '4px solid #1a120a', borderRadius: 6, padding: '8px 28px 6px', textAlign: 'center', boxShadow: '0 14px 32px rgba(0,0,0,0.52)', whiteSpace: 'nowrap', zIndex: 5 }}>
          <div className="font-mono" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em' }}>STOP 09 / 12 • 2026 RECAP</div>
          <div className="font-display" style={{ fontSize: 'clamp(22px, 3.8vw, 34px)', lineHeight: 1.04, letterSpacing: '0.07em' }}>SEPTEMBER</div>
        </div>
        <StationAmbience2D month="SEP" />
        <IndianStationBoard city="Ayodhya" code="AY" side="left" />
        <div className="mob-platform-floor" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #1b172c 0%, #070a18 100%)', borderTop: '5px solid #f5b82e', zIndex: 3 }} />
        <RailTrack2D className="mob-rail-track" bottom="max(102px, calc(18vh - 8px))" variant="platform" moving={trainSpeed >= 0.04} zIndex={4} />
        <div ref={s4TrainRef} className="mob-train-anchor" style={{ position: 'absolute', left: 'calc(50% + min(52px, 4.5vw))', bottom: 'max(102px, calc(18vh - 14px))', width: 'min(820px, 92vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={doorsOpen} overheadWire overheadWireColor="rgba(182, 196, 224, 0.42)" />
        </div>
        {arrived && !departing && (
          <div className="mob-platform-crowd" style={{ position: 'absolute', left: 0, right: 0, bottom: 'max(106px, 18vh)', height: 66, zIndex: 6 }}>
            <PassengerSilhouettes mode="offboarding" />
          </div>
        )}
      </div>

      {/* Warm amber lantern glow bloom wipe (Shot 3 -> Shot 4) */}
      <div ref={glowWipeRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, opacity: 0, zIndex: 16, pointerEvents: 'none', background: 'radial-gradient(circle at 50% 60%, #ffe6a8 0%, #e69c38 48%, rgba(28,36,75,0.45) 100%)', willChange: 'opacity' }} />
      <canvas ref={fxCanvasRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 10, width: '100%', height: '100%', pointerEvents: 'none' }} />

      {/* Post-Halt Ticket Card (dailyPlayTime mins) */}
      <AnimatePresence>
        {showTicket && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 25, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: '0 12px max(10px, env(safe-area-inset-bottom))', pointerEvents: 'none' }}>
            <motion.form className="ticket-question-card" onSubmit={handleStamp} initial={{ opacity: 0, y: 38 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }} style={{ pointerEvents: 'auto', position: 'relative', width: 'min(820px, 100%)', background: '#f6eed7', color: '#1b1630', border: '2.5px solid #1b1630', borderTop: '7px solid #d49428', borderRadius: 6, padding: '9px 14px 10px', boxShadow: '0 14px 40px rgba(0,0,0,0.68)' }}>
              <div aria-hidden="true" className="font-mono ticket-corner-stamp" style={{ position: 'absolute', right: 12, top: 6, fontSize: 9, fontWeight: 700, letterSpacing: '0.14em', color: 'rgba(184,122,22,0.8)', border: '1.5px solid rgba(184,122,22,0.5)', borderRadius: 999, padding: '2px 8px', transform: 'rotate(-2deg)' }}>AY • SEP 2026</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, borderBottom: '1.5px dashed rgba(27,22,48,0.28)', paddingBottom: 4, marginBottom: 8 }}>
                <span className="font-mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', color: '#9c6614' }}>SEPTEMBER STOP • AYODHYA</span>
                <button type="button" onClick={handleStamp} className="font-mono" style={{ border: 0, background: 'none', color: 'rgba(27,22,48,0.55)', fontSize: 10.5, textDecoration: 'underline', cursor: 'pointer' }}>SKIP</button>
              </div>
              {station.prompts.map((p) => (
                <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <label htmlFor={`leg09-${p.id}`} className="font-display" style={{ fontSize: 'clamp(14px, 3vw, 16.5px)', color: '#1b1630', lineHeight: 1.1 }}>{p.question} (mins / day)</label>
                  <div style={{ display: 'flex', flexWrap: 'nowrap', alignItems: 'center', gap: 8 }}>
                    <input id={`leg09-${p.id}`} type="number" inputMode="numeric" min={p.min} max={p.max} placeholder={p.placeholder ?? '60'} value={(passenger[p.key] as number | undefined) ?? ''} onChange={(e) => { if (e.target.value === '') { setAnswer(p.key, undefined as never); return; } const n = parseFloat(e.target.value); if (Number.isFinite(n)) setAnswer(p.key, n as never); }} style={{ flex: '1 1 0', minWidth: 0, height: 36, padding: '0 10px', borderRadius: 4, border: '2px solid rgba(27,22,48,0.45)', background: 'rgba(255,255,255,0.78)', color: '#1b1630', fontSize: 15, fontWeight: 600, fontFamily: 'var(--font-body)', outline: 'none' }} />
                    <button type="submit" className="font-display" style={{ flexShrink: 0, height: 36, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px clamp(11px, 3vw, 20px) 0', borderRadius: 4, border: '2px solid #1b1630', background: '#1b1630', color: '#ffd37c', fontSize: 'clamp(15px, 3.6vw, 19px)', letterSpacing: '0.07em', whiteSpace: 'nowrap', cursor: 'pointer' }}>
                      <Stamp size={15} color="#ffd37c" /> STAMP &amp; DEPART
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

function StarField() {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: '0 0 42% 0', pointerEvents: 'none', backgroundImage: 'radial-gradient(rgba(255,244,218,0.75) 1px, transparent 1px), radial-gradient(rgba(255,228,178,0.5) 1.2px, transparent 1.2px)', backgroundSize: '128px 96px, 210px 140px', backgroundPosition: '0 0, 62px 44px', opacity: 0.7 }} />
  );
}
