import React, { useEffect, useRef } from 'react';

const ALARM_YOUTUBE_ID = 'uZ0ALVO8Jfc';
const FALLBACK_DURATION_SEC = 12;

interface KronometreAlarmPlayerProps {
  shouldPreload: boolean;
  isPlaying: boolean;
  isMuted: boolean;
  onProgress: (remainingSec: number, progressPct: number) => void;
  onEnded: () => void;
  onFallbackTrigger?: () => void;
}

/**
 * Silent background pre-loader & audio playback controller for the Kronometre alarm sound.
 * Pre-renders and buffers the YouTube audio stream (~1 min before timer end) so playback
 * starts instantaneously with zero delay when Kronometre hits 00:00:00.
 */
export const KronometreAlarmPlayer: React.FC<KronometreAlarmPlayerProps> = ({
  shouldPreload,
  isPlaying,
  isMuted,
  onProgress,
  onEnded,
  onFallbackTrigger,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const isMutedRef = useRef<boolean>(isMuted);
  const onProgressRef = useRef(onProgress);
  const onEndedRef = useRef(onEnded);
  const onFallbackTriggerRef = useRef(onFallbackTrigger);

  isPlayingRef.current = isPlaying;
  isMutedRef.current = isMuted;
  onProgressRef.current = onProgress;
  onEndedRef.current = onEnded;
  onFallbackTriggerRef.current = onFallbackTrigger;

  const hasPrimedRef = useRef<boolean>(false);
  const hasStartedPlaybackRef = useRef<boolean>(false);
  const hasFinishedSessionRef = useRef<boolean>(false);
  const fallbackActiveRef = useRef<boolean>(false);
  const playStartedPerfRef = useRef<number>(0);
  const knownDurationRef = useRef<number>(0);

  // Notify AmbientBackground to gently duck video theme audio while the alarm rings
  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('countto-alarm-duck', { detail: { active: isPlaying && !isMuted } })
    );
    return () => {
      if (isPlaying) {
        window.dispatchEvent(
          new CustomEvent('countto-alarm-duck', { detail: { active: false } })
        );
      }
    };
  }, [isPlaying, isMuted]);

  // Mount & pre-warm hidden YouTube player when shouldPreload becomes active
  useEffect(() => {
    if (!shouldPreload && !isPlaying) {
      hasPrimedRef.current = false;
      knownDurationRef.current = 0;
      if (playerRef.current) {
        try {
          playerRef.current.stopVideo?.();
          playerRef.current.destroy?.();
        } catch {
          // Ignore cleanup errors
        }
        playerRef.current = null;
      }
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
      return;
    }

    let disposed = false;
    let apiPollTimer: number | null = null;

    const mountPlayer = () => {
      if (disposed || !containerRef.current || playerRef.current) return;
      if (!window.YT || !window.YT.Player) return;

      containerRef.current.innerHTML = '';
      const targetEl = document.createElement('div');
      targetEl.style.width = '2px';
      targetEl.style.height = '2px';
      containerRef.current.appendChild(targetEl);

      const currentOrigin =
        typeof window !== 'undefined' && window.location.origin
          ? window.location.origin
          : 'https://localhost';

      try {
        playerRef.current = new window.YT.Player(targetEl, {
          videoId: ALARM_YOUTUBE_ID,
          width: 2,
          height: 2,
          playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            showinfo: 0,
            mute: 1,
            origin: currentOrigin,
            enablejsapi: 1,
          },
          events: {
            onReady: (ev: any) => {
              if (disposed) return;
              const p = ev.target;
              const iframe = p?.getIframe?.();
              if (iframe) {
                iframe.setAttribute('tabindex', '-1');
                iframe.setAttribute('aria-hidden', 'true');
                iframe.style.pointerEvents = 'none';
              }
              try {
                const dur = p.getDuration?.();
                if (typeof dur === 'number' && dur > 0) {
                  knownDurationRef.current = dur;
                }
                if (isPlayingRef.current) {
                  p.seekTo?.(0, true);
                  if (isMutedRef.current) {
                    p.mute?.();
                  } else {
                    p.unMute?.();
                    p.setVolume?.(100);
                  }
                  p.playVideo?.();
                } else {
                  // Silent background pre-buffer
                  p.mute?.();
                  p.playVideo?.();
                }
              } catch {
                // Ignore transient YT API errors
              }
            },
            onStateChange: (ev: any) => {
              if (disposed) return;
              const p = ev.target;
              try {
                const dur = p.getDuration?.();
                if (typeof dur === 'number' && dur > 0) {
                  knownDurationRef.current = dur;
                }

                // 1 = PLAYING
                if (ev.data === 1) {
                  if (!isPlayingRef.current) {
                    // Finish silent warm-up: pause & rewind cleanly to 00:00
                    if (!hasPrimedRef.current) {
                      hasPrimedRef.current = true;
                      p.pauseVideo?.();
                      p.seekTo?.(0, true);
                    }
                  } else {
                    hasStartedPlaybackRef.current = true;
                    fallbackActiveRef.current = false;
                    if (isMutedRef.current) {
                      p.mute?.();
                    } else {
                      p.unMute?.();
                      p.setVolume?.(100);
                    }
                  }
                } else if (ev.data === 0) {
                  // 0 = ENDED
                  if (isPlayingRef.current && hasStartedPlaybackRef.current && !hasFinishedSessionRef.current) {
                    hasFinishedSessionRef.current = true;
                    onProgressRef.current(0, 100);
                    onEndedRef.current();
                  }
                }
              } catch {
                // Ignore
              }
            },
          },
        });
      } catch {
        // Ignore initialization errors
      }
    };

    if (window.YT && window.YT.Player) {
      mountPlayer();
    } else {
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevReady) prevReady();
        if (!disposed) {
          mountPlayer();
        }
      };

      if (!document.getElementById('yt-iframe-api-script')) {
        const tag = document.createElement('script');
        tag.id = 'yt-iframe-api-script';
        tag.src = 'https://www.youtube.com/iframe_api';
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
      }

      apiPollTimer = window.setInterval(() => {
        if (window.YT && window.YT.Player) {
          if (apiPollTimer) {
            window.clearInterval(apiPollTimer);
            apiPollTimer = null;
          }
          mountPlayer();
        }
      }, 150);
    }

    return () => {
      disposed = true;
      if (apiPollTimer) window.clearInterval(apiPollTimer);
    };
  }, [shouldPreload, isPlaying]);

  // Destroy player on component unmount
  useEffect(() => {
    return () => {
      if (playerRef.current) {
        try {
          playerRef.current.stopVideo?.();
          playerRef.current.destroy?.();
        } catch {
          // Ignore
        }
        playerRef.current = null;
      }
    };
  }, []);

  // Sync mute state immediately during alarm playback
  useEffect(() => {
    const p = playerRef.current;
    if (!p || !isPlaying) return;
    try {
      if (isMuted) {
        p.mute?.();
      } else {
        p.unMute?.();
        p.setVolume?.(100);
      }
    } catch {
      // Ignore
    }
  }, [isMuted, isPlaying]);

  // Drive active alarm playback, remaining-seconds updates, and completion
  useEffect(() => {
    if (!isPlaying) {
      hasStartedPlaybackRef.current = false;
      hasFinishedSessionRef.current = false;
      fallbackActiveRef.current = false;
      return;
    }

    hasStartedPlaybackRef.current = false;
    hasFinishedSessionRef.current = false;
    fallbackActiveRef.current = false;
    playStartedPerfRef.current = performance.now();

    const initialEst =
      knownDurationRef.current > 0
        ? Math.ceil(knownDurationRef.current)
        : FALLBACK_DURATION_SEC;
    onProgressRef.current(initialEst, 0);

    const startYouTubeAudio = () => {
      const p = playerRef.current;
      if (!p) return;
      try {
        p.seekTo?.(0, true);
        if (isMutedRef.current) {
          p.mute?.();
        } else {
          p.unMute?.();
          p.setVolume?.(100);
        }
        p.playVideo?.();
      } catch {
        // Ignore
      }
    };

    startYouTubeAudio();

    const unlockGesture = () => {
      const p = playerRef.current;
      if (!p || !isPlayingRef.current) return;
      try {
        if (!isMutedRef.current) {
          p.unMute?.();
          p.setVolume?.(100);
        }
        if (p.getPlayerState?.() !== 1) {
          p.playVideo?.();
        }
      } catch {
        // Ignore
      }
    };

    window.addEventListener('pointerdown', unlockGesture, true);
    window.addEventListener('keydown', unlockGesture, true);

    const progressTimer = window.setInterval(() => {
      if (hasFinishedSessionRef.current) return;

      const p = playerRef.current;
      const elapsedSinceStart = (performance.now() - playStartedPerfRef.current) / 1000;

      if (p) {
        try {
          const st = p.getPlayerState?.();
          const dur = p.getDuration?.();
          const cur = p.getCurrentTime?.();

          if (typeof dur === 'number' && dur > 0) {
            knownDurationRef.current = dur;
          }

          if (st === 1 && typeof cur === 'number') {
            hasStartedPlaybackRef.current = true;
            fallbackActiveRef.current = false;

            const effectiveDur =
              typeof dur === 'number' && dur > 0
                ? dur
                : knownDurationRef.current > 0
                  ? knownDurationRef.current
                  : FALLBACK_DURATION_SEC;

            const rem = Math.max(0, effectiveDur - cur);
            const pct = Math.min(100, Math.max(0, (cur / effectiveDur) * 100));
            const remSec = Math.max(0, Math.ceil(rem));

            onProgressRef.current(remSec, pct);

            if (cur > 0.4 && rem <= 0.18) {
              hasFinishedSessionRef.current = true;
              p.pauseVideo?.();
              p.seekTo?.(0, true);
              onProgressRef.current(0, 100);
              onEndedRef.current();
            }
            return;
          }

          if (st === 0 && hasStartedPlaybackRef.current) {
            hasFinishedSessionRef.current = true;
            p.seekTo?.(0, true);
            onProgressRef.current(0, 100);
            onEndedRef.current();
            return;
          }
        } catch {
          // Fall through to resilient timer
        }
      }

      // If YT iframe hasn't started after 1.6s (e.g. offline/blocked), run smooth fallback countdown
      if (!hasStartedPlaybackRef.current && elapsedSinceStart >= 1.6) {
        if (!fallbackActiveRef.current) {
          fallbackActiveRef.current = true;
          onFallbackTriggerRef.current?.();
        }
        const total =
          knownDurationRef.current > 0 ? knownDurationRef.current : FALLBACK_DURATION_SEC;
        const rem = Math.max(0, total - elapsedSinceStart);
        const pct = Math.min(100, Math.max(0, (elapsedSinceStart / total) * 100));
        onProgressRef.current(Math.max(0, Math.ceil(rem)), pct);

        if (rem <= 0.05) {
          hasFinishedSessionRef.current = true;
          onProgressRef.current(0, 100);
          onEndedRef.current();
        }
      } else if (!hasStartedPlaybackRef.current) {
        // Keep estimated countdown updated before first YT play frame arrives
        const estDur =
          knownDurationRef.current > 0 ? knownDurationRef.current : FALLBACK_DURATION_SEC;
        const rem = Math.max(1, Math.ceil(estDur - elapsedSinceStart));
        onProgressRef.current(rem, Math.min(100, (elapsedSinceStart / estDur) * 100));
      }
    }, 100);

    return () => {
      window.removeEventListener('pointerdown', unlockGesture, true);
      window.removeEventListener('keydown', unlockGesture, true);
      window.clearInterval(progressTimer);
      const p = playerRef.current;
      if (p) {
        try {
          p.pauseVideo?.();
          p.mute?.();
          p.seekTo?.(0, true);
        } catch {
          // Ignore
        }
      }
    };
  }, [isPlaying]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed -left-[9999px] -top-[9999px] w-[2px] h-[2px] opacity-0 pointer-events-none overflow-hidden"
    />
  );
};
