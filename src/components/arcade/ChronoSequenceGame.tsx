import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Trophy } from 'lucide-react';
import { ThemeConfig } from '../../types/countdown';
import {
  playArcadeHitSound,
  playArcadeMissSound,
  playArcadePadTone,
  playHoverClickSound,
} from '../../utils/audio';

interface ChronoSequenceGameProps {
  theme: ThemeConfig;
  isActive: boolean;
  bestScore: number;
  onReportBestScore: (score: number) => void;
}

type GameState = 'TITLE_MENU' | 'GAME_OVER' | 'PLAYING';
type TurnPhase = 'WATCH' | 'INPUT' | 'SUCCESS';

export const ChronoSequenceGame: React.FC<ChronoSequenceGameProps> = ({
  theme,
  isActive,
  bestScore,
  onReportBestScore,
}) => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [turnPhase, setTurnPhase] = useState<TurnPhase>('WATCH');
  const [sequence, setSequence] = useState<number[]>([]);
  const [inputIdx, setInputIdx] = useState<number>(0);
  const [litPad, setLitPad] = useState<number | null>(null);
  const [errorPad, setErrorPad] = useState<number | null>(null);
  const [score, setScore] = useState<number>(0);
  const [round, setRound] = useState<number>(1);

  const timersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    if (!isActive) {
      clearAllTimers();
      setLitPad(null);
      setErrorPad(null);
      setGameState('TITLE_MENU');
    }
    return clearAllTimers;
  }, [isActive, clearAllTimers]);

  const playSequence = useCallback(
    (seq: number[]) => {
      clearAllTimers();
      setTurnPhase('WATCH');
      setInputIdx(0);
      setLitPad(null);
      setErrorPad(null);

      const stepDelay = Math.max(290, 520 - seq.length * 22);
      const onDuration = Math.max(180, stepDelay - 120);

      seq.forEach((pad, idx) => {
        const startAt = 320 + idx * stepDelay;
        const tOn = window.setTimeout(() => {
          setLitPad(pad);
          playArcadePadTone(pad, 0.14);
        }, startAt);
        const tOff = window.setTimeout(() => {
          setLitPad((cur) => (cur === pad ? null : cur));
        }, startAt + onDuration);
        timersRef.current.push(tOn, tOff);
      });

      const tDone = window.setTimeout(() => {
        setLitPad(null);
        setTurnPhase('INPUT');
      }, 340 + seq.length * stepDelay);
      timersRef.current.push(tDone);
    },
    [clearAllTimers]
  );

  const startGame = useCallback(() => {
    clearAllTimers();
    playHoverClickSound(0.08);
    const firstPad = Math.floor(Math.random() * 9);
    const initialSeq = [firstPad];
    setScore(0);
    setRound(1);
    setSequence(initialSeq);
    setGameState('PLAYING');
    playSequence(initialSeq);
  }, [clearAllTimers, playSequence]);

  const handlePadPress = useCallback(
    (pad: number) => {
      if (gameState !== 'PLAYING' || turnPhase !== 'INPUT') return;

      const expected = sequence[inputIdx];
      if (pad === expected) {
        playArcadePadTone(pad, 0.14);
        setLitPad(pad);
        const tOff = window.setTimeout(() => {
          setLitPad((cur) => (cur === pad ? null : cur));
        }, 160);
        timersRef.current.push(tOff);

        const nextInput = inputIdx + 1;
        if (nextInput >= sequence.length) {
          const earned = sequence.length * 40;
          const total = score + earned;
          setScore(total);
          onReportBestScore(total);
          setTurnPhase('SUCCESS');
          playArcadeHitSound(sequence.length >= 5, 0.12);

          const nextSeq = [...sequence, Math.floor(Math.random() * 9)];
          const tNext = window.setTimeout(() => {
            setRound(nextSeq.length);
            setSequence(nextSeq);
            playSequence(nextSeq);
          }, 560);
          timersRef.current.push(tNext);
        } else {
          setInputIdx(nextInput);
        }
      } else {
        clearAllTimers();
        playArcadeMissSound(0.18);
        setErrorPad(pad);
        const tOver = window.setTimeout(() => {
          setErrorPad(null);
          setGameState('GAME_OVER');
        }, 480);
        timersRef.current.push(tOver);
      }
    },
    [gameState, turnPhase, sequence, inputIdx, score, onReportBestScore, playSequence, clearAllTimers]
  );

  useEffect(() => {
    if (!isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameState === 'PLAYING' && turnPhase === 'INPUT' && e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        handlePadPress(Number(e.key) - 1);
      } else if (
        (gameState === 'TITLE_MENU' || gameState === 'GAME_OVER') &&
        e.code === 'Space'
      ) {
        e.preventDefault();
        startGame();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isActive, gameState, turnPhase, handlePadPress, startGame]);

  return (
    <div className="flex flex-col gap-4">
      {/* Unboxed HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2 font-mono-numbers tabular-nums">
          <span className="text-white font-semibold">Skor: {score}</span>
          <span aria-hidden="true">·</span>
          <span>Dizi: {round}</span>
        </div>

        <div className="flex items-center gap-3">
          {gameState === 'PLAYING' && (
            <span
              className="text-xs font-semibold"
              style={{ color: turnPhase === 'INPUT' ? theme.primary : '#a3a3a3' }}
            >
              {turnPhase === 'WATCH'
                ? 'Sırayı İzle...'
                : turnPhase === 'SUCCESS'
                  ? 'Doğru!'
                  : `Senin Sıran (${inputIdx}/${sequence.length})`}
            </span>
          )}
          <span className="font-mono-numbers tabular-nums flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            Rekor: {bestScore}
          </span>
        </div>
      </div>

      {gameState === 'TITLE_MENU' && (
        <div className="min-h-[300px] rounded-xl bg-neutral-900/70 border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-4">
          <div className="text-xs text-neutral-400 font-medium">
            Görsel & Müzikal Hafıza · 1–9 Tuşları veya Dokunma
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
            Zaman Matrisini Takip Et
          </h3>
          <p className="text-sm text-neutral-300 max-w-md leading-relaxed">
            Yanıp sönen melodik karelerin sırasını aklında tut ve aynı sırayla tekrar bas. Her
            turda dizi bir adım uzar.
          </p>
          <button
            type="button"
            onClick={startGame}
            className="mt-1 px-6 py-2.5 rounded-lg text-sm font-bold text-neutral-950 flex items-center gap-2 transition-transform hover:brightness-110 active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            style={{ backgroundColor: theme.primary }}
          >
            <Play className="w-4 h-4 fill-neutral-950" />
            <span>Matrisi Başlat</span>
          </button>
        </div>
      )}

      {gameState === 'PLAYING' && (
        <div className="min-h-[300px] rounded-xl bg-neutral-900/75 border border-white/10 p-5 flex flex-col items-center justify-center">
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 w-full max-w-[264px]">
            {Array.from({ length: 9 }, (_, pad) => {
              const isLit = litPad === pad;
              const isErr = errorPad === pad;
              return (
                <button
                  key={pad}
                  type="button"
                  disabled={turnPhase !== 'INPUT'}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handlePadPress(pad);
                  }}
                  className={`h-[72px] rounded-xl border font-mono-numbers text-lg font-extrabold transition-all duration-100 select-none flex items-center justify-center ${
                    turnPhase === 'INPUT' ? 'cursor-pointer active:scale-95' : 'cursor-default'
                  } ${
                    isErr
                      ? 'bg-rose-500/80 border-rose-300 text-white'
                      : isLit
                        ? 'text-neutral-950 border-white scale-[0.97]'
                        : 'bg-neutral-800/80 hover:bg-neutral-800 border-white/10 text-neutral-400'
                  }`}
                  style={
                    isLit && !isErr
                      ? {
                          backgroundColor: theme.primary,
                          boxShadow: `0 0 24px ${theme.primary}`,
                        }
                      : undefined
                  }
                >
                  {pad + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {gameState === 'GAME_OVER' && (
        <div className="min-h-[300px] rounded-xl bg-neutral-900/70 border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-4">
          <span className="text-xs font-semibold text-neutral-400">Hatalı Adım</span>
          <div className="text-4xl font-black font-mono-numbers tabular-nums text-white">
            {score} Puan
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-neutral-300 font-mono-numbers tabular-nums">
            <span>Ulaşılan Dizi: {round}</span>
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
