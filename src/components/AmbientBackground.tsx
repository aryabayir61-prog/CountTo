import React, { useEffect, useRef, useState } from 'react';
import { ThemeConfig } from '../types/countdown';

interface AmbientBackgroundProps {
  theme: ThemeConfig;
  isFullscreen?: boolean;
  contained?: boolean;
}

export const AmbientBackground: React.FC<AmbientBackgroundProps> = ({ 
  theme,
  isFullscreen = false,
  contained = false,
}) => {
  const videoConfig = theme.videoBackground;
  const videoId = videoConfig?.youtubeId ?? null;
  const startSeconds = videoConfig?.startSeconds ?? 0;
  const hasCornerWatermark = Boolean(videoConfig?.hasCornerWatermark);
  const hasVideo = Boolean(videoId);
  const hasBackdropImage = Boolean(videoConfig?.thumbnailUrl || videoId);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<any>(null);
  const enforceStartRef = useRef<boolean>(true);
  const [isVideoReady, setIsVideoReady] = useState<boolean>(false);
  const [coverSrc, setCoverSrc] = useState<string>(videoConfig?.thumbnailUrl ?? '');

  // Coordinated audio ducking refs (alarm -> 12%, notification -> 22%, normal -> 100%)
  const currentVolumeRef = useRef<number>(100);
  const targetVolumeRef = useRef<number>(100);
  const alarmDuckRef = useRef<boolean>(false);
  const notifToastDuckRef = useRef<boolean>(false);
  const notifSoundDuckRef = useRef<boolean>(false);
  const panicMutedRef = useRef<boolean>(false);
  const volumeRampTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCoverSrc(videoConfig?.thumbnailUrl ?? '');
    panicMutedRef.current = false;
  }, [videoConfig?.thumbnailUrl, videoId]);

  // Subtle floating dust/constellation canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    const getBoxSize = () => ({
      w: contained ? canvas.parentElement?.clientWidth || 1280 : window.innerWidth,
      h: contained ? canvas.parentElement?.clientHeight || 800 : window.innerHeight,
    });
    let { w: width, h: height } = getBoxSize();
    canvas.width = width;
    canvas.height = height;

    const handleResize = () => {
      if (!canvas) return;
      const next = getBoxSize();
      width = canvas.width = next.w;
      height = canvas.height = next.h;
    };

    window.addEventListener('resize', handleResize);

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      baseAlpha: number;
      phase: number;
      speed: number;
    }

    const particleCount = Math.min(50, Math.floor((width * height) / 30000));
    const particles: Particle[] = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      size: Math.random() * 2 + 1,
      baseAlpha: Math.random() * 0.4 + 0.1,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.02 + 0.008,
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.phase += p.speed;

        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;

        const currentAlpha = p.baseAlpha * (0.6 + 0.4 * Math.sin(p.phase));

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = theme.primary;
        ctx.globalAlpha = currentAlpha;
        ctx.fill();
      });

      ctx.globalAlpha = 1;
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [theme.primary, contained]);

  // YouTube Video Background for Video Themes (Zero YT UI/end-screens/spinners, Full HD quality, Smooth looping)
  useEffect(() => {
    if (!videoId || contained) {
      setIsVideoReady(false);
      return;
    }

    let isDisposed = false;
    let apiPollTimer: number | null = null;
    let guardTimer: number | null = null;
    let unlockListenersAttached = false;
    let initialTitleCleared = false;
    let firstPlayingAtMs: number | null = null;
    let hasSeenTimeAdvance = false;
    let bufferingSinceMs: number | null = null;
    let lastAdvanceAtMs: number | null = null;
    let lastObservedTime: number | null = null;
    let mountTimeMs = Date.now();
    let forcedMutedFallback = false;
    let loopSeekCooldownUntil = 0;
    let isCurrentlyVisible = false;

    enforceStartRef.current = true;
    setIsVideoReady(false);

    const setVisibleSafely = (visible: boolean) => {
      if (isDisposed || isCurrentlyVisible === visible) return;
      isCurrentlyVisible = visible;
      setIsVideoReady(visible);
    };

    const enforceHighQuality = (p: any) => {
      try {
        p?.setPlaybackQualityRange?.('hd720', 'hd2160');
        const q = p?.getPlaybackQuality?.();
        if (!q || q === 'small' || q === 'medium' || q === 'large' || q === 'tiny') {
          p?.setPlaybackQuality?.('hd1080');
        }
      } catch {
        // Ignore if player doesn't support quality hint
      }
    };

    const stripYouTubeCaptions = (p: any) => {
      try {
        p?.unloadModule?.('captions');
        p?.unloadModule?.('cc');
        p?.setOption?.('captions', 'track', {});
        p?.setOption?.('cc', 'track', {});
      } catch {
        // Ignore if module isn't loaded
      }
    };

    const detachUnlockListeners = () => {
      if (!unlockListenersAttached) return;
      unlockListenersAttached = false;
      window.removeEventListener('pointerdown', handleUserUnlock, true);
      window.removeEventListener('keydown', handleUserUnlock, true);
    };

    const handleUserUnlock = () => {
      const p = ytPlayerRef.current;
      if (!p || isDisposed || panicMutedRef.current) return;
      try {
        stripYouTubeCaptions(p);
        forcedMutedFallback = false;
        p.unMute?.();
        p.setVolume?.(currentVolumeRef.current);
        if (startSeconds > 0) {
          const cur = p.getCurrentTime?.();
          if (typeof cur === 'number' && cur < startSeconds - 1.5) {
            p.seekTo?.(startSeconds, true);
          }
        }
        const st = p.getPlayerState?.();
        if (st !== 1 && st !== 3) {
          p.playVideo?.();
        }
        detachUnlockListeners();
      } catch {
        // Ignore transient YT API errors
      }
    };

    const attachUnlockListeners = () => {
      if (unlockListenersAttached || isDisposed) return;
      unlockListenersAttached = true;
      window.addEventListener('pointerdown', handleUserUnlock, true);
      window.addEventListener('keydown', handleUserUnlock, true);
    };

    const mountPlayer = () => {
      if (isDisposed || !ytContainerRef.current || ytPlayerRef.current) return;
      if (!window.YT || !window.YT.Player) return;

      // Create an isolated child node because YT.Player replaces its target element with an <iframe>
      ytContainerRef.current.innerHTML = '';
      const targetEl = document.createElement('div');
      targetEl.style.width = '100%';
      targetEl.style.height = '100%';
      targetEl.style.pointerEvents = 'none';
      ytContainerRef.current.appendChild(targetEl);

      const currentOrigin =
        typeof window !== 'undefined' && window.location.origin
          ? window.location.origin
          : 'https://localhost';

      mountTimeMs = Date.now();

      try {
        ytPlayerRef.current = new window.YT.Player(targetEl, {
          videoId,
          host: 'https://www.youtube-nocookie.com',
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            cc_load_policy: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            showinfo: 0,
            start: startSeconds,
            mute: 0,
            origin: currentOrigin,
            enablejsapi: 1,
          },
          events: {
            onReady: (ev: any) => {
              if (isDisposed) return;
              const p = ev.target;
              const iframe = p?.getIframe?.();
              if (iframe) {
                iframe.setAttribute('tabindex', '-1');
                iframe.setAttribute('aria-hidden', 'true');
                iframe.style.pointerEvents = 'none';
              }
              stripYouTubeCaptions(p);
              enforceHighQuality(p);
              try {
                if (panicMutedRef.current) {
                  p.mute?.();
                  p.setVolume?.(0);
                } else {
                  p.unMute?.();
                  p.setVolume?.(currentVolumeRef.current);
                }
                // Do NOT redundantly seekTo(startSeconds) here — playerVars.start already buffered it;
                // seeking again discards the preloaded head chunk and causes double buffering.
                if (startSeconds > 0) {
                  const cur = p.getCurrentTime?.();
                  if (typeof cur === 'number' && cur < startSeconds - 1.5) {
                    p.seekTo?.(startSeconds, true);
                  }
                }
                p.playVideo?.();
              } catch {
                // Ignore
              }
              attachUnlockListeners();
            },
            onApiChange: (ev: any) => {
              if (isDisposed) return;
              stripYouTubeCaptions(ev.target);
              enforceHighQuality(ev.target);
            },
            onPlaybackQualityChange: (ev: any) => {
              if (isDisposed) return;
              if (ev?.data === 'small' || ev?.data === 'medium' || ev?.data === 'tiny') {
                enforceHighQuality(ev.target);
              }
            },
            onStateChange: (ev: any) => {
              if (isDisposed) return;
              const p = ev.target;
              stripYouTubeCaptions(p);

              if (ev.data === 1) {
                // Playing
                bufferingSinceMs = null;
                if (firstPlayingAtMs === null) {
                  firstPlayingAtMs = Date.now();
                }
                lastAdvanceAtMs = Date.now();
                enforceHighQuality(p);
                try {
                  if (!forcedMutedFallback && p.isMuted?.()) {
                    p.unMute?.();
                  }
                  p.setVolume?.(currentVolumeRef.current);

                  if (startSeconds > 0) {
                    const cur = p.getCurrentTime?.();
                    if (
                      enforceStartRef.current &&
                      typeof cur === 'number' &&
                      cur < startSeconds - 1.5
                    ) {
                      enforceStartRef.current = false;
                      p.seekTo?.(startSeconds, true);
                    } else {
                      enforceStartRef.current = false;
                    }
                  } else {
                    enforceStartRef.current = false;
                  }

                  if (!p.isMuted?.()) {
                    detachUnlockListeners();
                  } else {
                    attachUnlockListeners();
                  }
                } catch {
                  // Ignore
                }
              } else if (ev.data === 3) {
                // Buffering: start clock; guardTimer veils if buffering persists beyond 320ms
                if (bufferingSinceMs === null) {
                  bufferingSinceMs = Date.now();
                }
              } else if (ev.data === 0) {
                // Ended fallback: immediately veil so rel=0 channel recommendations NEVER show, then loop
                setVisibleSafely(false);
                firstPlayingAtMs = null;
                hasSeenTimeAdvance = false;
                lastAdvanceAtMs = null;
                lastObservedTime = null;
                loopSeekCooldownUntil = Date.now() + 2800;
                enforceStartRef.current = true;
                try {
                  if (!forcedMutedFallback) {
                    p.unMute?.();
                  }
                  p.setVolume?.(currentVolumeRef.current);
                  p.seekTo?.(startSeconds, true);
                  p.playVideo?.();
                } catch {
                  // Ignore
                }
              } else if (ev.data === -1 || ev.data === 2) {
                // Unstarted or Paused: hide immediately so YouTube's rel=0 "More from channel" drawer never flashes
                setVisibleSafely(false);
                firstPlayingAtMs = null;
                hasSeenTimeAdvance = false;
                lastAdvanceAtMs = null;
                lastObservedTime = null;
                if (ev.data === 2) {
                  // Resume right away if unexpectedly paused
                  try {
                    p.playVideo?.();
                  } catch {
                    // Ignore
                  }
                }
                attachUnlockListeners();
              }
            },
          },
        });
      } catch {
        // Ignore initialization errors
      }
    };

    // Continuous 200ms safeguard:
    // - Prevents YouTube End Screens & rel=0 channel recommendation shelves by looping 25s before end
    // - Uses loopSeekCooldownUntil so seekTo never fires multiple times in a row (kills loop re-buffering)
    // - Recovers silently via muted autoplay if browser blocks sound on load
    // - Veils behind crisp high-res artwork during stalls or buffering so spinners never show
    guardTimer = window.setInterval(() => {
      const p = ytPlayerRef.current;
      if (!p || isDisposed) return;
      stripYouTubeCaptions(p);

      try {
        const st = p.getPlayerState?.();
        const now = Date.now();

        if (st === 1) {
          bufferingSinceMs = null;
          const cur = p.getCurrentTime?.();
          const dur = p.getDuration?.();

          // Correct startup drift only if significantly behind startSeconds and not mid-seek
          if (
            startSeconds > 0 &&
            now > loopSeekCooldownUntil &&
            typeof cur === 'number' &&
            cur < startSeconds - 1.5
          ) {
            loopSeekCooldownUntil = now + 2200;
            p.seekTo?.(startSeconds, true);
            lastObservedTime = null;
            hasSeenTimeAdvance = false;
            firstPlayingAtMs = null;
            return;
          }

          // Compute end-screen-safe cutoff:
          // YouTube allows creator End Screens in the last 20 seconds (dur - 20 .. dur).
          // Looping at dur - 25 guarantees end-screen cards & rel=0 channel shelves NEVER appear.
          if (typeof dur === 'number' && dur > startSeconds + 6 && typeof cur === 'number') {
            const usableSpan = dur - startSeconds;
            const safeEndCutoff =
              usableSpan > 42
                ? dur - 25
                : usableSpan > 28
                  ? dur - 22
                  : usableSpan > 12
                    ? startSeconds + usableSpan * 0.65
                    : Math.max(startSeconds + 3, dur - 4);

            if (cur >= safeEndCutoff && now > loopSeekCooldownUntil) {
              // Veil smoothly right before seekTo so any brief seek buffer is invisible
              setVisibleSafely(false);
              hasSeenTimeAdvance = false;
              firstPlayingAtMs = null;
              lastAdvanceAtMs = null;
              lastObservedTime = null;
              loopSeekCooldownUntil = now + 3200;
              enforceStartRef.current = true;
              p.seekTo?.(startSeconds, true);
              return;
            }
          }

          // Track genuine playback progression cleanly (immune to YT postMessage polling cadence jitter)
          if (firstPlayingAtMs === null) {
            firstPlayingAtMs = now;
          }
          if (typeof cur === 'number') {
            if (lastObservedTime === null || cur > lastObservedTime + 0.01) {
              if (lastObservedTime !== null && cur > lastObservedTime + 0.01) {
                hasSeenTimeAdvance = true;
              }
              lastAdvanceAtMs = now;
              lastObservedTime = cur;
            } else if (lastAdvanceAtMs !== null && now - lastAdvanceAtMs >= 1800) {
              // Real playback stall (>1.8s without time movement)
              setVisibleSafely(false);
              hasSeenTimeAdvance = false;
              firstPlayingAtMs = now;
            }

            if (hasSeenTimeAdvance) {
              const elapsedPlaying = now - (firstPlayingAtMs ?? now);
              const requiredMs = initialTitleCleared ? 180 : 1200;
              if (elapsedPlaying >= requiredMs) {
                initialTitleCleared = true;
                setVisibleSafely(true);
              }
            }
          }
        } else if (st === 3) {
          // Buffering: hide behind artwork only if buffering persists >320ms
          if (bufferingSinceMs === null) bufferingSinceMs = now;
          if (now - bufferingSinceMs >= 320) {
            setVisibleSafely(false);
            hasSeenTimeAdvance = false;
            firstPlayingAtMs = null;
            lastObservedTime = null;
          }
        } else if (st === 0) {
          setVisibleSafely(false);
          hasSeenTimeAdvance = false;
          firstPlayingAtMs = null;
          lastObservedTime = null;
          if (now > loopSeekCooldownUntil) {
            loopSeekCooldownUntil = now + 2800;
            enforceStartRef.current = true;
            p.seekTo?.(startSeconds, true);
            p.playVideo?.();
          }
        } else if (st === -1 || st === 2) {
          setVisibleSafely(false);
          hasSeenTimeAdvance = false;
          firstPlayingAtMs = null;
          lastObservedTime = null;

          // If browser autoplay policy keeps the player unstarted/paused for >1.05s,
          // seamlessly start muted so video animates cleanly without freezing,
          // and unmute cleanly when the user interacts.
          if (!forcedMutedFallback && now - mountTimeMs >= 1050) {
            forcedMutedFallback = true;
            p.mute?.();
            p.playVideo?.();
            attachUnlockListeners();
          }
        }
      } catch {
        // Ignore transient YT API errors
      }
    }, 200);

    if (window.YT && window.YT.Player) {
      mountPlayer();
    } else {
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevReady) prevReady();
        if (!isDisposed) {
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
      }, 120);
    }

    return () => {
      isDisposed = true;
      detachUnlockListeners();
      if (apiPollTimer) window.clearInterval(apiPollTimer);
      if (guardTimer) window.clearInterval(guardTimer);
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.stopVideo?.();
          ytPlayerRef.current.destroy?.();
        } catch {
          // Ignore
        }
        ytPlayerRef.current = null;
      }
      if (ytContainerRef.current) {
        ytContainerRef.current.innerHTML = '';
      }
      setIsVideoReady(false);
    };
  }, [videoId, startSeconds]);

  // Smoothly duck background video theme volume (Minecraft, Huzurlu Köy, etc.) for notifications & alarms
  useEffect(() => {
    const syncTargetVolume = () => {
      const nextTarget = alarmDuckRef.current
        ? 12
        : notifToastDuckRef.current || notifSoundDuckRef.current
          ? 22
          : 100;

      if (nextTarget === targetVolumeRef.current) return;
      targetVolumeRef.current = nextTarget;

      if (volumeRampTimerRef.current) {
        window.clearInterval(volumeRampTimerRef.current);
        volumeRampTimerRef.current = null;
      }

      const startVol = currentVolumeRef.current;
      const isDuckingDown = nextTarget < startVol;
      const durationMs = isDuckingDown ? 240 : 620;
      const steps = isDuckingDown ? 6 : 12;
      const stepMs = Math.round(durationMs / steps);
      let step = 0;

      volumeRampTimerRef.current = window.setInterval(() => {
        step += 1;
        const progress = Math.min(1, step / steps);
        const eased = isDuckingDown
          ? 1 - Math.pow(1 - progress, 2)
          : progress * (2 - progress);
        const vol = Math.round(startVol + (nextTarget - startVol) * eased);
        currentVolumeRef.current = vol;

        try {
          ytPlayerRef.current?.setVolume?.(vol);
        } catch {
          // Ignore
        }

        if (step >= steps) {
          currentVolumeRef.current = nextTarget;
          if (volumeRampTimerRef.current) {
            window.clearInterval(volumeRampTimerRef.current);
            volumeRampTimerRef.current = null;
          }
        }
      }, stepMs);
    };

    const handleAlarmDuck = (e: Event) => {
      alarmDuckRef.current = Boolean((e as CustomEvent<{ active?: boolean }>).detail?.active);
      syncTargetVolume();
    };

    const handleNotifDuck = (e: Event) => {
      const detail = (e as CustomEvent<{ source?: 'toast' | 'sound'; active?: boolean }>).detail;
      if (!detail) return;
      if (detail.source === 'sound') {
        notifSoundDuckRef.current = Boolean(detail.active);
      } else {
        notifToastDuckRef.current = Boolean(detail.active);
      }
      syncTargetVolume();
    };

    const handlePanicTrigger = () => {
      panicMutedRef.current = true;
      currentVolumeRef.current = 0;
      if (volumeRampTimerRef.current) {
        window.clearInterval(volumeRampTimerRef.current);
        volumeRampTimerRef.current = null;
      }
      try {
        ytPlayerRef.current?.mute?.();
        ytPlayerRef.current?.setVolume?.(0);
      } catch {
        // Ignore
      }
    };

    window.addEventListener('countto-alarm-duck', handleAlarmDuck);
    window.addEventListener('countto-notification-duck', handleNotifDuck);
    window.addEventListener('countto-panic-trigger', handlePanicTrigger);
    return () => {
      window.removeEventListener('countto-alarm-duck', handleAlarmDuck);
      window.removeEventListener('countto-notification-duck', handleNotifDuck);
      window.removeEventListener('countto-panic-trigger', handlePanicTrigger);
      if (volumeRampTimerRef.current) {
        window.clearInterval(volumeRampTimerRef.current);
        volumeRampTimerRef.current = null;
      }
    };
  }, []);

  return (
    <div className={`${contained ? 'absolute' : 'fixed'} inset-0 pointer-events-none overflow-hidden z-0 transition-opacity duration-1000 opacity-100`}>
      {/* Base theme gradient (kept behind video/backdrop as fallback) */}
      <div
        className={`absolute inset-0 transition-all duration-1000 ${
          hasBackdropImage ? 'opacity-100' : 'opacity-90'
        }`}
        style={{
          background: theme.bgGradient,
        }}
      />

      {/* High-resolution theme artwork backdrop: replaces any loading skeleton, stall, or loop transition */}
      {hasBackdropImage && coverSrc && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <img
            src={coverSrc}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => {
              if (
                videoConfig?.thumbnailFallbackUrl &&
                coverSrc !== videoConfig.thumbnailFallbackUrl
              ) {
                setCoverSrc(videoConfig.thumbnailFallbackUrl);
              }
            }}
            className="w-full h-full object-cover brightness-[0.86] saturate-[1.06]"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at 50% 45%, rgba(4, 10, 7, 0.22) 0%, rgba(4, 10, 7, 0.56) 100%)',
            }}
          />
        </div>
      )}

      {/* Fullscreen Full-Bleed Video Background */}
      {hasVideo && (
        <div
          className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity ${
            isVideoReady ? 'opacity-100 duration-700' : 'opacity-[0.01] duration-200'
          }`}
        >
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none overflow-hidden"
            style={{
              width: 'max(100vw, 177.78vh)',
              height: 'max(100vh, 56.25vw)',
            }}
          >
            {/* Native 1:1 pixel overscan (114% layout box without CSS transform scaling blur) cleanly crops edge UI while keeping 1080p+ sharpness */}
            <div
              ref={ytContainerRef}
              className="w-[114%] h-[114%] -ml-[7%] -mt-[7%] pointer-events-none"
            />

            {/* Seamless Feathered Corner Blur masking creator watermarks invisibly */}
            {hasCornerWatermark && (
              <div
                className="absolute bottom-0 left-0 pointer-events-none w-[28%] min-w-[320px] h-[14%] min-h-[104px]"
                style={{
                  backdropFilter: 'blur(42px) brightness(0.96)',
                  WebkitBackdropFilter: 'blur(42px) brightness(0.96)',
                  maskImage:
                    'radial-gradient(ellipse 90% 85% at 15% 85%, #000 45%, rgba(0,0,0,0.75) 68%, transparent 100%)',
                  WebkitMaskImage:
                    'radial-gradient(ellipse 90% 85% at 15% 85%, #000 45%, rgba(0,0,0,0.75) 68%, transparent 100%)',
                }}
              />
            )}
          </div>

          {/* CountTo Special Theme Badge positioned cleanly inside viewport corner */}
          {hasCornerWatermark && (
            <div
              className={`${contained ? 'absolute' : 'fixed'} left-6 pointer-events-none flex items-center gap-2 px-3 py-1 rounded-full border border-white/15 bg-white/[0.07] backdrop-blur-xl shadow-sm transition-all duration-300 ${
                isFullscreen ? 'bottom-5' : 'bottom-[54px]'
              }`}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{
                  backgroundColor: theme.primary,
                  boxShadow: `0 0 8px ${theme.primary}`,
                }}
              />
              <span className="text-[11px] font-medium tracking-wide text-white/85 whitespace-nowrap">
                CountTo Special Theme
              </span>
            </div>
          )}

          {/* Contrast scrim preserving video depth while keeping CountTo digits crisp */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at 50% 45%, rgba(4, 10, 7, 0.24) 0%, rgba(4, 10, 7, 0.54) 100%)',
            }}
          />
        </div>
      )}

      {/* Ambient Large Glow Spots */}
      <div
        className="absolute -top-[25vw] left-1/2 -translate-x-1/2 w-[75vw] h-[75vw] rounded-full blur-[140px] pointer-events-none transition-all duration-1000 ease-out"
        style={{ 
          backgroundColor: theme.primary,
          opacity: hasBackdropImage ? 0.1 : 0.22,
        }}
      />
      <div
        className="absolute -bottom-[20vw] right-[10vw] w-[55vw] h-[55vw] rounded-full blur-[120px] pointer-events-none transition-all duration-1000 ease-out"
        style={{ 
          backgroundColor: theme.secondary,
          opacity: hasBackdropImage ? 0.08 : 0.16,
        }}
      />

      {/* Micro-mesh Grid Pattern for subtle depth */}
      <div 
        className={`absolute inset-0 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:24px_24px] ${
          hasBackdropImage ? 'opacity-[0.015]' : 'opacity-[0.03]'
        }`} 
      />

      {/* Interactive Stardust Canvas */}
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 w-full h-full transition-opacity duration-700 ${
          hasBackdropImage ? 'opacity-45' : 'opacity-100'
        }`}
      />
    </div>
  );
};
