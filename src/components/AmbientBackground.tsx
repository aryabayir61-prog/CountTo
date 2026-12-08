import React, { useEffect, useRef, useState } from 'react';
import { ThemeConfig } from '../types/countdown';

interface AmbientBackgroundProps {
  theme: ThemeConfig;
  isFullscreen?: boolean;
}

export const AmbientBackground: React.FC<AmbientBackgroundProps> = ({ 
  theme,
  isFullscreen = false,
}) => {
  const videoConfig = theme.videoBackground;
  const videoId = videoConfig?.youtubeId ?? null;
  const startSeconds = videoConfig?.startSeconds ?? 0;
  const hasCornerWatermark = Boolean(videoConfig?.hasCornerWatermark);
  const hasVideo = Boolean(videoId);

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
  const volumeRampTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCoverSrc(videoConfig?.thumbnailUrl ?? '');
  }, [videoConfig?.thumbnailUrl, videoId]);

  // Subtle floating dust/constellation canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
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
  }, [theme.primary]);

  // YouTube Video Background for Video Themes (Zero YT UI/end-screens/spinners, Full HD quality, Smooth looping)
  useEffect(() => {
    if (!videoId) {
      setIsVideoReady(false);
      return;
    }

    let isDisposed = false;
    let apiPollTimer: number | null = null;
    let guardTimer: number | null = null;
    let unlockListenersAttached = false;
    let initialTitleCleared = false;
    let playingAdvancingMs = 0;
    let bufferingSinceMs: number | null = null;
    let stalledSinceMs: number | null = null;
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
      if (!p || isDisposed) return;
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
              try {
                p.unMute?.();
                p.setVolume?.(currentVolumeRef.current);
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
            },
            onStateChange: (ev: any) => {
              if (isDisposed) return;
              const p = ev.target;
              stripYouTubeCaptions(p);

              if (ev.data === 1) {
                // Playing
                bufferingSinceMs = null;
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
                // Buffering: start clock; guardTimer veils if buffering persists beyond 280ms
                if (bufferingSinceMs === null) {
                  bufferingSinceMs = Date.now();
                }
              } else if (ev.data === 0) {
                // Ended fallback: immediately veil so rel=0 channel recommendations NEVER show, then loop
                setVisibleSafely(false);
                playingAdvancingMs = 0;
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
                playingAdvancingMs = 0;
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
            playingAdvancingMs = 0;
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
              playingAdvancingMs = 0;
              lastObservedTime = null;
              loopSeekCooldownUntil = now + 3200;
              enforceStartRef.current = true;
              p.seekTo?.(startSeconds, true);
              return;
            }
          }

          // Track genuine frame progression
          if (typeof cur === 'number') {
            if (lastObservedTime !== null && cur > lastObservedTime + 0.02) {
              stalledSinceMs = null;
              playingAdvancingMs += 200;

              // Wait ~1400ms on initial mount for YouTube's top title bar fade-out;
              // on subsequent loops/buffer recoveries, reveal immediately after 200ms of advancing frames.
              const requiredMs = initialTitleCleared ? 200 : 1400;
              if (playingAdvancingMs >= requiredMs) {
                initialTitleCleared = true;
                setVisibleSafely(true);
              }
            } else {
              if (stalledSinceMs === null) stalledSinceMs = now;
              if (now - stalledSinceMs >= 750) {
                setVisibleSafely(false);
                playingAdvancingMs = 0;
              }
            }
            lastObservedTime = cur;
          }
        } else if (st === 3) {
          // Buffering: hide quickly behind artwork so YouTube's loading spinner never shows
          if (bufferingSinceMs === null) bufferingSinceMs = now;
          if (now - bufferingSinceMs >= 260) {
            setVisibleSafely(false);
            playingAdvancingMs = 0;
            lastObservedTime = null;
          }
        } else if (st === 0) {
          setVisibleSafely(false);
          playingAdvancingMs = 0;
          lastObservedTime = null;
          if (now > loopSeekCooldownUntil) {
            loopSeekCooldownUntil = now + 2800;
            enforceStartRef.current = true;
            p.seekTo?.(startSeconds, true);
            p.playVideo?.();
          }
        } else if (st === -1 || st === 2) {
          setVisibleSafely(false);
          playingAdvancingMs = 0;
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

    window.addEventListener('countto-alarm-duck', handleAlarmDuck);
    window.addEventListener('countto-notification-duck', handleNotifDuck);
    return () => {
      window.removeEventListener('countto-alarm-duck', handleAlarmDuck);
      window.removeEventListener('countto-notification-duck', handleNotifDuck);
      if (volumeRampTimerRef.current) {
        window.clearInterval(volumeRampTimerRef.current);
        volumeRampTimerRef.current = null;
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 transition-opacity duration-1000 opacity-100">
      {/* Base theme gradient (kept behind video as fallback) */}
      <div
        className={`absolute inset-0 transition-all duration-1000 ${
          hasVideo ? 'opacity-100' : 'opacity-90'
        }`}
        style={{
          background: theme.bgGradient,
        }}
      />

      {/* High-resolution theme artwork backdrop: replaces any loading skeleton, stall, or loop transition */}
      {hasVideo && coverSrc && (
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
            className="w-full h-full object-cover scale-[1.06] brightness-[0.82] saturate-[1.08]"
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
            isVideoReady ? 'opacity-100 duration-700' : 'opacity-0 duration-200'
          }`}
        >
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none overflow-hidden"
            style={{
              width: 'max(100vw, 177.78vh)',
              height: 'max(100vh, 56.25vw)',
            }}
          >
            {/* 18% overscan cleanly crops top title bar, Watch Later, bottom YouTube watermark, and edge captions without degrading HD stream quality */}
            <div
              ref={ytContainerRef}
              className="w-full h-full pointer-events-none scale-[1.18]"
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
              className={`fixed left-6 pointer-events-none flex items-center gap-2 px-3 py-1 rounded-full border border-white/15 bg-white/[0.07] backdrop-blur-xl shadow-sm transition-all duration-300 ${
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
          opacity: hasVideo ? 0.1 : 0.22,
        }}
      />
      <div
        className="absolute -bottom-[20vw] right-[10vw] w-[55vw] h-[55vw] rounded-full blur-[120px] pointer-events-none transition-all duration-1000 ease-out"
        style={{ 
          backgroundColor: theme.secondary,
          opacity: hasVideo ? 0.08 : 0.16,
        }}
      />

      {/* Micro-mesh Grid Pattern for subtle depth */}
      <div 
        className={`absolute inset-0 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:24px_24px] ${
          hasVideo ? 'opacity-[0.015]' : 'opacity-[0.03]'
        }`} 
      />

      {/* Interactive Stardust Canvas */}
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 w-full h-full transition-opacity duration-700 ${
          hasVideo ? 'opacity-45' : 'opacity-100'
        }`}
      />
    </div>
  );
};
