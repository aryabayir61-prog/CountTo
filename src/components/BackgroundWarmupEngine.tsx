import React, { useEffect, useState } from 'react';
import { CountdownStyle, ThemeConfig, TimeRemaining } from '../types/countdown';
import { THEMES } from '../utils/themes';
import { CountToRollView } from './styles/CountToRollView';
import { FlipCardView } from './styles/FlipCardView';
import { OrbitalRingsView } from './styles/OrbitalRingsView';
import { KineticRollView } from './styles/KineticRollView';
import { MonolithView } from './styles/MonolithView';
import { KronometreControls } from './KronometreControls';

interface BackgroundWarmupEngineProps {
  active: boolean;
  theme: ThemeConfig;
}

const WARMUP_TIME: TimeRemaining = {
  days: 12,
  hours: 10,
  minutes: 34,
  seconds: 56,
  milliseconds: 78,
  totalMs: 1_074_896_000,
  isPast: false,
  progressPercent: 52,
};

const STYLES_TO_WARM: CountdownStyle[] = [
  'flip',
  'orbital',
  'kinetic',
  'monolith',
  'countTo',
];

// Keep decoded thumbnail Image instances alive so Temalar / Yeni Ekle open instantaneously
const decodedImageCache: HTMLImageElement[] = [];
let hasWarmedSession = false;

const noop = () => {};

function waitForIdleSlice(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve();
      return;
    }
    const ric = (
      window as unknown as {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      }
    ).requestIdleCallback;

    if (typeof ric === 'function') {
      ric(() => resolve(), { timeout: 600 });
    } else {
      window.setTimeout(resolve, 64);
    }
  });
}

function waitTwoFrames(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve();
      return;
    }
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve());
    });
  });
}

function preloadImageUrl(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(false);
      return;
    }
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    img.onload = () => {
      decodedImageCache.push(img);
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(() => resolve(true));
      } else {
        resolve(true);
      }
    };
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

/**
 * Silently pre-renders alternate countdown engines, stopwatch controls,
 * font faces, and theme thumbnails in idle slices AFTER the opening animation
 * settles so switching styles, opening timers, or browsing themes never stutters.
 */
export const BackgroundWarmupEngine: React.FC<BackgroundWarmupEngineProps> = ({
  active,
  theme,
}) => {
  const [warmingStyle, setWarmingStyle] = useState<CountdownStyle | null>(null);
  const [warmingKronometre, setWarmingKronometre] = useState<boolean>(false);

  useEffect(() => {
    if (!active || hasWarmedSession) return;
    let cancelled = false;

    const runWarmupQueue = async () => {
      // Wait briefly so intro final frame settles at 60fps
      await new Promise((r) => window.setTimeout(r, 320));
      if (cancelled) return;

      // 1. Warm critical tabular numerals & display font weights
      try {
        if (typeof document !== 'undefined' && 'fonts' in document) {
          await Promise.allSettled([
            document.fonts.load('700 1em "JetBrains Mono"', '0123456789:'),
            document.fonts.load('800 1em "Outfit"'),
            document.fonts.load('600 1em "Plus Jakarta Sans"'),
          ]);
        }
      } catch {
        // Ignore font API errors in restricted environments
      }
      if (cancelled) return;

      // 2. Pre-render each countdown style off-screen for 2 frames during idle slices
      for (const style of STYLES_TO_WARM) {
        if (cancelled) return;
        await waitForIdleSlice();
        if (cancelled) return;
        setWarmingStyle(style);
        await waitTwoFrames();
      }
      if (cancelled) return;
      setWarmingStyle(null);

      // 3. Pre-render KronometreControls off-screen once
      await waitForIdleSlice();
      if (cancelled) return;
      setWarmingKronometre(true);
      await waitTwoFrames();
      if (cancelled) return;
      setWarmingKronometre(false);

      // 4. Preload & decode video theme thumbnails quietly in the background
      const videoThemes = Object.values(THEMES).filter((t) => Boolean(t.videoBackground));
      for (const t of videoThemes) {
        if (cancelled || !t.videoBackground) return;
        await waitForIdleSlice();
        if (cancelled) return;
        const ok = await preloadImageUrl(t.videoBackground.thumbnailUrl);
        if (!ok && !cancelled) {
          await preloadImageUrl(t.videoBackground.thumbnailFallbackUrl);
        }
      }

      // 5. Warm YouTube IFrame API script quietly so video themes boot instantaneously
      if (!cancelled && typeof document !== 'undefined' && !document.getElementById('yt-iframe-api-script')) {
        await waitForIdleSlice();
        if (!cancelled && !document.getElementById('yt-iframe-api-script')) {
          const tag = document.createElement('script');
          tag.id = 'yt-iframe-api-script';
          tag.src = 'https://www.youtube.com/iframe_api';
          tag.async = true;
          const firstScriptTag = document.getElementsByTagName('script')[0];
          firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
        }
      }

      if (!cancelled) {
        hasWarmedSession = true;
      }
    };

    runWarmupQueue();

    return () => {
      cancelled = true;
      setWarmingStyle(null);
      setWarmingKronometre(false);
    };
  }, [active]);

  if (!warmingStyle && !warmingKronometre) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 w-[680px] opacity-0 pointer-events-none select-none overflow-hidden -z-50"
      style={{ contain: 'strict' }}
    >
      {warmingStyle === 'countTo' && (
        <CountToRollView time={WARMUP_TIME} theme={theme} showMilliseconds />
      )}
      {warmingStyle === 'flip' && (
        <FlipCardView time={WARMUP_TIME} theme={theme} showMilliseconds />
      )}
      {warmingStyle === 'orbital' && (
        <OrbitalRingsView time={WARMUP_TIME} theme={theme} showMilliseconds />
      )}
      {warmingStyle === 'kinetic' && (
        <KineticRollView time={WARMUP_TIME} theme={theme} showMilliseconds />
      )}
      {warmingStyle === 'monolith' && (
        <MonolithView time={WARMUP_TIME} theme={theme} showMilliseconds />
      )}
      {warmingKronometre && (
        <KronometreControls
          theme={theme}
          totalMs={60_000}
          isRunning={false}
          direction="down"
          laps={[]}
          onSetTimeParts={noop}
          onAddQuickMs={noop}
          onToggleRun={noop}
          onReset={noop}
          onLap={noop}
          onChangeDirection={noop}
          onExitKronometre={noop}
        />
      )}
    </div>
  );
};
