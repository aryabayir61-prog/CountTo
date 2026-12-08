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

  // Coordinated audio ducking refs (alarm -> 12%, notification -> 22%, normal -> 100%)
  const currentVolumeRef = useRef<number>(100);
  const targetVolumeRef = useRef<number>(100);
  const alarmDuckRef = useRef<boolean>(false);
  const notifToastDuckRef = useRef<boolean>(false);
  const notifSoundDuckRef = useRef<boolean>(false);
  const volumeRampTimerRef = useRef<number | null>(null);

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

  // YouTube Video Background for Video Themes (No captions/UI clues, Sound On by default, Exact start timestamp)
  useEffect(() => {
    if (!videoId) {
      setIsVideoReady(false);
      return;
    }

    let isDisposed = false;
    let apiPollTimer: number | null = null;
    let guardTimer: number | null = null;
    let revealTimer: number | null = null;
    let hasRevealed = false;
    let unlockListenersAttached = false;
    enforceStartRef.current = true;
    setIsVideoReady(false);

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

    const scheduleVideoReveal = () => {
      if (hasRevealed || revealTimer || isDisposed) return;
      // Wait for YouTube's initial title/logo overlay fade-out before revealing
      revealTimer = window.setTimeout(() => {
        revealTimer = null;
        if (!isDisposed) {
          hasRevealed = true;
          setIsVideoReady(true);
        }
      }, 2800);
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
        p.unMute?.();
        p.setVolume?.(currentVolumeRef.current);
        if (startSeconds > 0) {
          const cur = p.getCurrentTime?.();
          if (typeof cur === 'number' && cur < startSeconds - 0.25) {
            p.seekTo?.(startSeconds, true);
          }
        }
        const st = p.getPlayerState?.();
        if (st !== 1) {
          p.playVideo?.();
        }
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

      try {
        ytPlayerRef.current = new window.YT.Player(targetEl, {
          videoId,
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
                if (startSeconds > 0) {
                  p.seekTo?.(startSeconds, true);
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
                try {
                  if (p.isMuted?.()) {
                    p.unMute?.();
                  }
                  p.setVolume?.(currentVolumeRef.current);
                  if (startSeconds > 0) {
                    const cur = p.getCurrentTime?.();
                    if (
                      enforceStartRef.current ||
                      (typeof cur === 'number' && cur < startSeconds - 0.4)
                    ) {
                      enforceStartRef.current = false;
                      if (typeof cur === 'number' && cur < startSeconds - 0.15) {
                        p.seekTo?.(startSeconds, true);
                      }
                    }
                  } else {
                    enforceStartRef.current = false;
                  }
                  if (!p.isMuted?.()) {
                    detachUnlockListeners();
                  }
                  scheduleVideoReveal();
                } catch {
                  // Ignore
                }
              } else if (ev.data === 0) {
                // Ended fallback: immediately seek back to startSeconds
                enforceStartRef.current = true;
                try {
                  p.unMute?.();
                  p.setVolume?.(currentVolumeRef.current);
                  p.seekTo?.(startSeconds, true);
                  p.playVideo?.();
                } catch {
                  // Ignore
                }
              } else if (ev.data === -1 || ev.data === 2) {
                // Unstarted or paused: hide paused YouTube UI and wait for gesture unlock
                if (ev.data === 2 && hasRevealed) {
                  setIsVideoReady(false);
                  hasRevealed = false;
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

    // Continuous safeguard: kills captions, keeps startSeconds floor, and loops before end-screen appears
    guardTimer = window.setInterval(() => {
      const p = ytPlayerRef.current;
      if (!p || isDisposed) return;
      stripYouTubeCaptions(p);
      try {
        const st = p.getPlayerState?.();
        if (st === 1) {
          const cur = p.getCurrentTime?.();
          const dur = p.getDuration?.();
          if (startSeconds > 0 && typeof cur === 'number' && cur < startSeconds - 0.45) {
            p.seekTo?.(startSeconds, true);
          } else if (
            typeof dur === 'number' &&
            dur > startSeconds + 4 &&
            typeof cur === 'number' &&
            cur >= dur - 0.8
          ) {
            // Loop cleanly right before video ends so YouTube end-screen cards never flash
            enforceStartRef.current = true;
            p.seekTo?.(startSeconds, true);
          }
          if (p.isMuted?.()) {
            p.unMute?.();
            p.setVolume?.(currentVolumeRef.current);
          }
        } else if (st === 0) {
          enforceStartRef.current = true;
          p.seekTo?.(startSeconds, true);
          p.playVideo?.();
        }
      } catch {
        // Ignore
      }
    }, 250);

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
      }, 150);
    }

    return () => {
      isDisposed = true;
      detachUnlockListeners();
      if (apiPollTimer) window.clearInterval(apiPollTimer);
      if (guardTimer) window.clearInterval(guardTimer);
      if (revealTimer) window.clearTimeout(revealTimer);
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
      {/* Base theme gradient (kept behind video as fallback while loading) */}
      <div
        className={`absolute inset-0 transition-all duration-1000 ${
          hasVideo ? 'opacity-100' : 'opacity-90'
        }`}
        style={{
          background: theme.bgGradient,
        }}
      />

      {/* Fullscreen Full-Bleed Video Background */}
      {hasVideo && (
        <div
          className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity duration-700 ${
            isVideoReady ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none overflow-hidden"
            style={{
              width: 'max(100vw, 177.78vh)',
              height: 'max(100vh, 56.25vw)',
            }}
          >
            {/* 14% overscan crops top title bar, Watch Later, bottom YouTube watermark, and edge captions */}
            <div
              ref={ytContainerRef}
              className="w-full h-full pointer-events-none scale-[1.14]"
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
