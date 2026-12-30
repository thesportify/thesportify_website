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
  ProceduralCitySkyline,
  VolumetricClouds,
  WaterReflection,
} from '../scenes2d/EnvVFX2D';
import { PassengerSilhouettes } from '../scenes2d/PassengerSilhouettes';
import { BillboardParade, updateBillboardParade } from '../ui/BillboardMedia';
import { getLegSchedule } from '../data/monthGallery';
import { RailTrack2D } from '../scenes2d/RailTrack2D';
import { IndianStationBoard } from '../scenes2d/IndianStationBoard';
import { StationAmbience2D } from '../scenes2d/StationAmbience2D';

export interface Leg03MumbaiProps {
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

const SCHED = getLegSchedule('MAR');
const S1_END = SCHED.s1End;
const S2_END = SCHED.s2End;
const S3_END = SCHED.s3End;
const ARRIVE_END = SCHED.arriveEnd;
const TICKET_DELAY_MS = 800;

/**
 * Bespoke Leg 03: MARCH — Western Ghats → Mumbai (Coastal Skyline & Bandra–Worli Sea Link).
 * Atmosphere: Warm golden-amber coastal sunset melting into soft violet. Vibe: Fast, urban, energetic.
 */
export function Leg03Mumbai({ station, onSpeedChange, onComplete }: Leg03MumbaiProps) {
  const passenger = useJourneyStore((s) => s.passenger);
  const setAnswer = useJourneyStore((s) => s.setAnswer);

  const [trainSpeed, setTrainSpeed] = useState(0);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [showTicket, setShowTicket] = useState(false);
  const [departing, setDeparting] = useState(false);

  const s1Ref = useRef<HTMLDivElement>(null);
  const s1GhatsRef = useRef<HTMLDivElement>(null);
  const s1TrainRef = useRef<HTMLDivElement>(null);

  const s2Ref = useRef<HTMLDivElement>(null);
  const s2CityRef = useRef<HTMLDivElement>(null);
  const s2PolesRef = useRef<HTMLDivElement>(null);
  const s2BoardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const s3Ref = useRef<HTMLDivElement>(null);
  const s3SkylineRef = useRef<HTMLDivElement>(null);
  const s3TrainRef = useRef<HTMLDivElement>(null);
  const towerWipeRef = useRef<HTMLDivElement>(null);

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
    trainAudio.setWaterfall(0);
    trainAudio.setDesertWind(0);
    trainAudio.setOceanSurf(0.035);
    return () => {
      voiceEngine.cancel();
      trainAudio.setOceanSurf(0);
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
    const motes = Array.from({ length: 40 }, () => ({
      x: Math.random() * cw,
      y: Math.random() * ch,
      vx: -46 - Math.random() * 68,
      vy: -6 + Math.random() * 14,
      r: 1.5 + Math.random() * 2.5,
      a: 0.25 + Math.random() * 0.45,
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
        spd = easeInQuad(t / S1_END) * 0.88;
      } else if (t < S2_END) {
        spd = 0.88 + smoothstep(S1_END, 4.0, t) * 0.12;
      } else if (t < S3_END) {
        spd = 1.0 - smoothstep(S2_END, S3_END, t) * 0.06;
      } else if (t < ARRIVE_END) {
        spd = 0.94 * (1 - easeOutCubic((t - S3_END) / (ARRIVE_END - S3_END)));
      }

      distRef.current += spd * 285 * dt;
      const d = distRef.current;

      trainAudio.setSpeed(spd);
      trainAudio.setOceanSurf(t >= S2_END ? 0.095 : 0.03);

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
          voiceEngine.playClip(VOICE_CLIPS.mar, 'What is your favorite sport?');
        }, TICKET_DELAY_MS);
      }

      uiTick += dt;
      if (uiTick > 0.14) {
        uiTick = 0;
        const qSpd = spd < 0.015 ? 0 : spd < 0.4 ? 0.25 : 1;
        if (qSpd !== lastQSpd) { lastQSpd = qSpd; setTrainSpeed(qSpd); }
        const nextKmph = spd < 0.015 ? 0 : Math.round(spd * 150);
        if (nextKmph !== lastKmph) { lastKmph = nextKmph; onSpeedRef.current(nextKmph); }
      }

      // Shot 1: Descending the Ghats -> amber dusk opens wide
      if (s1Ref.current) {
        const s1v = 1 - smoothstep(S1_END - 0.3, S1_END + 0.25, t);
        s1Ref.current.style.opacity = s1v.toFixed(3);
        s1Ref.current.style.visibility = s1v <= 0.005 ? 'hidden' : 'visible';
      }
      if (s1GhatsRef.current) {
        s1GhatsRef.current.style.transform = `translate3d(${(-(d * 0.3) % 1600).toFixed(1)}px, ${(smoothstep(0, S1_END, t) * 24).toFixed(1)}px, 0)`;
      }
      if (s1TrainRef.current) {
        s1TrainRef.current.style.transform = `translate3d(calc(-54% + ${(smoothstep(0, S1_END, t) * 18).toFixed(2)}vw), 0, 0)`;
      }

      // Shot 2: Elevated suburban curve + flickering streetlights + 2 urban Recap Billboards
      const s2In = smoothstep(S1_END - 0.3, S1_END + 0.25, t);
      const s2Out = 1 - smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s2Ref.current) { const v = s2In * s2Out; s2Ref.current.style.opacity = v.toFixed(3); s2Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s2CityRef.current) s2CityRef.current.style.transform = `translate3d(${(-(d * 0.42) % 1600).toFixed(1)}px, 0, 0)`;
      if (s2PolesRef.current) s2PolesRef.current.style.transform = `translate3d(${(-(d * 1.2) % 360).toFixed(1)}px, 0, 0)`;
      updateBillboardParade(s2BoardRefs.current, t, SCHED);

      // Shot 3: Wide Waterfront Bandra–Worli Sea Link Sweep
      const s3In = smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s3Ref.current) { const v = t < S3_END - 0.04 ? s3In : 0; s3Ref.current.style.opacity = v.toFixed(3); s3Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s3SkylineRef.current) s3SkylineRef.current.style.transform = `translate3d(${(-(d * 0.16) % 1600).toFixed(1)}px, 0, 0)`;
      if (s3TrainRef.current) {
        const p = Math.max(0, Math.min(1, (t - S2_END) / 4.4));
        s3TrainRef.current.style.transform = `translate3d(${(-46 + p * 44).toFixed(2)}vw, 0, 0)`;
      }

      // Passing waterfront tower pillar wipe (15.48s – 16.08s)
      if (towerWipeRef.current) {
        if (t >= S3_END - 0.32 && t <= S3_END + 0.28) {
          const pw = (t - (S3_END - 0.32)) / 0.6;
          towerWipeRef.current.style.opacity = '1';
          towerWipeRef.current.style.transform = `translate3d(${(128 - pw * 256).toFixed(1)}vw, 0, 0)`;
        } else {
          towerWipeRef.current.style.opacity = '0';
        }
      }

      // Shot 4: Braking into MARCH — MUMBAI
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

      // Sunset amber dust motes
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, ch);
        for (const m of motes) {
          m.x += (m.vx - spd * 110) * dt;
          m.y += m.vy * dt;
          if (m.x < -20) m.x = cw + 20;
          if (m.y < -20) m.y = ch + 20;
          if (m.y > ch + 20) m.y = -20;
          ctx.fillStyle = `rgba(255, 206, 130, ${m.a.toFixed(3)})`;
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
    stationMusic.advanceTo(3);
    window.setTimeout(() => trainAudio.playHorn(), 260);
    departStartRef.current = performance.now();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2, width: '100%', height: '100dvh', overflow: 'hidden', background: '#1e1634' }}>
      {/* Shot 1: Descending Ghats into Warm Amber Sunset */}
      <div ref={s1Ref} style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #1d2c36 0%, #7d4543 52%, #f4ad66 90%, #1b1728 100%)', willChange: 'opacity' }}>
        <div ref={s1GhatsRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 340, display: 'flex', willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 340" preserveAspectRatio="none" style={{ width: 1600, height: 340, flexShrink: 0 }}>
              <path d="M0 340 L0 80 L280 150 L560 110 L920 230 L1280 265 L1600 80 V340 Z" fill="#2d3b38" opacity="0.82" />
              <g transform="translate(1060, 265)">
                <rect x="20" y="28" width="6" height="60" fill="#182220" />
                <rect x="96" y="28" width="6" height="60" fill="#182220" />
                <rect x="0" y="0" width="122" height="30" rx="4" fill="#164b3b" stroke="#f7f4eb" strokeWidth="2.5" />
                <text x="61" y="20" textAnchor="middle" fill="#f7f4eb" fontSize="13" style={{ fontFamily: 'var(--font-display)' }}>BENGALURU</text>
              </g>
            </svg>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #211c2b 0%, #0b0a14 100%)', borderTop: '4px solid #d49048' }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div ref={s1TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(920px, 116vw)', willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 2: Elevated Suburban Curve + Apartments + Streetlights + 2 Urban Recap Billboards */}
      <div ref={s2Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #24193f 0%, #9c403c 54%, #f9b66b 92%, #191326 100%)', willChange: 'opacity' }}>
        <div ref={s2CityRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 340, display: 'flex', zIndex: 1, willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 340" preserveAspectRatio="none" style={{ width: 1600, height: 340, flexShrink: 0 }}>
              <ProceduralCitySkyline
                seed={71 + dup * 13}
                width={1600}
                height={340}
                color="#201730"
                backColor="#352548"
                litColor="#ffd88a"
                accentColor="#ff8a34"
                rimColor="#ffc285"
              />
            </svg>
          ))}
        </div>

        {/* Passing suburban sodium streetlights (behind billboards & train so text & train stay razor-clean) */}
        <div ref={s2PolesRef} style={{ position: 'absolute', left: 0, bottom: '12vh', width: 'calc(100% + 720px)', height: '58vh', display: 'flex', zIndex: 2, pointerEvents: 'none', willChange: 'transform' }}>
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} style={{ width: 360, height: '100%', flexShrink: 0, position: 'relative' }}>
              <div style={{ position: 'absolute', left: 100, bottom: 0, width: 7, height: '86%', background: '#120d1d' }} />
              <div style={{ position: 'absolute', left: 82, top: '14%', width: 42, height: 8, borderRadius: 4, background: '#ffe4a8', boxShadow: '0 8px 36px 14px rgba(255,196,102,0.4)' }} />
            </div>
          ))}
        </div>

        {/* 2 UNIQUE Urban 2026 Recap Billboards (standing behind elevated viaduct) */}
        <BillboardParade
          month="MAR"
          schedule={SCHED}
          boardRefs={s2BoardRefs}
          firstBoard={{ tag: 'MARCH 2026 • TRIVIA ARENA', headline: 'QUIZ LEAGUE • SEASON 2', sub: 'Sportify Quiz League (SQL) Showdown' }}
          secondBoard={{ tag: 'MARCH 2026 • MILESTONE', headline: 'RECORDS BROKEN', sub: station.achievements[1] ?? 'Campus Track & Relay Records Broken' }}
          zIndex={3}
        />

        {/* Low side-upward tilted suburban elevated track (in front of billboard posts) */}
        <div style={{ position: 'absolute', left: '-4%', right: '-4%', bottom: '12vh', transform: 'rotate(-1.8deg)', zIndex: 4 }}>
          <div style={{ width: 'min(900px, 112vw)', margin: '0 auto' }}>
            <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
          </div>
          <RailTrack2D mode="inline" variant="bridge" moving={trainSpeed >= 0.04} zIndex={2} />
          <div style={{ height: 36, marginTop: -2, background: 'linear-gradient(180deg, #2a2238 0%, #100c1a 100%)', borderTop: '3px solid #ff944d' }} />
        </div>
      </div>

      {/* Shot 3: Wide Waterfront Bandra–Worli Sea Link Sweep */}
      <div ref={s3Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #251942 0%, #c0523c 50%, #f9b66b 68%, #34213b 69%, #160f24 100%)', willChange: 'opacity' }}>
        <VolumetricClouds palette="golden" opacity={0.6} speedSec={36} top="4%" height="28vh" />
        <GodRays originX="64%" originY="34%" color="rgba(255, 208, 130, 0.2)" angle={-18} opacity={0.82} zIndex={2} />
        <DistanceHaze color="rgba(249, 182, 107, 0.24)" bottom="22vh" height="24vh" zIndex={2} />
        <AOContactBand bottom="30vh" height="2.6vh" opacity={0.42} zIndex={3} />
        <AnamorphicFlare x="64%" y="44%" color="#ffb86c" width="min(600px, 78vw)" opacity={0.54} zIndex={3} />
        <div aria-hidden="true" style={{ position: 'absolute', left: '64%', top: '44%', width: 122, height: 122, borderRadius: '50%', transform: 'translate(-50%, -50%)', background: '#ffe9a6', boxShadow: '0 0 110px 46px rgba(255, 198, 108, 0.52)' }} />
        <div ref={s3SkylineRef} style={{ position: 'absolute', left: 0, bottom: '30vh', width: 4800, height: 'min(52vh, 480px)', display: 'flex', willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 340" preserveAspectRatio="xMidYMax slice" style={{ width: 1600, height: '100%', flexShrink: 0 }}>
              {/* Seamless curved Sea Link deck (matching horizontal tangents at x=0 and x=1600) */}
              <path d="M0 318 C280 318, 420 302, 700 302 C980 302, 1180 318, 1600 318" stroke="#22172c" strokeWidth="10" fill="none" />
              {/* Distant deck support piers */}
              {[180, 1180, 1420].map((px) => (
                <rect key={px} x={px - 5} y="316" width="10" height="24" fill="#1c1326" />
              ))}
              {/* Twin iconic cable-stayed fan pylons */}
              {[520, 880].map((px, idx) => {
                const topY = idx === 0 ? 52 : 94;
                return (
                  <g key={px}>
                    <path d={`M${px - 18} 336 L${px - 4} ${topY} L${px + 6} ${topY} L${px + 18} 336 Z`} fill="url(#pbr-concrete)" />
                    <path d={`M${px - 18} 336 L${px - 4} ${topY} L${px + 6} ${topY} L${px + 18} 336 Z`} fill="url(#pat-concrete-grain)" opacity="0.6" />
                    <line x1={px + 6} y1={topY} x2={px + 18} y2="336" stroke="#ffd2a0" strokeWidth="1.2" opacity="0.52" />
                    {Array.from({ length: 8 }, (_, k) => {
                      const span = 24 + k * 28;
                      const cy = topY + 12 + k * 18;
                      return (
                        <g key={k} stroke="#ffd2a6" strokeOpacity="0.62" strokeWidth="1.8">
                          <line x1={px - 2} y1={cy} x2={px - span} y2={306} />
                          <line x1={px + 2} y1={cy} x2={px + span} y2={306} />
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </svg>
          ))}
        </div>
        {/* Amber Arabian Sea sunset shimmer + wave-spectrum reflection */}
        <WaterReflection top="68.5%" height="14vh" tint="rgba(255, 206, 130, 0.36)" glintX="64%">
          <svg viewBox="0 0 1600 180" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
            <rect x="460" y="0" width="14" height="160" fill="#ffd294" opacity="0.28" />
            <rect x="920" y="0" width="12" height="130" fill="#ffd294" opacity="0.22" />
            <line x1="0" y1="8" x2="1600" y2="8" stroke="#ffbe80" strokeWidth="4" opacity="0.32" />
          </svg>
        </WaterReflection>
        {/* Coastal foreground embankment track + steel rails */}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #1f192d 0%, #0b0814 100%)', borderTop: '4px solid #d89b52' }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div ref={s3TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(720px, 94vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 4: Braking into MARCH — MUMBAI */}
      <div ref={s4Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #21173b 0%, #9b443e 54%, #f4b26b 86%, #1a1528 100%)', willChange: 'opacity' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: '18%', height: 18, background: '#161224', borderBottom: '4px solid #f4c430', zIndex: 4 }} />
        {[12, 37, 63, 88].map((pct) => (
          <div key={pct} style={{ position: 'absolute', left: `${pct}%`, top: 'calc(18% + 18px)', bottom: '18vh', width: 10, transform: 'translateX(-50%)', background: '#161124', zIndex: 2 }}>
            <div style={{ position: 'absolute', top: 6, left: '50%', transform: 'translateX(-50%)', width: 42, height: 8, borderRadius: 4, background: '#ffe4a6', boxShadow: '0 8px 36px 14px rgba(255,206,112,0.38)' }} />
          </div>
        ))}
        <div className="station-month-sign" style={{ position: 'absolute', left: '50%', top: 'calc(18% + 36px)', transform: 'translateX(-50%)', background: '#f4c430', color: '#141414', border: '4px solid #141414', borderRadius: 6, padding: '8px 28px 6px', textAlign: 'center', boxShadow: '0 14px 32px rgba(0,0,0,0.52)', whiteSpace: 'nowrap', zIndex: 5 }}>
          <div className="font-mono" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em' }}>STOP 03 / 12 • 2026 RECAP</div>
          <div className="font-display" style={{ fontSize: 'clamp(22px, 3.8vw, 34px)', lineHeight: 1.04, letterSpacing: '0.07em' }}>MARCH</div>
        </div>
        <StationAmbience2D month="MAR" />
        <IndianStationBoard city="Mumbai" code="BCT" side="left" />
        <div className="mob-platform-floor" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #251d36 0%, #0d0a16 100%)', borderTop: '5px solid #f5b82e', zIndex: 3 }} />
        <RailTrack2D className="mob-rail-track" bottom="max(102px, calc(18vh - 8px))" variant="platform" moving={trainSpeed >= 0.04} zIndex={4} />
        <div ref={s4TrainRef} className="mob-train-anchor" style={{ position: 'absolute', left: 'calc(50% + min(52px, 4.5vw))', bottom: 'max(102px, calc(18vh - 14px))', width: 'min(820px, 92vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={doorsOpen} overheadWire overheadWireColor="rgba(18, 14, 28, 0.56)" />
        </div>
        {arrived && !departing && (
          <div className="mob-platform-crowd" style={{ position: 'absolute', left: 0, right: 0, bottom: 'max(106px, 18vh)', height: 66, zIndex: 6 }}>
            <PassengerSilhouettes mode="offboarding" />
          </div>
        )}
      </div>

      {/* Waterfront tower pillar wipe (Shot 3 -> Shot 4) */}
      <div ref={towerWipeRef} aria-hidden="true" style={{ position: 'fixed', top: 0, bottom: 0, left: 0, width: '42vw', opacity: 0, zIndex: 15, pointerEvents: 'none', background: 'linear-gradient(90deg, #161024 0%, #2a1e3e 50%, #161024 100%)', willChange: 'transform, opacity' }} />

      <canvas ref={fxCanvasRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 10, width: '100%', height: '100%', pointerEvents: 'none' }} />

      {/* Post-Halt Ticket Card */}
      <AnimatePresence>
        {showTicket && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 25, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: '0 12px max(10px, env(safe-area-inset-bottom))', pointerEvents: 'none' }}>
            <motion.form className="ticket-question-card" onSubmit={handleStamp} initial={{ opacity: 0, y: 38 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }} style={{ pointerEvents: 'auto', position: 'relative', width: 'min(820px, 100%)', background: '#f5ead4', color: '#211638', border: '2.5px solid #211638', borderTop: '7px solid #d45a2b', borderRadius: 6, padding: '9px 14px 10px', boxShadow: '0 14px 40px rgba(0,0,0,0.65)' }}>
              <div aria-hidden="true" className="font-mono ticket-corner-stamp" style={{ position: 'absolute', right: 12, top: 6, fontSize: 9, fontWeight: 700, letterSpacing: '0.14em', color: 'rgba(196,64,42,0.72)', border: '1.5px solid rgba(196,64,42,0.45)', borderRadius: 999, padding: '2px 8px', transform: 'rotate(-3deg)' }}>BCT • MAR 2026</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, borderBottom: '1.5px dashed rgba(33,22,56,0.28)', paddingBottom: 4, marginBottom: 8 }}>
                <span className="font-mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', color: '#c4402a' }}>MARCH STOP • MUMBAI COAST</span>
                <button type="button" onClick={handleStamp} className="font-mono" style={{ border: 0, background: 'none', color: 'rgba(33,22,56,0.55)', fontSize: 10.5, textDecoration: 'underline', cursor: 'pointer' }}>SKIP</button>
              </div>
              {station.prompts.map((p) => (
                <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <label htmlFor={`leg03-${p.id}`} className="font-display" style={{ fontSize: 'clamp(14px, 3vw, 16.5px)', color: '#211638', lineHeight: 1.1 }}>{p.question}</label>
                  <div style={{ display: 'flex', flexWrap: 'nowrap', alignItems: 'center', gap: 8 }}>
                    <input id={`leg03-${p.id}`} type="text" maxLength={50} placeholder={p.placeholder ?? ''} value={(passenger[p.key] as string | undefined) ?? ''} onChange={(e) => setAnswer(p.key, e.target.value as never)} style={{ flex: '1 1 0', minWidth: 0, height: 36, padding: '0 10px', borderRadius: 4, border: '2px solid rgba(33,22,56,0.45)', background: 'rgba(255,255,255,0.75)', color: '#211638', fontSize: 15, fontWeight: 600, fontFamily: 'var(--font-body)', outline: 'none' }} />
                    <button type="submit" className="font-display" style={{ flexShrink: 0, height: 36, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px clamp(11px, 3vw, 20px) 0', borderRadius: 4, border: '2px solid #211638', background: '#211638', color: '#ffd282', fontSize: 'clamp(15px, 3.6vw, 19px)', letterSpacing: '0.07em', whiteSpace: 'nowrap', cursor: 'pointer' }}>
                      <Stamp size={15} color="#ffd282" /> STAMP &amp; DEPART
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
