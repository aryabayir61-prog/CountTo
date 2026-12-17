import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Heart, Play, RotateCcw, Trophy } from 'lucide-react';
import { ThemeConfig } from '../../types/countdown';
import {
  playArcadeHitSound,
  playArcadeMissSound,
  playHoverClickSound,
} from '../../utils/audio';
import { fireCelebrationConfetti } from '../../utils/confetti';

interface PrecisionHunterGameProps {
  theme: ThemeConfig;
  isActive: boolean;
  bestScore: number;
  onReportScore: (score: number, diffMs: number) => void;
}

type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

function formatMsClock(ms: number): string {
  const safe = Math.max(0, Math.round(ms));
  const secs = Math.floor(safe / 1000);
  const remMs = safe % 1000;
  return `${String(secs).padStart(2, '0')}.${String(remMs).padStart(3, '0')}`;
}

export const PrecisionHunterGame: React.FC<PrecisionHunterGameProps> = ({
  theme,
  isActive,
  bestScore,
  onReportScore,
}) => {
  const [precState, setPrecState] = useState<GameState>('TITLE_MENU');
  const [precRound, setPrecRound] = useState<number>(1);
  const [precLives, setPrecLives] = useState<number>(3);
  const [precScore, setPrecScore] = useState<number>(0);
  const [precCombo, setPrecCombo] = useState<number>(0);
  const [precBestCombo, setPrecBestCombo] = useState<number>(0);
  const [precTargetMs, setPrecTargetMs] = useState<number>(3000);
  const [precElapsedMs, setPrecElapsedMs] = useState<number>(0);
  const [precSpeedMult, setPrecSpeedMult] = useState<number>(1);
  const [precRoundRunning, setPrecRoundRunning] = useState<boolean>(false);
  const [precFeedback, setPrecFeedback] = useState<{
    tier: string;
    diffMs: number;
    points: number;
    isHit: boolean;
  } | null>(null);
  const [precSessionBestDiff, setPrecSessionBestDiff] = useState<number | null>(null);

  const precStartPerfRef = useRef<number>(0);
  const precRafRef = useRef<number | null>(null);
  const precNextRoundTimerRef = useRef<number | null>(null);
  const precElapsedRef = useRef<number>(0);

  const stopLoops = useCallback(() => {
    if (precRafRef.current) {
      cancelAnimationFrame(precRafRef.current);
      precRafRef.current = null;
    }
    if (precNextRoundTimerRef.current) {
      window.clearTimeout(precNextRoundTimerRef.current);
      precNextRoundTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isActive) {
      stopLoops();
      setPrecRoundRunning(false);
      setPrecState('TITLE_MENU');
    }
    return stopLoops;
  }, [isActive, stopLoops]);

  const pickTargetForRound = (round: number): { targetMs: number; speed: number } => {
    const presets = [3000, 4000, 2500, 5000, 3500, 4500, 3333, 5500];
    const targetMs =
      round <= presets.length
        ? presets[round - 1]
        : Math.round((2.2 + Math.random() * 3.8) * 10) * 100;
    const speed = round >= 6 ? Math.min(1.45, 1 + (round - 5) * 0.08) : 1;
    return { targetMs, speed };
  };

  const launchPrecisionRound = useCallback(
    (roundNum: number) => {
      stopLoops();
      const { targetMs, speed } = pickTargetForRound(roundNum);
      setPrecRound(roundNum);
      setPrecTargetMs(targetMs);
      setPrecSpeedMult(speed);
      setPrecElapsedMs(0);
      precElapsedRef.current = 0;
      setPrecFeedback(null);
      setPrecRoundRunning(true);
      precStartPerfRef.current = performance.now();

      const step = () => {
        const rawElapsed = (performance.now() - precStartPerfRef.current) * speed;
        precElapsedRef.current = rawElapsed;
        setPrecElapsedMs(rawElapsed);

        if (rawElapsed > targetMs + 1400) {
          setPrecRoundRunning(false);
          playArcadeMissSound();
          setPrecCombo(0);
          setPrecFeedback({
            tier: 'ZAMAN AŞIMI',
            diffMs: Math.round(rawElapsed - targetMs),
            points: 0,
            isHit: false,
          });
          setPrecLives((prevLives) => {
            const remaining = prevLives - 1;
            if (remaining <= 0) {
              setPrecState('GAME_OVER');
            } else {
              precNextRoundTimerRef.current = window.setTimeout(() => {
                launchPrecisionRound(roundNum + 1);
              }, 1150);
            }
            return remaining;
          });
          return;
        }

        precRafRef.current = requestAnimationFrame(step);
      };

      precRafRef.current = requestAnimationFrame(step);
    },
    [stopLoops]
  );

  const startPrecisionGame = useCallback(() => {
    playHoverClickSound(0.08);
    setPrecLives(3);
    setPrecScore(0);
    setPrecCombo(0);
    setPrecBestCombo(0);
    setPrecSessionBestDiff(null);
    setPrecState('PLAYING');
    launchPrecisionRound(1);
  }, [launchPrecisionRound]);

  const stopPrecisionRound = useCallback(() => {
    if (precState !== 'PLAYING' || !precRoundRunning) return;
    if (precRafRef.current) {
      cancelAnimationFrame(precRafRef.current);
      precRafRef.current = null;
    }
    setPrecRoundRunning(false);

    const diffMs = Math.round(Math.abs(precElapsedRef.current - precTargetMs));
    let tier = 'KAÇIRDIN';
    let basePts = 0;
    let isHit = true;

    if (diffMs <= 18) {
      tier = 'EFSANE!';
      basePts = 150;
    } else if (diffMs <= 50) {
      tier = 'MÜKEMMEL';
      basePts = 100;
    } else if (diffMs <= 120) {
      tier = 'HARİKA';
      basePts = 60;
    } else if (diffMs <= 240) {
      tier = 'İYİ';
      basePts = 30;
    } else {
      isHit = false;
    }

    if (isHit) {
      const nextCombo = precCombo + 1;
      const earned = basePts + (nextCombo - 1) * 20;
      const nextTotal = precScore + earned;
      setPrecCombo(nextCombo);
      setPrecBestCombo((b) => Math.max(b, nextCombo));
      setPrecScore(nextTotal);
      setPrecSessionBestDiff((prev) => (prev === null ? diffMs : Math.min(prev, diffMs)));
      setPrecFeedback({ tier, diffMs, points: earned, isHit: true });

      if (diffMs <= 18) {
        playArcadeHitSound(true);
        fireCelebrationConfetti();
      } else {
        playArcadeHitSound(false);
      }

      onReportScore(nextTotal, diffMs);

      precNextRoundTimerRef.current = window.setTimeout(() => {
        launchPrecisionRound(precRound + 1);
      }, 1050);
    } else {
      playArcadeMissSound();
      setPrecCombo(0);
      setPrecFeedback({ tier: 'KAÇIRDIN', diffMs, points: 0, isHit: false });

      setPrecLives((prevLives) => {
        const remaining = prevLives - 1;
        if (remaining <= 0) {
          setPrecState('GAME_OVER');
        } else {
          precNextRoundTimerRef.current = window.setTimeout(() => {
            launchPrecisionRound(precRound + 1);
          }, 1150);
        }
        return remaining;
      });
    }
  }, [precState, precRoundRunning, precTargetMs, precCombo, precScore, precRound, onReportScore, launchPrecisionRound]);

  useEffect(() => {
    if (!isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (precState === 'TITLE_MENU' || precState === 'GAME_OVER') {
          startPrecisionGame();
        } else if (precState === 'PLAYING' && precRoundRunning) {
          stopPrecisionRound();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isActive, precState, precRoundRunning, startPrecisionGame, stopPrecisionRound]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2 font-mono-numbers tabular-nums">
          <span className="text-white font-semibold">Skor: {precScore}</span>
          <span aria-hidden="true">·</span>
          <span>Tur {precRound}</span>
          {precCombo > 1 && (
            <>
              <span aria-hidden="true">·</span>
              <span style={{ color: theme.primary }} className="font-bold">
                Kombo x{precCombo}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1" aria-label={`Can: ${precLives}`}>
            {[0, 1, 2].map((idx) => (
              <Heart
                key={idx}
                className={`w-3.5 h-3.5 transition-all ${
                  idx < precLives ? 'text-rose-500 fill-rose-500' : 'text-neutral-700'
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

      {precState === 'TITLE_MENU' && (
        <div className="min-h-[300px] rounded-xl bg-neutral-900/70 border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-4">
          <div className="text-xs text-neutral-400 font-medium">
            Zaman Refleksi · Boşluk Tuşu veya Tıklama
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
            Tam Hedef Milisaniyede Durdur
          </h3>
          <p className="text-sm text-neutral-300 max-w-md leading-relaxed">
            Sayaç akmaya başladığında gözünü hedeften ayırma. Hedefe ne kadar yakın durdurursan puan ve kombo katlanır.
          </p>
          <button
            type="button"
            onClick={startPrecisionGame}
            className="mt-1 px-6 py-2.5 rounded-lg text-sm font-bold text-neutral-950 flex items-center gap-2 transition-transform hover:brightness-110 active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            style={{ backgroundColor: theme.primary }}
          >
            <Play className="w-4 h-4 fill-neutral-950" />
            <span>Oyunu Başlat</span>
          </button>
        </div>
      )}

      {precState === 'PLAYING' && (
        <div className="min-h-[300px] rounded-xl bg-neutral-900/70 border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-5">
          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <span>Hedef Süre:</span>
            <span className="font-mono-numbers tabular-nums text-white font-bold text-sm">
              {formatMsClock(precTargetMs)} sn
            </span>
            {precSpeedMult > 1 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-400 font-semibold">
                  Hız {precSpeedMult.toFixed(1)}x
                </span>
              </>
            )}
          </div>

          <div
            className="text-5xl sm:text-6xl font-black font-mono-numbers tabular-nums tracking-tight text-white select-none"
            style={{ textShadow: `0 0 28px ${theme.glow}` }}
          >
            {formatMsClock(precElapsedMs)}
          </div>

          <div className="w-full max-w-sm h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-none"
              style={{
                width: `${Math.min(100, (precElapsedMs / precTargetMs) * 100)}%`,
                backgroundColor: theme.primary,
              }}
            />
          </div>

          <div className="min-h-[54px] flex items-center justify-center">
            {precFeedback ? (
              <motion.div
                initial={{ scale: 0.88, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center gap-0.5"
              >
                <span
                  className={`text-lg font-extrabold tracking-tight ${
                    precFeedback.isHit ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {precFeedback.tier}
                </span>
                <span className="text-xs text-neutral-300 font-mono-numbers tabular-nums">
                  Fark: ±{precFeedback.diffMs} ms
                  {precFeedback.points > 0 ? ` · +${precFeedback.points} puan` : ''}
                </span>
              </motion.div>
            ) : (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  stopPrecisionRound();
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

      {precState === 'GAME_OVER' && (
        <div className="min-h-[300px] rounded-xl bg-neutral-900/70 border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-4">
          <span className="text-xs font-semibold text-neutral-400">Oyun Bitti</span>
          <div className="text-4xl font-black font-mono-numbers tabular-nums text-white">
            {precScore} Puan
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-neutral-300 font-mono-numbers tabular-nums">
            <span>Tur: {precRound}</span>
            <span aria-hidden="true">·</span>
            <span>En İyi Kombo: x{precBestCombo}</span>
            {precSessionBestDiff !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span>En Yakın: ±{precSessionBestDiff} ms</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={startPrecisionGame}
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
