import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Volume2, 
  VolumeX, 
  Maximize2, 
  Minimize2, 
  Share2, 
  Edit3, 
  Sparkles, 
  Calendar, 
  Clock, 
  Zap, 
  Activity,
  CheckCircle2,
  Keyboard,
  PictureInPicture2
} from 'lucide-react';
import { CountdownEvent, CountdownStyle, ThemeConfig, TimeRemaining } from '../types/countdown';
import { FlipCardView } from './styles/FlipCardView';
import { OrbitalRingsView } from './styles/OrbitalRingsView';
import { KineticRollView } from './styles/KineticRollView';
import { MonolithView } from './styles/MonolithView';
import { CountToRollView } from './styles/CountToRollView';
import { FloatingMusicWidget } from './FloatingMusicWidget';
import { SongTrack } from '../utils/trackConstants';
import { KronometreControls, KronometreDirection, KronometreLap } from './KronometreControls';
import { KronometreAlarmPlayer } from './KronometreAlarmPlayer';
import { formatLocaleDate, getTurkeyTime, TurkeyCurrentTime } from '../utils/time';
import { playCelebrationChime, playCompletionSound, playHoverClickSound, playLiquidPopSound, playTickSound } from '../utils/audio';
import { fireCelebrationConfetti } from '../utils/confetti';

interface CountdownDisplayProps {
  event: CountdownEvent;
  time: TimeRemaining;
  theme: ThemeConfig;
  soundEnabled: boolean;
  isFullscreen: boolean;
  onToggleSound: () => void;
  onToggleFullscreen: () => void;
  onChangeStyle: (style: CountdownStyle) => void;
  onEdit: () => void;
  onShare: () => void;
  onToggleMilliseconds: () => void;
  onCelebrateAgain?: () => void;
  onOpenShortcuts?: () => void;
  isVertical?: boolean;
  onToggleVertical?: () => void;
  onTestChime?: () => void;
  onFocusModeChange?: (isFocusMode: boolean) => void;
  onTogglePiP?: () => void;
  isPiPActive?: boolean;
  kronometreSignal?: {
    active: boolean;
    noteId: string | null;
    presetMs: number;
    label?: string;
    nonce: number;
  };
  onExitKronometre?: () => void;
  introStage?: 'clock' | 'controls' | 'ready';
  showcaseMusicOpen?: boolean;
  showcaseMusicTrack?: SongTrack;
  showcaseMusicFullscreenHighlight?: boolean;
  showcaseMusicFullscreenPressed?: boolean;
  disableFullscreenListeners?: boolean;
}

export const CountdownDisplay: React.FC<CountdownDisplayProps> = ({
  event,
  time,
  theme,
  soundEnabled,
  isFullscreen,
  onToggleSound,
  onToggleFullscreen,
  onChangeStyle,
  onEdit,
  onShare,
  onToggleMilliseconds,
  onCelebrateAgain,
  onOpenShortcuts,
  isVertical = false,
  onToggleVertical,
  onTestChime,
  onFocusModeChange,
  onTogglePiP,
  isPiPActive = false,
  kronometreSignal,
  onExitKronometre,
  introStage = 'ready',
  showcaseMusicOpen,
  showcaseMusicTrack,
  showcaseMusicFullscreenHighlight = false,
  showcaseMusicFullscreenPressed = false,
  disableFullscreenListeners = false,
}) => {
  const styles: { id: CountdownStyle; name: string }[] = [
    { id: 'countTo', name: 'CountTo (Aşağı Kayma)' },
    { id: 'flip', name: '3D Flip' },
    { id: 'orbital', name: 'Halkalar' },
    { id: 'kinetic', name: 'Kinetik' },
    { id: 'monolith', name: 'Monolit' },
  ];

  const hadClockIntroRef = useRef<boolean>(introStage === 'clock');
  const playClockIntro = hadClockIntroRef.current;
  const playControlsCascade = hadClockIntroRef.current && introStage === 'controls';

  // Fullscreen dynamic auto-hide controls state
  const [controlsVisible, setControlsVisible] = useState<boolean>(
    () => !(isFullscreen && disableFullscreenListeners)
  );
  const [showHint, setShowHint] = useState<boolean>(false);
  const hideTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hintTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    onFocusModeChange?.(isFullscreen && !controlsVisible);
  }, [isFullscreen, controlsVisible, onFocusModeChange]);

  // Real-time Turkey Time ticker for finished/no-countdown state & Şu Anki Saat
  const isClockEvent = event?.id === 'preset-current-time';
  const isFinished = !event || isClockEvent || time.isPast;
  const [trTime, setTrTime] = useState<TurkeyCurrentTime>(getTurkeyTime());

  // Secret /kronometre state (activated seamlessly from Sticky Notes)
  const isKronometreActive = Boolean(kronometreSignal?.active);
  const [kronoBaseMs, setKronoBaseMs] = useState<number>(0);
  const [kronoTargetMs, setKronoTargetMs] = useState<number>(0);
  const [kronoDisplayMs, setKronoDisplayMs] = useState<number>(0);
  const [kronoRunning, setKronoRunning] = useState<boolean>(false);
  const [kronoDirection, setKronoDirection] = useState<KronometreDirection>('up');
  const [kronoLaps, setKronoLaps] = useState<KronometreLap[]>([]);
  const kronoStartedPerfRef = useRef<number | null>(null);
  const kronoPrevSecondRef = useRef<number>(-1);
  const lastAppliedNonceRef = useRef<number>(0);

  // Kronometre completion morph & YouTube alarm state
  type KronoCompletionPhase = 'idle' | 'expanding' | 'rectangle' | 'returning';
  const [kronoPhase, setKronoPhase] = useState<KronoCompletionPhase>('idle');
  const [isAlarmPlaying, setIsAlarmPlaying] = useState<boolean>(false);
  const [alarmMuted, setAlarmMuted] = useState<boolean>(false);
  const [alarmRemainingSec, setAlarmRemainingSec] = useState<number>(12);
  const [alarmProgressPct, setAlarmProgressPct] = useState<number>(0);
  const [justReturnedFromKrono, setJustReturnedFromKrono] = useState<boolean>(false);
  const kronoPhaseTimerRef = useRef<number | null>(null);
  const kronoReturnBannerTimerRef = useRef<number | null>(null);

  const clearKronoPhaseTimers = useCallback(() => {
    if (kronoPhaseTimerRef.current) {
      window.clearTimeout(kronoPhaseTimerRef.current);
      kronoPhaseTimerRef.current = null;
    }
    if (kronoReturnBannerTimerRef.current) {
      window.clearTimeout(kronoReturnBannerTimerRef.current);
      kronoReturnBannerTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearKronoPhaseTimers, [clearKronoPhaseTimers]);

  const finishAlarmAndReturnToClock = useCallback(() => {
    if (kronoPhase === 'returning' || kronoPhase === 'idle') return;
    clearKronoPhaseTimers();
    setIsAlarmPlaying(false);
    setKronoPhase('returning');

    kronoPhaseTimerRef.current = window.setTimeout(() => {
      kronoPhaseTimerRef.current = null;
      setKronoPhase('idle');
      setKronoRunning(false);
      kronoStartedPerfRef.current = null;
      setJustReturnedFromKrono(true);
      onExitKronometre?.();

      kronoReturnBannerTimerRef.current = window.setTimeout(() => {
        kronoReturnBannerTimerRef.current = null;
        setJustReturnedFromKrono(false);
      }, 900);
    }, 440);
  }, [kronoPhase, clearKronoPhaseTimers, onExitKronometre]);

  // Sync activation signal from /kronometre sticky note command
  useEffect(() => {
    if (!kronometreSignal) return;
    if (kronometreSignal.active && kronometreSignal.nonce !== lastAppliedNonceRef.current) {
      lastAppliedNonceRef.current = kronometreSignal.nonce;
      clearKronoPhaseTimers();
      setKronoPhase('idle');
      setIsAlarmPlaying(false);
      setAlarmMuted(false);
      setAlarmProgressPct(0);
      setJustReturnedFromKrono(false);
      const preset = Math.max(0, kronometreSignal.presetMs || 0);
      setKronoRunning(false);
      kronoStartedPerfRef.current = null;
      setKronoBaseMs(preset);
      setKronoTargetMs(preset);
      setKronoDisplayMs(preset);
      setKronoDirection(preset > 0 ? 'down' : 'up');
      setKronoLaps([]);
      kronoPrevSecondRef.current = Math.floor(preset / 1000);
      playLiquidPopSound(0.16);
    } else if (!kronometreSignal.active) {
      clearKronoPhaseTimers();
      setKronoRunning(false);
      setKronoPhase('idle');
      setIsAlarmPlaying(false);
      kronoStartedPerfRef.current = null;
    }
  }, [kronometreSignal, clearKronoPhaseTimers]);

  // High-precision stopwatch / timer ticker
  useEffect(() => {
    if (!isKronometreActive || !kronoRunning) return;

    if (kronoStartedPerfRef.current === null) {
      kronoStartedPerfRef.current = performance.now();
    }

    const tick = () => {
      const startPerf = kronoStartedPerfRef.current ?? performance.now();
      const elapsed = Math.max(0, performance.now() - startPerf);

      if (kronoDirection === 'up') {
        const current = kronoBaseMs + elapsed;
        setKronoDisplayMs(current);
        const sec = Math.floor(current / 1000);
        if (soundEnabled && sec !== kronoPrevSecondRef.current) {
          playTickSound(0.06);
        }
        kronoPrevSecondRef.current = sec;
      } else {
        const remaining = Math.max(0, kronoBaseMs - elapsed);
        setKronoDisplayMs(remaining);
        const sec = Math.ceil(remaining / 1000);
        if (soundEnabled && remaining > 0 && sec !== kronoPrevSecondRef.current) {
          playTickSound(0.06);
        }
        kronoPrevSecondRef.current = sec;

        if (remaining <= 0) {
          setKronoRunning(false);
          setKronoBaseMs(0);
          kronoStartedPerfRef.current = null;
          setControlsVisible(true);
          fireCelebrationConfetti();

          // Begin clock expansion morph -> luminous rectangle + YouTube alarm audio
          clearKronoPhaseTimers();
          setAlarmMuted(false);
          setAlarmProgressPct(0);
          setIsAlarmPlaying(true);
          setKronoPhase('expanding');

          kronoPhaseTimerRef.current = window.setTimeout(() => {
            kronoPhaseTimerRef.current = null;
            setKronoPhase('rectangle');
          }, 420);
        }
      }
    };

    const intervalMs = event.showMilliseconds ? 32 : 80;
    const timerId = window.setInterval(tick, intervalMs);
    tick();

    return () => window.clearInterval(timerId);
  }, [
    isKronometreActive,
    kronoRunning,
    kronoDirection,
    kronoBaseMs,
    soundEnabled,
    event.showMilliseconds,
    clearKronoPhaseTimers,
  ]);

  const handleKronoSetTimeParts = useCallback((h: number, m: number, s: number) => {
    const nextMs = Math.max(0, (h * 3600 + m * 60 + s) * 1000);
    setKronoRunning(false);
    kronoStartedPerfRef.current = null;
    setKronoBaseMs(nextMs);
    setKronoTargetMs(nextMs);
    setKronoDisplayMs(nextMs);
    setKronoDirection(nextMs > 0 ? 'down' : 'up');
    setKronoLaps([]);
    kronoPrevSecondRef.current = Math.floor(nextMs / 1000);
  }, []);

  const handleKronoAddQuickMs = useCallback(
    (deltaMs: number) => {
      const nextMs = Math.max(0, Math.min(99 * 3600 * 1000 + 3599000, kronoDisplayMs + deltaMs));
      setKronoRunning(false);
      kronoStartedPerfRef.current = null;
      setKronoBaseMs(nextMs);
      setKronoTargetMs(nextMs);
      setKronoDisplayMs(nextMs);
      setKronoDirection(nextMs > 0 ? 'down' : 'up');
      setKronoLaps([]);
    },
    [kronoDisplayMs]
  );

  const handleKronoToggleRun = useCallback(() => {
    if (kronoRunning) {
      const elapsed = kronoStartedPerfRef.current ? performance.now() - kronoStartedPerfRef.current : 0;
      const snapshot =
        kronoDirection === 'up'
          ? kronoBaseMs + elapsed
          : Math.max(0, kronoBaseMs - elapsed);
      setKronoBaseMs(snapshot);
      setKronoDisplayMs(snapshot);
      kronoStartedPerfRef.current = null;
      setKronoRunning(false);
    } else {
      let startBase = kronoDisplayMs;
      if (kronoDirection === 'down' && startBase <= 0) {
        if (kronoTargetMs > 0) {
          startBase = kronoTargetMs;
          setKronoBaseMs(kronoTargetMs);
          setKronoDisplayMs(kronoTargetMs);
        } else {
          setKronoDirection('up');
        }
      } else {
        setKronoBaseMs(startBase);
      }
      kronoStartedPerfRef.current = performance.now();
      setKronoRunning(true);
    }
  }, [kronoRunning, kronoDirection, kronoBaseMs, kronoDisplayMs, kronoTargetMs]);

  const handleKronoReset = useCallback(() => {
    setKronoRunning(false);
    kronoStartedPerfRef.current = null;
    const resetVal = kronoDirection === 'down' ? kronoTargetMs : 0;
    setKronoBaseMs(resetVal);
    setKronoDisplayMs(resetVal);
    setKronoLaps([]);
    kronoPrevSecondRef.current = Math.floor(resetVal / 1000);
  }, [kronoDirection, kronoTargetMs]);

  const handleKronoLap = useCallback(() => {
    const nowTotal = kronoRunning && kronoStartedPerfRef.current !== null
      ? kronoBaseMs + Math.max(0, performance.now() - kronoStartedPerfRef.current)
      : kronoDisplayMs;
    setKronoLaps((prev) => {
      const prevTotal = prev[0]?.totalMs ?? 0;
      return [
        {
          id: Date.now() + Math.random(),
          lapMs: Math.max(0, nowTotal - prevTotal),
          totalMs: nowTotal,
        },
        ...prev,
      ];
    });
  }, [kronoRunning, kronoBaseMs, kronoDisplayMs]);

  useEffect(() => {
    if (!isFinished || isKronometreActive) return;
    const ticker = setInterval(() => {
      setTrTime(getTurkeyTime());
    }, event.showMilliseconds ? 50 : 250);
    return () => clearInterval(ticker);
  }, [isFinished, isKronometreActive, event.showMilliseconds]);

  const kronoHours = Math.min(99, Math.floor(kronoDisplayMs / 3600000));
  const kronoMinutes = Math.floor((kronoDisplayMs % 3600000) / 60000);
  const kronoSeconds = Math.floor((kronoDisplayMs % 60000) / 1000);
  const kronoMilliseconds = Math.floor((kronoDisplayMs % 1000) / 10);

  // Construct display time object: Kronometre overrides Clock/Countdown cleanly with animated digit rolls
  const effectiveDisplayTime: TimeRemaining = isKronometreActive
    ? {
        days: 0,
        hours: kronoHours,
        minutes: kronoMinutes,
        seconds: kronoSeconds,
        milliseconds: kronoMilliseconds,
        totalMs: kronoDisplayMs,
        isPast: false,
        progressPercent:
          kronoDirection === 'down' && kronoTargetMs > 0
            ? Math.min(100, Math.max(0, ((kronoTargetMs - kronoDisplayMs) / kronoTargetMs) * 100))
            : 100,
      }
    : isFinished
      ? {
          days: 0,
          hours: trTime.hours,
          minutes: trTime.minutes,
          seconds: trTime.seconds,
          milliseconds: trTime.milliseconds,
          totalMs: 0,
          isPast: true,
          progressPercent: 100,
        }
      : time;

  // Trigger brief hint when entering focus mode
  const triggerBriefHint = useCallback(() => {
    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    setShowHint(true);
    // İpucu 3.2 saniye görünür ve ardından pürüzsüzce kaybolur
    hintTimerRef.current = setTimeout(() => {
      setShowHint(false);
    }, 3200);
  }, []);

  // Wakes up controls immediately on any user activity and restarts auto-hide timer
  const handleUserActivity = useCallback(() => {
    // 1. Herhangi bir hareket veya dokunuşta kontroller ANINDA ve pürüzsüzce açılır
    setControlsVisible(true);

    // 2. Kontroller açıldığı an ipucu rozeti gizlenir
    setShowHint(false);
    if (hintTimerRef.current) {
      clearTimeout(hintTimerRef.current);
    }

    // 3. Önceki gizleme sayacını sıfırla
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
    }

    // 4. Tam ekrandayken kullanıcı 6 saniye hiçbir şey yapmazsa odak moduna geçer
    if (isFullscreen) {
      hideTimerRef.current = setTimeout(() => {
        setControlsVisible(false);
        triggerBriefHint();
      }, 6000);
    }
  }, [isFullscreen, triggerBriefHint]);

  // Global window-level listener: works anywhere on the screen, across all pixels & devices
  useEffect(() => {
    if (!isFullscreen || disableFullscreenListeners) {
      setControlsVisible(!(isFullscreen && disableFullscreenListeners));
      setShowHint(false);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      return;
    }

    // Tam ekrana geçildiğinde sayacı başlat
    handleUserActivity();

    // Tüm ekran genelinde fare, dokunma, tıklama ve tuş hareketlerini dinle
    const onActivity = () => {
      handleUserActivity();
    };

    window.addEventListener('mousemove', onActivity, { passive: true });
    window.addEventListener('pointermove', onActivity, { passive: true });
    window.addEventListener('touchstart', onActivity, { passive: true });
    window.addEventListener('touchmove', onActivity, { passive: true });
    window.addEventListener('mousedown', onActivity, { passive: true });
    window.addEventListener('keydown', onActivity, { passive: true });

    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      window.removeEventListener('mousemove', onActivity);
      window.removeEventListener('pointermove', onActivity);
      window.removeEventListener('touchstart', onActivity);
      window.removeEventListener('touchmove', onActivity);
      window.removeEventListener('mousedown', onActivity);
      window.removeEventListener('keydown', onActivity);
    };
  }, [isFullscreen, disableFullscreenListeners, handleUserActivity]);

  // Pre-render & buffer the YouTube alarm sound in the background once <= 1 minute remains (or timer <= 1 min)
  const shouldPreloadAlarm =
    isKronometreActive &&
    kronoDirection === 'down' &&
    ((kronoDisplayMs > 0 && kronoDisplayMs <= 62_000) || isAlarmPlaying || kronoPhase !== 'idle');

  const isAlarmOverlayPhase = isKronometreActive && kronoPhase !== 'idle';

  return (
    <div 
      className={`relative w-full max-w-5xl mx-auto flex flex-col items-center justify-center ${
        disableFullscreenListeners
          ? isFullscreen
            ? 'h-full py-4 justify-center cursor-default'
            : 'py-6'
          : `transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isFullscreen 
                ? controlsVisible 
                  ? 'py-4 min-h-screen justify-center cursor-default' 
                  : 'py-4 min-h-screen justify-center cursor-none' 
                : 'py-8'
            }`
      }`}
      onClick={handleUserActivity}
    >
      {/* Hidden Background Pre-Loader & Player for Kronometre Alarm Sound (uZ0ALVO8Jfc) */}
      <KronometreAlarmPlayer
        shouldPreload={shouldPreloadAlarm}
        isPlaying={isAlarmPlaying}
        isMuted={alarmMuted}
        onProgress={(remSec, pct) => {
          setAlarmRemainingSec(remSec);
          setAlarmProgressPct(pct);
        }}
        onEnded={finishAlarmAndReturnToClock}
        onFallbackTrigger={() => {
          if (event.completionSound) {
            playCompletionSound(event.completionSound, 0.25);
          } else {
            playCelebrationChime(0.24);
          }
        }}
      />

      {/* Dynamic Animated Content Container */}
      <motion.div
        animate={{
          // Akıcı hareket: Kontroller gizlendiğinde sayaç pürüzsüzce ekranın merkezine oturur
          y:
            !disableFullscreenListeners && isFullscreen && !controlsVisible
              ? 36
              : introStage === 'clock'
                ? 46
                : 0,
        }}
        transition={{
          duration: disableFullscreenListeners ? 0 : 0.6,
          ease: [0.16, 1, 0.3, 1], // Buttery smooth liquid deceleration
        }}
        className="w-full flex flex-col items-center justify-center"
      >
        {/* Event Header Information (Collapses gracefully when the completion rectangle owns the stage) */}
        <AnimatePresence initial={false}>
          {!isAlarmOverlayPhase && (
            <motion.div
              key="countdown-header-wrapper"
              initial={
                justReturnedFromKrono
                  ? { opacity: 0, y: -14, filter: 'blur(6px)' }
                  : playClockIntro
                    ? { opacity: 0, y: 18, filter: 'blur(6px)' }
                    : false
              }
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -18, filter: 'blur(8px)' }}
              transition={{ duration: 0.42, delay: playClockIntro ? 0.04 : 0, ease: [0.16, 1, 0.3, 1] }}
              className="text-center mb-8 sm:mb-12 max-w-2xl px-2"
            >
              {/* Category & Status Line */}
              {!isFinished && !isKronometreActive && (
                <div className="flex items-center justify-center gap-2 text-xs sm:text-sm text-neutral-400 mb-3 tracking-wide flex-wrap">
                  <span className="flex items-center gap-1.5 font-medium text-neutral-300">
                    <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                    {formatLocaleDate(event.targetDate)}
                  </span>
                  <span aria-hidden="true" className="text-neutral-600">·</span>
                  <span className="flex items-center gap-1 text-neutral-300">
                    <Clock className="w-3.5 h-3.5 text-neutral-400" />
                    Geri Sayım Aktif
                  </span>
                </div>
              )}

              {/* Animated Header Morph: Şu Anki Saat <-> Kronometre */}
              <AnimatePresence mode="wait" initial={false}>
                {isKronometreActive ? (
                  <motion.div
                    key={`hdr-kronometre-${kronometreSignal?.label || ''}`}
                    initial={{ opacity: 0, y: -14, filter: 'blur(6px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
                    transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white mb-2.5 text-balance leading-tight">
                      {kronometreSignal?.label ? kronometreSignal.label : 'Kronometre'}
                    </h1>
                    <p className="text-sm sm:text-base text-neutral-400 font-normal">
                      {kronoRunning
                        ? kronoDirection === 'up'
                          ? 'İleri sayım çalışıyor'
                          : 'Geri sayım çalışıyor'
                        : 'Saati, dakikayı ve saniyeyi kolayca ayarla'}
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key={`hdr-standard-${isFinished ? 'clock' : event?.id}`}
                    initial={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
                    transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white mb-3 text-balance leading-tight">
                      {isFinished ? 'Şu Anki Saat' : event?.title}
                    </h1>

                    {isFinished ? (
                      <p className="text-sm sm:text-base text-neutral-400 font-normal mt-2">
                        {trTime.dateFormatted}
                      </p>
                    ) : (
                      event?.notes && (
                        <p className="text-sm sm:text-base text-neutral-300/80 leading-relaxed font-normal mt-2">
                          {event.notes}
                        </p>
                      )
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Interactive Animated Countdown / Turkey Clock / Kronometre -> Expanded Completion Rectangle */}
        <motion.div
          initial={playClockIntro ? { opacity: 0, y: 26, scale: 0.96, filter: 'blur(6px)' } : false}
          animate={{
            opacity: 1,
            y: 0,
            filter: 'blur(0px)',
            scale: 1,
          }}
          transition={{ duration: 0.52, delay: playClockIntro ? 0.14 : 0, ease: [0.16, 1, 0.3, 1] }}
          className={`relative w-full flex flex-col items-center justify-center my-2 sm:my-6 ${
            disableFullscreenListeners ? 'min-h-[280px]' : ''
          }`}
        >
          {/* Clock & Digits Stage (Visibly swells & expands outward into the rectangle when Kronometre finishes) */}
          {(!isAlarmOverlayPhase || kronoPhase === 'expanding') && (
            <motion.div
              key={justReturnedFromKrono ? 'clock-stage-return' : 'clock-stage-active'}
              initial={
                justReturnedFromKrono
                  ? { opacity: 0, scale: 1.08, filter: 'blur(8px)' }
                  : false
              }
              animate={
                kronoPhase === 'expanding'
                  ? { opacity: 0, scale: 1.24, filter: 'blur(12px)' }
                  : { opacity: 1, scale: 1, filter: 'blur(0px)' }
              }
              transition={{
                duration: disableFullscreenListeners ? 0 : kronoPhase === 'expanding' ? 0.42 : 0.52,
                ease: [0.16, 1, 0.3, 1],
              }}
              className={`${
                kronoPhase === 'expanding'
                  ? 'absolute inset-0 pointer-events-none'
                  : 'relative'
              } w-full flex items-center justify-center`}
            >
              {event.style === 'flip' && (
                <FlipCardView
                  time={effectiveDisplayTime}
                  theme={theme}
                  showMilliseconds={event.showMilliseconds}
                  hideDays={isFinished || isKronometreActive}
                  isVertical={isVertical}
                  disableLayoutAnimation={disableFullscreenListeners}
                />
              )}
              {event.style === 'orbital' && (
                <OrbitalRingsView
                  time={effectiveDisplayTime}
                  theme={theme}
                  showMilliseconds={event.showMilliseconds}
                  hideDays={isFinished || isKronometreActive}
                  isVertical={isVertical}
                  disableLayoutAnimation={disableFullscreenListeners}
                />
              )}
              {event.style === 'kinetic' && (
                <KineticRollView
                  time={effectiveDisplayTime}
                  theme={theme}
                  showMilliseconds={event.showMilliseconds}
                  hideDays={isFinished || isKronometreActive}
                  isVertical={isVertical}
                  disableLayoutAnimation={disableFullscreenListeners}
                />
              )}
              {event.style === 'monolith' && (
                <MonolithView
                  time={effectiveDisplayTime}
                  theme={theme}
                  showMilliseconds={event.showMilliseconds}
                  hideDays={isFinished || isKronometreActive}
                  isVertical={isVertical}
                  disableLayoutAnimation={disableFullscreenListeners}
                />
              )}
              {event.style === 'countTo' && (
                <CountToRollView
                  time={effectiveDisplayTime}
                  theme={theme}
                  showMilliseconds={event.showMilliseconds}
                  hideDays={isFinished || isKronometreActive}
                  isVertical={isVertical}
                />
              )}
            </motion.div>
          )}

          {/* Morphed Completion Rectangle (Clock digits expand directly into this glowing rectangle) */}
          <AnimatePresence>
            {isAlarmOverlayPhase && (
              <motion.div
                key="kronometre-completed-rectangle"
                initial={{ opacity: 0, scale: 0.72, filter: 'blur(12px)' }}
                animate={
                  kronoPhase === 'returning'
                    ? { opacity: 0, scale: 0.88, filter: 'blur(10px)' }
                    : kronoPhase === 'expanding'
                      ? { opacity: 0.9, scale: 1.03, filter: 'blur(2px)' }
                      : { opacity: 1, scale: 1, filter: 'blur(0px)' }
                }
                exit={{ opacity: 0, scale: 0.88, filter: 'blur(10px)' }}
                transition={{ duration: 0.46, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-full max-w-2xl mx-4 rounded-2xl border backdrop-blur-2xl px-6 py-9 sm:px-12 sm:py-12 flex flex-col items-center justify-center text-center overflow-hidden shadow-2xl"
                style={{
                  backgroundColor: 'rgba(10, 12, 18, 0.78)',
                  borderColor: `${theme.primary}66`,
                  boxShadow: `0 28px 80px -16px ${theme.glow}, inset 0 1px 0 rgba(255,255,255,0.14)`,
                }}
              >
                {/* Subtle Ambient Theme Aura Inside Rectangle */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none opacity-25"
                  style={{
                    background: `radial-gradient(circle at 50% 25%, ${theme.primary}55, transparent 70%)`,
                  }}
                />

                {/* Quiet Audio Wave Indicator + Unboxed Status Text */}
                <div className="relative z-10 flex items-center justify-center gap-2.5 text-xs sm:text-sm font-medium text-neutral-300 mb-3">
                  <span className="inline-flex items-end gap-0.5 h-3.5" aria-hidden="true">
                    {[0.55, 1, 0.7, 0.9].map((h, i) => (
                      <motion.span
                        key={i}
                        animate={
                          !alarmMuted
                            ? { scaleY: [0.35, h, 0.4, 1, 0.35] }
                            : { scaleY: 0.3 }
                        }
                        transition={{
                          duration: 0.9,
                          repeat: Infinity,
                          delay: i * 0.14,
                          ease: 'easeInOut',
                        }}
                        className="w-0.5 h-full rounded-full origin-bottom"
                        style={{ backgroundColor: theme.primary }}
                      />
                    ))}
                  </span>
                  <span>
                    {kronometreSignal?.label
                      ? `${kronometreSignal.label} · Süre Doldu`
                      : 'Süre Tamamlandı'}
                  </span>
                </div>

                {/* Main Rectangle Headline */}
                <h2 className="relative z-10 text-3xl sm:text-5xl font-extrabold tracking-tight text-white mb-4 text-balance leading-tight">
                  Kronometre Bitti.
                </h2>

                {/* Dynamic Alarm Countdown Message */}
                <p className="relative z-10 text-base sm:text-xl text-neutral-200 font-medium max-w-xl leading-relaxed text-balance">
                  CountTo{' '}
                  <span
                    className="inline-flex items-center justify-center min-w-[2ch] font-mono-numbers font-extrabold tabular-nums mx-0.5"
                    style={{
                      color: theme.primary,
                      textShadow: `0 0 18px ${theme.glow}`,
                    }}
                  >
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={alarmRemainingSec}
                        initial={{ y: '-55%', opacity: 0 }}
                        animate={{ y: '0%', opacity: 1 }}
                        exit={{ y: '55%', opacity: 0 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      >
                        {alarmRemainingSec}
                      </motion.span>
                    </AnimatePresence>
                  </span>{' '}
                  saniye sonra Şu Anki Saate Dönecektir.
                </p>

                {/* Minimal Controls inside Rectangle */}
                <div className="relative z-10 mt-7 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playHoverClickSound(0.06);
                      setAlarmMuted((prev) => !prev);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/12 text-xs sm:text-sm font-semibold text-neutral-200 hover:text-white flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    {alarmMuted ? (
                      <>
                        <Volume2 className="w-4 h-4" />
                        <span>Alarm Sesini Aç</span>
                      </>
                    ) : (
                      <>
                        <VolumeX className="w-4 h-4" />
                        <span>Alarmı Sustur</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playHoverClickSound(0.07);
                      finishAlarmAndReturnToClock();
                    }}
                    className="min-h-[44px] px-5 py-2 rounded-xl text-xs sm:text-sm font-bold text-neutral-950 flex items-center gap-2 transition-transform active:scale-95 cursor-pointer shadow-lg"
                    style={{
                      backgroundColor: theme.primary,
                      boxShadow: `0 8px 24px -6px ${theme.glow}`,
                    }}
                  >
                    <Clock className="w-4 h-4" />
                    <span>Şimdi Saate Dön</span>
                  </button>
                </div>

                {/* Smooth Draining Alarm Progress Edge */}
                <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10 overflow-hidden">
                  <div
                    className="h-full w-full origin-left transition-transform duration-150 ease-linear"
                    style={{
                      transform: `scaleX(${Math.max(0, Math.min(1, 1 - alarmProgressPct / 100))})`,
                      backgroundColor: theme.primary,
                      boxShadow: `0 0 12px ${theme.primary}`,
                    }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Adjustable Kronometre Controls Deck (Smoothly animates in below digits while idle) */}
        <AnimatePresence>
          {isKronometreActive && kronoPhase === 'idle' && (
            <KronometreControls
              theme={theme}
              totalMs={kronoDisplayMs}
              isRunning={kronoRunning}
              direction={kronoDirection}
              laps={kronoLaps}
              onSetTimeParts={handleKronoSetTimeParts}
              onAddQuickMs={handleKronoAddQuickMs}
              onToggleRun={handleKronoToggleRun}
              onReset={handleKronoReset}
              onLap={handleKronoLap}
              onChangeDirection={(dir) => {
                setKronoDirection(dir);
                if (dir === 'down' && kronoDisplayMs === 0 && kronoTargetMs > 0) {
                  setKronoBaseMs(kronoTargetMs);
                  setKronoDisplayMs(kronoTargetMs);
                }
              }}
              onExitKronometre={() => {
                clearKronoPhaseTimers();
                setIsAlarmPlaying(false);
                setKronoPhase('idle');
                setKronoRunning(false);
                kronoStartedPerfRef.current = null;
                onExitKronometre?.();
              }}
            />
          )}
        </AnimatePresence>

        {/* Subtle Progress Bar (Elapsed journey) */}
        {!isFinished && !isKronometreActive && (
          <motion.div
            initial={playClockIntro ? { opacity: 0, y: 12 } : false}
            animate={{
              opacity: introStage === 'clock' ? 0 : 1,
              y: introStage === 'clock' ? 12 : 0,
            }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg mt-8 sm:mt-10 px-4"
          >
            <div className="flex items-center justify-between text-xs text-neutral-400 mb-1.5 font-medium">
              <span className="flex items-center gap-1">
                <Activity className="w-3 h-3 text-neutral-500" />
                İlerleme
              </span>
              <span className="font-mono-numbers">
                {time.progressPercent.toFixed(1)}%
              </span>
            </div>
            <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden backdrop-blur-xs">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, Math.max(0, time.progressPercent))}%`,
                  backgroundColor: theme.primary,
                  boxShadow: `0 0 12px ${theme.primary}`,
                }}
              />
            </div>
          </motion.div>
        )}
      </motion.div>

      {/* Reserve vertical space during clock intro stage so controls glide in with zero layout jump */}
      {controlsVisible && introStage === 'clock' && (
        <div aria-hidden="true" className="mt-8 sm:mt-10 h-[92px] sm:h-[96px] w-full pointer-events-none" />
      )}

      {/* Dynamic Control Area - Clean Classic Frosted Glass */}
      <AnimatePresence>
        {controlsVisible && introStage !== 'clock' && !isAlarmOverlayPhase && (
          <motion.div
            key="countdown-controls"
            initial={playControlsCascade ? { opacity: 1 } : { opacity: 0, y: 28, scale: 0.97, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 24, scale: 0.97, filter: 'blur(8px)' }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => {
              e.stopPropagation();
              handleUserActivity();
            }}
            onMouseMove={(e) => {
              e.stopPropagation();
              handleUserActivity();
            }}
            className="mt-4 sm:mt-6 flex flex-col items-center gap-3 w-full"
          >
            {/* 1. Animation Style Segmented Pill Switcher */}
            <motion.div
              data-no-view-swipe="true"
              initial={playControlsCascade ? { opacity: 0, y: 16, scale: 0.97 } : false}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
              className="p-1 rounded-full bg-black/40 border border-white/10 backdrop-blur-xl shadow-lg flex items-center overflow-x-auto max-w-full relative"
            >
              {styles.map((s, idx) => {
                const isActive = event.style === s.id;
                const isFirstStyle = idx === 0;
                return (
                  <motion.button
                    key={s.id}
                    initial={
                      playControlsCascade
                        ? isFirstStyle
                          ? { opacity: 0, y: 12, scale: 0.94 }
                          : { opacity: 0, x: -24, scale: 0.94 }
                        : false
                    }
                    animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                    transition={
                      playControlsCascade
                        ? {
                            duration: isFirstStyle ? 0.34 : 0.36,
                            delay: isFirstStyle ? 0.06 : 0.18 + (idx - 1) * 0.095,
                            ease: [0.16, 1, 0.3, 1],
                          }
                        : undefined
                    }
                    onClick={() => onChangeStyle(s.id)}
                    className="relative z-10 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold select-none whitespace-nowrap transition-colors focus-visible:outline-none cursor-pointer"
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeCountdownStylePill"
                        className="absolute inset-0 rounded-full shadow-md"
                        style={{
                          backgroundColor: theme.primary,
                          boxShadow: `0 0 16px ${theme.primary}50`,
                        }}
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 32,
                        }}
                      />
                    )}
                    <span
                      className={`relative z-10 transition-colors duration-200 ${
                        isActive
                          ? 'text-neutral-950 font-bold'
                          : 'text-neutral-300 hover:text-white'
                      }`}
                    >
                      {s.name}
                    </span>
                  </motion.button>
                );
              })}
            </motion.div>

            {/* 2. Action Toolbar */}
            <motion.div
              data-no-view-swipe="true"
              initial={playControlsCascade ? { opacity: 0, y: 16, scale: 0.97 } : false}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                duration: 0.4,
                delay: playControlsCascade ? 0.56 : 0,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="p-1.5 px-3 rounded-full bg-black/40 border border-white/10 backdrop-blur-xl shadow-lg flex items-center gap-1.5 sm:gap-2 relative"
            >
              {/* Sound Toggle */}
              <button
                onClick={onToggleSound}
                title={soundEnabled ? 'Sesi Kapat (Kısayol: S)' : 'Tik Tak Sesini Aç (Kısayol: S)'}
                className={`relative z-10 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 flex items-center gap-1.5 select-none cursor-pointer ${
                  soundEnabled
                    ? 'text-neutral-950 shadow-sm'
                    : 'text-neutral-400 hover:text-white hover:bg-white/5'
                }`}
                style={
                  soundEnabled
                    ? {
                        backgroundColor: theme.primary,
                        boxShadow: `0 4px 15px -3px ${theme.glow}`,
                      }
                    : undefined
                }
              >
                {soundEnabled ? (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-neutral-950" />
                    <span className="font-bold">Ses Açık</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Sessiz</span>
                  </>
                )}
              </button>

              {/* Milliseconds Toggle */}
              <button
                onClick={onToggleMilliseconds}
                title={event.showMilliseconds ? 'Saliseyi Gizle (Kısayol: M)' : 'Saliseyi Göster (Kısayol: M)'}
                className={`relative z-10 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 flex items-center gap-1.5 select-none cursor-pointer ${
                  event.showMilliseconds
                    ? 'text-neutral-950 shadow-sm'
                    : 'text-neutral-400 hover:text-white hover:bg-white/5'
                }`}
                style={
                  event.showMilliseconds
                    ? {
                        backgroundColor: theme.primary,
                        boxShadow: `0 4px 15px -3px ${theme.glow}`,
                      }
                    : undefined
                }
              >
                <Zap className={`w-3.5 h-3.5 ${event.showMilliseconds ? 'text-neutral-950 fill-neutral-950' : ''}`} />
                <span className={event.showMilliseconds ? 'font-bold' : ''}>Salise</span>
              </button>

              <div className="relative z-10 w-px h-4 bg-white/15 mx-0.5" />

              {/* Share Button */}
              <button
                onClick={onShare}
                title="Bağlantıyı Paylaş"
                className="relative z-10 px-3.5 py-1.5 rounded-full text-xs font-medium text-neutral-300 hover:text-white border border-transparent hover:bg-white/[0.08] transition-all flex items-center gap-1.5 select-none cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Paylaş</span>
              </button>

              {/* Edit Button */}
              <button
                onClick={onEdit}
                title="Tarihi ve Başlığı Düzenle (Kısayol: E)"
                className="relative z-10 px-3.5 py-1.5 rounded-full text-xs font-medium text-neutral-300 hover:text-white border border-transparent hover:bg-white/[0.08] transition-all flex items-center gap-1.5 select-none cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Düzenle</span>
              </button>

              {/* Floating Music Widget Button & Pop-up (Hidden when a video theme is active unless showcase explicitly opens it) */}
              {(!theme.videoBackground || showcaseMusicOpen) && (
                <div className="relative z-10">
                  <FloatingMusicWidget
                    themePrimary={theme.primary}
                    showcaseOpen={showcaseMusicOpen}
                    showcaseMode={showcaseMusicOpen !== undefined}
                    showcaseTrack={showcaseMusicTrack}
                    showcaseFullscreenHighlight={showcaseMusicFullscreenHighlight}
                    showcaseFullscreenPressed={showcaseMusicFullscreenPressed}
                  />
                </div>
              )}

              {/* Picture-in-Picture / Floating Mode Button */}
              {onTogglePiP && (
                <button
                  onClick={onTogglePiP}
                  title={isPiPActive ? 'Yüzen Pencereyi Kapat (Kısayol: P)' : 'Yüzen Pencere Modu (PiP - Kısayol: P)'}
                  className={`relative z-10 px-3 py-1.5 rounded-full text-xs font-medium border transition-all flex items-center gap-1.5 select-none cursor-pointer ${
                    isPiPActive
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40 shadow-xs'
                      : 'text-neutral-300 hover:text-white border-transparent hover:bg-white/[0.08]'
                  }`}
                >
                  <PictureInPicture2 className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Yüzen Pencere</span>
                </button>
              )}

              {/* Fullscreen Button */}
              <button
                onClick={onToggleFullscreen}
                title={isFullscreen ? 'Tam Ekrandan Çık (Kısayol: F veya Esc)' : 'Tam Ekran Modu (Kısayol: F)'}
                className="relative z-10 p-1.5 px-2.5 rounded-full text-neutral-300 hover:text-white border border-transparent hover:bg-white/[0.08] transition-all text-xs font-medium flex items-center select-none cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>

              {/* Keyboard Shortcuts Guide Button */}
              {onOpenShortcuts && (
                <button
                  onClick={onOpenShortcuts}
                  title="Klavye Kısayolları (Kısayol: ?)"
                  className="relative z-10 p-1.5 px-2 rounded-full text-neutral-300 hover:text-white border border-transparent hover:bg-white/[0.08] transition-all text-xs font-medium flex items-center select-none cursor-pointer"
                >
                  <Keyboard className="w-3.5 h-3.5" />
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Zen Hint in Fullscreen - Appears briefly (3.2s) when controls hide, then smoothly fades away */}
      <AnimatePresence>
        {isFullscreen && !controlsVisible && showHint && (
          <motion.div
            key="fullscreen-hint"
            initial={{ opacity: 0, y: 22, scale: 0.94, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 16, scale: 0.96, filter: 'blur(6px)' }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-6 z-30 pointer-events-none"
          >
            <div 
              className="px-5 py-2 rounded-full bg-black/60 border border-white/15 backdrop-blur-xl text-xs font-medium flex items-center gap-2.5 select-none shadow-2xl"
              style={{
                color: '#f3f4f6',
                boxShadow: `0 10px 35px -5px ${theme.glow}`,
              }}
            >
              <Sparkles className="w-3.5 h-3.5 animate-pulse" style={{ color: theme.primary }} />
              <span>Odak modu aktif · Kontroller için fareyi hareket ettirin veya dokunun</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
