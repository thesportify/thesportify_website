import { useCallback, useEffect, useRef, useState } from 'react';
import type { VideoStationConfig } from '../types/video';
import { useJourneyStore } from '../state/useJourneyStore';
import { audioEngine } from './AudioEngine';

const TUNNEL_HALF_MS = 600; // 1.2s total tunnel crossfade (600ms fade in + 600ms fade out)
const FALLBACK_TRANSIT_MS = 6200; // Smooth pacing while testing before MP4 files are added

/** Bespoke atmospheric cinema palettes for each Indian railway biome (used when .mp4 is absent). */
const BIOME_BACKDROPS: Record<string, { sky: string; accent: string; glowPos: string }> = {
  chenab_bridge: {
    sky: 'linear-gradient(160deg, #0b1830 0%, #243b5e 42%, #7c8ca3 74%, #d19b72 100%)',
    accent: 'rgba(255, 189, 122, 0.32)',
    glowPos: '22% 62%',
  },
  kalka_shimla: {
    sky: 'linear-gradient(165deg, #162942 0%, #3d5a78 46%, #8da6bd 78%, #dce7f2 100%)',
    accent: 'rgba(220, 238, 255, 0.28)',
    glowPos: '74% 38%',
  },
  pamban_bridge: {
    sky: 'linear-gradient(170deg, #07386b 0%, #116f8e 48%, #4ab2bd 78%, #ffe2b3 100%)',
    accent: 'rgba(255, 224, 150, 0.34)',
    glowPos: '28% 42%',
  },
  thar_desert: {
    sky: 'linear-gradient(168deg, #271a38 0%, #9b4826 42%, #e68c3a 74%, #f5c77e 100%)',
    accent: 'rgba(255, 178, 86, 0.42)',
    glowPos: '62% 58%',
  },
  dudhsagar_falls: {
    sky: 'linear-gradient(165deg, #0d2b24 0%, #1f5446 46%, #598a74 78%, #cce3d6 100%)',
    accent: 'rgba(218, 248, 230, 0.3)',
    glowPos: '50% 48%',
  },
  konkan_monsoon: {
    sky: 'linear-gradient(170deg, #0b131f 0%, #1f2e40 48%, #3c5064 80%, #647b8c 100%)',
    accent: 'rgba(165, 198, 235, 0.25)',
    glowPos: '58% 32%',
  },
  western_ghats: {
    sky: 'linear-gradient(165deg, #102420 0%, #1f483a 48%, #4a7868 80%, #9cbab0 100%)',
    accent: 'rgba(182, 226, 210, 0.26)',
    glowPos: '38% 44%',
  },
  bogibeel_bridge: {
    sky: 'linear-gradient(168deg, #121536 0%, #4b2d56 44%, #a84e58 76%, #f0955a 100%)',
    accent: 'rgba(255, 154, 96, 0.36)',
    glowPos: '72% 62%',
  },
  araku_valley: {
    sky: 'linear-gradient(166deg, #18323e 0%, #376152 44%, #8d6847 78%, #dbb98b 100%)',
    accent: 'rgba(255, 214, 152, 0.32)',
    glowPos: '40% 52%',
  },
  himalayan_tunnels: {
    sky: 'linear-gradient(172deg, #040714 0%, #0d1a3d 48%, #1e2d5a 80%, #3a2344 100%)',
    accent: 'rgba(72, 215, 148, 0.28)',
    glowPos: '66% 52%',
  },
  mumbai_pune_ghat: {
    sky: 'linear-gradient(168deg, #161030 0%, #612642 44%, #c25b3e 76%, #f7b874 100%)',
    accent: 'rgba(255, 156, 78, 0.42)',
    glowPos: '76% 56%',
  },
  terminal_2026: {
    sky: 'linear-gradient(168deg, #121a3b 0%, #5c3a42 42%, #c4743b 74%, #f7d294 100%)',
    accent: 'rgba(255, 210, 128, 0.42)',
    glowPos: '50% 60%',
  },
};

const gpuLayer: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  transform: 'translateZ(0)',
  backfaceVisibility: 'hidden',
  willChange: 'transform, opacity',
};

function releaseVideo(el: HTMLVideoElement | null): void {
  if (!el) return;
  el.pause();
  el.removeAttribute('src');
  el.load();
}

export interface VideoStageProps {
  stations: readonly VideoStationConfig[];
}

export function VideoStage({ stations }: VideoStageProps) {
  const phase = useJourneyStore((s) => s.phase);
  const currentIndex = useJourneyStore((s) => s.currentStationIndex);
  const slowMoDone = useJourneyStore((s) => s.slowMoDone);

  // Two persistent <video> decoder slots (ping-ponged for zero-lag swaps)
  const slotARef = useRef<HTMLVideoElement | null>(null);
  const slotBRef = useRef<HTMLVideoElement | null>(null);
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const activeSlotRef = useRef<0 | 1>(0);

  // Tracks which URL is loaded in each slot + whether it errored (fallback mode)
  const slotSrcRef = useRef<[string, string]>(['', '']);
  const [videoReady, setVideoReady] = useState<[boolean, boolean]>([false, false]);
  const [videoError, setVideoError] = useState<[boolean, boolean]>([false, false]);
  const [posterOk, setPosterOk] = useState(true);

  // Dark 1.2s tunnel wipe overlay state
  const [tunnelOpacity, setTunnelOpacity] = useState(0);
  const [settleTick, setSettleTick] = useState(0);
  const transitioningRef = useRef(false);
  const prevPhaseRef = useRef(phase);
  const timersRef = useRef<number[]>([]);
  const fallbackTimerRef = useRef<number | null>(null);

  const station = stations[currentIndex] ?? stations[0];
  const nextStation = stations[currentIndex + 1];
  const backdrop = BIOME_BACKDROPS[station.biome] ?? BIOME_BACKDROPS.chenab_bridge;
  const activeFailed = videoError[activeSlot];
  const activeLoaded = videoReady[activeSlot];
  const inSlowMo = phase === 'slowmo';
  const inClimax = phase === 'climax' || phase === 'credits';

  const getVideo = (slot: 0 | 1) => (slot === 0 ? slotARef.current : slotBRef.current);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const loadSlot = useCallback((slot: 0 | 1, src: string) => {
    const el = getVideo(slot);
    if (!el || !src) return;
    if (slotSrcRef.current[slot] === src) return;

    slotSrcRef.current[slot] = src;
    setVideoReady((prev) => (slot === 0 ? [false, prev[1]] : [prev[0], false]));
    setVideoError((prev) => (slot === 0 ? [false, prev[1]] : [prev[0], false]));
    el.src = src;
    el.load();
  }, []);

  const disposeSlot = useCallback((slot: 0 | 1) => {
    const el = getVideo(slot);
    slotSrcRef.current[slot] = '';
    releaseVideo(el);
    setVideoReady((prev) => (slot === 0 ? [false, prev[1]] : [prev[0], false]));
    setVideoError((prev) => (slot === 0 ? [false, prev[1]] : [prev[0], false]));
  }, []);

  const safePlay = useCallback((el: HTMLVideoElement | null, rate = 1, loop = false) => {
    if (!el) return;
    el.muted = true;
    el.playsInline = true;
    el.loop = loop;
    el.playbackRate = rate;
    el.play().catch(() => {
      // Autoplay fallback retries on next user gesture
    });
  }, []);

  // Reset poster availability when station changes
  useEffect(() => {
    setPosterOk(true);
  }, [station.id]);

  // Cleanup all timers and release decoders on unmount
  useEffect(() => {
    return () => {
      clearTimers();
      releaseVideo(slotARef.current);
      releaseVideo(slotBRef.current);
    };
  }, [clearTimers]);

  // Continuous ambient AudioEngine sync (replaces R3F useFrame AudioSync)
  useEffect(() => {
    const scale = inSlowMo ? 0.25 : 1;
    audioEngine.updateAtmosphere(station.biome, phase, scale);
  }, [station.biome, phase, inSlowMo]);

  // Unlock videos on first user gesture if a browser blocked initial muted autoplay
  useEffect(() => {
    const unlock = () => {
      const el = getVideo(activeSlotRef.current);
      if (el && el.paused && slotSrcRef.current[activeSlotRef.current]) {
        el.play().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  // Handle initial load & replay reset (landing on Station 0, preload Station 1)
  useEffect(() => {
    if (phase === 'landing' && currentIndex === 0) {
      transitioningRef.current = false;
      clearTimers();
      setTunnelOpacity(0);
      activeSlotRef.current = 0;
      setActiveSlot(0);
      loadSlot(0, station.media.transitVideo);
      safePlay(getVideo(0), 1, true);
      if (nextStation) {
        loadSlot(1, nextStation.media.transitVideo);
      } else {
        disposeSlot(1);
      }
    }
  }, [phase, currentIndex, station.media.transitVideo, nextStation, loadSlot, disposeSlot, safePlay, clearTimers]);

  // Trigger smooth 1.2s dark tunnel crossfade to either slow-mo station stop OR next station
  const runTunnelTo = useCallback(
    (action: () => void) => {
      if (transitioningRef.current) return;
      transitioningRef.current = true;
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }

      const store = useJourneyStore.getState();
      store.syncFrame({
        phase: 'tunnel',
        stationProgress: 0.96,
        timeScale: { current: 1, target: 1 },
      });
      setTunnelOpacity(1);

      const mid = window.setTimeout(() => {
        action();
        const reveal = window.setTimeout(() => {
          setTunnelOpacity(0);
          transitioningRef.current = false;
          setSettleTick((t) => t + 1);
        }, 80);
        timersRef.current.push(reveal);
      }, TUNNEL_HALF_MS);
      timersRef.current.push(mid);
    },
    [],
  );

  // Swap buffers to Station N+1 (disposing previous station's src immediately for flat memory)
  const swapToNextStation = useCallback(() => {
    const store = useJourneyStore.getState();
    const curIdx = store.currentStationIndex;

    if (curIdx >= stations.length - 1) {
      // Station 12 -> TTE Climax (keep Station 12 stationVideo gently running behind climax UI)
      const active = activeSlotRef.current;
      const activeEl = getVideo(active);
      loadSlot(active, stations[curIdx].media.stationVideo);
      safePlay(activeEl, 0.75, true);
      store.advanceStation();
      return;
    }

    const prevSlot = activeSlotRef.current;
    const newSlot: 0 | 1 = prevSlot === 0 ? 1 : 0;
    const upcoming = stations[curIdx + 1];
    const afterUpcoming = stations[curIdx + 2];

    // Activate preloaded next station immediately
    activeSlotRef.current = newSlot;
    setActiveSlot(newSlot);
    if (slotSrcRef.current[newSlot] !== upcoming.media.transitVideo) {
      loadSlot(newSlot, upcoming.media.transitVideo);
    }
    const newEl = getVideo(newSlot);
    if (newEl) {
      newEl.currentTime = 0;
      safePlay(newEl, 1, false);
    }

    // Dispose previous station buffer to keep memory flat across all 12 stations
    disposeSlot(prevSlot);
    store.advanceStation();
    audioEngine.playChime();

    // Silently preload Station N+2 in the freed slot
    if (afterUpcoming) {
      const preloadTimer = window.setTimeout(() => {
        loadSlot(prevSlot, afterUpcoming.media.transitVideo);
      }, 250);
      timersRef.current.push(preloadTimer);
    }
  }, [stations, loadSlot, disposeSlot, safePlay]);

  // Transit video finished -> 1.2s tunnel -> either station slow-mo stop OR next station (if no prompts)
  const handleTransitComplete = useCallback(() => {
    const store = useJourneyStore.getState();
    if (store.phase !== 'transit' || store.slowMoDone) return;
    const cur = stations[store.currentStationIndex];
    if (!cur) return;

    if (cur.prompts.length === 0) {
      // Breather station (e.g., OCT Himalayan Tunnels): skip prompt, crossfade directly to next station
      runTunnelTo(() => swapToNextStation());
    } else {
      // Transition into slow-mo station stop video before showing LetterboxHUD
      runTunnelTo(() => {
        const slot = activeSlotRef.current;
        const el = getVideo(slot);
        loadSlot(slot, cur.media.stationVideo);
        if (el) {
          el.currentTime = 0;
          safePlay(el, 0.75, true);
        }
        useJourneyStore.getState().syncFrame({
          phase: 'slowmo',
          stationProgress: 0.92,
          timeScale: { current: 0.25, target: 0.25 },
        });
      });
    }
  }, [stations, runTunnelTo, swapToNextStation, loadSlot, safePlay]);

  // Handle entering transit fresh (Station N start) vs resuming after LetterboxHUD submit (slowMoDone === true)
  useEffect(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }

    if (phase === 'transit' && slowMoDone && !transitioningRef.current) {
      // User just answered the station stop question -> tunnel wipe -> advance to next station
      runTunnelTo(() => swapToNextStation());
      return;
    }

    if (phase === 'transit' && !slowMoDone && !transitioningRef.current) {
      const slot = activeSlotRef.current;
      const el = getVideo(slot);
      const justBoarded = prevPhaseRef.current === 'landing';
      if (slotSrcRef.current[slot] !== station.media.transitVideo) {
        loadSlot(slot, station.media.transitVideo);
      }
      if (el && !videoError[slot]) {
        if (justBoarded) el.currentTime = 0;
        safePlay(el, 1, false);
      }

      // Silently preload Station N+1 in the idle slot
      const preloadSlot: 0 | 1 = slot === 0 ? 1 : 0;
      if (nextStation) {
        loadSlot(preloadSlot, nextStation.media.transitVideo);
      } else {
        disposeSlot(preloadSlot);
      }

      // Ensure graceful cinema progression when real MP4 isn't dropped in yet
      if (videoError[slot] && !videoReady[slot]) {
        fallbackTimerRef.current = window.setTimeout(handleTransitComplete, FALLBACK_TRANSIT_MS);
      }
    }

    if (inClimax) {
      const slot = activeSlotRef.current;
      const el = getVideo(slot);
      if (el && !videoError[slot]) {
        el.loop = true;
        el.playbackRate = 0.65;
        el.play().catch(() => {});
      }
    }

    prevPhaseRef.current = phase;
  }, [
    phase,
    slowMoDone,
    inClimax,
    activeSlot,
    settleTick,
    station.media.transitVideo,
    nextStation,
    videoError,
    videoReady,
    loadSlot,
    disposeSlot,
    safePlay,
    runTunnelTo,
    swapToNextStation,
    handleTransitComplete,
  ]);

  const handleSlotEnded = (slot: 0 | 1) => {
    if (slot !== activeSlotRef.current) return;
    handleTransitComplete();
  };

  const handleSlotCanPlay = (slot: 0 | 1) => {
    setVideoReady((prev) => (slot === 0 ? [true, prev[1]] : [prev[0], true]));
    if (slot === activeSlotRef.current) {
      const el = getVideo(slot);
      if (phase === 'landing') safePlay(el, 1, true);
      else if (phase === 'slowmo' || inClimax) safePlay(el, 0.75, true);
      else if (phase === 'transit' && !slowMoDone) safePlay(el, 1, false);
    }
  };

  const handleSlotError = (slot: 0 | 1) => {
    // Only mark as fallback when an actual src is assigned
    if (!slotSrcRef.current[slot]) return;
    setVideoError((prev) => (slot === 0 ? [true, prev[1]] : [prev[0], true]));
    setVideoReady((prev) => (slot === 0 ? [false, prev[1]] : [prev[0], false]));
  };

  const showFallback = activeFailed || !activeLoaded;

  return (
    <>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1,
          overflow: 'hidden',
          background: '#050816',
          transform: 'translateZ(0)',
        }}
      >
        {/* Sleek Ken Burns cinema backdrop (renders real station photography immediately; seamlessly yields to MP4 when present) */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '-4%',
            opacity: showFallback ? 1 : 0,
            transition: 'opacity 450ms ease',
            background: backdrop.sky,
            animation: inSlowMo ? 'kenBurnsSlow 18s ease-in-out infinite alternate' : 'kenBurns 14s ease-in-out infinite alternate',
            transform: 'translateZ(0)',
            filter: inClimax ? 'brightness(0.58) saturate(1.12)' : inSlowMo ? 'brightness(0.84)' : 'none',
          }}
        >
          {/* Atmospheric cinema composition (shown only when neither .mp4 nor .jpg poster is present yet) */}
          {!posterOk && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: `radial-gradient(circle at ${backdrop.glowPos}, ${backdrop.accent} 0%, transparent 56%)`,
                }}
              />
              {/* Crisp layered cinematic landscape + viaduct + headlight silhouette */}
              <svg
                viewBox="0 0 1600 900"
                preserveAspectRatio="xMidYMid slice"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.72 }}
              >
                <defs>
                  <linearGradient id={`beam-${station.id}`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="rgba(255,220,150,0.68)" />
                    <stop offset="100%" stopColor="rgba(255,220,150,0)" />
                  </linearGradient>
                </defs>
                {/* Distant misty ridge */}
                <path
                  d="M0 540 L180 430 L340 490 L560 360 L790 460 L1020 340 L1270 440 L1460 370 L1600 450 L1600 900 L0 900 Z"
                  fill="rgba(5, 10, 24, 0.42)"
                />
                {/* Mid mountain / coast silhouette */}
                <path
                  d="M0 620 L260 510 L480 570 L740 470 L980 555 L1240 490 L1490 540 L1600 500 L1600 900 L0 900 Z"
                  fill="rgba(6, 10, 22, 0.65)"
                />
                {/* Elevated viaduct deck & piers */}
                <rect x="0" y="612" width="1600" height="14" fill="#090e1d" />
                {[110, 290, 470, 650, 830, 1010, 1190, 1370, 1520].map((px) => (
                  <rect key={px} x={px} y="626" width="24" height="274" fill="#070b18" />
                ))}
                {/* Stylized Vande Bharat silhouette + glowing headlight beam */}
                <polygon points="1030,602 1500,560 1500,624 1030,608" fill={`url(#beam-${station.id})`} />
                <path
                  d="M580 584 L992 584 C1014 584 1028 594 1036 608 L580 608 Z"
                  fill="#e6ebf2"
                />
                <rect x="580" y="596" width="446" height="4" fill="#ff7a14" />
                <rect x="580" y="601" width="450" height="3" fill="#0b1c48" />
                <circle cx="1028" cy="602" r="6" fill="#fff2cc" />
                {/* Dark foreground ridge */}
                <path
                  d="M0 720 Q400 660 800 715 T1600 680 L1600 900 L0 900 Z"
                  fill="rgba(3, 6, 15, 0.88)"
                />
              </svg>
              {/* Subtle centered location watermark so unpopulated stations still read clearly */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                }}
              >
                <span
                  className="font-display"
                  style={{
                    fontSize: 'clamp(28px, 6vw, 68px)',
                    color: 'rgba(247, 239, 220, 0.14)',
                    letterSpacing: '0.16em',
                    textTransform: 'uppercase',
                    textAlign: 'center',
                    padding: '0 24px',
                  }}
                >
                  {station.month} • {station.location.split(',')[0]}
                </span>
              </div>
            </div>
          )}
          {/* Crisp high-res 16:9 station cinema frame */}
          {posterOk && (
            <img
              src={station.media.poster}
              alt=""
              onError={() => setPosterOk(false)}
              style={{
                ...gpuLayer,
                opacity: 1,
              }}
            />
          )}
        </div>

        {/* Dual-Buffer Hardware-Accelerated Video Slot A */}
        <video
          ref={slotARef}
          playsInline
          muted
          preload="auto"
          disableRemotePlayback
          onCanPlay={() => handleSlotCanPlay(0)}
          onEnded={() => handleSlotEnded(0)}
          onError={() => handleSlotError(0)}
          style={{
            ...gpuLayer,
            opacity: activeSlot === 0 && videoReady[0] && !videoError[0] ? 1 : 0,
            transition: 'opacity 360ms ease',
            filter: inClimax ? 'brightness(0.62) saturate(1.08)' : inSlowMo ? 'brightness(0.84)' : 'none',
          }}
        />

        {/* Dual-Buffer Hardware-Accelerated Video Slot B */}
        <video
          ref={slotBRef}
          playsInline
          muted
          preload="auto"
          disableRemotePlayback
          onCanPlay={() => handleSlotCanPlay(1)}
          onEnded={() => handleSlotEnded(1)}
          onError={() => handleSlotError(1)}
          style={{
            ...gpuLayer,
            opacity: activeSlot === 1 && videoReady[1] && !videoError[1] ? 1 : 0,
            transition: 'opacity 360ms ease',
            filter: inClimax ? 'brightness(0.62) saturate(1.08)' : inSlowMo ? 'brightness(0.84)' : 'none',
          }}
        />

        {/* Biome-specific cinema color grade wash */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: station.media.colorGrade,
            mixBlendMode: 'multiply',
            transition: 'background 600ms ease',
          }}
        />

        {/* Cinema letterbox edge vignette */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background:
              'radial-gradient(ellipse at 50% 50%, rgba(5,8,22,0) 48%, rgba(5,8,22,0.58) 100%)',
          }}
        />
      </div>

      {/* Crisp 1.2s Dark Tunnel Wipe Overlay */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 18,
          pointerEvents: 'none',
          opacity: tunnelOpacity,
          transition: `opacity ${TUNNEL_HALF_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`,
          background: 'radial-gradient(circle at 50% 50%, #0b1020 0%, #000000 68%)',
          transform: 'translateZ(0)',
        }}
      />
    </>
  );
}
