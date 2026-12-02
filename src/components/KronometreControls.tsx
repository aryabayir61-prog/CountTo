import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Play,
  Pause,
  RotateCcw,
  Flag,
  ChevronUp,
  ChevronDown,
  Clock,
  ArrowUp,
  ArrowDown,
  X,
} from 'lucide-react';
import { ThemeConfig } from '../types/countdown';
import { playHoverClickSound } from '../utils/audio';

export type KronometreDirection = 'up' | 'down';

export interface KronometreLap {
  id: number;
  lapMs: number;
  totalMs: number;
}

interface KronometreControlsProps {
  theme: ThemeConfig;
  totalMs: number;
  isRunning: boolean;
  direction: KronometreDirection;
  laps: KronometreLap[];
  onSetTimeParts: (hours: number, minutes: number, seconds: number) => void;
  onAddQuickMs: (deltaMs: number) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onLap: () => void;
  onChangeDirection: (dir: KronometreDirection) => void;
  onExitKronometre: () => void;
}

function formatLapClock(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const h = Math.floor(safe / 3600000);
  const m = Math.floor((safe % 3600000) / 60000);
  const s = Math.floor((safe % 60000) / 1000);
  const cs = Math.floor((safe % 1000) / 10);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0
    ? `${pad(h)}:${pad(m)}:${pad(s)}.${pad(cs)}`
    : `${pad(m)}:${pad(s)}.${pad(cs)}`;
}

interface UnitDialProps {
  label: string;
  value: number;
  max: number;
  theme: ThemeConfig;
  onChange: (nextVal: number) => void;
}

const UnitDial: React.FC<UnitDialProps> = ({ label, value, max, theme, onChange }) => {
  const [draft, setDraft] = useState<string>(String(value).padStart(2, '0'));
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const holdTimerRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);
  const latestValRef = useRef<number>(value);
  latestValRef.current = value;

  useEffect(() => {
    if (!isEditing) {
      setDraft(String(value).padStart(2, '0'));
    }
  }, [value, isEditing]);

  const stopHold = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (holdIntervalRef.current) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  };

  useEffect(() => stopHold, []);

  const stepValue = (delta: number) => {
    const cur = latestValRef.current;
    const range = max + 1;
    const next = (((cur + delta) % range) + range) % range;
    latestValRef.current = next;
    onChange(next);
    playHoverClickSound(0.045);
  };

  const startHold = (delta: number) => {
    stopHold();
    stepValue(delta);
    holdTimerRef.current = window.setTimeout(() => {
      holdIntervalRef.current = window.setInterval(() => {
        stepValue(delta);
      }, 75);
    }, 340);
  };

  const commitDraft = () => {
    setIsEditing(false);
    const parsed = parseInt(draft.replace(/\D/g, ''), 10);
    if (isNaN(parsed)) {
      setDraft(String(value).padStart(2, '0'));
      return;
    }
    const clamped = Math.max(0, Math.min(max, parsed));
    onChange(clamped);
    setDraft(String(clamped).padStart(2, '0'));
  };

  return (
    <div
      onWheel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (Math.abs(e.deltaY) < 2) return;
        stepValue(e.deltaY < 0 ? 1 : -1);
      }}
      className="flex flex-col items-center gap-1 select-none group"
    >
      <button
        type="button"
        onPointerDown={(e) => {
          e.stopPropagation();
          startHold(1);
        }}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
        title={`${label} Artır`}
        className="w-16 sm:w-20 h-7 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-neutral-300 hover:text-white transition-all active:scale-95 cursor-pointer"
      >
        <ChevronUp className="w-4 h-4" />
      </button>

      <div
        className="relative w-16 sm:w-20 h-11 rounded-xl border border-white/15 bg-black/45 backdrop-blur-md flex flex-col items-center justify-center overflow-hidden transition-colors focus-within:border-white/40"
        style={{
          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.08), 0 8px 20px -10px ${theme.glow}`,
        }}
      >
        <input
          type="text"
          inputMode="numeric"
          maxLength={2}
          value={draft}
          onFocus={(e) => {
            setIsEditing(true);
            e.target.select();
          }}
          onChange={(e) => {
            const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 2);
            setDraft(digitsOnly);
          }}
          onBlur={commitDraft}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              commitDraft();
              (e.target as HTMLInputElement).blur();
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              stepValue(1);
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              stepValue(-1);
            }
          }}
          aria-label={label}
          className="w-full text-center bg-transparent text-white font-mono-numbers text-lg sm:text-xl font-bold focus:outline-none tabular-nums"
        />
        <span className="text-[9px] font-semibold tracking-widest uppercase text-neutral-500 leading-none pb-0.5">
          {label}
        </span>
      </div>

      <button
        type="button"
        onPointerDown={(e) => {
          e.stopPropagation();
          startHold(-1);
        }}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
        title={`${label} Azalt`}
        className="w-16 sm:w-20 h-7 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-neutral-300 hover:text-white transition-all active:scale-95 cursor-pointer"
      >
        <ChevronDown className="w-4 h-4" />
      </button>
    </div>
  );
};

export const KronometreControls: React.FC<KronometreControlsProps> = ({
  theme,
  totalMs,
  isRunning,
  direction,
  laps,
  onSetTimeParts,
  onAddQuickMs,
  onToggleRun,
  onReset,
  onLap,
  onChangeDirection,
  onExitKronometre,
}) => {
  const totalSec = Math.floor(Math.max(0, totalMs) / 1000);
  const hours = Math.min(99, Math.floor(totalSec / 3600));
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  const quickPresets = [
    { label: '+1 dk', ms: 60 * 1000 },
    { label: '+5 dk', ms: 5 * 60 * 1000 },
    { label: '+10 dk', ms: 10 * 60 * 1000 },
    { label: '+25 dk', ms: 25 * 60 * 1000 },
    { label: '+1 sa', ms: 60 * 60 * 1000 },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.96, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: 14, scale: 0.96, filter: 'blur(6px)' }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      onClick={(e) => e.stopPropagation()}
      className="w-full max-w-xl mx-auto mt-6 px-3 flex flex-col items-center gap-3.5 select-none"
    >
      {/* Direction Segmented Control + Quick Adjust Dials (Smoothly collapses while running) */}
      <AnimatePresence initial={false}>
        {!isRunning && (
          <motion.div
            key="kronometre-dialer"
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="w-full rounded-2xl bg-neutral-900/75 border border-white/10 backdrop-blur-2xl p-3.5 sm:p-4 shadow-2xl flex flex-col items-center gap-3"
            style={{
              boxShadow: `0 18px 42px -14px ${theme.glow}`,
            }}
          >
            {/* Mode Switch + Clear Hint */}
            <div className="w-full flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
              <div className="inline-flex items-center p-0.5 rounded-xl bg-black/40 border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    playHoverClickSound(0.06);
                    onChangeDirection('up');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                    direction === 'up'
                      ? 'text-neutral-950 font-bold shadow-xs'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                  style={direction === 'up' ? { backgroundColor: theme.primary } : undefined}
                >
                  <ArrowUp className="w-3 h-3" />
                  <span>İleri (Kronometre)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playHoverClickSound(0.06);
                    onChangeDirection('down');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                    direction === 'down'
                      ? 'text-neutral-950 font-bold shadow-xs'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                  style={direction === 'down' ? { backgroundColor: theme.primary } : undefined}
                >
                  <ArrowDown className="w-3 h-3" />
                  <span>Geri (Sayaç)</span>
                </button>
              </div>

              <span className="text-[11px] text-neutral-400">
                Tıkla yaz veya tekerlekle çevir
              </span>
            </div>

            {/* Hours · Minutes · Seconds Interactive Steppers */}
            <div className="flex items-center justify-center gap-2 sm:gap-3.5 py-0.5">
              <UnitDial
                label="SAAT"
                value={hours}
                max={99}
                theme={theme}
                onChange={(nextH) => onSetTimeParts(nextH, minutes, seconds)}
              />
              <span className="text-xl font-light text-neutral-500 pb-0.5">:</span>
              <UnitDial
                label="DAKİKA"
                value={minutes}
                max={59}
                theme={theme}
                onChange={(nextM) => onSetTimeParts(hours, nextM, seconds)}
              />
              <span className="text-xl font-light text-neutral-500 pb-0.5">:</span>
              <UnitDial
                label="SANİYE"
                value={seconds}
                max={59}
                theme={theme}
                onChange={(nextS) => onSetTimeParts(hours, minutes, nextS)}
              />
            </div>

            {/* Quick Duration Adders */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
              {quickPresets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    playHoverClickSound(0.06);
                    onAddQuickMs(preset.ms);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-[11px] font-semibold text-neutral-200 hover:text-white transition-all active:scale-95 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary Transport Deck */}
      <div className="p-1.5 px-2.5 rounded-full bg-neutral-900/90 border border-white/12 backdrop-blur-2xl flex items-center gap-1.5 sm:gap-2 shadow-2xl">
        <button
          type="button"
          onClick={() => {
            playHoverClickSound(0.07);
            onToggleRun();
          }}
          className="px-4 py-1.5 rounded-full text-xs font-bold text-neutral-950 flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-md"
          style={{
            backgroundColor: theme.primary,
            boxShadow: `0 6px 18px -4px ${theme.glow}`,
          }}
        >
          {isRunning ? (
            <>
              <Pause className="w-3.5 h-3.5 fill-neutral-950" />
              <span>Duraklat</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-neutral-950" />
              <span>{totalMs > 0 ? 'Başlat / Devam' : 'Başlat'}</span>
            </>
          )}
        </button>

        {direction === 'up' && (
          <button
            type="button"
            onClick={() => {
              playHoverClickSound(0.06);
              onLap();
            }}
            disabled={!isRunning && totalMs === 0}
            className="px-3 py-1.5 rounded-full text-xs font-semibold text-neutral-300 hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:pointer-events-none transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Tur</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            playHoverClickSound(0.06);
            onReset();
          }}
          className="px-3 py-1.5 rounded-full text-xs font-semibold text-neutral-300 hover:text-white hover:bg-white/10 transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Sıfırla</span>
        </button>

        <div className="w-px h-4 bg-white/10 mx-0.5" />

        <button
          type="button"
          onClick={() => {
            playHoverClickSound(0.06);
            onExitKronometre();
          }}
          title="Şu Anki Saate Geri Dön"
          className="px-3 py-1.5 rounded-full text-xs font-semibold text-neutral-300 hover:text-white hover:bg-white/10 transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Saate Dön</span>
          <X className="w-3 h-3 opacity-60" />
        </button>
      </div>

      {/* Clean Compact Lap List (only when user clicked Tur) */}
      <AnimatePresence>
        {laps.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="w-full max-w-sm rounded-2xl bg-neutral-900/70 border border-white/10 backdrop-blur-xl px-3.5 py-2 max-h-28 overflow-y-auto flex flex-col gap-1"
          >
            {laps.slice(0, 6).map((lap, idx) => (
              <div
                key={lap.id}
                className="flex items-center justify-between text-xs font-mono-numbers text-neutral-300 py-0.5 border-b border-white/[0.05] last:border-b-0"
              >
                <span className="text-neutral-500">Tur #{laps.length - idx}</span>
                <span>+{formatLapClock(lap.lapMs)}</span>
                <span className="text-white font-semibold">{formatLapClock(lap.totalMs)}</span>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
