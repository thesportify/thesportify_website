import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Stamp } from 'lucide-react';
import type { Gender } from '../types/journey';
import type { Station2DConfig } from '../types/scene2d';
import { useJourneyStore } from '../state/useJourneyStore';
import { trainAudio } from '../audio/TrainAudioEngine';
import { stationMusic } from '../audio/StationMusicEngine';
import { voiceEngine, VOICE_CLIPS } from '../audio/VoiceEngine';
import { VandeBharat2D } from '../scenes2d/VandeBharat2D';
import {
  AOContactBand,
  DistanceHaze,
  GodRays,
  MistRibbons,
  ProceduralJungle,
  VolumetricClouds,
} from '../scenes2d/EnvVFX2D';
import { PassengerSilhouettes } from '../scenes2d/PassengerSilhouettes';
import { BillboardParade, updateBillboardParade } from '../ui/BillboardMedia';
import { getLegSchedule } from '../data/monthGallery';
import { RailTrack2D } from '../scenes2d/RailTrack2D';
import { IndianStationBoard } from '../scenes2d/IndianStationBoard';
import { StationAmbience2D } from '../scenes2d/StationAmbience2D';

export interface Leg02DudhsagarProps {
  station: Station2DConfig;
  onSpeedChange: (kmph: number) => void;
  onComplete: () => void;
}

interface DropParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  a: number;
  kind: 'rain' | 'spray' | 'mist';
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

const SCHED = getLegSchedule('FEB');
const SHOT1_END = SCHED.s1End;
const SHOT2_END = SCHED.s2End;
const SHOT3_END = SCHED.s3End;
const ARRIVE_END = SCHED.arriveEnd;
const QUESTION_DELAY_MS = 800;

/**
 * Bespoke Leg 02: FEBRUARY — Pamban → Western Ghats / Dudhsagar Falls (Goa–Karnataka).
 * Pure 2D layered SVG + CSS + Framer Motion + lightweight Canvas FX (spray, drizzle, valley mist).
 * Vertical, lush, dramatic, enclosed ghats choreography (zero black cuts, zero repeating templates):
 * - Shot 1 (0.0–2.5s): Leaving coastal Pamban as dark-green Western Ghats hills rise steeply left
 * - Shot 2 (2.5–6.5s): Tilted ascending cliffside curve + bamboo/fern silhouettes + 2 weathered mountain-truss 2026 Recap Billboards + real stone mountain TUNNEL arch wipe!
 * - Shot 3 (6.5–10.5s): Dramatic high vertical Dudhsagar Waterfall reveal behind the arched stone viaduct bridge
 * - Shot 4 (10.5–13.5s): Mist bank sweep -> smooth braking into FEBRUARY — DUDHSAGAR stone-and-timber hill shelter (`speed === 0`)
 * - Post-halt (+0.8s calm beat): Diegetic emerald-slate & parchment Ticket Card (`gender`, `boardingYear`)
 */
export function Leg02Dudhsagar({ station, onSpeedChange, onComplete }: Leg02DudhsagarProps) {
  const passenger = useJourneyStore((s) => s.passenger);
  const setAnswer = useJourneyStore((s) => s.setAnswer);

  const [trainSpeed, setTrainSpeed] = useState(0);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [showTicket, setShowTicket] = useState(false);
  const [departing, setDeparting] = useState(false);

  const shot1Ref = useRef<HTMLDivElement>(null);
  const s1HillsRef = useRef<HTMLDivElement>(null);
  const s1TrainRef = useRef<HTMLDivElement>(null);

  const shot2Ref = useRef<HTMLDivElement>(null);
  const s2JungleRef = useRef<HTMLDivElement>(null);
  const s2FernsRef = useRef<HTMLDivElement>(null);
  const s2BoardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const tunnelWipeRef = useRef<HTMLDivElement>(null);
  const mistSwellRef = useRef<HTMLDivElement>(null);

  const shot3Ref = useRef<HTMLDivElement>(null);
  const s3TrainRef = useRef<HTMLDivElement>(null);

  const shot4Ref = useRef<HTMLDivElement>(null);
  const s4TrainRef = useRef<HTMLDivElement>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement>(null);

  const startRef = useRef(0);
  const distRef = useRef(0);
  const tunnelPlayedRef = useRef(false);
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
    trainAudio.setAmbient('monsoon');
    trainAudio.setOceanSurf(0.03);
    trainAudio.setWaterfall(0.04);
    return () => {
      voiceEngine.cancel();
      trainAudio.setWaterfall(0);
      trainAudio.setOceanSurf(0);
      if (ticketTimerRef.current !== null) window.clearTimeout(ticketTimerRef.current);
    };
  }, []);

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

    const drops: DropParticle[] = Array.from({ length: 72 }, (_, i) => {
      const kind: DropParticle['kind'] = i < 42 ? 'rain' : i < 62 ? 'spray' : 'mist';
      return {
        x: Math.random() * cw,
        y: Math.random() * ch,
        vx: kind === 'rain' ? -120 - Math.random() * 90 : kind === 'spray' ? -55 - Math.random() * 65 : -24 - Math.random() * 20,
        vy: kind === 'rain' ? 460 + Math.random() * 220 : kind === 'spray' ? 28 + Math.random() * 44 : -4 + Math.random() * 8,
        len: kind === 'rain' ? 14 + Math.random() * 14 : kind === 'spray' ? 2.5 + Math.random() * 3.5 : 44 + Math.random() * 38,
        a: kind === 'rain' ? 0.24 + Math.random() * 0.26 : kind === 'spray' ? 0.22 + Math.random() * 0.34 : 0.08 + Math.random() * 0.1,
        kind,
      };
    });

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

      // Authentic speed profile: accelerate -> climb cruise -> tunnel -> waterfall glide -> easeOutCubic halt
      let spd = 0;
      if (departingRef.current) {
        const du = Math.min(1, (now - departStartRef.current) / 1700);
        spd = easeInQuad(du) * 0.88;
      } else if (t < SHOT1_END) {
        spd = easeInQuad(t / SHOT1_END) * 0.82;
      } else if (t < SHOT2_END) {
        spd = 0.82 + smoothstep(SHOT1_END, 4.0, t) * 0.14;
      } else if (t < SHOT3_END) {
        spd = 0.96 - smoothstep(SHOT2_END, SHOT3_END, t) * 0.12;
      } else if (t < ARRIVE_END) {
        const u = (t - SHOT3_END) / (ARRIVE_END - SHOT3_END);
        spd = 0.84 * (1 - easeOutCubic(u));
      } else {
        spd = 0;
      }

      distRef.current += spd * 265 * dt;
      const d = distRef.current;

      trainAudio.setSpeed(spd);
      // Crossfade ocean -> waterfall & rainforest rain ambience
      trainAudio.setOceanSurf(Math.max(0.0001, (1 - smoothstep(0, 2.5, t)) * 0.06));
      const wfLevel =
        t >= SHOT2_END - 0.3 && t <= SHOT3_END + 0.4 ? 0.24 : t > SHOT3_END ? 0.13 : smoothstep(0.6, 3.0, t) * 0.09;
      trainAudio.setWaterfall(wfLevel);

      // Tunnel echo right as Shot 2 plunges into carved stone tunnel
      if (t >= SHOT2_END - 0.58 && !tunnelPlayedRef.current) {
        tunnelPlayedRef.current = true;
        trainAudio.playTunnelEcho();
      }
      // Air-brake hiss entering Shot 4
      if (t >= SHOT3_END + 0.05 && !brakePlayedRef.current) {
        brakePlayedRef.current = true;
        trainAudio.playAirBrake();
      }
      // Full halt (`speed === 0`) -> open doors + bell + chime -> 0.8s calm beat -> Ticket Card
      if (t >= ARRIVE_END && !arrivePlayedRef.current && !departingRef.current) {
        arrivePlayedRef.current = true;
        setArrived(true);
        setDoorsOpen(true);
        trainAudio.playStationBell();
        trainAudio.playDoorChime();
        ticketTimerRef.current = window.setTimeout(() => {
          setShowTicket(true);
          voiceEngine.playClip(
            VOICE_CLIPS.feb,
            'How do you identify? Choose male or female to board your athlete profile.',
          );
        }, QUESTION_DELAY_MS);
      }

      speedUiTick += dt;
      if (speedUiTick > 0.14) {
        speedUiTick = 0;
        const qSpd = spd < 0.015 ? 0 : spd < 0.4 ? 0.25 : 1;
        if (qSpd !== lastQSpd) { lastQSpd = qSpd; setTrainSpeed(qSpd); }
        const nextKmph = spd < 0.015 ? 0 : Math.round(spd * 130);
        if (nextKmph !== lastKmph) { lastKmph = nextKmph; onSpeedRef.current(nextKmph); }
      }

      // ==================== SHOT 1: COAST -> EMERALD FOOTHILLS (0.0 – 2.5s) ====================
      const s1Op = 1 - smoothstep(SHOT1_END - 0.3, SHOT1_END + 0.25, t);
      if (shot1Ref.current) {
        shot1Ref.current.style.opacity = s1Op.toFixed(3);
        shot1Ref.current.style.visibility = s1Op <= 0.005 ? 'hidden' : 'visible';
      }
      if (s1HillsRef.current) {
        const rise = smoothstep(0.2, SHOT1_END, t) * -28;
        s1HillsRef.current.style.transform = `translate3d(${(-(d * 0.28) % 1600).toFixed(1)}px, ${rise.toFixed(1)}px, 0)`;
      }
      if (s1TrainRef.current) {
        const tx = -4 + smoothstep(0, SHOT1_END, t) * 18;
        s1TrainRef.current.style.transform = `translate3d(calc(-50% + ${tx.toFixed(2)}vw), 0, 0)`;
      }

      // ==================== SHOT 2: TILTED CLIFFSIDE CURVE & FULL BILLBOARD LINE ====================
      const s2In = smoothstep(SHOT1_END - 0.3, SHOT1_END + 0.25, t);
      const s2Op = t < SHOT2_END - 0.05 ? s2In : 0;
      if (shot2Ref.current) {
        shot2Ref.current.style.opacity = s2Op.toFixed(3);
        shot2Ref.current.style.visibility = s2Op <= 0.005 ? 'hidden' : 'visible';
      }
      if (s2JungleRef.current) {
        s2JungleRef.current.style.transform = `translate3d(${(-(d * 0.34) % 1600).toFixed(1)}px, 0, 0)`;
      }
      if (s2FernsRef.current) {
        s2FernsRef.current.style.transform = `translate3d(${(-(d * 1.15) % 1600).toFixed(1)}px, 0, 0)`;
      }
      updateBillboardParade(s2BoardRefs.current, t, SCHED);

      // Carved stone mountain tunnel arch wipe -> zooms inward for natural 0.5s cover!
      if (tunnelWipeRef.current) {
        if (t >= SHOT2_END - 0.58 && t <= SHOT2_END + 0.22) {
          const pw = (t - (SHOT2_END - 0.58)) / 0.8;
          // Peaks solid rock darkness at pw = 0.52..0.72 then bursts out to waterfall!
          const op = pw < 0.38 ? pw / 0.38 : pw > 0.72 ? (1 - pw) / 0.28 : 1;
          const sc = 1 + (pw < 0.5 ? pw * 0.5 : (1 - pw) * 0.5);
          tunnelWipeRef.current.style.opacity = Math.max(0, Math.min(1, op)).toFixed(3);
          tunnelWipeRef.current.style.transform = `scale(${sc.toFixed(3)})`;
        } else {
          tunnelWipeRef.current.style.opacity = '0';
        }
      }

      // ==================== SHOT 3: VERTICAL DUDHSAGAR WATERFALL REVEAL ====================
      const s3Op = t >= SHOT2_END - 0.08 && t < SHOT3_END + 0.1 ? 1 : 0;
      if (shot3Ref.current) {
        const pullUp = smoothstep(SHOT2_END, SHOT3_END - 0.4, t) * 4;
        shot3Ref.current.style.opacity = s3Op.toFixed(3);
        shot3Ref.current.style.visibility = s3Op <= 0.005 ? 'hidden' : 'visible';
        shot3Ref.current.style.transform = `translate3d(0, ${(-pullUp).toFixed(2)}%, 0) scale(${(1.04 - pullUp * 0.01).toFixed(3)})`;
      }
      if (s3TrainRef.current) {
        const prog = Math.max(0, Math.min(1, (t - (SHOT2_END - 0.1)) / 4.5));
        const tx = -42 + prog * 36;
        s3TrainRef.current.style.transform = `translate3d(${tx.toFixed(2)}vw, 0, 0)`;
      }

      // Rolling white mist bank wipe bridging Shot 3 -> Shot 4 — zero black fade!
      if (mistSwellRef.current) {
        if (t >= SHOT3_END - 0.4 && t <= SHOT3_END + 0.35) {
          const mw = (t - (SHOT3_END - 0.4)) / 0.75;
          const op = mw < 0.45 ? mw / 0.45 : (1 - mw) / 0.55;
          mistSwellRef.current.style.opacity = Math.max(0, Math.min(0.95, op)).toFixed(3);
          mistSwellRef.current.style.transform = `translate3d(${(18 - mw * 36).toFixed(1)}%, 0, 0)`;
        } else {
          mistSwellRef.current.style.opacity = '0';
        }
      }

      // ==================== SHOT 4: BRAKING INTO FEBRUARY — BENGALURU ====================
      if (shot4Ref.current) {
        shot4Ref.current.style.opacity = t >= SHOT3_END - 0.05 ? '1' : '0';
        shot4Ref.current.style.visibility = t >= SHOT3_END - 0.05 ? 'visible' : 'hidden';
      }
      if (s4TrainRef.current) {
        let tx = 0;
        let dipY = 0;
        let dipRot = 0;
        if (departingRef.current) {
          const du = Math.min(1, (now - departStartRef.current) / 1700);
          tx = easeInQuad(du) * 125;
        } else if (t < ARRIVE_END) {
          const u = Math.max(0, Math.min(1, (t - SHOT3_END) / (ARRIVE_END - SHOT3_END)));
          tx = -76 * (1 - easeOutCubic(u));
          if (u > 0.86) {
            const p = (u - 0.86) / 0.14;
            dipY = Math.sin(p * Math.PI) * 3.8;
            dipRot = Math.sin(p * Math.PI) * 0.3;
          }
        }
        s4TrainRef.current.style.transform = `translate3d(calc(-50% + ${tx.toFixed(2)}vw), ${dipY.toFixed(2)}px, 0) rotate(${dipRot.toFixed(3)}deg)`;

        if (departingRef.current && now - departStartRef.current >= 1650) {
          cancelAnimationFrame(raf);
          onCompleteRef.current();
          return;
        }
      }

      // Lightweight Canvas FX: diagonal drizzle, waterfall spray, drifting valley mist
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, ch);

        const heavySpray = t >= SHOT2_END && t < SHOT3_END + 0.3;
        const rainActive = t >= 1.2;

        for (const p of drops) {
          p.x += (p.vx - spd * 80) * dt;
          p.y += p.vy * dt;
          if (p.x < -80) p.x = cw + 60;
          if (p.y > ch + 40) {
            p.y = -30;
            p.x = Math.random() * (cw + 160);
          }

          if (p.kind === 'rain' && rainActive) {
            ctx.strokeStyle = `rgba(210, 236, 232, ${(p.a * (heavySpray ? 0.9 : 0.72)).toFixed(3)})`;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - p.len * 0.36, p.y + p.len);
            ctx.stroke();
          } else if (p.kind === 'spray' && heavySpray) {
            ctx.fillStyle = `rgba(232, 252, 248, ${(p.a * 0.85).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.len, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === 'mist' && rainActive) {
            const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.len);
            g.addColorStop(0, `rgba(214, 240, 232, ${(p.a * (heavySpray ? 1.15 : 0.65)).toFixed(3)})`);
            g.addColorStop(1, 'rgba(214, 240, 232, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.len, 0, Math.PI * 2);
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
    stationMusic.advanceTo(2);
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
        background: '#102c28',
      }}
    >
      {/* ===================== SHOT 1: LEAVING THE COAST INTO EMERALD FOOTHILLS (0.0 – 2.5s) ===================== */}
      <div
        ref={shot1Ref}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, #10394d 0%, #246867 48%, #9bd3c8 86%, #133c36 100%)',
          willChange: 'opacity',
        }}
      >
        {/* Receding coastal Pamban sea on the far right horizon */}
        <div style={{ position: 'absolute', right: 0, bottom: '18vh', width: '48%', height: '24vh', background: 'linear-gradient(180deg, #1a88a8 0%, #0d4b63 100%)' }} />

        {/* Steep dark-green Western Ghats foothills sweeping upward from left */}
        <div
          ref={s1HillsRef}
          style={{ position: 'absolute', left: 0, bottom: '16vh', width: 4800, height: 380, display: 'flex', willChange: 'transform' }}
        >
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 380" preserveAspectRatio="none" style={{ width: 1600, height: 380, flexShrink: 0 }}>
              <path d="M0 380 L0 120 L240 60 L540 165 L820 110 L1140 245 L1420 210 L1600 120 V380 Z" fill="#17493c" opacity="0.88" />
              <path d="M0 380 L0 195 L300 140 L640 235 L980 205 L1320 290 L1600 195 V380 Z" fill="#0f3128" />
              {/* Small receding JANUARY — PAMBAN coastal marker grounded on twin posts */}
              <g transform="translate(1060, 290)">
                <rect x="18" y="30" width="6" height="90" fill="#0d2638" />
                <rect x="72" y="30" width="6" height="90" fill="#0d2638" />
                <rect x="0" y="0" width="96" height="32" rx="4" fill="#0e3c78" stroke="#f4c430" strokeWidth="3" />
                <text x="48" y="21" textAnchor="middle" fill="#f4c430" fontSize="11" style={{ fontFamily: 'var(--font-display)' }}>HYDERABAD</text>
              </g>
            </svg>
          ))}
        </div>

        {/* Ballast track + steel twin rails */}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #1b2826 0%, #091110 100%)', borderTop: '4px solid #6b7d78' }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />

        <div
          ref={s1TrainRef}
          style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(920px, 116vw)', willChange: 'transform' }}
        >
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* ===================== SHOT 2: TILTED ASCENDING CLIFFSIDE CURVE & 2 BILLBOARDS (2.5 – 6.5s) ===================== */}
      <div
        ref={shot2Ref}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0,
          background: 'linear-gradient(180deg, #0d2a26 0%, #1f5448 54%, #9cc4b4 94%, #0f2420 100%)',
          willChange: 'opacity',
          overflow: 'hidden',
        }}
      >
        {/* Layered emerald jungle slopes */}
        <div
          ref={s2JungleRef}
          style={{ position: 'absolute', left: 0, bottom: '12vh', width: 4800, height: 420, display: 'flex', willChange: 'transform' }}
        >
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 420" preserveAspectRatio="none" style={{ width: 1600, height: 420, flexShrink: 0 }}>
              <path d="M0 420 L0 140 Q260 65 560 150 T1180 120 T1600 140 V420 Z" fill="#174437" />
              <ProceduralJungle seed={23 + dup * 5} count={20} baseY={240} backColor="#154034" frontColor="#0c2620" rimColor="#72c2a6" />
              <path d="M0 420 L0 220 Q200 170 460 230 T980 210 T1600 220 V420 Z" fill="#0d2c24" />
            </svg>
          ))}
        </div>

        {/* Tilted ascending cliffside rock ledge + Vande Bharat climbing upward! */}
        <div
          style={{
            position: 'absolute',
            left: '-6%',
            right: '-6%',
            bottom: '18vh',
            transformOrigin: '50% 50%',
            transform: 'rotate(-3.6deg)',
            zIndex: 3,
          }}
        >
          <div style={{ position: 'relative', width: '100%' }}>
            <div style={{ width: 'min(860px, 108vw)', margin: '0 auto' }}>
              <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
            </div>
            {/* Steel twin rails & stone masonry retaining ledge directly under the ascending wheels */}
            <RailTrack2D mode="inline" variant="ballast" moving={trainSpeed >= 0.04} zIndex={2} />
            <div style={{ height: 38, marginTop: -2, background: 'linear-gradient(180deg, #2d3834 0%, #151c1a 100%)', borderTop: '3px solid #8c9690' }} />
          </div>
        </div>

        {/* Every FEB banner & poster displayed in one clean trackside line */}
        <BillboardParade
          month="FEB"
          schedule={SCHED}
          boardRefs={s2BoardRefs}
          firstBoard={{ tag: 'FEBRUARY 2026 • NIGHT PLAY', headline: 'GAME NIGHT', sub: 'Chess, FIFA, Scribble & Squad Battles' }}
          secondBoard={{ tag: 'FEBRUARY 2026 • BRACKETS', headline: 'INDOOR SHOWDOWNS', sub: station.achievements[1] ?? 'Badminton, Table Tennis & Chess Brackets' }}
        />

        {/* Whipping foreground bamboo & fern silhouettes */}
        <div
          ref={s2FernsRef}
          style={{ position: 'absolute', left: 0, bottom: 0, width: 4800, height: '38vh', display: 'flex', zIndex: 6, pointerEvents: 'none', willChange: 'transform' }}
        >
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 280" preserveAspectRatio="none" style={{ width: 1600, height: '100%', flexShrink: 0 }}>
              {[110, 480, 920, 1360].map((fx, i) => (
                <g key={fx} fill="#081714">
                  <path d={`M${fx} 280 Q${fx + (i % 2 ? 22 : -18)} 150 ${fx + 6} 20 L${fx + 18} 20 Q${fx + (i % 2 ? 32 : -8)} 150 ${fx + 16} 280 Z`} />
                  {[-48, -28, 28, 52].map((d) => (
                    <path key={d} d={`M${fx + 10} ${90 + Math.abs(d)} Q${fx + d} ${60 + Math.abs(d)} ${fx + d * 1.6} ${110 + Math.abs(d)}`} stroke="#081714" strokeWidth="10" fill="none" strokeLinecap="round" />
                  ))}
                </g>
              ))}
            </svg>
          ))}
        </div>
      </div>

      {/* ===================== SHOT 3: HIGH VERTICAL DUDHSAGAR WATERFALL REVEAL (6.5 – 10.5s) ===================== */}
      <div
        ref={shot3Ref}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0,
          background: 'linear-gradient(180deg, #0d2b26 0%, #245c4b 44%, #a8d4c4 100%)',
          transformOrigin: '50% 45%',
          willChange: 'transform, opacity',
        }}
      >
        {/* Atmospheric volumetric monsoon clouds, misty vapor ribbons & filtered canyon shafts */}
        <VolumetricClouds palette="monsoon" opacity={0.58} speedSec={30} top="0%" height="26vh" />
        <GodRays originX="50%" originY="0%" color="rgba(220, 250, 240, 0.14)" angle={-12} opacity={0.78} zIndex={2} />
        <MistRibbons color="rgba(220, 248, 240, 0.28)" bottom="0%" height="34vh" speedSec={20} />
        <DistanceHaze color="rgba(168, 212, 196, 0.26)" bottom="24vh" height="24vh" zIndex={2} />
        <AOContactBand bottom="14vh" height="4.2vh" opacity={0.44} zIndex={3} />
        <DistanceHaze color="rgba(182, 226, 212, 0.22)" bottom="38vh" height="20vh" zIndex={4} />
        {/* Sheer vertical dark-basalt Western Ghats canyon + towering 4-tier Dudhsagar Falls! */}
        <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}>
          <defs>
            <linearGradient id="leg02-falls" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="55%" stopColor="#e2f8f2" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#b8ece0" stopOpacity="0.78" />
            </linearGradient>
            <radialGradient id="leg02-plunge" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0%" stopColor="rgba(238,255,250,0.88)" />
              <stop offset="65%" stopColor="rgba(210,242,235,0.34)" />
              <stop offset="100%" stopColor="rgba(180,226,216,0)" />
            </radialGradient>
          </defs>

          {/* Towering sheer canyon walls filling entire vertical frame (PBR wet basalt + stone grain) */}
          <path d="M0 0 H590 L640 240 L610 520 L570 900 H0 Z" fill="url(#pbr-basalt)" />
          <path d="M0 0 H590 L640 240 L610 520 L570 900 H0 Z" fill="url(#pat-stone-grain)" opacity="0.55" />
          <path d="M590 0 L640 240 L610 520 L570 900" fill="none" stroke="#9cd8c6" strokeWidth="2.2" opacity="0.34" />
          <path d="M1600 0 H1020 L970 250 L995 540 L1050 900 H1600 Z" fill="url(#pbr-basalt)" />
          <path d="M1600 0 H1020 L970 250 L995 540 L1050 900 H1600 Z" fill="url(#pat-stone-grain)" opacity="0.55" />
          <path d="M1020 0 L970 250 L995 540 L1050 900" fill="none" stroke="#9cd8c6" strokeWidth="2.2" opacity="0.3" />
          {/* Dark basalt ledge shelves flanking waterfall */}
          <path d="M0 180 L560 220 L590 360 L0 390 Z" fill="#1e3c34" opacity="0.65" />
          <path d="M1600 160 L1040 210 L1000 370 L1600 410 Z" fill="#1a342e" opacity="0.65" />

          {/* Roaring 4-tier cascading Dudhsagar white waterfall plunging top -> bottom! */}
          <path
            d="M668 0 C684 140 652 260 662 410 C676 560 632 720 638 900 L962 900 C954 715 928 560 916 408 C904 260 892 140 882 0 Z"
            fill="url(#leg02-falls)"
          />
          {/* Animated falling white water ribbons tucked cleanly inside cliff cascade banks */}
          {[694, 728, 762, 796, 830, 862, 886].map((x, i) => (
            <line
              key={x}
              x1={x}
              y1="0"
              x2={x + (i - 3) * 5}
              y2="900"
              stroke="#ffffff"
              strokeWidth={i % 2 === 0 ? 11 : 6}
              strokeDasharray="68 42"
              opacity={0.72 + (i % 3) * 0.1}
              style={{ animation: `waterfallFlow ${0.85 + i * 0.12}s linear infinite` }}
            />
          ))}
          {/* Churning mist plunge pool cloud at base of falls */}
          <ellipse cx="800" cy="830" rx="440" ry="135" fill="url(#leg02-plunge)" />

          {/* Iconic arched stone masonry Dudhsagar viaduct bridge with piers anchored deeply into canyon floor! */}
          <rect x="0" y="546" width="1600" height="26" fill="#1b2a26" />
          <rect x="0" y="546" width="1600" height="26" fill="url(#pat-stone-grain)" opacity="0.6" />
          <line x1="0" y1="546.8" x2="1600" y2="546.8" stroke="#b8e6d8" strokeWidth="1.4" opacity="0.45" />
          {Array.from({ length: 18 }, (_, i) => {
            const ax = i * 94 - 16;
            return (
              <g key={i}>
                <path
                  d={`M${ax} 572 H${ax + 94} V900 H${ax + 76} V638 A29 29 0 0 0 ${ax + 18} 638 V900 H${ax} Z`}
                  fill="#1e302c"
                />
                <path
                  d={`M${ax} 572 H${ax + 94} V900 H${ax + 76} V638 A29 29 0 0 0 ${ax + 18} 638 V900 H${ax} Z`}
                  fill="url(#pat-stone-grain)"
                  opacity="0.42"
                />
              </g>
            );
          })}
        </svg>

        {/* Steel viaduct rail flush under train bogies */}
        <RailTrack2D bottom="39.1vh" variant="bridge" moving={trainSpeed >= 0.04} zIndex={4} />
        {/* Sleek scaled Vande Bharat Express gliding across the masonry bridge deck */}
        <div
          ref={s3TrainRef}
          style={{
            position: 'absolute',
            left: '50%',
            bottom: '39vh',
            width: 'min(540px, 82vw)',
            zIndex: 5,
            willChange: 'transform',
          }}
        >
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* ===================== SHOT 4: BRAKING INTO FEBRUARY — DUDHSAGAR PLATFORM (10.5 – 13.5s) ===================== */}
      <div
        ref={shot4Ref}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0,
          background: 'linear-gradient(180deg, #102c28 0%, #245748 48%, #9cc4b4 86%, #142622 100%)',
          willChange: 'opacity',
        }}
      >
        {/* Distant misty waterfall tucked organically behind ridge line */}
        <svg viewBox="0 0 1600 460" preserveAspectRatio="xMidYMax slice" style={{ position: 'absolute', left: 0, right: 0, bottom: '18vh', width: '100%', height: '62vh', opacity: 0.65 }}>
          <path d="M0 460 L0 120 L380 80 L680 140 L940 120 L1080 128 Q1135 122 1190 126 L1320 70 L1600 110 V460 Z" fill="#173830" />
          <path d="M1082 126 C1086 210 1058 320 1052 460 H1214 C1208 320 1194 210 1188 126 Q1135 122 1082 126 Z" fill="rgba(225,250,244,0.68)" />
          {[1098, 1134, 1168].map((x, i) => (
            <line key={x} x1={x} y1="128" x2={x} y2="460" stroke="#fff" strokeWidth="6" strokeDasharray="34 26" style={{ animation: `waterfallFlow ${1.1 + i * 0.14}s linear infinite` }} />
          ))}
          <ellipse cx="1132" cy="456" rx="140" ry="26" fill="rgba(224,250,244,0.55)" />
        </svg>

        {/* Stone-and-timber hill-station shelter roof & beams */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: '18%', height: 22, background: 'linear-gradient(180deg, #3c2f26 0%, #1d1612 100%)', borderBottom: '4px solid #75b899', zIndex: 4 }} />
        {[12, 37, 63, 88].map((pct) => (
          <div key={pct} style={{ position: 'absolute', left: `${pct}%`, top: 'calc(18% + 22px)', bottom: '18vh', width: 12, transform: 'translateX(-50%)', background: 'linear-gradient(90deg, #211812, #4d3829, #211812)', zIndex: 2 }}>
            <div style={{ position: 'absolute', top: 6, left: '50%', transform: 'translateX(-50%)', width: 42, height: 8, borderRadius: 4, background: '#ffe4a8', boxShadow: '0 8px 36px 14px rgba(255,212,128,0.36)' }} />
          </div>
        ))}

        {/* Upper Month Signboard (separate from yellow Indian Railways board!) */}
        <div
          className="station-month-sign"
          style={{
            position: 'absolute',
            left: '50%',
            top: 'calc(18% + 40px)',
            transform: 'translateX(-50%)',
            background: '#164b3b',
            color: '#f7f4eb',
            border: '4px solid #f7f4eb',
            borderRadius: 6,
            padding: '8px 28px 6px',
            textAlign: 'center',
            boxShadow: '0 14px 32px rgba(0,0,0,0.52)',
            whiteSpace: 'nowrap',
            zIndex: 5,
          }}
        >
          <div className="font-mono" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em', color: '#a8e0c7' }}>
            STOP 02 / 12 • 2026 RECAP
          </div>
          <div className="font-display" style={{ fontSize: 'clamp(22px, 3.8vw, 34px)', lineHeight: 1.04, letterSpacing: '0.07em' }}>
            FEBRUARY
          </div>
        </div>

        <StationAmbience2D month="FEB" />
        <IndianStationBoard city="Bengaluru" code="SBC" side="right" />

        {/* Wet dark stone platform floor */}
        <div
          className="mob-platform-floor"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '18vh',
            minHeight: 112,
            background: 'linear-gradient(180deg, #24302c 0%, #0d1412 100%)',
            borderTop: '5px solid #f5b82e',
            zIndex: 3,
          }}
        />
        <RailTrack2D className="mob-rail-track" bottom="max(102px, calc(18vh - 8px))" variant="platform" moving={trainSpeed >= 0.04} zIndex={4} />

        {/* Braking Vande Bharat Express */}
        <div
          ref={s4TrainRef}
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
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={doorsOpen} overheadWire overheadWireColor="rgba(16, 36, 28, 0.56)" />
        </div>

        {arrived && !departing && (
          <div className="mob-platform-crowd" style={{ position: 'absolute', left: 0, right: 0, bottom: 'max(106px, 18vh)', height: 66, zIndex: 6 }}>
            <PassengerSilhouettes mode="offboarding" />
          </div>
        )}
      </div>

      {/* Real Carved Stone Mountain Tunnel Arch Wipe (Shot 2 -> Shot 3) */}
      <div
        ref={tunnelWipeRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          opacity: 0,
          zIndex: 16,
          pointerEvents: 'none',
          background: 'radial-gradient(ellipse 38% 58% at 50% 56%, rgba(8,14,12,0.72) 0%, #060908 62%, #131c19 100%)',
          willChange: 'transform, opacity',
        }}
      >
        <svg viewBox="0 0 1600 900" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
          <path d="M0 0 H1600 V900 H1120 V490 A320 320 0 0 0 480 490 V900 H0 Z" fill="#090d0c" />
          <path d="M470 900 V490 A330 330 0 0 1 1130 490 V900" fill="none" stroke="#2d3834" strokeWidth="26" />
        </svg>
      </div>

      {/* Rolling White Waterfall Mist Swell Wipe (Shot 3 -> Shot 4) */}
      <div
        ref={mistSwellRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: '-10%',
          opacity: 0,
          zIndex: 16,
          pointerEvents: 'none',
          background: 'radial-gradient(ellipse at 50% 52%, rgba(232,250,245,0.96) 0%, rgba(196,232,222,0.88) 55%, rgba(140,188,176,0.4) 100%)',
          willChange: 'transform, opacity',
        }}
      />

      {/* Lightweight Canvas FX (rain drizzle, waterfall spray, valley mist) */}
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
              initial={{ opacity: 0, y: 38, rotate: 0.5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 32 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              style={{
                pointerEvents: 'auto',
                position: 'relative',
                width: 'min(900px, 100%)',
                background: '#f2ebda',
                color: '#142f28',
                border: '2.5px solid #142f28',
                borderTop: '7px solid #164b3b',
                borderRadius: 6,
                padding: '9px 14px 10px',
                boxShadow: '0 14px 40px rgba(0,0,0,0.65), inset 0 0 0 1.5px rgba(117,184,153,0.45)',
              }}
            >
              {/* Subtle misted corner stamp */}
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
                  color: 'rgba(22,75,59,0.72)',
                  border: '1.5px solid rgba(22,75,59,0.45)',
                  borderRadius: 999,
                  padding: '2px 8px',
                  transform: 'rotate(3deg)',
                }}
              >
                SBC • FEB 2026
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  borderBottom: '1.5px dashed rgba(20,47,40,0.28)',
                  paddingBottom: 4,
                  marginBottom: 8,
                }}
              >
                <span className="font-mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', color: '#164b3b' }}>
                  FEBRUARY STOP • BENGALURU
                </span>
                <button
                  type="button"
                  onClick={handleStamp}
                  className="font-mono"
                  style={{ border: 0, background: 'none', color: 'rgba(20,47,40,0.55)', fontSize: 10.5, textDecoration: 'underline', cursor: 'pointer' }}
                >
                  SKIP
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 10 }}>
                <div style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {station.prompts.map((p) => (
                    <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <span className="font-display" style={{ fontSize: 16.5, color: '#142f28', letterSpacing: '0.03em' }}>
                        {p.question}
                      </span>
                      <div style={{ display: 'flex', flexWrap: 'nowrap', gap: 8 }}>
                        {(p.options ?? ['female', 'male']).map((opt) => {
                          const active = passenger[p.key] === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                trainAudio.playTicketPunch();
                                setAnswer(p.key, opt as Gender);
                              }}
                              style={{
                                flex: '1 1 0',
                                padding: '6px 18px',
                                height: 38,
                                borderRadius: 4,
                                border: '2px solid #142f28',
                                background: active ? '#164b3b' : 'rgba(255,255,255,0.72)',
                                color: active ? '#f7f4eb' : '#142f28',
                                fontSize: 14,
                                fontWeight: 700,
                                textTransform: 'capitalize',
                                whiteSpace: 'nowrap',
                                cursor: 'pointer',
                              }}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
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
                    border: '2px solid #142f28',
                    background: '#164b3b',
                    color: '#f2ebda',
                    fontSize: 19,
                    letterSpacing: '0.08em',
                    cursor: 'pointer',
                  }}
                >
                  <Stamp size={16} color="#a8e0c7" /> STAMP &amp; DEPART
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
