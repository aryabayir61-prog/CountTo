import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CountdownEvent, CountdownStyle, ThemeId, TimeRemaining } from './types/countdown';
import { THEMES } from './utils/themes';
import { calculateTimeRemaining, getDefaultPresets, getTurkeyTime } from './utils/time';
import { 
  playTickSound, 
  playCelebrationChime, 
  playCompletionSound,
  playThemeSound,
  playHoverClickSound,
  startAmbientMusic,
  stopAmbientMusic,
  playWeatherNotificationSound,
  playWeatherExitSound,
  playHourlyChimeSound,
  playArcadeExplosionSound,
  silenceAllWebAudio
} from './utils/audio';
import { fireCelebrationConfetti } from './utils/confetti';
import { AmbientBackground } from './components/AmbientBackground';
import { TopNav } from './components/TopNav';
import { CountdownDisplay } from './components/CountdownDisplay';
import { CountdownList } from './components/CountdownList';
import { ThemesView } from './components/ThemesView';
import { PanicButton } from './components/PanicButton';
import { CountdownModal } from './components/CountdownModal';
import { ShareModal } from './components/ShareModal';
import { TheBestExperienceView } from './components/TheBestExperienceView';
import { WeatherDevBlogView } from './components/WeatherDevBlogView';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import { FullscreenWeatherToast } from './components/FullscreenWeatherToast';
import { StickyNotesLayer } from './components/StickyNotesLayer';
import { IntroducingCountToView } from './components/IntroducingCountToView';
import { WiiUMenuOverlay } from './components/wiiu/WiiUMenuOverlay';
import { preloadYouTubeIframeApi } from './components/wiiu/WiiUAudioPlayer';
import { TutorialThumbnailModal } from './components/TutorialThumbnailModal';
import { NewYearSnowOverlay } from './components/NewYearSnowOverlay';
import { BackgroundWarmupEngine } from './components/BackgroundWarmupEngine';
import { getRealUserCoordinates, fetchRealWeather, RealWeatherNotification } from './utils/weatherService';
import { musicAudioEngine } from './utils/musicAudioEngine';
import { musicPipService } from './utils/musicPipService';
import {
  useMultitaskingSwipe,
  MULTITASKING_VIEW_ORDER,
  MultitaskingView,
} from './hooks/useMultitaskingSwipe';
import { NoteIntelligenceCommand, foldTurkish } from './utils/noteIntelligence';
import { extractAlbumColors } from './utils/colorExtractor';
import { SongTrack } from './utils/trackConstants';

const STORAGE_KEY = 'contto_saved_events_v1';
const SOUND_KEY = 'contto_sound_enabled';

const isBestExperiencePage = () => {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  const search = window.location.search.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return (
    path === '/thebestexperience' ||
    path === '/thebestexperience/' ||
    path.endsWith('/thebestexperience') ||
    path.endsWith('/thebestexperience/') ||
    search.includes('thebestexperience') ||
    hash.includes('thebestexperience')
  );
};

const isWeatherDevBlogPage = () => {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  const search = window.location.search.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return (
    path === '/weathernotifications' ||
    path === '/weathernotifications/' ||
    path.endsWith('/weathernotifications') ||
    path.endsWith('/weathernotifications/') ||
    path.includes('weathernotifications') ||
    search.includes('weathernotifications') ||
    hash.includes('weathernotifications')
  );
};

export default function App() {
  // Check if user is navigating to special routes
  const [isBestExperience, setIsBestExperience] = useState<boolean>(isBestExperiencePage);
  const [isWeatherDevBlog, setIsWeatherDevBlog] = useState<boolean>(isWeatherDevBlogPage);
  const [isIntroducingOpen, setIsIntroducingOpen] = useState<boolean>(false);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.style.overflow = isIntroducingOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isIntroducingOpen]);

  useEffect(() => {
    const handlePopState = () => {
      setIsBestExperience(isBestExperiencePage());
      setIsWeatherDevBlog(isWeatherDevBlogPage());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  if (isWeatherDevBlog) {
    return <WeatherDevBlogView />;
  }

  if (isBestExperience) {
    return <TheBestExperienceView />;
  }
  // Load events from LocalStorage or URL parameters or default presets
  const [events, setEvents] = useState<CountdownEvent[]>(() => {
    // 1. Check if URL contains shared parameters
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlTitle = params.get('title');
      const urlTarget = params.get('target');
      if (urlTitle && urlTarget) {
        const rawTheme = params.get('theme') as ThemeId | null;
        const safeTheme: ThemeId = rawTheme && rawTheme in THEMES ? rawTheme : 'aurora';
        const sharedEvent: CountdownEvent = {
          id: `shared-${Date.now()}`,
          title: urlTitle,
          targetDate: urlTarget,
          createdAt: new Date().toISOString(),
          style: (params.get('style') as CountdownStyle) || 'countTo',
          theme: safeTheme,
          notes: params.get('notes') || undefined,
          category: 'genel',
          showMilliseconds: false,
        };
        return [sharedEvent, ...getDefaultPresets()];
      }

      // 2. Check localStorage
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as CountdownEvent[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            let loaded: CountdownEvent[] = parsed.map((e) => {
              const sanitizedStyle =
                e.id === 'preset-new-year' && e.style === 'flip'
                  ? ('countTo' as const)
                  : e.style;
              const sanitizedTheme: ThemeId =
                e.theme && e.theme in THEMES ? e.theme : 'aurora';
              return { ...e, style: sanitizedStyle, theme: sanitizedTheme };
            });
            if (!loaded.some((e) => e.id === 'preset-current-time')) {
              const currentTimePreset = getDefaultPresets().find((p) => p.id === 'preset-current-time');
              if (currentTimePreset) {
                loaded = [currentTimePreset, ...loaded];
              }
            }
            return loaded;
          }
        }
      } catch {
        // Ignore JSON parse errors
      }
    }

    // 3. Fallback to rich starter presets
    return getDefaultPresets();
  });

  const [activeEventId, setActiveEventId] = useState<string>(() => {
    const clockPreset = events.find((e) => e.id === 'preset-current-time');
    return clockPreset ? clockPreset.id : (events[0]?.id || 'preset-current-time');
  });

  const [activeView, setActiveView] = useState<MultitaskingView>('display');
  const [navDirection, setNavDirection] = useState<1 | -1>(1);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(SOUND_KEY) === 'true';
    }
    return false;
  });

  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingEvent, setEditingEvent] = useState<CountdownEvent | null>(null);
  const [sharingEvent, setSharingEvent] = useState<CountdownEvent | null>(null);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState<boolean>(false);
  const [weatherNotification, setWeatherNotification] = useState<RealWeatherNotification | null>(null);
  const lastWeatherShowRef = useRef<number>(0);
  const [isVertical, setIsVertical] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('countto_orientation_vertical') === 'true';
    }
    return false;
  });
  const [isFocusMode, setIsFocusMode] = useState<boolean>(false);
  const [logoBurstOrigin, setLogoBurstOrigin] = useState<{ x: number; y: number } | null>(null);
  const [isArcadeOpen, setIsArcadeOpen] = useState<boolean>(false);
  const [isTutorialThumbOpen, setIsTutorialThumbOpen] = useState<boolean>(false);
  const [panicSweepKey, setPanicSweepKey] = useState<number>(0);
  const arcadeBurstTimerRef = useRef<number | null>(null);
  const panicSweepTimerRef = useRef<number | null>(null);

  const navigateToView = useCallback(
    (nextView: MultitaskingView, explicitDir?: 1 | -1) => {
      setActiveView((prevView) => {
        if (prevView === nextView) return prevView;
        const prevIdx = MULTITASKING_VIEW_ORDER.indexOf(prevView);
        const nextIdx = MULTITASKING_VIEW_ORDER.indexOf(nextView);
        setNavDirection(explicitDir ?? (nextIdx >= prevIdx ? 1 : -1));
        return nextView;
      });
    },
    []
  );

  const { dragOffsetX } = useMultitaskingSwipe({
    activeView,
    disabled:
      isFullscreen ||
      isModalOpen ||
      Boolean(sharingEvent) ||
      isShortcutsOpen ||
      isArcadeOpen ||
      isTutorialThumbOpen ||
      isIntroducingOpen,
    onNavigateView: (nextView, direction) => {
      navigateToView(nextView, direction);
      playHoverClickSound(0.045);
    },
  });

  type IntroStage = 'navbar' | 'clock' | 'controls' | 'ready';
  const [introStage, setIntroStage] = useState<IntroStage>(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return 'ready';
    }
    return 'navbar';
  });

  useEffect(() => {
    if (introStage === 'ready') return;
    const t1 = window.setTimeout(() => setIntroStage('clock'), 560);
    const t2 = window.setTimeout(() => setIntroStage('controls'), 1100);
    const t3 = window.setTimeout(() => setIntroStage('ready'), 2050);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (arcadeBurstTimerRef.current) {
        window.clearTimeout(arcadeBurstTimerRef.current);
      }
      if (panicSweepTimerRef.current) {
        window.clearTimeout(panicSweepTimerRef.current);
      }
    };
  }, []);

  const handleTriggerLogoEasterEgg = useCallback((origin: { x: number; y: number }) => {
    if (arcadeBurstTimerRef.current) {
      window.clearTimeout(arcadeBurstTimerRef.current);
    }
    preloadYouTubeIframeApi();
    setLogoBurstOrigin(origin);
    playArcadeExplosionSound(0.24);
    // Open synchronously inside user gesture so Bootup YouTube audio starts immediately
    setIsArcadeOpen(true);
    arcadeBurstTimerRef.current = window.setTimeout(() => {
      fireCelebrationConfetti();
      setLogoBurstOrigin(null);
    }, 340);
  }, []);

  const [kronometreSignal, setKronometreSignal] = useState<{
    active: boolean;
    noteId: string | null;
    presetMs: number;
    label?: string;
    nonce: number;
  }>({ active: false, noteId: null, presetMs: 0, nonce: 0 });

  // Listen to hidden sticky note commands (e.g., /kronometre)
  useEffect(() => {
    const onKronometreCommand = (e: Event) => {
      const detail = (e as CustomEvent<{
        action: 'activate' | 'deactivate-if-note';
        noteId: string;
        presetMs?: number;
        label?: string;
      }>).detail;
      if (!detail) return;

      if (detail.action === 'activate') {
        navigateToView('display');
        const hasClockPreset = events.some((ev) => ev.id === 'preset-current-time');
        if (hasClockPreset) {
          setActiveEventId('preset-current-time');
        }
        setKronometreSignal((prev) => ({
          active: true,
          noteId: detail.noteId,
          presetMs: Math.max(0, detail.presetMs || 0),
          label: detail.label,
          nonce: prev.nonce + 1,
        }));
      } else if (detail.action === 'deactivate-if-note') {
        setKronometreSignal((prev) => {
          if (prev.active && prev.noteId === detail.noteId) {
            return { ...prev, active: false, noteId: null };
          }
          return prev;
        });
      }
    };

    window.addEventListener('countto-kronometre-command', onKronometreCommand);
    return () => window.removeEventListener('countto-kronometre-command', onKronometreCommand);
  }, [events]);

  // Listen to hidden /counttotutorialvidkapakfoto sticky note command
  useEffect(() => {
    const onTutorialThumbCommand = (e: Event) => {
      const detail = (e as CustomEvent<{ action?: string }>).detail;
      if (!detail || detail.action === 'open') {
        setIsTutorialThumbOpen(true);
      }
    };
    window.addEventListener('countto-tutorial-thumbnail-command', onTutorialThumbCommand);
    return () =>
      window.removeEventListener('countto-tutorial-thumbnail-command', onTutorialThumbCommand);
  }, []);

  // Request real location permission and preload YT IFrame API on startup
  useEffect(() => {
    getRealUserCoordinates();
    preloadYouTubeIframeApi();
  }, []);

  const handleToggleVertical = useCallback(() => {
    setIsVertical((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('countto_orientation_vertical', String(next));
      }
      return next;
    });
    playHoverClickSound(0.09);
  }, []);

  // Active event object
  const activeEvent = useMemo(() => {
    return events.find((e) => e.id === activeEventId) || events[0] || getDefaultPresets()[0];
  }, [events, activeEventId]);

  const currentTheme = THEMES[activeEvent.theme] || THEMES.aurora;

  // Real-time time remaining state
  const [timeRemaining, setTimeRemaining] = useState<TimeRemaining>(() =>
    calculateTimeRemaining(activeEvent.targetDate, activeEvent.createdAt)
  );

  const prevSecondsRef = useRef<number>(timeRemaining.seconds);
  const prevHourRef = useRef<number>(-1);
  const hasCelebratedRef = useRef<boolean>(timeRemaining.isPast);

  // Persistent storage sync
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
    } catch {
      // Storage quota or private browsing
    }
  }, [events]);

  useEffect(() => {
    try {
      localStorage.setItem(SOUND_KEY, String(soundEnabled));
    } catch {
      // Ignore
    }
  }, [soundEnabled]);

  // Ambient infinite music state (persisted)
  const [ambientEnabled, setAmbientEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('contto_ambient_music_enabled') === 'true';
  });

  useEffect(() => {
    try {
      localStorage.setItem('contto_ambient_music_enabled', String(ambientEnabled));
    } catch {
      // Ignore
    }
  }, [ambientEnabled]);

  // Infinite ambient sound lifecycle (muted/stopped while any video theme is active)
  const hasVideoTheme = Boolean(currentTheme.videoBackground);

  useEffect(() => {
    if (ambientEnabled && !hasVideoTheme) {
      startAmbientMusic(activeEvent.theme);
    } else {
      stopAmbientMusic();
    }
  }, [ambientEnabled, activeEvent.theme, hasVideoTheme]);

  // Disable and pause CountTo music playback whenever a video theme is active
  useEffect(() => {
    if (hasVideoTheme) {
      musicAudioEngine.pause();
      musicPipService.exitPictureInPicture();
    }
  }, [hasVideoTheme]);

  // Fullscreen event listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const lastNotifiedMessageRef = useRef<string>('');

  // Continuous real-time weather monitoring & proactive forecast alerts in fullscreen
  useEffect(() => {
    let isCancelled = false;

    const checkWeatherAlerts = async (isInitial = false) => {
      if (isCancelled || !isFullscreen) return;

      const weather = await fetchRealWeather(isInitial);
      if (!weather || isCancelled) return;

      const now = Date.now();
      const isNewCondition = weather.message !== lastNotifiedMessageRef.current;
      const cooldownPassed = now - lastWeatherShowRef.current > 4 * 60 * 1000;
      const spacingPassed = now - lastWeatherShowRef.current > 2 * 60 * 1000;

      // Proactive alert on initial entry or when genuine condition transition is predicted
      if ((isInitial && cooldownPassed) || (isNewCondition && spacingPassed)) {
        lastWeatherShowRef.current = now;
        lastNotifiedMessageRef.current = weather.message;
        setWeatherNotification(weather);
        playWeatherNotificationSound(activeEvent.theme);

        setTimeout(() => {
          if (!isCancelled) {
            playWeatherExitSound(activeEvent.theme);
            setWeatherNotification(null);
          }
        }, 7500);
      }
    };

    if (isFullscreen) {
      const initialTimer = setTimeout(() => {
        checkWeatherAlerts(true);
      }, 3200);

      // Periodically check every 2.5 minutes in real-time
      const monitorInterval = setInterval(() => {
        checkWeatherAlerts(false);
      }, 2.5 * 60 * 1000);

      return () => {
        isCancelled = true;
        clearTimeout(initialTimer);
        clearInterval(monitorInterval);
      };
    } else {
      setWeatherNotification(null);
    }
  }, [isFullscreen, activeEvent.theme, soundEnabled]);

  // Real-time ticker effect
  useEffect(() => {
    // Reset celebration state if target date changed
    hasCelebratedRef.current = calculateTimeRemaining(activeEvent.targetDate, activeEvent.createdAt).isPast;

    const intervalTime = activeEvent.showMilliseconds ? 40 : 250;

    const timer = setInterval(() => {
      const updated = calculateTimeRemaining(activeEvent.targetDate, activeEvent.createdAt);
      setTimeRemaining(updated);

      if (updated.isPast) {
        // Turkey Time (Europe/Istanbul UTC+3) is actively displayed
        const tr = getTurkeyTime();

        // 1. Clock tick sound on every second (skip when Kronometre handles ticks)
        if (soundEnabled && !kronometreSignal.active && tr.seconds !== prevSecondsRef.current) {
          playTickSound(0.06);

          // 2. Majestic hourly chime at top of the hour (00:00)
          if (tr.minutes === 0 && tr.seconds === 0 && tr.hours !== prevHourRef.current) {
            playHourlyChimeSound(tr.hours, activeEvent.theme, 0.24);
            prevHourRef.current = tr.hours;
          }
        }

        if (tr.minutes !== 0) {
          prevHourRef.current = -1;
        }

        prevSecondsRef.current = tr.seconds;
      } else {
        // Active countdown is ticking
        if (soundEnabled && !kronometreSignal.active && updated.seconds !== prevSecondsRef.current) {
          playTickSound(0.06);
        }
        prevSecondsRef.current = updated.seconds;

        // Celebrate arrival
        if (updated.isPast && !hasCelebratedRef.current) {
          hasCelebratedRef.current = true;
          fireCelebrationConfetti();
          if (soundEnabled) {
            if (activeEvent.completionSound) {
              playCompletionSound(activeEvent.completionSound, 0.25);
            } else {
              playCelebrationChime(0.2);
            }
          }
        }
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, [activeEvent, soundEnabled, kronometreSignal.active]);

  // Handlers
  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        playTickSound(0.08);
      }
      return next;
    });
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen not supported or blocked
    }
  };

  const handleChangeStyle = (newStyle: CountdownStyle) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === activeEvent.id ? { ...e, style: newStyle } : e))
    );
  };

  const handleToggleMilliseconds = () => {
    setEvents((prev) =>
      prev.map((e) =>
        e.id === activeEvent.id ? { ...e, showMilliseconds: !e.showMilliseconds } : e
      )
    );
  };

  const handleSelectTheme = (newTheme: ThemeId) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === activeEvent.id ? { ...e, theme: newTheme } : e))
    );
    if (!THEMES[newTheme]?.videoBackground) {
      playThemeSound(newTheme);
    }
  };

  const handleSaveEvent = (data: Partial<CountdownEvent>) => {
    if (data.id) {
      // Update existing
      setEvents((prev) =>
        prev.map((e) => (e.id === data.id ? ({ ...e, ...data } as CountdownEvent) : e))
      );
    } else {
      // Create new
      const newEvent: CountdownEvent = {
        id: `ev-${Date.now()}`,
        title: data.title || 'Yeni Geri Sayım',
        targetDate: data.targetDate || new Date().toISOString(),
        createdAt: new Date().toISOString(),
        style: data.style || 'countTo',
        theme: data.theme || 'aurora',
        notes: data.notes,
        category: data.category || 'genel',
        showMilliseconds: data.showMilliseconds || false,
      };
      setEvents((prev) => [newEvent, ...prev]);
      setActiveEventId(newEvent.id);
      navigateToView('display');
    }
    setEditingEvent(null);
  };

  const handleDeleteEvent = (id: string) => {
    setEvents((prev) => {
      const remaining = prev.filter((e) => e.id !== id);
      if (remaining.length === 0) {
        const fallback = getDefaultPresets();
        setActiveEventId(fallback[0].id);
        return fallback;
      }
      if (activeEventId === id) {
        setActiveEventId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleCelebrateAgain = () => {
    fireCelebrationConfetti();
    if (activeEvent.completionSound) {
      playCompletionSound(activeEvent.completionSound, 0.25);
    } else {
      playCelebrationChime(0.25);
    }
  };

  // NoteIntelligence By CountTo: execute deterministic single or chained sticky-note commands without extra UI
  const noteIntelHandlerRef = useRef<(commands: NoteIntelligenceCommand[]) => void>(() => {});
  noteIntelHandlerRef.current = (commands: NoteIntelligenceCommand[]) => {
    let targetEventId = activeEvent.id;
    let currentThemeForTarget = activeEvent.theme;
    const soundTurnedOffInBatch = commands.some(
      (c) => c.type === 'sound' && c.enabled === false
    );
    const playsMusicInBatch = commands.some(
      (c) =>
        c.type === 'music' &&
        (c.operation === 'play_track' || c.operation === 'play_query' || c.operation === 'resume')
    );
    const suppressExtraChime = soundTurnedOffInBatch || playsMusicInBatch;

    for (const cmd of commands) {
      switch (cmd.type) {
        case 'kronometre': {
          if (cmd.stop) {
            setKronometreSignal((prev) => ({ ...prev, active: false, noteId: null }));
            break;
          }
          navigateToView('display');
          if (events.some((ev) => ev.id === 'preset-current-time')) {
            setActiveEventId('preset-current-time');
            targetEventId = 'preset-current-time';
          }
          setKronometreSignal((prev) => ({
            active: true,
            noteId: 'note-intelligence',
            presetMs: Math.max(0, cmd.presetMs || 0),
            label: cmd.label,
            nonce: prev.nonce + 1,
          }));
          break;
        }

        case 'theme': {
          const themeKeys = Object.keys(THEMES) as ThemeId[];
          if (themeKeys.length === 0) break;
          let nextThemeId: ThemeId = currentThemeForTarget;
          if (cmd.themeId && THEMES[cmd.themeId]) {
            nextThemeId = cmd.themeId;
          } else if (cmd.direction === 'next') {
            const idx = themeKeys.indexOf(currentThemeForTarget);
            nextThemeId = themeKeys[(idx + 1) % themeKeys.length];
          } else if (cmd.direction === 'prev') {
            const idx = themeKeys.indexOf(currentThemeForTarget);
            nextThemeId = themeKeys[(idx - 1 + themeKeys.length) % themeKeys.length];
          } else if (cmd.direction === 'random') {
            const pool = themeKeys.filter((k) => k !== currentThemeForTarget);
            nextThemeId = pool[Math.floor(Math.random() * pool.length)] || themeKeys[0];
          }
          currentThemeForTarget = nextThemeId;
          const applyingEventId = targetEventId;
          setEvents((prev) =>
            prev.map((e) => (e.id === applyingEventId ? { ...e, theme: nextThemeId } : e))
          );
          if (!suppressExtraChime && !THEMES[nextThemeId]?.videoBackground) {
            playThemeSound(nextThemeId);
          }
          break;
        }

        case 'create_event': {
          const chosenTheme =
            cmd.themeId && THEMES[cmd.themeId] ? cmd.themeId : currentThemeForTarget || 'aurora';
          const newEvent: CountdownEvent = {
            id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            title: cmd.title || 'Yeni Etkinlik',
            targetDate: cmd.targetDate,
            createdAt: new Date().toISOString(),
            style: cmd.style || activeEvent.style || 'countTo',
            theme: chosenTheme,
            category: 'genel',
            showMilliseconds: false,
          };
          targetEventId = newEvent.id;
          currentThemeForTarget = chosenTheme;
          setEvents((prev) => [newEvent, ...prev]);
          setActiveEventId(newEvent.id);
          navigateToView('display');
          if (!suppressExtraChime) {
            if (cmd.themeId && THEMES[cmd.themeId]) {
              playThemeSound(cmd.themeId);
            } else {
              playHoverClickSound(0.09);
            }
          }
          break;
        }

        case 'select_event': {
          const q = foldTurkish(cmd.query).trim();
          if (!q) break;
          const found = events.find((ev) => foldTurkish(ev.title).includes(q));
          if (found) {
            targetEventId = found.id;
            currentThemeForTarget = found.theme;
            setActiveEventId(found.id);
            navigateToView('display');
            if (!suppressExtraChime) playHoverClickSound(0.09);
          }
          break;
        }

        case 'rename_event': {
          if (!cmd.title) break;
          const applyingEventId = targetEventId;
          setEvents((prev) =>
            prev.map((ev) => (ev.id === applyingEventId ? { ...ev, title: cmd.title } : ev))
          );
          break;
        }

        case 'delete_active_event': {
          handleDeleteEvent(targetEventId);
          break;
        }

        case 'style': {
          navigateToView('display');
          const applyingEventId = targetEventId;
          setEvents((prev) =>
            prev.map((e) => (e.id === applyingEventId ? { ...e, style: cmd.style } : e))
          );
          if (!suppressExtraChime) playHoverClickSound(0.09);
          break;
        }

        case 'navigate': {
          navigateToView(cmd.view);
          if (!suppressExtraChime) playHoverClickSound(0.08);
          break;
        }

        case 'fullscreen': {
          if (cmd.enabled === 'toggle') {
            handleToggleFullscreen();
          } else if (cmd.enabled) {
            if (!document.fullscreenElement) {
              document.documentElement.requestFullscreen().catch(() => {});
            }
          } else if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
          }
          break;
        }

        case 'sound': {
          if (cmd.enabled === 'toggle') {
            handleToggleSound();
          } else {
            setSoundEnabled(cmd.enabled);
            if (cmd.enabled && !playsMusicInBatch) playTickSound(0.08);
          }
          break;
        }

        case 'milliseconds': {
          const applyingEventId = targetEventId;
          setEvents((prev) =>
            prev.map((ev) =>
              ev.id === applyingEventId
                ? {
                    ...ev,
                    showMilliseconds:
                      cmd.enabled === 'toggle' ? !ev.showMilliseconds : cmd.enabled,
                  }
                : ev
            )
          );
          break;
        }

        case 'orientation': {
          setIsVertical((prev) => {
            const next = cmd.vertical === 'toggle' ? !prev : cmd.vertical;
            if (typeof window !== 'undefined') {
              localStorage.setItem('countto_orientation_vertical', String(next));
            }
            return next;
          });
          if (!suppressExtraChime) playHoverClickSound(0.09);
          break;
        }

        case 'ambient_music': {
          setAmbientEnabled((prev) => (cmd.enabled === 'toggle' ? !prev : cmd.enabled));
          break;
        }

        case 'music': {
          if (cmd.operation === 'play_track' && cmd.track) {
            musicPipService.notifyUserPlaybackGesture();
            musicAudioEngine.play(cmd.track);
          } else if (cmd.operation === 'play_query' && cmd.query) {
            const q = cmd.query;
            musicPipService.notifyUserPlaybackGesture();
            fetch(
              `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=1&country=tr`
            )
              .then((res) => res.json())
              .then(async (data) => {
                const r = data?.results?.[0];
                if (!r) return;
                const cover = (r.artworkUrl100 || '').replace('100x100bb', '600x600bb');
                const extracted = await extractAlbumColors(cover, r.trackName);
                const onlineTrack: SongTrack = {
                  id: `online-${r.trackId}`,
                  name: r.trackName,
                  artist: r.artistName,
                  albumCover: cover,
                  colors: extracted,
                  youtubeId: '',
                  audioUrl: r.previewUrl || '',
                  durationSec: Math.floor((r.trackTimeMillis || 180000) / 1000),
                };
                musicAudioEngine.play(onlineTrack);
              })
              .catch(() => {});
          } else if (cmd.operation === 'pause') {
            musicAudioEngine.pause();
          } else if (cmd.operation === 'resume') {
            musicPipService.notifyUserPlaybackGesture();
            musicAudioEngine.resume();
          } else if (cmd.operation === 'next') {
            musicPipService.notifyUserPlaybackGesture();
            musicAudioEngine.next();
          } else if (cmd.operation === 'previous') {
            musicPipService.notifyUserPlaybackGesture();
            musicAudioEngine.previous();
          } else if (cmd.operation === 'shuffle') {
            musicAudioEngine.toggleShuffle();
          } else if (cmd.operation === 'repeat') {
            musicAudioEngine.toggleRepeat();
          } else if (cmd.operation === 'mute') {
            musicAudioEngine.setMuted(Boolean(cmd.muted));
          } else if (cmd.operation === 'seek') {
            musicAudioEngine.seek(cmd.seconds || 0);
          } else if (cmd.operation === 'fullscreen') {
            window.dispatchEvent(
              new CustomEvent('countto-music-fullscreen', {
                detail: { open: Boolean(cmd.enabled) },
              })
            );
          }
          break;
        }

        case 'celebrate': {
          handleCelebrateAgain();
          break;
        }

        case 'introduce': {
          setIsIntroducingOpen(true);
          break;
        }

        case 'open_create_modal': {
          setEditingEvent(null);
          setIsModalOpen(true);
          break;
        }

        case 'open_shortcuts': {
          setIsShortcutsOpen(true);
          break;
        }
      }
    }
  };

  useEffect(() => {
    const onSingle = (e: Event) => {
      const detail = (e as CustomEvent<NoteIntelligenceCommand>).detail;
      if (detail) {
        noteIntelHandlerRef.current([detail]);
      }
    };
    const onBatch = (e: Event) => {
      const detail = (e as CustomEvent<NoteIntelligenceCommand[]>).detail;
      if (Array.isArray(detail) && detail.length > 0) {
        noteIntelHandlerRef.current(detail);
      }
    };
    window.addEventListener('countto-note-intelligence', onSingle);
    window.addEventListener('countto-note-intelligence-batch', onBatch);
    return () => {
      window.removeEventListener('countto-note-intelligence', onSingle);
      window.removeEventListener('countto-note-intelligence-batch', onBatch);
    };
  }, []);


  // Global Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in text inputs or textareas
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      // Ignore default system shortcuts with Ctrl / Meta / Alt
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      const key = e.key.toLowerCase();

      // 1. Modal close / escape priority
      if (e.key === 'Escape') {
        if (isIntroducingOpen) {
          setIsIntroducingOpen(false);
          return;
        }
        if (isShortcutsOpen) {
          setIsShortcutsOpen(false);
          return;
        }
        if (isModalOpen) {
          setIsModalOpen(false);
          setEditingEvent(null);
          return;
        }
        if (sharingEvent) {
          setSharingEvent(null);
          return;
        }
        if (activeView !== 'display') {
          navigateToView('display');
          return;
        }
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
          return;
        }
        return;
      }

      // Do not trigger other actions if a modal or showcase is open
      if (isIntroducingOpen || isModalOpen || Boolean(sharingEvent)) {
        return;
      }

      // 2. Fullscreen shortcut ('f')
      if (key === 'f') {
        e.preventDefault();
        handleToggleFullscreen();
        return;
      }

      // 3. Themes page shortcut ('t')
      if (key === 't') {
        e.preventDefault();
        navigateToView(activeView === 'themes' ? 'display' : 'themes');
        return;
      }

      // 4. New countdown shortcut ('n')
      if (key === 'n') {
        e.preventDefault();
        setEditingEvent(null);
        setIsModalOpen(true);
        return;
      }

      // 5. Sound toggle ('s')
      if (key === 's') {
        e.preventDefault();
        handleToggleSound();
        return;
      }

      // 6. Milliseconds toggle ('m')
      if (key === 'm') {
        e.preventDefault();
        handleToggleMilliseconds();
        return;
      }

      // 7. Orientation toggle ('v' for vertical/horizontal)
      if (key === 'v') {
        e.preventDefault();
        handleToggleVertical();
        return;
      }

      // 8. Edit active countdown ('e')
      if (key === 'e') {
        e.preventDefault();
        setEditingEvent(activeEvent);
        setIsModalOpen(true);
        return;
      }

      // 8. Events list shortcut ('l')
      if (key === 'l') {
        e.preventDefault();
        navigateToView(activeView === 'list' ? 'display' : 'list');
        return;
      }


      // 9. Quick animation style change ('1' - '5')
      if (['1', '2', '3', '4', '5'].includes(e.key)) {
        e.preventDefault();
        const styleMap: Record<string, CountdownStyle> = {
          '1': 'countTo',
          '2': 'flip',
          '3': 'orbital',
          '4': 'kinetic',
          '5': 'monolith',
        };
        const chosen = styleMap[e.key];
        if (chosen) {
          handleChangeStyle(chosen);
        }
        return;
      }

      // 10. Help modal ('?' or '/')
      if (e.key === '?' || e.key === '/') {
        e.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isIntroducingOpen,
    isShortcutsOpen,
    isModalOpen,
    sharingEvent,
    activeView,
    activeEvent,
    handleToggleVertical,
    navigateToView,
  ]);

  const handleDismissWeather = () => {
    playWeatherExitSound(activeEvent.theme);
    setWeatherNotification(null);
  };

  const handlePanic = useCallback(() => {
    // 1. Zero-latency audio/music cut across WebAudio, MusicPlayer, and PiP
    silenceAllWebAudio();
    musicAudioEngine.pause();
    musicPipService.exitPictureInPicture();

    // 2. Broadcast instant panic shutdown to music widget, turntable, sticky notes, and ambient video
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('countto-panic-trigger'));
    }

    // 3. Persist muted audio flags & close all open modals/widgets/kronometre
    setSoundEnabled(false);
    setAmbientEnabled(false);
    try {
      localStorage.setItem(SOUND_KEY, 'false');
      localStorage.setItem('contto_ambient_music_enabled', 'false');
    } catch {
      // Ignore storage quota errors
    }

    setIsModalOpen(false);
    setEditingEvent(null);
    setSharingEvent(null);
    setIsShortcutsOpen(false);
    setIsArcadeOpen(false);
    setIsTutorialThumbOpen(false);
    setIsIntroducingOpen(false);
    setWeatherNotification(null);
    setIsFocusMode(false);
    setKronometreSignal((prev) => ({ ...prev, active: false, noteId: null }));

    // 4. Switch cleanly to Current Time ("Şu Anki Saat") on main display
    const hasClockPreset = events.some((ev) => ev.id === 'preset-current-time');
    if (hasClockPreset) {
      setActiveEventId('preset-current-time');
    } else {
      const currentTimePreset = getDefaultPresets().find((p) => p.id === 'preset-current-time');
      if (currentTimePreset) {
        setEvents((prev) => [currentTimePreset, ...prev]);
        setActiveEventId(currentTimePreset.id);
      }
    }
    navigateToView('display');

    // 5. Fast optical stealth transition pulse from bottom-left (~180ms)
    setPanicSweepKey((prev) => prev + 1);
    if (panicSweepTimerRef.current) {
      window.clearTimeout(panicSweepTimerRef.current);
    }
    panicSweepTimerRef.current = window.setTimeout(() => {
      setPanicSweepKey(0);
    }, 210);

    // 6. Enter clean fullscreen synchronously inside the user gesture
    if (typeof document !== 'undefined' && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {
        // Ignore if browser blocks fullscreen
      });
    }
  }, [events, navigateToView]);

  return (
    <div className={`min-h-screen relative flex flex-col selection:bg-cyan-500/20 selection:text-cyan-300 ${isFullscreen ? 'h-screen overflow-hidden' : ''}`}>
      {/* Dynamic Animated Ambient Canvas & Mesh */}
      <AmbientBackground theme={currentTheme} isFullscreen={isFullscreen} />

      {/* Top Bar Contract (hidden in fullscreen cinema mode for ultimate immersion) */}
      {!isFullscreen && (
        <TopNav
          currentTheme={activeEvent.theme}
          activeView={activeView}
          onNavigate={(view) => navigateToView(view)}
          onOpenCreateModal={() => {
            setEditingEvent(null);
            setIsModalOpen(true);
          }}
          onTriggerLogoEasterEgg={handleTriggerLogoEasterEgg}
          introAnimate={introStage === 'navbar'}
        />
      )}

      {/* Main Content Area with Smooth Direction-Aware Horizontal Multitasking Transition */}
      <main
        style={{
          transform: dragOffsetX !== 0 ? `translate3d(${dragOffsetX}px, 0, 0)` : undefined,
          transition: dragOffsetX === 0 ? 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
        }}
        className={`flex-1 flex flex-col relative z-10 w-full ${
        isFullscreen 
          ? 'h-full max-w-none px-2 sm:px-4 py-0 justify-center overflow-hidden' 
          : isVertical 
            ? 'max-w-none px-2 sm:px-6 justify-center' 
            : activeView === 'display'
              ? 'max-w-7xl px-4 mx-auto items-center justify-center overflow-x-clip'
              : 'max-w-7xl px-4 mx-auto items-center justify-start min-h-0'
      }`}>
        {introStage !== 'navbar' && (
        <AnimatePresence mode="wait" custom={navDirection}>
          {activeView === 'display' && (
            <motion.div
              key="display"
              custom={navDirection}
              variants={{
                enter: (dir: 1 | -1) => ({
                  opacity: 0,
                  x: dir * 52,
                  filter: 'blur(3px)',
                }),
                center: {
                  opacity: 1,
                  x: 0,
                  filter: 'blur(0px)',
                },
                exit: (dir: 1 | -1) => ({
                  opacity: 0,
                  x: -dir * 52,
                  filter: 'blur(3px)',
                }),
              }}
              initial={introStage === 'clock' ? false : 'enter'}
              animate="center"
              exit="exit"
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className={`w-full flex ${isVertical ? 'justify-start items-start' : 'justify-center items-center'}`}
            >
              <CountdownDisplay
                event={activeEvent}
                time={timeRemaining}
                theme={currentTheme}
                soundEnabled={soundEnabled}
                isFullscreen={isFullscreen}
                onToggleSound={handleToggleSound}
                onToggleFullscreen={handleToggleFullscreen}
                onChangeStyle={handleChangeStyle}
                onEdit={() => {
                  setEditingEvent(activeEvent);
                  setIsModalOpen(true);
                }}
                onShare={() => setSharingEvent(activeEvent)}
                onToggleMilliseconds={handleToggleMilliseconds}
                onCelebrateAgain={handleCelebrateAgain}
                onOpenShortcuts={() => setIsShortcutsOpen(true)}
                isVertical={isVertical}
                onToggleVertical={handleToggleVertical}
                onTestChime={() => playHourlyChimeSound(getTurkeyTime().hours, activeEvent.theme, 0.24)}
                onFocusModeChange={setIsFocusMode}
                kronometreSignal={kronometreSignal}
                onExitKronometre={() =>
                  setKronometreSignal((prev) => ({ ...prev, active: false, noteId: null }))
                }
                introStage={
                  introStage === 'clock'
                    ? 'clock'
                    : introStage === 'controls'
                      ? 'controls'
                      : 'ready'
                }
              />
            </motion.div>
          )}

          {activeView === 'list' && (
            <motion.div
              key="list"
              custom={navDirection}
              variants={{
                enter: (dir: 1 | -1) => ({
                  opacity: 0,
                  x: dir * 52,
                  filter: 'blur(3px)',
                }),
                center: {
                  opacity: 1,
                  x: 0,
                  filter: 'blur(0px)',
                },
                exit: (dir: 1 | -1) => ({
                  opacity: 0,
                  x: -dir * 52,
                  filter: 'blur(3px)',
                }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="w-full flex justify-center"
            >
              <CountdownList
                events={events}
                activeEventId={activeEventId}
                theme={currentTheme}
                onSelectEvent={(id) => {
                  setActiveEventId(id);
                  navigateToView('display');
                }}
                onEditEvent={(event) => {
                  setEditingEvent(event);
                  setIsModalOpen(true);
                }}
                onDeleteEvent={handleDeleteEvent}
                onOpenCreateModal={() => {
                  setEditingEvent(null);
                  setIsModalOpen(true);
                }}
                onShareEvent={(event) => setSharingEvent(event)}
              />
            </motion.div>
          )}

          {activeView === 'themes' && (
            <motion.div
              key="themes"
              custom={navDirection}
              variants={{
                enter: (dir: 1 | -1) => ({
                  opacity: 0,
                  x: dir * 52,
                  filter: 'blur(3px)',
                }),
                center: {
                  opacity: 1,
                  x: 0,
                  filter: 'blur(0px)',
                },
                exit: (dir: 1 | -1) => ({
                  opacity: 0,
                  x: -dir * 52,
                  filter: 'blur(3px)',
                }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="w-full flex justify-center"
            >
              <ThemesView
                currentTheme={activeEvent.theme}
                onSelectTheme={handleSelectTheme}
                onBackToDisplay={() => navigateToView('display')}
                ambientEnabled={ambientEnabled}
                onToggleAmbient={() => setAmbientEnabled((prev) => !prev)}
              />
            </motion.div>
          )}


        </AnimatePresence>
        )}
      </main>

      {/* Clean, Quiet Footer */}
      {!isFullscreen && introStage !== 'navbar' && (
        <motion.footer
          initial={introStage === 'clock' ? { opacity: 0, y: 10 } : false}
          animate={{
            opacity: introStage === 'clock' ? 0 : 1,
            y: introStage === 'clock' ? 10 : 0,
          }}
          transition={{ duration: 0.45, delay: introStage === 'controls' ? 0.52 : 0, ease: [0.16, 1, 0.3, 1] }}
          className={`w-full border-t border-white/5 py-4 px-6 text-center text-xs text-neutral-500 relative z-10 backdrop-blur-xs ${
            introStage === 'clock' ? 'pointer-events-none' : ''
          }`}
        >
          <div className="max-w-7xl mx-auto sm:pr-24 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-neutral-400">CountTo</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>Dinamik & Minimalist Zaman Sayacı</span>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-neutral-500">
              <button
                type="button"
                onClick={() => setIsIntroducingOpen(true)}
                className="hover:text-cyan-400 transition-colors cursor-pointer"
              >
                Karşınızda CountTo
              </button>
              <span aria-hidden="true">·</span>
              <span>{events.length} Kayıtlı Geri Sayım</span>
              <span aria-hidden="true">·</span>
              <span>Yerel Depolama & Çevrimdışı Uyumlu</span>
            </div>
          </div>
        </motion.footer>
      )}

      {/* Create / Edit Modal */}
      <CountdownModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingEvent(null);
        }}
        onSave={handleSaveEvent}
        initialEvent={editingEvent}
      />

      {/* Share Modal */}
      <ShareModal
        isOpen={Boolean(sharingEvent)}
        onClose={() => setSharingEvent(null)}
        event={sharingEvent}
      />

      {/* Keyboard Shortcuts Guide Modal */}
      <KeyboardShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
        theme={currentTheme}
      />

      {/* Real Weather Fullscreen Notification Toast */}
      {/* Real Weather Fullscreen Notification Toast (Always mounted for smooth exit animation) */}
      <FullscreenWeatherToast
        notification={isFullscreen ? weatherNotification : null}
        onDismiss={handleDismissWeather}
      />

      {/* Sticky Notes Layer */}
      {(introStage === 'controls' || introStage === 'ready') && (
        <StickyNotesLayer
          theme={currentTheme}
          isFullscreen={isFullscreen}
          isFocusMode={isFocusMode}
        />
      )}

      {/* Hardware-Styled Bottom-Right Panic Button (remains visible with closed glass cover in fullscreen) */}
      {introStage !== 'navbar' && !isIntroducingOpen && (
        <PanicButton onPanic={handlePanic} />
      )}

      {/* Ultra-Fast Stealth Focus Sweep Overlay on Panic Trigger */}
      <AnimatePresence>
        {panicSweepKey > 0 && (
          <motion.div
            key={`panic-sweep-${panicSweepKey}`}
            initial={{ opacity: 0.72 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[220] pointer-events-none overflow-hidden"
            style={{
              background:
                'radial-gradient(circle at calc(100% - 48px) calc(100% - 48px), rgba(255,255,255,0.22) 0%, rgba(15,23,42,0.55) 45%, rgba(0,0,0,0.75) 100%)',
            }}
          >
            <motion.div
              initial={{ scale: 0.12, opacity: 0.85 }}
              animate={{ scale: 2.6, opacity: 0 }}
              transition={{ duration: 0.17, ease: [0.16, 1, 0.3, 1] }}
              className="absolute -bottom-[280px] -right-[280px] w-[660px] h-[660px] rounded-full border-2 border-white/40"
              style={{
                boxShadow: '0 0 60px rgba(255,255,255,0.3)',
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* One-time 1-minute New Year atmospheric snowfall across CountTo */}
      {introStage !== 'navbar' && <NewYearSnowOverlay />}

      {/* Silent Background Idle Pre-Render & Asset Warmup */}
      <BackgroundWarmupEngine active={introStage === 'ready'} theme={currentTheme} />

      {/* Flying Dot Charge-to-Explosion Overlay */}
      <AnimatePresence>
        {logoBurstOrigin && (
          <motion.div
            key="logo-burst-overlay"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[140] pointer-events-none"
          >
            <motion.div
              initial={{
                x: 0,
                y: 0,
                scale: 1,
                opacity: 1,
              }}
              animate={{
                x: (typeof window !== 'undefined' ? window.innerWidth / 2 : 720) - logoBurstOrigin.x,
                y: (typeof window !== 'undefined' ? window.innerHeight / 2 : 450) - logoBurstOrigin.y,
                scale: [1, 2.4, 18],
                opacity: [1, 1, 0],
              }}
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              style={{
                left: logoBurstOrigin.x,
                top: logoBurstOrigin.y,
                backgroundColor: currentTheme.primary,
                boxShadow: `0 0 40px ${currentTheme.primary}, 0 0 90px ${currentTheme.glow}`,
              }}
              className="fixed w-4 h-4 -ml-2 -mt-2 rounded-full"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* CountTo 10-Click Secret Wii U OS Interface */}
      <WiiUMenuOverlay
        isOpen={isArcadeOpen}
        onClose={() => setIsArcadeOpen(false)}
        theme={currentTheme}
      />

      {/* YouTube Tutorial Thumbnail Studio Modal (/counttotutorialvidkapakfoto) */}
      <TutorialThumbnailModal
        isOpen={isTutorialThumbOpen}
        onClose={() => setIsTutorialThumbOpen(false)}
        theme={currentTheme}
      />

      {/* Karşınızda CountTo Fullscreen Apple-Style Product Showcase */}
      <AnimatePresence>
        {isIntroducingOpen && (
          <IntroducingCountToView
            events={events}
            activeEvent={activeEvent}
            onClose={() => setIsIntroducingOpen(false)}
            onApplyThemeAndStyle={(targetId, newTheme, newStyle) => {
              setEvents((prev) =>
                prev.map((e) =>
                  e.id === targetId ? { ...e, theme: newTheme, style: newStyle } : e
                )
              );
              setActiveEventId(targetId);
              navigateToView('display');
            }}
            onOpenCreateModal={() => {
              setEditingEvent(null);
              setIsModalOpen(true);
            }}
          />
        )}
      </AnimatePresence>

    </div>
  );
}
