import React, { useEffect, useRef } from 'react';
import { PETAL_PRESSINGS, PetalPressingId } from '../../utils/petalVinyl';

interface PetalFloatingCanvasProps {
  pressing: PetalPressingId;
  isPlaying: boolean;
  /** 0..1 intensity when important/crimson lyrics are actively sung */
  crimsonTint?: number;
}

interface FloatingPetal {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  rotation: number;
  rotSpeed: number;
  opacity: number;
}

/**
 * Serene 60fps atmospheric floating flower petals drifting slowly behind the
 * Ariana Grande "petal" special vinyl stage. Pauses gently when playback pauses,
 * softly blushes crimson on emotional lyrics, and respects prefers-reduced-motion.
 */
export const PetalFloatingCanvas: React.FC<PetalFloatingCanvasProps> = ({
  pressing,
  isPlaying,
  crimsonTint = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const cfgRef = useRef(PETAL_PRESSINGS[pressing]);
  const targetCrimsonRef = useRef<number>(crimsonTint);
  const smoothCrimsonRef = useRef<number>(crimsonTint);

  isPlayingRef.current = isPlaying;
  cfgRef.current = PETAL_PRESSINGS[pressing];
  targetCrimsonRef.current = Math.max(0, Math.min(1, crimsonTint));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let lastTime = performance.now();

    const petals: FloatingPetal[] = Array.from({ length: 20 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      size: 6 + (i % 5) * 2.4,
      speedY: 0.012 + Math.random() * 0.014,
      speedX: (Math.random() - 0.5) * 0.008,
      swayAmp: 0.016 + Math.random() * 0.018,
      swayFreq: 0.45 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.45,
      opacity: 0.14 + Math.random() * 0.24,
    }));

    const handleResize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const drawPetalShape = (size: number) => {
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.72);
      ctx.bezierCurveTo(size * 0.65, -size * 0.9, size * 0.92, -size * 0.1, size * 0.55, size * 0.55);
      ctx.bezierCurveTo(size * 0.25, size * 0.9, 0, size * 1.0, 0, size * 1.02);
      ctx.bezierCurveTo(0, size * 1.0, -size * 0.25, size * 0.9, -size * 0.55, size * 0.55);
      ctx.bezierCurveTo(-size * 0.92, -size * 0.1, -size * 0.65, -size * 0.9, 0, -size * 0.72);
      ctx.closePath();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;
      const motionScale = isPlayingRef.current ? 1 : 0.16;
      const cfg = cfgRef.current;

      // Smoothly interpolate crimson mood tint
      smoothCrimsonRef.current +=
        (targetCrimsonRef.current - smoothCrimsonRef.current) * Math.min(1, dt * 3.2);
      const c = smoothCrimsonRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.y += p.speedY * dt * motionScale;
        p.x += p.speedX * dt * motionScale;
        p.rotation += p.rotSpeed * dt * motionScale;

        if (p.y > 1.08) {
          p.y = -0.06;
          p.x = Math.random();
        }
        if (p.x < -0.08) p.x = 1.06;
        if (p.x > 1.08) p.x = -0.06;

        const px = (p.x + Math.sin(t * p.swayFreq + p.phase) * p.swayAmp) * width;
        const py = p.y * height;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.rotation);
        // Gentle 3D tumble compression
        const tumble = 0.55 + Math.abs(Math.sin(t * 0.7 + p.phase)) * 0.45;
        ctx.scale(1, tumble);
        ctx.globalAlpha = p.opacity + (c * 0.16);

        drawPetalShape(p.size);
        if (c > 0.05 && i % 2 === 0) {
          const r = Math.round(220 - c * 15);
          const g = Math.round(222 - c * 190);
          const b = Math.round(228 - c * 156);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.42 + c * 0.34})`;
          ctx.strokeStyle = `rgba(251, 113, 133, ${0.2 + c * 0.55})`;
        } else {
          ctx.fillStyle = cfg.ambientPetalFill;
          ctx.strokeStyle = cfg.ambientPetalEdge;
        }
        ctx.fill();
        ctx.lineWidth = 0.6;
        ctx.stroke();

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-10"
    />
  );
};
