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

export interface Leg11KolkataProps {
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

const SCHED = getLegSchedule('NOV');
const S1_END = SCHED.s1End;
const S2_END = SCHED.s2End;
const S3_END = SCHED.s3End;
const ARRIVE_END = SCHED.arriveEnd;
const TICKET_DELAY_MS = 800;

function getLowRatingRoastClip(rating: number): string {
  if (rating < 25) return VOICE_CLIPS.novRoast1;
  if (rating < 50) return VOICE_CLIPS.novRoast2;
  if (rating < 70) return VOICE_CLIPS.novRoast3;
  return VOICE_CLIPS.novRoast4;
}

function getLowRatingRoast(rating: number): string {
  if (rating < 25) {
    return `${rating}/100?! WHOA — call the sports doctor! Are you rating your Wi-Fi or Sportify? Give us a better rating, champion!`;
  }
  if (rating < 50) {
    return `${rating}/100?! Ouch, right in the trophy cabinet! Did the referee miss a foul? Slide it up to 85+ before the coach sees!`;
  }
  if (rating < 70) {
    return `Brooo ${rating}/100?! Even the umpire wants a VAR review! Come on, show Sportify some love — push it past 85!`;
  }
  return `Wait… only ${rating}/100?! Did our badminton net offend you? Give us a better rating — at least 85+!`;
}

/**
 * Bespoke Leg 11: NOVEMBER — Northeast → Kolkata (Howrah Bridge Golden Hour).
 * Atmosphere: Warm golden-ochre river haze, crisp cantilever steel arch silhouette.
 */
export function Leg11Kolkata({ station, onSpeedChange, onComplete }: Leg11KolkataProps) {
  const passenger = useJourneyStore((s) => s.passenger);
  const setAnswer = useJourneyStore((s) => s.setAnswer);

  const [trainSpeed, setTrainSpeed] = useState(0);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [showTicket, setShowTicket] = useState(false);
  const [departing, setDeparting] = useState(false);
  const [roastCount, setRoastCount] = useState(0);
  const [roastText, setRoastText] = useState('');

  const s1Ref = useRef<HTMLDivElement>(null);
  const s1DeltaRef = useRef<HTMLDivElement>(null);
  const s1TrainRef = useRef<HTMLDivElement>(null);

  const s2Ref = useRef<HTMLDivElement>(null);
  const s2CityRef = useRef<HTMLDivElement>(null);
  const s2BoardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const s3Ref = useRef<HTMLDivElement>(null);
  const s3TrainRef = useRef<HTMLDivElement>(null);
  const girderWipeRef = useRef<HTMLDivElement>(null);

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
    trainAudio.setDesertWind(0);
    trainAudio.setAlpineWind(0);
    trainAudio.setRiverNight(0.05);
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
    const dust = Array.from({ length: 36 }, () => ({
      x: Math.random() * cw,
      y: Math.random() * ch,
      r: 1.5 + Math.random() * 2.4,
      vx: -34 - Math.random() * 52,
      vy: -6 + Math.random() * 14,
      a: 0.25 + Math.random() * 0.42,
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
            VOICE_CLIPS.nov,
            'Last stop before home! Rate your Sportify year from one to one hundred.',
          );
        }, TICKET_DELAY_MS);
      }

      uiTick += dt;
      if (uiTick > 0.14) {
        uiTick = 0;
        const qSpd = spd < 0.015 ? 0 : spd < 0.4 ? 0.25 : 1;
        if (qSpd !== lastQSpd) { lastQSpd = qSpd; setTrainSpeed(qSpd); }
        const nextKmph = spd < 0.015 ? 0 : Math.round(spd * 146);
        if (nextKmph !== lastKmph) { lastKmph = nextKmph; onSpeedRef.current(nextKmph); }
      }

      // Shot 1: Silver mist warming into golden river deltas
      if (s1Ref.current) { const v = 1 - smoothstep(S1_END - 0.3, S1_END + 0.25, t); s1Ref.current.style.opacity = v.toFixed(3); s1Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s1DeltaRef.current) s1DeltaRef.current.style.transform = `translate3d(${(-(d * 0.28) % 1600).toFixed(1)}px, 0, 0)`;
      if (s1TrainRef.current) s1TrainRef.current.style.transform = `translate3d(calc(-54% + ${(smoothstep(0, S1_END, t) * 16).toFixed(2)}vw), 0, 0)`;

      // Shot 2: Historic urban approach + 2 classic dark-iron Recap Billboards
      const s2In = smoothstep(S1_END - 0.3, S1_END + 0.25, t);
      const s2Out = 1 - smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s2Ref.current) { const v = s2In * s2Out; s2Ref.current.style.opacity = v.toFixed(3); s2Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s2CityRef.current) s2CityRef.current.style.transform = `translate3d(${(-(d * 0.4) % 1600).toFixed(1)}px, 0, 0)`;
      updateBillboardParade(s2BoardRefs.current, t, SCHED);

      // Shot 3: Sweeping Hooghly Riverfront Howrah Bridge Cantilever Hero Shot
      const s3In = smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s3Ref.current) { const v = t < S3_END + 0.02 ? s3In : 0; s3Ref.current.style.opacity = v.toFixed(3); s3Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s3TrainRef.current) {
        const p = Math.max(0, Math.min(1, (t - S2_END) / 4.4));
        s3TrainRef.current.style.transform = `translate3d(${(-42 + p * 40).toFixed(2)}vw, 0, 0)`;
      }

      // Passing steel girder wipe (15.48s – 16.08s)
      if (girderWipeRef.current) {
        if (t >= S3_END - 0.32 && t <= S3_END + 0.28) {
          const pw = (t - (S3_END - 0.32)) / 0.6;
          girderWipeRef.current.style.opacity = '1';
          girderWipeRef.current.style.transform = `translate3d(${(128 - pw * 256).toFixed(1)}vw, 0, 0)`;
        } else {
          girderWipeRef.current.style.opacity = '0';
        }
      }

      // Shot 4: Braking into NOVEMBER — KOLKATA historic platform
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

      // Golden river haze dust motes
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, ch);
        for (const m of dust) {
          m.x += (m.vx - spd * 85) * dt;
          m.y += m.vy * dt;
          if (m.x < -16) m.x = cw + 16;
          if (m.y < -16) m.y = ch + 16;
          if (m.y > ch + 16) m.y = -16;
          ctx.fillStyle = `rgba(255, 224, 150, ${m.a.toFixed(3)})`;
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

  const departNow = () => {
    if (departingRef.current) return;
    voiceEngine.cancel();
    departingRef.current = true;
    setDeparting(true);
    setShowTicket(false);
    setDoorsOpen(false);
    trainAudio.playTicketPunch();
    trainAudio.playDoorChime();
    stationMusic.advanceTo(11);
    window.setTimeout(() => trainAudio.playHorn(), 260);
    departStartRef.current = performance.now();
  };

  const handleStamp = (e: React.FormEvent) => {
    e.preventDefault();
    const currentRating = Number(passenger.rating ?? 88);
    if (currentRating < 85) {
      const msg = getLowRatingRoast(currentRating);
      setRoastCount((c) => c + 1);
      setRoastText(msg);
      trainAudio.playTicketPunch();
      voiceEngine.playClip(getLowRatingRoastClip(currentRating), msg, { rate: 1.02, pitch: 1.08 });
      return;
    }
    departNow();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2, width: '100%', height: '100dvh', overflow: 'hidden', background: '#3a201b' }}>
      {/* Shot 1: Mist warming into golden eastern delta haze */}
      <div ref={s1Ref} style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #2a1830 0%, #9f5228 52%, #f4c472 88%, #2e1b14 100%)', willChange: 'opacity' }}>
        <div ref={s1DeltaRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 260, display: 'flex', willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 260" preserveAspectRatio="none" style={{ width: 1600, height: 260, flexShrink: 0 }}>
              <path d="M0 198 C280 166, 620 220, 960 184 C1260 156, 1440 212, 1600 198 V260 H0 Z" fill="#5e3422" />
            </svg>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #3b2318 0%, #160c08 100%)', borderTop: '4px solid #f0c06c', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div ref={s1TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(920px, 116vw)', zIndex: 4, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 2: Historic Kolkata heritage skyline + 2 dark-iron Recap Billboards */}
      <div ref={s2Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #2d192e 0%, #ad5628 52%, #f7cb78 88%, #341d15 100%)', willChange: 'opacity' }}>
        <div ref={s2CityRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 280, display: 'flex', zIndex: 1, willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 280" preserveAspectRatio="none" style={{ width: 1600, height: 280, flexShrink: 0 }}>
              <ProceduralCitySkyline
                seed={113 + dup * 19}
                width={1600}
                height={280}
                color="#2c1914"
                backColor="#4a281c"
                litColor="#ffd98a"
                accentColor="#ff944d"
                rimColor="#f7cb78"
              />
            </svg>
          ))}
        </div>

        {/* 2 UNIQUE Cast-Iron 2026 Recap Billboards (standing behind track) */}
        <BillboardParade
          month="NOV"
          schedule={SCHED}
          boardRefs={s2BoardRefs}
          firstBoard={{ tag: 'NOVEMBER 2026 • GRAND FINALS', headline: 'CHAMPIONSHIP EDITION', sub: 'Grand Finals • Stories Written Forever' }}
          secondBoard={{ tag: 'NOVEMBER 2026 • TROPHY MONTH', headline: 'CHAMPIONS CROWNED', sub: station.achievements[1] ?? 'Stories Written Forever' }}
        />

        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #3b2318 0%, #150b07 100%)', borderTop: '4px solid #f0be6a', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(840px, 108vw)', transform: 'translate3d(-50%, 0, 0)', zIndex: 4 }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 3: Sweeping Howrah Bridge Cantilever Steel Arch over Hooghly River */}
      <div ref={s3Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #2a1830 0%, #a8532a 48%, #f5c573 66%, #4a2a1e 67%, #1e1210 100%)', willChange: 'opacity' }}>
        <VolumetricClouds palette="golden" opacity={0.58} speedSec={38} top="3%" height="26vh" />
        <GodRays originX="56%" originY="34%" color="rgba(255, 224, 142, 0.2)" angle={-14} opacity={0.82} zIndex={2} />
        <DistanceHaze color="rgba(245, 197, 115, 0.26)" bottom="20vh" height="24vh" zIndex={2} />
        <AOContactBand bottom="30vh" height="3vh" opacity={0.46} zIndex={3} />
        <AnamorphicFlare x="56%" y="42%" color="#ffc86e" width="min(600px, 78vw)" opacity={0.52} zIndex={3} />
        <div aria-hidden="true" style={{ position: 'absolute', left: '56%', top: '42%', width: 146, height: 146, borderRadius: '50%', transform: 'translate(-50%, -50%)', background: '#ffeaa8', boxShadow: '0 0 130px 56px rgba(255, 212, 128, 0.56)' }} />
        {/* Iconic soaring Howrah Bridge cantilever truss silhouette (riveted steel PBR) */}
        <svg viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" style={{ position: 'absolute', left: 0, right: 0, bottom: '32vh', width: '100%', height: '66vh', zIndex: 3 }}>
          <g stroke="url(#pbr-steel-warm)" fill="none">
            {/* Horizontal deck */}
            <rect x="0" y="346" width="1600" height="18" fill="#291512" stroke="none" />
            <rect x="0" y="346" width="1600" height="18" fill="url(#pat-steel-rivet)" stroke="none" opacity="0.45" />
            {/* Twin towering steel anchor pylons */}
            <rect x="330" y="88" width="22" height="292" fill="#291512" stroke="none" />
            <rect x="330" y="88" width="22" height="292" fill="url(#pat-steel-rivet)" stroke="none" opacity="0.5" />
            <rect x="1248" y="88" width="22" height="292" fill="#291512" stroke="none" />
            <rect x="1248" y="88" width="22" height="292" fill="url(#pat-steel-rivet)" stroke="none" opacity="0.5" />
            {/* Iconic swooping double cantilever top chord + golden rim edge */}
            <path d="M0 346 L341 92 Q800 228 1259 92 L1600 346" stroke="#291512" strokeWidth="14" />
            <path d="M0 344 L341 90 Q800 226 1259 90 L1600 344" stroke="#ffd288" strokeWidth="1.4" opacity="0.45" />
            {/* Inner steel arch chords */}
            <path d="M352 146 Q800 258 1248 146" stroke="#3c221c" strokeWidth="6" />
            {/* Vertical hangers & diagonal truss bracing */}
            {[110, 220, 440, 560, 680, 800, 920, 1040, 1160, 1380, 1490].map((x) => {
              let topY = 346;
              if (x < 341) topY = 346 - (x / 341) * (346 - 92);
              else if (x > 1259) topY = 92 + ((x - 1259) / (1600 - 1259)) * (346 - 92);
              else {
                const u = (x - 341) / (1259 - 341);
                topY = (1 - u) * (1 - u) * 92 + 2 * (1 - u) * u * 228 + u * u * 92;
              }
              return (
                <g key={x} stroke="#291512">
                  <line x1={x} y1={topY} x2={x} y2="348" strokeWidth="4.5" />
                  {x < 1490 && x !== 330 && <line x1={x} y1={topY} x2={x + 110} y2="348" strokeWidth="2.5" strokeOpacity="0.82" />}
                </g>
              );
            })}
          </g>
        </svg>
        {/* Hooghly river golden shimmer + mirrored cantilever piers */}
        <WaterReflection top="67%" height="15vh" tint="rgba(255, 222, 138, 0.36)" glintX="56%">
          <svg viewBox="0 0 1600 180" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
            <rect x="330" y="0" width="22" height="140" fill="#ffd288" opacity="0.24" />
            <rect x="1248" y="0" width="22" height="140" fill="#ffd288" opacity="0.24" />
            <path d="M0 10 L341 120 Q800 50 1259 120 L1600 10" stroke="#ffd288" strokeWidth="4" fill="none" opacity="0.28" />
          </svg>
        </WaterReflection>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #331e16 0%, #140a07 100%)', borderTop: '4px solid #f0c06c', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={4} />
        <div ref={s3TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(660px, 92vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 4: Braking into NOVEMBER — KOLKATA historic platform */}
      <div ref={s4Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #2b1930 0%, #a8542a 52%, #f4c472 88%, #2e1b14 100%)', willChange: 'opacity' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: '18%', height: 20, background: '#2f1913', borderBottom: '4px solid #f4c430', zIndex: 4 }} />
        {[12, 37, 63, 88].map((pct) => (
          <div key={pct} style={{ position: 'absolute', left: `${pct}%`, top: 'calc(18% + 20px)', bottom: '18vh', width: 11, transform: 'translateX(-50%)', background: '#2b1611', zIndex: 2 }}>
            <div style={{ position: 'absolute', top: 6, left: '50%', transform: 'translateX(-50%)', width: 42, height: 8, borderRadius: 4, background: '#ffe8a8', boxShadow: '0 8px 36px 14px rgba(255,212,118,0.44)' }} />
          </div>
        ))}
        <div className="station-month-sign" style={{ position: 'absolute', left: '50%', top: 'calc(18% + 38px)', transform: 'translateX(-50%)', background: '#f4c430', color: '#1b110a', border: '4px solid #1b110a', borderRadius: 6, padding: '8px 28px 6px', textAlign: 'center', boxShadow: '0 14px 32px rgba(0,0,0,0.52)', whiteSpace: 'nowrap', zIndex: 5 }}>
          <div className="font-mono" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em' }}>STOP 11 / 12 • 2026 RECAP</div>
          <div className="font-display" style={{ fontSize: 'clamp(22px, 3.8vw, 34px)', lineHeight: 1.04, letterSpacing: '0.07em' }}>NOVEMBER</div>
        </div>
        <StationAmbience2D month="NOV" />
        <IndianStationBoard city="Kolkata" code="HWH" side="left" />
        <div className="mob-platform-floor" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #331e16 0%, #140a07 100%)', borderTop: '5px solid #f5b82e', zIndex: 3 }} />
        <RailTrack2D className="mob-rail-track" bottom="max(102px, calc(18vh - 8px))" variant="platform" moving={trainSpeed >= 0.04} zIndex={4} />
        <div ref={s4TrainRef} className="mob-train-anchor" style={{ position: 'absolute', left: 'calc(50% + min(52px, 4.5vw))', bottom: 'max(102px, calc(18vh - 14px))', width: 'min(820px, 92vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={doorsOpen} overheadWire overheadWireColor="rgba(32, 18, 12, 0.56)" />
        </div>
        {arrived && !departing && (
          <div className="mob-platform-crowd" style={{ position: 'absolute', left: 0, right: 0, bottom: 'max(106px, 18vh)', height: 66, zIndex: 6 }}>
            <PassengerSilhouettes mode="offboarding" />
          </div>
        )}
      </div>

      {/* Passing steel girder wipe (Shot 3 -> Shot 4) */}
      <div ref={girderWipeRef} aria-hidden="true" style={{ position: 'fixed', top: 0, bottom: 0, left: 0, width: '44vw', opacity: 0, zIndex: 15, pointerEvents: 'none', background: 'linear-gradient(90deg, #24120e 0%, #4a261c 50%, #24120e 100%)', willChange: 'transform, opacity' }} />
      <canvas ref={fxCanvasRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 10, width: '100%', height: '100%', pointerEvents: 'none' }} />

      {/* Post-Halt Ticket Card (rating 1-100 slider) */}
      <AnimatePresence>
        {showTicket && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 25, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: '0 12px max(10px, env(safe-area-inset-bottom))', pointerEvents: 'none' }}>
            <motion.form className="ticket-question-card" onSubmit={handleStamp} initial={{ opacity: 0, y: 38 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }} style={{ pointerEvents: 'auto', position: 'relative', width: 'min(820px, 100%)', background: '#f7efd8', color: '#331c12', border: '2.5px solid #331c12', borderTop: '7px solid #b55b24', borderRadius: 6, padding: '9px 14px 10px', boxShadow: '0 14px 40px rgba(0,0,0,0.65)' }}>
              <div aria-hidden="true" className="font-mono ticket-corner-stamp" style={{ position: 'absolute', right: 12, top: 6, fontSize: 9, fontWeight: 700, letterSpacing: '0.14em', color: 'rgba(181,91,36,0.8)', border: '1.5px solid rgba(181,91,36,0.48)', borderRadius: 999, padding: '2px 8px', transform: 'rotate(-2deg)' }}>HWH • NOV 2026</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, borderBottom: '1.5px dashed rgba(51,28,18,0.28)', paddingBottom: 4, marginBottom: 8 }}>
                <span className="font-mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', color: '#b55b24' }}>NOVEMBER STOP • HOWRAH JN</span>
                <button type="button" onClick={departNow} className="font-mono" style={{ border: 0, background: 'none', color: 'rgba(51,28,18,0.55)', fontSize: 10.5, textDecoration: 'underline', cursor: 'pointer' }}>SKIP</button>
              </div>
              {station.prompts.map((p) => {
                const v = Number(passenger[p.key] ?? 88);
                const isLow = v < 85;
                return (
                  <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <label htmlFor={`leg11-${p.id}`} className="font-display" style={{ fontSize: 'clamp(14px, 3vw, 16.5px)', color: '#331c12', lineHeight: 1.1 }}>{p.question}</label>
                      <span className="font-mono" style={{ fontSize: 13, fontWeight: 700, color: isLow ? '#c2410c' : '#166534' }}>{v} / 100</span>
                    </div>
                    {isLow && (
                      <motion.div
                        key={`${roastCount}-${Math.floor(v / 25)}`}
                        initial={{ opacity: 0, y: -4, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                        style={{
                          background: 'rgba(232, 93, 4, 0.14)',
                          border: '1.5px solid rgba(181, 91, 36, 0.55)',
                          borderRadius: 5,
                          padding: '5px 10px',
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          fontSize: 13,
                          fontWeight: 600,
                          color: '#5a220c',
                        }}
                      >
                        <span>“{roastText || getLowRatingRoast(v)}”</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                          <button
                            type="button"
                            onClick={() => {
                              setAnswer(p.key, 95 as never);
                              setRoastText('');
                              trainAudio.playTicketPunch();
                            }}
                            className="font-mono"
                            style={{
                              padding: '3px 9px',
                              borderRadius: 4,
                              border: '1.5px solid #b55b24',
                              background: '#E85D04',
                              color: '#fff8ec',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Bump to 95!
                          </button>
                          {roastCount > 0 && (
                            <button
                              type="button"
                              onClick={departNow}
                              className="font-mono"
                              style={{ border: 0, background: 'none', color: '#7c2d12', fontSize: 10.5, textDecoration: 'underline', cursor: 'pointer' }}
                            >
                              Stamp Anyway
                            </button>
                          )}
                        </div>
                      </motion.div>
                    )}
                    <div style={{ display: 'flex', flexWrap: 'nowrap', alignItems: 'center', gap: 10 }}>
                      <input
                        id={`leg11-${p.id}`}
                        className="sportify-range"
                        type="range"
                        min={p.min ?? 1}
                        max={p.max ?? 100}
                        value={v}
                        onChange={(e) => {
                          const nextVal = Number(e.target.value);
                          setAnswer(p.key, nextVal as never);
                          if (nextVal < 85 && roastText) setRoastText(getLowRatingRoast(nextVal));
                          if (nextVal >= 85 && roastText) setRoastText('');
                        }}
                        style={{ flex: '1 1 0', minWidth: 0, background: 'rgba(51,28,18,0.22)' }}
                      />
                      <button type="submit" className="font-display" style={{ flexShrink: 0, height: 36, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px clamp(11px, 3vw, 20px) 0', borderRadius: 4, border: '2px solid #331c12', background: isLow ? '#b55b24' : '#331c12', color: '#ffd88a', fontSize: 'clamp(15px, 3.6vw, 19px)', letterSpacing: '0.07em', whiteSpace: 'nowrap', cursor: 'pointer' }}>
                        <Stamp size={15} color="#ffd88a" /> STAMP &amp; DEPART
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
