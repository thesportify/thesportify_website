"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";

const RECAP_BUNDLE_URL =
  process.env.NEXT_PUBLIC_RECAP_2026_URL || "/recap-2026/index.html";

export default function Recap2026Page() {
  const [recapStatus, setRecapStatus] = useState(() =>
    /^https?:\/\//i.test(RECAP_BUNDLE_URL) ? "ready" : "checking"
  ); // 'checking' | 'ready' | 'missing'

  const verifyBundle = useCallback(async (signal) => {
    if (/^https?:\/\//i.test(RECAP_BUNDLE_URL)) {
      return "ready";
    }
    try {
      const res = await fetch(RECAP_BUNDLE_URL, {
        method: "HEAD",
        cache: "no-store",
        signal,
      });
      return res.ok ? "ready" : "missing";
    } catch (err) {
      if (err && err.name === "AbortError") return null;
      return "missing";
    }
  }, []);

  const checkAvailability = useCallback(async () => {
    setRecapStatus("checking");
    const next = await verifyBundle();
    if (next) setRecapStatus(next);
  }, [verifyBundle]);

  useEffect(() => {
    if (/^https?:\/\//i.test(RECAP_BUNDLE_URL)) return;
    const controller = new AbortController();
    let active = true;
    verifyBundle(controller.signal).then((next) => {
      if (active && next) setRecapStatus(next);
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [verifyBundle]);

  // Lock page scrolling while fullscreen recap is mounted
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const handleExitFullscreen = useCallback(() => {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    } catch {
      // Ignore
    }
  }, []);

  return (
    <div className="fixed inset-0 z-[99999] w-screen h-screen bg-[#050816] flex flex-col overflow-hidden">
      {/* Single Back Shortcut positioned top-left so it never overlaps Recap's own top-right controls */}
      <Link
        href="/highlights"
        onClick={handleExitFullscreen}
        aria-label="Back to Highlights"
        title="Back to Highlights"
        className="fixed top-[52px] lg:top-[6px] left-2.5 z-[100000] inline-flex items-center gap-1.5 h-[28px] px-2.5 rounded border border-[#c89a4c]/45 bg-[#0c101c]/75 hover:bg-[#1a2234] hover:border-[#ffc107]/70 text-[#f7efdc] text-[10.5px] font-mono font-bold uppercase tracking-[0.07em] backdrop-blur-sm shadow-lg transition-colors no-underline"
      >
        <ArrowLeft className="h-3 w-3 text-[#ff944d]" />
        <span className="hidden sm:inline">Highlights</span>
        <span className="sm:hidden">Back</span>
      </Link>

      {recapStatus === "ready" && (
        <iframe
          src={RECAP_BUNDLE_URL}
          title="Sportify 2026 Recap — Interactive Railway Journey"
          className="w-full h-full border-0 bg-[#050816]"
          allow="autoplay; fullscreen; clipboard-write; web-share"
          allowFullScreen
        />
      )}

      {recapStatus === "checking" && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center bg-gradient-to-b from-[#070b1a] via-[#120d1d] to-[#050507]">
          <div className="w-10 h-10 rounded-full border-2 border-[#FFC107]/30 border-t-[#FFC107] animate-spin" />
          <div className="space-y-1">
            <p className="text-[11px] font-mono font-black uppercase tracking-[0.22em] text-[#FFC107]">
              Preparing Platform 01
            </p>
            <p className="text-sm text-gray-300">
              Boarding Sportify Express 2026…
            </p>
          </div>
        </div>
      )}

      {recapStatus === "missing" && (
        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-6 text-center bg-gradient-to-b from-[#070b1a] via-[#120d1d] to-[#050507]">
          <div className="max-w-lg space-y-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF7A00]/15 border border-[#FF7A00]/35 text-[10px] font-mono font-black uppercase tracking-widest text-[#FFC107]">
              Recap Build Missing
            </span>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
              Platform Ready for Departure
            </h1>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              Run{" "}
              <code className="px-1.5 py-0.5 rounded bg-white/10 text-[#FFC107] font-mono text-[11px]">
                npm run build:recap
              </code>{" "}
              to build{" "}
              <code className="px-1.5 py-0.5 rounded bg-white/10 text-gray-200 font-mono text-[11px]">
                sportify-2026-recap-main
              </code>{" "}
              into{" "}
              <code className="px-1.5 py-0.5 rounded bg-white/10 text-gray-200 font-mono text-[11px]">
                public/recap-2026
              </code>
              .
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={checkAvailability}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-bold uppercase tracking-wider cursor-pointer transition-all"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
            <Link
              href="/highlights"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF7A00] hover:bg-[#FFC107] text-black text-xs font-black uppercase tracking-wider transition-all no-underline"
            >
              <span>Back to Highlights</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
