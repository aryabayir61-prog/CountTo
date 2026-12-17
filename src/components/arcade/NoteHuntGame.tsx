import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bomb, Play, RotateCcw, Star, Trophy } from 'lucide-react';
import { ThemeConfig } from '../../types/countdown';
import {
  playArcadeHitSound,
  playArcadeMissSound,
  playCelebrationChime,
  playHoverClickSound,
  playPaperTearSound,
} from '../../utils/audio';

interface NoteHuntGameProps {
  theme: ThemeConfig;
  isActive: boolean;
  bestScore: number;
  onReportBestScore: (score: number) => void;
}

type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

interface FlyingNoteEntity {
  id: string;
  xPct: number;
  yPct: number;
  vx: number;
  vy: number;
  rotation: number;
  kind: 'normal' | 'golden' | 'bomb';
  color: string;
  label: string;
  bornAt: number;
  ttlMs: number;
}

const NOTE_PALETTE = ['#eab308', '#10b981', '#ec4899', '#8b5cf6', '#06b6d4'];
const NOTE_WORDS = ['Odak', 'Not', 'Süre', 'An', 'Hız', 'Saat', 'Hedef'];

export const NoteHuntGame: React.FC<NoteHuntGameProps> = ({
  theme,
  isActive,
  bestScore,
  onReportBestScore,
}) => {
  const [huntState, setHuntState] = useState<GameState>('TITLE_MENU');
  const [huntScore, setHuntScore] = useState<number>(0);
  const [huntCombo, setHuntCombo] = useState<number>(0);
  const [huntBestCombo, setHuntBestCombo] = useState<number>(0);
  const [huntTornCount, setHuntTornCount] = useState<number>(0);
  const [huntTimeLeftMs, setHuntTimeLeftMs] = useState<number>(25000);
  const [huntNotes, setHuntNotes] = useState<FlyingNoteEntity[]>([]);
  const [huntShake, setHuntShake] = useState<boolean>(false);
  const [huntBurstEffect, setHuntBurstEffect] = useState<{
    id: string;
    xPct: number;
    yPct: number;
    text: string;
    good: boolean;
  } | null>(null);

  const huntRafRef = useRef<number | null>(null);
  const huntLastFrameRef = useRef<number>(0);
  const huntLastSpawnRef = useRef<number>(0);
  const huntTimeLeftRef = useRef<number>(25000);
  const huntScoreRef = useRef<number>(0);

  const stopLoops = useCallback(() => {
    if (huntRafRef.current) {
      cancelAnimationFrame(huntRafRef.current);
      huntRafRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isActive) {
      stopLoops();
      setHuntNotes([]);
      setHuntState('TITLE_MENU');
    }
    return stopLoops;
  }, [isActive, stopLoops]);

  const startNoteHuntGame = useCallback(() => {
    stopLoops();
    playHoverClickSound(0.08);

    setHuntScore(0);
    huntScoreRef.current = 0;
    setHuntCombo(0);
    setHuntBestCombo(0);
    setHuntTornCount(0);
    setHuntTimeLeftMs(25000);
    huntTimeLeftRef.current = 25000;
    setHuntNotes([]);
    setHuntBurstEffect(null);
    setHuntState('PLAYING');

    const now = performance.now();
    huntLastFrameRef.current = now;
    huntLastSpawnRef.current = now - 550;

    const tick = (frameNow: number) => {
      const dtMs = Math.min(50, Math.max(8, frameNow - huntLastFrameRef.current));
      huntLastFrameRef.current = frameNow;

      huntTimeLeftRef.current = Math.max(0, huntTimeLeftRef.current - dtMs);
      setHuntTimeLeftMs(huntTimeLeftRef.current);

      if (huntTimeLeftRef.current <= 0) {
        setHuntNotes([]);
        setHuntState('GAME_OVER');
        playCelebrationChime(0.18);
        onReportBestScore(huntScoreRef.current);
        return;
      }

      const shouldSpawn = frameNow - huntLastSpawnRef.current >= 560;
      if (shouldSpawn) {
        huntLastSpawnRef.current = frameNow;
      }

      setHuntNotes((prev) => {
        const dtSec = dtMs / 1000;
        const alive = prev
          .map((n) => ({
            ...n,
            xPct: n.xPct + n.vx * dtSec,
            yPct: n.yPct + n.vy * dtSec,
          }))
          .filter(
            (n) =>
              frameNow - n.bornAt < n.ttlMs &&
              n.xPct > -12 &&
              n.xPct < 102 &&
              n.yPct > -14 &&
              n.yPct < 102
          );

        if (shouldSpawn && alive.length < 7) {
          const roll = Math.random();
          const kind: FlyingNoteEntity['kind'] =
            roll < 0.16 ? 'bomb' : roll < 0.3 ? 'golden' : 'normal';
          const fromLeft = Math.random() > 0.5;
          const speedBoost = kind === 'golden' ? 1.38 : 1;

          alive.push({
            id: `hn-${Math.round(frameNow)}-${Math.random().toString(36).slice(2, 6)}`,
            xPct: fromLeft ? 4 + Math.random() * 20 : 72 + Math.random() * 18,
            yPct: 12 + Math.random() * 68,
            vx: (fromLeft ? 1 : -1) * (14 + Math.random() * 20) * speedBoost,
            vy: (Math.random() - 0.5) * 24 * speedBoost,
            rotation: Math.round((Math.random() - 0.5) * 24),
            kind,
            color:
              kind === 'bomb'
                ? '#ef4444'
                : kind === 'golden'
                  ? '#f59e0b'
                  : NOTE_PALETTE[Math.floor(Math.random() * NOTE_PALETTE.length)],
            label:
              kind === 'bomb'
                ? 'BOMBA'
                : kind === 'golden'
                  ? '+2sn · x3'
                  : NOTE_WORDS[Math.floor(Math.random() * NOTE_WORDS.length)],
            bornAt: frameNow,
            ttlMs: kind === 'golden' ? 2300 : 3200,
          });
        }

        return alive;
      });

      huntRafRef.current = requestAnimationFrame(tick);
    };

    huntRafRef.current = requestAnimationFrame(tick);
  }, [onReportBestScore, stopLoops]);

  const handleTapFlyingNote = (noteItem: FlyingNoteEntity) => {
    if (huntState !== 'PLAYING') return;

    setHuntNotes((prev) => prev.filter((n) => n.id !== noteItem.id));

    if (noteItem.kind === 'bomb') {
      playArcadeMissSound(0.18);
      setHuntCombo(0);
      setHuntShake(true);
      window.setTimeout(() => setHuntShake(false), 240);
      setHuntScore((prev) => {
        const next = Math.max(0, prev - 25);
        huntScoreRef.current = next;
        return next;
      });
      setHuntBurstEffect({
        id: noteItem.id,
        xPct: noteItem.xPct,
        yPct: noteItem.yPct,
        text: '-25',
        good: false,
      });
      return;
    }

    playPaperTearSound(0.28);
    const nextCombo = huntCombo + 1;
    setHuntCombo(nextCombo);
    setHuntBestCombo((b) => Math.max(b, nextCombo));
    setHuntTornCount((c) => c + 1);

    const base = noteItem.kind === 'golden' ? 35 : 10;
    const bonus = Math.min(25, (nextCombo - 1) * 3);
    const pts = base + bonus;

    if (noteItem.kind === 'golden') {
      huntTimeLeftRef.current = Math.min(30000, huntTimeLeftRef.current + 2000);
      setHuntTimeLeftMs(huntTimeLeftRef.current);
      playArcadeHitSound(true, 0.12);
    }

    setHuntScore((prev) => {
      const next = prev + pts;
      huntScoreRef.current = next;
      onReportBestScore(next);
      return next;
    });

    setHuntBurstEffect({
      id: noteItem.id,
      xPct: noteItem.xPct,
      yPct: noteItem.yPct,
      text: noteItem.kind === 'golden' ? `+${pts} · +2sn` : `+${pts}`,
      good: true,
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2 font-mono-numbers tabular-nums">
          <span className="text-white font-semibold">Skor: {huntScore}</span>
          <span aria-hidden="true">·</span>
          <span>Yırtılan: {huntTornCount}</span>
          {huntCombo > 1 && (
            <>
              <span aria-hidden="true">·</span>
              <span style={{ color: theme.primary }} className="font-bold">
                Kombo x{huntCombo}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 font-mono-numbers tabular-nums">
          <span className={`font-bold ${huntTimeLeftMs <= 5000 ? 'text-rose-400' : 'text-white'}`}>
            Süre: {(huntTimeLeftMs / 1000).toFixed(1)}s
          </span>
          <span aria-hidden="true">·</span>
          <span className="flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            Rekor: {bestScore}
          </span>
        </div>
      </div>

      {huntState === 'TITLE_MENU' && (
        <div className="min-h-[300px] rounded-xl bg-neutral-900/70 border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-4">
          <div className="text-xs text-neutral-400 font-medium">25 Saniye · Hızlı Refleks</div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
            Uçan Yapışkan Notları Yırt
          </h3>
          <p className="text-sm text-neutral-300 max-w-md leading-relaxed">
            Renkli notlara dokunup puan topla, altın notlarla ekstra süre kap. Kırmızı bomba notlarına sakın basma!
          </p>
          <button
            type="button"
            onClick={startNoteHuntGame}
            className="mt-1 px-6 py-2.5 rounded-lg text-sm font-bold text-neutral-950 flex items-center gap-2 transition-transform hover:brightness-110 active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            style={{ backgroundColor: theme.primary }}
          >
            <Play className="w-4 h-4 fill-neutral-950" />
            <span>Not Avını Başlat</span>
          </button>
        </div>
      )}

      {huntState === 'PLAYING' && (
        <motion.div
          animate={huntShake ? { x: [-6, 6, -4, 4, 0] } : { x: 0 }}
          transition={{ duration: 0.22 }}
          className="relative h-[300px] rounded-xl bg-neutral-900/80 border border-white/10 overflow-hidden select-none"
        >
          <div
            className="absolute inset-0 opacity-[0.06] pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
              backgroundSize: '22px 22px',
            }}
          />

          {huntNotes.map((n) => (
            <button
              key={n.id}
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                handleTapFlyingNote(n);
              }}
              style={{
                left: `${n.xPct}%`,
                top: `${n.yPct}%`,
                transform: `translate(-50%, -50%) rotate(${n.rotation}deg)`,
              }}
              className="absolute min-w-[68px] min-h-[54px] rounded-lg shadow-xl border border-white/20 bg-[#1e1e26] overflow-hidden cursor-pointer active:scale-90 transition-transform hover:scale-105 focus-visible:outline-none"
            >
              <div className="h-2.5 w-full" style={{ backgroundColor: n.color }} />
              <div className="px-2 py-2 flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-white">
                {n.kind === 'bomb' && <Bomb className="w-3.5 h-3.5 text-rose-400" />}
                {n.kind === 'golden' && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
                <span className="whitespace-nowrap">{n.label}</span>
              </div>
            </button>
          ))}

          <AnimatePresence>
            {huntBurstEffect && (
              <motion.div
                key={huntBurstEffect.id}
                initial={{ opacity: 1, y: 0, scale: 0.9 }}
                animate={{ opacity: 0, y: -26, scale: 1.15 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                style={{
                  left: `${huntBurstEffect.xPct}%`,
                  top: `${huntBurstEffect.yPct}%`,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none text-xs font-extrabold font-mono-numbers ${
                  huntBurstEffect.good ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {huntBurstEffect.text}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {huntState === 'GAME_OVER' && (
        <div className="min-h-[300px] rounded-xl bg-neutral-900/70 border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-4">
          <span className="text-xs font-semibold text-neutral-400">Süre Doldu</span>
          <div className="text-4xl font-black font-mono-numbers tabular-nums text-white">
            {huntScore} Puan
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-neutral-300 font-mono-numbers tabular-nums">
            <span>Yırtılan Not: {huntTornCount}</span>
            <span aria-hidden="true">·</span>
            <span>En İyi Kombo: x{huntBestCombo}</span>
            <span aria-hidden="true">·</span>
            <span>Rekor: {bestScore}</span>
          </div>
          <button
            type="button"
            onClick={startNoteHuntGame}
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
