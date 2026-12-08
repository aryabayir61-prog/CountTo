import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Trophy,
  Timer,
  FileText,
  Sparkles,
  RotateCcw,
  Play,
  Heart,
  Zap,
  Terminal,
  Bomb,
  Star,
  EyeOff,
  Target,
  Grid3X3,
} from 'lucide-react';
import { ThemeConfig } from '../types/countdown';
import {
  playArcadeHitSound,
  playArcadeMissSound,
  playCelebrationChime,
  playHoverClickSound,
  playPaperTearSound,
} from '../utils/audio';
import { fireCelebrationConfetti } from '../utils/confetti';
import { BlindClockGame } from './arcade/BlindClockGame';
import { OrbitalPulseGame } from './arcade/OrbitalPulseGame';
import { ChronoSequenceGame } from './arcade/ChronoSequenceGame';

interface ArcadeEasterEggModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeConfig;
}

type ArcadeTab = 'precision' | 'notehunt' | 'blindclock' | 'pulse' | 'memory' | 'commands';
type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

const ARCADE_STORAGE_KEY = 'countto_arcade_scores';

interface ArcadeHighScores {
  precisionBest: number;
  precisionBestDiffMs: number | null;
  noteHuntBest: number;
  blindClockBest: number;
  pulseBest: number;
  memoryBest: number;
}

function loadHighScores(): ArcadeHighScores {
  try {
    const raw = localStorage.getItem(ARCADE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        precisionBest: Number(parsed?.precisionBest) || 0,
        precisionBestDiffMs:
          typeof parsed?.precisionBestDiffMs === 'number' ? parsed.precisionBestDiffMs : null,
        noteHuntBest: Number(parsed?.noteHuntBest) || 0,
        blindClockBest: Number(parsed?.blindClockBest) || 0,
        pulseBest: Number(parsed?.pulseBest) || 0,
        memoryBest: Number(parsed?.memoryBest) || 0,
      };
    }
  } catch {
    // Ignore storage issues
  }
  return {
    precisionBest: 0,
    precisionBestDiffMs: null,
    noteHuntBest: 0,
    blindClockBest: 0,
    pulseBest: 0,
    memoryBest: 0,
  };
}

function saveHighScores(scores: ArcadeHighScores) {
  try {
    localStorage.setItem(ARCADE_STORAGE_KEY, JSON.stringify(scores));
  } catch {
    // Ignore
  }
}

function formatMsClock(ms: number): string {
  const safe = Math.max(0, Math.round(ms));
  const secs = Math.floor(safe / 1000);
  const remMs = safe % 1000;
  return `${String(secs).padStart(2, '0')}.${String(remMs).padStart(3, '0')}`;
}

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

export const ArcadeEasterEggModal: React.FC<ArcadeEasterEggModalProps> = ({
  isOpen,
  onClose,
  theme,
}) => {
  const [activeTab, setActiveTab] = useState<ArcadeTab>('precision');
  const [scores, setScores] = useState<ArcadeHighScores>(() => loadHighScores());

  // ==================== GAME 1: MİLİSANİYE AVCISI ====================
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

  // ==================== GAME 2: UÇAN NOT YIRTMA ====================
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

  // Clean up all timers when modal closes or unmounts
  const stopAllLoops = useCallback(() => {
    if (precRafRef.current) {
      cancelAnimationFrame(precRafRef.current);
      precRafRef.current = null;
    }
    if (precNextRoundTimerRef.current) {
      window.clearTimeout(precNextRoundTimerRef.current);
      precNextRoundTimerRef.current = null;
    }
    if (huntRafRef.current) {
      cancelAnimationFrame(huntRafRef.current);
      huntRafRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopAllLoops();
      setPrecRoundRunning(false);
      setPrecState('TITLE_MENU');
      setHuntState('TITLE_MENU');
    }
    return stopAllLoops;
  }, [isOpen, stopAllLoops]);

  // Escape closes modal
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // ==================== PRECISION GAME LOGIC ====================
  const pickTargetForRound = (round: number): { targetMs: number; speed: number } => {
    const presets = [3000, 4000, 2500, 5000, 3500, 4500, 3333, 5500];
    const targetMs =
      round <= presets.length
        ? presets[round - 1]
        : Math.round((2.2 + Math.random() * 3.8) * 10) * 100;
    const speed = round >= 6 ? Math.min(1.45, 1 + (round - 5) * 0.08) : 1;
    return { targetMs, speed };
  };

  const launchPrecisionRound = useCallback((roundNum: number) => {
    if (precRafRef.current) cancelAnimationFrame(precRafRef.current);
    if (precNextRoundTimerRef.current) window.clearTimeout(precNextRoundTimerRef.current);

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

      // Auto-miss if player waits way past target (+1.4s)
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
  }, []);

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

      setScores((prev) => {
        const nextBestDiff =
          prev.precisionBestDiffMs === null ? diffMs : Math.min(prev.precisionBestDiffMs, diffMs);
        const updated = {
          ...prev,
          precisionBest: Math.max(prev.precisionBest, nextTotal),
          precisionBestDiffMs: nextBestDiff,
        };
        saveHighScores(updated);
        return updated;
      });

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
  }, [precState, precRoundRunning, precTargetMs, precCombo, precScore, precRound, launchPrecisionRound]);

  // Spacebar shortcut for Milisaniye Avcısı
  useEffect(() => {
    if (!isOpen || activeTab !== 'precision') return;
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
  }, [isOpen, activeTab, precState, precRoundRunning, startPrecisionGame, stopPrecisionRound]);

  // ==================== NOTE HUNT GAME LOGIC ====================
  const startNoteHuntGame = useCallback(() => {
    if (huntRafRef.current) cancelAnimationFrame(huntRafRef.current);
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
        setScores((prev) => {
          const updated = {
            ...prev,
            noteHuntBest: Math.max(prev.noteHuntBest, huntScoreRef.current),
          };
          saveHighScores(updated);
          return updated;
        });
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
            roll < 0.16 ? 'bomb' : roll < 0.30 ? 'golden' : 'normal';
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
  }, []);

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
      setScores((s) => {
        if (next > s.noteHuntBest) {
          const updated = { ...s, noteHuntBest: next };
          saveHighScores(updated);
          return updated;
        }
        return s;
      });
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

  // ==================== SECRET COMMAND TRY HELPER ====================
  const handleTryCommandInNote = (commandText: string) => {
    playHoverClickSound(0.08);
    window.dispatchEvent(
      new CustomEvent('countto-spawn-note', {
        detail: { content: commandText },
      })
    );
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xl"
        >
          <motion.div
            initial={{ scale: 0.84, opacity: 0, y: 18, filter: 'blur(6px)' }}
            animate={{ scale: 1, opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ scale: 0.9, opacity: 0, y: 12, filter: 'blur(6px)' }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-2xl bg-neutral-950/95 border border-white/15 shadow-2xl overflow-hidden flex flex-col"
            style={{
              boxShadow: `0 24px 80px -16px ${theme.glow}`,
            }}
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 shrink-0" style={{ color: theme.primary }} />
                  <h2 className="text-base sm:text-lg font-bold text-white tracking-tight truncate">
                    CountTo Arcade
                  </h2>
                </div>
                <p className="text-xs text-neutral-400 mt-0.5 truncate">
                  Gizli 10 tıklama kasası · 5 mini oyun ve yapışkan not komutları
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Kapat"
                className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/12 border border-white/10 flex items-center justify-center text-neutral-300 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Interactive Segmented Tab Bar */}
            <div className="px-5 pt-3 pb-2 border-b border-white/5 flex items-center gap-1.5 overflow-x-auto">
              {[
                { id: 'precision' as const, label: 'Milisaniye Avcısı', icon: Timer },
                { id: 'notehunt' as const, label: 'Not Avı', icon: FileText },
                { id: 'blindclock' as const, label: 'Kör Sayaç', icon: EyeOff },
                { id: 'pulse' as const, label: 'Ritim Nabzı', icon: Target },
                { id: 'memory' as const, label: 'Zaman Matrisi', icon: Grid3X3 },
                { id: 'commands' as const, label: 'Gizli Komutlar', icon: Terminal },
              ].map((tab) => {
                const Icon = tab.icon;
                const isTabActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      stopAllLoops();
                      setPrecRoundRunning(false);
                      setPrecState('TITLE_MENU');
                      setHuntState('TITLE_MENU');
                      setActiveTab(tab.id);
                      playHoverClickSound(0.06);
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isTabActive
                        ? 'text-neutral-950 font-bold'
                        : 'text-neutral-400 hover:text-white hover:bg-white/5'
                    }`}
                    style={isTabActive ? { backgroundColor: theme.primary } : undefined}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Body */}
            <div className="p-5">
              {/* ==================== TAB 1: MİLİSANİYE AVCISI ==================== */}
              {activeTab === 'precision' && (
                <div className="flex flex-col gap-4">
                  {/* Clean Unboxed HUD */}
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
                              idx < precLives
                                ? 'text-rose-500 fill-rose-500'
                                : 'text-neutral-700'
                            }`}
                          />
                        ))}
                      </div>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-numbers tabular-nums flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5 text-amber-400" />
                        Rekor: {scores.precisionBest}
                      </span>
                    </div>
                  </div>

                  {/* Game State Stage */}
                  {precState === 'TITLE_MENU' && (
                    <div className="min-h-[290px] rounded-xl bg-neutral-900/70 border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-4">
                      <div className="text-xs text-neutral-400 font-medium">
                        Zaman Refleksi · Boşluk Tuşu veya Tıklama
                      </div>
                      <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
                        Tam Hedef Milisaniyede Durdur
                      </h3>
                      <p className="text-sm text-neutral-300 max-w-md leading-relaxed">
                        Sayaç akmaya başladığında gözünü hedeften ayırma. Hedefe ne kadar yakın
                        durdurursan puan ve kombo katlanır.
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
                    <div className="min-h-[290px] rounded-xl bg-neutral-900/70 border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-5">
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

                      {/* Giant CountTo-style Millisecond Display */}
                      <div
                        className="text-5xl sm:text-6xl font-black font-mono-numbers tabular-nums tracking-tight text-white select-none"
                        style={{
                          textShadow: `0 0 28px ${theme.glow}`,
                        }}
                      >
                        {formatMsClock(precElapsedMs)}
                      </div>

                      {/* Progress track toward target */}
                      <div className="w-full max-w-sm h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-none"
                          style={{
                            width: `${Math.min(100, (precElapsedMs / precTargetMs) * 100)}%`,
                            backgroundColor: theme.primary,
                          }}
                        />
                      </div>

                      {/* Feedback or Action Button */}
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
                    <div className="min-h-[290px] rounded-xl bg-neutral-900/70 border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-4">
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
              )}

              {/* ==================== TAB 2: UÇAN NOT YIRTMA ==================== */}
              {activeTab === 'notehunt' && (
                <div className="flex flex-col gap-4">
                  {/* Unboxed HUD */}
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
                      <span
                        className={`font-bold ${
                          huntTimeLeftMs <= 5000 ? 'text-rose-400' : 'text-white'
                        }`}
                      >
                        Süre: {(huntTimeLeftMs / 1000).toFixed(1)}s
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5 text-amber-400" />
                        Rekor: {scores.noteHuntBest}
                      </span>
                    </div>
                  </div>

                  {huntState === 'TITLE_MENU' && (
                    <div className="min-h-[300px] rounded-xl bg-neutral-900/70 border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-4">
                      <div className="text-xs text-neutral-400 font-medium">
                        25 Saniye · Hızlı Refleks
                      </div>
                      <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
                        Uçan Yapışkan Notları Yırt
                      </h3>
                      <p className="text-sm text-neutral-300 max-w-md leading-relaxed">
                        Renkli notlara dokunup puan topla, altın notlarla ekstra süre kap. Kırmızı
                        bomba notlarına sakın basma!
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
                      {/* Subtle grid texture */}
                      <div
                        className="absolute inset-0 opacity-[0.06] pointer-events-none"
                        style={{
                          backgroundImage:
                            'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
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
                          <div
                            className="h-2.5 w-full"
                            style={{ backgroundColor: n.color }}
                          />
                          <div className="px-2 py-2 flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-white">
                            {n.kind === 'bomb' && <Bomb className="w-3.5 h-3.5 text-rose-400" />}
                            {n.kind === 'golden' && (
                              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                            )}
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
                        <span>Rekor: {scores.noteHuntBest}</span>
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
              )}

              {/* ==================== TAB 3: KÖR SAYAÇ ==================== */}
              {activeTab === 'blindclock' && (
                <BlindClockGame
                  theme={theme}
                  isActive={isOpen && activeTab === 'blindclock'}
                  bestScore={scores.blindClockBest}
                  onReportBestScore={(next) => {
                    setScores((prev) => {
                      if (next <= prev.blindClockBest) return prev;
                      const updated = { ...prev, blindClockBest: next };
                      saveHighScores(updated);
                      return updated;
                    });
                  }}
                />
              )}

              {/* ==================== TAB 4: RİTİM NABZI ==================== */}
              {activeTab === 'pulse' && (
                <OrbitalPulseGame
                  theme={theme}
                  isActive={isOpen && activeTab === 'pulse'}
                  bestScore={scores.pulseBest}
                  onReportBestScore={(next) => {
                    setScores((prev) => {
                      if (next <= prev.pulseBest) return prev;
                      const updated = { ...prev, pulseBest: next };
                      saveHighScores(updated);
                      return updated;
                    });
                  }}
                />
              )}

              {/* ==================== TAB 5: ZAMAN MATRİSİ ==================== */}
              {activeTab === 'memory' && (
                <ChronoSequenceGame
                  theme={theme}
                  isActive={isOpen && activeTab === 'memory'}
                  bestScore={scores.memoryBest}
                  onReportBestScore={(next) => {
                    setScores((prev) => {
                      if (next <= prev.memoryBest) return prev;
                      const updated = { ...prev, memoryBest: next };
                      saveHighScores(updated);
                      return updated;
                    });
                  }}
                />
              )}

              {/* ==================== TAB 6: GİZLİ KOMUT REHBERİ ==================== */}
              {activeTab === 'commands' && (
                <div className="flex flex-col gap-3">
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    Ekrana çift tıklayıp yapışkan not açtığında aşağıdaki gizli komutları notun
                    başına yazarak özel modları tetikleyebilirsin:
                  </p>

                  <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-neutral-900/60 overflow-hidden">
                    {[
                      {
                        cmd: '/kronometre',
                        desc: 'Şu Anki Saati ayarlanabilir ileri/geri kronometreye dönüştürür.',
                      },
                      {
                        cmd: '/kronometre 15dk Odak',
                        desc: '15 dakikalık özel başlıklı geri sayım başlatır.',
                      },
                      {
                        cmd: '/parti',
                        desc: 'Anında konfeti patlatır ve kutlama melodisi çalar.',
                      },
                      {
                        cmd: '/zar',
                        desc: 'Notunun içinde 1 ile 6 arasında şanslı zar atar.',
                      },
                    ].map((item) => (
                      <div
                        key={item.cmd}
                        className="px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="font-mono text-xs font-bold text-white truncate">
                            {item.cmd}
                          </div>
                          <div className="text-xs text-neutral-400 mt-0.5">{item.desc}</div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleTryCommandInNote(item.cmd)}
                          className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1"
                        >
                          <Sparkles className="w-3 h-3" style={{ color: theme.primary }} />
                          <span>Notla Dene</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
