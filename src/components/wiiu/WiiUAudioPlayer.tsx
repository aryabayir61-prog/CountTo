import React, { useEffect, useRef } from 'react';
import { getAudioContext } from '../../utils/audio';

export type WiiUAudioMode = 'boot' | 'menu' | 'splash' | 'silent';

export const WIIU_TRACK_IDS: Record<Exclude<WiiUAudioMode, 'silent'>, string> = {
  boot: 'YTGgxnTffdg',
  menu: 'plVdpR2t0bA',
  splash: '-QgI4w8FdjU',
};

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
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.045);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
      return;
    }

    if (kind === 'select') {
      // Crisp two-tone Wii U bubbly launch chime
      [660, 990].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.055;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.14);
        gain.gain.setValueAtTime(0.065, t);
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
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.14);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
      return;
    }

    // back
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

  const syncPlayerState = () => {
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
    const targetVolume = currentMode === 'menu' ? 74 : 88;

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
      player.playVideo?.();
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    let isDisposed = false;
    let pollTimer: number | null = null;

    const mountPlayer = () => {
      if (isDisposed || !containerRef.current || !window.YT?.Player) return;
      containerRef.current.innerHTML = '';
      const hostEl = document.createElement('div');
      containerRef.current.appendChild(hostEl);

      const initialVideoId =
        modeRef.current === 'silent' ? WIIU_TRACK_IDS.menu : WIIU_TRACK_IDS[modeRef.current];

      playerRef.current = new window.YT.Player(hostEl, {
        videoId: initialVideoId,
        width: '1',
        height: '1',
        playerVars: {
          autoplay: 1,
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
                event.target.setVolume?.(modeRef.current === 'menu' ? 74 : 88);
                event.target.playVideo?.();
              }
            } catch {
              // Ignore
            }
            syncPlayerState();
          },
          onStateChange: (event: any) => {
            if (isDisposed) return;
            // Seamless loop for Wii U Main Menu BGM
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
        const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]');
        if (!existingScript) {
          const tag = document.createElement('script');
          tag.src = 'https://www.youtube.com/iframe_api';
          document.head.appendChild(tag);
        }
        pollTimer = window.setInterval(() => {
          if (window.YT?.Player) {
            if (pollTimer) {
              window.clearInterval(pollTimer);
              pollTimer = null;
            }
            mountPlayer();
          }
        }, 120);
      }
    }

    const handleUserUnlock = () => {
      if (isDisposed || !readyRef.current || mutedRef.current || modeRef.current === 'silent') return;
      try {
        playerRef.current?.unMute?.();
        playerRef.current?.setVolume?.(modeRef.current === 'menu' ? 74 : 88);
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
    window.addEventListener('countto-panic-trigger', handlePanicStop);

    return () => {
      isDisposed = true;
      if (pollTimer) window.clearInterval(pollTimer);
      window.removeEventListener('pointerdown', handleUserUnlock, true);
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
    syncPlayerState();
  }, [mode, isMuted]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed -bottom-16 -left-16 w-px h-px opacity-0 overflow-hidden"
    />
  );
};
