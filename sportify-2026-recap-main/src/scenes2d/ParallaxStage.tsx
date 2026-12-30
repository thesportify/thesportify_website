import { useEffect, useRef, useState } from 'react';
import type { Station2DConfig, WeatherKind } from '../types/scene2d';
import { useJourneyStore } from '../state/useJourneyStore';
import { trainAudio } from '../audio/TrainAudioEngine';
import { LandmarkArt } from './landmarks';
import { VandeBharat2D } from './VandeBharat2D';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

const TRANSIT_MS = 6800; // Cruise out -> pure cinema -> smooth brake into station
const BREATHER_MS = 5600; // Station 08 Agra scenic breather
const TUNNEL_HALF_MS = 550; // Crisp 1.1s dark tunnel wipe between climate zones

function spawnParticles(count: number, w: number, h: number, kind: WeatherKind): Particle[] {
  return Array.from({ length: count }, () => {
    const isRain = kind === 'monsoon_rain';
    const isLantern = kind === 'lanterns';
    const isSnow = kind === 'alpine_snow';
    return {
      x: Math.random() * w,
      y: isLantern ? h * (0.64 + Math.random() * 0.25) : Math.random() * h,
      vx: isRain ? -180 - Math.random() * 140 : isLantern ? -18 - Math.random() * 14 : -40 - Math.random() * 55,
      vy: isRain ? 560 + Math.random() * 260 : isSnow ? 34 + Math.random() * 44 : isLantern ? -16 - Math.random() * 18 : -6 + Math.random() * 16,
      size: isRain ? 1.5 : isLantern ? 3 + Math.random() * 3.5 : isSnow ? 1.8 + Math.random() * 2.4 : 1.5 + Math.random() * 2.6,
      alpha: isRain ? 0.28 + Math.random() * 0.28 : isLantern ? 0.55 + Math.random() * 0.4 : 0.2 + Math.random() * 0.4,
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
      return `rgba(225, 240, 236, ${alpha * 0.65})`;
    case 'lanterns':
      return `rgba(255, 198, 92, ${alpha})`;
    case 'twilight_sparkles':
      return `rgba(255, 214, 230, ${alpha})`;
    default:
      return `rgba(255, 214, 146, ${alpha})`;
  }
}

export interface ParallaxStageProps {
  stations: readonly Station2DConfig[];
}

/**
 * Pure 2D 5-Layer GPU-accelerated Parallax Engine (zero WebGL / zero video / zero raster landmark images).
 * Layer 1 (0.05×): Sky gradient, sun/moon glow, painted clouds, subtle SVG <feTurbulence> grain.
 * Layer 2 (0.18×): Far atmospheric mountain ridges / ocean / dunes.
 * Layer 3 (0.40×): Unmistakable SVG landmark silhouette for the active station.
 * Layer 4 (1.00×): Ballast, sleepers, steel rails, overhead wire, and <VandeBharat2D />.
 * Layer 5 (1.45×): Overhead electric catenary masts whipping past + lightweight Canvas weather FX.
 */
export function ParallaxStage({ stations }: ParallaxStageProps) {
  const phase = useJourneyStore((s) => s.phase);
  const index = useJourneyStore((s) => s.currentStationIndex);
  const slowMoDone = useJourneyStore((s) => s.slowMoDone);
  const isMuted = useJourneyStore((s) => s.isMuted);

  const station = stations[index] ?? stations[0];
  const { sky, weather, ambient, biome } = station;

  // Refs for zero-rerender 60fps translate3d scrolling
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

  // Discrete React props updated gently for VandeBharat2D
  const [trainSpeed, setTrainSpeed] = useState(0);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [tunnelOpacity, setTunnelOpacity] = useState(0);
  const [settleTick, setSettleTick] = useState(0);

  const timersRef = useRef<number[]>([]);
  const tunnelTimersRef = useRef<number[]>([]);
  const transitioningRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const clearTunnelTimers = () => {
    tunnelTimersRef.current.forEach((id) => window.clearTimeout(id));
    tunnelTimersRef.current = [];
  };

  useEffect(() => () => {
    clearTimers();
    clearTunnelTimers();
  }, []);

  // Sync mute & ambient sound bed cleanly with store
  useEffect(() => {
    trainAudio.setMuted(isMuted);
  }, [isMuted]);

  // Respawn particles cleanly if station weather changed; reset landmark scroll softly on station switch
  useEffect(() => {
    trainAudio.setAmbient(ambient);
    distRef.current = 0;
  }, [ambient, index]);

  // Main 60fps parallax + Canvas weather loop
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
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (canvas) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      }
      const count = weatherRef.current === 'monsoon_rain' ? 75 : weatherRef.current === 'lanterns' ? 24 : 38;
      particles = spawnParticles(count, width, height, weatherRef.current);
    };
    resize();
    window.addEventListener('resize', resize);

    let lastWeather = weatherRef.current;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      // Smooth velocity easing (crawl out -> cruise -> gentle brake)
      const accel = targetSpeedRef.current > speedRef.current ? 1.5 : 2.1;
      speedRef.current += (targetSpeedRef.current - speedRef.current) * Math.min(1, dt * accel);
      if (Math.abs(speedRef.current - targetSpeedRef.current) < 0.004) {
        speedRef.current = targetSpeedRef.current;
      }

      const spd = speedRef.current;
      const pxPerSec = spd * 420;
      distRef.current += pxPerSec * dt;
      const d = distRef.current;

      // Layer 1 (0.05×): Clouds
      if (cloudRef.current) {
        const x = -(d * 0.05 + now * 0.008) % 1600;
        cloudRef.current.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      }
      // Layer 2 (0.18×): Far atmospheric ridges
      if (horizonBackRef.current) {
        horizonBackRef.current.style.transform = `translate3d(${(-(d * 0.12) % 1600).toFixed(1)}px, 0, 0)`;
      }
      if (horizonFrontRef.current) {
        horizonFrontRef.current.style.transform = `translate3d(${(-(d * 0.22) % 1600).toFixed(1)}px, 0, 0)`;
      }
      // Layer 3 (0.40×): Unmistakable station landmark
      if (landmarkRef.current) {
        landmarkRef.current.style.transform = `translate3d(${(-(d * 0.4) % 1600).toFixed(1)}px, 0, 0)`;
      }
      // Layer 4 (1.00×): Ballast sleepers
      if (sleepersRef.current) {
        sleepersRef.current.style.transform = `translate3d(${(-(d * 1.0) % 64).toFixed(1)}px, 0, 0)`;
      }
      // Layer 5 (1.45×): Overhead electric catenary masts whipping past
      if (polesRef.current) {
        polesRef.current.style.transform = `translate3d(${(-(d * 1.45) % 420).toFixed(1)}px, 0, 0)`;
      }

      // Sync Web Audio train hum + dynamic rail clack cadence
      trainAudio.setSpeed(spd);

      // Update VandeBharat2D React prop sparingly (~12Hz)
      uiTick += dt;
      if (uiTick > 0.08) {
        uiTick = 0;
        setTrainSpeed(spd);
      }

      // Respawn particles cleanly if station weather changed
      if (lastWeather !== weatherRef.current) {
        lastWeather = weatherRef.current;
        const count = lastWeather === 'monsoon_rain' ? 75 : lastWeather === 'lanterns' ? 24 : 38;
        particles = spawnParticles(count, width, height, lastWeather);
      }

      // Lightweight Canvas weather FX
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);
        const wKind = weatherRef.current;
        const isRain = wKind === 'monsoon_rain';
        const isMist = wKind === 'mist' || wKind === 'river_mist';
        const windPush = spd * 110;

        for (const p of particles) {
          p.x += (p.vx - windPush) * dt;
          p.y += p.vy * dt + (wKind === 'lanterns' ? Math.sin(now / 700 + p.phase) * 0.15 : 0);

          if (p.x < -40) p.x = width + 40;
          if (p.y > height + 30) {
            p.y = -20;
            p.x = Math.random() * width;
          }
          if (p.y < -30) {
            p.y = wKind === 'lanterns' ? height * 0.88 : height + 20;
            p.x = Math.random() * width;
          }

          ctx.fillStyle = particleColor(wKind, p.alpha);
          ctx.strokeStyle = particleColor(wKind, p.alpha);

          if (isRain) {
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - 10 - spd * 8, p.y + 22);
            ctx.stroke();
          } else if (isMist) {
            const rad = p.size * 14;
            const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
            g.addColorStop(0, particleColor(wKind, p.alpha * 0.42));
            g.addColorStop(1, particleColor(wKind, 0));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
            ctx.fill();
          } else {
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
  }, []);

  // Station choreography: accelerate -> pure cinema cruise -> brake to halt -> open doors -> slowmo prompt
  useEffect(() => {
    clearTimers();
    if (phase === 'landing') {
      targetSpeedRef.current = 0;
      setDoorsOpen(true);
      setTunnelOpacity(0);
      return;
    }

    if (phase === 'climax' || phase === 'credits') {
      targetSpeedRef.current = 0;
      setDoorsOpen(true);
      setTunnelOpacity(0);
      return;
    }

    // Resume after user answers station question -> close doors -> horn -> accelerate -> advance!
    if (phase === 'transit' && slowMoDone && !transitioningRef.current) {
      transitioningRef.current = true;
      clearTunnelTimers();
      setDoorsOpen(false);
      trainAudio.playDoorChime();

      const t1 = window.setTimeout(() => {
        targetSpeedRef.current = 1.05;
        if (station.tunnelAfter) {
          trainAudio.playTunnelWhoosh();
          setTunnelOpacity(1);
        } else {
          setTunnelOpacity(0.92);
        }
      }, 280);

      const t2 = window.setTimeout(() => {
        const store = useJourneyStore.getState();
        store.advanceStation();
        // Keep fade timer in tunnelTimersRef so index change cleanup NEVER cancels it!
        const fade = window.setTimeout(() => {
          setTunnelOpacity(0);
          transitioningRef.current = false;
          setSettleTick((n) => n + 1);
        }, 120);
        tunnelTimersRef.current.push(fade);
      }, 280 + TUNNEL_HALF_MS);

      tunnelTimersRef.current.push(t1, t2);
      return;
    }

    // Fresh station transit start -> smooth cruise -> brake to halt (or scenic breather auto-advance!)
    if (phase === 'transit' && !slowMoDone && !transitioningRef.current) {
      setDoorsOpen(false);
      targetSpeedRef.current = station.prompts.length === 0 ? 0.58 : 0.96;

      if (station.prompts.length === 0) {
        // Scenic breather stop (Station 08 Agra Taj Mahal) — pure visual + milestone badge, no question!
        const nextT = window.setTimeout(() => {
          transitioningRef.current = true;
          clearTunnelTimers();
          if (station.tunnelAfter) trainAudio.playTunnelWhoosh();
          setTunnelOpacity(0.92);
          const swapT = window.setTimeout(() => {
            useJourneyStore.getState().advanceStation();
            const revealT = window.setTimeout(() => {
              setTunnelOpacity(0);
              transitioningRef.current = false;
              setSettleTick((n) => n + 1);
            }, 120);
            tunnelTimersRef.current.push(revealT);
          }, TUNNEL_HALF_MS);
          tunnelTimersRef.current.push(swapT);
        }, BREATHER_MS);
        timersRef.current.push(nextT);
      } else {
        // Begin braking smoothly before stop
        const brakeAt = window.setTimeout(() => {
          targetSpeedRef.current = 0;
        }, TRANSIT_MS - 1900);

        // Halted at station -> open doors & flip store phase to 'slowmo' (triggers LetterboxHUD!)
        const stopAt = window.setTimeout(() => {
          targetSpeedRef.current = 0;
          setDoorsOpen(true);
          trainAudio.playDoorChime();
          useJourneyStore.getState().syncFrame({
            phase: 'slowmo',
            stationProgress: 0.9,
            timeScale: { current: 0.25, target: 0.25 },
          });
        }, TRANSIT_MS);

        timersRef.current.push(brakeAt, stopAt);
      }
    }

    if (phase === 'slowmo') {
      targetSpeedRef.current = 0;
      setDoorsOpen(true);
    }

    return clearTimers;
  }, [phase, slowMoDone, index, settleTick, station.prompts.length, station.tunnelAfter]);

  const inClimax = phase === 'climax' || phase === 'credits';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1,
        overflow: 'hidden',
        background: sky.top,
        transform: 'translateZ(0)',
      }}
    >
      {/* Layer 1 (0.05×): Smoothly cross-faded time-of-day sky gradient, celestial body & clouds */}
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
              width: sky.celestial === 'moon' ? 76 : 112,
              height: sky.celestial === 'moon' ? 76 : 112,
              borderRadius: '50%',
              transform: 'translate(-50%, -50%)',
              background: sky.sunColor,
              boxShadow: `0 0 90px 38px ${sky.sunColor}55, 0 0 180px 80px ${sky.sunColor}26`,
              transition: 'all 900ms ease',
            }}
          />
        )}

        {/* Drifting painted clouds */}
        <div
          ref={cloudRef}
          style={{
            position: 'absolute',
            top: '6%',
            left: 0,
            width: 3200,
            height: 220,
            opacity: sky.cloudOpacity,
            willChange: 'transform',
            display: 'flex',
          }}
        >
          {[0, 1].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 220" style={{ width: 1600, height: 220, flexShrink: 0 }}>
              <g fill={sky.cloudColor}>
                <ellipse cx="220" cy="86" rx="135" ry="26" />
                <ellipse cx="285" cy="70" rx="82" ry="22" />
                <ellipse cx="680" cy="128" rx="165" ry="30" />
                <ellipse cx="760" cy="112" rx="95" ry="22" />
                <ellipse cx="1180" cy="72" rx="150" ry="28" />
                <ellipse cx="1260" cy="58" rx="88" ry="20" />
              </g>
            </svg>
          ))}
        </div>
      </div>

      {/* Layer 2 (0.18×): Far atmospheric horizon ridges */}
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
        <div
          ref={horizonBackRef}
          style={{ position: 'absolute', bottom: 0, left: 0, width: 3200, height: '100%', display: 'flex', willChange: 'transform' }}
        >
          {[0, 1].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 320" preserveAspectRatio="none" style={{ width: 1600, height: '100%', flexShrink: 0 }}>
              <path
                d="M0 240 L180 140 L380 205 L610 112 L840 192 L1060 96 L1290 184 L1480 128 L1600 240 V320 H0 Z"
                fill={sky.horizonBackFill}
                opacity="0.72"
              />
            </svg>
          ))}
        </div>
        <div
          ref={horizonFrontRef}
          style={{ position: 'absolute', bottom: 0, left: 0, width: 3200, height: '82%', display: 'flex', willChange: 'transform' }}
        >
          {[0, 1].map((dup) => (
            <svg key={dup} viewBox="0 0 1600 260" preserveAspectRatio="none" style={{ width: 1600, height: '100%', flexShrink: 0 }}>
              <path
                d="M0 210 Q220 135 460 195 T980 175 T1420 195 L1600 210 V260 H0 Z"
                fill={sky.horizonFill}
                opacity="0.88"
              />
            </svg>
          ))}
        </div>
      </div>

      {/* Layer 3 (0.40×): Unmistakable Active Station Indian Monument Silhouette + soft distance haze */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: '16vh',
          height: 'clamp(220px, 46vh, 440px)',
          overflow: 'hidden',
          pointerEvents: 'none',
          filter: inClimax ? 'brightness(0.55)' : 'none',
          transition: 'filter 600ms ease',
        }}
      >
        <div
          ref={landmarkRef}
          style={{ position: 'absolute', bottom: 0, left: 0, width: 3200, height: '100%', display: 'flex', willChange: 'transform' }}
        >
          {[0, 1].map((dup) => (
            <div key={`${biome}-${dup}`} style={{ width: 1600, height: '100%', flexShrink: 0 }}>
              <LandmarkArt id={biome} />
            </div>
          ))}
        </div>
        {/* Soft distance fog blend */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '22%',
            background: `linear-gradient(180deg, transparent 0%, ${sky.hazeColor} 100%)`,
          }}
        />
      </div>

      {/* Layer 4 (1.00×): Ground ballast bed, sleepers, steel rails, overhead wire & VandeBharat2D */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: '18vh',
          minHeight: 112,
          background: `linear-gradient(180deg, ${sky.groundFill} 0%, #090d1a 100%)`,
          overflow: 'hidden',
        }}
      >
        {/* Gravel ballast strip */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 22, background: '#1e222e' }} />
        {/* Scrolling timber sleepers */}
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
        {/* Crisp steel rail line */}
        <div style={{ position: 'absolute', top: 6, left: 0, right: 0, height: 4, background: 'linear-gradient(180deg, #d8e1ed, #6f7a8a)' }} />
      </div>

      {/* Overhead catenary wire matching pantograph height */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 'calc(18vh + clamp(98px, 14vw, 184px))',
          height: 2,
          background: 'rgba(18, 22, 34, 0.55)',
          pointerEvents: 'none',
        }}
      />

      {/* Hero Vande Bharat Express */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          bottom: 'max(102px, calc(18vh - 14px))',
          width: 'min(940px, 118vw)',
          transform: 'translate3d(-50%, 0, 0)',
          zIndex: 5,
          pointerEvents: 'none',
        }}
      >
        <VandeBharat2D speed={trainSpeed} headlightOn doorOpen={doorsOpen} />
      </div>

      {/* Layer 5 (1.45×): Foreground electric catenary poles whipping past */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 7,
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
      >
        <div
          ref={polesRef}
          style={{
            position: 'absolute',
            left: 0,
            bottom: '15vh',
            width: 'calc(100% + 840px)',
            height: '54vh',
            display: 'flex',
            willChange: 'transform',
          }}
        >
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} style={{ width: 420, height: '100%', flexShrink: 0, position: 'relative' }}>
              <div
                style={{
                  position: 'absolute',
                  left: 160,
                  bottom: 0,
                  width: 8,
                  height: '92%',
                  background: 'rgba(10, 14, 26, 0.72)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: 160,
                  top: '14%',
                  width: 72,
                  height: 5,
                  background: 'rgba(10, 14, 26, 0.65)',
                }}
              />
            </div>
          ))}
        </div>

        {/* Lightweight HTML5 Canvas Weather Particles */}
        <canvas
          ref={canvasRef}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            display: 'block',
          }}
        />
      </div>

      {/* Subtle SVG <feTurbulence> film grain overlay */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9,
          pointerEvents: 'none',
          opacity: 0.05,
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      {/* Smooth Dark Tunnel Wipe Transition between climate zones / stops */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 18,
          pointerEvents: 'none',
          opacity: tunnelOpacity,
          transition: `opacity ${TUNNEL_HALF_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`,
          background: 'radial-gradient(circle at 50% 50%, #090e1d 0%, #000000 72%)',
        }}
      />
    </div>
  );
}
