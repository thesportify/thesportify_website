import { useEffect, useRef, useState } from 'react';
import type { Station2DConfig, WeatherKind } from '../types/scene2d';
import { useJourneyStore } from '../state/useJourneyStore';
import { trainAudio } from '../audio/TrainAudioEngine';
import { LandmarkArt } from './landmarks';
import { VandeBharat2D } from './VandeBharat2D';
import { HeroNoseShot } from './HeroNoseShot';
import { RecapBillboardShot } from './RecapBillboardShot';
import { StationPlatform } from './StationPlatform';

export type CameraShot = 'wide' | 'nose' | 'pov' | 'valley' | 'arrival';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

const LEG_TIMINGS = {
  wideEnd: 2800,
  noseEnd: 5000,
  povEnd: 7700,
  valleyEnd: 9500,
  arrivalEnd: 11800, // Full natural 11.8s unhurried leg!
};
const TUNNEL_HALF_MS = 560;
const BREATHER_HOLD_MS = 3800;

function spawnParticles(count: number, w: number, h: number, kind: WeatherKind): Particle[] {
  return Array.from({ length: count }, () => {
    const isRain = kind === 'monsoon_rain';
    const isLantern = kind === 'lanterns';
    const isSnow = kind === 'alpine_snow';
    return {
      x: Math.random() * w,
      y: isLantern ? h * (0.6 + Math.random() * 0.25) : Math.random() * h,
      vx: isRain ? -190 - Math.random() * 140 : isLantern ? -14 - Math.random() * 14 : -36 - Math.random() * 52,
      vy: isRain ? 580 + Math.random() * 240 : isSnow ? 32 + Math.random() * 44 : isLantern ? -16 - Math.random() * 18 : -6 + Math.random() * 14,
      size: isRain ? 1.5 : isLantern ? 3 + Math.random() * 3.5 : isSnow ? 1.8 + Math.random() * 2.4 : 1.5 + Math.random() * 2.4,
      alpha: isRain ? 0.28 + Math.random() * 0.28 : isLantern ? 0.55 + Math.random() * 0.4 : 0.22 + Math.random() * 0.36,
      phase: Math.random() * Math.PI * 2,
    };
  });
}

function particleColor(kind: WeatherKind, alpha: number): string {
  switch (kind) {
    case 'monsoon_rain':
      return `rgba(204, 224, 248, ${alpha})`;
    case 'alpine_snow':
      return `rgba(240, 248, 255, ${alpha})`;
    case 'spray':
      return `rgba(218, 250, 252, ${alpha})`;
    case 'mist':
    case 'river_mist':
      return `rgba(228, 242, 238, ${alpha * 0.52})`;
    case 'lanterns':
      return `rgba(255, 198, 92, ${alpha})`;
    case 'twilight_sparkles':
      return `rgba(255, 214, 230, ${alpha})`;
    default:
      return `rgba(255, 214, 146, ${alpha})`;
  }
}

export interface CameraDirectorProps {
  stations: readonly Station2DConfig[];
  onSpeedChange?: (kmph: number) => void;
  onShotChange?: (shot: CameraShot) => void;
}

/**
 * Multi-Angle 2D Camera Director.
 * Sequences 5 distinct cinematic shots across every natural 11.8s transit leg:
 * 1. Establishing Wide Side Shot (5-layer parallax + landmarks + birds)
 * 2. Low-Angle Hero Nose Shot (charging headlight beam along perspective rails)
 * 3. Passenger Window POV / 2026 Recap Billboard Pass (readable illuminated trackside board)
 * 4. High-Angle Bridge / Valley Pullback (epic scale framing)
 * 5. Braking Station Entry Shot (easeOutCubic deceleration + air-brake hiss + named StationPlatform)
 */
export function CameraDirector({ stations, onSpeedChange, onShotChange }: CameraDirectorProps) {
  const phase = useJourneyStore((s) => s.phase);
  const index = useJourneyStore((s) => s.currentStationIndex);
  const slowMoDone = useJourneyStore((s) => s.slowMoDone);
  const isMuted = useJourneyStore((s) => s.isMuted);

  const station = stations[index] ?? stations[0];
  const { sky, weather, ambient, biome } = station;

  const cloudRef = useRef<HTMLDivElement>(null);
  const horizonBackRef = useRef<HTMLDivElement>(null);
  const horizonFrontRef = useRef<HTMLDivElement>(null);
  const landmarkRef = useRef<HTMLDivElement>(null);
  const sleepersRef = useRef<HTMLDivElement>(null);
  const polesRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const speedRef = useRef(0);
  const targetSpeedRef = useRef(0);
  const distRef = useRef(0);
  const weatherRef = useRef<WeatherKind>(weather);
  weatherRef.current = weather;

  const [activeShot, setActiveShot] = useState<CameraShot>('wide');
  const [cutFlash, setCutFlash] = useState(0);
  const [tunnelOpacity, setTunnelOpacity] = useState(0);
  const [trainSpeed, setTrainSpeed] = useState(0);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [settleTick, setSettleTick] = useState(0);
  const [vp, setVp] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));

  const legTimersRef = useRef<number[]>([]);
  const tunnelTimersRef = useRef<number[]>([]);
  const transitioningRef = useRef(false);

  const clearLegTimers = () => {
    legTimersRef.current.forEach((id) => window.clearTimeout(id));
    legTimersRef.current = [];
  };
  const clearTunnelTimers = () => {
    tunnelTimersRef.current.forEach((id) => window.clearTimeout(id));
    tunnelTimersRef.current = [];
  };

  useEffect(() => () => {
    clearLegTimers();
    clearTunnelTimers();
  }, []);

  useEffect(() => {
    trainAudio.setMuted(isMuted);
  }, [isMuted]);

  useEffect(() => {
    trainAudio.setAmbient(ambient);
    distRef.current = 0;
  }, [ambient, index]);

  // Brief crisp dark cut frame between camera angles
  const switchShot = (next: CameraShot) => {
    setCutFlash(0.62);
    const id = window.setTimeout(() => {
      setActiveShot(next);
      onShotChange?.(next);
      setCutFlash(0);
    }, 150);
    legTimersRef.current.push(id);
  };

  // Master 60fps parallax + Canvas weather FX + dynamic km/h speedometer reporting
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let uiTick = 0;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let particles: Particle[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      setVp({ w: width, h: height });
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (canvas) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      }
      const count = weatherRef.current === 'monsoon_rain' ? 82 : weatherRef.current === 'lanterns' ? 24 : 38;
      particles = spawnParticles(count, width, height, weatherRef.current);
    };
    resize();
    window.addEventListener('resize', resize);

    let lastWeather = weatherRef.current;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const accel = targetSpeedRef.current > speedRef.current ? 1.45 : 1.75;
      speedRef.current += (targetSpeedRef.current - speedRef.current) * Math.min(1, dt * accel);
      if (Math.abs(speedRef.current - targetSpeedRef.current) < 0.004) {
        speedRef.current = targetSpeedRef.current;
      }

      const spd = speedRef.current;
      distRef.current += spd * 420 * dt;
      const d = distRef.current;

      if (cloudRef.current) {
        cloudRef.current.style.transform = `translate3d(${(-(d * 0.05 + now * 0.008) % 1600).toFixed(1)}px, 0, 0)`;
      }
      if (horizonBackRef.current) {
        horizonBackRef.current.style.transform = `translate3d(${(-(d * 0.12) % 1600).toFixed(1)}px, 0, 0)`;
      }
      if (horizonFrontRef.current) {
        horizonFrontRef.current.style.transform = `translate3d(${(-(d * 0.22) % 1600).toFixed(1)}px, 0, 0)`;
      }
      if (landmarkRef.current) {
        landmarkRef.current.style.transform = `translate3d(${(-(d * 0.4) % 1600).toFixed(1)}px, 0, 0)`;
      }
      if (sleepersRef.current) {
        sleepersRef.current.style.transform = `translate3d(${(-(d * 1.0) % 64).toFixed(1)}px, 0, 0)`;
      }
      if (polesRef.current) {
        polesRef.current.style.transform = `translate3d(${(-(d * 1.45) % 420).toFixed(1)}px, 0, 0)`;
      }

      trainAudio.setSpeed(spd);

      uiTick += dt;
      if (uiTick > 0.08) {
        uiTick = 0;
        setTrainSpeed(spd);
        onSpeedChange?.(spd < 0.018 ? 0 : Math.round(spd * 160));
      }

      if (lastWeather !== weatherRef.current) {
        lastWeather = weatherRef.current;
        const count = lastWeather === 'monsoon_rain' ? 82 : lastWeather === 'lanterns' ? 24 : 38;
        particles = spawnParticles(count, width, height, lastWeather);
      }

      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);
        const wKind = weatherRef.current;
        const isRain = wKind === 'monsoon_rain';
        const isMist = wKind === 'mist' || wKind === 'river_mist';
        const windPush = spd * 110;

        for (const p of particles) {
          p.x += (p.vx - windPush) * dt;
          p.y += p.vy * dt + (wKind === 'lanterns' ? Math.sin(now / 700 + p.phase) * 0.14 : 0);

          if (p.x < -40) p.x = width + 40;
          if (p.y > height + 30) { p.y = -20; p.x = Math.random() * width; }
          if (p.y < -30) { p.y = wKind === 'lanterns' ? height * 0.88 : height + 20; p.x = Math.random() * width; }

          if (isRain) {
            ctx.strokeStyle = particleColor(wKind, p.alpha);
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - 10 - spd * 8, p.y + 22);
            ctx.stroke();
          } else if (isMist) {
            const rad = p.size * 15;
            const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
            g.addColorStop(0, particleColor(wKind, p.alpha * 0.45));
            g.addColorStop(1, particleColor(wKind, 0));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = particleColor(wKind, p.alpha);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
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
  }, [onSpeedChange]);

  // Multi-angle leg choreography
  useEffect(() => {
    clearLegTimers();

    if (phase === 'climax' || phase === 'credits') {
      targetSpeedRef.current = 0;
      setDoorsOpen(true);
      setActiveShot('arrival');
      setTunnelOpacity(0);
      return;
    }

    // Resume after user answers station question -> doors shut -> horn -> tunnel/next leg
    if (phase === 'transit' && slowMoDone && !transitioningRef.current) {
      transitioningRef.current = true;
      clearTunnelTimers();
      setDoorsOpen(false);
      trainAudio.playDoorChime();

      const t1 = window.setTimeout(() => {
        trainAudio.playHorn();
        targetSpeedRef.current = 1.0;
        if (station.tunnelAfter) trainAudio.playTunnelWhoosh();
        setTunnelOpacity(station.tunnelAfter ? 1 : 0.94);
      }, 360);

      const t2 = window.setTimeout(() => {
        useJourneyStore.getState().advanceStation();
        const reveal = window.setTimeout(() => {
          setTunnelOpacity(0);
          transitioningRef.current = false;
          setSettleTick((n) => n + 1);
        }, 120);
        tunnelTimersRef.current.push(reveal);
      }, 360 + TUNNEL_HALF_MS);

      tunnelTimersRef.current.push(t1, t2);
      return;
    }

    // Fresh leg start -> run all 5 cinematic camera cuts!
    if (phase === 'transit' && !slowMoDone && !transitioningRef.current) {
      setDoorsOpen(false);
      setActiveShot('wide');
      onShotChange?.('wide');
      targetSpeedRef.current = 0.92;

      const tNose = window.setTimeout(() => switchShot('nose'), LEG_TIMINGS.wideEnd);
      const tPov = window.setTimeout(() => switchShot('pov'), LEG_TIMINGS.noseEnd);
      const tValley = window.setTimeout(() => {
        targetSpeedRef.current = 0.98;
        switchShot('valley');
      }, LEG_TIMINGS.povEnd);

      // Braking Station Entry Shot with pneumatic air-brake hiss!
      const tArrival = window.setTimeout(() => {
        trainAudio.playAirBrake();
        targetSpeedRef.current = 0;
        switchShot('arrival');
      }, LEG_TIMINGS.valleyEnd);

      // Halted at named Indian Railways Platform!
      const tHalt = window.setTimeout(() => {
        targetSpeedRef.current = 0;
        setDoorsOpen(true);
        trainAudio.playStationBell();
        trainAudio.playDoorChime();

        if (station.prompts.length === 0) {
          // Scenic breather stop (AUGUST — Agra Taj Mahal): pause peacefully, then depart!
          const tLeave = window.setTimeout(() => {
            transitioningRef.current = true;
            clearTunnelTimers();
            setDoorsOpen(false);
            trainAudio.playDoorChime();
            const tw = window.setTimeout(() => {
              trainAudio.playHorn();
              setTunnelOpacity(0.94);
            }, 340);
            const tNext = window.setTimeout(() => {
              useJourneyStore.getState().advanceStation();
              const rv = window.setTimeout(() => {
                setTunnelOpacity(0);
                transitioningRef.current = false;
                setSettleTick((n) => n + 1);
              }, 120);
              tunnelTimersRef.current.push(rv);
            }, 340 + TUNNEL_HALF_MS);
            tunnelTimersRef.current.push(tw, tNext);
          }, BREATHER_HOLD_MS);
          legTimersRef.current.push(tLeave);
        } else {
          useJourneyStore.getState().syncFrame({
            phase: 'slowmo',
            stationProgress: 0.92,
            timeScale: { current: 0.25, target: 0.25 },
          });
        }
      }, LEG_TIMINGS.arrivalEnd);

      legTimersRef.current.push(tNose, tPov, tValley, tArrival, tHalt);
    }

    if (phase === 'slowmo') {
      targetSpeedRef.current = 0;
      setDoorsOpen(true);
      setActiveShot('arrival');
    }

    return clearLegTimers;
  }, [phase, slowMoDone, index, settleTick, station.prompts.length, station.tunnelAfter]);

  const inClimax = phase === 'climax' || phase === 'credits';
  const showPlatform = activeShot === 'arrival' || phase === 'slowmo' || inClimax;
  const passengerMode: 'waiting' | 'boarding' | 'offboarding' = inClimax
    ? 'offboarding'
    : phase === 'slowmo'
      ? 'boarding'
      : 'waiting';

  const valleyScale = activeShot === 'valley';
  const showLetterboxBars = activeShot === 'nose' || activeShot === 'valley';
  const baseLandmarkScale = Math.min(1.06, Math.max(0.56, (vp.h * 0.46) / 460));
  const landmarkScale = valleyScale ? Math.min(1.22, baseLandmarkScale * 1.28) : baseLandmarkScale;
  const fullTrainW = Math.min(940, vp.w * 1.18);
  const trainScale = valleyScale ? Math.min(0.62, 520 / Math.max(1, fullTrainW)) : 1;
  const fullWireOffset = fullTrainW * 0.140;
  const wireShiftY = fullWireOffset * (1 - trainScale);

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1, overflow: 'hidden', background: sky.top }}>
      {/* ==================== MAIN SIDE / VALLEY / ARRIVAL LAYERED STAGE ==================== */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 1,
          opacity: activeShot === 'nose' || activeShot === 'pov' ? 0 : 1,
          transition: 'opacity 180ms ease',
        }}
      >
        {/* Layer 1 (0.05×): Cohesive Pure 2D Sky + Celestial Body + Drifting Clouds + Birds */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(180deg, ${sky.top} 0%, ${sky.mid} 52%, ${sky.bottom} 100%)`,
            transition: 'background 900ms ease',
          }}
        >
          {sky.celestial !== 'none' && (
            <div
              style={{
                position: 'absolute',
                left: `${sky.sunPos[0]}%`,
                top: `${sky.sunPos[1]}%`,
                width: sky.celestial === 'moon' ? 76 : 114,
                height: sky.celestial === 'moon' ? 76 : 114,
                borderRadius: '50%',
                transform: 'translate(-50%, -50%)',
                background: sky.sunColor,
                boxShadow: `0 0 92px 38px ${sky.sunColor}55, 0 0 185px 85px ${sky.sunColor}26`,
              }}
            />
          )}

          <div
            ref={cloudRef}
            style={{ position: 'absolute', top: '6%', left: 0, width: 3200, height: 220, opacity: sky.cloudOpacity, display: 'flex', willChange: 'transform' }}
          >
            {[0, 1].map((dup) => (
              <svg key={dup} viewBox="0 0 1600 220" style={{ width: 1600, height: 220, flexShrink: 0 }}>
                <g fill={sky.cloudColor}>
                  <ellipse cx="220" cy="86" rx="135" ry="26" />
                  <ellipse cx="285" cy="70" rx="82" ry="22" />
                  <ellipse cx="680" cy="128" rx="165" ry="30" />
                  <ellipse cx="760" cy="112" rx="95" ry="22" />
                  <ellipse cx="1180" cy="72" rx="150" ry="28" />
                </g>
              </svg>
            ))}
          </div>

          {sky.birds && (
            <svg viewBox="0 0 1600 260" style={{ position: 'absolute', top: '12%', left: 0, width: '100%', height: 220, pointerEvents: 'none', animation: 'birdGlide 26s linear infinite' }}>
              <g stroke="#1a1c29" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.65">
                <path d="M220 90 Q228 80 236 90 Q244 80 252 90" />
                <path d="M262 110 Q268 102 274 110 Q280 102 286 110" />
                <path d="M1040 80 Q1046 72 1052 80 Q1058 72 1064 80" />
              </g>
            </svg>
          )}
        </div>

        {/* Layer 2 (0.18×): Far atmospheric ridges */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: '16vh',
            height: '38vh',
            overflow: 'hidden',
            pointerEvents: 'none',
          }}
        >
          <div ref={horizonBackRef} style={{ position: 'absolute', bottom: 0, left: 0, width: 3200, height: '100%', display: 'flex', willChange: 'transform' }}>
            {[0, 1].map((dup) => (
              <svg key={dup} viewBox="0 0 1600 320" preserveAspectRatio="none" style={{ width: 1600, height: '100%', flexShrink: 0 }}>
                <path d="M0 240 L180 140 L380 205 L610 112 L840 192 L1060 96 L1290 184 L1480 128 L1600 240 V320 H0 Z" fill={sky.horizonBackFill} opacity="0.72" />
              </svg>
            ))}
          </div>
          <div ref={horizonFrontRef} style={{ position: 'absolute', bottom: 0, left: 0, width: 3200, height: '82%', display: 'flex', willChange: 'transform' }}>
            {[0, 1].map((dup) => (
              <svg key={dup} viewBox="0 0 1600 260" preserveAspectRatio="none" style={{ width: 1600, height: '100%', flexShrink: 0 }}>
                <path d="M0 210 Q220 135 460 195 T980 175 T1420 195 L1600 210 V260 H0 Z" fill={sky.horizonFill} opacity="0.88" />
              </svg>
            ))}
          </div>
        </div>

        {/* Layer 3 (0.40×): Seamless Monumental Indian Landmark Silhouette (exact 1600×460 ratio, 4 tiles cover ultrawide) */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '50%',
            bottom: '16vh',
            width: 6400,
            height: 460,
            marginLeft: -2400,
            transformOrigin: '50% 100%',
            transform: `scale(${landmarkScale.toFixed(3)})`,
            pointerEvents: 'none',
            filter: inClimax ? 'brightness(0.55)' : 'none',
            transition: 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1), filter 600ms ease',
          }}
        >
          <div ref={landmarkRef} style={{ position: 'absolute', bottom: 0, left: 0, width: 6400, height: 460, display: 'flex', willChange: 'transform' }}>
            {[0, 1, 2, 3].map((dup) => (
              <div key={`${biome}-${dup}`} style={{ width: 1600, height: 460, flexShrink: 0 }}>
                <LandmarkArt id={biome} />
              </div>
            ))}
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 96, background: `linear-gradient(180deg, transparent 0%, ${sky.hazeColor} 100%)` }} />
        </div>

        {/* Layer 4 (1.00×): Ballast bed, sleepers, steel rails */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '18vh',
            minHeight: 112,
            background: `linear-gradient(180deg, ${sky.groundFill} 0%, #080b18 100%)`,
            overflow: 'hidden',
          }}
        >
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 22, background: '#1e222e' }} />
          <div
            ref={sleepersRef}
            style={{
              position: 'absolute',
              top: 4,
              left: 0,
              width: 'calc(100% + 128px)',
              height: 12,
              backgroundImage: 'repeating-linear-gradient(90deg, #3c342e 0px, #3c342e 16px, transparent 16px, transparent 64px)',
              willChange: 'transform',
            }}
          />
          <div style={{ position: 'absolute', top: 6, left: 0, right: 0, height: 4, background: 'linear-gradient(180deg, #d8e1ed, #6f7a8a)' }} />
        </div>

        {/* Overhead catenary wire — pure GPU translate3d keeping flush alignment with pantograph! */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: `calc(max(102px, calc(18vh - 14px)) + ${fullWireOffset.toFixed(1)}px)`,
            height: 2,
            background: showPlatform ? 'rgba(18, 22, 34, 0.36)' : 'rgba(18, 22, 34, 0.58)',
            zIndex: 4,
            transform: `translate3d(0, ${wireShiftY.toFixed(1)}px, 0)`,
            transition: 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1)',
            willChange: 'transform',
            pointerEvents: 'none',
          }}
        />

        {/* Authentic Named Station Platform (during arrival / slowmo / finale) */}
        <StationPlatform station={station} visible={showPlatform} passengerMode={passengerMode} />

        {/* Hero Vande Bharat Express — pure GPU scale (zero layout thrash during valley pullback!) */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 'max(102px, calc(18vh - 14px))',
            width: `${fullTrainW.toFixed(0)}px`,
            transformOrigin: '50% 94%',
            transform: `translate3d(-50%, 0, 0) scale(${trainScale.toFixed(3)})`,
            transition: 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1)',
            willChange: 'transform',
            zIndex: 5,
            pointerEvents: 'none',
          }}
        >
          <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={doorsOpen} />
        </div>

        {/* Layer 5 (1.45×): Catenary masts (hidden while halted at covered station platform) */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 7,
            overflow: 'hidden',
            pointerEvents: 'none',
            opacity: showPlatform ? 0 : 1,
            transition: 'opacity 320ms ease',
          }}
        >
          <div ref={polesRef} style={{ position: 'absolute', left: 0, bottom: '15vh', width: 'calc(100% + 840px)', height: '54vh', display: 'flex', willChange: 'transform' }}>
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} style={{ width: 420, height: '100%', flexShrink: 0, position: 'relative' }}>
                <div style={{ position: 'absolute', left: 160, bottom: 0, width: 8, height: '92%', background: 'rgba(10,14,26,0.72)' }} />
                <div style={{ position: 'absolute', left: 160, top: '14%', width: 72, height: 5, background: 'rgba(10,14,26,0.65)' }} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ==================== SHOT 2: LOW-ANGLE HERO NOSE SHOT ==================== */}
      {activeShot === 'nose' && <HeroNoseShot station={station} />}

      {/* ==================== SHOT 3: PASSENGER WINDOW POV / 2026 RECAP BILLBOARD ==================== */}
      {activeShot === 'pov' && <RecapBillboardShot station={station} />}

      {/* Lightweight Canvas weather FX across ALL shots */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 8,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
        }}
      />

      {/* Cinematic Letterbox Bars squeezing smoothly during hero nose & valley shots */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: showLetterboxBars ? 'clamp(28px, 6vh, 52px)' : 0,
          background: '#03050a',
          zIndex: 12,
          transition: 'height 420ms cubic-bezier(0.22, 1, 0.36, 1)',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: showLetterboxBars ? 'clamp(28px, 6vh, 52px)' : 0,
          background: '#03050a',
          zIndex: 12,
          transition: 'height 420ms cubic-bezier(0.22, 1, 0.36, 1)',
          pointerEvents: 'none',
        }}
      />

      {/* Subtle SVG <feTurbulence> film grain + warm vignette */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 13,
          pointerEvents: 'none',
          opacity: 0.055,
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 14,
          pointerEvents: 'none',
          boxShadow: 'inset 0 0 110px rgba(3,5,12,0.52)',
        }}
      />

      {/* Quick dark camera cut flash */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 17,
          background: '#03050a',
          opacity: cutFlash,
          transition: 'opacity 140ms ease',
          pointerEvents: 'none',
        }}
      />

      {/* Dark Tunnel Wipe between stations / climate zones */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 18,
          background: 'radial-gradient(circle at 50% 50%, #090e1d 0%, #000000 72%)',
          opacity: tunnelOpacity,
          transition: `opacity ${TUNNEL_HALF_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`,
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}
