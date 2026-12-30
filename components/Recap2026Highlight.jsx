"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Maximize2,
  Play,
  Volume2,
  TrainFront,
  Sparkles,
  Ticket,
  MapPin,
  ArrowUpRight,
} from "lucide-react";

const RECAP_STOPS = [
  { month: "JAN", code: "HYD", city: "Hyderabad" },
  { month: "FEB", code: "BLR", city: "Bengaluru" },
  { month: "MAR", code: "BOM", city: "Mumbai" },
  { month: "APR", code: "AMD", city: "Ahmedabad" },
  { month: "MAY", code: "JAI", city: "Rajasthan" },
  { month: "JUN", code: "SXR", city: "Kashmir" },
  { month: "JUL", code: "DEL", city: "Delhi" },
  { month: "AUG", code: "DDN", city: "Dehradun" },
  { month: "SEP", code: "AY", city: "Ayodhya" },
  { month: "OCT", code: "PNBE", city: "Patna" },
  { month: "NOV", code: "HWH", city: "Kolkata" },
  { month: "DEC", code: "MAA", city: "Chennai" },
];

/**
 * Pure 2D SVG side-profile Vande Bharat Express (authentic Saffron-Orange & Slate-Grey livery),
 * adapted from sportify-2026-recap-main/src/scenes2d/VandeBharat2D.tsx.
 * Pure GPU-composited CSS animations, unique `sr26-` gradient IDs to avoid collisions.
 */
function VandeBharatTrainSVG({ active = false }) {
  const coachPositions = [0, 324, 648];
  const wheelCenters = [52, 94, 232, 274, 376, 418, 556, 598, 700, 742, 880, 922];

  return (
    <svg
      viewBox="-30 -60 1290 215"
      className="w-full h-auto block overflow-visible select-none"
      role="img"
      aria-label="Sportify 2026 Vande Bharat Express"
    >
      <defs>
        <linearGradient id="sr26-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#656e78" />
          <stop offset="28%" stopColor="#525A63" />
          <stop offset="72%" stopColor="#3D434A" />
          <stop offset="100%" stopColor="#262b30" />
        </linearGradient>

        <linearGradient id="sr26-saffron" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF7A24" />
          <stop offset="55%" stopColor="#E85D04" />
          <stop offset="100%" stopColor="#c44700" />
        </linearGradient>

        <linearGradient id="sr26-cabin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe7b0" />
          <stop offset="55%" stopColor="#f8c36e" />
          <stop offset="100%" stopColor="#b8762c" />
        </linearGradient>

        <linearGradient id="sr26-beam" x1="0" y1="0" x2="1" y2="0">
          <stop
            offset="0%"
            stopColor={
              active ? "rgba(255, 244, 200, 0.78)" : "rgba(255, 240, 195, 0.56)"
            }
          />
          <stop
            offset="40%"
            stopColor={
              active ? "rgba(255, 214, 145, 0.34)" : "rgba(255, 214, 145, 0.22)"
            }
          />
          <stop offset="100%" stopColor="rgba(255, 200, 120, 0)" />
        </linearGradient>

        <radialGradient id="sr26-halation" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="rgba(255, 246, 206, 0.7)" />
          <stop offset="36%" stopColor="rgba(255, 196, 102, 0.28)" />
          <stop offset="100%" stopColor="rgba(255, 168, 64, 0)" />
        </radialGradient>

        <radialGradient id="sr26-red-halo" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="rgba(255, 86, 72, 0.9)" />
          <stop offset="45%" stopColor="rgba(255, 52, 42, 0.38)" />
          <stop offset="100%" stopColor="rgba(255, 42, 32, 0)" />
        </radialGradient>

        <linearGradient id="sr26-ao-strip" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(0,0,0,0.78)" />
          <stop offset="50%" stopColor="rgba(0,0,0,0.38)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </linearGradient>

        <radialGradient id="sr26-steam" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="rgba(232, 242, 250, 0.44)" />
          <stop offset="65%" stopColor="rgba(210, 226, 240, 0.14)" />
          <stop offset="100%" stopColor="rgba(200, 218, 234, 0)" />
        </radialGradient>
      </defs>

      {/* Deep undercarriage contact AO shadow strip grounding bogies to rails */}
      <ellipse cx="520" cy="136" rx="540" ry="11" fill="rgba(0,0,0,0.5)" />
      <rect x="6" y="128" width="1028" height="14" rx="7" fill="url(#sr26-ao-strip)" />

      {/* Subtle steam puffs */}
      <g style={{ pointerEvents: "none" }}>
        {[74, 398, 722].map((sx, idx) => (
          <ellipse
            key={sx}
            cx={sx}
            cy={127}
            rx={22}
            ry={7}
            fill="url(#sr26-steam)"
            className="sr26-steam"
            style={{
              transformOrigin: `${sx}px 127px`,
              animationDuration: `${2.2 + idx * 0.35}s`,
              animationDelay: `${(idx * 0.4).toFixed(2)}s`,
            }}
          />
        ))}
      </g>

      {/* Wheels & bogies */}
      <g>
        {coachPositions.map((cx) => (
          <g key={`bog-${cx}`}>
            <rect x={cx + 34} y="109" width="78" height="16" rx="5" fill="#181c22" />
            <rect x={cx + 214} y="109" width="78" height="16" rx="5" fill="#181c22" />
          </g>
        ))}
        {wheelCenters.map((wx) => (
          <g
            key={wx}
            className={active ? "sr26-wheel-fast" : "sr26-wheel"}
            style={{ transformOrigin: `${wx}px 125px` }}
          >
            <circle cx={wx} cy="125" r="11" fill="#111419" stroke="#6f7884" strokeWidth="2.4" />
            <circle cx={wx} cy="125" r="4" fill="#8f9aa6" />
            <line x1={wx - 7} y1="125" x2={wx + 7} y2="125" stroke="#4f5761" strokeWidth="1.5" />
          </g>
        ))}
      </g>

      {/* Suspended car bodies */}
      <g className={active ? "sr26-body-fast" : "sr26-body"}>
        {/* Pantograph on middle coach */}
        <g transform="translate(476, 18)" stroke="#9ca6b3" strokeWidth="3.2" fill="none" strokeLinecap="round">
          <line x1="-18" y1="0" x2="18" y2="0" stroke="#22272e" strokeWidth="5" />
          <polyline points="-10,0 16,-24 -22,-46" />
          <line x1="-42" y1="-46" x2="-2" y2="-46" stroke="#d5dde8" strokeWidth="3.8" />
        </g>

        {/* Gangway connectors */}
        <rect x="306" y="34" width="22" height="72" rx="3" fill="#1b1f26" />
        <rect x="630" y="34" width="22" height="72" rx="3" fill="#1b1f26" />

        {/* Rear & middle coaches */}
        {coachPositions.slice(0, 2).map((cx, ci) => (
          <g key={`c-${cx}`} transform={`translate(${cx}, 0)`}>
            <rect x="52" y="17" width="84" height="10" rx="4" fill="#2c3138" />
            <rect x="180" y="17" width="84" height="10" rx="4" fill="#2c3138" />

            <rect x="4" y="25" width="306" height="86" rx="10" fill="url(#sr26-body)" />
            <path d="M12 25 H302 Q310 25 310 31 H4 Q4 25 12 25 Z" fill="url(#sr26-saffron)" />
            <rect x="4" y="88" width="306" height="9" fill="url(#sr26-saffron)" />
            <polygon points="228,88 262,88 294,40 278,40" fill="#FF6B1A" opacity="0.88" />
            <polygon points="24,88 46,88 68,40 56,40" fill="#FF6B1A" opacity="0.5" />

            {/* Continuous tinted window band */}
            <rect x="14" y="42" width="286" height="32" rx="4" fill="#0d1522" />
            {[22, 62, 102, 142, 182, 222, 262].map((wx) => (
              <rect
                key={wx}
                x={wx}
                y="46"
                width="32"
                height="24"
                rx="2.5"
                fill="url(#sr26-cabin)"
                opacity={active ? 0.92 : 0.8}
              />
            ))}
            <polygon points="88,42 114,42 96,74 70,74" fill="rgba(255,255,255,0.12)" />
            <polygon points="200,42 222,42 204,74 182,74" fill="rgba(255,255,255,0.09)" />

            {/* Sliding plug doors */}
            <g transform="translate(132, 39)">
              <rect x="2" y="2" width="19" height="68" rx="1.5" fill="#2f353d" stroke="#1d2229" strokeWidth="1" />
              <rect x="6" y="7" width="11" height="24" rx="1.5" fill="#ffd98a" opacity="0.68" />
              <rect x="2" y="49" width="19" height="8" fill="#E85D04" />
              <rect x="23" y="2" width="19" height="68" rx="1.5" fill="#2f353d" stroke="#1d2229" strokeWidth="1" />
              <rect x="27" y="7" width="11" height="24" rx="1.5" fill="#ffd98a" opacity="0.68" />
              <rect x="23" y="49" width="19" height="8" fill="#E85D04" />
            </g>

            {/* Underframe skirt */}
            <rect x="28" y="106" width="258" height="7" rx="3" fill="#22262c" />

            {/* Rear red tail lamp */}
            {ci === 0 && (
              <>
                <circle cx="8" cy="86" r="14" fill="url(#sr26-red-halo)" />
                <circle cx="8" cy="86" r="4.2" fill="#ff453a" />
              </>
            )}
          </g>
        ))}

        {/* Aerodynamic lead driving coach (facing right) */}
        <g transform="translate(648, 0)">
          <rect x="44" y="17" width="84" height="10" rx="4" fill="#2c3138" />
          <path
            d="M4,33 Q4,25 14,25 H228 C272,25 322,38 360,64 C382,79 392,94 390,104 C388,110 374,111 356,111 H14 Q4,111 4,102 Z"
            fill="url(#sr26-body)"
          />
          <path
            d="M14,25 H228 C272,25 322,38 360,64 C378,76 388,88 390,99 L378,101 C350,86 300,48 238,34 H4 Q4,25 14,25 Z"
            fill="url(#sr26-saffron)"
          />
          <path
            d="M4,88 H344 C362,88 378,92 388,101 L384,107 C368,100 350,97 330,97 H4 Z"
            fill="url(#sr26-saffron)"
          />
          <polygon points="214,88 248,88 292,42 272,42" fill="#FF6B1A" />
          <path d="M256,42 C294,42 326,52 346,66 L262,74 Z" fill="#0b1320" />
          <rect x="14" y="42" width="234" height="32" rx="4" fill="#0d1522" />
          {[22, 62, 102, 142, 182].map((wx) => (
            <rect
              key={wx}
              x={wx}
              y="46"
              width="32"
              height="24"
              rx="2.5"
              fill="url(#sr26-cabin)"
              opacity={active ? 0.94 : 0.84}
            />
          ))}
          <path d="M276,45 L302,48 L292,69 L270,69 Z" fill="rgba(255,255,255,0.22)" />
          <rect x="224" y="44" width="22" height="65" rx="2" fill="#2c323a" stroke="#181d23" strokeWidth="1" />
          <rect x="228" y="48" width="14" height="22" rx="1.5" fill="#ffd98a" opacity="0.62" />
          <rect x="224" y="88" width="22" height="9" fill="#E85D04" />
          <rect x="304" y="81" width="22" height="4" rx="2" fill="#f7efdc" opacity="0.82" />
          <rect x="26" y="106" width="320" height="7" rx="3" fill="#20242a" />

          {/* Lead headlight */}
          <circle cx="374" cy="91" r={active ? 28 : 22} fill="url(#sr26-halation)" />
          <ellipse cx="374" cy="91" rx="10" ry="4.5" fill="#fff7d6" />
        </g>
      </g>

      {/* Overhead catenary contact wire locked flush to pantograph strip (y = -29) */}
      <line
        x1="-4500"
        y1="-29"
        x2="4500"
        y2="-29"
        stroke="rgba(255, 224, 178, 0.32)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        style={{ pointerEvents: "none" }}
      />

      {/* Headlight beam cone */}
      <g style={{ pointerEvents: "none" }}>
        <circle cx="1022" cy="91" r={active ? 54 : 46} fill="url(#sr26-halation)" />
        <polygon points="1026,88 1280,14 1280,138 1026,95" fill="url(#sr26-beam)" />
      </g>
    </svg>
  );
}

export default function Recap2026Highlight({
  onLaunch,
  recapHref = "/recap-2026",
}) {
  const [isHovered, setIsHovered] = useState(false);

  const handleClick = () => {
    if (typeof onLaunch === "function") onLaunch();
  };

  return (
    <>
      <style jsx global>{`
        @keyframes sr26WheelRotate {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        @keyframes sr26BobIdle {
          0%,
          100% {
            transform: translate3d(0, 0, 0);
          }
          50% {
            transform: translate3d(0, -1.6px, 0);
          }
        }
        @keyframes sr26BobFast {
          0%,
          100% {
            transform: translate3d(0, 0, 0);
          }
          50% {
            transform: translate3d(0, -2.4px, 0);
          }
        }
        @keyframes sr26RailDrift {
          0% {
            background-position: 0 0;
          }
          100% {
            background-position: -360px 0;
          }
        }
        @keyframes sr26SteamPuff {
          0% {
            transform: translate3d(0, 0, 0) scale(0.55);
            opacity: 0;
          }
          28% {
            opacity: 0.44;
          }
          100% {
            transform: translate3d(-28px, -16px, 0) scale(1.45);
            opacity: 0;
          }
        }
        @keyframes sr26SpeedStreak {
          0% {
            transform: translate3d(120%, 0, 0);
            opacity: 0;
          }
          20% {
            opacity: 0.55;
          }
          80% {
            opacity: 0.55;
          }
          100% {
            transform: translate3d(-120%, 0, 0);
            opacity: 0;
          }
        }
        @keyframes sr26RoutePulse {
          0% {
            left: 0%;
            opacity: 0;
          }
          8% {
            opacity: 1;
          }
          92% {
            opacity: 1;
          }
          100% {
            left: calc(100% - 10px);
            opacity: 0;
          }
        }

        .sr26-wheel {
          animation: sr26WheelRotate 1.25s linear infinite;
          will-change: transform;
        }
        .sr26-wheel-fast {
          animation: sr26WheelRotate 0.48s linear infinite;
          will-change: transform;
        }
        .sr26-body {
          animation: sr26BobIdle 2.6s ease-in-out infinite;
          will-change: transform;
        }
        .sr26-body-fast {
          animation: sr26BobFast 0.36s ease-in-out infinite;
          will-change: transform;
        }
        .sr26-steam {
          animation: sr26SteamPuff 2.4s ease-out infinite;
        }
        .sr26-sleepers {
          background-image: repeating-linear-gradient(
            90deg,
            #3b2e24 0px,
            #3b2e24 12px,
            transparent 12px,
            transparent 30px
          );
          animation: sr26RailDrift 1.7s linear infinite;
        }
        .sr26-sleepers-fast {
          animation-duration: 0.65s;
        }
        .sr26-streak {
          animation: sr26SpeedStreak 3.2s linear infinite;
        }
        .sr26-streak-fast {
          animation-duration: 1.4s;
        }
        .sr26-route-runner {
          animation: sr26RoutePulse 6.5s linear infinite;
        }
      `}</style>

      {/* Featured Top Highlights Section: Recap of 2026 */}
      <section className="relative py-14 sm:py-20 bg-[#060608] border-t border-white/5 overflow-hidden z-20">
        {/* Ambient saffron & indigo spotlights */}
        <div
          aria-hidden="true"
          className="absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[320px] bg-[#FF7A00]/10 rounded-full blur-[130px] pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-0 right-10 w-[340px] h-[220px] bg-[#FFC107]/8 rounded-full blur-[110px] pointer-events-none"
        />

        <div className="container mx-auto px-4 sm:px-6 max-w-6xl relative z-10">
          {/* Interactive Clickable Train Card Shortcut -> /recap-2026 */}
          <Link
            href={recapHref}
            onClick={handleClick}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            aria-label="Open Sportify Recap of 2026 at /recap-2026"
            className="block no-underline outline-none focus-visible:ring-2 focus-visible:ring-[#FFC107] rounded-[2rem]"
          >
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="group relative rounded-[2rem] overflow-hidden border border-[#FF7A00]/30 hover:border-[#FFC107]/70 bg-gradient-to-b from-[#0b1022] via-[#0c0a12] to-[#080808] shadow-[0_24px_80px_rgba(0,0,0,0.85)] hover:shadow-[0_0_60px_rgba(255,122,0,0.22)] transition-all duration-500 cursor-pointer"
          >
            {/* Top Content Header */}
            <div className="relative z-20 px-6 sm:px-10 pt-8 sm:pt-10 pb-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
              <div className="space-y-4 max-w-2xl">
                <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#FF7A00]/15 border border-[#FF7A00]/35 backdrop-blur-sm">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FFC107] opacity-80" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FFC107]" />
                  </span>
                  <TrainFront className="h-3.5 w-3.5 text-[#FFC107]" />
                  <span className="text-[10px] font-mono font-black uppercase tracking-[0.2em] text-[#FFC107]">
                    INTERACTIVE JOURNEY // 12 STOPS
                  </span>
                </div>

                <h2 className="text-3xl sm:text-5xl md:text-6xl font-black uppercase tracking-tight leading-[0.95] text-white">
                  RECAP OF{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF7A00] via-[#FF9E2C] to-[#FFC107]">
                    2026
                  </span>
                </h2>

                <p className="text-gray-300/90 text-xs sm:text-sm md:text-base leading-relaxed max-w-xl">
                  Board the{" "}
                  <span className="text-[#FFC107] font-bold">
                    Sportify Express
                  </span>{" "}
                  — a cinematic railway journey through 12 months and iconic
                  Indian cities celebrating every tournament, meetup, and
                  milestone, ending with your 2027 Boarding Pass.
                </p>
              </div>

              {/* Right CTA Area */}
              <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
                <span className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#FFC107] text-black font-black text-xs sm:text-[13px] uppercase tracking-wider shadow-[0_0_28px_rgba(255,122,0,0.4)] group-hover:shadow-[0_0_40px_rgba(255,193,7,0.6)] group-hover:scale-[1.03] transition-all duration-300">
                  <Play className="h-4 w-4 fill-black" />
                  <span>Board the 2026 Express</span>
                  <Maximize2 className="h-3.5 w-3.5 opacity-80" />
                </span>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-gray-400 flex items-center gap-1.5">
                  <Volume2 className="h-3 w-3 text-[#FF7A00]" />
                  /recap-2026 • Fullscreen Journey
                </span>
              </div>
            </div>

            {/* Animated Railway Scene Stage */}
            <div className="relative w-full h-[210px] sm:h-[265px] md:h-[300px] overflow-hidden border-y border-white/10">
              {/* Twilight-to-saffron Indian sunset sky */}
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, #070b1a 0%, #161836 38%, #4d2520 68%, #9c4a1d 84%, #1e1612 85%, #0c0b0e 100%)",
                }}
              />

              {/* Subtle starfield */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[48%] opacity-70 pointer-events-none"
                style={{
                  backgroundImage:
                    "radial-gradient(1px 1px at 8% 22%, #fff, transparent), radial-gradient(1.5px 1.5px at 18% 48%, #ffe9b8, transparent), radial-gradient(1px 1px at 31% 18%, #fff, transparent), radial-gradient(1.2px 1.2px at 44% 38%, #ffd79e, transparent), radial-gradient(1px 1px at 56% 15%, #fff, transparent), radial-gradient(1.5px 1.5px at 67% 42%, #ffe3b0, transparent), radial-gradient(1px 1px at 78% 24%, #fff, transparent), radial-gradient(1.2px 1.2px at 89% 36%, #ffd79e, transparent), radial-gradient(1px 1px at 94% 12%, #fff, transparent)",
                }}
              />

              {/* Glowing sunset orb behind horizon */}
              <div
                aria-hidden="true"
                className="absolute right-[14%] bottom-[16%] w-28 h-28 sm:w-40 sm:h-40 rounded-full pointer-events-none transition-transform duration-700"
                style={{
                  background:
                    "radial-gradient(circle, rgba(255,214,122,0.92) 0%, rgba(255,132,36,0.52) 48%, rgba(255,106,0,0) 76%)",
                  transform: isHovered ? "scale(1.12)" : "scale(1)",
                }}
              />

              {/* Distant silhouetted ridge & railway bridge arches */}
              <svg
                aria-hidden="true"
                viewBox="0 0 1200 180"
                preserveAspectRatio="none"
                className="absolute inset-x-0 bottom-[16%] w-full h-[55%] opacity-70 pointer-events-none"
              >
                <path
                  d="M0,180 L0,122 L95,92 L205,118 L340,74 L485,110 L620,66 L760,104 L890,78 L1035,112 L1140,86 L1200,108 L1200,180 Z"
                  fill="#171222"
                />
                {/* Distant illuminated arched viaduct */}
                <g fill="#0f0c18">
                  <rect x="0" y="138" width="1200" height="42" />
                  {[60, 180, 300, 420, 540, 660, 780, 900, 1020, 1140].map(
                    (ax) => (
                      <circle key={ax} cx={ax} cy="164" r="24" fill="#2d1d24" opacity="0.5" />
                    )
                  )}
                </g>
              </svg>

              {/* Ambient speed streaks */}
              <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
                {[18, 34, 52].map((topPct, i) => (
                  <div
                    key={topPct}
                    className={`sr26-streak ${isHovered ? "sr26-streak-fast" : ""} absolute h-[1.5px] w-40 sm:w-56 rounded-full`}
                    style={{
                      top: `${topPct}%`,
                      background:
                        "linear-gradient(90deg, transparent, rgba(255,214,128,0.5), transparent)",
                      animationDelay: `${i * 0.9}s`,
                    }}
                  />
                ))}
              </div>

              {/* Miniature authentic Indian Railway Station Board */}
              <div
                aria-hidden="true"
                className="hidden sm:flex absolute left-6 md:left-10 top-6 flex-col items-center pointer-events-none z-10"
              >
                <div className="bg-[#f7c948] border-[3px] border-[#1c1a17] rounded-md px-3.5 py-1.5 shadow-[0_8px_22px_rgba(0,0,0,0.65)]">
                  <div className="text-[8px] font-mono font-black tracking-[0.22em] text-[#1c1a17]/75 text-center leading-none">
                    PF • 01 &nbsp;|&nbsp; 2026 → 2027
                  </div>
                  <div className="text-xs md:text-sm font-black tracking-wider text-[#1c1a17] leading-tight mt-0.5">
                    SPORTIFY EXPRESS
                  </div>
                </div>
                <div className="flex justify-between w-[80%]">
                  <div className="w-[3px] h-8 bg-[#24201c]" />
                  <div className="w-[3px] h-8 bg-[#24201c]" />
                </div>
              </div>

              {/* Top-right hover launch chip */}
              <div
                aria-hidden="true"
                className="hidden sm:flex absolute right-6 top-6 z-20 items-center gap-2 px-3 py-1.5 rounded-full bg-black/55 border border-white/15 backdrop-blur-md text-[9.5px] font-mono font-bold uppercase tracking-widest text-white/90 group-hover:border-[#FFC107]/60 group-hover:text-[#FFC107] transition-colors"
              >
                <span>Click to launch fullscreen</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </div>

              {/* Vande Bharat Express Train SVG positioned flush on rails */}
              <div
                className="absolute left-1/2 bottom-[28px] sm:bottom-[34px] z-20 w-[124%] sm:w-[102%] md:w-[92%] max-w-[1160px] pointer-events-none transition-transform duration-700 ease-out"
                style={{
                  transform: isHovered
                    ? "translate3d(-47%, 0, 0)"
                    : "translate3d(-52%, 0, 0)",
                }}
              >
                <VandeBharatTrainSVG active={isHovered} />
              </div>

              {/* Twin-rail steel track + concrete sleepers + ballast bed */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-[16px] sm:bottom-[20px] h-[20px] z-10 overflow-hidden pointer-events-none"
              >
                {/* Ballast slab */}
                <div
                  className="absolute inset-x-0 top-[4px] bottom-0"
                  style={{
                    background:
                      "linear-gradient(180deg, #3b322b 0%, #201a16 62%, #130f0d 100%)",
                  }}
                />
                {/* Stone flecks */}
                <div
                  className="absolute inset-x-0 top-[6px] bottom-0 opacity-80"
                  style={{
                    backgroundImage:
                      "radial-gradient(rgba(195,180,162,0.18) 1px, transparent 1px), radial-gradient(rgba(0,0,0,0.32) 1px, transparent 1px)",
                    backgroundSize: "12px 7px, 17px 8px",
                    backgroundPosition: "0 0, 6px 3px",
                  }}
                />
                {/* Scrolling sleepers */}
                <div
                  className={`sr26-sleepers ${isHovered ? "sr26-sleepers-fast" : ""} absolute left-0 -right-[360px] top-[5px] h-[9px]`}
                />
                {/* Back & front steel rails */}
                <div className="absolute inset-x-0 top-[2px] h-[2px] bg-[#9eb0c0]" />
                <div className="absolute inset-x-0 top-[10px] h-[3px] bg-gradient-to-b from-[#eaf3fb] to-[#8797a6] shadow-[0_1px_4px_rgba(0,0,0,0.75)]" />
              </div>

              {/* Dark foreground embankment floor */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[18px] sm:h-[22px] bg-gradient-to-b from-[#171210] to-[#08080a] z-10 pointer-events-none"
              />

              {/* Subtle golden vignette on bottom/sides */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#050505]/70 via-transparent to-[#050505]/65 pointer-events-none z-20"
              />
            </div>

            {/* 12-Stop Route Timeline Footer */}
            <div className="relative z-20 px-5 sm:px-10 py-5 bg-[#09090c] flex flex-col gap-4">
              {/* Glowing route bar */}
              <div className="relative overflow-x-auto pb-1 scrollbar-none">
                <div className="min-w-[680px] relative">
                  <div className="h-[2px] bg-white/10 rounded-full relative mx-2 mt-2">
                    <div className="absolute inset-y-0 left-0 right-0 bg-gradient-to-r from-[#FF7A00]/60 via-[#FFC107]/80 to-[#FF7A00]/60 rounded-full opacity-55" />
                    <div className="sr26-route-runner absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#FFC107] shadow-[0_0_12px_#FFC107]" />
                  </div>
                  <div className="grid grid-cols-12 gap-1 mt-2.5">
                    {RECAP_STOPS.map((stop) => (
                      <div key={stop.month} className="text-center">
                        <div className="text-[9px] font-mono font-black tracking-wider text-[#FFC107]">
                          {stop.month}
                        </div>
                        <div className="text-[8.5px] font-mono font-semibold text-gray-500 uppercase">
                          {stop.code}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Meta badges row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/5 text-[10px] font-mono uppercase tracking-widest text-gray-400">
                <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#FF7A00]" />
                    <span>12 Iconic Stops</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#FFC107]" />
                    <span>Animated Parallax + Audio</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Ticket className="h-3.5 w-3.5 text-[#FF7A00]" />
                    <span>2027 Boarding Pass</span>
                  </span>
                </div>
                <span className="text-[#FFC107] font-black group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                  Tap to start journey →
                </span>
              </div>
            </div>
          </motion.div>
          </Link>
        </div>
      </section>
    </>
  );
}
