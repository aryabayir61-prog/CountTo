import React, { useEffect, useRef } from 'react';
import { getAudioContext } from '../../utils/audio';

export type WiiUAudioMode = 'boot' | 'menu' | 'splash' | 'silent';

export const WIIU_TRACK_IDS: Record<Exclude<WiiUAudioMode, 'silent'>, string> = {
  boot: 'YTGgxnTffdg',
  menu: 'plVdpR2t0bA',
  splash: '-QgI4w8FdjU',
};

let apiPreloadTriggered = false;

export function preloadYouTubeIframeApi() {
  if (typeof window === 'undefined' || apiPreloadTriggered) return;
  if (window.YT?.Player) {
    apiPreloadTriggered = true;
    return;
  }
  const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
  if (!existing) {
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
  }
  apiPreloadTriggered = true;
}

interface WiiUAudioPlayerProps {
  mode: WiiUAudioMode;
  isMuted: boolean;
}

export function playWiiUSfx(kind: 'hover' | 'select' | 'swipe' | 'back') {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'hover') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(780, now);
      osc.frequency.exponentialRampToValueAtTime(1020, now + 0.042);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
      return;
    }

    if (kind === 'select') {
      [660, 990].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.055;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.14);
        gain.gain.setValueAtTime(0.06, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.19);
      });
      return;
    }

    if (kind === 'swipe') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.15);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.11);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  } catch {
    // Ignore audio context errors
  }
}

export const WiiUAudioPlayer: React.FC<WiiUAudioPlayerProps> = ({ mode, isMuted }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);
  const readyRef = useRef<boolean>(false);
  const modeRef = useRef<WiiUAudioMode>(mode);
  const mutedRef = useRef<boolean>(isMuted);
  const loadedVideoRef = useRef<string | null>(null);

  modeRef.current = mode;
  mutedRef.current = isMuted;

  const ensurePlayback = () => {
    const player = playerRef.current;
    if (!player || !readyRef.current) return;

    const currentMode = modeRef.current;
    const muted = mutedRef.current;

    if (currentMode === 'silent' || muted) {
      try {
        player.setVolume?.(0);
        if (currentMode === 'silent') {
          player.pauseVideo?.();
          loadedVideoRef.current = null;
        }
      } catch {
        // Ignore
      }
      return;
    }

    const targetVideoId = WIIU_TRACK_IDS[currentMode];
    const targetVolume = currentMode === 'menu' ? 76 : 90;

    try {
      if (loadedVideoRef.current !== targetVideoId) {
        loadedVideoRef.current = targetVideoId;
        player.loadVideoById?.({
          videoId: targetVideoId,
          startSeconds: 0,
        });
      }
      player.unMute?.();
      player.setVolume?.(targetVolume);
      const state = player.getPlayerState?.();
      if (state !== 1 && state !== 3) {
        player.playVideo?.();
      }
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    let isDisposed = false;
    let pollTimer: number | null = null;
    let watchdogTimer: number | null = null;

    preloadYouTubeIframeApi();

    const mountPlayer = () => {
      if (isDisposed || !containerRef.current || !window.YT?.Player) return;
      containerRef.current.innerHTML = '';
      const hostEl = document.createElement('div');
      containerRef.current.appendChild(hostEl);

      const initialVideoId =
        modeRef.current === 'silent' ? WIIU_TRACK_IDS.menu : WIIU_TRACK_IDS[modeRef.current];

      playerRef.current = new window.YT.Player(hostEl, {
        videoId: initialVideoId,
        width: '2',
        height: '2',
        playerVars: {
          autoplay: 1,
          mute: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          origin: typeof window !== 'undefined' ? window.location.origin : undefined,
        },
        events: {
          onReady: (event: any) => {
            if (isDisposed) return;
            readyRef.current = true;
            loadedVideoRef.current = initialVideoId;
            try {
              if (modeRef.current === 'silent' || mutedRef.current) {
                event.target.setVolume?.(0);
                if (modeRef.current === 'silent') {
                  event.target.pauseVideo?.();
                }
              } else {
                event.target.unMute?.();
                event.target.setVolume?.(modeRef.current === 'menu' ? 76 : 90);
                event.target.playVideo?.();
              }
            } catch {
              // Ignore
            }
            ensurePlayback();
          },
          onStateChange: (event: any) => {
            if (isDisposed) return;
            if (event.data === 0 && modeRef.current === 'menu' && !mutedRef.current) {
              try {
                event.target.seekTo?.(0, true);
                event.target.playVideo?.();
              } catch {
                // Ignore
              }
            }
          },
        },
      });
    };

    if (typeof window !== 'undefined') {
      if (window.YT?.Player) {
        mountPlayer();
      } else {
        pollTimer = window.setInterval(() => {
          if (window.YT?.Player) {
            if (pollTimer) {
              window.clearInterval(pollTimer);
              pollTimer = null;
            }
            mountPlayer();
          }
        }, 60);
      }
    }

    // Watchdog keeps background YT track alive if browser pauses/stalls
    watchdogTimer = window.setInterval(() => {
      if (isDisposed || !readyRef.current || mutedRef.current || modeRef.current === 'silent') return;
      try {
        const st = playerRef.current?.getPlayerState?.();
        if (st === -1 || st === 2 || st === 5) {
          playerRef.current?.unMute?.();
          playerRef.current?.setVolume?.(modeRef.current === 'menu' ? 76 : 90);
          playerRef.current?.playVideo?.();
        }
      } catch {
        // Ignore
      }
    }, 900);

    const handleUserUnlock = () => {
      if (isDisposed || !readyRef.current || mutedRef.current || modeRef.current === 'silent') return;
      try {
        playerRef.current?.unMute?.();
        playerRef.current?.setVolume?.(modeRef.current === 'menu' ? 76 : 90);
        playerRef.current?.playVideo?.();
      } catch {
        // Ignore
      }
    };

    const handlePanicStop = () => {
      try {
        playerRef.current?.mute?.();
        playerRef.current?.pauseVideo?.();
      } catch {
        // Ignore
      }
    };

    window.addEventListener('pointerdown', handleUserUnlock, true);
    window.addEventListener('keydown', handleUserUnlock, true);
    window.addEventListener('countto-panic-trigger', handlePanicStop);

    return () => {
      isDisposed = true;
      if (pollTimer) window.clearInterval(pollTimer);
      if (watchdogTimer) window.clearInterval(watchdogTimer);
      window.removeEventListener('pointerdown', handleUserUnlock, true);
      window.removeEventListener('keydown', handleUserUnlock, true);
      window.removeEventListener('countto-panic-trigger', handlePanicStop);
      readyRef.current = false;
      try {
        playerRef.current?.stopVideo?.();
        playerRef.current?.destroy?.();
      } catch {
        // Ignore
      }
      playerRef.current = null;
    };
  }, []);

  useEffect(() => {
    ensurePlayback();
  }, [mode, isMuted]);

  // Kept inside viewport at 2x2px with 0.01 opacity so browsers never throttle iframe audio
  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed bottom-0 left-0 w-[2px] h-[2px] opacity-[0.01] overflow-hidden z-[90]"
    />
  );
};
