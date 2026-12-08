import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Heart, Play, RotateCcw, Trophy } from 'lucide-react';
import { ThemeConfig } from '../../types/countdown';
import {
  playArcadeHitSound,
  playArcadeMissSound,
  playHoverClickSound,
} from '../../utils/audio';

interface OrbitalPulseGameProps {
  theme: ThemeConfig;
  isActive: boolean;
  bestScore: number;
  onReportBestScore: (score: number) => void;
}

type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

const TARGET_RADIUS = 64;
const MAX_RADIUS = 88;
const MIN_RADIUS = 16;

export const OrbitalPulseGame: React.FC<OrbitalPulseGameProps> = ({
  theme,
  isActive,
  bestScore,
  onReportBestScore,
}) => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [bestCombo, setBestCombo] = useState<number>(0);
  const [hitsCount, setHitsCount] = useState<number>(0);
  const [lives, setLives] = useState<number>(3);
  const [pulseRadius, setPulseRadius] = useState<number>(MIN_RADIUS);
  const [feedback, setFeedback] = useState<{ label: string; pts: number; good: boolean } | null>(
    null
  );

  const rafRef = useRef<number | null>(null);
  const radiusRef = useRef<number>(MIN_RADIUS);
  const lastFrameRef = useRef<number>(0);
  const speedRef = useRef<number>(52);
  const scoreRef = useRef<number>(0);
  const comboRef = useRef<number>(0);
  const livesRef = useRef<number>(3);
  const feedbackTimerRef = useRef<number | null>(null);

  const stopLoops = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isActive) {
      stopLoops();
      setGameState('TITLE_MENU');
    }
    return stopLoops;
  }, [isActive, stopLoops]);

  const showBriefFeedback = useCallback((label: string, pts: number, good: boolean) => {
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    setFeedback({ label, pts, good });
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
    }, 560);
  }, []);

  const triggerMiss = useCallback(
    (label: string) => {
      playArcadeMissSound(0.16);
      comboRef.current = 0;
      setCombo(0);
      showBriefFeedback(label, 0, false);

      const remaining = livesRef.current - 1;
      livesRef.current = remaining;
      setLives(remaining);

      if (remaining <= 0) {
        stopLoops();
        setGameState('GAME_OVER');
      } else {
        radiusRef.current = MIN_RADIUS;
        setPulseRadius(MIN_RADIUS);
      }
    },
    [showBriefFeedback, stopLoops]
  );

  const startGame = useCallback(() => {
    stopLoops();
    playHoverClickSound(0.08);
    setScore(0);
    scoreRef.current = 0;
    setCombo(0);
    comboRef.current = 0;
    setBestCombo(0);
    setHitsCount(0);
    setLives(3);
    livesRef.current = 3;
    speedRef.current = 52;
    radiusRef.current = MIN_RADIUS;
    setPulseRadius(MIN_RADIUS);
    setFeedback(null);
    setGameState('PLAYING');
    lastFrameRef.current = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.min(0.05, Math.max(0.005, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      radiusRef.current += speedRef.current * dtSec;
      if (radiusRef.current >= MAX_RADIUS) {
        triggerMiss('GEÇTİ');
        if (livesRef.current <= 0) return;
      } else {
        setPulseRadius(radiusRef.current);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [stopLoops, triggerMiss]);

  const handleStrike = useCallback(() => {
    if (gameState !== 'PLAYING') return;
    const dist = Math.abs(radiusRef.current - TARGET_RADIUS);

    if (dist <= 9.5) {
      const isPerfect = dist <= 4;
      const nextCombo = comboRef.current + 1;
      comboRef.current = nextCombo;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setHitsCount((c) => c + 1);

      const earned = (isPerfect ? 100 : 55) + Math.min(60, (nextCombo - 1) * 15);
      const total = scoreRef.current + earned;
      scoreRef.current = total;
      setScore(total);
      onReportBestScore(total);

      playArcadeHitSound(isPerfect);
      showBriefFeedback(isPerfect ? 'TAM İSABET!' : 'İYİ RİTİM', earned, true);

      speedRef.current = Math.min(118, 52 + nextCombo * 3.8);
      radiusRef.current = MIN_RADIUS;
      setPulseRadius(MIN_RADIUS);
    } else {
      triggerMiss(radiusRef.current < TARGET_RADIUS ? 'ERKEN' : 'GEÇ');
    }
  }, [gameState, onReportBestScore, showBriefFeedback, triggerMiss]);

  useEffect(() => {
    if (!isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (gameState === 'TITLE_MENU' || gameState === 'GAME_OVER') {
          startGame();
        } else if (gameState === 'PLAYING') {
          handleStrike();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isActive, gameState, startGame, handleStrike]);

  const proximityError = Math.abs(pulseRadius - TARGET_RADIUS);
  const inSweetSpot = proximityError <= 9.5;

  return (
    <div className="flex flex-col gap-4">
      {/* Unboxed HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2 font-mono-numbers tabular-nums">
          <span className="text-white font-semibold">Skor: {score}</span>
          <span aria-hidden="true">·</span>
          <span>İsabet: {hitsCount}</span>
          {combo > 1 && (
            <>
              <span aria-hidden="true">·</span>
              <span style={{ color: theme.primary }} className="font-bold">
                Kombo x{combo}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1" aria-label={`Can: ${lives}`}>
            {[0, 1, 2].map((idx) => (
              <Heart
                key={idx}
                className={`w-3.5 h-3.5 transition-all ${
                  idx < lives ? 'text-rose-500 fill-rose-500' : 'text-neutral-700'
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
        <div className="min-h-[300px] rounded-xl bg-neutral-900/70 border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-4">
          <div className="text-xs text-neutral-400 font-medium">
            Yörünge Senkronizasyonu · Boşluk veya Dokunma
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
            Halkalar Çakıştığında Vur
          </h3>
          <p className="text-sm text-neutral-300 max-w-md leading-relaxed">
            Merkezden büyüyen nabız halkası hedef çemberin tam üzerine oturduğunda tıkla veya
            Boşluk tuşuna bas. Hız her isabette artar!
          </p>
          <button
            type="button"
            onClick={startGame}
            className="mt-1 px-6 py-2.5 rounded-lg text-sm font-bold text-neutral-950 flex items-center gap-2 transition-transform hover:brightness-110 active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            style={{ backgroundColor: theme.primary }}
          >
            <Play className="w-4 h-4 fill-neutral-950" />
            <span>Nabzı Başlat</span>
          </button>
        </div>
      )}

      {gameState === 'PLAYING' && (
        <div
          onPointerDown={(e) => {
            e.preventDefault();
            handleStrike();
          }}
          className="min-h-[300px] rounded-xl bg-neutral-900/80 border border-white/10 p-5 flex flex-col items-center justify-center gap-3 cursor-pointer select-none relative overflow-hidden"
        >
          <svg viewBox="0 0 200 200" className="w-52 h-52 overflow-visible" aria-hidden="true">
            {/* Outer bound */}
            <circle
              cx="100"
              cy="100"
              r={MAX_RADIUS}
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            {/* Sweet spot target band */}
            <circle
              cx="100"
              cy="100"
              r={TARGET_RADIUS}
              fill="none"
              stroke={inSweetSpot ? theme.primary : 'rgba(255,255,255,0.28)'}
              strokeWidth={inSweetSpot ? '5' : '3'}
              className="transition-colors duration-75"
            />
            {/* Expanding pulse ring */}
            <circle
              cx="100"
              cy="100"
              r={pulseRadius}
              fill="none"
              stroke={theme.primary}
              strokeWidth="3.5"
              style={{
                filter: inSweetSpot ? `drop-shadow(0 0 10px ${theme.primary})` : undefined,
              }}
            />
            {/* Center dot */}
            <circle cx="100" cy="100" r="4" fill={theme.primary} />
          </svg>

          <div className="h-6 flex items-center justify-center">
            {feedback ? (
              <motion.span
                key={`${feedback.label}-${score}-${lives}`}
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={`text-sm font-extrabold font-mono-numbers ${
                  feedback.good ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {feedback.label}
                {feedback.pts > 0 ? ` · +${feedback.pts}` : ''}
              </motion.span>
            ) : (
              <span className="text-xs text-neutral-400">
                Halka çembere oturduğunda dokun veya Boşluk tuşuna bas
              </span>
            )}
          </div>
        </div>
      )}

      {gameState === 'GAME_OVER' && (
        <div className="min-h-[300px] rounded-xl bg-neutral-900/70 border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-4">
          <span className="text-xs font-semibold text-neutral-400">Oyun Bitti</span>
          <div className="text-4xl font-black font-mono-numbers tabular-nums text-white">
            {score} Puan
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-neutral-300 font-mono-numbers tabular-nums">
            <span>İsabet: {hitsCount}</span>
            <span aria-hidden="true">·</span>
            <span>En İyi Kombo: x{bestCombo}</span>
            <span aria-hidden="true">·</span>
            <span>Rekor: {bestScore}</span>
          </div>
          <button
            type="button"
            onClick={startGame}
            className="mt-2 px-6 py-2.5 rounded-lg text-sm font-bold text-neutral-950 flex items-center gap-2 transition-transform hover:brightness-110 active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            style={{ backgroundColor: theme.primary }}
          >
            <RotateCcw className="w-4 h-4" />
            <span>Tekrar Oyna</span>
          </button>
        </div>
      )}
    </div>
  );
};
