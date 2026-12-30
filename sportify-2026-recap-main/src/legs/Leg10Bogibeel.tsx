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
  DistanceHaze,
  MistRibbons,
  VolumetricClouds,
  WaterReflection,
} from '../scenes2d/EnvVFX2D';
import { PassengerSilhouettes } from '../scenes2d/PassengerSilhouettes';
import { BillboardParade, updateBillboardParade } from '../ui/BillboardMedia';
import { getLegSchedule } from '../data/monthGallery';
import { RailTrack2D } from '../scenes2d/RailTrack2D';
import { IndianStationBoard } from '../scenes2d/IndianStationBoard';
import { StationAmbience2D } from '../scenes2d/StationAmbience2D';

export interface Leg10BogibeelProps {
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

const SCHED = getLegSchedule('OCT');
const S1_END = SCHED.s1End;
const S2_END = SCHED.s2End;
const S3_END = SCHED.s3End;
const ARRIVE_END = SCHED.arriveEnd;
const TICKET_DELAY_MS = 800;

/**
 * Bespoke Leg 10: OCTOBER — Varanasi → Northeast / Assam (Bogibeel River Bridge).
 * Atmosphere: Deep misty indigo-to-silver pre-dawn over the vast Brahmaputra River.
 */
export function Leg10Bogibeel({ station, onSpeedChange, onComplete }: Leg10BogibeelProps) {
  const passenger = useJourneyStore((s) => s.passenger);
  const setAnswer = useJourneyStore((s) => s.setAnswer);

  const [trainSpeed, setTrainSpeed] = useState(0);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [showTicket, setShowTicket] = useState(false);
  const [departing, setDeparting] = useState(false);

  const s1Ref = useRef<HTMLDivElement>(null);
  const s1PlainsRef = useRef<HTMLDivElement>(null);
  const s1TrainRef = useRef<HTMLDivElement>(null);

  const s2Ref = useRef<HTMLDivElement>(null);
  const s2HillsRef = useRef<HTMLDivElement>(null);
  const s2BoardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const s3Ref = useRef<HTMLDivElement>(null);
  const s3TrussRef = useRef<HTMLDivElement>(null);
  const s3TrainRef = useRef<HTMLDivElement>(null);
  const pillarWipeRef = useRef<HTMLDivElement>(null);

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
    trainAudio.setAmbient('coastal');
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
    const mistPuffs = Array.from({ length: 18 }, () => ({
      x: Math.random() * cw,
      y: ch * (0.48 + Math.random() * 0.42),
      rx: 120 + Math.random() * 180,
      ry: 16 + Math.random() * 20,
      vx: -28 - Math.random() * 34,
      a: 0.045 + Math.random() * 0.055,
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
        spd = easeInQuad(t / S1_END) * 0.86;
      } else if (t < S2_END) {
        spd = 0.86 + smoothstep(S1_END, 4.2, t) * 0.14;
      } else if (t < S3_END) {
        spd = 1.0 - smoothstep(S2_END, S3_END, t) * 0.1;
      } else if (t < ARRIVE_END) {
        spd = 0.9 * (1 - easeOutCubic((t - S3_END) / (ARRIVE_END - S3_END)));
      }

      distRef.current += spd * 275 * dt;
      const d = distRef.current;
      trainAudio.setSpeed(spd);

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
            VOICE_CLIPS.oct,
            'Tell us your Sportify 2026 memory in one line!',
          );
        }, TICKET_DELAY_MS);
      }

      uiTick += dt;
      if (uiTick > 0.14) {
        uiTick = 0;
        const qSpd = spd < 0.015 ? 0 : spd < 0.4 ? 0.25 : 1;
        if (qSpd !== lastQSpd) { lastQSpd = qSpd; setTrainSpeed(qSpd); }
        const nextKmph = spd < 0.015 ? 0 : Math.round(spd * 144);
        if (nextKmph !== lastKmph) { lastKmph = nextKmph; onSpeedRef.current(nextKmph); }
      }

      // Shot 1: Leaving Varanasi night into pre-dawn silver mist
      if (s1Ref.current) { const v = 1 - smoothstep(S1_END - 0.3, S1_END + 0.25, t); s1Ref.current.style.opacity = v.toFixed(3); s1Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s1PlainsRef.current) s1PlainsRef.current.style.transform = `translate3d(${(-(d * 0.26) % 1600).toFixed(1)}px, 0, 0)`;
      if (s1TrainRef.current) s1TrainRef.current.style.transform = `translate3d(calc(-54% + ${(smoothstep(0, S1_END, t) * 16).toFixed(2)}vw), 0, 0)`;

      // Shot 2: Rolling Assam tea-garden hills + 2 matte-slate Recap Billboards
      const s2In = smoothstep(S1_END - 0.3, S1_END + 0.25, t);
      const s2Out = 1 - smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s2Ref.current) { const v = s2In * s2Out; s2Ref.current.style.opacity = v.toFixed(3); s2Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s2HillsRef.current) s2HillsRef.current.style.transform = `translate3d(${(-(d * 0.38) % 1600).toFixed(1)}px, 0, 0)`;
      updateBillboardParade(s2BoardRefs.current, t, SCHED);

      // Shot 3: Endless Ganga double-deck steel truss bridge (Patna)
      const s3In = smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s3Ref.current) { const v = t < S3_END + 0.02 ? s3In : 0; s3Ref.current.style.opacity = v.toFixed(3); s3Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s3TrussRef.current) s3TrussRef.current.style.transform = `translate3d(${(-(d * 0.72) % 320).toFixed(1)}px, 0, 0)`;
      if (s3TrainRef.current) {
        const p = Math.max(0, Math.min(1, (t - S2_END) / 4.4));
        s3TrainRef.current.style.transform = `translate3d(${(-40 + p * 38).toFixed(2)}vw, 0, 0)`;
      }

      // Heavy steel bridge pillar sweep wipe (15.48s – 16.08s)
      if (pillarWipeRef.current) {
        if (t >= S3_END - 0.32 && t <= S3_END + 0.28) {
          const pw = (t - (S3_END - 0.32)) / 0.6;
          pillarWipeRef.current.style.opacity = '1';
          pillarWipeRef.current.style.transform = `translate3d(${(128 - pw * 256).toFixed(1)}vw, 0, 0)`;
        } else {
          pillarWipeRef.current.style.opacity = '0';
        }
      }

      // Shot 4: Braking into OCTOBER — PATNA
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
            dipY = Math.sin(p * Math.PI) * 3.6;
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

      // Soft horizontal Brahmaputra mist banks
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, ch);
        for (const m of mistPuffs) {
          m.x += (m.vx - spd * 24) * dt;
          if (m.x < -m.rx) m.x = cw + m.rx;
          ctx.fillStyle = `rgba(218, 232, 250, ${m.a.toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(m.x, m.y, m.rx, m.ry, 0, 0, Math.PI * 2);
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
    stationMusic.advanceTo(10);
    window.setTimeout(() => trainAudio.playHorn(), 260);
    departStartRef.current = performance.now();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2, width: '100%', height: '100dvh', overflow: 'hidden', background: '#101b3d' }}>
      {/* Shot 1: Leaving plains into silver pre-dawn mist */}
      <div ref={s1Ref} style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #0b1433 0%, #2b3d6b 52%, #7d8db5 88%, #162140 100%)', willChange: 'opacity' }}>
        <div ref={s1PlainsRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 240, display: 'flex', willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 240" preserveAspectRatio="none" style={{ width: 1600, height: 240, flexShrink: 0 }}>
              <path d="M0 168 C260 116, 560 198, 880 152 C1160 112, 1380 184, 1600 168 V240 H0 Z" fill="#212e54" />
            </svg>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #162140 0%, #091024 100%)', borderTop: '4px solid #a9b8d8', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div ref={s1TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(920px, 116vw)', zIndex: 4, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 2: Rolling Assam tea-garden hills + 2 matte-slate Recap Billboards */}
      <div ref={s2Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #0d1738 0%, #2f4370 52%, #8c9dc4 88%, #1d2a4d 100%)', willChange: 'opacity' }}>
        <div ref={s2HillsRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 260, display: 'flex', zIndex: 1, willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 260" preserveAspectRatio="none" style={{ width: 1600, height: 260, flexShrink: 0 }}>
              <path d="M0 156 C240 94, 520 194, 820 138 C1100 88, 1340 176, 1600 156 V260 H0 Z" fill="#253b4e" />
              <path d="M0 198 C340 152, 680 228, 1020 184 C1280 154, 1460 210, 1600 198 V260 H0 Z" fill="#18303e" />
            </svg>
          ))}
        </div>

        {/* 2 UNIQUE Tea-Estate Slate 2026 Recap Billboards (Squad Meetups!) */}
        <BillboardParade
          month="OCT"
          schedule={SCHED}
          boardRefs={s2BoardRefs}
          firstBoard={{ tag: 'OCTOBER 2026 • COMMUNITY', headline: 'SQUAD MEETUPS', sub: 'Badminton, Football & Evening Hangouts' }}
          secondBoard={{ tag: 'OCTOBER 2026 • BRAHMAPUTRA', headline: 'PLAYED WITH HEART', sub: station.achievements[1] ?? 'Every Match Played With Heart' }}
        />

        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #18233e 0%, #0a1024 100%)', borderTop: '4px solid #b4c4e2', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(840px, 108vw)', transform: 'translate3d(-50%, 0, 0)', zIndex: 4 }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 3: Symmetrical Bogibeel Double-Deck Steel Truss Bridge */}
      <div ref={s3Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #0b1433 0%, #2c3e6b 46%, #8c9ec4 64%, #30446c 65%, #111b36 100%)', willChange: 'opacity' }}>
        <VolumetricClouds palette="night" opacity={0.58} speedSec={40} top="3%" height="26vh" />
        <MistRibbons color="rgba(218, 232, 250, 0.2)" bottom="24vh" height="22vh" speedSec={30} />
        <DistanceHaze color="rgba(140, 158, 196, 0.26)" bottom="32vh" height="22vh" zIndex={2} />
        <AOContactBand bottom="32vh" height="3.2vh" opacity={0.44} zIndex={3} />
        <div aria-hidden="true" style={{ position: 'absolute', left: '24%', top: '26%', width: 90, height: 90, borderRadius: '50%', transform: 'translate(-50%, -50%)', background: '#e2ecff', boxShadow: '0 0 110px 44px rgba(196, 214, 248, 0.36)' }} />
        <WaterReflection top="65%" height="35vh" tint="rgba(196, 218, 248, 0.28)" glintX="24%" />
        {/* Concrete piers anchored deep into Brahmaputra (strictly beneath lower slab) */}
        <div aria-hidden="true" style={{ position: 'absolute', inset: '68vh 0 0 0', display: 'flex', justifyContent: 'space-around', pointerEvents: 'none' }}>
          {[0, 1, 2, 3].map((k) => (
            <div key={k} style={{ width: 28, height: '100%', background: 'linear-gradient(90deg, #1e2a4a, #3c4e75, #1e2a4a)' }} />
          ))}
        </div>
        {/* Solid double-deck lower road slab + steel rails */}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: '32vh', height: 22, background: 'linear-gradient(180deg, #2d3e63 0%, #192440 100%)', borderTop: '3px solid #b5c6e6', zIndex: 3 }} />
        <RailTrack2D bottom="calc(32vh + 20px)" variant="bridge" moving={trainSpeed >= 0.04} zIndex={3} />
        {/* Vande Bharat running along the Bogibeel rail deck */}
        <div ref={s3TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'calc(32vh + 20px)', width: 'min(640px, 88vw)', zIndex: 4, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
        {/* Repeating steel truss crossbeams passing smoothly over deck (translucent frame parallax) */}
        <div ref={s3TrussRef} style={{ position: 'absolute', left: 0, bottom: 'calc(32vh + 16px)', width: 'calc(100% + 640px)', height: 'min(29vh, 214px)', display: 'flex', zIndex: 5, pointerEvents: 'none', willChange: 'transform' }}>
          {Array.from({ length: 8 }, (_, i) => (
            <svg key={i} viewBox="0 0 320 146" preserveAspectRatio="none" style={{ width: 320, height: '100%', flexShrink: 0 }}>
              <line x1="0" y1="6" x2="320" y2="6" stroke="#2a395c" strokeWidth="10" />
              <line x1="0" y1="6" x2="160" y2="144" stroke="#2d3e63" strokeWidth="6" />
              <line x1="160" y1="144" x2="320" y2="6" stroke="#2d3e63" strokeWidth="6" />
              <line x1="0" y1="6" x2="0" y2="146" stroke="#1e2a47" strokeWidth="9" />
            </svg>
          ))}
        </div>
      </div>

      {/* Shot 4: Braking into OCTOBER — NORTHEAST misty platform */}
      <div ref={s4Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #0d1738 0%, #2e4270 54%, #8293b8 88%, #162140 100%)', willChange: 'opacity' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: '18%', height: 18, background: '#192647', borderBottom: '4px solid #b5c6e6', zIndex: 4 }} />
        {[12, 37, 63, 88].map((pct) => (
          <div key={pct} style={{ position: 'absolute', left: `${pct}%`, top: 'calc(18% + 18px)', bottom: '18vh', width: 10, transform: 'translateX(-50%)', background: '#192647', zIndex: 2 }}>
            <div style={{ position: 'absolute', top: 6, left: '50%', transform: 'translateX(-50%)', width: 42, height: 8, borderRadius: 4, background: '#e6f0ff', boxShadow: '0 8px 36px 14px rgba(196,216,255,0.42)' }} />
          </div>
        ))}
        <div className="station-month-sign" style={{ position: 'absolute', left: '50%', top: 'calc(18% + 36px)', transform: 'translateX(-50%)', background: '#0f3b7c', color: '#f7f9fc', border: '4px solid #f7f9fc', borderRadius: 6, padding: '8px 28px 6px', textAlign: 'center', boxShadow: '0 14px 32px rgba(0,0,0,0.48)', whiteSpace: 'nowrap', zIndex: 5 }}>
          <div className="font-mono" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em', color: '#c6d8f8' }}>STOP 10 / 12 • 2026 RECAP</div>
          <div className="font-display" style={{ fontSize: 'clamp(22px, 3.8vw, 34px)', lineHeight: 1.04, letterSpacing: '0.07em' }}>OCTOBER</div>
        </div>
        <StationAmbience2D month="OCT" />
        <IndianStationBoard city="Patna" code="PNBE" side="right" />
        <div className="mob-platform-floor" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #1a2542 0%, #0a1024 100%)', borderTop: '5px solid #f5b82e', zIndex: 3 }} />
        <RailTrack2D className="mob-rail-track" bottom="max(102px, calc(18vh - 8px))" variant="platform" moving={trainSpeed >= 0.04} zIndex={4} />
        <div ref={s4TrainRef} className="mob-train-anchor" style={{ position: 'absolute', left: 'calc(50% + min(52px, 4.5vw))', bottom: 'max(102px, calc(18vh - 14px))', width: 'min(820px, 92vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={doorsOpen} overheadWire overheadWireColor="rgba(176, 198, 226, 0.44)" />
        </div>
        {arrived && !departing && (
          <div className="mob-platform-crowd" style={{ position: 'absolute', left: 0, right: 0, bottom: 'max(106px, 18vh)', height: 66, zIndex: 6 }}>
            <PassengerSilhouettes mode="offboarding" />
          </div>
        )}
      </div>

      {/* Heavy steel bridge pillar sweep wipe (Shot 3 -> Shot 4) */}
      <div ref={pillarWipeRef} aria-hidden="true" style={{ position: 'fixed', top: 0, bottom: 0, left: 0, width: '44vw', opacity: 0, zIndex: 15, pointerEvents: 'none', background: 'linear-gradient(90deg, #141f3b 0%, #2c3f6b 50%, #141f3b 100%)', willChange: 'transform, opacity' }} />
      <canvas ref={fxCanvasRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 10, width: '100%', height: '100%', pointerEvents: 'none' }} />

      {/* Post-Halt Ticket Card (experience 1-line text) */}
      <AnimatePresence>
        {showTicket && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 25, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: '0 12px max(10px, env(safe-area-inset-bottom))', pointerEvents: 'none' }}>
            <motion.form className="ticket-question-card" onSubmit={handleStamp} initial={{ opacity: 0, y: 38 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }} style={{ pointerEvents: 'auto', position: 'relative', width: 'min(820px, 100%)', background: '#f2f5fb', color: '#142444', border: '2.5px solid #142444', borderTop: '7px solid #2b457a', borderRadius: 6, padding: '9px 14px 10px', boxShadow: '0 14px 40px rgba(0,0,0,0.65)' }}>
              <div aria-hidden="true" className="font-mono ticket-corner-stamp" style={{ position: 'absolute', right: 12, top: 6, fontSize: 9, fontWeight: 700, letterSpacing: '0.14em', color: 'rgba(43,69,122,0.78)', border: '1.5px solid rgba(43,69,122,0.48)', borderRadius: 999, padding: '2px 8px', transform: 'rotate(2deg)' }}>PNBE • OCT 2026</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, borderBottom: '1.5px dashed rgba(20,36,68,0.28)', paddingBottom: 4, marginBottom: 8 }}>
                <span className="font-mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', color: '#2b457a' }}>OCTOBER STOP • PATNA</span>
                <button type="button" onClick={handleStamp} className="font-mono" style={{ border: 0, background: 'none', color: 'rgba(20,36,68,0.55)', fontSize: 10.5, textDecoration: 'underline', cursor: 'pointer' }}>SKIP</button>
              </div>
              {station.prompts.map((p) => (
                <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <label htmlFor={`leg10-${p.id}`} className="font-display" style={{ fontSize: 'clamp(14px, 3vw, 16.5px)', color: '#142444', lineHeight: 1.1 }}>{p.question}</label>
                  <div style={{ display: 'flex', flexWrap: 'nowrap', alignItems: 'center', gap: 8 }}>
                    <input id={`leg10-${p.id}`} type="text" maxLength={100} placeholder={p.placeholder ?? ''} value={(passenger[p.key] as string | undefined) ?? ''} onChange={(e) => setAnswer(p.key, e.target.value as never)} style={{ flex: '1 1 0', minWidth: 0, height: 36, padding: '0 10px', borderRadius: 4, border: '2px solid rgba(20,36,68,0.45)', background: 'rgba(255,255,255,0.8)', color: '#142444', fontSize: 15, fontWeight: 600, fontFamily: 'var(--font-body)', outline: 'none' }} />
                    <button type="submit" className="font-display" style={{ flexShrink: 0, height: 36, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px clamp(11px, 3vw, 20px) 0', borderRadius: 4, border: '2px solid #142444', background: '#142444', color: '#d7e3fc', fontSize: 'clamp(15px, 3.6vw, 19px)', letterSpacing: '0.07em', whiteSpace: 'nowrap', cursor: 'pointer' }}>
                      <Stamp size={15} color="#d7e3fc" /> STAMP &amp; DEPART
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
