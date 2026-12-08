import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { EyeOff, Heart, Play, RotateCcw, Trophy } from 'lucide-react';
import { ThemeConfig } from '../../types/countdown';
import {
  playArcadeHitSound,
  playArcadeMissSound,
  playHoverClickSound,
} from '../../utils/audio';
import { fireCelebrationConfetti } from '../../utils/confetti';

interface BlindClockGameProps {
  theme: ThemeConfig;
  isActive: boolean;
  bestScore: number;
  onReportBestScore: (score: number) => void;
}

type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

function formatMs(ms: number): string {
  const safe = Math.max(0, Math.round(ms));
  const secs = Math.floor(safe / 1000);
  const rem = safe % 1000;
  return `${String(secs).padStart(2, '0')}.${String(rem).padStart(3, '0')}`;
}

export const BlindClockGame: React.FC<BlindClockGameProps> = ({
  theme,
  isActive,
  bestScore,
  onReportBestScore,
}) => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [round, setRound] = useState<number>(1);
  const [lives, setLives] = useState<number>(3);
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [bestCombo, setBestCombo] = useState<number>(0);
  const [targetMs, setTargetMs] = useState<number>(3000);
  const [revealLimitMs, setRevealLimitMs] = useState<number>(1100);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [roundRunning, setRoundRunning] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{
    tier: string;
    diffMs: number;
    actualMs: number;
    points: number;
    isHit: boolean;
  } | null>(null);
  const [bestDiffMs, setBestDiffMs] = useState<number | null>(null);

  const rafRef = useRef<number | null>(null);
  const nextTimerRef = useRef<number | null>(null);
  const startPerfRef = useRef<number>(0);
  const elapsedRef = useRef<number>(0);

  const stopLoops = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (nextTimerRef.current) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isActive) {
      stopLoops();
      setRoundRunning(false);
      setGameState('TITLE_MENU');
    }
    return stopLoops;
  }, [isActive, stopLoops]);

  const launchRound = useCallback(
    (nextRound: number) => {
      stopLoops();
      const presets = [3000, 4000, 3500, 5000, 4500, 6000, 2800, 5500];
      const target =
        nextRound <= presets.length
          ? presets[nextRound - 1]
          : Math.round((2.6 + Math.random() * 4.2) * 10) * 100;
      const visibleWindow = Math.max(700, 1200 - (nextRound - 1) * 55);

      setRound(nextRound);
      setTargetMs(target);
      setRevealLimitMs(visibleWindow);
      setElapsedMs(0);
      elapsedRef.current = 0;
      setFeedback(null);
      setRoundRunning(true);
      startPerfRef.current = performance.now();

      const step = () => {
        const current = performance.now() - startPerfRef.current;
        elapsedRef.current = current;
        setElapsedMs(current);

        if (current > target + 2000) {
          setRoundRunning(false);
          playArcadeMissSound();
          setCombo(0);
          setFeedback({
            tier: 'ZAMAN AŞIMI',
            diffMs: Math.round(current - target),
            actualMs: Math.round(current),
            points: 0,
            isHit: false,
          });
          setLives((prev) => {
            const left = prev - 1;
            if (left <= 0) {
              setGameState('GAME_OVER');
            } else {
              nextTimerRef.current = window.setTimeout(() => launchRound(nextRound + 1), 1300);
            }
            return left;
          });
          return;
        }

        rafRef.current = requestAnimationFrame(step);
      };

      rafRef.current = requestAnimationFrame(step);
    },
    [stopLoops]
  );

  const startGame = useCallback(() => {
    playHoverClickSound(0.08);
    setLives(3);
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setBestDiffMs(null);
    setGameState('PLAYING');
    launchRound(1);
  }, [launchRound]);

  const stopRound = useCallback(() => {
    if (gameState !== 'PLAYING' || !roundRunning) return;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setRoundRunning(false);

    const actualMs = Math.round(elapsedRef.current);
    const diffMs = Math.round(Math.abs(elapsedRef.current - targetMs));

    let tier = 'KAÇIRDIN';
    let base = 0;
    let isHit = true;

    if (diffMs <= 45) {
      tier = 'TELEPATİK!';
      base = 180;
    } else if (diffMs <= 120) {
      tier = 'KESKİN RİTİM';
      base = 120;
    } else if (diffMs <= 240) {
      tier = 'HARİKA';
      base = 75;
    } else if (diffMs <= 400) {
      tier = 'YAKIN';
      base = 40;
    } else {
      isHit = false;
    }

    if (isHit) {
      const nextCombo = combo + 1;
      const earned = base + (nextCombo - 1) * 25;
      const total = score + earned;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setScore(total);
      setBestDiffMs((prev) => (prev === null ? diffMs : Math.min(prev, diffMs)));
      setFeedback({ tier, diffMs, actualMs, points: earned, isHit: true });
      onReportBestScore(total);

      if (diffMs <= 45) {
        playArcadeHitSound(true);
        fireCelebrationConfetti();
      } else {
        playArcadeHitSound(false);
      }

      nextTimerRef.current = window.setTimeout(() => launchRound(round + 1), 1250);
    } else {
      playArcadeMissSound();
      setCombo(0);
      setFeedback({ tier: 'KAÇIRDIN', diffMs, actualMs, points: 0, isHit: false });
      setLives((prev) => {
        const left = prev - 1;
        if (left <= 0) {
          setGameState('GAME_OVER');
        } else {
          nextTimerRef.current = window.setTimeout(() => launchRound(round + 1), 1300);
        }
        return left;
      });
    }
  }, [gameState, roundRunning, targetMs, combo, score, round, onReportBestScore, launchRound]);

  useEffect(() => {
    if (!isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (gameState === 'TITLE_MENU' || gameState === 'GAME_OVER') {
          startGame();
        } else if (gameState === 'PLAYING' && roundRunning) {
          stopRound();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isActive, gameState, roundRunning, startGame, stopRound]);

  const isBlind = roundRunning && elapsedMs >= revealLimitMs;

  return (
    <div className="flex flex-col gap-4">
      {/* Unboxed HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2 font-mono-numbers tabular-nums">
          <span className="text-white font-semibold">Skor: {score}</span>
          <span aria-hidden="true">·</span>
          <span>Tur {round}</span>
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
            İçgüdüsel Zamanlama · Boşluk Tuşu veya Tıklama
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
            Kör Sayaçla Zamanı Hisset
          </h3>
          <p className="text-sm text-neutral-300 max-w-md leading-relaxed">
            Sayaç ilk saniyeden sonra gizlenir. Kalan süreyi içinden say ve tam hedef sürede durdur!
          </p>
          <button
            type="button"
            onClick={startGame}
            className="mt-1 px-6 py-2.5 rounded-lg text-sm font-bold text-neutral-950 flex items-center gap-2 transition-transform hover:brightness-110 active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            style={{ backgroundColor: theme.primary }}
          >
            <Play className="w-4 h-4 fill-neutral-950" />
            <span>Oyunu Başlat</span>
          </button>
        </div>
      )}

      {gameState === 'PLAYING' && (
        <div className="min-h-[300px] rounded-xl bg-neutral-900/70 border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-5">
          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <span>Hedef Süre:</span>
            <span className="font-mono-numbers tabular-nums text-white font-bold text-sm">
              {formatMs(targetMs)} sn
            </span>
            <span aria-hidden="true">·</span>
            <span className="flex items-center gap-1 text-neutral-300">
              <EyeOff className="w-3.5 h-3.5" style={{ color: isBlind ? theme.primary : undefined }} />
              {isBlind ? 'Sayaç Gizlendi' : 'Ritmini Yakala'}
            </span>
          </div>

          <div
            className="text-5xl sm:text-6xl font-black font-mono-numbers tabular-nums tracking-tight select-none transition-colors duration-200"
            style={{
              color: isBlind ? theme.primary : '#ffffff',
              textShadow: `0 0 28px ${theme.glow}`,
            }}
          >
            {feedback
              ? formatMs(feedback.actualMs)
              : isBlind
                ? '??.???'
                : formatMs(elapsedMs)}
          </div>

          <div className="w-full max-w-sm h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-opacity duration-200"
              style={{
                width: isBlind
                  ? '100%'
                  : `${Math.min(100, (elapsedMs / revealLimitMs) * 100)}%`,
                backgroundColor: theme.primary,
                opacity: isBlind && !feedback ? 0.18 : 1,
              }}
            />
          </div>

          <div className="min-h-[54px] flex items-center justify-center">
            {feedback ? (
              <motion.div
                initial={{ scale: 0.88, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center gap-0.5"
              >
                <span
                  className={`text-lg font-extrabold tracking-tight ${
                    feedback.isHit ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {feedback.tier}
                </span>
                <span className="text-xs text-neutral-300 font-mono-numbers tabular-nums">
                  Fark: ±{feedback.diffMs} ms
                  {feedback.points > 0 ? ` · +${feedback.points} puan` : ''}
                </span>
              </motion.div>
            ) : (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  stopRound();
                }}
                className="px-8 py-3 rounded-xl text-sm font-extrabold text-neutral-950 tracking-wide transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0 shadow-lg"
                style={{
                  backgroundColor: theme.primary,
                  boxShadow: `0 10px 28px -6px ${theme.glow}`,
                }}
              >
                DURDUR (Boşluk)
              </button>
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
            <span>Tur: {round}</span>
            <span aria-hidden="true">·</span>
            <span>En İyi Kombo: x{bestCombo}</span>
            {bestDiffMs !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span>En Yakın: ±{bestDiffMs} ms</span>
              </>
            )}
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
