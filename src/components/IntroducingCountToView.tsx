import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, Volume2, VolumeX, ArrowLeft } from 'lucide-react';
import {
  CountdownEvent,
  CountdownStyle,
  ThemeId,
  TimeRemaining,
} from '../types/countdown';
import { StickyNote } from '../types/stickyNote';
import { THEMES } from '../utils/themes';
import { calculateTimeRemaining, getTurkeyTime } from '../utils/time';
import { musicAudioEngine } from '../utils/musicAudioEngine';
import {
  fetchRealWeatherBundle,
  RealWeatherBundle,
} from '../utils/weatherService';
import { fetchTrackLyrics, LyricsResult } from '../utils/lyricsService';
import { CountToLogo } from './CountToLogo';
import {
  TRALALA_TRACK,
  Act1LockscreenStage,
  Act2WeatherStage,
  Act3WindowsStage,
  Act4TralalaLyricsStage,
  Act45ThemesMontageStage,
  Act5InfoWindowStage,
} from './ShowcaseKeynoteActs';

interface IntroducingCountToViewProps {
  events: CountdownEvent[];
  activeEvent: CountdownEvent;
  onClose: () => void;
  onApplyThemeAndStyle?: (
    eventId: string,
    themeId: ThemeId,
    style: CountdownStyle
  ) => void;
  onOpenCreateModal?: () => void;
}

type KeynotePhase = 'curtain' | 'playing' | 'paused' | 'ended';

const KEYNOTE_DURATION = 92.0;

const ACT_CHAPTERS: { id: string; label: string; time: number }[] = [
  { id: 'act-1', label: 'Açılış', time: 0 },
  { id: 'act-2', label: 'Hava Durumu', time: 14.0 },
  { id: 'act-3', label: 'Pencereler', time: 30.0 },
  { id: 'act-4', label: 'Tralala & Sözler', time: 46.0 },
  { id: 'act-45', label: 'Temalar', time: 64.0 },
  { id: 'act-5', label: 'Final', time: 78.0 },
];

const STYLE_CYCLE: CountdownStyle[] = [
  'countTo',
  'flip',
  'orbital',
  'kinetic',
  'monolith',
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutQuart(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 4);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

interface CameraPose {
  xPct: number;
  yPct: number;
  scale: number;
  rotateX: number;
  rotateY: number;
  blurPx: number;
  opacity: number;
}

function computeCameraPose(t: number): CameraPose {
  // Default resting front-on hardware pose
  let pose: CameraPose = {
    xPct: 0,
    yPct: 0,
    scale: 1,
    rotateX: 0,
    rotateY: 0,
    blurPx: 0,
    opacity: 1,
  };

  if (t < 2.2) {
    return {
      xPct: -42,
      yPct: 0,
      scale: 0.9,
      rotateX: 4,
      rotateY: 18,
      blurPx: 0,
      opacity: 0,
    };
  }

  // 2.2s -> 5.2s: Laptop smoothly enters from left on crisp white studio
  if (t < 5.2) {
    const p = easeOutQuart((t - 2.2) / 3.0);
    return {
      xPct: lerp(-42, 0, p),
      yPct: lerp(3, 0, p),
      scale: lerp(0.9, 0.98, p),
      rotateX: lerp(4, 0, p),
      rotateY: lerp(18, 4, p),
      blurPx: 0,
      opacity: clamp01((t - 2.2) / 0.7),
    };
  }

  // 5.2s -> 8.8s: Tight macro zoom into Lockscreen clock + notification pill
  if (t < 8.8) {
    const enter = easeInOutCubic((t - 5.2) / 1.15);
    return {
      xPct: lerp(0, 22, enter),
      yPct: lerp(0, 21, enter),
      scale: lerp(0.98, 1.85, enter),
      rotateX: 0,
      rotateY: lerp(4, 3, enter),
      blurPx: 0,
      opacity: 1,
    };
  }

  // 8.8s -> 11.4s: Macro glide to bottom-right Liquid Glass dock
  if (t < 11.4) {
    const pan = easeInOutCubic((t - 8.8) / 1.15);
    return {
      xPct: lerp(22, -16, pan),
      yPct: lerp(21, -28, pan),
      scale: lerp(1.85, 1.82, pan),
      rotateX: 0,
      rotateY: lerp(3, -3, pan),
      blurPx: 0,
      opacity: 1,
    };
  }

  // 11.4s -> 14.0s: Top-down lid tilt settling straight-on
  if (t < 14.0) {
    const lift = easeInOutCubic((t - 11.4) / 1.6);
    const tiltArc = Math.sin(clamp01((t - 11.4) / 2.6) * Math.PI) * 24;
    return {
      xPct: lerp(-16, 0, lift),
      yPct: lerp(-28, 0, lift),
      scale: lerp(1.82, 1.0, lift),
      rotateX: tiltArc,
      rotateY: lerp(-3, 0, lift),
      blurPx: 0,
      opacity: 1,
    };
  }

  // 14.0s -> 30.0s: Act 2 Straight-on with gentle beat scale breathing
  if (t < 30.0) {
    const enter = easeOutQuart((t - 14.0) / 1.2);
    return {
      xPct: 0,
      yPct: 0,
      scale: lerp(1.0, 1.04, enter),
      rotateX: 0,
      rotateY: 0,
      blurPx: 0,
      opacity: 1,
    };
  }

  // 30.0s -> 36.2s: Act 3 Macro Floating Windows zoom
  if (t < 36.2) {
    const z = easeInOutCubic((t - 30.0) / 1.2);
    return {
      xPct: lerp(0, 8, z),
      yPct: lerp(0, 5, z),
      scale: lerp(1.04, 1.34, z),
      rotateX: 0,
      rotateY: lerp(0, -3, z),
      blurPx: 0,
      opacity: 1,
    };
  }

  // 36.2s -> 39.2s: Horizontal Whip-Pan Motion Blur Sweep across studio white
  if (t < 39.2) {
    const p = (t - 36.2) / 3.0;
    if (p < 0.48) {
      const outP = easeInOutCubic(p / 0.48);
      return {
        xPct: lerp(8, 128, outP),
        yPct: lerp(5, 0, outP),
        scale: lerp(1.34, 1.02, outP),
        rotateX: 0,
        rotateY: lerp(-3, 14, outP),
        blurPx: outP * 18,
        opacity: 1 - clamp01((p - 0.36) / 0.12),
      };
    }
    const inP = easeOutQuart((p - 0.48) / 0.52);
    return {
      xPct: lerp(-128, 0, inP),
      yPct: 0,
      scale: lerp(0.96, 1.02, inP),
      rotateX: 0,
      rotateY: lerp(-18, 0, inP),
      blurPx: (1 - inP) * 16,
      opacity: clamp01((p - 0.48) / 0.15),
    };
  }

  // 39.2s -> 46.0s: Multitasking 3/4 settle
  if (t < 46.0) {
    return {
      xPct: 0,
      yPct: 0,
      scale: 1.02,
      rotateX: 0,
      rotateY: 0,
      blurPx: 0,
      opacity: 1,
    };
  }

  // 46.0s -> 64.0s: Act 4 Tralala Player & Lyrics Stage zoom
  if (t < 64.0) {
    const z = easeInOutCubic((t - 46.0) / 1.4);
    return {
      xPct: 0,
      yPct: 0,
      scale: lerp(1.02, 1.1, z),
      rotateX: 0,
      rotateY: 0,
      blurPx: 0,
      opacity: 1,
    };
  }

  // 64.0s -> 78.0s: Act 4.5 Rapid 39-Theme Beat Cuts centered crisp
  if (t < 78.0) {
    const z = easeOutQuart((t - 64.0) / 0.8);
    return {
      xPct: 0,
      yPct: 0,
      scale: lerp(1.1, 1.03, z),
      rotateX: 0,
      rotateY: 0,
      blurPx: 0,
      opacity: 1,
    };
  }

  // 78.0s -> 82.6s: Act 5A Info Window then rapid zoom-out into pure white
  if (t < 82.6) {
    if (t < 81.2) {
      return {
        xPct: 0,
        yPct: 0,
        scale: lerp(1.03, 1.06, (t - 78.0) / 3.2),
        rotateX: 0,
        rotateY: 0,
        blurPx: 0,
        opacity: 1,
      };
    }
    const zoomOut = easeInOutCubic((t - 81.2) / 1.4);
    return {
      xPct: 0,
      yPct: lerp(0, -8, zoomOut),
      scale: lerp(1.06, 0.35, zoomOut),
      rotateX: 0,
      rotateY: 0,
      blurPx: zoomOut * 6,
      opacity: 1 - zoomOut,
    };
  }

  // >= 82.6s: Hardware has zoomed out cleanly; pure studio typography & iris finale own viewport
  return {
    ...pose,
    scale: 0.35,
    opacity: 0,
  };
}

export const IntroducingCountToView: React.FC<IntroducingCountToViewProps> = ({
  events,
  activeEvent,
  onClose,
}) => {
  const [phase, setPhase] = useState<KeynotePhase>('curtain');
  const [timelineTime, setTimelineTime] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [controlsVisible, setControlsVisible] = useState<boolean>(true);

  const [weatherBundle, setWeatherBundle] = useState<RealWeatherBundle | null>(
    null
  );
  const [lyricsResult, setLyricsResult] = useState<LyricsResult | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState<boolean>(true);

  const [timeRemaining, setTimeRemaining] = useState<TimeRemaining>(() =>
    calculateTimeRemaining(activeEvent.targetDate, activeEvent.createdAt)
  );
  const [trClock, setTrClock] = useState(() => getTurkeyTime());

  const timelineRef = useRef<number>(0);
  const phaseRef = useRef<KeynotePhase>('curtain');
  const hideControlsTimerRef = useRef<number | null>(null);
  const autoExitTimerRef = useRef<number | null>(null);
  const hasTriggeredCloseRef = useRef<boolean>(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const themeList = useMemo(() => Object.values(THEMES), []);
  const activeTheme = useMemo(
    () => THEMES[activeEvent.theme] || THEMES.aurora,
    [activeEvent.theme]
  );

  // Genuine user sticky note from localStorage, or real activeEvent note
  const showcaseStickyNote = useMemo<StickyNote>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('contto_sticky_notes');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed[0] as StickyNote;
          }
        }
      } catch {
        // Ignore parse errors
      }
    }
    return {
      id: 'keynote-live-note',
      x: 0,
      y: 0,
      width: 264,
      height: 256,
      content: `<b>${activeEvent.title}</b><br/>• Hedef takibi aktif<br/>• ${themeList.length} tema ve ses motoru<br/>• Open-Meteo hava bildirimleri`,
      zIndex: 10,
      createdAt: 1000000,
      stickers: [
        {
          id: 'kn-st-1',
          stickerId: 'sparkle_star',
          x: 204,
          y: 12,
          rotation: -8,
          scale: 0.9,
        },
      ],
    };
  }, [activeEvent.title, themeList.length]);

  // Pre-warm real Open-Meteo weather, real Tralala /api/lyrics, and theme thumbnails
  useEffect(() => {
    const controller = new AbortController();

    fetchRealWeatherBundle()
      .then((bundle) => {
        if (!controller.signal.aborted && bundle) {
          setWeatherBundle(bundle);
        }
      })
      .catch(() => {});

    setLyricsLoading(true);
    fetchTrackLyrics(
      TRALALA_TRACK.id,
      TRALALA_TRACK.name,
      TRALALA_TRACK.artist,
      TRALALA_TRACK.durationSec,
      controller.signal
    )
      .then((res) => {
        if (!controller.signal.aborted) {
          setLyricsResult(res);
          setLyricsLoading(false);
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError' && !controller.signal.aborted) {
          setLyricsLoading(false);
        }
      });

    // Warm up video-theme artwork thumbnails & Tralala cover so 39-theme rapid cuts have zero flicker
    if (typeof Image !== 'undefined') {
      const preloadUrls = [
        TRALALA_TRACK.albumCover,
        ...themeList
          .map((t) => t.videoBackground?.thumbnailUrl)
          .filter((u): u is string => Boolean(u)),
      ];
      preloadUrls.forEach((src) => {
        const img = new Image();
        img.referrerPolicy = 'no-referrer';
        img.src = src;
      });
    }

    return () => {
      controller.abort();
    };
  }, [themeList]);

  // Live countdown ticker
  useEffect(() => {
    const updateClock = () => {
      setTimeRemaining(
        calculateTimeRemaining(activeEvent.targetDate, activeEvent.createdAt)
      );
      setTrClock(getTurkeyTime());
    };
    updateClock();
    const id = window.setInterval(updateClock, 250);
    return () => window.clearInterval(id);
  }, [activeEvent.targetDate, activeEvent.createdAt]);

  const isClockMode = timeRemaining.isPast;
  const effectiveLiveTime: TimeRemaining = isClockMode
    ? {
        days: 0,
        hours: trClock.hours,
        minutes: trClock.minutes,
        seconds: trClock.seconds,
        milliseconds: trClock.milliseconds,
        totalMs: 0,
        isPast: false,
        progressPercent: 100,
      }
    : timeRemaining;

  const cleanupAndExit = useCallback(() => {
    if (hasTriggeredCloseRef.current) return;
    hasTriggeredCloseRef.current = true;

    if (autoExitTimerRef.current) {
      window.clearTimeout(autoExitTimerRef.current);
      autoExitTimerRef.current = null;
    }
    try {
      musicAudioEngine.pause();
      musicAudioEngine.setMuted(false);
    } catch {
      // Ignore
    }
    try {
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // Ignore
    }
    onClose();
  }, [onClose]);

  // Ensure keynote audio stops cleanly if unmounted externally
  useEffect(() => {
    return () => {
      if (autoExitTimerRef.current) {
        window.clearTimeout(autoExitTimerRef.current);
      }
      if (!hasTriggeredCloseRef.current) {
        try {
          musicAudioEngine.pause();
          musicAudioEngine.setMuted(false);
        } catch {}
      }
    };
  }, []);

  // Auto-hide controls while playing
  const bumpControlsVisibility = useCallback(() => {
    setControlsVisible(true);
    if (hideControlsTimerRef.current) {
      window.clearTimeout(hideControlsTimerRef.current);
    }
    if (phaseRef.current === 'playing') {
      hideControlsTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 3200);
    }
  }, []);

  useEffect(() => {
    bumpControlsVisibility();
    return () => {
      if (hideControlsTimerRef.current) {
        window.clearTimeout(hideControlsTimerRef.current);
      }
    };
  }, [phase, bumpControlsVisibility]);

  // Master rAF clock synced gently with musicAudioEngine Tralala playback
  useEffect(() => {
    if (phase !== 'playing') return;
    let rafId = 0;
    let lastPerf = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastPerf) / 1000));
      lastPerf = now;

      let nextT = timelineRef.current + dt;

      // Phase-lock gently to real Tralala playback clock once audio stream is rolling
      if (
        musicAudioEngine.currentTrack?.id === TRALALA_TRACK.id &&
        musicAudioEngine.isPlaying
      ) {
        const audioSec = musicAudioEngine.getPreciseCurrentTime();
        if (audioSec > 0.35 && audioSec < KEYNOTE_DURATION - 0.5) {
          const drift = audioSec - nextT;
          if (Math.abs(drift) > 0.45) {
            nextT += drift * 0.25;
          }
        }
      }

      if (nextT >= KEYNOTE_DURATION) {
        timelineRef.current = KEYNOTE_DURATION;
        setTimelineTime(KEYNOTE_DURATION);
        setPhase('ended');
        autoExitTimerRef.current = window.setTimeout(() => {
          cleanupAndExit();
        }, 1450);
        return;
      }

      timelineRef.current = nextT;
      setTimelineTime(nextT);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, cleanupAndExit]);

  const handleStartKeynote = () => {
    timelineRef.current = 0;
    setTimelineTime(0);
    setIsMuted(false);
    musicAudioEngine.setMuted(false);
    musicAudioEngine.play(TRALALA_TRACK);
    setPhase('playing');

    try {
      if (
        typeof document !== 'undefined' &&
        !document.fullscreenElement &&
        document.documentElement.requestFullscreen
      ) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {
      // Fullscreen optional if blocked by iframe policy
    }
  };

  const handleTogglePlayPause = useCallback(() => {
    if (phaseRef.current === 'playing') {
      musicAudioEngine.pause();
      setPhase('paused');
    } else if (phaseRef.current === 'paused' || phaseRef.current === 'ended') {
      if (timelineRef.current >= KEYNOTE_DURATION - 0.5) {
        timelineRef.current = 0;
        setTimelineTime(0);
        musicAudioEngine.seek(0);
      }
      musicAudioEngine.resume();
      setPhase('playing');
    }
  }, []);

  const handleSeekTo = useCallback((targetSec: number) => {
    const clamped = Math.max(0, Math.min(KEYNOTE_DURATION - 0.1, targetSec));
    timelineRef.current = clamped;
    setTimelineTime(clamped);
    if (autoExitTimerRef.current) {
      window.clearTimeout(autoExitTimerRef.current);
      autoExitTimerRef.current = null;
    }
    musicAudioEngine.seek(clamped);
    if (phaseRef.current === 'ended') {
      musicAudioEngine.resume();
      setPhase('playing');
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      musicAudioEngine.setMuted(next);
      return next;
    });
  }, []);

  // Esc key returns cleanly to CountTo main view, Space toggles play/pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cleanupAndExit();
      } else if (e.key === ' ' && phaseRef.current !== 'curtain') {
        e.preventDefault();
        handleTogglePlayPause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cleanupAndExit, handleTogglePlayPause]);

  const camera = computeCameraPose(timelineTime);

  // Act 1 opening logo reveal (0.0s -> 2.7s)
  const introLogoOpacity =
    timelineTime < 0.25
      ? timelineTime / 0.25
      : timelineTime < 2.0
        ? 1
        : timelineTime < 2.7
          ? 1 - (timelineTime - 2.0) / 0.7
          : 0;
  const introLogoBlur =
    timelineTime < 1.1 ? (1 - timelineTime / 1.1) * 14 : 0;

  // Act 4.5 rapid theme montage index across ALL 39 real CountTo themes (64.0s -> 78.0s)
  const montageDuration = 14.0;
  const montageProgress = clamp01((timelineTime - 64.0) / montageDuration);
  const montageThemeIdx = Math.min(
    themeList.length - 1,
    Math.floor(montageProgress * themeList.length)
  );
  const activeMontageTheme = themeList[montageThemeIdx] || activeTheme;
  const styleForCut = STYLE_CYCLE[montageThemeIdx % STYLE_CYCLE.length];

  // Act 5B Studio White Word-by-Word Kinetic Typography (82.4s -> 88.2s)
  const inWhiteWords = timelineTime >= 82.4 && timelineTime < 89.2;
  const wordStep =
    timelineTime < 83.2
      ? 1
      : timelineTime < 84.1
        ? 2
        : timelineTime < 85.1
          ? 3
          : 4;

  // Act 5C 4-Point Diamond Star Iris Flip (87.8s -> 92.0s)
  const irisProgress = easeInOutCubic((timelineTime - 87.8) / 1.5);
  const irisRadiusPct = irisProgress * 145;
  const starArmPct = irisRadiusPct * 0.24;
  const irisClipPolygon =
    timelineTime >= 87.8
      ? `polygon(
          50% ${50 - irisRadiusPct}%,
          ${50 + starArmPct}% ${50 - starArmPct}%,
          ${50 + irisRadiusPct}% 50%,
          ${50 + starArmPct}% ${50 + starArmPct}%,
          50% ${50 + irisRadiusPct}%,
          ${50 - starArmPct}% ${50 + starArmPct}%,
          ${50 - irisRadiusPct}% 50%,
          ${50 - starArmPct}% ${50 - starArmPct}%
        )`
      : 'polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)';

  const finaleSparkleProgress = clamp01((timelineTime - 88.8) / 1.1);
  const finaleLogoOpacity = clamp01((timelineTime - 89.7) / 0.85);

  const audioTime =
    musicAudioEngine.currentTrack?.id === TRALALA_TRACK.id &&
    musicAudioEngine.isPlaying
      ? musicAudioEngine.getPreciseCurrentTime()
      : timelineTime;

  const activeChapterIdx = useMemo(() => {
    let idx = 0;
    for (let i = 0; i < ACT_CHAPTERS.length; i++) {
      if (timelineTime >= ACT_CHAPTERS[i].time) idx = i;
    }
    return idx;
  }, [timelineTime]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onMouseMove={bumpControlsVisibility}
      onTouchStart={bumpControlsVisibility}
      className="fixed inset-0 z-50 bg-white text-neutral-900 overflow-hidden select-none"
    >
      {/* ==================== START CURTAIN (UNLOCKS TRALALA AUDIO & FULLSCREEN) ==================== */}
      <AnimatePresence>
        {phase === 'curtain' && (
          <motion.div
            key="keynote-curtain"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.45 } }}
            className="absolute inset-0 z-40 bg-white flex flex-col items-center justify-center px-6 text-center"
          >
            <div className="p-3.5 rounded-2xl bg-neutral-950 shadow-xl mb-6">
              <CountToLogo theme={activeTheme} size="md" showWordmark={true} />
            </div>

            <h1
              className="text-3xl sm:text-5xl font-extrabold tracking-tight text-neutral-900 max-w-xl"
              style={{ textWrap: 'balance' }}
            >
              Karşınızda CountTo.
            </h1>

            <p className="mt-3 text-sm sm:text-base text-neutral-500 max-w-md">
              Tralala eşliğinde, canlı CountTo bileşenleri ve tüm temalarla tam ekran tanıtım filmi.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={handleStartKeynote}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-neutral-950 hover:bg-neutral-800 text-white text-sm font-semibold shadow-[0_14px_34px_rgba(0,0,0,0.18)] transition-all active:scale-95 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Tanıtımı Başlat</span>
              </button>

              <button
                type="button"
                onClick={cleanupAndExit}
                className="inline-flex items-center gap-1.5 px-5 py-3.5 rounded-full text-sm font-medium text-neutral-500 hover:text-neutral-900 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Ana Sayfaya Dön</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== STUDIO WHITE CANVAS STAGE ==================== */}
      {phase !== 'curtain' && (
        <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden bg-white">
          {/* Subtle lower sky-blue horizon mist during word-by-word typography */}
          {timelineTime >= 82.0 && timelineTime < 89.5 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] transition-opacity duration-500"
              style={{
                background:
                  'radial-gradient(ellipse 90% 80% at 50% 105%, rgba(147, 197, 253, 0.55) 0%, rgba(219, 234, 254, 0.25) 45%, transparent 78%)',
              }}
            />
          )}

          {/* Act 1 Studio Logo Blur-to-Focus Reveal */}
          {introLogoOpacity > 0.01 && (
            <div
              className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
              style={{
                opacity: introLogoOpacity,
                filter: `blur(${introLogoBlur.toFixed(1)}px)`,
              }}
            >
              <div className="flex items-center gap-4 scale-125 sm:scale-150">
                <div className="p-3 rounded-2xl bg-neutral-950 shadow-lg">
                  <CountToLogo
                    theme={activeTheme}
                    size="md"
                    showWordmark={false}
                  />
                </div>
                <span className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-800">
                  CountTo
                </span>
              </div>
            </div>
          )}

          {/* Subtle Bottom-Right Studio Emblem Watermark (matches LunariaOS white studio corner) */}
          {timelineTime < 87.8 && (
            <div className="pointer-events-none fixed bottom-6 right-6 z-10 opacity-45">
              <div className="p-1.5 rounded-lg bg-neutral-900">
                <CountToLogo theme={activeTheme} size="xs" showWordmark={false} />
              </div>
            </div>
          )}

          {/* ==================== 3D MACHINED SILVER HARDWARE LAPTOP STAGE ==================== */}
          {camera.opacity > 0.01 && (
            <div
              className="relative z-10 w-full max-w-[920px] px-4 sm:px-8 flex flex-col items-center justify-center"
              style={{ perspective: '1600px' }}
            >
              <div
                className="w-full will-change-transform"
                style={{
                  opacity: camera.opacity,
                  filter:
                    camera.blurPx > 0.2
                      ? `blur(${camera.blurPx.toFixed(1)}px)`
                      : undefined,
                  transform: `translate3d(${camera.xPct}%, ${camera.yPct}%, 0) scale(${camera.scale}) rotateX(${camera.rotateX}deg) rotateY(${camera.rotateY}deg)`,
                  transformStyle: 'preserve-3d',
                }}
              >
                {/* Laptop Screen Lid */}
                <div className="relative mx-auto w-full aspect-[16/10] rounded-t-[20px] sm:rounded-t-[24px] p-[6px] sm:p-[9px] bg-gradient-to-b from-[#d8dce3] via-[#b4bac4] to-[#7d8491] shadow-[0_32px_90px_rgba(15,23,42,0.22)]">
                  <div className="relative w-full h-full rounded-[14px] sm:rounded-[17px] overflow-hidden bg-black ring-1 ring-black/60">
                    {timelineTime < 14.0 && (
                      <Act1LockscreenStage
                        t={timelineTime}
                        activeEvent={activeEvent}
                        activeTheme={activeTheme}
                        effectiveLiveTime={effectiveLiveTime}
                        isClockMode={isClockMode}
                        trClock={trClock}
                        weatherBundle={weatherBundle}
                      />
                    )}

                    {timelineTime >= 14.0 && timelineTime < 30.0 && (
                      <Act2WeatherStage
                        t={timelineTime}
                        activeTheme={activeTheme}
                        trClock={trClock}
                        weatherBundle={weatherBundle}
                        audioTime={audioTime}
                      />
                    )}

                    {timelineTime >= 30.0 && timelineTime < 46.0 && (
                      <Act3WindowsStage
                        t={timelineTime}
                        events={events}
                        activeEvent={activeEvent}
                        activeTheme={activeTheme}
                        effectiveLiveTime={effectiveLiveTime}
                        isClockMode={isClockMode}
                        stickyNote={showcaseStickyNote}
                        audioTime={audioTime}
                      />
                    )}

                    {timelineTime >= 46.0 && timelineTime < 64.0 && (
                      <Act4TralalaLyricsStage
                        t={timelineTime}
                        audioTime={audioTime}
                        lyricsResult={lyricsResult}
                        lyricsLoading={lyricsLoading}
                      />
                    )}

                    {timelineTime >= 64.0 && timelineTime < 78.0 && (
                      <Act45ThemesMontageStage
                        currentTheme={activeMontageTheme}
                        themeIndex={montageThemeIdx}
                        totalThemes={themeList.length}
                        styleForCut={styleForCut}
                        effectiveLiveTime={effectiveLiveTime}
                        isClockMode={isClockMode}
                      />
                    )}

                    {timelineTime >= 78.0 && timelineTime < 82.6 && (
                      <Act5InfoWindowStage
                        activeEvent={activeEvent}
                        activeTheme={activeTheme}
                        eventsCount={events.length}
                        themesCount={themeList.length}
                      />
                    )}
                  </div>
                </div>

                {/* Brushed Silver Machined Laptop Base Deck */}
                <div className="relative mx-auto w-[106%] -ml-[3%] h-3.5 sm:h-5 rounded-b-xl bg-gradient-to-b from-[#e5e8ee] via-[#cfd5de] to-[#9aa2af] shadow-[0_22px_50px_rgba(15,23,42,0.18)] border-t border-white/70 flex items-center justify-center">
                  <div className="w-16 sm:w-24 h-1 rounded-full bg-black/15" />
                </div>
              </div>

              {/* Clean Unboxed Theme Caption below Device during Act 4.5 Theme Burst */}
              {timelineTime >= 64.0 && timelineTime < 78.0 && (
                <div className="mt-5 text-center">
                  <p className="text-xs sm:text-sm font-medium text-neutral-500">
                    Tüm Temalar · {montageThemeIdx + 1} / {themeList.length} ·{' '}
                    <span className="font-semibold text-neutral-900">
                      {activeMontageTheme.name}
                    </span>
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ==================== ACT 5B: STUDIO WHITE WORD-BY-WORD KINETIC TYPOGRAPHY ==================== */}
          {inWhiteWords && (
            <div className="relative z-20 px-6 text-center max-w-4xl mx-auto">
              <h2
                className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-neutral-900 leading-tight"
                style={{ textWrap: 'balance' }}
              >
                <span className="inline-block transition-all duration-300 opacity-100">
                  Yeni
                </span>{' '}
                {wordStep >= 2 && (
                  <motion.span
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="inline-block"
                  >
                    zaman
                  </motion.span>
                )}{' '}
                {wordStep >= 3 && (
                  <motion.span
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="inline-block"
                  >
                    deneyimi,
                  </motion.span>
                )}{' '}
                {wordStep >= 4 && (
                  <motion.span
                    initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    transition={{ duration: 0.4 }}
                    className="inline-block text-sky-600"
                  >
                    şimdi burada.
                  </motion.span>
                )}
              </h2>
            </div>
          )}

          {/* ==================== ACT 5C: 4-POINT DIAMOND IRIS FLIP TO COSMIC INDIGO FINALE ==================== */}
          {timelineTime >= 87.8 && (
            <div
              className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#0A0826] text-white pointer-events-none"
              style={{ clipPath: irisClipPolygon }}
            >
              {/* Soft cosmic mint/indigo glow */}
              <div
                aria-hidden="true"
                className="absolute w-[420px] h-[420px] rounded-full blur-[120px] opacity-35"
                style={{
                  background:
                    'radial-gradient(circle, #5eead4 0%, #3b82f6 45%, transparent 75%)',
                }}
              />

              {/* Central Mint-Cyan 4-Point Sparkle morphing into pure CountToLogo */}
              {finaleSparkleProgress < 1 && finaleLogoOpacity < 0.85 && (
                <div
                  className="absolute flex items-center justify-center"
                  style={{
                    opacity: 1 - finaleLogoOpacity,
                    transform: `scale(${0.4 + finaleSparkleProgress * 1.1})`,
                  }}
                >
                  <svg
                    width="92"
                    height="92"
                    viewBox="0 0 100 100"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M50 4 L60 40 L96 50 L60 60 L50 96 L40 60 L4 50 L40 40 Z"
                      fill="#5EEAD4"
                    />
                  </svg>
                </div>
              )}

              {/* Final Pure CountTo Architectural Mark & Wordmark */}
              <div
                className="relative z-10 flex flex-col items-center gap-4"
                style={{
                  opacity: finaleLogoOpacity,
                  transform: `scale(${0.94 + finaleLogoOpacity * 0.14})`,
                }}
              >
                <div className="scale-[1.8] sm:scale-[2.2] my-3">
                  <CountToLogo
                    theme={THEMES.aurora}
                    size="md"
                    showWordmark={true}
                  />
                </div>
                <p className="mt-4 text-xs sm:text-sm font-medium tracking-wide text-slate-300/80">
                  Dinamik ve Minimalist Zaman Sayacı
                </p>
              </div>
            </div>
          )}

          {/* ==================== AUTO-HIDE BOTTOM SCENE SCRUBBER BAR ==================== */}
          <div
            className={`fixed bottom-5 inset-x-0 z-40 flex justify-center px-4 transition-all duration-300 ${
              controlsVisible || phase !== 'playing'
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-4 pointer-events-none'
            }`}
          >
            <div className="w-full max-w-3xl rounded-full bg-neutral-950/88 backdrop-blur-2xl border border-white/15 px-3.5 py-2 shadow-[0_18px_48px_rgba(0,0,0,0.35)] text-white flex items-center gap-3">
              <button
                type="button"
                onClick={handleTogglePlayPause}
                aria-label={phase === 'playing' ? 'Duraklat' : 'Oynat'}
                className="w-8 h-8 rounded-full bg-white text-neutral-950 flex items-center justify-center shrink-0 hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                {phase === 'playing' ? (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </button>

              {/* 6-Act Scene Timeline Scrubber */}
              <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] px-0.5">
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0">
                    {ACT_CHAPTERS.map((ch, idx) => {
                      const isActive = idx === activeChapterIdx;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => handleSeekTo(ch.time)}
                          className={`px-2 py-0.5 rounded-full whitespace-nowrap transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-white/20 text-white font-semibold'
                              : 'text-neutral-400 hover:text-white/90 hover:bg-white/10'
                          }`}
                        >
                          {ch.label}
                        </button>
                      );
                    })}
                  </div>
                  <span className="font-mono-numbers text-neutral-400 shrink-0">
                    {Math.floor(timelineTime / 60)}:
                    {String(Math.floor(timelineTime % 60)).padStart(2, '0')} /{' '}
                    {Math.floor(KEYNOTE_DURATION / 60)}:
                    {String(Math.floor(KEYNOTE_DURATION % 60)).padStart(2, '0')}
                  </span>
                </div>

                <div
                  className="relative h-2 rounded-full bg-white/15 cursor-pointer group touch-none"
                  onPointerDown={(e) => {
                    const track = e.currentTarget;
                    const seekAtClientX = (clientX: number) => {
                      const rect = track.getBoundingClientRect();
                      const ratio = clamp01(
                        (clientX - rect.left) / Math.max(1, rect.width)
                      );
                      handleSeekTo(ratio * KEYNOTE_DURATION);
                    };
                    seekAtClientX(e.clientX);
                    const onMove = (ev: PointerEvent) => seekAtClientX(ev.clientX);
                    const onUp = () => {
                      window.removeEventListener('pointermove', onMove);
                      window.removeEventListener('pointerup', onUp);
                    };
                    window.addEventListener('pointermove', onMove);
                    window.addEventListener('pointerup', onUp);
                  }}
                >
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-sky-400"
                    style={{
                      width: `${(timelineTime / KEYNOTE_DURATION) * 100}%`,
                    }}
                  />
                  {/* Act chapter notch ticks */}
                  {ACT_CHAPTERS.slice(1).map((ch) => (
                    <span
                      key={ch.id}
                      title={ch.label}
                      className="absolute top-0 bottom-0 w-[2px] bg-black/50 pointer-events-none"
                      style={{
                        left: `${(ch.time / KEYNOTE_DURATION) * 100}%`,
                      }}
                    />
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="w-3.5 h-3.5 text-neutral-300" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-white" />
                )}
              </button>

              <button
                type="button"
                onClick={cleanupAndExit}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Ana Sayfaya Dön</span>
                <span className="sm:hidden">Çık</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
