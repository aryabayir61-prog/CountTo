import React, { useEffect, useRef, useState } from 'react';

const SNOW_DONE_KEY = 'countto_newyear_snow_done_v1';
const SNOW_STARTED_KEY = 'countto_newyear_snow_started_at_v1';
const SNOW_DURATION_MS = 60_000; // Tam 1 dakika

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  opacity: number;
  layer: 0 | 1 | 2; // 0: uzak, 1: orta, 2: yakın yumuşak odak
}

function getRemainingSnowSession(): { shouldRun: boolean; startedAt: number } {
  if (typeof window === 'undefined') return { shouldRun: false, startedAt: 0 };
  try {
    if (localStorage.getItem(SNOW_DONE_KEY) === 'true') {
      return { shouldRun: false, startedAt: 0 };
    }

    const rawStart = localStorage.getItem(SNOW_STARTED_KEY);
    if (rawStart) {
      const parsedStart = Number(rawStart);
      if (!Number.isNaN(parsedStart) && parsedStart > 0) {
        if (Date.now() - parsedStart >= SNOW_DURATION_MS) {
          localStorage.setItem(SNOW_DONE_KEY, 'true');
          return { shouldRun: false, startedAt: parsedStart };
        }
        return { shouldRun: true, startedAt: parsedStart };
      }
    }

    const now = Date.now();
    localStorage.setItem(SNOW_STARTED_KEY, String(now));
    return { shouldRun: true, startedAt: now };
  } catch {
    return { shouldRun: false, startedAt: 0 };
  }
}

export const NewYearSnowOverlay: React.FC = () => {
  const [session] = useState<{ shouldRun: boolean; startedAt: number }>(() =>
    getRemainingSnowSession()
  );
  const [isVisible, setIsVisible] = useState<boolean>(session.shouldRun);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isVisible || !session.shouldRun) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const flakeCount = prefersReducedMotion
      ? 45
      : Math.min(190, Math.max(100, Math.round((width * height) / 10500)));

    const createFlake = (randomY: boolean): Snowflake => {
      const roll = Math.random();
      const layer: 0 | 1 | 2 = roll < 0.48 ? 0 : roll < 0.84 ? 1 : 2;
      const radius =
        layer === 0
          ? 0.9 + Math.random() * 0.9
          : layer === 1
          ? 1.8 + Math.random() * 1.4
          : 3.1 + Math.random() * 2.0;

      const speedScale = prefersReducedMotion ? 0.35 : 1;
      const speedY =
        (layer === 0
          ? 28 + Math.random() * 22
          : layer === 1
          ? 52 + Math.random() * 34
          : 78 + Math.random() * 44) * speedScale;

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -12 - Math.random() * 40,
        radius,
        speedY,
        speedX: (Math.random() - 0.38) * (layer === 0 ? 10 : 18) * speedScale,
        swayAmp: (layer === 0 ? 8 : layer === 1 ? 16 : 24) * speedScale,
        swayFreq: 0.45 + Math.random() * 0.85,
        phase: Math.random() * Math.PI * 2,
        opacity:
          layer === 0
            ? 0.28 + Math.random() * 0.25
            : layer === 1
            ? 0.48 + Math.random() * 0.28
            : 0.62 + Math.random() * 0.28,
        layer,
      };
    };

    const flakes: Snowflake[] = Array.from({ length: flakeCount }, (_, idx) =>
      createFlake(idx < flakeCount * 0.65)
    );

    const mountPerf = performance.now();
    let lastPerf = mountPerf;
    let rafId: number | null = null;

    const renderFrame = (nowPerf: number) => {
      const dtSec = Math.min(0.05, Math.max(0.004, (nowPerf - lastPerf) / 1000));
      lastPerf = nowPerf;

      const globalElapsed = Date.now() - session.startedAt;
      const remaining = SNOW_DURATION_MS - globalElapsed;
      const localElapsed = nowPerf - mountPerf;

      if (remaining <= 0) {
        try {
          localStorage.setItem(SNOW_DONE_KEY, 'true');
        } catch {
          // Ignore storage write errors
        }
        ctx.clearRect(0, 0, width, height);
        setIsVisible(false);
        return;
      }

      // Smooth 1.6s fade-in and 2.8s fade-out at the end of the 1 minute
      const fadeIn = Math.min(1, localElapsed / 1600);
      const fadeOut = remaining < 2800 ? Math.max(0, remaining / 2800) : 1;
      const masterAlpha = fadeIn * fadeOut;
      const allowRespawn = remaining > 3400;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speedY * dtSec;
        f.x +=
          (f.speedX + Math.sin((localElapsed / 1000) * f.swayFreq + f.phase) * f.swayAmp) * dtSec;

        if (f.x < -16) f.x = width + 16;
        if (f.x > width + 16) f.x = -16;

        if (f.y > height + 16) {
          if (allowRespawn) {
            f.y = -10 - Math.random() * 25;
            f.x = Math.random() * width;
          } else {
            continue;
          }
        }

        const alpha = f.opacity * masterAlpha;
        if (alpha <= 0.01) continue;

        if (f.layer === 2) {
          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius * 1.45);
          grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
          grad.addColorStop(0.55, `rgba(226, 242, 255, ${alpha * 0.55})`);
          grad.addColorStop(1, 'rgba(226, 242, 255, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius * 1.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle =
            f.layer === 1
              ? `rgba(240, 249, 255, ${alpha})`
              : `rgba(255, 255, 255, ${alpha})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isVisible, session.shouldRun, session.startedAt]);

  if (!isVisible) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[35]"
    />
  );
};
