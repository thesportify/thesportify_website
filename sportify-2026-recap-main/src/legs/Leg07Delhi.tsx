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
  ProceduralCitySkyline,
  VolumetricClouds,
} from '../scenes2d/EnvVFX2D';
import { PassengerSilhouettes } from '../scenes2d/PassengerSilhouettes';
import { BillboardParade, updateBillboardParade } from '../ui/BillboardMedia';
import { getLegSchedule } from '../data/monthGallery';
import { RailTrack2D } from '../scenes2d/RailTrack2D';
import { IndianStationBoard } from '../scenes2d/IndianStationBoard';
import { StationAmbience2D } from '../scenes2d/StationAmbience2D';

export interface Leg07DelhiProps {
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

const SCHED = getLegSchedule('JUL');
const S1_END = SCHED.s1End;
const S2_END = SCHED.s2End;
const S3_END = SCHED.s3End;
const ARRIVE_END = SCHED.arriveEnd;
const TICKET_DELAY_MS = 800;

function getHealthGoalQuip(pct: number): string {
  if (pct <= 20) return '🛋️ Sofa Gold Medalist! Drinking water counts as cardio, right?';
  if (pct <= 50) return '🍕 Solid 50/50 split: half gym, half late-night samosa!';
  if (pct <= 80) return '💪 Respect! You only skipped leg day… occasionally.';
  return '🔥 Absolute Beast! Did you even blink before crushing 2026?';
}

/**
 * Bespoke Leg 07: JULY — Kashmir → New Delhi (India Gate & Monsoon Dusk).
 * Atmosphere: Deep blue-violet monsoon dusk, diagonal silver rain streaks, warm amber lamps.
 */
export function Leg07Delhi({ station, onSpeedChange, onComplete }: Leg07DelhiProps) {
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
  const s2CityRef = useRef<HTMLDivElement>(null);
  const s2BoardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const s3Ref = useRef<HTMLDivElement>(null);
  const s3MonumentsRef = useRef<HTMLDivElement>(null);
  const s3TrainRef = useRef<HTMLDivElement>(null);
  const flashWipeRef = useRef<HTMLDivElement>(null);

  const s4Ref = useRef<HTMLDivElement>(null);
  const s4TrainRef = useRef<HTMLDivElement>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement>(null);

  const startRef = useRef(0);
  const distRef = useRef(0);
  const thunderRef = useRef(false);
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
    trainAudio.setAmbient('monsoon');
    trainAudio.setOceanSurf(0);
    trainAudio.setWaterfall(0);
    trainAudio.setDesertWind(0);
    trainAudio.setAlpineWind(0);
    trainAudio.setRiverNight(0);
    return () => {
      voiceEngine.cancel();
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
    const drops = Array.from({ length: 82 }, () => ({
      x: Math.random() * cw,
      y: Math.random() * ch,
      len: 18 + Math.random() * 24,
      speed: 520 + Math.random() * 280,
      a: 0.16 + Math.random() * 0.26,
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
        spd = easeInQuad(t / S1_END) * 0.86;
      } else if (t < S2_END) {
        spd = 0.86 + smoothstep(S1_END, 4.2, t) * 0.14;
      } else if (t < S3_END) {
        spd = 1.0 - smoothstep(S2_END, S3_END, t) * 0.08;
      } else if (t < ARRIVE_END) {
        spd = 0.92 * (1 - easeOutCubic((t - S3_END) / (ARRIVE_END - S3_END)));
      }

      distRef.current += spd * 275 * dt;
      const d = distRef.current;

      trainAudio.setSpeed(spd);

      if (t >= S3_END - 0.35 && !thunderRef.current) {
        thunderRef.current = true;
        trainAudio.playLightningThunder();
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
            VOICE_CLIPS.jul,
            'How much of your 2026 health goals did you actually survive?',
          );
        }, TICKET_DELAY_MS);
      }

      uiTick += dt;
      if (uiTick > 0.14) {
        uiTick = 0;
        const qSpd = spd < 0.015 ? 0 : spd < 0.4 ? 0.25 : 1;
        if (qSpd !== lastQSpd) { lastQSpd = qSpd; setTrainSpeed(qSpd); }
        const nextKmph = spd < 0.015 ? 0 : Math.round(spd * 142);
        if (nextKmph !== lastKmph) { lastKmph = nextKmph; onSpeedRef.current(nextKmph); }
      }

      // Shot 1: Leaving snow peaks into wet monsoon plains
      if (s1Ref.current) { const v = 1 - smoothstep(S1_END - 0.3, S1_END + 0.25, t); s1Ref.current.style.opacity = v.toFixed(3); s1Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s1PlainsRef.current) s1PlainsRef.current.style.transform = `translate3d(${(-(d * 0.3) % 1600).toFixed(1)}px, 0, 0)`;
      if (s1TrainRef.current) s1TrainRef.current.style.transform = `translate3d(calc(-54% + ${(smoothstep(0, S1_END, t) * 16).toFixed(2)}vw), 0, 0)`;

      // Shot 2: Rain-streaked window POV + backlit urban Recap Billboards
      const s2In = smoothstep(S1_END - 0.3, S1_END + 0.25, t);
      const s2Out = 1 - smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s2Ref.current) { const v = s2In * s2Out; s2Ref.current.style.opacity = v.toFixed(3); s2Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s2CityRef.current) s2CityRef.current.style.transform = `translate3d(${(-(d * 0.42) % 1600).toFixed(1)}px, 0, 0)`;
      updateBillboardParade(s2BoardRefs.current, t, SCHED);

      // Shot 3: Wide monsoon avenue + single India Gate & Lotus Temple silhouettes
      const s3In = smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s3Ref.current) { const v = t < S3_END + 0.02 ? s3In : 0; s3Ref.current.style.opacity = v.toFixed(3); s3Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s3MonumentsRef.current) {
        const p = Math.max(0, Math.min(1, (t - S2_END) / 4.4));
        s3MonumentsRef.current.style.transform = `translate3d(calc(-50% + ${(44 - p * 88).toFixed(1)}px), 0, 0)`;
      }
      if (s3TrainRef.current) {
        const p = Math.max(0, Math.min(1, (t - S2_END) / 4.4));
        s3TrainRef.current.style.transform = `translate3d(${(-44 + p * 42).toFixed(2)}vw, 0, 0)`;
      }

      // Soft distant lightning flash wipe (15.45s – 16.10s)
      if (flashWipeRef.current) {
        if (t >= S3_END - 0.35 && t <= S3_END + 0.3) {
          const fw = (t - (S3_END - 0.35)) / 0.65;
          const op = fw < 0.32 ? fw / 0.32 : (1 - fw) / 0.68;
          flashWipeRef.current.style.opacity = Math.max(0, Math.min(0.86, op)).toFixed(3);
        } else {
          flashWipeRef.current.style.opacity = '0';
        }
      }

      // Shot 4: Braking into JULY — DELHI rain-slicked platform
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

      // Crisp diagonal monsoon rain streaks + subtle wet avenue splash ticks
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, ch);
        ctx.strokeStyle = 'rgba(205, 224, 248, 0.34)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const splashY = ch * 0.82;
        for (const r of drops) {
          r.x += (-160 - spd * 110) * dt;
          r.y += r.speed * dt;
          if (r.y > splashY && r.y < splashY + 18) {
            ctx.moveTo(r.x - 4, splashY);
            ctx.lineTo(r.x - 7, splashY - 4);
            ctx.moveTo(r.x + 4, splashY);
            ctx.lineTo(r.x + 7, splashY - 4);
          }
          if (r.y > ch + 20) { r.y = -24; r.x = Math.random() * (cw + 220); }
          if (r.x < -30) r.x = cw + 40;
          ctx.moveTo(r.x, r.y);
          ctx.lineTo(r.x - 8, r.y + r.len);
        }
        ctx.stroke();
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
    stationMusic.advanceTo(7);
    window.setTimeout(() => trainAudio.playHorn(), 260);
    departStartRef.current = performance.now();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2, width: '100%', height: '100dvh', overflow: 'hidden', background: '#141e33' }}>
      {/* Shot 1: Leaving snow ridges into flat green monsoon plains */}
      <div ref={s1Ref} style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #121c30 0%, #2d4261 52%, #7187a1 88%, #182230 100%)', willChange: 'opacity' }}>
        <div ref={s1PlainsRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 280, display: 'flex', willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 280" preserveAspectRatio="none" style={{ width: 1600, height: 280, flexShrink: 0 }}>
              <path d="M0 198 C240 166, 480 218, 760 186 C1040 156, 1320 216, 1600 198 V280 H0 Z" fill="#2a3d4f" />
              <path d="M0 232 C340 206, 700 248, 1080 222 C1360 204, 1480 238, 1600 232 V280 H0 Z" fill="#1e303c" />
            </svg>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #141c28 0%, #090e17 100%)', borderTop: '4px solid #7f9bb8', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div ref={s1TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(920px, 116vw)', zIndex: 4, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 2: Monsoon City Approach + 2 Backlit Urban Recap Billboards Behind Train */}
      <div ref={s2Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #0f1829 0%, #273756 52%, #607391 86%, #141a2b 100%)', willChange: 'opacity' }}>
        <div ref={s2CityRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: '42vh', display: 'flex', zIndex: 1, willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 340" preserveAspectRatio="none" style={{ width: 1600, height: '100%', flexShrink: 0 }}>
              <ProceduralCitySkyline
                seed={97 + dup * 17}
                width={1600}
                height={340}
                color="#141d30"
                backColor="#22304c"
                litColor="#ffcf78"
                accentColor="#ff9a42"
                rimColor="#98b4d8"
              />
            </svg>
          ))}
        </div>

        {/* 2 UNIQUE Cinema Marquee 2026 Recap Billboards standing just behind the train */}
        <BillboardParade
          month="JUL"
          schedule={SCHED}
          boardRefs={s2BoardRefs}
          firstBoard={{ tag: 'JULY 2026 • WATCH PARTY', headline: 'MONSOON MOVIE NIGHT', sub: 'Iconic Sports Films • Popcorn • Squad' }}
          secondBoard={{ tag: 'JULY 2026 • TRAINING', headline: 'RAIN OR SHINE', sub: station.achievements[1] ?? 'Every Training Counted' }}
        />

        {/* Rain-slicked rail track + full exterior Vande Bharat Express */}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #161d2e 0%, #090d16 100%)', borderTop: '4px solid #8aa6c9', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(840px, 108vw)', transform: 'translate3d(-50%, 0, 0)', zIndex: 4 }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 3: Wide Monsoon Avenue — India Gate & Lotus Temple Silhouettes */}
      <div ref={s3Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #10182a 0%, #2b3c5c 52%, #6d819d 84%, #131a29 100%)', willChange: 'opacity' }}>
        <VolumetricClouds palette="monsoon" opacity={0.62} speedSec={34} top="2%" height="26vh" />
        <DistanceHaze color="rgba(109, 129, 157, 0.28)" bottom="18vh" height="24vh" zIndex={4} />
        <AnamorphicFlare x="42%" y="56%" color="#a8ceff" width="min(520px, 70vw)" opacity={0.38} zIndex={3} />
        {/* Full-bleed tree canopy horizon */}
        <svg viewBox="0 0 1600 120" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, bottom: '18vh', width: '100%', height: 'min(18vh, 130px)', zIndex: 2, pointerEvents: 'none' }}>
          <path d="M0 64 C260 34, 560 70, 860 52 C1140 36, 1380 68, 1600 64 V120 H0 Z" fill="#182235" />
        </svg>
        {/* Single hero India Gate + Lotus Temple (never duplicated across tiles!) */}
        <div ref={s3MonumentsRef} style={{ position: 'absolute', left: '50%', bottom: '18vh', width: 'min(1080px, 96vw)', height: 'min(54vh, 420px)', transform: 'translate3d(-50%, 0, 0)', willChange: 'transform', zIndex: 3, pointerEvents: 'none' }}>
          <svg viewBox="0 0 920 360" preserveAspectRatio="xMidYMax meet" style={{ width: '100%', height: '100%', display: 'block' }}>
            {/* Iconic India Gate Arch with monsoon concrete PBR texture + warm cornice relief */}
            <g transform="translate(110, 42)" fill="url(#pbr-concrete)">
              <rect x="0" y="294" width="220" height="24" />
              <rect x="20" y="54" width="180" height="242" />
              <rect x="20" y="54" width="180" height="242" fill="url(#pat-concrete-grain)" opacity="0.6" />
              <rect x="8" y="42" width="204" height="16" rx="2" />
              <rect x="34" y="20" width="152" height="24" />
              <rect x="64" y="4" width="92" height="18" rx="3" />
              <line x1="8" y1="42" x2="212" y2="42" stroke="#bcd2ee" strokeWidth="1.5" opacity="0.52" />
              {/* Glowing warm central arch opening */}
              <path d="M68 296 V164 C68 118 152 118 152 164 V296 Z" fill="#6d819d" opacity="0.72" />
              <path d="M88 296 V186 C88 152 132 152 132 186 V296 Z" fill="#ffd99a" opacity="0.32" />
              {/* Small side cornice lines */}
              <rect x="14" y="88" width="192" height="5" fill="#101829" />
            </g>
            {/* Lotus Temple iconic layered marble petals with subtle veining */}
            <g transform="translate(535, 88)">
              <path d="M0 178 Q42 74 96 124 Q114 48 138 22 Q162 48 180 124 Q234 74 276 178 Z" fill="#90a8c8" opacity="0.94" />
              <path d="M0 178 Q42 74 96 124 Q114 48 138 22 Q162 48 180 124 Q234 74 276 178 Z" fill="url(#pat-marble-vein)" opacity="0.5" />
              <path d="M38 178 Q74 96 116 142 Q138 72 160 142 Q202 96 238 178 Z" fill="#b7cce4" stroke="#425978" strokeWidth="1.5" />
              <path d="M80 178 Q108 112 138 148 Q168 112 196 178 Z" fill="#e3ecf8" opacity="0.9" />
              <rect x="0" y="176" width="276" height="96" fill="#202c42" />
            </g>
          </svg>
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #161d2e 0%, #090d16 100%)', borderTop: '4px solid #8aa6c9', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div ref={s3TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(660px, 92vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 4: Braking into JULY — NEW DELHI rain-slicked platform */}
      <div ref={s4Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #11192c 0%, #2b3d5c 56%, #7187a1 88%, #151e30 100%)', willChange: 'opacity' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: '18%', height: 18, background: '#141c2c', borderBottom: '4px solid #f4c430', zIndex: 4 }} />
        {[12, 37, 63, 88].map((pct) => (
          <div key={pct} style={{ position: 'absolute', left: `${pct}%`, top: 'calc(18% + 18px)', bottom: '18vh', width: 10, transform: 'translateX(-50%)', background: '#141c2c', zIndex: 2 }}>
            <div style={{ position: 'absolute', top: 6, left: '50%', transform: 'translateX(-50%)', width: 42, height: 8, borderRadius: 4, background: '#ffe4a6', boxShadow: '0 8px 36px 14px rgba(255,212,126,0.42)' }} />
          </div>
        ))}
        <div className="station-month-sign" style={{ position: 'absolute', left: '50%', top: 'calc(18% + 36px)', transform: 'translateX(-50%)', background: '#f4c430', color: '#141414', border: '4px solid #141414', borderRadius: 6, padding: '8px 28px 6px', textAlign: 'center', boxShadow: '0 14px 32px rgba(0,0,0,0.52)', whiteSpace: 'nowrap', zIndex: 5 }}>
          <div className="font-mono" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em' }}>STOP 07 / 12 • 2026 RECAP</div>
          <div className="font-display" style={{ fontSize: 'clamp(22px, 3.8vw, 34px)', lineHeight: 1.04, letterSpacing: '0.07em' }}>JULY</div>
        </div>
        <StationAmbience2D month="JUL" />
        <IndianStationBoard city="Delhi" code="NDLS" side="left" />
        <div className="mob-platform-floor" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #1a2336 0%, #090e18 100%)', borderTop: '5px solid #f5b82e', zIndex: 3 }} />
        <RailTrack2D className="mob-rail-track" bottom="max(102px, calc(18vh - 8px))" variant="platform" moving={trainSpeed >= 0.04} zIndex={4} />
        <div ref={s4TrainRef} className="mob-train-anchor" style={{ position: 'absolute', left: 'calc(50% + min(52px, 4.5vw))', bottom: 'max(102px, calc(18vh - 14px))', width: 'min(820px, 92vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={doorsOpen} overheadWire overheadWireColor="rgba(168, 186, 214, 0.44)" />
        </div>
        {arrived && !departing && (
          <div className="mob-platform-crowd" style={{ position: 'absolute', left: 0, right: 0, bottom: 'max(106px, 18vh)', height: 66, zIndex: 6 }}>
            <PassengerSilhouettes mode="offboarding" />
          </div>
        )}
      </div>

      {/* Distant monsoon lightning flash wipe (Shot 3 -> Shot 4) */}
      <div ref={flashWipeRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, opacity: 0, zIndex: 16, pointerEvents: 'none', background: 'radial-gradient(circle at 50% 28%, #eef6ff 0%, #a5c4f0 46%, rgba(43,60,92,0.4) 100%)', willChange: 'opacity' }} />
      <canvas ref={fxCanvasRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 10, width: '100%', height: '100%', pointerEvents: 'none' }} />

      {/* Post-Halt Ticket Card (goalsPct slider 0-100%) */}
      <AnimatePresence>
        {showTicket && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 25, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: '0 12px max(10px, env(safe-area-inset-bottom))', pointerEvents: 'none' }}>
            <motion.form className="ticket-question-card" onSubmit={handleStamp} initial={{ opacity: 0, y: 38 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }} style={{ pointerEvents: 'auto', position: 'relative', width: 'min(820px, 100%)', background: '#f5f2e8', color: '#142038', border: '2.5px solid #142038', borderTop: '7px solid #2b4772', borderRadius: 6, padding: '9px 14px 10px', boxShadow: '0 14px 40px rgba(0,0,0,0.65)' }}>
              <div aria-hidden="true" className="font-mono ticket-corner-stamp" style={{ position: 'absolute', right: 12, top: 6, fontSize: 9, fontWeight: 700, letterSpacing: '0.14em', color: 'rgba(43,71,114,0.78)', border: '1.5px solid rgba(43,71,114,0.48)', borderRadius: 999, padding: '2px 8px', transform: 'rotate(2deg)' }}>NDLS • JUL 2026</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, borderBottom: '1.5px dashed rgba(20,32,56,0.28)', paddingBottom: 4, marginBottom: 8 }}>
                <span className="font-mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', color: '#2b4772' }}>JULY STOP • DELHI</span>
                <button type="button" onClick={handleStamp} className="font-mono" style={{ border: 0, background: 'none', color: 'rgba(20,32,56,0.55)', fontSize: 10.5, textDecoration: 'underline', cursor: 'pointer' }}>SKIP</button>
              </div>
              {station.prompts.map((p) => {
                const v = Number(passenger[p.key] ?? 70);
                return (
                  <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                      <label htmlFor={`leg07-${p.id}`} className="font-display" style={{ fontSize: 'clamp(14px, 3vw, 16.5px)', color: '#142038', lineHeight: 1.1 }}>{p.question}</label>
                      <span className="font-mono" style={{ fontSize: 13, fontWeight: 700, color: '#2b4772', flexShrink: 0 }}>{v}%</span>
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: v <= 20 ? '#9a3412' : v <= 50 ? '#854d0e' : v <= 80 ? '#1e40af' : '#166534',
                        background: 'rgba(43,71,114,0.08)',
                        borderRadius: 4,
                        padding: '3px 8px',
                      }}
                    >
                      {getHealthGoalQuip(v)}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'nowrap', alignItems: 'center', gap: 10 }}>
                      <input id={`leg07-${p.id}`} className="sportify-range" type="range" min={p.min ?? 0} max={p.max ?? 100} value={v} onChange={(e) => setAnswer(p.key, Number(e.target.value) as never)} style={{ flex: '1 1 0', minWidth: 0, background: 'rgba(20,32,56,0.22)' }} />
                      <button type="submit" className="font-display" style={{ flexShrink: 0, height: 36, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px clamp(11px, 3vw, 20px) 0', borderRadius: 4, border: '2px solid #142038', background: '#142038', color: '#ffd98a', fontSize: 'clamp(15px, 3.6vw, 19px)', letterSpacing: '0.07em', whiteSpace: 'nowrap', cursor: 'pointer' }}>
                        <Stamp size={15} color="#ffd98a" /> STAMP &amp; DEPART
                      </button>
                    </div>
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
