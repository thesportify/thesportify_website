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

export interface Leg05RajasthanProps {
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

const SCHED = getLegSchedule('MAY');
const S1_END = SCHED.s1End;
const S2_END = SCHED.s2End;
const S3_END = SCHED.s3End;
const ARRIVE_END = SCHED.arriveEnd;
const TICKET_DELAY_MS = 800;

const SPORTIFY_2026_EVENTS = [
  'Rashtriya Khel Mahotsav',
  'Game Night',
  'Quiz League (SQL)',
  'Cricket Meetup',
  'The Podium',
  "Paradox '26",
  'Movie Night',
  'Beyond the Game',
  'Squad Meetups',
  'Paradox in Margazhi',
] as const;

/**
 * Bespoke Leg 05: MAY — Gujarat → Rajasthan (Hawa Mahal & Golden Thar Dunes).
 * Atmosphere: Deep saffron-amber heat haze, warm sandstone, soft dusk lantern glow.
 */
export function Leg05Rajasthan({ station, onSpeedChange, onComplete }: Leg05RajasthanProps) {
  const passenger = useJourneyStore((s) => s.passenger);
  const setAnswer = useJourneyStore((s) => s.setAnswer);

  const [trainSpeed, setTrainSpeed] = useState(0);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [showTicket, setShowTicket] = useState(false);
  const [departing, setDeparting] = useState(false);

  const s1Ref = useRef<HTMLDivElement>(null);
  const s1DunesRef = useRef<HTMLDivElement>(null);
  const s1TrainRef = useRef<HTMLDivElement>(null);

  const s2Ref = useRef<HTMLDivElement>(null);
  const s2DunesRef = useRef<HTMLDivElement>(null);
  const s2BoardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const s3Ref = useRef<HTMLDivElement>(null);
  const s3PalaceRef = useRef<HTMLDivElement>(null);
  const s3TrainRef = useRef<HTMLDivElement>(null);
  const archWipeRef = useRef<HTMLDivElement>(null);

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
    trainAudio.setDesertWind(0.08);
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
    const sand = Array.from({ length: 48 }, (_, i) => ({
      x: Math.random() * cw,
      y: Math.random() * ch,
      len: i < 20 ? 36 + Math.random() * 54 : 1.6 + Math.random() * 2.2,
      vx: -95 - Math.random() * 140,
      vy: 6 + Math.random() * 16,
      a: 0.2 + Math.random() * 0.34,
      streak: i < 20,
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
        spd = easeInQuad(t / S1_END) * 0.85;
      } else if (t < S2_END) {
        spd = 0.85 + smoothstep(S1_END, 4.2, t) * 0.14;
      } else if (t < S3_END) {
        spd = 0.99 - smoothstep(S2_END, S3_END, t) * 0.08;
      } else if (t < ARRIVE_END) {
        spd = 0.91 * (1 - easeOutCubic((t - S3_END) / (ARRIVE_END - S3_END)));
      }

      distRef.current += spd * 265 * dt;
      const d = distRef.current;

      trainAudio.setSpeed(spd);
      trainAudio.setDesertWind(0.06 + spd * 0.09);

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
          voiceEngine.playClip(VOICE_CLIPS.may, 'How many Sportify events did you participate in?');
        }, TICKET_DELAY_MS);
      }

      uiTick += dt;
      if (uiTick > 0.14) {
        uiTick = 0;
        const qSpd = spd < 0.015 ? 0 : spd < 0.4 ? 0.25 : 1;
        if (qSpd !== lastQSpd) { lastQSpd = qSpd; setTrainSpeed(qSpd); }
        const nextKmph = spd < 0.015 ? 0 : Math.round(spd * 145);
        if (nextKmph !== lastKmph) { lastKmph = nextKmph; onSpeedRef.current(nextKmph); }
      }

      // Shot 1: Plains to Thar dunes transition
      if (s1Ref.current) { const v = 1 - smoothstep(S1_END - 0.3, S1_END + 0.25, t); s1Ref.current.style.opacity = v.toFixed(3); s1Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s1DunesRef.current) s1DunesRef.current.style.transform = `translate3d(${(-(d * 0.3) % 1600).toFixed(1)}px, 0, 0)`;
      if (s1TrainRef.current) s1TrainRef.current.style.transform = `translate3d(calc(-54% + ${(smoothstep(0, S1_END, t) * 16).toFixed(2)}vw), 0, 0)`;

      // Shot 2: Passenger Window POV + 2 weathered brass/steel Recap Billboards
      const s2In = smoothstep(S1_END - 0.3, S1_END + 0.25, t);
      const s2Out = 1 - smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s2Ref.current) { const v = s2In * s2Out; s2Ref.current.style.opacity = v.toFixed(3); s2Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s2DunesRef.current) s2DunesRef.current.style.transform = `translate3d(${(-(d * 0.48) % 1600).toFixed(1)}px, 0, 0)`;
      updateBillboardParade(s2BoardRefs.current, t, SCHED);

      // Shot 3: Elevated Dusk Fort & Hawa Mahal against massive deep-orange sun
      const s3In = smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s3Ref.current) { const v = t < S3_END - 0.04 ? s3In : 0; s3Ref.current.style.opacity = v.toFixed(3); s3Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s3PalaceRef.current) s3PalaceRef.current.style.transform = `translate3d(${(-(d * 0.14) % 1600).toFixed(1)}px, 0, 0)`;
      if (s3TrainRef.current) {
        const p = Math.max(0, Math.min(1, (t - S2_END) / 4.4));
        s3TrainRef.current.style.transform = `translate3d(${(-40 + p * 38).toFixed(2)}vw, 0, 0)`;
      }

      // Sandstone archway pillar wipe (15.48s – 16.08s)
      if (archWipeRef.current) {
        if (t >= S3_END - 0.32 && t <= S3_END + 0.28) {
          const pw = (t - (S3_END - 0.32)) / 0.6;
          archWipeRef.current.style.opacity = '1';
          archWipeRef.current.style.transform = `translate3d(${(128 - pw * 256).toFixed(1)}vw, 0, 0)`;
        } else {
          archWipeRef.current.style.opacity = '0';
        }
      }

      // Shot 4: Braking into MAY — RAJASTHAN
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
        for (const s of sand) {
          s.x += (s.vx - spd * 110) * dt;
          s.y += s.vy * dt;
          if (s.x < -80) s.x = cw + 40;
          if (s.y > ch + 20) s.y = -10;
          if (s.streak) {
            ctx.strokeStyle = `rgba(255, 212, 138, ${(s.a * 0.55).toFixed(3)})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(s.x + s.len, s.y - 3);
            ctx.stroke();
          } else {
            ctx.fillStyle = `rgba(255, 224, 152, ${s.a.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.len, 0, Math.PI * 2);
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

  const selectedEvents: string[] = passenger.eventsPlayed ?? [];

  const toggleEvent = (eventName: string) => {
    const exists = selectedEvents.includes(eventName);
    const next = exists
      ? selectedEvents.filter((item) => item !== eventName)
      : [...selectedEvents, eventName];
    setAnswer('eventsPlayed', next);
    setAnswer('eventsCount', next.length);
    trainAudio.playTicketPunch();
  };

  const handleStamp = (e: React.FormEvent) => {
    e.preventDefault();
    if (departingRef.current) return;
    setAnswer('eventsPlayed', selectedEvents);
    setAnswer('eventsCount', selectedEvents.length);
    voiceEngine.cancel();
    departingRef.current = true;
    setDeparting(true);
    setShowTicket(false);
    setDoorsOpen(false);
    trainAudio.playTicketPunch();
    trainAudio.playDoorChime();
    stationMusic.advanceTo(5);
    window.setTimeout(() => trainAudio.playHorn(), 260);
    departStartRef.current = performance.now();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2, width: '100%', height: '100dvh', overflow: 'hidden', background: '#572120' }}>
      {/* Shot 1: Plains melting into sweeping Thar dunes */}
      <div ref={s1Ref} style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #4b242a 0%, #c9682e 52%, #f9cf80 88%, #542815 100%)', willChange: 'opacity' }}>
        <div ref={s1DunesRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 280, display: 'flex', willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 280" preserveAspectRatio="none" style={{ width: 1600, height: 280, flexShrink: 0 }}>
              <ProceduralDunes seed={53 + dup * 11} width={1600} height={280} backFill="#9c4824" frontFill="#6b3019" rimColor="#ffd084" scrubColor="#36160a" />
            </svg>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #542714 0%, #1a0b05 100%)', borderTop: '4px solid #e6a95c' }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div ref={s1TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(920px, 116vw)', willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 2: Desert Dunes Cruise + 2 Weathered Brass/Steel Recap Billboards Behind Train */}
      <div ref={s2Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #572120 0%, #d46a2c 52%, #f9d282 88%, #5e2916 100%)', willChange: 'opacity' }}>
        <div ref={s2DunesRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: '38vh', display: 'flex', zIndex: 1, willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 340" preserveAspectRatio="none" style={{ width: 1600, height: '100%', flexShrink: 0 }}>
              <path d="M0 210 C260 120, 480 256, 760 172 C1060 92, 1340 244, 1600 210 V340 H0 Z" fill="#a85026" />
              <path d="M0 256 C340 208, 620 284, 960 232 C1260 192, 1440 272, 1600 256 V340 H0 Z" fill="#6b3019" />
            </svg>
          ))}
        </div>

        {/* 2 UNIQUE Monolith 2026 Recap Billboards standing just behind the train */}
        <BillboardParade
          month="MAY"
          schedule={SCHED}
          boardRefs={s2BoardRefs}
          firstBoard={{ tag: 'MAY 2026 • EDITORIAL', headline: 'THE PODIUM IS BACK', sub: 'Stories, Champions & Spotlights of 2026' }}
          secondBoard={{ tag: 'MAY 2026 • STANDINGS', headline: '12 HOUSES • 1 CROWN', sub: station.achievements[1] ?? 'All 12 Houses Battling for the Crown' }}
        />

        {/* Desert rail embankment track + full exterior Vande Bharat Express */}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #542714 0%, #1a0b05 100%)', borderTop: '4px solid #e6a95c', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(840px, 108vw)', transform: 'translate3d(-50%, 0, 0)', zIndex: 4 }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 3: Elevated Dusk Fort & Hawa Mahal against massive deep-orange setting sun */}
      <div ref={s3Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #471b1c 0%, #c45424 54%, #f8c670 84%, #522312 100%)', willChange: 'opacity' }}>
        <VolumetricClouds palette="golden" opacity={0.55} speedSec={36} top="2%" height="26vh" />
        <GodRays originX="34%" originY="36%" color="rgba(255, 206, 118, 0.2)" angle={18} opacity={0.82} zIndex={2} />
        <AnamorphicFlare x="34%" y="42%" color="#ffab52" width="min(620px, 80vw)" opacity={0.52} zIndex={3} />
        <DistanceHaze color="rgba(248, 198, 112, 0.26)" bottom="18vh" height="24vh" zIndex={4} />
        <div aria-hidden="true" style={{ position: 'absolute', left: '34%', top: '42%', width: 220, height: 220, borderRadius: '50%', transform: 'translate(-50%, -50%)', background: '#ffbe62', boxShadow: '0 0 150px 64px rgba(255, 148, 56, 0.56)' }} />
        <div ref={s3PalaceRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 'min(62vh, 560px)', display: 'flex', willChange: 'transform', zIndex: 3 }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" style={{ width: 1600, height: '100%', flexShrink: 0 }}>
              {/* Seamless desert fort ridge */}
              <path d="M0 344 C260 274, 520 368, 800 330 C1080 292, 1360 366, 1600 344 V420 H0 Z" fill="url(#pbr-sandstone)" />
              <path d="M0 344 C260 274, 520 368, 800 330 C1080 292, 1360 366, 1600 344 V420 H0 Z" fill="url(#pat-sandstone-grain)" opacity="0.48" />
              {/* Ornate Hawa Mahal & sandstone wing silhouette */}
              <g transform="translate(800, 96)" fill="url(#pbr-sandstone-pink)">
                {/* Flanking crenellated fort walls */}
                <path d="M0 324 V246 H16 V236 H28 V246 H40 V236 H52 V246 H64 V324 Z" />
                <path d="M376 324 V246 H388 V236 H400 V246 H412 V236 H424 V246 H440 V324 Z" />
                {/* Five stepped stories */}
                <rect x="64" y="182" width="312" height="142" />
                <rect x="86" y="136" width="268" height="48" />
                <rect x="116" y="94" width="208" height="44" />
                <rect x="150" y="58" width="140" height="38" />
                <rect x="186" y="28" width="68" height="32" />
                {/* Overhanging chhajja eaves between stories */}
                <g fill="#42170c">
                  <rect x="58" y="179" width="324" height="6" rx="2" />
                  <rect x="80" y="133" width="280" height="6" rx="2" />
                  <rect x="110" y="91" width="220" height="5" rx="2" />
                  <rect x="144" y="55" width="152" height="5" rx="2" />
                </g>
                {/* Curved Bangladar domes & rooftop chhatri finials */}
                <path d="M180 28 Q220 -8 260 28 Z" />
                <line x1="220" y1="-2" x2="220" y2="-16" stroke="#5e2314" strokeWidth="3.5" />
                {[156, 284].map((cx) => (
                  <g key={cx}>
                    <path d={`M${cx - 22} 58 Q${cx} 28 ${cx + 22} 58 Z`} />
                    <line x1={cx} y1="36" x2={cx} y2="26" stroke="#5e2314" strokeWidth="2.5" />
                  </g>
                ))}
                {[124, 316].map((cx) => (
                  <g key={cx}>
                    <path d={`M${cx - 18} 94 Q${cx} 68 ${cx + 18} 94 Z`} />
                    <line x1={cx} y1="74" x2={cx} y2="66" stroke="#5e2314" strokeWidth="2.2" />
                  </g>
                ))}
                {[92, 348].map((cx) => (
                  <path key={cx} d={`M${cx - 16} 136 Q${cx} 112 ${cx + 16} 136 Z`} />
                ))}
                {/* Delicate honeycomb jharokha arched windows across all 4 tiers */}
                <g fill="#ffcf78">
                  {[82, 112, 142, 172, 202, 232, 262, 292, 322, 350].map((x) => (
                    <g key={x} opacity="0.68">
                      <path d={`M${x} 214 V200 Q${x + 6} 192 ${x + 12} 200 V214 Z`} />
                      <path d={`M${x} 248 V234 Q${x + 6} 226 ${x + 12} 234 V248 Z`} />
                    </g>
                  ))}
                  {[104, 134, 164, 194, 224, 254, 284, 314].map((x) => (
                    <path key={x} opacity="0.72" d={`M${x} 168 V154 Q${x + 6} 146 ${x + 12} 154 V168 Z`} />
                  ))}
                  {[132, 162, 192, 222, 252, 282].map((x) => (
                    <path key={x} opacity="0.76" d={`M${x} 124 V112 Q${x + 5.5} 104 ${x + 11} 112 V124 Z`} />
                  ))}
                  {[166, 194, 222, 250].map((x) => (
                    <path key={x} opacity="0.8" d={`M${x} 84 V72 Q${x + 5} 66 ${x + 10} 72 V84 Z`} />
                  ))}
                  {[204, 224].map((x) => (
                    <path key={x} opacity="0.85" d={`M${x} 50 V40 Q${x + 4.5} 34 ${x + 9} 40 V50 Z`} />
                  ))}
                </g>
              </g>
            </svg>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #4b2010 0%, #170804 100%)', borderTop: '4px solid #e0a652' }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={4} />
        <div ref={s3TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(640px, 90vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 4: Braking into MAY — RAJASTHAN Sandstone Platform with hanging brass lanterns */}
      <div ref={s4Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #4f1e1f 0%, #c85c28 52%, #f8cf80 86%, #4d2212 100%)', willChange: 'opacity' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: '18%', height: 20, background: '#5e2816', borderBottom: '4px solid #e6a95c', zIndex: 4 }} />
        {[12, 37, 63, 88].map((pct) => (
          <div key={pct} style={{ position: 'absolute', left: `${pct}%`, top: 'calc(18% + 20px)', bottom: '18vh', width: 12, transform: 'translateX(-50%)', background: 'linear-gradient(90deg, #3c170b, #73341d, #3c170b)', zIndex: 2 }}>
            <div style={{ position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)', width: 18, height: 24, borderRadius: 6, background: '#ffe4a2', border: '2px solid #3c170b', boxShadow: '0 8px 36px 14px rgba(255,196,92,0.44)' }} />
          </div>
        ))}
        <div className="station-month-sign" style={{ position: 'absolute', left: '50%', top: 'calc(18% + 38px)', transform: 'translateX(-50%)', background: '#f4c430', color: '#2b120b', border: '4px solid #3c170b', borderRadius: 6, padding: '8px 28px 6px', textAlign: 'center', boxShadow: '0 14px 32px rgba(0,0,0,0.52)', whiteSpace: 'nowrap', zIndex: 5 }}>
          <div className="font-mono" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em' }}>STOP 05 / 12 • 2026 RECAP</div>
          <div className="font-display" style={{ fontSize: 'clamp(22px, 3.8vw, 34px)', lineHeight: 1.04, letterSpacing: '0.07em' }}>MAY</div>
        </div>
        <StationAmbience2D month="MAY" />
        <IndianStationBoard city="Rajasthan" code="JP" side="left" />
        <div className="mob-platform-floor" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #4b2011 0%, #170804 100%)', borderTop: '5px solid #f5b82e', zIndex: 3 }} />
        <RailTrack2D className="mob-rail-track" bottom="max(102px, calc(18vh - 8px))" variant="platform" moving={trainSpeed >= 0.04} zIndex={4} />
        <div ref={s4TrainRef} className="mob-train-anchor" style={{ position: 'absolute', left: 'calc(50% + min(52px, 4.5vw))', bottom: 'max(102px, calc(18vh - 14px))', width: 'min(820px, 92vw)', zIndex: 5, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={doorsOpen} overheadWire overheadWireColor="rgba(34, 16, 10, 0.54)" />
        </div>
        {arrived && !departing && (
          <div className="mob-platform-crowd" style={{ position: 'absolute', left: 0, right: 0, bottom: 'max(106px, 18vh)', height: 66, zIndex: 6 }}>
            <PassengerSilhouettes mode="offboarding" />
          </div>
        )}
      </div>

      {/* Sandstone archway pillar wipe (Shot 3 -> Shot 4) */}
      <div ref={archWipeRef} aria-hidden="true" style={{ position: 'fixed', top: 0, bottom: 0, left: 0, width: '44vw', opacity: 0, zIndex: 15, pointerEvents: 'none', background: 'linear-gradient(90deg, #42190e 0%, #7a361d 50%, #42190e 100%)', willChange: 'transform, opacity' }} />
      <canvas ref={fxCanvasRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 10, width: '100%', height: '100%', pointerEvents: 'none' }} />

      {/* Post-Halt Ticket Card */}
      <AnimatePresence>
        {showTicket && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 25, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: '0 12px max(10px, env(safe-area-inset-bottom))', pointerEvents: 'none' }}>
            <motion.form className="ticket-question-card" onSubmit={handleStamp} initial={{ opacity: 0, y: 38 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }} style={{ pointerEvents: 'auto', position: 'relative', width: 'min(820px, 100%)', background: '#f6ebd2', color: '#471d10', border: '2.5px solid #471d10', borderTop: '7px solid #b84a1f', borderRadius: 6, padding: '9px 14px 10px', boxShadow: '0 14px 40px rgba(0,0,0,0.65)' }}>
              <div aria-hidden="true" className="font-mono ticket-corner-stamp" style={{ position: 'absolute', right: 12, top: 6, fontSize: 9, fontWeight: 700, letterSpacing: '0.14em', color: 'rgba(184,74,31,0.75)', border: '1.5px solid rgba(184,74,31,0.45)', borderRadius: 999, padding: '2px 8px', transform: 'rotate(-3deg)' }}>JP • MAY 2026</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, borderBottom: '1.5px dashed rgba(71,29,16,0.28)', paddingBottom: 4, marginBottom: 8 }}>
                <span className="font-mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', color: '#b84a1f' }}>MAY STOP • ROYAL DUNES</span>
                <button type="button" onClick={handleStamp} className="font-mono" style={{ border: 0, background: 'none', color: 'rgba(71,29,16,0.55)', fontSize: 10.5, textDecoration: 'underline', cursor: 'pointer' }}>SKIP</button>
              </div>
              {station.prompts.map((p) => (
                <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <div>
                      <span className="font-display" style={{ fontSize: 'clamp(15px, 3vw, 18px)', color: '#471d10', lineHeight: 1.05, marginRight: 8 }}>
                        {p.question}
                      </span>
                      <span style={{ fontSize: 12.5, color: 'rgba(71,29,16,0.72)', fontWeight: 600 }}>
                        Check every event you joined:
                      </span>
                    </div>
                    <span
                      className="font-mono"
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        letterSpacing: '0.1em',
                        color: '#ffd282',
                        background: '#471d10',
                        borderRadius: 999,
                        padding: '2px 9px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {selectedEvents.length} SELECTED
                    </span>
                  </div>

                  <div
                    role="group"
                    aria-label={p.question}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(138px, 1fr))',
                      gap: 5,
                      maxHeight: '28vh',
                      overflowY: 'auto',
                      paddingRight: 2,
                    }}
                  >
                    {SPORTIFY_2026_EVENTS.map((ev) => {
                      const checked = selectedEvents.includes(ev);
                      return (
                        <label
                          key={ev}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 7,
                            padding: '5px 8px',
                            borderRadius: 4,
                            border: `1.5px solid ${checked ? '#b84a1f' : 'rgba(71,29,16,0.34)'}`,
                            background: checked ? '#471d10' : 'rgba(255,255,255,0.68)',
                            color: checked ? '#ffd282' : '#471d10',
                            fontSize: 12.5,
                            fontWeight: 700,
                            lineHeight: 1.15,
                            cursor: 'pointer',
                            transition: 'background 140ms ease, color 140ms ease, border-color 140ms ease',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleEvent(ev)}
                            style={{
                              accentColor: '#b84a1f',
                              width: 14,
                              height: 14,
                              margin: 0,
                              flexShrink: 0,
                              cursor: 'pointer',
                            }}
                          />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ev}</span>
                        </label>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <span className="font-mono" style={{ fontSize: 10, color: 'rgba(71,29,16,0.62)' }}>
                      {selectedEvents.length === 0 ? 'None checked? That counts as 0 events — stamp to continue!' : `Count saved automatically to your 2027 pass (${selectedEvents.length}).`}
                    </span>
                    <button type="submit" className="font-display" style={{ flexShrink: 0, height: 36, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px clamp(11px, 3vw, 20px) 0', borderRadius: 4, border: '2px solid #471d10', background: '#471d10', color: '#ffd282', fontSize: 'clamp(15px, 3.6vw, 19px)', letterSpacing: '0.07em', whiteSpace: 'nowrap', cursor: 'pointer' }}>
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
