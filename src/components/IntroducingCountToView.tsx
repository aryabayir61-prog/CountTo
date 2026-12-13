import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, Volume2, VolumeX, ArrowLeft } from 'lucide-react';
import {
  CountdownEvent,
  CountdownStyle,
  ThemeId,
  TimeRemaining,
} from '../types/countdown';
import { THEMES } from '../utils/themes';
import { getTurkeyTime } from '../utils/time';
import { musicAudioEngine } from '../utils/musicAudioEngine';
import {
  fetchRealWeatherBundle,
  RealWeatherBundle,
} from '../utils/weatherService';
import { fetchTrackLyrics, LyricsResult } from '../utils/lyricsService';
import { CountToLogo } from './CountToLogo';
import {
  TRALALA_TRACK,
  KEYNOTE_SPECIAL_THEMES,
  RealHomeAct,
  RealFullscreenWeatherAct,
  RealEventsAndMusicAct,
  RealThemesShowcaseAct,
  RealFullscreenMusicAct,
  RealCountdownAndKronometreAct,
  RealDoubleChorusAct,
  RealFinaleMontageAct,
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

const KEYNOTE_DURATION = 193.5;

const ACT_CHAPTERS: { id: string; label: string; time: number }[] = [
  { id: 'home', label: 'Açılış', time: 0 },
  { id: 'weather', label: 'Tam Ekran & Hava', time: 16.69 },
  { id: 'events', label: 'Etkinlik & Müzik', time: 32.06 },
  { id: 'themes', label: '3D Temalar (40)', time: 46.2 },
  { id: 'music', label: 'CoverFlow & Sing', time: 62.84 },
  { id: 'kronometre', label: 'Kronometre', time: 110.7 },
  { id: 'chorus2', label: '2. Kısım Ritim', time: 141.2 },
  { id: 'finale', label: 'Final', time: 171.96 },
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
  const resting: CameraPose = {
    xPct: 0,
    yPct: 0,
    scale: 1.02,
    rotateX: 0,
    rotateY: 0,
    blurPx: 0,
    opacity: 1,
  };

  // 0.0s -> 1.85s: Classic Studio White hardware reveal gliding straight to center
  if (t < 1.85) {
    const p = easeOutQuart(t / 1.85);
    return {
      xPct: 0,
      yPct: lerp(3.5, 0, p),
      scale: lerp(1.16, 1.02, p),
      rotateX: lerp(15, 0, p),
      rotateY: lerp(-7, 0, p),
      blurPx: 0,
      opacity: clamp01(t / 0.35),
    };
  }

  // 1.85s -> 16.69s: Clean Şu Anki Saat + 5 style transitions on beat
  if (t < 16.69) {
    const p = easeInOutCubic((t - 1.85) / 14.84);
    return {
      xPct: 0,
      yPct: 0,
      scale: lerp(1.02, 1.055, p),
      rotateX: 0,
      rotateY: Math.sin(p * Math.PI) * 1.6,
      blurPx: 0,
      opacity: 1,
    };
  }

  // 16.69s -> 32.06s: Fullscreen & Real Weather Notifications
  if (t < 32.06) {
    const p = easeInOutCubic((t - 16.69) / 15.37);
    return {
      xPct: 0,
      yPct: 0,
      scale: lerp(1.05, 1.08, p),
      rotateX: 0,
      rotateY: Math.sin(p * Math.PI) * -1.8,
      blurPx: 0,
      opacity: 1,
    };
  }

  // 32.06s -> 46.2s: Events List -> Music Widget Pop-up
  if (t < 46.2) {
    const isPopup = t >= 39.56;
    const p = easeOutQuart(
      isPopup ? (t - 39.56) / 1.2 : (t - 32.06) / 1.2
    );
    return {
      xPct: 0,
      yPct: 0,
      scale: isPopup ? lerp(1.04, 1.07, p) : lerp(1.07, 1.04, p),
      rotateX: 0,
      rotateY: 0,
      blurPx: 0,
      opacity: 1,
    };
  }

  // 46.2s -> 50.98s: Scattered 3D theme cards locking into place
  if (t < 50.98) {
    const p = easeOutQuart((t - 46.2) / 4.78);
    return {
      xPct: 0,
      yPct: 0,
      scale: lerp(1.05, 1.02, p),
      rotateX: lerp(7, 0, p),
      rotateY: lerp(-5, 0, p),
      blurPx: 0,
      opacity: 1,
    };
  }

  // 50.98s -> 62.84s: Rapid 39-theme showcase glide (steady camera, no jarring bounce)
  if (t < 62.84) {
    const p = easeInOutCubic((t - 50.98) / 11.86);
    return {
      xPct: 0,
      yPct: 0,
      scale: 1.045 + Math.sin(p * Math.PI) * 0.008,
      rotateX: 0,
      rotateY: Math.cos(p * Math.PI * 2) * 1.2,
      blurPx: 0,
      opacity: 1,
    };
  }

  // 62.84s -> 66.40s: Smooth cinematic zoom right onto FloatingMusicWidget & cursor Fullscreen click
  if (t < 66.4) {
    const zoomIn = easeInOutCubic((t - 62.84) / 2.2);
    return {
      xPct: 0,
      yPct: lerp(0, 11.5, zoomIn),
      scale: lerp(1.03, 1.44, zoomIn),
      rotateX: 0,
      rotateY: 0,
      blurPx: 0,
      opacity: 1,
    };
  }

  // 66.40s -> 110.70s: CoverFlow sweep to Tralala -> Click -> Opens Turntable + Synced Lyrics
  if (t < 110.7) {
    const settle = easeOutQuart((t - 66.4) / 0.9);
    const sway = Math.sin(((t - 66.4) / 14.0) * Math.PI) * 1.2;
    return {
      xPct: 0,
      yPct: lerp(11.5, 0, settle),
      scale: lerp(1.24, 1.07, settle),
      rotateX: 0,
      rotateY: t < 73.2 ? 0 : sway,
      blurPx: 0,
      opacity: 1,
    };
  }

  // 110.70s -> 141.20s: Future Countdown + Kronometre Focus
  if (t < 141.2) {
    const p = easeInOutCubic((t - 110.7) / 30.5);
    return {
      xPct: 0,
      yPct: 0,
      scale: lerp(1.04, 1.075, p),
      rotateX: 0,
      rotateY: Math.sin(p * Math.PI) * -1.4,
      blurPx: 0,
      opacity: 1,
    };
  }

  // 141.20s -> 156.54s: Part 2 Double Chorus A — Smooth steady Fullscreen showcase (zero camera jump)
  if (t < 156.54) {
    const p = easeInOutCubic((t - 141.2) / 15.34);
    return {
      xPct: 0,
      yPct: 0,
      scale: lerp(1.04, 1.065, p),
      rotateX: 0,
      rotateY: Math.sin(p * Math.PI * 2) * 1.2,
      blurPx: 0,
      opacity: 1,
    };
  }

  // 156.54s -> 171.96s: Part 2 Double Chorus B — Carousel & CoverFlow Sweep
  if (t < 171.96) {
    const p = easeInOutCubic((t - 156.54) / 15.42);
    return {
      xPct: 0,
      yPct: 0,
      scale: lerp(1.04, 1.07, p),
      rotateX: Math.sin(p * Math.PI) * 1.5,
      rotateY: Math.cos(p * Math.PI * 2) * 1.6,
      blurPx: 0,
      opacity: 1,
    };
  }

  // 171.96s -> 183.49s: Finale Triple Flash (Şu Anki Saat -> Temalar -> Müzik)
  if (t < 183.49) {
    const subProgress = clamp01((t - 171.96) / 11.53);
    const phaseBeat = ((t - 171.96) % 3.84) / 3.84;
    return {
      xPct: 0,
      yPct: 0,
      scale: lerp(1.045, 1.085, subProgress) + Math.sin(phaseBeat * Math.PI) * 0.014,
      rotateX: 0,
      rotateY: 0,
      blurPx: 0,
      opacity: 1,
    };
  }

  // 183.49s -> 184.95s: Clean zoom-out into luminous Studio White for Finale Typography
  if (t < 184.95) {
    const zoomOut = easeInOutCubic((t - 183.49) / 1.46);
    return {
      xPct: 0,
      yPct: lerp(0, -6, zoomOut),
      scale: lerp(1.08, 0.36, zoomOut),
      rotateX: 0,
      rotateY: 0,
      blurPx: zoomOut * 5,
      opacity: 1 - zoomOut,
    };
  }

  return {
    ...resting,
    scale: 0.36,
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
  const [cleanRecordMode, setCleanRecordMode] = useState<boolean>(false);

  const [weatherBundle, setWeatherBundle] = useState<RealWeatherBundle | null>(
    null
  );
  const [lyricsResult, setLyricsResult] = useState<LyricsResult | null>(null);
  const [trClock, setTrClock] = useState(() => getTurkeyTime());

  const timelineRef = useRef<number>(0);
  const phaseRef = useRef<KeynotePhase>('curtain');
  const hideControlsTimerRef = useRef<number | null>(null);
  const autoExitTimerRef = useRef<number | null>(null);
  const hasTriggeredCloseRef = useRef<boolean>(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const themeList = useMemo(
    () => [...KEYNOTE_SPECIAL_THEMES, ...Object.values(THEMES)],
    []
  );
  const activeTheme = useMemo(
    () => THEMES[activeEvent.theme] || THEMES.aurora,
    [activeEvent.theme]
  );

  // Canonical Şu Anki Saat event so live clock displays NEVER include Days (GÜN)
  const clockEvent = useMemo<CountdownEvent>(
    () => ({
      ...activeEvent,
      id: 'preset-current-time',
      title: 'Şu Anki Saat',
      notes: undefined,
      showMilliseconds: false,
    }),
    [activeEvent]
  );

  // Pre-warm real Open-Meteo weather, real Tralala /api/lyrics, and album art
  useEffect(() => {
    const controller = new AbortController();

    fetchRealWeatherBundle()
      .then((bundle) => {
        if (!controller.signal.aborted && bundle) {
          setWeatherBundle(bundle);
        }
      })
      .catch(() => {});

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
        }
      })
      .catch(() => {});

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

  // Live Turkey Time ticker (hours, minutes, seconds — NO days!)
  useEffect(() => {
    const updateClock = () => {
      setTrClock(getTurkeyTime());
    };
    updateClock();
    const id = window.setInterval(updateClock, 250);
    return () => window.clearInterval(id);
  }, []);

  // IMPORTANT: isPast: true ensures CountdownDisplay enters live Şu Anki Saat clock mode (no Days)
  const clockTime = useMemo<TimeRemaining>(
    () => ({
      days: 0,
      hours: trClock.hours,
      minutes: trClock.minutes,
      seconds: trClock.seconds,
      milliseconds: trClock.milliseconds,
      totalMs: 0,
      isPast: true,
      progressPercent: 100,
    }),
    [trClock.hours, trClock.minutes, trClock.seconds, trClock.milliseconds]
  );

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

  useEffect(() => {
    return () => {
      if (autoExitTimerRef.current) {
        window.clearTimeout(autoExitTimerRef.current);
      }
      if (!hasTriggeredCloseRef.current) {
        try {
          musicAudioEngine.pause();
          musicAudioEngine.setMuted(false);
        } catch {
          // Ignore
        }
      }
    };
  }, []);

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

  // Master rAF clock locked tightly with musicAudioEngine Tralala waveform
  useEffect(() => {
    if (phase !== 'playing') return;
    let rafId = 0;
    let lastPerf = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastPerf) / 1000));
      lastPerf = now;

      let nextT = timelineRef.current + dt;

      if (
        musicAudioEngine.currentTrack?.id === TRALALA_TRACK.id &&
        musicAudioEngine.isPlaying
      ) {
        const audioSec = musicAudioEngine.getPreciseCurrentTime();
        if (audioSec > 0.35 && audioSec < KEYNOTE_DURATION - 0.5) {
          const drift = audioSec - nextT;
          if (Math.abs(drift) > 0.16) {
            nextT += drift * 0.38;
          }
        }
      }

      if (nextT >= KEYNOTE_DURATION) {
        timelineRef.current = KEYNOTE_DURATION;
        setTimelineTime(KEYNOTE_DURATION);
        setPhase('ended');
        autoExitTimerRef.current = window.setTimeout(() => {
          cleanupAndExit();
        }, 1500);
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cleanupAndExit();
      } else if (e.key === ' ' && phaseRef.current !== 'curtain') {
        e.preventDefault();
        handleTogglePlayPause();
      } else if ((e.key === 'h' || e.key === 'H') && phaseRef.current !== 'curtain') {
        e.preventDefault();
        setCleanRecordMode((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cleanupAndExit, handleTogglePlayPause]);

  const camera = computeCameraPose(timelineTime);

  // Act 4B Rapid Theme Cuts across ALL 33 pure CountTo themes (50.98s -> 62.84s = 11.86s)
  const montageDuration = 62.84 - 50.98;
  const montageProgress = clamp01((timelineTime - 50.98) / montageDuration);
  const montageThemeIdx = Math.min(
    themeList.length - 1,
    Math.floor(montageProgress * themeList.length)
  );
  const activeMontageTheme = themeList[montageThemeIdx] || activeTheme;
  const styleForCut = STYLE_CYCLE[montageThemeIdx % STYLE_CYCLE.length];

  // Finale Studio White Typography: "Yeni nesil zaman deneyimi." (184.0s -> 189.2s)
  const inWhiteWords = timelineTime >= 184.0 && timelineTime < 189.6;
  const wordStep =
    timelineTime < 184.7
      ? 1
      : timelineTime < 185.4
        ? 2
        : timelineTime < 186.15
          ? 3
          : 4;

  // 4-Point Diamond Star Iris Flip into Cosmic Indigo Finale (188.6s -> 193.5s)
  const irisProgress = easeInOutCubic((timelineTime - 188.6) / 1.45);
  const irisRadiusPct = irisProgress * 145;
  const starArmPct = irisRadiusPct * 0.24;
  const irisClipPolygon =
    timelineTime >= 188.6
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

  const finaleSparkleProgress = clamp01((timelineTime - 189.45) / 1.0);
  const finaleLogoOpacity = clamp01((timelineTime - 190.25) / 0.85);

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
      {/* ==================== START CURTAIN ==================== */}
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
              Tralala ritmiyle, gerçek CountTo ekranları ve tüm temalarla tam ekran tanıtım.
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
          {/* Subtle lower sky-blue horizon mist during finale typography */}
          {timelineTime >= 183.4 && timelineTime < 190.2 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] transition-opacity duration-500"
              style={{
                background:
                  'radial-gradient(ellipse 90% 80% at 50% 105%, rgba(147, 197, 253, 0.55) 0%, rgba(219, 234, 254, 0.25) 45%, transparent 78%)',
              }}
            />
          )}

          {/* Subtle Bottom-Right Studio Emblem Watermark */}
          {!cleanRecordMode && timelineTime < 188.6 && (
            <div className="pointer-events-none fixed bottom-6 right-6 z-10 opacity-45">
              <div className="p-1.5 rounded-lg bg-neutral-900">
                <CountToLogo theme={activeTheme} size="xs" showWordmark={false} />
              </div>
            </div>
          )}

          {/* ==================== 3D MACHINED SILVER HARDWARE LAPTOP STAGE ==================== */}
          {camera.opacity > 0.01 && (
            <div
              className="relative z-10 w-full max-w-[960px] px-4 sm:px-8 flex flex-col items-center justify-center"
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
                {/* Laptop Screen Lid (16:10 housing a genuine 1280x800 CountTo desktop) */}
                <div className="relative mx-auto w-full aspect-[16/10] rounded-t-[20px] sm:rounded-t-[24px] p-[6px] sm:p-[9px] bg-gradient-to-b from-[#d8dce3] via-[#b4bac4] to-[#7d8491] shadow-[0_32px_90px_rgba(15,23,42,0.22)]">
                  <div className="relative w-full h-full rounded-[14px] sm:rounded-[17px] overflow-hidden bg-neutral-950 ring-1 ring-black/60">
                    {timelineTime < 16.69 && (
                      <RealHomeAct
                        t={timelineTime}
                        clockEvent={clockEvent}
                        activeTheme={activeTheme}
                        clockTime={clockTime}
                      />
                    )}

                    {timelineTime >= 16.69 && timelineTime < 32.06 && (
                      <RealFullscreenWeatherAct
                        t={timelineTime}
                        clockEvent={clockEvent}
                        activeTheme={activeTheme}
                        clockTime={clockTime}
                        trClock={trClock}
                        weatherBundle={weatherBundle}
                      />
                    )}

                    {timelineTime >= 32.06 && timelineTime < 46.2 && (
                      <RealEventsAndMusicAct
                        t={timelineTime}
                        events={events}
                        clockEvent={clockEvent}
                        activeTheme={activeTheme}
                        clockTime={clockTime}
                      />
                    )}

                    {timelineTime >= 46.2 && timelineTime < 62.84 && (
                      <RealThemesShowcaseAct
                        t={timelineTime}
                        clockEvent={clockEvent}
                        activeTheme={activeTheme}
                        montageTheme={activeMontageTheme}
                        montageThemeIdx={montageThemeIdx}
                        totalThemes={themeList.length}
                        styleForCut={styleForCut}
                        clockTime={clockTime}
                      />
                    )}

                    {timelineTime >= 62.84 && timelineTime < 110.7 && (
                      <RealFullscreenMusicAct
                        t={timelineTime}
                        audioTime={audioTime}
                        lyricsResult={lyricsResult}
                        clockEvent={clockEvent}
                        activeTheme={activeTheme}
                        clockTime={clockTime}
                      />
                    )}

                    {timelineTime >= 110.7 && timelineTime < 141.2 && (
                      <RealCountdownAndKronometreAct
                        t={timelineTime}
                        events={events}
                      />
                    )}

                    {timelineTime >= 141.2 && timelineTime < 171.96 && (
                      <RealDoubleChorusAct
                        t={timelineTime}
                        clockEvent={clockEvent}
                        clockTime={clockTime}
                        audioTime={audioTime}
                        lyricsResult={lyricsResult}
                      />
                    )}

                    {timelineTime >= 171.96 && timelineTime < 184.95 && (
                      <RealFinaleMontageAct
                        t={timelineTime}
                        clockEvent={clockEvent}
                        clockTime={clockTime}
                        audioTime={audioTime}
                        lyricsResult={lyricsResult}
                      />
                    )}
                  </div>
                </div>

                {/* Brushed Silver Machined Laptop Base Deck */}
                <div className="relative mx-auto w-[106%] -ml-[3%] h-3.5 sm:h-5 rounded-b-xl bg-gradient-to-b from-[#e5e8ee] via-[#cfd5de] to-[#9aa2af] shadow-[0_22px_50px_rgba(15,23,42,0.18)] border-t border-white/70 flex items-center justify-center">
                  <div className="w-16 sm:w-24 h-1 rounded-full bg-black/15" />
                </div>
              </div>
            </div>
          )}

          {/* ==================== FINALE KINETIC TYPOGRAPHY: "Yeni nesil zaman deneyimi." ==================== */}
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
                    transition={{ duration: 0.3 }}
                    className="inline-block"
                  >
                    nesil
                  </motion.span>
                )}{' '}
                {wordStep >= 3 && (
                  <motion.span
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="inline-block"
                  >
                    zaman
                  </motion.span>
                )}{' '}
                {wordStep >= 4 && (
                  <motion.span
                    initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    transition={{ duration: 0.4 }}
                    className="inline-block text-sky-600"
                  >
                    deneyimi.
                  </motion.span>
                )}
              </h2>
            </div>
          )}

          {/* ==================== 4-POINT DIAMOND IRIS FLIP TO COSMIC INDIGO FINALE ==================== */}
          {timelineTime >= 188.6 && (
            <div
              className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#0A0826] text-white pointer-events-none"
              style={{ clipPath: irisClipPolygon }}
            >
              <div
                aria-hidden="true"
                className="absolute w-[420px] h-[420px] rounded-full blur-[120px] opacity-35"
                style={{
                  background:
                    'radial-gradient(circle, #5eead4 0%, #3b82f6 45%, transparent 75%)',
                }}
              />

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
              !cleanRecordMode && (controlsVisible || phase !== 'playing')
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-4 pointer-events-none'
            }`}
          >
            <div className="w-full max-w-4xl rounded-full bg-neutral-950/88 backdrop-blur-2xl border border-white/15 px-3.5 py-2 shadow-[0_18px_48px_rgba(0,0,0,0.35)] text-white flex items-center gap-3">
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
