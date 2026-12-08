import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, Play, RotateCcw, Trophy, Zap } from 'lucide-react';
import { ThemeConfig } from '../../types/countdown';
import {
  playArcadeExplosionSound,
  playArcadeGrazeSound,
  playArcadePowerupSound,
  playCelebrationChime,
  playHoverClickSound,
} from '../../utils/audio';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

interface ChronoDriftGameProps {
  theme: ThemeConfig;
  isActive: boolean;
  bestScore: number;
  onReportBestScore: (score: number) => void;
}

interface Star {
  x: number;
  y: number;
  speed: number;
  size: number;
  alpha: number;
}

interface Hazard {
  id: number;
  kind: 'gate' | 'shard';
  x: number;
  y: number;
  w: number;
  h: number;
  gapY?: number;
  gapH?: number;
  vy: number;
  rot: number;
  vRot: number;
  grazed: boolean;
}

interface Orb {
  id: number;
  x: number;
  y: number;
  r: number;
  pulse: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FloatingLabel {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
}

const LOGICAL_W = 760;
const LOGICAL_H = 350;

export const ChronoDriftGame: React.FC<ChronoDriftGameProps> = ({
  theme,
  isActive,
  bestScore,
  onReportBestScore,
}) => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [hud, setHud] = useState({
    score: 0,
    wave: 1,
    grazeCount: 0,
    lives: 3,
    slowEnergy: 100,
    isSlowMo: false,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const pointerActiveRef = useRef(false);
  const pointerYRef = useRef(LOGICAL_H / 2);
  const keysRef = useRef<{ up: boolean; down: boolean; slow: boolean }>({
    up: false,
    down: false,
    slow: false,
  });
  const onReportBestRef = useRef(onReportBestScore);
  onReportBestRef.current = onReportBestScore;

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isActive) {
      stopLoop();
      setGameState('TITLE_MENU');
    }
    return stopLoop;
  }, [isActive, stopLoop]);

  const startGame = useCallback(() => {
    stopLoop();
    playHoverClickSound(0.08);
    setHud({
      score: 0,
      wave: 1,
      grazeCount: 0,
      lives: 3,
      slowEnergy: 100,
      isSlowMo: false,
    });
    pointerActiveRef.current = false;
    pointerYRef.current = LOGICAL_H / 2;
    setGameState('PLAYING');
  }, [stopLoop]);

  // Keyboard listeners for W/S, Up/Down, Space (Slow-Mo / Restart)
  useEffect(() => {
    if (!isActive) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        pointerActiveRef.current = false;
        keysRef.current.up = true;
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        pointerActiveRef.current = false;
        keysRef.current.down = true;
      } else if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        e.preventDefault();
        if (gameState === 'TITLE_MENU' || gameState === 'GAME_OVER') {
          startGame();
        } else {
          keysRef.current.slow = true;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keysRef.current.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keysRef.current.down = false;
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        keysRef.current.slow = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      keysRef.current = { up: false, down: false, slow: false };
    };
  }, [isActive, gameState, startGame]);

  // Main Canvas 60FPS Simulation Loop
  useEffect(() => {
    if (!isActive || gameState !== 'PLAYING') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_W * dpr;
    canvas.height = LOGICAL_H * dpr;

    const stars: Star[] = Array.from({ length: 65 }, () => ({
      x: Math.random() * LOGICAL_W,
      y: Math.random() * LOGICAL_H,
      speed: 55 + Math.random() * 190,
      size: 0.8 + Math.random() * 1.9,
      alpha: 0.25 + Math.random() * 0.65,
    }));

    const hazards: Hazard[] = [];
    const orbs: Orb[] = [];
    const particles: Particle[] = [];
    const labels: FloatingLabel[] = [];
    const trail: Array<{ x: number; y: number }> = [];

    let shipX = 112;
    let shipY = LOGICAL_H / 2;
    let shipVy = 0;
    let invulnMs = 0;
    let shake = 0;
    let slowEnergy = 100;
    let score = 0;
    let distScore = 0;
    let wave = 1;
    let grazeCount = 0;
    let lives = 3;
    let elapsedMs = 0;
    let spawnTimer = 450;
    let orbTimer = 1400;
    let nextId = 1;
    let lastTime = performance.now();
    let hudSyncTimer = 0;

    const spawnParticles = (
      x: number,
      y: number,
      color: string,
      count: number,
      speed = 190
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const mag = (0.25 + Math.random() * 0.75) * speed;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * mag,
          vy: Math.sin(ang) * mag,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          color,
          size: 1.5 + Math.random() * 2.8,
        });
      }
    };

    const tick = (now: number) => {
      const rawDt = Math.min(0.045, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const wantsSlow = keysRef.current.slow && slowEnergy > 4;
      const isSlow = wantsSlow;
      if (isSlow) {
        slowEnergy = Math.max(0, slowEnergy - rawDt * 38);
      } else {
        slowEnergy = Math.min(100, slowEnergy + rawDt * 9);
      }

      const timeScale = isSlow ? 0.36 : 1;
      const worldDt = rawDt * timeScale;
      elapsedMs += worldDt * 1000;

      wave = 1 + Math.floor(elapsedMs / 11500);
      const baseSpeed = 245 + Math.min(260, (wave - 1) * 32);

      // Ship movement (player always feels responsive even in slow-mo)
      const prevY = shipY;
      if (pointerActiveRef.current) {
        const dy = pointerYRef.current - shipY;
        shipY += dy * Math.min(1, rawDt * 15);
      } else {
        const moveDir = (keysRef.current.down ? 1 : 0) - (keysRef.current.up ? 1 : 0);
        shipY += moveDir * 330 * rawDt;
      }
      shipY = Math.max(24, Math.min(LOGICAL_H - 24, shipY));
      shipVy = (shipY - prevY) / Math.max(0.004, rawDt);

      // Trail update
      trail.unshift({ x: shipX - 12, y: shipY });
      for (let i = 0; i < trail.length; i++) {
        trail[i].x -= baseSpeed * worldDt * 0.9;
      }
      if (trail.length > 22) trail.pop();

      if (invulnMs > 0) invulnMs = Math.max(0, invulnMs - rawDt * 1000);
      if (shake > 0) shake = Math.max(0, shake - rawDt * 28);

      // Spawn hazards
      spawnTimer -= worldDt * 1000;
      if (spawnTimer <= 0) {
        const spawnInterval = Math.max(520, 1220 - wave * 72);
        spawnTimer = spawnInterval;

        if (Math.random() < 0.48) {
          // Laser Gate
          const gapH = Math.max(82, 132 - wave * 5);
          const gapY = 30 + Math.random() * (LOGICAL_H - gapH - 60);
          hazards.push({
            id: nextId++,
            kind: 'gate',
            x: LOGICAL_W + 30,
            y: 0,
            w: 18,
            h: LOGICAL_H,
            gapY,
            gapH,
            vy: wave >= 3 && Math.random() > 0.5 ? (Math.random() - 0.5) * 65 : 0,
            rot: 0,
            vRot: 0,
            grazed: false,
          });
        } else {
          // Spinning Time Shard
          const size = 24 + Math.random() * 20;
          hazards.push({
            id: nextId++,
            kind: 'shard',
            x: LOGICAL_W + 40,
            y: 28 + Math.random() * (LOGICAL_H - 56),
            w: size,
            h: size,
            vy: (Math.random() - 0.5) * (60 + wave * 14),
            rot: Math.random() * Math.PI,
            vRot: (Math.random() > 0.5 ? 1 : -1) * (2.4 + Math.random() * 2.5),
            grazed: false,
          });
        }
      }

      // Spawn golden time orbs
      orbTimer -= worldDt * 1000;
      if (orbTimer <= 0) {
        orbTimer = 2100 + Math.random() * 1100;
        orbs.push({
          id: nextId++,
          x: LOGICAL_W + 24,
          y: 38 + Math.random() * (LOGICAL_H - 76),
          r: 10,
          pulse: Math.random() * Math.PI * 2,
        });
      }

      // Update distance score
      distScore += worldDt * 24 * (1 + (wave - 1) * 0.2);

      // Update stars
      for (const s of stars) {
        s.x -= s.speed * (baseSpeed / 245) * worldDt;
        if (s.x < -12) {
          s.x = LOGICAL_W + 10;
          s.y = Math.random() * LOGICAL_H;
        }
      }

      // Update orbs & pickup
      for (let i = orbs.length - 1; i >= 0; i--) {
        const o = orbs[i];
        o.x -= baseSpeed * 0.92 * worldDt;
        o.pulse += rawDt * 6;
        const dist = Math.hypot(o.x - shipX, o.y - shipY);
        if (dist < o.r + 17) {
          score += 50;
          slowEnergy = Math.min(100, slowEnergy + 24);
          playArcadePowerupSound(0.11);
          spawnParticles(o.x, o.y, '#fbbf24', 16, 160);
          labels.push({
            x: o.x,
            y: o.y - 10,
            vy: -42,
            text: '+50 · ENERJİ',
            color: '#fbbf24',
            life: 0.75,
          });
          orbs.splice(i, 1);
          continue;
        }
        if (o.x < -30) orbs.splice(i, 1);
      }

      // Update hazards + collision + graze detection
      const shipR = 11;
      for (let i = hazards.length - 1; i >= 0; i--) {
        const hz = hazards[i];
        hz.x -= baseSpeed * worldDt;

        if (hz.kind === 'gate' && hz.gapY !== undefined && hz.gapH !== undefined) {
          hz.gapY += hz.vy * worldDt;
          if (hz.gapY < 24 || hz.gapY + hz.gapH > LOGICAL_H - 24) {
            hz.vy *= -1;
            hz.gapY = Math.max(24, Math.min(LOGICAL_H - hz.gapH - 24, hz.gapY));
          }

          const inX = shipX + shipR > hz.x && shipX - shipR < hz.x + hz.w;
          const inGap = shipY - shipR > hz.gapY && shipY + shipR < hz.gapY + hz.gapH;

          if (inX && !inGap) {
            if (invulnMs <= 0) {
              lives -= 1;
              invulnMs = 1350;
              shake = 11;
              playArcadeExplosionSound(0.16);
              spawnParticles(shipX, shipY, '#fb7185', 24, 240);
            }
          } else if (!hz.grazed && shipX > hz.x + hz.w) {
            hz.grazed = true;
            const distTop = Math.abs((shipY - shipR) - hz.gapY);
            const distBot = Math.abs((hz.gapY + hz.gapH) - (shipY + shipR));
            if (Math.min(distTop, distBot) < 22) {
              grazeCount += 1;
              score += 35;
              slowEnergy = Math.min(100, slowEnergy + 14);
              playArcadeGrazeSound(0.08);
              spawnParticles(shipX, shipY, theme.primary, 10, 120);
              labels.push({
                x: shipX + 14,
                y: shipY - 14,
                vy: -45,
                text: 'SIYIRMA +35',
                color: theme.primary,
                life: 0.7,
              });
            }
          }
        } else {
          hz.y += hz.vy * worldDt;
          hz.rot += hz.vRot * worldDt;
          if (hz.y < 20 || hz.y > LOGICAL_H - 20) hz.vy *= -1;

          const dist = Math.hypot(hz.x - shipX, hz.y - shipY);
          const hitRadius = hz.w * 0.44 + shipR;
          if (dist < hitRadius) {
            if (invulnMs <= 0) {
              lives -= 1;
              invulnMs = 1350;
              shake = 12;
              playArcadeExplosionSound(0.16);
              spawnParticles(shipX, shipY, '#fb7185', 24, 250);
              hazards.splice(i, 1);
              continue;
            }
          } else if (!hz.grazed && dist < hitRadius + 24 && hz.x < shipX + 10) {
            hz.grazed = true;
            grazeCount += 1;
            score += 35;
            slowEnergy = Math.min(100, slowEnergy + 14);
            playArcadeGrazeSound(0.08);
            spawnParticles(shipX, shipY, theme.primary, 10, 120);
            labels.push({
              x: shipX + 14,
              y: shipY - 14,
              vy: -45,
              text: 'SIYIRMA +35',
              color: theme.primary,
              life: 0.7,
            });
          }
        }

        if (hz.x < -60) hazards.splice(i, 1);
      }

      // Particles & labels
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * rawDt;
        p.y += p.vy * rawDt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= rawDt;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = labels.length - 1; i >= 0; i--) {
        const lb = labels[i];
        lb.y += lb.vy * rawDt;
        lb.life -= rawDt;
        if (lb.life <= 0) labels.splice(i, 1);
      }

      const totalScore = Math.floor(score + distScore);

      // Check Game Over
      if (lives <= 0) {
        setHud({
          score: totalScore,
          wave,
          grazeCount,
          lives: 0,
          slowEnergy: Math.round(slowEnergy),
          isSlowMo: false,
        });
        onReportBestRef.current(totalScore);
        playCelebrationChime(0.14);
        setGameState('GAME_OVER');
        return;
      }

      // Sync React HUD at ~12Hz so HUD stays live without React bottlenecks
      hudSyncTimer += rawDt;
      if (hudSyncTimer >= 0.08) {
        hudSyncTimer = 0;
        setHud({
          score: totalScore,
          wave,
          grazeCount,
          lives,
          slowEnergy: Math.round(slowEnergy),
          isSlowMo: isSlow,
        });
      }

      // ==================== RENDER FRAME ====================
      ctx.save();
      ctx.scale(dpr, dpr);

      // Camera shake offset
      if (shake > 0) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }

      // Background
      const bgGrad = ctx.createLinearGradient(0, 0, LOGICAL_W, LOGICAL_H);
      bgGrad.addColorStop(0, isSlow ? '#061322' : '#090910');
      bgGrad.addColorStop(1, isSlow ? '#0c2338' : '#12121f');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle perspective grid lines
      ctx.strokeStyle = isSlow ? 'rgba(56, 189, 248, 0.09)' : 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      for (let y = 35; y < LOGICAL_H; y += 35) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(LOGICAL_W, y);
        ctx.stroke();
      }

      // Speed stars
      for (const s of stars) {
        ctx.strokeStyle = isSlow
          ? `rgba(125, 211, 252, ${s.alpha})`
          : `rgba(255, 255, 255, ${s.alpha})`;
        ctx.lineWidth = s.size;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + (isSlow ? 4 : 14 + s.speed * 0.05), s.y);
        ctx.stroke();
      }

      // Orbs
      for (const o of orbs) {
        const glowR = o.r + Math.sin(o.pulse) * 3;
        ctx.save();
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(o.x, o.y, glowR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(o.x - 2, o.y - 2, o.r * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Hazards
      for (const hz of hazards) {
        if (hz.kind === 'gate' && hz.gapY !== undefined && hz.gapH !== undefined) {
          ctx.save();
          ctx.shadowColor = '#f43f5e';
          ctx.shadowBlur = 14;
          ctx.fillStyle = '#e11d48';
          // Top laser beam
          ctx.fillRect(hz.x, 0, hz.w, hz.gapY);
          // Bottom laser beam
          ctx.fillRect(hz.x, hz.gapY + hz.gapH, hz.w, LOGICAL_H - (hz.gapY + hz.gapH));

          // Bright white inner core
          ctx.fillStyle = '#ffe4e6';
          ctx.fillRect(hz.x + 6, 0, hz.w - 12, hz.gapY);
          ctx.fillRect(hz.x + 6, hz.gapY + hz.gapH, hz.w - 12, LOGICAL_H - (hz.gapY + hz.gapH));

          // Gate edge caps
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(hz.x - 2, hz.gapY - 4, hz.w + 4, 4);
          ctx.fillRect(hz.x - 2, hz.gapY + hz.gapH, hz.w + 4, 4);
          ctx.restore();
        } else {
          ctx.save();
          ctx.translate(hz.x, hz.y);
          ctx.rotate(hz.rot);
          ctx.shadowColor = '#fb7185';
          ctx.shadowBlur = 14;
          ctx.fillStyle = '#be123c';
          ctx.strokeStyle = '#fda4af';
          ctx.lineWidth = 2;
          const r = hz.w / 2;
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.lineTo(r, 0);
          ctx.lineTo(0, r);
          ctx.lineTo(-r, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Ship Neon Trail
      if (trail.length > 1) {
        for (let i = 0; i < trail.length - 1; i++) {
          const tAlpha = (1 - i / trail.length) * 0.65;
          ctx.strokeStyle = isSlow
            ? `rgba(56, 189, 248, ${tAlpha})`
            : `${theme.primary}`;
          ctx.globalAlpha = tAlpha;
          ctx.lineWidth = Math.max(1.5, (1 - i / trail.length) * 8);
          ctx.beginPath();
          ctx.moveTo(trail[i].x, trail[i].y);
          ctx.lineTo(trail[i + 1].x, trail[i + 1].y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Ship
      const blinkSkip = invulnMs > 0 && Math.floor(invulnMs / 80) % 2 === 0;
      if (!blinkSkip) {
        ctx.save();
        ctx.translate(shipX, shipY);
        const tilt = Math.max(-0.42, Math.min(0.42, shipVy * 0.0011));
        ctx.rotate(tilt);

        if (invulnMs > 0) {
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, 21, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.shadowColor = isSlow ? '#38bdf8' : theme.primary;
        ctx.shadowBlur = 18;
        ctx.fillStyle = isSlow ? '#38bdf8' : theme.primary;
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(-13, -11);
        ctx.lineTo(-7, 0);
        ctx.lineTo(-13, 11);
        ctx.closePath();
        ctx.fill();

        // Cockpit highlight
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-3, -4);
        ctx.lineTo(-3, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Particles
      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Floating Popups
      ctx.font = '700 12px monospace';
      ctx.textAlign = 'center';
      for (const lb of labels) {
        ctx.globalAlpha = Math.min(1, lb.life * 1.6);
        ctx.fillStyle = lb.color;
        ctx.fillText(lb.text, lb.x, lb.y);
      }
      ctx.globalAlpha = 1;

      // Slow-Mo Vignette Border
      if (isSlow) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, LOGICAL_W - 4, LOGICAL_H - 4);
      }

      ctx.restore();
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return stopLoop;
  }, [isActive, gameState, theme.primary, stopLoop]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameState !== 'PLAYING') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = ((e.clientY - rect.top) / rect.height) * LOGICAL_H;
    pointerActiveRef.current = true;
    pointerYRef.current = Math.max(20, Math.min(LOGICAL_H - 20, relY));
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Unboxed HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2 font-mono-numbers tabular-nums">
          <span className="text-white font-semibold">Skor: {hud.score}</span>
          <span aria-hidden="true">·</span>
          <span>Dalga {hud.wave}</span>
          <span aria-hidden="true">·</span>
          <span style={{ color: theme.primary }}>Sıyırma: {hud.grazeCount}</span>
          <span aria-hidden="true">·</span>
          <span className={hud.isSlowMo ? 'text-sky-400 font-bold' : 'text-neutral-300'}>
            Zaman: %{hud.slowEnergy}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1" aria-label={`Kalkan: ${hud.lives}`}>
            {[0, 1, 2].map((idx) => (
              <Heart
                key={idx}
                className={`w-3.5 h-3.5 ${
                  idx < hud.lives ? 'text-rose-500 fill-rose-500' : 'text-neutral-700'
                }`}
              />
            ))}
          </div>
          <span aria-hidden="true">·</span>
          <span className="font-mono-numbers tabular-nums flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            Rekor: {bestScore}
          </span>
        </div>
      </div>

      {gameState === 'TITLE_MENU' && (
        <div className="min-h-[350px] rounded-xl bg-neutral-900/70 border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-4">
          <div className="text-xs text-neutral-400 font-medium">
            60FPS Neon Tünel · Fare / Ok Tuşları · Boşluk: Zaman Yavaşlatma
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
            Kronos Neon Drift
          </h3>
          <p className="text-sm text-neutral-300 max-w-lg leading-relaxed">
            Lazer kapılarının ve dönen zaman parçalarının arasından sıyrıl. Engellere santim
            kala geçerek sıyırma puanı ve zaman enerjisi topla; sıkıştığında{' '}
            <span className="text-white font-semibold">Boşluk</span> ile zamanı yavaşlat!
          </p>
          <button
            type="button"
            onClick={startGame}
            className="mt-1 px-6 py-2.5 rounded-lg text-sm font-bold text-neutral-950 flex items-center gap-2 transition-transform hover:brightness-110 active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            style={{ backgroundColor: theme.primary }}
          >
            <Play className="w-4 h-4 fill-neutral-950" />
            <span>Uçuşu Başlat</span>
          </button>
        </div>
      )}

      {gameState === 'PLAYING' && (
        <div className="relative rounded-xl overflow-hidden border border-white/10 bg-neutral-950 select-none">
          <canvas
            ref={canvasRef}
            onPointerMove={handlePointerMove}
            onPointerDown={(e) => {
              handlePointerMove(e);
              if (e.button === 2) keysRef.current.slow = true;
            }}
            onPointerUp={() => {
              keysRef.current.slow = false;
            }}
            onContextMenu={(e) => e.preventDefault()}
            className="w-full h-[350px] block touch-none cursor-crosshair"
          />
          {/* Touch / Quick Slow-Mo Button */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              keysRef.current.slow = true;
            }}
            onPointerUp={() => {
              keysRef.current.slow = false;
            }}
            onPointerLeave={() => {
              keysRef.current.slow = false;
            }}
            className={`absolute bottom-3 right-3 px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer select-none ${
              hud.isSlowMo
                ? 'bg-sky-400 text-neutral-950 border-sky-300'
                : 'bg-black/65 text-neutral-200 border-white/15 hover:bg-black/85'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Zamanı Yavaşlat (Boşluk)</span>
          </button>
        </div>
      )}

      {gameState === 'GAME_OVER' && (
        <div className="min-h-[350px] rounded-xl bg-neutral-900/70 border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-4">
          <span className="text-xs font-semibold text-neutral-400">Kalkan Tükendi</span>
          <div className="text-4xl font-black font-mono-numbers tabular-nums text-white">
            {hud.score} Puan
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-neutral-300 font-mono-numbers tabular-nums">
            <span>Dalga: {hud.wave}</span>
            <span aria-hidden="true">·</span>
            <span>Sıyırma: {hud.grazeCount}</span>
            <span aria-hidden="true">·</span>
            <span>Rekor: {Math.max(bestScore, hud.score)}</span>
          </div>
          <button
            type="button"
            onClick={startGame}
            className="mt-2 px-6 py-2.5 rounded-lg text-sm font-bold text-neutral-950 flex items-center gap-2 transition-transform hover:brightness-110 active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            style={{ backgroundColor: theme.primary }}
          >
            <RotateCcw className="w-4 h-4" />
            <span>Tekrar Uç</span>
          </button>
        </div>
      )}
    </div>
  );
};
