import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Printer, Sparkles, Ticket } from 'lucide-react';
import type { Station2DConfig } from '../types/scene2d';
import { useJourneyStore } from '../state/useJourneyStore';
import { saveGeneratedTicket, updateSavedTicketStyle } from '../state/ticketCache';
import { trainAudio } from '../audio/TrainAudioEngine';
import { voiceEngine, VOICE_CLIPS } from '../audio/VoiceEngine';
import { stationMusic } from '../audio/StationMusicEngine';
import { VandeBharat2D } from '../scenes2d/VandeBharat2D';
import { RailTrack2D } from '../scenes2d/RailTrack2D';
import { IndianStationBoard } from '../scenes2d/IndianStationBoard';
import { StationAmbience2D } from '../scenes2d/StationAmbience2D';
import {
  AnamorphicFlare,
  DistanceHaze,
  HalationHalo,
  ProceduralCitySkyline,
  VolumetricClouds,
} from '../scenes2d/EnvVFX2D';
import { PlayerCharacter2D, type PlayerPose } from '../scenes2d/PlayerCharacter2D';
import { TTECharacter2D, type TTEPose } from '../scenes2d/TTECharacter2D';
import { BillboardParade, updateBillboardParade } from '../ui/BillboardMedia';
import { getLegSchedule } from '../data/monthGallery';
import {
  BoardingPass2027,
  BOARDING_PASS_THEMES,
  BOARDING_PASS_THEME_LIST,
  type BoardingPassThemeId,
} from '../ui/BoardingPass2027';
import { downloadBoardingPass2027 } from '../ui/exportBoardingPass2027';
import { TicketShowcaseOverlay } from '../ui/TicketShowcaseOverlay';

export interface Leg12ChennaiFinaleProps {
  station: Station2DConfig;
  stations: readonly Station2DConfig[];
  logoUrl?: string;
  onSpeedChange: (kmph: number) => void;
  onReplay: () => void;
}

type FinaleBeat = 'transit' | 'encounter' | 'customizer' | 'showTicket' | 'train2027' | 'credits' | 'ticketShowcase';
type BoardingPhase = 'idle' | 'pan' | 'walkToDoor' | 'entering' | 'doorClose' | 'depart';

function easeInQuad(t: number): number { return t * t; }
function easeOutCubic(t: number): number { return 1 - Math.pow(1 - t, 3); }
function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

const SCHED = getLegSchedule('DEC');
const S1_END = SCHED.s1End;
const S2_END = SCHED.s2End;
const S3_END = SCHED.s3End;
const ARRIVE_END = SCHED.arriveEnd;

const TTE_GREET_LINE =
  'Welcome back to Chennai, champion! Twelve stations across India—let me see your 2026 Sportify Express ticket!';
const TTE_ASK_LINE =
  'Clean ticket! All twelve stops stamped. Now tell me—are you ready to board the 2027 Express?';
const NO_COMEDY_LINES = [
  "Wait… why, why, why are you selecting NO? I already polished the train! Just select YES and continue!",
  "NO? The 2027 locomotive is literally waiting on Platform 2. Don't make me fine you! Press YES!",
  "Still NO? Okay, I'm pretending I didn't see that. Click YES, champion!",
  "My whistle is literally warming up right now! That NO button doesn't even work on my shift—hit YES!",
  "Alright, you win the stubbornness trophy! Now stop dodging destiny and press YES, Let's Go!",
] as const;
const TTE_NO_CLIPS = [
  VOICE_CLIPS.tteNo1,
  VOICE_CLIPS.tteNo2,
  VOICE_CLIPS.tteNo3,
  VOICE_CLIPS.tteNo4,
  VOICE_CLIPS.tteNo5,
] as const;
const TTE_YES_LINE = "That's the spirit! All aboard for 2027!";

/**
 * Upgraded Leg 12: DECEMBER — Chennai Return Finale.
 * Slow storytelling approach -> Beat 1 (Offboarding + TTE Voice Encounter)
 * -> Beat 2 (5-Style Live Ticket Customizer) -> Beat 3 (Show Ticket + Funny "NO" Comedy Loop)
 * -> Beat 4 (Next-Gen 2027 Express Reveal + Fade to Black + Movie Post-Credits Roll).
 */
export function Leg12ChennaiFinale({
  station,
  stations,
  logoUrl = '/sportify-official-logo.png',
  onSpeedChange,
  onReplay,
}: Leg12ChennaiFinaleProps) {
  const passenger = useJourneyStore((s) => s.passenger);
  const setAnswer = useJourneyStore((s) => s.setAnswer);

  const [trainSpeed, setTrainSpeed] = useState(0);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [beat, setBeat] = useState<FinaleBeat>('transit');
  const [styleId, setStyleId] = useState<BoardingPassThemeId>('cyber');
  const [dialogue, setDialogue] = useState('');
  const [ttePose, setTtePose] = useState<TTEPose>('walkIn');
  const [noCount, setNoCount] = useState(0);
  const [noDodge, setNoDodge] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [charsSettled, setCharsSettled] = useState(false);
  const [boardingPhase, setBoardingPhase] = useState<BoardingPhase>('idle');
  const [fadeBlack, setFadeBlack] = useState(false);
  const [creditsHolding, setCreditsHolding] = useState(false);
  const [shareNote, setShareNote] = useState('');
  const creditsDoneRef = useRef(false);

  void stations;
  const theme = BOARDING_PASS_THEMES[styleId];

  const s1Ref = useRef<HTMLDivElement>(null);
  const s1CoastRef = useRef<HTMLDivElement>(null);
  const s1TrainRef = useRef<HTMLDivElement>(null);

  const s2Ref = useRef<HTMLDivElement>(null);
  const s2CityRef = useRef<HTMLDivElement>(null);
  const s2BoardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const s3Ref = useRef<HTMLDivElement>(null);
  const s3TrainRef = useRef<HTMLDivElement>(null);
  const goldWipeRef = useRef<HTMLDivElement>(null);

  const s4Ref = useRef<HTMLDivElement>(null);
  const s4TrainRef = useRef<HTMLDivElement>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement>(null);

  const startRef = useRef(0);
  const distRef = useRef(0);
  const brakeRef = useRef(false);
  const arriveRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const onSpeedRef = useRef(onSpeedChange);
  onSpeedRef.current = onSpeedChange;

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  useEffect(() => {
    trainAudio.setAmbient('city');
    trainAudio.setOceanSurf(0);
    trainAudio.setWaterfall(0);
    trainAudio.setDesertWind(0);
    trainAudio.setAlpineWind(0);
    trainAudio.setRiverNight(0);
    return () => {
      voiceEngine.cancel();
      trainAudio.setCreditsMusic(false);
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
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
    const confetti = Array.from({ length: 40 }, () => ({
      x: Math.random() * cw,
      y: Math.random() * ch,
      r: 1.5 + Math.random() * 2.4,
      vx: -24 - Math.random() * 34,
      vy: -8 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      saffron: Math.random() > 0.45,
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
      if (t < S1_END) {
        spd = easeInQuad(t / S1_END) * 0.88;
      } else if (t < S2_END) {
        spd = 0.88 + smoothstep(S1_END, 4.8, t) * 0.14;
      } else if (t < S3_END) {
        spd = 1.02 - smoothstep(S2_END, S3_END, t) * 0.14;
      } else if (t < ARRIVE_END) {
        spd = 0.88 * (1 - easeOutCubic((t - S3_END) / (ARRIVE_END - S3_END)));
      }

      distRef.current += spd * 290 * dt;
      const d = distRef.current;
      trainAudio.setSpeed(spd);

      if (t >= S3_END + 0.05 && !brakeRef.current) {
        brakeRef.current = true;
        trainAudio.playAirBrake();
      }
      if (t >= ARRIVE_END && !arriveRef.current) {
        arriveRef.current = true;
        setDoorsOpen(true);
        trainAudio.playCelebrationChime();
        trainAudio.playDoorChime();
        setBeat('encounter');
        setTtePose('walk');
        schedule(() => {
          setCharsSettled(true);
          setTtePose('askTicket');
          setDialogue(TTE_GREET_LINE);
          voiceEngine.playClip(VOICE_CLIPS.tteGreet, TTE_GREET_LINE, { rate: 0.96, pitch: 0.95 });
        }, 1250);
      }

      uiTick += dt;
      if (uiTick > 0.14) {
        uiTick = 0;
        const qSpd = spd < 0.015 ? 0 : spd < 0.4 ? 0.25 : 1;
        if (qSpd !== lastQSpd) { lastQSpd = qSpd; setTrainSpeed(qSpd); }
        const nextKmph = spd < 0.015 ? 0 : Math.round(spd * 145);
        if (nextKmph !== lastKmph) { lastKmph = nextKmph; onSpeedRef.current(nextKmph); }
      }

      if (s1Ref.current) { const v = 1 - smoothstep(S1_END - 0.3, S1_END + 0.25, t); s1Ref.current.style.opacity = v.toFixed(3); s1Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s1CoastRef.current) s1CoastRef.current.style.transform = `translate3d(${(-(d * 0.28) % 1600).toFixed(1)}px, 0, 0)`;
      if (s1TrainRef.current) s1TrainRef.current.style.transform = `translate3d(calc(-54% + ${(smoothstep(0, S1_END, t) * 18).toFixed(2)}vw), 0, 0)`;

      const s2In = smoothstep(S1_END - 0.3, S1_END + 0.25, t);
      const s2Out = 1 - smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s2Ref.current) { const v = s2In * s2Out; s2Ref.current.style.opacity = v.toFixed(3); s2Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s2CityRef.current) s2CityRef.current.style.transform = `translate3d(${(-(d * 0.44) % 1600).toFixed(1)}px, 0, 0)`;
      updateBillboardParade(s2BoardRefs.current, t, SCHED);

      const s3In = smoothstep(S2_END - 0.3, S2_END + 0.25, t);
      if (s3Ref.current) { const v = t < S3_END + 0.02 ? s3In : 0; s3Ref.current.style.opacity = v.toFixed(3); s3Ref.current.style.visibility = v <= 0.005 ? 'hidden' : 'visible'; }
      if (s3TrainRef.current) {
        const p = Math.max(0, Math.min(1, (t - S2_END) / 4.4));
        const sc = 0.88 + p * 0.16;
        s3TrainRef.current.style.transform = `translate3d(calc(-50% + ${(-26 + p * 26).toFixed(2)}vw), 0, 0) scale(${sc.toFixed(3)})`;
      }

      if (goldWipeRef.current) {
        if (t >= S3_END - 0.32 && t <= S3_END + 0.3) {
          const fw = (t - (S3_END - 0.32)) / 0.62;
          const op = fw < 0.48 ? fw / 0.48 : (1 - fw) / 0.52;
          goldWipeRef.current.style.opacity = Math.max(0, Math.min(0.88, op)).toFixed(3);
        } else {
          goldWipeRef.current.style.opacity = '0';
        }
      }

      if (s4Ref.current) { const show = t >= S3_END - 0.02; s4Ref.current.style.opacity = show ? '1' : '0'; s4Ref.current.style.visibility = show ? 'visible' : 'hidden'; }
      if (s4TrainRef.current) {
        let tx = 0;
        let dipY = 0;
        let dipRot = 0;
        if (t < ARRIVE_END) {
          const u = Math.max(0, Math.min(1, (t - S3_END) / (ARRIVE_END - S3_END)));
          tx = -76 * (1 - easeOutCubic(u));
          if (u > 0.86) {
            const p = (u - 0.86) / 0.14;
            dipY = Math.sin(p * Math.PI) * 3.8;
            dipRot = Math.sin(p * Math.PI) * 0.3;
          }
        }
        s4TrainRef.current.style.transform = `translate3d(calc(-50% + ${tx.toFixed(2)}vw), ${dipY.toFixed(2)}px, 0) rotate(${dipRot.toFixed(3)}deg)`;
      }

      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, ch);
        for (const p of confetti) {
          p.x += (p.vx - spd * 50) * dt;
          p.y += (p.vy + Math.sin(t * 2.5 + p.phase) * 8) * dt;
          if (p.x < -12) p.x = cw + 12;
          if (p.y < -12) p.y = ch + 12;
          if (p.y > ch + 12) p.y = -12;
          const a = 0.24 + (0.5 + 0.5 * Math.sin(t * 4 + p.phase)) * 0.54;
          ctx.fillStyle = p.saffron
            ? `rgba(255, 134, 34, ${a.toFixed(3)})`
            : `rgba(255, 224, 138, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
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

  const handleOpenCustomizer = () => {
    voiceEngine.cancel();
    trainAudio.playDoorChime();
    setBeat('customizer');
  };

  const handlePrintChoice = () => {
    trainAudio.playTicketPunch();
    saveGeneratedTicket(passenger, styleId);
    setBeat('showTicket');
    setTtePose('askTicket');
    setDialogue(TTE_ASK_LINE);
    voiceEngine.playClip(VOICE_CLIPS.tteAsk, TTE_ASK_LINE, { rate: 0.96, pitch: 0.95 });
  };

  const handleNoClick = () => {
    const idx = noCount % NO_COMEDY_LINES.length;
    const line = NO_COMEDY_LINES[idx];
    setNoCount((c) => c + 1);
    setTtePose('laughNo');
    setDialogue(line);
    // Playful compact wiggle keeping NO clear of both the dialogue text and growing YES button
    const dodgeX = noCount % 2 === 0 ? -8 : 2;
    const dodgeY = noCount % 2 === 0 ? -6 : 6;
    setNoDodge({ x: dodgeX, y: dodgeY });
    trainAudio.playTicketPunch();
    voiceEngine.playClip(TTE_NO_CLIPS[idx], line, { rate: 1.02, pitch: 1.08 });
  };

  const finishCreditsWithPause = () => {
    if (creditsDoneRef.current) return;
    creditsDoneRef.current = true;
    setCreditsHolding(true);
    saveGeneratedTicket({ ...passenger, board2027: true }, styleId);
    // Pause 1.8s in the calm starry night sky after credits finish before revealing the ticket!
    schedule(() => {
      setBeat((curr) => (curr === 'credits' ? 'ticketShowcase' : curr));
    }, 1800);
  };

  const skipCreditsToTicket = () => {
    creditsDoneRef.current = true;
    setCreditsHolding(false);
    saveGeneratedTicket({ ...passenger, board2027: true }, styleId);
    setBeat('ticketShowcase');
  };

  const handleYesClick = () => {
    voiceEngine.cancel();
    setAnswer('board2027', true);
    saveGeneratedTicket({ ...passenger, board2027: true }, styleId);
    creditsDoneRef.current = false;
    setCreditsHolding(false);
    setTtePose('saluteYes');
    setDialogue(TTE_YES_LINE);
    setBeat('train2027');
    setBoardingPhase('pan');
    voiceEngine.playClip(VOICE_CLIPS.tteYes, TTE_YES_LINE, { rate: 0.98, pitch: 0.96 });

    schedule(() => {
      setBoardingPhase('walkToDoor');
    }, 1200);
    schedule(() => {
      setBoardingPhase('entering');
    }, 2550);
    schedule(() => {
      setBoardingPhase('doorClose');
      trainAudio.playDoorChime();
    }, 3350);
    schedule(() => {
      trainAudio.playHorn();
    }, 3650);
    schedule(() => {
      setBoardingPhase('depart');
    }, 4050);
    schedule(() => {
      setFadeBlack(true);
    }, 6150);
    schedule(() => {
      // Keep Chennai background music (`Chennai.mp4`) playing continuously through post-credits & final ticket!
      stationMusic.setStation(11);
      trainAudio.playCelebrationChime();
      trainAudio.setCreditsMusic(false);
      setBeat('credits');
      setFadeBlack(false);
    }, 7700);
    // Safety fallback if animationend doesn't fire (e.g. reduced-motion / background tab)
    schedule(() => {
      finishCreditsWithPause();
    }, 36000);
  };

  const handleDownloadPng = async () => {
    trainAudio.playTicketPunch();
    saveGeneratedTicket(passenger, styleId);
    setShareNote('Generating 1080×1920 PNG…');
    try {
      await downloadBoardingPass2027(passenger, styleId, logoUrl);
      setShareNote('PNG downloaded!');
    } catch {
      setShareNote('Download failed — try Print / PDF.');
    }
    schedule(() => setShareNote(''), 3000);
  };

  const handleBrowserPrint = () => {
    trainAudio.playTicketPunch();
    saveGeneratedTicket(passenger, styleId);
    window.print();
  };

  const playerPose: PlayerPose =
    boardingPhase === 'entering'
      ? 'enterTrain'
      : boardingPhase === 'walkToDoor'
      ? 'walk'
      : beat === 'showTicket'
      ? 'showTicket'
      : charsSettled
      ? 'idle'
      : 'walk';

  const playerTargetLeft =
    boardingPhase === 'walkToDoor' || boardingPhase === 'entering' || boardingPhase === 'doorClose' || boardingPhase === 'depart'
      ? 'calc(50% + min(820px, 102vw) * 0.0679 * var(--vb-scale))'
      : 'calc(50% - min(132px, 24vw))';

  const playerVisible = boardingPhase !== 'doorClose' && boardingPhase !== 'depart';
  const showCharacters = beat === 'encounter' || beat === 'showTicket' || beat === 'train2027';
  const door2027Open = boardingPhase === 'pan' || boardingPhase === 'walkToDoor' || boardingPhase === 'entering';
  const train2027Departing = boardingPhase === 'depart';
  const train2027Flare = boardingPhase === 'doorClose' || boardingPhase === 'depart';

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2, width: '100%', height: '100dvh', overflow: 'hidden', background: '#080e24' }}>
      {/* Shot 1: Energetic final starry coastal run */}
      <div ref={s1Ref} style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #070d22 0%, #1d2a52 52%, #7d4a3c 88%, #0c1022 100%)', willChange: 'opacity' }}>
        <StarField />
        <div ref={s1CoastRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 240, display: 'flex', willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 240" preserveAspectRatio="none" style={{ width: 1600, height: 240, flexShrink: 0 }}>
              <path d="M0 198 C280 168, 620 218, 960 184 C1260 156, 1440 208, 1600 198 V240 H0 Z" fill="#182040" />
            </svg>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #161b34 0%, #070a18 100%)', borderTop: '4px solid #f0b050', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div ref={s1TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(920px, 116vw)', zIndex: 4, willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 2: Final celebratory recap billboard montage (with DEC photo slot) */}
      <div ref={s2Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #080d24 0%, #222e58 52%, #8e513a 88%, #0e1326 100%)', willChange: 'opacity' }}>
        <div ref={s2CityRef} style={{ position: 'absolute', left: 0, bottom: '18vh', width: 4800, height: 290, display: 'flex', zIndex: 1, willChange: 'transform' }}>
          {[0, 1, 2].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 290" preserveAspectRatio="none" style={{ width: 1600, height: 290, flexShrink: 0 }}>
              <ProceduralCitySkyline
                seed={127 + dup * 23}
                width={1600}
                height={290}
                color="#121830"
                backColor="#1d274b"
                litColor="#ffd88a"
                accentColor="#ff8a34"
                rimColor="#ffd28a"
              />
            </svg>
          ))}
        </div>

        <BillboardParade
          month="DEC"
          schedule={SCHED}
          boardRefs={s2BoardRefs}
          firstBoard={{ tag: 'DECEMBER 2026 • FINALE', headline: 'PARADOX IN MARGAZHI', sub: 'Full Circle • Welcome Home to Chennai' }}
          secondBoard={{ tag: 'DECEMBER 2026 • SPORTIFY', headline: 'WELCOME HOME', sub: station.achievements[1] ?? 'Welcome Home to Chennai • Final Offboarding' }}
        />

        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #181e3a 0%, #070a18 100%)', borderTop: '4px solid #f5b82e', zIndex: 3 }} />
        <RailTrack2D bottom="max(104px, calc(18vh - 6px))" variant="ballast" moving={trainSpeed >= 0.04} zIndex={3} />
        <div style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(840px, 108vw)', transform: 'translate3d(-50%, 0, 0)', zIndex: 4 }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 3: Grand Glass-and-Steel Terminal Approach glowing with SPORTIFY emblem */}
      <div ref={s3Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #070c20 0%, #1d2850 52%, #7d4a3a 88%, #0e1326 100%)', willChange: 'opacity' }}>
        <StarField />
        <VolumetricClouds palette="night" opacity={0.46} speedSec={44} top="3%" height="24vh" />
        <svg viewBox="0 0 1600 500" preserveAspectRatio="xMidYMin slice" style={{ position: 'absolute', inset: '0 0 18vh 0', width: '100%', height: '82vh' }}>
          <path d="M0 190 Q800 32 1600 190 V0 H0 Z" fill="#101830" opacity="0.9" />
          <path d="M0 190 Q800 32 1600 190 V0 H0 Z" fill="url(#pat-steel-rivet)" opacity="0.48" />
          <path d="M0 190 Q800 32 1600 190" stroke="#ffd88a" strokeWidth="5" fill="none" />
          <path d="M0 206 Q800 54 1600 206" stroke="#ff7a14" strokeWidth="2.5" strokeOpacity="0.7" fill="none" />
          {[220, 420, 620, 800, 980, 1180, 1380].map((x) => {
            const u = x / 1600;
            const y = (1 - u) * (1 - u) * 190 + 2 * (1 - u) * u * 32 + u * u * 190;
            return <line key={x} x1={x} y1={y} x2={x} y2="500" stroke="#243158" strokeWidth="5" opacity="0.55" />;
          })}
        </svg>
        <AnamorphicFlare x="50%" y="24%" color="#ff9d3b" width="min(620px, 84vw)" opacity={0.46} zIndex={3} />

        <div style={{ position: 'absolute', left: '50%', top: '18%', transform: 'translateX(-50%)', width: 'min(430px, 84vw)', padding: '10px 22px', background: 'rgba(10, 15, 30, 0.92)', border: '3px solid #ff8a34', borderRadius: 12, boxShadow: '0 0 48px rgba(255, 134, 34, 0.45), 0 16px 38px rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, zIndex: 4 }}>
          <img src={logoUrl} alt="Sportify" style={{ width: 68, height: 68, objectFit: 'contain', display: 'block', flexShrink: 0 }} />
          <div style={{ textAlign: 'left', lineHeight: 1.0 }}>
            <div className="font-display" style={{ fontSize: 'clamp(28px, 5vw, 40px)', color: '#fff4df', letterSpacing: '0.07em' }}>SPORTIFY</div>
            <div className="font-mono" style={{ fontSize: 10, letterSpacing: '0.18em', color: '#ffd28a', marginTop: 3 }}>IIT MADRAS BS • SPORTS SOCIETY</div>
          </div>
        </div>

        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #1b2240 0%, #080c1a 100%)', borderTop: '5px solid #f5b82e', zIndex: 3 }} />
        <RailTrack2D bottom="max(102px, calc(18vh - 8px))" variant="platform" moving={trainSpeed >= 0.04} zIndex={4} />
        <div ref={s3TrainRef} style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 12px))', width: 'min(780px, 102vw)', zIndex: 5, transformOrigin: '50% 100%', willChange: 'transform' }}>
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={false} />
        </div>
      </div>

      {/* Shot 4: CHENNAI TERMINAL Platform 1 + Player & TTE Interaction + Adjacent Platform 2 (2027 Express!) */}
      <div ref={s4Ref} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'linear-gradient(180deg, #080d22 0%, #1f2b54 52%, #8e523c 88%, #0d1224 100%)', willChange: 'opacity' }}>
        <StarField />
        <div style={{ position: 'absolute', left: 0, right: 0, top: '16%', height: 22, background: '#121830', borderBottom: '4px solid #f5b82e', zIndex: 4 }} />
        {[12, 37, 63, 88].map((pct, idx) => (
          <div key={pct} style={{ position: 'absolute', left: `${pct}%`, top: 'calc(16% + 22px)', bottom: '18vh', width: 11, transform: 'translateX(-50%)', background: '#121830', zIndex: 2 }}>
            <div style={{ position: 'absolute', top: 6, left: '50%', transform: 'translateX(-50%)', width: 42, height: 8, borderRadius: 4, background: '#ffe4a2', boxShadow: '0 8px 36px 14px rgba(255,196,92,0.46)', animation: `lampFlickerSoft ${(3.6 + idx * 0.7).toFixed(1)}s ease-in-out ${(idx * 0.35).toFixed(2)}s infinite` }} />
          </div>
        ))}
        <DistanceHaze color="rgba(255, 206, 126, 0.16)" bottom="18vh" height="22vh" zIndex={3} />
        <HalationHalo left="50%" top="25%" size={220} color="rgba(255, 198, 108, 0.22)" zIndex={4} />
        <div className="dec-station-sign" style={{ position: 'absolute', left: '50%', top: 'calc(16% + 40px)', transform: 'translateX(-50%)', background: '#0f3b7c', color: '#f7f9fc', border: '4px solid #f7f9fc', borderRadius: 6, padding: '8px 28px 6px', textAlign: 'center', boxShadow: '0 14px 32px rgba(0,0,0,0.52)', whiteSpace: 'nowrap', zIndex: 5 }}>
          <div className="font-mono" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em', color: '#ffd88a' }}>
            {beat === 'train2027' ? 'PLATFORM 02 • NEXT STOP 2027' : 'PLATFORM 01 • MAS'}
          </div>
          <div className="font-display" style={{ fontSize: 'clamp(22px, 3.8vw, 34px)', lineHeight: 1.04, letterSpacing: '0.07em' }}>
            {beat === 'train2027' ? 'PLATFORM 02 • 2027' : 'DECEMBER'}
          </div>
        </div>

        <StationAmbience2D month="DEC" />
        <IndianStationBoard city="Chennai" code="MAS" side="right" />

        {/* Glossy wet platform slab with lamp reflections & golden doorway spill */}
        <div className="mob-platform-floor" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', minHeight: 112, background: 'linear-gradient(180deg, #1b2240 0%, #070a18 100%)', borderTop: '5px solid #f5b82e', zIndex: 3, overflow: 'hidden' }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,224,166,0.055) 0px, rgba(255,224,166,0.055) 1px, transparent 1px, transparent 78px)' }} />
          {[14, 38, 62, 86].map((pct) => (
            <div key={pct} aria-hidden="true" style={{ position: 'absolute', left: `${pct}%`, top: 6, width: '12%', height: '64%', transform: 'translateX(-50%)', background: 'radial-gradient(ellipse at 50% 0%, rgba(255,212,130,0.22) 0%, transparent 72%)' }} />
          ))}
          {door2027Open && beat === 'train2027' && (
            <div aria-hidden="true" style={{ position: 'absolute', left: 'calc(50% + min(820px, 102vw) * 0.0679 * var(--vb-scale))', top: 0, width: 140, height: '94%', transform: 'translateX(-50%)', background: 'linear-gradient(180deg, rgba(255,224,148,0.48) 0%, rgba(255,176,68,0.12) 64%, transparent 100%)' }} />
          )}
        </div>
        <RailTrack2D className="mob-rail-track" bottom="max(102px, calc(18vh - 8px))" variant="platform" moving={trainSpeed >= 0.04} zIndex={3} />

        {/* Arrived 2026 Vande Bharat fades aside when panning to the gleaming 2027 Express */}
        <motion.div
          ref={s4TrainRef}
          className="mob-train-anchor"
          animate={{ opacity: beat === 'train2027' ? 0.16 : 1, x: beat === 'train2027' ? '14vw' : '0vw' }}
          transition={{ duration: 0.95 }}
          style={{ position: 'absolute', left: '50%', bottom: 'max(102px, calc(18vh - 14px))', width: 'min(940px, 118vw)', zIndex: 4, willChange: 'transform, opacity' }}
        >
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={doorsOpen} overheadWire overheadWireColor="rgba(182, 198, 224, 0.42)" />
        </motion.div>

        {/* Sleek Next-Gen Left-Facing "SPORTIFY EXPRESS 2027" Train revealed on Platform 2 in Beat 4! */}
        <AnimatePresence>
          {beat === 'train2027' && (
            <motion.div
              initial={{ x: '22vw', opacity: 0 }}
              animate={{ x: train2027Departing ? '-132vw' : '0vw', opacity: 1 }}
              transition={train2027Departing ? { duration: 2.35, ease: [0.32, 0, 0.78, 1] } : { duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
              className="mob-train-anchor"
              style={{
                position: 'absolute',
                left: '50%',
                bottom: 'max(104px, calc(18vh - 10px))',
                marginLeft: 'calc(-0.5 * min(820px, 102vw))',
                width: 'min(820px, 102vw)',
                zIndex: 6,
                willChange: 'transform, opacity',
              }}
            >
              <div className="vb-2027-scale">
                <SportifyExpress2027Svg doorOpen={door2027Open} flareBright={train2027Flare} departing={train2027Departing} />
              </div>
              <AnamorphicFlare
                x="4%"
                y="67%"
                color={train2027Flare ? '#fff4b8' : '#ffd278'}
                width={train2027Flare ? 'min(640px, 82vw)' : 'min(420px, 56vw)'}
                opacity={train2027Flare ? 0.92 : 0.54}
                zIndex={7}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Subtle departure speed streaks when 2027 Express accelerates right-to-left */}
        {train2027Departing && (
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: 9, pointerEvents: 'none', overflow: 'hidden' }}>
            {[22, 38, 52, 66, 78].map((topPct, i) => (
              <div
                key={topPct}
                style={{
                  position: 'absolute',
                  top: `${topPct}%`,
                  left: 0,
                  width: 140 + i * 32,
                  height: 2,
                  background: 'linear-gradient(90deg, transparent, rgba(255,224,148,0.8), transparent)',
                  animation: `trainSpeedLine ${0.42 + i * 0.08}s linear infinite`,
                }}
              />
            ))}
          </div>
        )}

        {/* Articulated Gender-Matched Player Character (offboards from 2026 door -> meets TTE -> boards 2027 door!) */}
        {showCharacters && (
          <>
            <motion.div
              initial={{ left: 'calc(50% - min(940px, 118vw) * 0.1062 * var(--vb-scale))', opacity: 0, scale: 0.88 }}
              animate={{
                left: playerTargetLeft,
                opacity: playerVisible ? (boardingPhase === 'entering' ? 0 : 1) : 0,
                scale: boardingPhase === 'entering' ? 0.82 : 1,
              }}
              transition={
                boardingPhase === 'entering'
                  ? { duration: 0.65, ease: [0.42, 0, 0.9, 0.7] }
                  : { duration: 1.25, ease: [0.22, 1, 0.36, 1] }
              }
              className="mob-platform-crowd"
              style={{
                position: 'absolute',
                bottom: 'max(106px, calc(18vh - 6px))',
                transform: 'translateX(-50%)',
                zIndex: boardingPhase === 'entering' ? 5 : 7,
                pointerEvents: 'none',
              }}
            >
              <PlayerCharacter2D
                gender={passenger.gender}
                pose={playerPose}
                facing="right"
                ticketBg={theme.bg}
                ticketAccent={theme.accent}
              />
            </motion.div>

            <motion.div
              initial={{ left: '84%', opacity: 0 }}
              animate={{
                left: beat === 'train2027' ? 'calc(50% - min(220px, 34vw))' : 'calc(50% + min(116px, 22vw))',
                opacity: 1,
              }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
              className="mob-platform-crowd"
              style={{ position: 'absolute', bottom: 'max(106px, calc(18vh - 6px))', transform: 'translateX(-50%)', zIndex: 7 }}
            >
              <TTECharacter2D pose={ttePose} facing={beat === 'train2027' ? 'right' : 'left'} />
            </motion.div>
          </>
        )}
      </div>

      {/* Warm golden terminal bloom wipe (Shot 3 -> Shot 4) */}
      <div ref={goldWipeRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, opacity: 0, zIndex: 16, pointerEvents: 'none', background: 'radial-gradient(circle at 50% 42%, #fff5cc 0%, #ff9d3b 48%, rgba(31,43,84,0.45) 100%)', willChange: 'opacity' }} />
      <canvas ref={fxCanvasRef} aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 10, width: '100%', height: '100%', pointerEvents: 'none' }} />

      {/* Diegetic TTE Dialogue Panel (Beats 1, 3 & 4) */}
      <AnimatePresence>
        {(beat === 'encounter' || beat === 'showTicket' || beat === 'train2027') && dialogue && (
          <div className="no-print" style={{ position: 'fixed', left: 0, right: 0, bottom: 'max(12px, env(safe-area-inset-bottom))', zIndex: 26, display: 'flex', justifyContent: 'center', padding: '0 12px', pointerEvents: 'none' }}>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.36 }}
              style={{
                pointerEvents: 'auto',
                width: 'min(780px, 100%)',
                background: 'rgba(11, 16, 30, 0.94)',
                border: '2px solid #d8a64e',
                borderTop: '5px solid #E85D04',
                borderRadius: 8,
                padding: '8px 14px 9px',
                boxShadow: '0 18px 46px rgba(0,0,0,0.72)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 }}>
                <span className="font-mono" style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.2em', color: '#ffd88a' }}>
                  CHIEF TICKET EXAMINER • PLATFORM 01
                </span>
                {beat === 'showTicket' && (
                  <button
                    type="button"
                    onClick={handleBrowserPrint}
                    className="font-mono"
                    style={{ border: '1px solid rgba(255,216,138,0.45)', background: 'transparent', color: '#ffd88a', borderRadius: 4, fontSize: 9.5, padding: '2px 8px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  >
                    <Printer size={11} /> Print / Save
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 18 }}>
                <p style={{ margin: 0, flex: '1 1 280px', paddingRight: 12, color: '#f7efdc', fontSize: 'clamp(14px, 2.2vw, 17px)', lineHeight: 1.28, fontWeight: 500 }}>
                  “{dialogue}”
                </p>

                {beat === 'encounter' && (
                  <button type="button" onClick={handleOpenCustomizer} className="font-display" style={{ ...actionBtnPrimary, flexShrink: 0, height: 36, fontSize: 17 }}>
                    <Ticket size={15} /> Customize &amp; Print Ticket →
                  </button>
                )}

                {beat === 'showTicket' && (
                  <div style={{ display: 'flex', flexShrink: 0, alignItems: 'center', gap: 12 }}>
                    <motion.button
                      type="button"
                      onClick={handleNoClick}
                      animate={{ x: noDodge.x, y: noDodge.y }}
                      transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                      className="font-display"
                      style={{ ...actionBtnSecondary, height: 36, fontSize: 16 }}
                    >
                      NO
                    </motion.button>
                    <motion.button
                      type="button"
                      onClick={handleYesClick}
                      animate={{ scale: Math.min(1.14, 1 + noCount * 0.045) }}
                      transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                      className="font-display"
                      style={{ ...actionBtnPrimary, height: 36, fontSize: 17 }}
                    >
                      <Sparkles size={15} /> YES, Let&apos;s Go!
                    </motion.button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Beat 2: 5-Style Uiverse 2027 Boarding Pass Customizer Studio Overlay */}
      <AnimatePresence>
        {beat === 'customizer' && (
          <motion.div
            className="uiv-showcase-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 30,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'radial-gradient(circle at 50% 40%, rgba(14,18,34,0.95) 0%, rgba(4,7,16,0.98) 100%)',
              overflowY: 'auto',
            }}
          >
            <div className="uiv-showcase-row">
              <BoardingPass2027 passenger={passenger} themeId={styleId} logoUrl={logoUrl} />

              <div className="no-print uiv-showcase-panel">
                <div>
                  <div className="font-mono" style={{ fontSize: 10.5, letterSpacing: '0.24em', color: '#ffd88a', marginBottom: 4 }}>
                    2027 BOARDING PASS STUDIO
                  </div>
                  <div className="font-display" style={{ fontSize: 'clamp(26px, 3.6vw, 40px)', color: '#fff8ec', letterSpacing: '0.05em', lineHeight: 1.02 }}>
                    PICK YOUR PASS STYLE
                  </div>
                  <div style={{ fontSize: 13.5, color: 'rgba(247,239,220,0.68)', marginTop: 4 }}>
                    Hover or tap the ticket to inspect the 3D foil tilt before showing it to the TTE.
                  </div>
                </div>

                <div className="uiv-showcase-swatches" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 7, maxWidth: 420 }}>
                  {BOARDING_PASS_THEME_LIST.map((tItem) => {
                    const active = tItem.id === styleId;
                    return (
                      <button
                        key={tItem.id}
                        type="button"
                        onClick={() => { setStyleId(tItem.id); trainAudio.playTicketPunch(); }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 6,
                          border: `2px solid ${active ? tItem.accent : 'rgba(247,239,220,0.24)'}`,
                          background: active ? tItem.accent : 'rgba(12,18,36,0.9)',
                          color: active && tItem.id === 'mono' ? '#0d0d10' : '#fff8ec',
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {tItem.name}
                      </button>
                    );
                  })}
                </div>

                <div className="uiv-showcase-actions" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
                  <button type="button" onClick={handlePrintChoice} className="font-display" style={actionBtnPrimary}>
                    <Ticket size={16} /> Show Ticket to TTE
                  </button>
                  <button type="button" onClick={handleDownloadPng} className="font-display" style={actionBtnSecondary}>
                    <Download size={16} /> Download PNG
                  </button>
                </div>
                {shareNote && <div className="font-mono" style={{ fontSize: 11, color: '#ffd88a' }}>{shareNote}</div>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hidden-on-screen / crisp-on-print mount when card isn't currently displayed */}
      {beat !== 'customizer' && beat !== 'ticketShowcase' && (
        <div aria-hidden="true" style={{ position: 'fixed', left: '-9999px', top: 0, width: 420, pointerEvents: 'none' }}>
          <BoardingPass2027 passenger={passenger} themeId={styleId} logoUrl={logoUrl} />
        </div>
      )}

      {/* Cinematic slow 1.5s fade to deep obsidian black before Post-Credits Roll */}
      <motion.div
        aria-hidden="true"
        className="no-print"
        initial={false}
        animate={{ opacity: fadeBlack ? 1 : 0 }}
        transition={{ duration: 1.5, ease: [0.42, 0, 0.58, 1] }}
        style={{ position: 'fixed', inset: 0, zIndex: 34, background: '#03050c', pointerEvents: 'none' }}
      />

      {/* Beat 4 Finale: Single-Loop Movie Post-Credits Roll -> Transitions Automatically to Ticket Showcase */}
      <AnimatePresence>
        {beat === 'credits' && (
          <motion.div
            className="no-print"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9 }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 36,
              background: 'radial-gradient(circle at 50% 35%, #111a34 0%, #03050c 100%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            <StarField />
            <div className="credits-viewport">
              <div
                className="credits-scroll"
                onAnimationEnd={finishCreditsWithPause}
                style={{
                  opacity: creditsHolding ? 0 : 1,
                  transition: 'opacity 650ms ease',
                }}
              >
                <div className="credits-logo">
                  <img src={logoUrl} alt="Sportify" style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
                </div>
                <div className="font-mono" style={{ fontSize: 10.5, letterSpacing: '0.26em', color: '#ffd88a', marginBottom: 4 }}>
                  PRESENTS
                </div>
                <div className="font-display" style={{ fontSize: 'clamp(28px, 5.2vw, 50px)', letterSpacing: '0.06em', marginBottom: 20, lineHeight: 1.04 }}>
                  SPORTIFY EXPRESS 2026
                </div>

                <CreditBlock role="FEATURING" value={passenger.name || 'Sportify Champion'} />
                <CreditBlock role="FAVORITE SPORT" value={passenger.favoriteSport || 'All-Rounder'} />
                <CreditBlock role="2026 RECAP SCORE" value={`${passenger.rating ?? 88} / 100 • ${passenger.goalsPct ?? 70}% HEALTH GOALS`} />
                <CreditBlock
                  role="THE 12-STATION ROUTE"
                  value="Hyderabad • Bengaluru • Mumbai • Ahmedabad • Rajasthan • Kashmir • Delhi • Dehradun • Ayodhya • Patna • Kolkata • Chennai"
                />
                <CreditBlock role="OFFICIAL SPORTS SOCIETY" value="Sportify • IIT Madras BS Official Sports Society" />
                <CreditBlock role="SECRETARY" value="Anshul Sati" />
                <CreditBlock role="DEPUTY SECRETARY" value="Satveer Singh" />
                <CreditBlock role="DEVELOPER" value="Nikhil Kumar Shah" />
                <CreditBlock role="NEXT DEPARTURE" value="Platform 02 • All Aboard for 2027" />
              </div>
            </div>

            <div style={{ position: 'absolute', bottom: 'max(8px, env(safe-area-inset-bottom))', right: 'max(12px, env(safe-area-inset-right))', zIndex: 4, opacity: creditsHolding ? 0 : 1, transition: 'opacity 400ms ease' }}>
              <button
                type="button"
                onClick={skipCreditsToTicket}
                className="font-mono"
                style={{
                  border: '1px solid rgba(255,216,138,0.45)',
                  background: 'rgba(10,16,32,0.82)',
                  color: '#ffd88a',
                  borderRadius: 6,
                  padding: '5px 12px',
                  fontSize: 10.5,
                  letterSpacing: '0.09em',
                  cursor: 'pointer',
                }}
              >
                Skip to 2027 Ticket →
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Final Post-Credits Boarding Pass Showcase + Social Media Share & PNG Download */}
      <AnimatePresence>
        {beat === 'ticketShowcase' && (
          <TicketShowcaseOverlay
            passenger={passenger}
            styleId={styleId}
            onStyleChange={(next) => {
              setStyleId(next);
              updateSavedTicketStyle(next);
            }}
            onReplay={onReplay}
            logoUrl={logoUrl}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function SportifyExpress2027Svg({
  doorOpen,
  flareBright,
  departing,
}: {
  doorOpen: boolean;
  flareBright: boolean;
  departing: boolean;
}) {
  return (
    <svg viewBox="0 0 840 160" style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}>
      <defs>
        <linearGradient id="head2027L" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stopColor={flareBright ? 'rgba(255,244,186,0.96)' : 'rgba(255,232,148,0.82)'} />
          <stop offset="100%" stopColor="rgba(255,232,148,0)" />
        </linearGradient>
        <linearGradient id="body2027" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#26314a" />
          <stop offset="60%" stopColor="#121828" />
          <stop offset="100%" stopColor="#090d18" />
        </linearGradient>
        <linearGradient id="doorGlow2027" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff3c4" />
          <stop offset="65%" stopColor="#ffca6a" />
          <stop offset="100%" stopColor="#e87a1e" />
        </linearGradient>
      </defs>

      {/* Deep undercarriage contact AO shadow strip grounding 2027 train onto steel track */}
      <ellipse cx="420" cy="138" rx="406" ry="9" fill="rgba(0,0,0,0.62)" />
      <rect x="28" y="130" width="784" height="10" rx="5" fill="rgba(0,0,0,0.72)" />
      {/* Left-facing volumetric headlight cone + halation glow cutting into the starry night */}
      <circle cx="52" cy="108" r="34" fill="rgba(255,232,148,0.22)" />
      <polygon points="54,102 -210,48 -210,152 54,118" fill="url(#head2027L)" />
      {/* Ground track glow */}
      <rect x="0" y="136" width="840" height="4" rx="2" fill="rgba(255,204,96,0.48)" />

      {/* Left-facing aerodynamic nose locomotive */}
      <path d="M310 42 H136 C94 42 54 78 44 108 C42 118 50 128 64 128 H310 Z" fill="url(#body2027)" stroke="#e2b14f" strokeWidth="2.5" />
      <path d="M310 102 H48 L52 112 H310 Z" fill="#E85D04" />
      <path d="M154 52 H118 C92 56 72 78 68 90 H154 Z" fill="#0d1528" stroke="#ffd88a" strokeWidth="1.5" />
      <ellipse cx="54" cy="108" rx="7" ry="4" fill="#fff8d8" />
      <circle cx="64" cy="116" r="2.8" fill="#ff944d" />

      {/* Connector 1 */}
      <rect x="310" y="54" width="18" height="66" fill="#0b101c" />

      {/* Center lounge coach with glowing automatic boarding doorway around x=477 (~56.8%) */}
      <rect x="328" y="42" width="244" height="86" rx="10" fill="url(#body2027)" stroke="#e2b14f" strokeWidth="2.5" />
      <rect x="328" y="102" width="244" height="10" fill="#E85D04" />
      <rect x="342" y="60" width="110" height="28" rx="6" fill="#0d1424" stroke="rgba(255,216,138,0.5)" strokeWidth="1.5" />
      {[350, 386, 422].map((wx) => <rect key={wx} x={wx} y="65" width="26" height="18" rx="3" fill="#ffd98a" opacity="0.86" />)}
      <rect x="506" y="60" width="54" height="28" rx="6" fill="#0d1424" stroke="rgba(255,216,138,0.5)" strokeWidth="1.5" />
      <rect x="514" y="65" width="38" height="18" rx="3" fill="#ffd98a" opacity="0.86" />

      {/* Animated sliding automatic boarding door */}
      <g>
        <rect x="460" y="56" width="34" height="72" rx="3" fill={doorOpen ? 'url(#doorGlow2027)' : '#172034'} stroke="#e2b14f" strokeWidth="1.8" />
        <rect
          x={doorOpen ? 445 : 460}
          y="56"
          width="17"
          height="72"
          fill="#1b263d"
          stroke="#e2b14f"
          strokeWidth="1"
          style={{ transition: 'x 520ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
        <rect
          x={doorOpen ? 492 : 477}
          y="56"
          width="17"
          height="72"
          fill="#1b263d"
          stroke="#e2b14f"
          strokeWidth="1"
          style={{ transition: 'x 520ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
        {!doorOpen && (
          <>
            <rect x="463" y="63" width="11" height="22" rx="2" fill="#ffd98a" opacity="0.78" />
            <rect x="480" y="63" width="11" height="22" rx="2" fill="#ffd98a" opacity="0.78" />
          </>
        )}
      </g>

      {/* Readable unflipped crest above coaches */}
      <text x="450" y="18" textAnchor="middle" fill="#ffd88a" fontSize="14.5" fontWeight="700" letterSpacing="4" fontFamily="monospace">
        SPORTIFY EXPRESS • 2027
      </text>

      {/* Connector 2 */}
      <rect x="572" y="54" width="18" height="66" fill="#0b101c" />

      {/* Rear sleek coach */}
      <rect x="590" y="42" width="234" height="86" rx="10" fill="url(#body2027)" stroke="#e2b14f" strokeWidth="2.5" />
      <rect x="590" y="102" width="234" height="10" fill="#E85D04" />
      <rect x="608" y="60" width="198" height="28" rx="6" fill="#0d1424" stroke="rgba(255,216,138,0.5)" strokeWidth="1.5" />
      {[616, 656, 696, 736, 772].map((wx) => <rect key={wx} x={wx} y="65" width="28" height="18" rx="3" fill="#ffd98a" opacity="0.82" />)}

      {/* Bogie Wheels + Golden Spark Glow during right-to-left acceleration */}
      {[96, 136, 212, 252, 358, 398, 514, 554, 652, 692, 768, 804].map((cx, i) => (
        <g key={cx}>
          <circle cx={cx} cy="130" r="8" fill="#1b2234" stroke="#9aa8c4" strokeWidth="2" />
          <circle cx={cx} cy="130" r="3" fill="#e2b14f" />
          {departing && i % 2 === 0 && (
            <line
              x1={cx + 6}
              y1="136"
              x2={cx + 28}
              y2="134"
              stroke="#ffe082"
              strokeWidth="2.2"
              strokeLinecap="round"
              style={{ animation: 'trainSparkFlicker 0.22s linear infinite', transformOrigin: `${cx}px 136px` }}
            />
          )}
        </g>
      ))}
    </svg>
  );
}

function CreditBlock({ role, value }: { role: string; value: string }) {
  return (
    <div className="credits-block">
      <div className="font-mono" style={{ fontSize: 10, letterSpacing: '0.22em', color: '#ff944d', marginBottom: 3 }}>{role}</div>
      <div style={{ fontSize: 'clamp(14.5px, 2.6vw, 20px)', fontWeight: 600, color: '#f7efdc', lineHeight: 1.3 }}>{value}</div>
    </div>
  );
}

function StarField() {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: '0 0 42% 0', pointerEvents: 'none', backgroundImage: 'radial-gradient(rgba(255,244,218,0.8) 1px, transparent 1px), radial-gradient(rgba(255,214,152,0.55) 1.2px, transparent 1.2px)', backgroundSize: '124px 92px, 198px 136px', backgroundPosition: '0 0, 56px 38px', opacity: 0.72 }} />
  );
}

const actionBtnPrimary: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  height: 40,
  padding: '2px 20px 0',
  borderRadius: 6,
  border: '2px solid #f7efd8',
  background: '#E85D04',
  color: '#fff8ec',
  fontSize: 18.5,
  letterSpacing: '0.07em',
  cursor: 'pointer',
};

const actionBtnSecondary: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  height: 40,
  padding: '2px 18px 0',
  borderRadius: 6,
  border: '2px solid rgba(255,216,138,0.68)',
  background: 'rgba(10,16,32,0.88)',
  color: '#f7efd8',
  fontSize: 18.5,
  letterSpacing: '0.07em',
  cursor: 'pointer',
};
