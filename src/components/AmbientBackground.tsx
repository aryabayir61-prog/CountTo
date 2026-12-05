import React, { useEffect, useRef, useState } from 'react';
import { ThemeConfig } from '../types/countdown';

const MINECRAFT_VIDEO_ID = 'yJ6Lbsmb1lY';
const MINECRAFT_START_SECONDS = 4;

interface AmbientBackgroundProps {
  theme: ThemeConfig;
}

export const AmbientBackground: React.FC<AmbientBackgroundProps> = ({ 
  theme 
}) => {
  const isMinecraft = theme.id === 'minecraft';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<any>(null);
  const enforceStartRef = useRef<boolean>(true);
  const [isVideoReady, setIsVideoReady] = useState<boolean>(false);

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

  // Minecraft YouTube Video Background (Mandatory 0:04 start, Sound On by default, No toggle button)
  useEffect(() => {
    if (!isMinecraft) {
      setIsVideoReady(false);
      return;
    }

    let isDisposed = false;
    let apiPollTimer: number | null = null;
    let guardTimer: number | null = null;
    let unlockListenersAttached = false;
    enforceStartRef.current = true;
    setIsVideoReady(false);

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
        p.unMute?.();
        p.setVolume?.(100);
        const cur = p.getCurrentTime?.();
        if (typeof cur === 'number' && cur < MINECRAFT_START_SECONDS - 0.25) {
          p.seekTo?.(MINECRAFT_START_SECONDS, true);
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
          videoId: MINECRAFT_VIDEO_ID,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            start: MINECRAFT_START_SECONDS,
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
              try {
                p.unMute?.();
                p.setVolume?.(100);
                p.seekTo?.(MINECRAFT_START_SECONDS, true);
                p.playVideo?.();
              } catch {
                // Ignore
              }
              // Attach unlock fallback in case cold page load lacked a user gesture for unmuted autoplay
              attachUnlockListeners();
            },
            onStateChange: (ev: any) => {
              if (isDisposed) return;
              const p = ev.target;

              if (ev.data === 1) {
                // Playing
                setIsVideoReady(true);
                try {
                  if (p.isMuted?.()) {
                    p.unMute?.();
                  }
                  p.setVolume?.(100);
                  const cur = p.getCurrentTime?.();
                  if (
                    enforceStartRef.current ||
                    (typeof cur === 'number' && cur < MINECRAFT_START_SECONDS - 0.4)
                  ) {
                    enforceStartRef.current = false;
                    if (typeof cur === 'number' && cur < MINECRAFT_START_SECONDS - 0.15) {
                      p.seekTo?.(MINECRAFT_START_SECONDS, true);
                    }
                  }
                  if (!p.isMuted?.()) {
                    detachUnlockListeners();
                  }
                } catch {
                  // Ignore
                }
              } else if (ev.data === 0) {
                // Ended: strictly loop back to 0:04 (never 0:00)
                enforceStartRef.current = true;
                try {
                  p.unMute?.();
                  p.setVolume?.(100);
                  p.seekTo?.(MINECRAFT_START_SECONDS, true);
                  p.playVideo?.();
                } catch {
                  // Ignore
                }
              } else if (ev.data === -1 || ev.data === 2) {
                // Unstarted or paused (e.g. autoplay with sound blocked before gesture)
                attachUnlockListeners();
              }
            },
          },
        });
      } catch {
        // Ignore initialization errors
      }
    };

    // Continuous safeguard enforcing >= 0:04 playback & seamless 0:04 loop
    guardTimer = window.setInterval(() => {
      const p = ytPlayerRef.current;
      if (!p || isDisposed) return;
      try {
        const st = p.getPlayerState?.();
        if (st === 1) {
          const cur = p.getCurrentTime?.();
          if (typeof cur === 'number' && cur < MINECRAFT_START_SECONDS - 0.45) {
            p.seekTo?.(MINECRAFT_START_SECONDS, true);
          }
          if (p.isMuted?.()) {
            p.unMute?.();
            p.setVolume?.(100);
          }
        } else if (st === 0) {
          enforceStartRef.current = true;
          p.seekTo?.(MINECRAFT_START_SECONDS, true);
          p.playVideo?.();
        }
      } catch {
        // Ignore
      }
    }, 350);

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
  }, [isMinecraft]);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 transition-opacity duration-1000 opacity-100">
      {/* Base theme gradient (kept subtle behind Minecraft video as fallback while loading) */}
      <div
        className={`absolute inset-0 transition-all duration-1000 ${
          isMinecraft ? 'opacity-100' : 'opacity-90'
        }`}
        style={{
          background: theme.bgGradient,
        }}
      />

      {/* Fullscreen Full-Bleed Minecraft YouTube Background */}
      {isMinecraft && (
        <div
          className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity duration-700 ${
            isVideoReady ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{
              width: 'max(100vw, 177.78vh)',
              height: 'max(100vh, 56.25vw)',
            }}
          >
            <div ref={ytContainerRef} className="w-full h-full pointer-events-none" />
          </div>
          {/* Contrast scrim preserving video depth while keeping CountTo digits crisp */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at 50% 45%, rgba(4, 10, 7, 0.28) 0%, rgba(4, 10, 7, 0.58) 100%)',
            }}
          />
        </div>
      )}

      {/* Ambient Large Glow Spots */}
      <div
        className="absolute -top-[25vw] left-1/2 -translate-x-1/2 w-[75vw] h-[75vw] rounded-full blur-[140px] pointer-events-none transition-all duration-1000 ease-out"
        style={{ 
          backgroundColor: theme.primary,
          opacity: isMinecraft ? 0.1 : 0.22,
        }}
      />
      <div
        className="absolute -bottom-[20vw] right-[10vw] w-[55vw] h-[55vw] rounded-full blur-[120px] pointer-events-none transition-all duration-1000 ease-out"
        style={{ 
          backgroundColor: theme.secondary,
          opacity: isMinecraft ? 0.08 : 0.16,
        }}
      />

      {/* Micro-mesh Grid Pattern for subtle depth */}
      <div 
        className={`absolute inset-0 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:24px_24px] ${
          isMinecraft ? 'opacity-[0.015]' : 'opacity-[0.03]'
        }`} 
      />

      {/* Interactive Stardust Canvas */}
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 w-full h-full transition-opacity duration-700 ${
          isMinecraft ? 'opacity-45' : 'opacity-100'
        }`}
      />
    </div>
  );
};
