import { useCallback, useEffect, useState } from 'react';

type LockableOrientation = ScreenOrientation & {
  lock?: (mode: 'landscape' | 'portrait' | 'natural' | 'any') => Promise<void>;
  unlock?: () => void;
};

export interface FullscreenRotateState {
  isFullscreen: boolean;
  isPortrait: boolean;
  isTouchMobile: boolean;
  hint: string;
  toggleFullscreenRotate: () => Promise<void>;
  dismissHint: () => void;
}

/**
 * Shared Fullscreen + Landscape Rotation hook for mobile & desktop.
 * Works cleanly whether the user stays in straight (portrait) mode or
 * taps the Rotate/Fullscreen button to expand fullscreen in landscape.
 */
export function useFullscreenRotate(): FullscreenRotateState {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [isTouchMobile, setIsTouchMobile] = useState(false);
  const [hint, setHint] = useState('');

  useEffect(() => {
    const sync = () => {
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      const smallSide = Math.min(
        window.screen.width || window.innerWidth,
        window.screen.height || window.innerHeight,
      );
      setIsTouchMobile(coarse && smallSide <= 768);
      const portrait = window.innerHeight > window.innerWidth;
      setIsPortrait(portrait);
      setIsFullscreen(Boolean(document.fullscreenElement));
      if (!portrait) setHint('');
    };

    sync();
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    document.addEventListener('fullscreenchange', sync);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      document.removeEventListener('fullscreenchange', sync);
    };
  }, []);

  useEffect(() => {
    if (!hint) return;
    const id = window.setTimeout(() => setHint(''), 3800);
    return () => window.clearTimeout(id);
  }, [hint]);

  const toggleFullscreenRotate = useCallback(async () => {
    const orient = window.screen?.orientation as LockableOrientation | undefined;
    const currentlyFs = Boolean(document.fullscreenElement);

    // If already fullscreen AND (desktop or landscape), exit gracefully.
    if (currentlyFs && (!isTouchMobile || !isPortrait)) {
      try {
        orient?.unlock?.();
      } catch {
        // Ignore unsupported unlock
      }
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore blocked exit
      }
      setHint('');
      return;
    }

    // Request fullscreen first (required by Chromium before orientation lock).
    try {
      const el = document.documentElement;
      if (el.requestFullscreen && !document.fullscreenElement) {
        await el.requestFullscreen();
      }
    } catch {
      // Continue to attempt orientation lock or show gentle hint
    }

    if (isTouchMobile && window.innerHeight > window.innerWidth) {
      if (orient?.lock) {
        try {
          await orient.lock('landscape');
          setHint('');
          return;
        } catch {
          setHint('Turn off rotation lock and tilt your phone sideways.');
          return;
        }
      }
      setHint('Turn off rotation lock and tilt your phone sideways.');
    }
  }, [isPortrait, isTouchMobile]);

  const dismissHint = useCallback(() => setHint(''), []);

  return {
    isFullscreen,
    isPortrait,
    isTouchMobile,
    hint,
    toggleFullscreenRotate,
    dismissHint,
  };
}
