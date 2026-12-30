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
  ProceduralPalms,
  VolumetricClouds,
  WaterReflection,
} from '../scenes2d/EnvVFX2D';
import { PassengerSilhouettes } from '../scenes2d/PassengerSilhouettes';
import { BillboardParade, updateBillboardParade } from '../ui/BillboardMedia';
import { getLegSchedule } from '../data/monthGallery';
import { RailTrack2D } from '../scenes2d/RailTrack2D';
import { IndianStationBoard } from '../scenes2d/IndianStationBoard';
import { StationAmbience2D } from '../scenes2d/StationAmbience2D';

export interface Leg01PambanProps {
  station: Station2DConfig;
  onSpeedChange: (kmph: number) => void;
  onComplete: () => void;
}

interface SeaParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  kind: 'spray' | 'dust';
}

interface Gull {
  x: number;
  y: number;
  speed: number;
  scale: number;
  phase: number;
}

function easeInQuad(t: number): number {
  return t * t;
}
function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}
function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

const SCHED = getLegSchedule('JAN');
const SHOT1_END = SCHED.s1End;
const SHOT2_END = SCHED.s2End;
const SHOT3_END = SCHED.s3End;
const ARRIVE_END = SCHED.arriveEnd; // Full unhurried braking halt (`speed === 0`)
const QUESTION_DELAY_MS = 800; // Calm 0.8s beat at full halt before question slides in

/**
 * Bespoke Leg 01: JANUARY — MGR Chennai Central → Pamban / South Coast (TN).
 * Pure 2D layered SVG + CSS + Framer Motion + lightweight Canvas particles.
 * Zero black-fade cuts, zero repeating templates, locked 60fps GPU transforms only:
 * - Shot 1 (0.0–2.5s): Chennai Departure Sweep (red-brick canopy & trusses rushing past)
 * - Shot 2 (2.5–6.5s): Palm Coast Corridor & 2 Trackside Steel-Truss 2026 Recap Billboards
 * - Shot 3 (6.5–10.5s): Ultra-low Ocean-Bridge Shot (rippling Palk Strait reflections, Rameswaram gopuram, gulls, spray) + passing steel girder pillar wipe!
 * - Shot 4 (10.5–13.5s): Smooth easeOutCubic braking with suspension dip & air-brake hiss into JANUARY — PAMBAN platform!
 * - Post-halt (+0.8s calm beat): Diegetic parchment/slate Ticket Card (never shown while moving).
 */
export function Leg01Pamban({ station, onSpeedChange, onComplete }: Leg01PambanProps) {
  const passenger = useJourneyStore((s) => s.passenger);
  const setAnswer = useJourneyStore((s) => s.setAnswer);

  const [trainSpeed, setTrainSpeed] = useState(0);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [showTicket, setShowTicket] = useState(false);
  const [departing, setDeparting] = useState(false);

  // Direct GPU layer refs for zero-jank 60fps choreography
  const shot1Ref = useRef<HTMLDivElement>(null);
  const s1CityRef = useRef<HTMLDivElement>(null);
  const s1CanopyRef = useRef<HTMLDivElement>(null);
  const s1TrainRef = useRef<HTMLDivElement>(null);

  const shot2Ref = useRef<HTMLDivElement>(null);
  const s2FarPalmsRef = useRef<HTMLDivElement>(null);
  const s2NearPalmsRef = useRef<HTMLDivElement>(null);
  const s2BoardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const shot3Ref = useRef<HTMLDivElement>(null);
  const s3SeaShimmerRef = useRef<HTMLDivElement>(null);
  const s3GopuramRef = useRef<HTMLDivElement>(null);
  const s3BridgeRef = useRef<HTMLDivElement>(null);
  const s3TrainRef = useRef<HTMLDivElement>(null);
  const s3ReflTrainRef = useRef<HTMLDivElement>(null);

  const pillarWipeRef = useRef<HTMLDivElement>(null);

  const shot4Ref = useRef<HTMLDivElement>(null);
  const s4TrainWrapRef = useRef<HTMLDivElement>(null);
  const s4BgBridgeRef = useRef<HTMLDivElement>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement>(null);

  const startRef = useRef(0);
  const distRef = useRef(0);
  const brakePlayedRef = useRef(false);
  const arrivePlayedRef = useRef(false);
  const departingRef = useRef(false);
  const departStartRef = useRef(0);
  const ticketTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const onSpeedRef = useRef(onSpeedChange);
  onSpeedRef.current = onSpeedChange;

  useEffect(() => {
    trainAudio.setAmbient('coastal');
    trainAudio.setOceanSurf(0.055);
    return () => {
      voiceEngine.cancel();
      trainAudio.setOceanSurf(0);
      if (ticketTimerRef.current !== null) window.clearTimeout(ticketTimerRef.current);
    };
  }, []);

  // Master 60fps pure-GPU timeline + lightweight Canvas FX (gulls, coastal spray, morning dust motes)
  useEffect(() => {
    let raf = 0;
    startRef.current = performance.now();
    let last = startRef.current;
    let speedUiTick = 0;
    let lastQSpd = -1;
    let lastKmph = -1;

    const canvas = fxCanvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;
    let cw = window.innerWidth;
    let ch = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const particles: SeaParticle[] = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random() * cw,
      y: Math.random() * ch,
      vx: -38 - Math.random() * 58,
      vy: -8 + Math.random() * 18,
      r: 1.4 + Math.random() * 2.4,
      a: 0.25 + Math.random() * 0.42,
      kind: i % 2 === 0 ? 'spray' : 'dust',
    }));

    const gulls: Gull[] = Array.from({ length: 5 }, (_, i) => ({
      x: cw * (0.15 + i * 0.18),
      y: ch * (0.16 + (i % 3) * 0.08),
      speed: 22 + i * 7,
      scale: 0.65 + (i % 3) * 0.22,
      phase: i * 1.4,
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

      // Compute authentic speed profile (0 -> cruise -> coast -> easeOutCubic halt at 13.5s)
      let spd = 0;
      if (departingRef.current) {
        const dtDep = Math.min(1, (now - departStartRef.current) / 1700);
        spd = easeInQuad(dtDep) * 0.9;
      } else if (t < SHOT1_END) {
        spd = easeInQuad(t / SHOT1_END) * 0.86;
      } else if (t < SHOT2_END) {
        spd = 0.86 + smoothstep(SHOT1_END, 4.2, t) * 0.14;
      } else if (t < SHOT3_END) {
        spd = 1.0 - smoothstep(SHOT2_END, SHOT3_END, t) * 0.06;
      } else if (t < ARRIVE_END) {
        const u = (t - SHOT3_END) / (ARRIVE_END - SHOT3_END);
        spd = 0.94 * (1 - easeOutCubic(u));
      } else {
        spd = 0;
      }

      distRef.current += spd * 275 * dt;
      const d = distRef.current;

      trainAudio.setSpeed(spd);
      // Gradually swell ocean surf louder during the low ocean-bridge skim and quiet coastal halt
      const surfTarget =
        t >= SHOT2_END - 0.5 && t <= SHOT3_END + 0.5 ? 0.13 : t > SHOT3_END ? 0.075 : 0.032;
      trainAudio.setOceanSurf(surfTarget);

      // Pneumatic air-brake hiss right as Shot 4 begins braking
      if (t >= SHOT3_END + 0.05 && !brakePlayedRef.current) {
        brakePlayedRef.current = true;
        trainAudio.playAirBrake();
      }

      // Full halt (`speed === 0`) -> open doors + chime + station bell -> 0.8s calm beat -> Ticket card!
      if (t >= ARRIVE_END && !arrivePlayedRef.current && !departingRef.current) {
        arrivePlayedRef.current = true;
        setArrived(true);
        setDoorsOpen(true);
        trainAudio.playStationBell();
        trainAudio.playDoorChime();
        ticketTimerRef.current = window.setTimeout(() => {
          setShowTicket(true);
          voiceEngine.playClip(
            VOICE_CLIPS.jan,
            'Who is boarding the Express? Enter your name, and tell us how old you are!',
          );
        }, QUESTION_DELAY_MS);
      }

      speedUiTick += dt;
      if (speedUiTick > 0.14) {
        speedUiTick = 0;
        const qSpd = spd < 0.015 ? 0 : spd < 0.4 ? 0.25 : 1;
        if (qSpd !== lastQSpd) { lastQSpd = qSpd; setTrainSpeed(qSpd); }
        const nextKmph = spd < 0.015 ? 0 : Math.round(spd * 140);
        if (nextKmph !== lastKmph) { lastKmph = nextKmph; onSpeedRef.current(nextKmph); }
      }

      // ==================== SHOT 1: CHENNAI DEPARTURE SWEEP (0.0 – 2.5s) ====================
      const s1Vis = 1 - smoothstep(SHOT1_END - 0.35, SHOT1_END + 0.25, t);
      if (shot1Ref.current) {
        const s1Zoom = 1 + smoothstep(0, SHOT1_END, t) * 0.14;
        shot1Ref.current.style.opacity = s1Vis.toFixed(3);
        shot1Ref.current.style.visibility = s1Vis <= 0.005 ? 'hidden' : 'visible';
        shot1Ref.current.style.transform = `translate3d(${(-smoothstep(SHOT1_END - 0.35, SHOT1_END + 0.25, t) * 6).toFixed(2)}%, 0, 0) scale(${s1Zoom.toFixed(3)})`;
      }
      if (s1CityRef.current) {
        s1CityRef.current.style.transform = `translate3d(${(-(d * 0.26) % 1600).toFixed(1)}px, 0, 0)`;
      }
      if (s1CanopyRef.current) {
        s1CanopyRef.current.style.transform = `translate3d(${(-(d * 1.38) % 340).toFixed(1)}px, 0, 0)`;
      }
      if (s1TrainRef.current) {
        const advance = smoothstep(0, SHOT1_END, t) * 14;
        s1TrainRef.current.style.transform = `translate3d(calc(-54% + ${advance.toFixed(2)}vw), 0, 0)`;
      }

      // ==================== SHOT 2: PALM COAST & 2 RECAP BILLBOARDS (2.5 – 6.5s) ====================
      const s2In = smoothstep(SHOT1_END - 0.35, SHOT1_END + 0.25, t);
      const s2Out = 1 - smoothstep(SHOT2_END - 0.35, SHOT2_END + 0.25, t);
      const s2Op = s2In * s2Out;
      if (shot2Ref.current) {
        const panY = (1 - s2In) * 6 - (1 - s2Out) * 12;
        shot2Ref.current.style.opacity = s2Op.toFixed(3);
        shot2Ref.current.style.visibility = s2Op <= 0.005 ? 'hidden' : 'visible';
        shot2Ref.current.style.transform = `translate3d(0, ${panY.toFixed(2)}%, 0)`;
      }
      if (s2FarPalmsRef.current) {
        s2FarPalmsRef.current.style.transform = `translate3d(${(-(d * 0.38) % 1600).toFixed(1)}px, 0, 0)`;
      }
      if (s2NearPalmsRef.current) {
        s2NearPalmsRef.current.style.transform = `translate3d(${(-(d * 0.92) % 1600).toFixed(1)}px, 0, 0)`;
      }
      // Full-line Trackside Parade (every JAN banner & poster gliding cleanly in sequence!)
      updateBillboardParade(s2BoardRefs.current, t, SCHED);

      // ==================== SHOT 3: LOW SKIMMING OCEAN-BRIDGE SHOT ====================
      const s3In = smoothstep(SHOT2_END - 0.35, SHOT2_END + 0.25, t);
      // Hard cut hidden right behind the passing steel bridge girder pillar wipe at S3_END - 0.08!
      const s3Op = t < SHOT3_END - 0.08 ? s3In : 0;
      if (shot3Ref.current) {
        const craneY = (1 - s3In) * 8;
        shot3Ref.current.style.opacity = s3Op.toFixed(3);
        shot3Ref.current.style.visibility = s3Op <= 0.005 ? 'hidden' : 'visible';
        shot3Ref.current.style.transform = `translate3d(0, ${craneY.toFixed(2)}%, 0)`;
      }
      if (s3SeaShimmerRef.current) {
        s3SeaShimmerRef.current.style.transform = `translate3d(${(-(t * 48) % 240).toFixed(1)}px, 0, 0)`;
      }
      if (s3GopuramRef.current) {
        s3GopuramRef.current.style.transform = `translate3d(${(-(d * 0.08) % 1600).toFixed(1)}px, 0, 0)`;
      }
      if (s3BridgeRef.current) {
        s3BridgeRef.current.style.transform = `translate3d(${(-(d * 0.56) % 1600).toFixed(1)}px, 0, 0)`;
      }
      if (s3TrainRef.current && s3ReflTrainRef.current) {
        const prog = Math.max(0, Math.min(1, (t - (SHOT2_END - 0.2)) / 4.6));
        const tx = -42 + prog * 28; // Slices smoothly left-to-right across the sea bridge
        s3TrainRef.current.style.transform = `translate3d(${tx.toFixed(2)}vw, 0, 0)`;
        s3ReflTrainRef.current.style.transform = `translate3d(${tx.toFixed(2)}vw, 0, 0) scaleY(-0.56)`;
      }

      // Natural steel bridge girder pillar wipe — ZERO black fade!
      if (pillarWipeRef.current) {
        if (t >= SHOT3_END - 0.38 && t <= SHOT3_END + 0.22) {
          const pw = (t - (SHOT3_END - 0.38)) / 0.6;
          const x = 128 - pw * 256;
          pillarWipeRef.current.style.opacity = '1';
          pillarWipeRef.current.style.transform = `translate3d(${x.toFixed(1)}vw, 0, 0)`;
        } else {
          pillarWipeRef.current.style.opacity = '0';
        }
      }

      // ==================== SHOT 4: BRAKING INTO JANUARY — HYDERABAD PLATFORM ====================
      const s4Op = t >= SHOT3_END - 0.08 ? 1 : 0;
      if (shot4Ref.current) {
        shot4Ref.current.style.opacity = s4Op.toFixed(3);
        shot4Ref.current.style.visibility = s4Op <= 0.005 ? 'hidden' : 'visible';
      }
      if (s4BgBridgeRef.current) {
        s4BgBridgeRef.current.style.transform = `translate3d(${(-(d * 0.14) % 1600).toFixed(1)}px, 0, 0)`;
      }
      if (s4TrainWrapRef.current) {
        let tx = 0;
        let dipY = 0;
        let dipRot = 0;
        if (departingRef.current) {
          const du = Math.min(1, (now - departStartRef.current) / 1700);
          tx = easeInQuad(du) * 125;
        } else if (t < ARRIVE_END) {
          const u = Math.max(0, Math.min(1, (t - SHOT3_END) / (ARRIVE_END - SHOT3_END)));
          tx = -76 * (1 - easeOutCubic(u));
          // Authentic subtle nose-dip right as final air brakes lock!
          if (u > 0.86) {
            const p = (u - 0.86) / 0.14;
            dipY = Math.sin(p * Math.PI) * 3.8;
            dipRot = Math.sin(p * Math.PI) * 0.32;
          }
        }
        s4TrainWrapRef.current.style.transform = `translate3d(calc(-50% + ${tx.toFixed(2)}vw), ${dipY.toFixed(2)}px, 0) rotate(${dipRot.toFixed(3)}deg)`;

        if (departingRef.current && now - departStartRef.current >= 1650) {
          cancelAnimationFrame(raf);
          onCompleteRef.current();
          return;
        }
      }

      // Lightweight Canvas FX: sea spray puffs, dust motes, and gliding Pamban sea gulls
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, ch);

        const inOcean = t >= SHOT2_END - 0.3 && t < SHOT3_END + 0.3;
        for (const p of particles) {
          p.x += (p.vx - spd * 120) * dt;
          p.y += p.vy * dt;
          if (p.x < -30) {
            p.x = cw + 20;
            p.y = inOcean && p.kind === 'spray' ? ch * (0.58 + Math.random() * 0.34) : Math.random() * ch;
          }
          if (p.y < -20) p.y = ch + 10;
          if (p.y > ch + 20) p.y = -10;

          if (inOcean && p.kind === 'spray') {
            ctx.fillStyle = `rgba(222, 252, 252, ${(p.a * 0.55).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 1.4, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = `rgba(255, 232, 178, ${(p.a * 0.72).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Sea gulls gliding gracefully over coastal Tamil Nadu & Pamban sea bridge
        if (t >= SHOT1_END && t <= ARRIVE_END + 60) {
          ctx.strokeStyle = 'rgba(18, 36, 52, 0.72)';
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          for (const g of gulls) {
            g.x -= g.speed * dt;
            if (g.x < -60) g.x = cw + 60;
            const flap = Math.sin(t * 4.8 + g.phase) * 5;
            const y = g.y + Math.sin(t * 1.2 + g.phase) * 8;
            const s = 12 * g.scale;
            ctx.beginPath();
            ctx.moveTo(g.x - s, y + flap);
            ctx.quadraticCurveTo(g.x - s * 0.45, y - 6 * g.scale, g.x, y);
            ctx.quadraticCurveTo(g.x + s * 0.45, y - 6 * g.scale, g.x + s, y + flap);
            ctx.stroke();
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
    stationMusic.advanceTo(1);
    window.setTimeout(() => {
      trainAudio.playHorn();
    }, 280);
    departStartRef.current = performance.now();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2,
        width: '100%',
        height: '100dvh',
        overflow: 'hidden',
        background: '#0a1c36',
      }}
    >
      {/* ===================== SHOT 1: CHENNAI DEPARTURE SWEEP (0.0 – 2.5s) ===================== */}
      <div
        ref={shot1Ref}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, #1b2449 0%, #5c3752 38%, #d47a4f 72%, #f6c484 100%)',
          transformOrigin: '30% 62%',
          willChange: 'transform, opacity',
        }}
      >
        {/* Receding MGR Chennai Central red-brick silhouette & arched canopy wings */}
        <div
          ref={s1CityRef}
          style={{ position: 'absolute', left: 0, bottom: '18vh', width: 3200, height: '56vh', display: 'flex', willChange: 'transform' }}
        >
          {[0, 1].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" style={{ width: 1600, height: '100%', flexShrink: 0 }}>
              {/* Distant morning skyline */}
              <g fill="#3a233d" opacity="0.62">
                <rect x="60" y="190" width="60" height="230" />
                <rect x="140" y="140" width="46" height="280" />
                <rect x="1080" y="160" width="68" height="260" />
                <rect x="1180" y="195" width="84" height="225" />
                <rect x="1340" y="150" width="54" height="270" />
              </g>
              {/* Iconic receding red-brick station block & clock tower */}
              <g fill="#73241c">
                <rect x="260" y="185" width="560" height="235" />
                <rect x="492" y="48" width="96" height="145" />
                <polygon points="498,48 540,4 582,48" fill="#4f1713" />
                <circle cx="540" cy="118" r="24" fill="#fff0cc" stroke="#4f1713" strokeWidth="4" />
                <line x1="540" y1="118" x2="540" y2="101" stroke="#181c26" strokeWidth="3" strokeLinecap="round" />
                <line x1="540" y1="118" x2="554" y2="118" stroke="#181c26" strokeWidth="2.5" strokeLinecap="round" />
                {[300, 380, 460, 620, 700, 760].map((x) => (
                  <path key={x} d={`M${x} 420 V290 A20 20 0 0 1 ${x + 40} 290 V420 Z`} fill="#2b1213" />
                ))}
              </g>
              <rect x="252" y="178" width="576" height="10" fill="#f0dfc6" opacity="0.88" />
            </svg>
          ))}
        </div>

        {/* Ballast & steel twin rails */}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '19vh', background: 'linear-gradient(180deg, #1f2230 0%, #090c18 100%)', borderTop: '4px solid #c89a4c' }} />
        <RailTrack2D bottom="calc(19vh - 4px)" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />

        {/* Accelerating Vande Bharat Express (slight 3/4 dynamic angle!) */}
        <div
          ref={s1TrainRef}
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 'calc(19vh - 10px)',
            width: 'min(960px, 120vw)',
            transformOrigin: '50% 80%',
            willChange: 'transform',
          }}
        >
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>

        {/* Rushing foreground overhead steel trusses & warm morning lanterns */}
        <div
          ref={s1CanopyRef}
          style={{ position: 'absolute', left: 0, top: '8%', bottom: '18vh', width: 'calc(100% + 680px)', display: 'flex', pointerEvents: 'none', willChange: 'transform' }}
        >
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} style={{ width: 340, height: '100%', flexShrink: 0, position: 'relative' }}>
              <div style={{ position: 'absolute', left: 0, top: 0, right: 0, height: 18, background: '#141926', borderBottom: '3px solid #c89a4c' }} />
              <div style={{ position: 'absolute', left: 80, top: 18, bottom: 0, width: 12, background: 'rgba(14,18,30,0.82)' }} />
              <div style={{ position: 'absolute', left: 66, top: 28, width: 40, height: 8, borderRadius: 4, background: '#ffe4a3', boxShadow: '0 8px 34px 12px rgba(255,212,128,0.4)' }} />
            </div>
          ))}
        </div>
      </div>

      {/* ===================== SHOT 2: PALM COAST CORRIDOR & 2 RECAP BILLBOARDS (2.5 – 6.5s) ===================== */}
      <div
        ref={shot2Ref}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0,
          background: 'linear-gradient(180deg, #0b5a85 0%, #2b9cbe 52%, #b6ebf0 86%, #14546b 100%)',
          willChange: 'transform, opacity',
        }}
      >
        {/* Warm coastal morning sun & horizon haze */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '74%',
            top: '22%',
            width: 112,
            height: 112,
            borderRadius: '50%',
            transform: 'translate(-50%, -50%)',
            background: '#fff0c4',
            boxShadow: '0 0 96px 42px rgba(255, 232, 168, 0.5)',
          }}
        />
        {/* Turquoise Bay of Bengal horizon band */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: '22vh',
            height: '18vh',
            background: 'linear-gradient(180deg, #1b8da8 0%, #0d5d77 100%)',
          }}
        />

        {/* Far coconut palm grove parallax (seamless edge-to-edge 1600px tiles!) */}
        <div
          ref={s2FarPalmsRef}
          style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 320, display: 'flex', zIndex: 1, willChange: 'transform' }}
        >
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 320" preserveAspectRatio="none" style={{ width: 1600, height: 320, flexShrink: 0 }}>
              <path d="M0 320 V260 Q280 232 620 264 T1320 250 L1600 260 V320 Z" fill="#185c4e" />
              <ProceduralPalms seed={11 + dup * 7} count={10} baseY={272} color="#104438" rimColor="#6acdb2" />
            </svg>
          ))}
        </div>

        {/* Near fast-moving coconut palms tucked behind billboard & track */}
        <div
          ref={s2NearPalmsRef}
          style={{ position: 'absolute', left: 0, bottom: '14vh', width: 3200, height: '42vh', display: 'flex', zIndex: 1, opacity: 0.72, pointerEvents: 'none', willChange: 'transform' }}
        >
          {[0, 1].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 420" style={{ width: 1600, height: '100%', flexShrink: 0 }}>
              {[220, 740, 1240].map((px, k) => (
                <g key={px} transform={`translate(${px}, ${120 + (k % 2) * 24})`} fill="#0c2f28">
                  <path d={`M0 300 Q${k % 2 ? -26 : 22} 140 0 0 L14 0 Q${k % 2 ? -12 : 36} 140 14 300 Z`} />
                  {[-74, -44, -10, 24, 58, 82].map((a) => (
                    <path key={a} d={`M7 6 Q${a} -32 ${a * 1.45} ${22 + Math.abs(a) * 0.34}`} stroke="#0c2f28" strokeWidth="14" fill="none" strokeLinecap="round" />
                  ))}
                </g>
              ))}
            </svg>
          ))}
        </div>

        {/* Every JAN banner & poster displayed in one clean trackside line (standing behind train!) */}
        <BillboardParade
          month="JAN"
          schedule={SCHED}
          boardRefs={s2BoardRefs}
          firstBoard={{ tag: 'JANUARY 2026 • FLAGSHIP', headline: 'RASHTRIYA KHEL MAHOTSAV', sub: '2026 Kickoff • 12 Houses United' }}
          secondBoard={{ tag: 'JANUARY 2026 • MILESTONE', headline: 'CALENDAR LAUNCHED', sub: station.achievements[1] ?? 'Annual Sports Calendar Across Every BS Hub' }}
        />

        {/* Coastal railway embankment track + steel rails */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '18vh',
            minHeight: 112,
            background: 'linear-gradient(180deg, #163a47 0%, #081820 100%)',
            borderTop: '4px solid #7ad8e2',
            zIndex: 3,
          }}
        />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        {/* Full exterior Vande Bharat Express gliding right in front of the billboards */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 'max(102px, calc(18vh - 12px))',
            width: 'min(840px, 108vw)',
            transform: 'translate3d(-50%, 0, 0)',
            zIndex: 4,
          }}
        >
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* ===================== SHOT 3: LOW SKIMMING OCEAN-BRIDGE SHOT (6.5 – 10.5s) ===================== */}
      <div
        ref={shot3Ref}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0,
          background: 'linear-gradient(180deg, #06507a 0%, #1d90b5 48%, #c2f0f2 66%, #0b6d8a 67%, #043d59 100%)',
          willChange: 'transform, opacity',
        }}
      >
        {/* Radiant morning sun, volumetric clouds, god rays & anamorphic lens flare */}
        <VolumetricClouds palette="coastal" opacity={0.65} speedSec={34} top="3%" height="30vh" />
        <GodRays originX="78%" originY="20%" color="rgba(255, 244, 198, 0.22)" angle={-22} opacity={0.85} zIndex={2} />
        <AnamorphicFlare x="78%" y="26%" color="#ffe8a6" width="min(560px, 72vw)" opacity={0.46} zIndex={3} />
        <DistanceHaze color="rgba(194, 240, 242, 0.28)" bottom="30vh" height="22vh" zIndex={2} />
        <AOContactBand bottom="30vh" height="3.2vh" opacity={0.46} zIndex={4} />
        {/* Layered atmospheric separation haze between far horizon and foreground bridge */}
        <DistanceHaze color="rgba(155, 224, 232, 0.2)" bottom="36vh" height="20vh" zIndex={3} />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '78%',
            top: '26%',
            width: 118,
            height: 118,
            borderRadius: '50%',
            transform: 'translate(-50%, -50%)',
            background: '#fff3cc',
            boxShadow: '0 0 110px 46px rgba(255, 232, 168, 0.56)',
          }}
        />

        {/* Distant Rameswaram temple gopuram silhouette in morning haze */}
        <div
          ref={s3GopuramRef}
          style={{ position: 'absolute', left: 0, bottom: '32vh', width: 3200, height: 'min(42vh, 330px)', display: 'flex', willChange: 'transform' }}
        >
          {[0, 1].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 220" preserveAspectRatio="xMidYMax slice" style={{ width: 1600, height: '100%', flexShrink: 0 }}>
              <path d="M980 220 Q1160 185 1380 212 L1540 220 Z" fill="#176175" opacity="0.72" />
              <g transform="translate(1190, 56)" fill="#134f63" opacity="0.78">
                <polygon points="8,158 58,158 48,16 18,16" />
                {[0, 20, 40, 60, 80, 100, 120].map((dy) => (
                  <rect key={dy} x={14 - dy * 0.08} y={20 + dy} width={38 + dy * 0.16} height="8" rx="2" />
                ))}
              </g>
            </svg>
          ))}
        </div>

        {/* Seamless Steel Pamban Sea Bridge stretching edge-to-edge */}
        <div
          ref={s3BridgeRef}
          style={{ position: 'absolute', left: 0, bottom: '28vh', width: 3200, height: 'min(46vh, 340px)', display: 'flex', willChange: 'transform' }}
        >
          {[0, 1].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 280" preserveAspectRatio="xMidYMax slice" style={{ width: 1600, height: '100%', flexShrink: 0 }}>
              <rect x="0" y="182" width="1600" height="14" fill="url(#pbr-steel)" />
              <rect x="0" y="182" width="1600" height="14" fill="url(#pat-steel-rivet)" opacity="0.6" />
              <line x1="0" y1="182.5" x2="1600" y2="182.5" stroke="#c8f0f4" strokeWidth="1.2" opacity="0.55" />
              {Array.from({ length: 24 }, (_, i) => (
                <g key={i}>
                  <rect x={i * 68 + 18} y="196" width="18" height="84" rx="2" fill="#103647" />
                  <line x1={i * 68 + 35} y1="196" x2={i * 68 + 35} y2="280" stroke="#7fd8e6" strokeWidth="1" opacity="0.35" />
                </g>
              ))}
              {/* Twin vertical-lift steel lattice towers & red lift truss */}
              <g stroke="#143a4a" strokeWidth="5" fill="none">
                <rect x="520" y="34" width="46" height="162" fill="rgba(20,58,74,0.3)" />
                <rect x="780" y="34" width="46" height="162" fill="rgba(20,58,74,0.3)" />
                {[42, 82, 122, 158].map((y) => (
                  <g key={y} strokeWidth="3">
                    <line x1="520" y1={y} x2="566" y2={y + 34} />
                    <line x1="566" y1={y} x2="520" y2={y + 34} />
                    <line x1="780" y1={y} x2="826" y2={y + 34} />
                    <line x1="826" y1={y} x2="780" y2={y + 34} />
                  </g>
                ))}
              </g>
              <g stroke="#c94a38" strokeWidth="6" fill="rgba(201,74,56,0.16)">
                <rect x="566" y="138" width="214" height="44" />
                {[566, 602, 638, 674, 710, 746].map((x) => (
                  <polyline key={x} points={`${x},182 ${x + 18},138 ${x + 36},182`} fill="none" />
                ))}
              </g>
            </svg>
          ))}
        </div>

        {/* Steel rail deck flush beneath sea-bridge crossing wheels */}
        <RailTrack2D bottom="calc(28vh + 88px)" variant="bridge" moving={trainSpeed >= 0.04} zIndex={4} />
        {/* Hero Vande Bharat slicing cleanly across the steel bridge deck */}
        <div
          ref={s3TrainRef}
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 'calc(28vh + 87px)',
            width: 'min(760px, 98vw)',
            zIndex: 5,
            willChange: 'transform',
          }}
        >
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>

        {/* Upside-down shimmering water reflection mirrored smoothly across the Palk Strait */}
        <div
          ref={s3ReflTrainRef}
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 'calc(28vh - 10px)',
            width: 'min(760px, 98vw)',
            transformOrigin: '50% 94%',
            opacity: 0.24,
            zIndex: 3,
            pointerEvents: 'none',
            willChange: 'transform',
          }}
        >
          <VandeBharat2D speed={trainSpeed} headlightOn={false} doorOpen={false} />
        </div>

        {/* Multi-speed sine-wave ocean spectrum & sun specular glint */}
        <WaterReflection top="67%" height="33%" tint="rgba(220, 255, 252, 0.34)" glintX="78%" />

        {/* Animated rippling turquoise water shimmer lines */}
        <div
          ref={s3SeaShimmerRef}
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: -240,
            bottom: 0,
            height: '33vh',
            overflow: 'hidden',
            pointerEvents: 'none',
            backgroundImage:
              'repeating-linear-gradient(180deg, rgba(220,255,252,0.18) 0px, rgba(220,255,252,0.18) 3px, transparent 3px, transparent 22px)',
            willChange: 'transform',
          }}
        />
      </div>

      {/* ===================== SHOT 4: BRAKING INTO JANUARY — PAMBAN PLATFORM (10.5 – 13.5s) ===================== */}
      <div
        ref={shot4Ref}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0,
          background: 'linear-gradient(180deg, #07507a 0%, #2396ba 52%, #bfeff0 84%, #0f5670 100%)',
          willChange: 'opacity',
        }}
      >
        {/* Distant Pamban sea bridge behind platform */}
        <div
          ref={s4BgBridgeRef}
          style={{ position: 'absolute', left: 0, bottom: '18vh', width: 3200, height: 240, display: 'flex', opacity: 0.72, willChange: 'transform' }}
        >
          {[0, 1].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 240" style={{ width: 1600, height: 240, flexShrink: 0 }}>
              <rect x="0" y="138" width="1600" height="12" fill="#174d60" />
              {Array.from({ length: 24 }, (_, i) => (
                <rect key={i} x={i * 68 + 18} y="150" width="16" height="90" fill="#123f50" />
              ))}
              <g stroke="#143c4c" strokeWidth="4" fill="rgba(20,60,76,0.3)">
                <rect x="980" y="42" width="38" height="108" />
                <rect x="1180" y="42" width="38" height="108" />
                {[50, 82, 114].map((y) => (
                  <g key={y} strokeWidth="2.5">
                    <line x1="980" y1={y} x2="1018" y2={y + 28} />
                    <line x1="1018" y1={y} x2="980" y2={y + 28} />
                    <line x1="1180" y1={y} x2="1218" y2={y + 28} />
                    <line x1="1218" y1={y} x2="1180" y2={y + 28} />
                  </g>
                ))}
              </g>
              <g stroke="#c94a38" strokeWidth="5" fill="rgba(201,74,56,0.16)">
                <rect x="1018" y="102" width="162" height="36" />
                {[1018, 1050, 1082, 1114, 1146].map((x) => (
                  <polyline key={x} points={`${x},138 ${x + 16},102 ${x + 32},138`} fill="none" />
                ))}
              </g>
            </svg>
          ))}
        </div>

        {/* Coastal concrete canopy roof & pillars */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: '18%', height: 18, background: '#141d2e', borderBottom: '4px solid #f4c430', zIndex: 4 }} />
        {[12, 37, 63, 88].map((pct) => (
          <div key={pct} style={{ position: 'absolute', left: `${pct}%`, top: 'calc(18% + 18px)', bottom: '18vh', width: 10, transform: 'translateX(-50%)', background: '#121a2a', zIndex: 2 }}>
            <div style={{ position: 'absolute', top: 6, left: '50%', transform: 'translateX(-50%)', width: 42, height: 8, borderRadius: 4, background: '#ffe7b0', boxShadow: '0 8px 36px 14px rgba(255,214,130,0.38)' }} />
          </div>
        ))}

        {/* Upper Month Signboard (cleanly separated from the yellow Indian Railways station board!) */}
        <div
          className="station-month-sign"
          style={{
            position: 'absolute',
            left: '50%',
            top: 'calc(18% + 36px)',
            transform: 'translateX(-50%)',
            background: '#0e3c78',
            color: '#f4c430',
            border: '4px solid #f4c430',
            borderRadius: 6,
            padding: '8px 28px 6px',
            textAlign: 'center',
            boxShadow: '0 14px 32px rgba(0,0,0,0.52)',
            whiteSpace: 'nowrap',
            zIndex: 5,
          }}
        >
          <div className="font-mono" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em', color: '#f7efdc' }}>
            STOP 01 / 12 • 2026 RECAP
          </div>
          <div className="font-display" style={{ fontSize: 'clamp(22px, 3.8vw, 34px)', lineHeight: 1.04, letterSpacing: '0.07em' }}>
            JANUARY
          </div>
        </div>

        <StationAmbience2D month="JAN" />
        <IndianStationBoard city="Hyderabad" code="HYB" side="left" />

        {/* Coastal concrete platform floor & yellow safety stripe */}
        <div
          className="mob-platform-floor"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '18vh',
            minHeight: 112,
            background: 'linear-gradient(180deg, #273242 0%, #101624 100%)',
            borderTop: '5px solid #f5b82e',
            zIndex: 3,
          }}
        />
        <RailTrack2D className="mob-rail-track" bottom="max(102px, calc(18vh - 8px))" variant="platform" moving={trainSpeed >= 0.04} zIndex={4} />

        {/* Braking Vande Bharat Express */}
        <div
          ref={s4TrainWrapRef}
          className="mob-train-anchor"
          style={{
            position: 'absolute',
            left: 'calc(50% + min(52px, 4.5vw))',
            bottom: 'max(102px, calc(18vh - 14px))',
            width: 'min(820px, 92vw)',
            zIndex: 5,
            willChange: 'transform',
          }}
        >
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={doorsOpen} overheadWire overheadWireColor="rgba(16, 36, 52, 0.56)" />
        </div>

        {/* Minimalist passenger silhouettes stepping onto platform ONLY when fully halted */}
        {arrived && !departing && (
          <div className="mob-platform-crowd" style={{ position: 'absolute', left: 0, right: 0, bottom: 'max(106px, 18vh)', height: 66, zIndex: 6 }}>
            <PassengerSilhouettes mode="offboarding" />
          </div>
        )}
      </div>

      {/* Natural passing steel bridge girder PILLAR WIPE (transitions Shot 3 -> Shot 4 with ZERO black fade!) */}
      <div
        ref={pillarWipeRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          bottom: 0,
          left: 0,
          width: '44vw',
          opacity: 0,
          zIndex: 15,
          pointerEvents: 'none',
          background: 'linear-gradient(90deg, #0d222e 0%, #1c3f50 20%, #0a1a24 50%, #1e4254 80%, #0d222e 100%)',
          boxShadow: '0 0 40px rgba(0,0,0,0.65)',
          willChange: 'transform, opacity',
        }}
      >
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(180deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 4px, transparent 4px, transparent 48px)' }} />
      </div>

      {/* Lightweight Canvas FX (gulls, sea spray, morning dust motes) */}
      <canvas
        ref={fxCanvasRef}
        aria-hidden="true"
        style={{ position: 'fixed', inset: 0, zIndex: 10, width: '100%', height: '100%', pointerEvents: 'none' }}
      />
      {/* Post-Arrival Diegetic Ticket / Field Journal Card (ONLY after 0.8s calm beat at speed === 0!) */}
      <AnimatePresence>
        {showTicket && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 25,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center',
              padding: '0 12px max(10px, env(safe-area-inset-bottom))',
              pointerEvents: 'none',
            }}
          >
            <motion.form className="ticket-question-card"
              onSubmit={handleStamp}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 32 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              style={{
                pointerEvents: 'auto',
                position: 'relative',
                width: 'min(880px, 100%)',
                background: '#f4ead2',
                color: '#0e2444',
                border: '2.5px solid #0e2444',
                borderTop: '7px solid #0e3c78',
                borderRadius: 6,
                padding: '9px 14px 10px',
                boxShadow: '0 14px 40px rgba(0,0,0,0.65), inset 0 0 0 1.5px rgba(200,154,76,0.45)',
              }}
            >
              {/* Diegetic circular ink stamp watermark in corner */}
              <div
                aria-hidden="true"
                className="font-mono ticket-corner-stamp"
                style={{
                  position: 'absolute',
                  right: 12,
                  top: 6,
                  fontSize: 9,
                  fontWeight: 700,
                  letterSpacing: '0.14em',
                  color: 'rgba(201,51,38,0.65)',
                  border: '1.5px solid rgba(201,51,38,0.45)',
                  borderRadius: 999,
                  padding: '2px 8px',
                  transform: 'rotate(-4deg)',
                }}
              >
                HYB • JAN 2026
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-start',
                  alignItems: 'center',
                  gap: 14,
                  borderBottom: '1.5px dashed rgba(14,36,68,0.28)',
                  paddingBottom: 4,
                  marginBottom: 8,
                }}
              >
                <span className="font-mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', color: '#0e3c78' }}>
                  JANUARY STOP • HYDERABAD
                </span>
                <button
                  type="button"
                  onClick={handleStamp}
                  className="font-mono"
                  style={{ border: 0, background: 'none', color: 'rgba(14,36,68,0.55)', fontSize: 10.5, textDecoration: 'underline', cursor: 'pointer' }}
                >
                  SKIP
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 10 }}>
                <div style={{ flex: '1 1 240px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(136px, 1fr))', gap: 8 }}>
                  {station.prompts.map((p) => (
                    <label key={p.id} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 3 }}>
                      <span className="font-display" style={{ fontSize: 16.5, color: '#0e2444', letterSpacing: '0.03em' }}>
                        {p.question}
                      </span>
                      <input
                        type={p.input === 'number' ? 'number' : 'text'}
                        inputMode={p.input === 'number' ? 'numeric' : 'text'}
                        min={p.min}
                        max={p.max}
                        placeholder={p.placeholder ?? ''}
                        value={(passenger[p.key] as string | number | undefined) ?? ''}
                        onChange={(e) => {
                          if (p.input === 'number') {
                            if (e.target.value === '') {
                              setAnswer(p.key, undefined as never);
                            } else {
                              const n = parseFloat(e.target.value);
                              if (Number.isFinite(n)) setAnswer(p.key, n as never);
                            }
                          } else {
                            setAnswer(p.key, e.target.value as never);
                          }
                        }}
                        style={{
                          width: '100%',
                          height: 36,
                          padding: '0 10px',
                          borderRadius: 4,
                          border: '2px solid rgba(14,36,68,0.45)',
                          background: 'rgba(255,255,255,0.75)',
                          color: '#0e2444',
                          fontSize: 15.5,
                          fontWeight: 600,
                          fontFamily: 'var(--font-body)',
                          outline: 'none',
                        }}
                      />
                    </label>
                  ))}
                </div>

                <button
                  type="submit"
                  className="font-display"
                  style={{
                    flex: '0 0 auto',
                    height: 38,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '2px 20px 0',
                    borderRadius: 4,
                    border: '2px solid #0e2444',
                    background: '#0e3c78',
                    color: '#f4c430',
                    fontSize: 19,
                    letterSpacing: '0.08em',
                    cursor: 'pointer',
                  }}
                >
                  <Stamp size={16} color="#f4c430" /> STAMP &amp; DEPART
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
