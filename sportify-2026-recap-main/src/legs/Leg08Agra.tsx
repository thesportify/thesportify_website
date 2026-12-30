import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Award } from 'lucide-react';
import type { Station2DConfig } from '../types/scene2d';
import { trainAudio } from '../audio/TrainAudioEngine';
import { stationMusic } from '../audio/StationMusicEngine';
import { voiceEngine, VOICE_CLIPS } from '../audio/VoiceEngine';
import { VandeBharat2D } from '../scenes2d/VandeBharat2D';
import {
  AnamorphicFlare,
  DistanceHaze,
  GodRays,
  VolumetricClouds,
  WaterReflection,
} from '../scenes2d/EnvVFX2D';
import { PassengerSilhouettes } from '../scenes2d/PassengerSilhouettes';
import { BillboardParade, updateBillboardParade } from '../ui/BillboardMedia';
import { getLegSchedule } from '../data/monthGallery';
import { RailTrack2D } from '../scenes2d/RailTrack2D';
import { IndianStationBoard } from '../scenes2d/IndianStationBoard';
import { StationAmbience2D } from '../scenes2d/StationAmbience2D';

export interface Leg08AgraProps {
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

const SCHED = getLegSchedule('AUG');
const S1_END = SCHED.s1End;
const S2_END = SCHED.s2End;
const S3_END = SCHED.s3End;
const ARRIVE_END = SCHED.arriveEnd;
const BADGE_DELAY_MS = 800;

/**
 * Bespoke Leg 08: AUGUST — New Delhi → Agra (Taj Mahal Twilight — Scenic Breather Stop).
 * No question asked here: displays a serene halfway-point Achievement Stamp Card.
 */
export function Leg08Agra({ station, onSpeedChange, onComplete }: Leg08AgraProps) {
  const [trainSpeed, setTrainSpeed] = useState(0);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [showBadge, setShowBadge] = useState(false);
  const [departing, setDeparting] = useState(false);

  const s1Ref = useRef<HTMLDivElement>(null);
  const s1SkyRef = useRef<HTMLDivElement>(null);
  const s1TrainRef = useRef<HTMLDivElement>(null);

  const s2Ref = useRef<HTMLDivElement>(null);
  const s2FieldsRef = useRef<HTMLDivElement>(null);
  const s2BoardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const s3Ref = useRef<HTMLDivElement>(null);
  const s3TrainRef = useRef<HTMLDivElement>(null);
  const twilightWipeRef = useRef<HTMLDivElement>(null);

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
    trainAudio.setAmbient('night');
    trainAudio.setOceanSurf(0);
    trainAudio.setWaterfall(0);
    trainAudio.setDesertWind(0);
    trainAudio.setAlpineWind(0);
    trainAudio.setRiverNight(0.08);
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
    const motes = Array.from({ length: 38 }, () => ({
      x: Math.random() * cw,
      y: Math.random() * ch,
      r: 1.5 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
      vx: -18 - Math.random() * 26,
      vy: -6 + Math.random() * 12,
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
        spd = easeInQuad(Math.min(1, (now - departStartRef.current) / 1600)) * 0.85;
      } else if (t < S1_END) {
        spd = easeInQuad(t / S1_END) * 0.72;
      } else if (t < S2_END) {
        spd = 0.72 + smoothstep(S1_END, 4.2, t) * 0.08;
      } else if (t < S3_END) {
        spd = 0.8 - smoothstep(S2_END, S3_END, t) * 0.14;
      } else if (t < ARRIVE_END) {
        spd = 0.66 * (1 - easeOutCubic((t - S3_END) / (ARRIVE_END - S3_END)));
      }

      distRef.current += spd * 210 * dt;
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
          setShowBadge(true);
          voiceEngine.playClip(
            VOICE_CLIPS.aug,
            'Take a breath in Dehradun. You are halfway across India—moments beyond the scoreboard. Click Continue Journey when you are ready!',
          );
        }, BADGE_DELAY_MS);
      }

      uiTick += dt;
      if (uiTick > 0.14) {
        uiTick = 0;
        const qSpd = spd < 0.015 ? 0 : spd < 0.4 ? 0.25 : 1;
        if (qSpd !== lastQSpd) { lastQSpd = qSpd; setTrainSpeed(qSpd); }
        const nextKmph = spd < 0.015 ? 0 : Math.round(spd * 120);
        if (nextKmph !== lastKmph) { lastKmph = nextKmph; onSpeedRef.current(nextKmph); }
      }

      // Shot 1: Calm dusk departure as rain clouds part
      if (s1Ref.current) { const v = 1 - smoothstep(S1_END - 0.3, S1_END + 0.25, t); s1Ref.current.style.opacity = v.toFixed(3); s1Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s1SkyRef.current) s1SkyRef.current.style.transform = `translate3d(${(-(d * 0.2) % 1600).toFixed(1)}px, 0, 0)`;
      if (s1TrainRef.current) s1TrainRef.current.style.transform = `translate3d(calc(-54% + ${(smoothstep(0, S1_END, t) * 14).toFixed(2)}vw), 0, 0)`;

      // Shot 2: Slow floating twilight telephoto glide + 2 serene Recap Billboards
      const s2In = smoothstep(S1_END - 0.3, S1_END + 0.25, t);
      const s2Out = 1 - smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s2Ref.current) { const v = s2In * s2Out; s2Ref.current.style.opacity = v.toFixed(3); s2Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s2FieldsRef.current) s2FieldsRef.current.style.transform = `translate3d(${(-(d * 0.36) % 1600).toFixed(1)}px, 0, 0)`;
      updateBillboardParade(s2BoardRefs.current, t, SCHED);

      // Shot 3: Dehradun Shivalik valley twilight hero view
      const s3In = smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s3Ref.current) { const v = t < S3_END + 0.05 ? s3In : 0; s3Ref.current.style.opacity = v.toFixed(3); s3Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s3TrainRef.current) {
        const p = Math.max(0, Math.min(1, (t - S2_END) / 4.4));
        s3TrainRef.current.style.transform = `translate3d(${(-42 + p * 40).toFixed(2)}vw, 0, 0)`;
      }

      // Soft lavender twilight veil wipe (15.48s – 16.12s)
      if (twilightWipeRef.current) {
        if (t >= S3_END - 0.32 && t <= S3_END + 0.32) {
          const fw = (t - (S3_END - 0.32)) / 0.64;
          const op = fw < 0.5 ? fw / 0.5 : (1 - fw) / 0.5;
          twilightWipeRef.current.style.opacity = Math.max(0, Math.min(0.82, op)).toFixed(3);
        } else {
          twilightWipeRef.current.style.opacity = '0';
        }
      }

      // Shot 4: Gentle halt at AUGUST — DEHRADUN foothills platform
      if (s4Ref.current) { const show = t >= S3_END; s4Ref.current.style.opacity = show ? '1' : '0'; s4Ref.current.style.visibility = show ? 'visible' : 'hidden'; }
      if (s4TrainRef.current) {
        let tx = 0;
        let dipY = 0;
        let dipRot = 0;
        if (departingRef.current) {
          tx = easeInQuad(Math.min(1, (now - departStartRef.current) / 1600)) * 125;
        } else if (t < ARRIVE_END) {
          const u = Math.max(0, Math.min(1, (t - S3_END) / (ARRIVE_END - S3_END)));
          tx = -66 * (1 - easeOutCubic(u));
          if (u > 0.86) {
            const p = (u - 0.86) / 0.14;
            dipY = Math.sin(p * Math.PI) * 3.0;
            dipRot = Math.sin(p * Math.PI) * 0.24;
          }
        }
        s4TrainRef.current.style.transform = `translate3d(calc(-50% + ${tx.toFixed(2)}vw), ${dipY.toFixed(2)}px, 0) rotate(${dipRot.toFixed(3)}deg)`;
        if (departingRef.current && now - departStartRef.current >= 1580) {
          cancelAnimationFrame(raf);
          onCompleteRef.current();
          return;
        }
      }

      // Soft twinkling twilight fireflies
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, ch);
        for (const m of motes) {
          m.x += m.vx * dt;
          m.y += (m.vy + Math.sin(t * 2 + m.phase) * 8) * dt;
          if (m.x < -12) m.x = cw + 12;
          if (m.y < -12) m.y = ch + 12;
          if (m.y > ch + 12) m.y = -12;
          const alpha = 0.22 + (0.5 + 0.5 * Math.sin(t * 3 + m.phase)) * 0.52;
          ctx.fillStyle = `rgba(255, 224, 178, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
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

  const handleContinue = () => {
    if (departingRef.current) return;
    voiceEngine.cancel();
    departingRef.current = true;
    setDeparting(true);
    setShowBadge(false);
    setDoorsOpen(false);
    trainAudio.playTicketPunch();
    trainAudio.playDoorChime();
    stationMusic.advanceTo(8);
    window.setTimeout(() => trainAudio.playHorn(), 260);
    departStartRef.current = performance.now();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2, width: '100%', height: '100dvh', overflow: 'hidden', background: '#201538' }}>
      {/* Shot 1: Parting dusk clouds */}
      <div ref={s1Ref} style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #1d1236 0%, #6f3f72 52%, #f0a2b4 88%, #1e132f 100%)', willChange: 'opacity' }}>
        <div ref={s1SkyRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 260, display: 'flex', willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 260" preserveAspectRatio="none" style={{ width: 1600, height: 260, flexShrink: 0 }}>
              <path d="M0 198 C300 162, 620 220, 960 184 C1240 154, 1420 206, 1600 198 V260 H0 Z" fill="#462b58" opacity="0.72" />
            </svg>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #211532 0%, #0d0816 100%)', borderTop: '4px solid #f0b2c0', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div ref={s1TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(920px, 116vw)', zIndex: 4, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 2: Slow Twilight Glide + 2 Low-Glare Recap Billboards */}
      <div ref={s2Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #20133a 0%, #7d4779 54%, #f4b2be 88%, #28183a 100%)', willChange: 'opacity' }}>
        <div ref={s2FieldsRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 220, display: 'flex', zIndex: 1, willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 220" preserveAspectRatio="none" style={{ width: 1600, height: 220, flexShrink: 0 }}>
              <path d="M0 144 C260 112, 540 166, 860 132 C1160 102, 1380 156, 1600 144 V220 H0 Z" fill="#4f2f60" />
              <path d="M0 176 C360 154, 720 194, 1100 168 C1340 152, 1480 182, 1600 176 V220 H0 Z" fill="#321e42" />
            </svg>
          ))}
        </div>

        {/* 2 UNIQUE Stadium Glow 2026 Recap Billboards (standing behind track) */}
        <BillboardParade
          month="AUG"
          schedule={SCHED}
          boardRefs={s2BoardRefs}
          firstBoard={{ tag: 'AUGUST 2026 • SERIES', headline: 'BEYOND THE GAME', sub: 'Moments & Stories Beyond the Scoreboard' }}
          secondBoard={{ tag: 'AUGUST 2026 • REFLECTION', headline: 'HALFWAY HOME', sub: station.achievements[1] ?? 'Moments Beyond the Scoreboard' }}
        />

        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #27183a 0%, #10091a 100%)', borderTop: '4px solid #ebb0c2', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(820px, 106vw)', transform: 'translate3d(-50%, 0, 0)', zIndex: 4 }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 3: Symmetrical Mirrored Yamuna Taj Mahal Twilight View */}
      <div ref={s3Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #1b1134 0%, #754173 46%, #f0a2b4 62%, #593561 63%, #201432 100%)', willChange: 'opacity' }}>
        <VolumetricClouds palette="twilight" opacity={0.58} speedSec={42} top="2%" height="26vh" />
        <GodRays originX="50%" originY="20%" color="rgba(255, 224, 236, 0.16)" angle={0} opacity={0.72} zIndex={2} />
        <DistanceHaze color="rgba(240, 162, 180, 0.24)" bottom="16vh" height="22vh" zIndex={4} />
        <AnamorphicFlare x="50%" y="26%" color="#ffd0e0" width="min(520px, 74vw)" opacity={0.44} zIndex={3} />
        {/* Soft pale twilight moon */}
        <div aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '26%', width: 92, height: 92, borderRadius: '50%', transform: 'translate(-50%, -50%)', background: '#ffe4eb', boxShadow: '0 0 110px 44px rgba(255, 208, 224, 0.42)' }} />

        {/* Dehradun Shivalik Foothills & Iconic Ghanta Ghar Clock Tower reflecting across twilight mist lake */}
        <div style={{ position: 'absolute', left: '50%', bottom: '37.4%', transform: 'translateX(-50%)', width: 'min(920px, 98vw)', height: 'min(420px, 54vh)', zIndex: 3 }}>
          <DehradunValleySvg opacity={0.98} />
        </div>
        <WaterReflection top="62.2%" height="24vh" tint="rgba(255, 212, 226, 0.28)" glintX="50%">
          <div style={{ position: 'absolute', left: '50%', bottom: 0, transform: 'translateX(-50%)', width: 'min(920px, 98vw)', height: 'min(260px, 28vh)' }}>
            <DehradunValleySvg opacity={0.94} />
          </div>
        </WaterReflection>

        {/* Lower midground bridge & peaceful Vande Bharat crossing */}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '16vh', minHeight: 96, background: 'linear-gradient(180deg, #1b1129 0%, #090512 100%)', borderTop: '3px solid #d496aa', zIndex: 3 }} />
        <RailTrack2D bottom="max(90px, calc(16vh - 4px))" variant="bridge" moving={trainSpeed >= 0.04} zIndex={4} />
        <div ref={s3TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(88px, calc(16vh - 10px))', width: 'min(540px, 78vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 4: Quiet Sandstone AUGUST — AGRA Platform */}
      <div ref={s4Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #1d1236 0%, #744173 54%, #efa2b4 88%, #1d1230 100%)', willChange: 'opacity' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: '18%', height: 18, background: '#3a233d', borderBottom: '4px solid #f4bfd0', zIndex: 4 }} />
        {[12, 37, 63, 88].map((pct) => (
          <div key={pct} style={{ position: 'absolute', left: `${pct}%`, top: 'calc(18% + 18px)', bottom: '18vh', width: 10, transform: 'translateX(-50%)', background: '#352038', zIndex: 2 }}>
            <div style={{ position: 'absolute', top: 6, left: '50%', transform: 'translateX(-50%)', width: 42, height: 8, borderRadius: 4, background: '#ffe4c4', boxShadow: '0 8px 36px 14px rgba(255,204,172,0.4)' }} />
          </div>
        ))}
        <div className="station-month-sign" style={{ position: 'absolute', left: '50%', top: 'calc(18% + 36px)', transform: 'translateX(-50%)', background: '#0f3b7c', color: '#f7f9fc', border: '4px solid #f7f9fc', borderRadius: 6, padding: '8px 28px 6px', textAlign: 'center', boxShadow: '0 14px 32px rgba(0,0,0,0.48)', whiteSpace: 'nowrap', zIndex: 5 }}>
          <div className="font-mono" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em', color: '#ffd8e2' }}>STOP 08 / 12 • 2026 RECAP</div>
          <div className="font-display" style={{ fontSize: 'clamp(22px, 3.8vw, 34px)', lineHeight: 1.04, letterSpacing: '0.07em' }}>AUGUST</div>
        </div>
        <StationAmbience2D month="AUG" />
        <IndianStationBoard city="Dehradun" code="DDN" side="right" />
        <div className="mob-platform-floor" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #27183a 0%, #10091a 100%)', borderTop: '5px solid #f5b82e', zIndex: 3 }} />
        <RailTrack2D className="mob-rail-track" bottom="max(102px, calc(18vh - 8px))" variant="platform" moving={trainSpeed >= 0.04} zIndex={4} />
        <div ref={s4TrainRef} className="mob-train-anchor" style={{ position: 'absolute', left: 'calc(50% + min(52px, 4.5vw))', bottom: 'max(102px, calc(18vh - 14px))', width: 'min(820px, 92vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={doorsOpen} overheadWire overheadWireColor="rgba(196, 178, 214, 0.44)" />
        </div>
        {arrived && !departing && (
          <div className="mob-platform-crowd" style={{ position: 'absolute', left: 0, right: 0, bottom: 'max(106px, 18vh)', height: 66, zIndex: 6 }}>
            <PassengerSilhouettes mode="offboarding" />
          </div>
        )}
      </div>

      {/* Lavender twilight veil wipe (Shot 3 -> Shot 4) */}
      <div ref={twilightWipeRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, opacity: 0, zIndex: 16, pointerEvents: 'none', background: 'linear-gradient(180deg, rgba(117,65,115,0.9) 0%, rgba(240,162,180,0.9) 100%)', willChange: 'opacity' }} />
      <canvas ref={fxCanvasRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 10, width: '100%', height: '100%', pointerEvents: 'none' }} />

      {/* Scenic Breather Achievement Stamp Card (NO question!) */}
      <AnimatePresence>
        {showBadge && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 25, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: '0 12px max(10px, env(safe-area-inset-bottom))', pointerEvents: 'none' }}>
            <motion.div initial={{ opacity: 0, y: 38 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }} style={{ pointerEvents: 'auto', position: 'relative', width: 'min(760px, 100%)', background: '#f9f0f4', color: '#2b163d', border: '2.5px solid #2b163d', borderTop: '7px solid #8c4d7a', borderRadius: 6, padding: '10px 14px 11px', boxShadow: '0 14px 40px rgba(0,0,0,0.62)' }}>
              <div aria-hidden="true" className="font-mono ticket-corner-stamp" style={{ position: 'absolute', right: 12, top: 6, fontSize: 9, fontWeight: 700, letterSpacing: '0.14em', color: 'rgba(140,77,122,0.8)', border: '1.5px solid rgba(140,77,122,0.5)', borderRadius: 999, padding: '2px 8px', transform: 'rotate(-2deg)' }}>DDN • AUG 2026</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1.5px dashed rgba(43,22,61,0.24)', paddingBottom: 4, marginBottom: 8 }}>
                <Award size={14} color="#8c4d7a" />
                <span className="font-mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', color: '#8c4d7a' }}>SCENIC BREATHER • HALFWAY MILESTONE</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <div className="font-display" style={{ fontSize: 'clamp(16px, 3.2vw, 20px)', color: '#2b163d', lineHeight: 1.08 }}>{station.achievements[0]}</div>
                  <div style={{ fontSize: 'clamp(12px, 2.2vw, 14px)', color: 'rgba(43,22,61,0.74)' }}>{station.achievements[1]}</div>
                </div>
                <button type="button" onClick={handleContinue} className="font-display" style={{ flexShrink: 0, height: 38, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px clamp(12px, 3vw, 20px) 0', borderRadius: 4, border: '2px solid #2b163d', background: '#2b163d', color: '#ffd8e2', fontSize: 'clamp(14.5px, 3.4vw, 18.5px)', letterSpacing: '0.07em', whiteSpace: 'nowrap', cursor: 'pointer' }}>
                  Continue Journey <ArrowRight size={15} color="#ffd8e2" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DehradunValleySvg({ opacity }: { opacity: number }) {
  return (
    <svg viewBox="0 0 560 250" style={{ width: '100%', height: '100%', opacity }} aria-label="Dehradun Shivalik hills and Ghanta Ghar clock tower">
      {/* Far Mussoorie & Shivalik layered mountain peaks */}
      <path d="M0 205 L72 132 L144 176 L220 108 L294 164 L368 96 L452 158 L516 122 L560 176 V250 H0 Z" fill="#4f2f60" opacity="0.72" />
      <path d="M0 220 Q120 160 240 198 T480 182 L560 205 V250 H0 Z" fill="#2d1d3d" />
      {/* Twinkling hillside lights along Mussoorie queen of hills ridge */}
      {[104, 122, 208, 224, 238, 356, 372, 386, 504, 520].map((lx, i) => (
        <circle key={lx} cx={lx} cy={138 + (i % 3) * 14} r="1.8" fill="#ffe4b5" opacity="0.78" />
      ))}

      {/* Iconic Dehradun Ghanta Ghar (6-sided Clock Tower) in foreground silhouette */}
      <g transform="translate(242, 42)">
        {/* Stepped octagonal plinth */}
        <rect x="4" y="182" width="68" height="26" fill="#241530" />
        <rect x="10" y="170" width="56" height="14" fill="#321f42" />
        {/* Main red-stone / plaster tower shaft */}
        <rect x="16" y="64" width="44" height="106" fill="#3c264a" stroke="#f0a2b4" strokeWidth="1.2" strokeOpacity="0.45" />
        {/* Arched recessed windows */}
        {[98, 124, 148].map((wy) => (
          <g key={wy} fill="#ffd89c" opacity="0.72">
            <rect x="24" y={wy} width="8" height="13" rx="4" />
            <rect x="44" y={wy} width="8" height="13" rx="4" />
          </g>
        ))}
        {/* Clock face tiers */}
        <rect x="13" y="42" width="50" height="24" rx="2" fill="#4f335f" stroke="#f4c6d4" strokeWidth="1.2" />
        <circle cx="38" cy="54" r="9.5" fill="#fff4e4" stroke="#241530" strokeWidth="1.5" />
        <line x1="38" y1="54" x2="38" y2="47.5" stroke="#1e1326" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="38" y1="54" x2="43.5" y2="54" stroke="#1e1326" strokeWidth="1.2" strokeLinecap="round" />
        {/* Iconic domed spire & finial */}
        <polygon points="10,42 38,24 66,42" fill="#2d1a38" />
        <path d="M24 26 Q38 6 52 26 Z" fill="#4f335f" />
        <line x1="38" y1="10" x2="38" y2="-2" stroke="#ffd8e2" strokeWidth="2.2" />
      </g>

      {/* Pine silhouettes framing both sides of the valley */}
      {[42, 74, 126, 424, 466, 512].map((px, idx) => (
        <g key={px} transform={`translate(${px}, ${idx % 2 === 0 ? 186 : 196})`} fill="#191026">
          <polygon points="10,0 0,34 20,34" />
          <polygon points="10,14 -3,48 23,48" />
          <rect x="8" y="48" width="4" height="14" />
        </g>
      ))}
    </svg>
  );
}
