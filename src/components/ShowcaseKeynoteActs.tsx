import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CountdownEvent,
  CountdownStyle,
  ThemeConfig,
  ThemeId,
  TimeRemaining,
} from '../types/countdown';
import { TurkeyCurrentTime, calculateTimeRemaining } from '../utils/time';
import { PRESET_SONGS, SongTrack } from '../utils/trackConstants';
import { THEMES } from '../utils/themes';
import { RealWeatherBundle, RealWeatherNotification } from '../utils/weatherService';
import { LyricsResult } from '../utils/lyricsService';
import { AmbientBackground } from './AmbientBackground';
import { TopNav } from './TopNav';
import { CountdownDisplay } from './CountdownDisplay';
import { CountdownList } from './CountdownList';
import { ThemesView } from './ThemesView';
import { FullscreenWeatherToast } from './FullscreenWeatherToast';
import { FullscreenTurntableModal } from './FullscreenTurntableModal';
import minecraftRealCleanImg from '../assets/images/minecraft_real_clean_1797063893063.jpg';

/**
 * 7 Tanıtıma Özel Gerçek Kapaklı & Temiz (Yazısız) Video/Atmosfer Teması
 * Gerçek CountTo uygulamasındaki 33 saf temaya dokunulmadan yalnızca tanıtım sahnesinde gösterilir.
 */
export const KEYNOTE_SPECIAL_THEMES: ThemeConfig[] = [
  {
    id: 'yoasobi' as ThemeId,
    name: 'YOASOBI',
    primary: '#f472b6',
    secondary: '#6366f1',
    bgGradient: 'linear-gradient(135deg, #4c1d95 0%, #831843 50%, #be185d 100%)',
    glow: 'rgba(244, 114, 182, 0.45)',
    cardBg: 'rgba(24, 10, 34, 0.62)',
    cardBorder: 'rgba(244, 114, 182, 0.35)',
    textAccent: 'text-pink-300',
    numberColor: 'text-white',
    labelColor: 'text-pink-200/80',
    ringColor: '#f472b6',
    videoBackground: {
      youtubeId: 'R9W-qJsTgsI',
      startSeconds: 0,
      thumbnailUrl: 'https://i.ytimg.com/vi/R9W-qJsTgsI/maxresdefault.jpg',
      thumbnailFallbackUrl: 'https://i.ytimg.com/vi/R9W-qJsTgsI/hqdefault.jpg',
      hasCornerWatermark: false,
    },
  },
  {
    id: 'minecraft' as ThemeId,
    name: 'Minecraft',
    primary: '#38bdf8',
    secondary: '#22c55e',
    bgGradient: 'linear-gradient(135deg, #064e3b 0%, #0f172a 55%, #1e293b 100%)',
    glow: 'rgba(56, 189, 248, 0.42)',
    cardBg: 'rgba(8, 22, 24, 0.62)',
    cardBorder: 'rgba(56, 189, 248, 0.34)',
    textAccent: 'text-sky-300',
    numberColor: 'text-white',
    labelColor: 'text-sky-200/80',
    ringColor: '#38bdf8',
    videoBackground: {
      youtubeId: 'yJ6Lbsmb1lY',
      startSeconds: 2,
      thumbnailUrl: minecraftRealCleanImg,
      thumbnailFallbackUrl: minecraftRealCleanImg,
      hasCornerWatermark: false,
    },
  },
  {
    id: 'peanuts' as ThemeId,
    name: 'Peanuts',
    primary: '#fbbf24',
    secondary: '#a855f7',
    bgGradient: 'linear-gradient(135deg, #1e1b4b 0%, #311042 50%, #422006 100%)',
    glow: 'rgba(251, 191, 36, 0.42)',
    cardBg: 'rgba(24, 16, 18, 0.62)',
    cardBorder: 'rgba(251, 191, 36, 0.34)',
    textAccent: 'text-amber-300',
    numberColor: 'text-white',
    labelColor: 'text-amber-200/80',
    ringColor: '#fbbf24',
    videoBackground: {
      youtubeId: 'Bg9b1-3FJGY',
      startSeconds: 0,
      thumbnailUrl: 'https://i.ytimg.com/vi/Bg9b1-3FJGY/maxresdefault.jpg',
      thumbnailFallbackUrl: 'https://i.ytimg.com/vi/Bg9b1-3FJGY/hqdefault.jpg',
      hasCornerWatermark: false,
    },
  },
  {
    id: 'huzurlu_koy' as ThemeId,
    name: 'Huzurlu Köy',
    primary: '#34d399',
    secondary: '#f59e0b',
    bgGradient: 'linear-gradient(135deg, #064e3b 0%, #14532d 50%, #451a03 100%)',
    glow: 'rgba(52, 211, 153, 0.42)',
    cardBg: 'rgba(10, 24, 18, 0.62)',
    cardBorder: 'rgba(52, 211, 153, 0.34)',
    textAccent: 'text-emerald-300',
    numberColor: 'text-white',
    labelColor: 'text-emerald-200/80',
    ringColor: '#34d399',
    videoBackground: {
      youtubeId: '4WdnHtdYsRs',
      startSeconds: 0,
      thumbnailUrl: 'https://i.ytimg.com/vi/4WdnHtdYsRs/maxresdefault.jpg',
      thumbnailFallbackUrl: 'https://i.ytimg.com/vi/4WdnHtdYsRs/hqdefault.jpg',
      hasCornerWatermark: false,
    },
  },
  {
    id: 'kijigo' as ThemeId,
    name: 'Kijigo',
    primary: '#a5b4fc',
    secondary: '#312e81',
    bgGradient: 'linear-gradient(135deg, #090d24 0%, #1e1b4b 55%, #312e81 100%)',
    glow: 'rgba(165, 180, 252, 0.45)',
    cardBg: 'rgba(10, 14, 34, 0.62)',
    cardBorder: 'rgba(165, 180, 252, 0.36)',
    textAccent: 'text-indigo-200',
    numberColor: 'text-white',
    labelColor: 'text-indigo-200/80',
    ringColor: '#a5b4fc',
    videoBackground: {
      youtubeId: 'GNWLILeztaI',
      startSeconds: 132,
      thumbnailUrl: 'https://i.ytimg.com/vi/GNWLILeztaI/maxresdefault.jpg',
      thumbnailFallbackUrl: 'https://i.ytimg.com/vi/GNWLILeztaI/hqdefault.jpg',
      hasCornerWatermark: false,
    },
  },
  {
    id: 'rezero' as ThemeId,
    name: 'Re:Zero',
    primary: '#c084fc',
    secondary: '#7c3aed',
    bgGradient: 'linear-gradient(135deg, #170b2b 0%, #2e1065 55%, #4c1d95 100%)',
    glow: 'rgba(192, 132, 252, 0.45)',
    cardBg: 'rgba(18, 10, 32, 0.62)',
    cardBorder: 'rgba(192, 132, 252, 0.36)',
    textAccent: 'text-purple-300',
    numberColor: 'text-white',
    labelColor: 'text-purple-200/80',
    ringColor: '#c084fc',
    videoBackground: {
      youtubeId: 'DRV_33_wKuA',
      startSeconds: 0,
      thumbnailUrl: 'https://i.ytimg.com/vi/DRV_33_wKuA/maxresdefault.jpg',
      thumbnailFallbackUrl: 'https://i.ytimg.com/vi/DRV_33_wKuA/hqdefault.jpg',
      hasCornerWatermark: false,
    },
  },
  {
    id: 'jjk' as ThemeId,
    name: 'Jujutsu Kaisen',
    primary: '#ef4444',
    secondary: '#7f1d1d',
    bgGradient: 'linear-gradient(135deg, #2b0709 0%, #5b0d12 55%, #7f1d1d 100%)',
    glow: 'rgba(239, 68, 68, 0.46)',
    cardBg: 'rgba(24, 6, 9, 0.65)',
    cardBorder: 'rgba(239, 68, 68, 0.38)',
    textAccent: 'text-red-300',
    numberColor: 'text-white',
    labelColor: 'text-red-200/80',
    ringColor: '#ef4444',
    videoBackground: {
      youtubeId: 'Yv9tBhcQ8sM',
      startSeconds: 0,
      thumbnailUrl: 'https://i.ytimg.com/vi/Yv9tBhcQ8sM/maxresdefault.jpg',
      thumbnailFallbackUrl: 'https://i.ytimg.com/vi/Yv9tBhcQ8sM/hqdefault.jpg',
      hasCornerWatermark: false,
    },
  },
];

const KEYNOTE_SPECIAL_MAP: Record<string, ThemeConfig> = Object.fromEntries(
  KEYNOTE_SPECIAL_THEMES.map((t) => [t.id, t])
);

function resolveKeynoteTheme(id: string): ThemeConfig {
  return KEYNOTE_SPECIAL_MAP[id] || THEMES[id as ThemeId] || THEMES.aurora;
}

export const TRALALA_TRACK: SongTrack =
  PRESET_SONGS.find((s) => s.id === 'tralala-manifest') || PRESET_SONGS[3];

export const KEYNOTE_CRATE_TRACKS: SongTrack[] = [
  ...PRESET_SONGS.filter((s) => s.id !== TRALALA_TRACK.id),
  TRALALA_TRACK,
];

const noop = () => {};

/**
 * Smooth macOS-style pointer cursor inside VirtualDesktop1280 that tracks any target DOM selector
 * in exact 1280x800 coordinates and renders a tactile click press + ripple ring.
 */
const DomTargetCursor: React.FC<{
  targetSelector: string;
  startX: number;
  startY: number;
  fallbackX: number;
  fallbackY: number;
  moveProgress: number; // 0 -> 1
  opacity: number;
  clicking: boolean;
  rippleProgress?: number; // 0 -> 1 when clicking
}> = ({
  targetSelector,
  startX,
  startY,
  fallbackX,
  fallbackY,
  moveProgress,
  opacity,
  clicking,
  rippleProgress = 0,
}) => {
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const [targetPos, setTargetPos] = useState<{ x: number; y: number }>({
    x: fallbackX,
    y: fallbackY,
  });

  useEffect(() => {
    const measure = () => {
      const desktop = anchorRef.current?.parentElement;
      if (!desktop) return;
      const target = desktop.querySelector(targetSelector) as HTMLElement | null;
      if (!target) return;
      const dr = desktop.getBoundingClientRect();
      const tr = target.getBoundingClientRect();
      if (dr.width <= 0 || dr.height <= 0) return;
      const x = ((tr.left + tr.width * 0.52 - dr.left) / dr.width) * 1280;
      const y = ((tr.top + tr.height * 0.55 - dr.top) / dr.height) * 800;
      if (Number.isFinite(x) && Number.isFinite(y)) {
        setTargetPos({ x, y });
      }
    };
    measure();
    const raf1 = window.requestAnimationFrame(measure);
    const id = window.setInterval(measure, 120);
    return () => {
      window.cancelAnimationFrame(raf1);
      window.clearInterval(id);
    };
  }, [targetSelector]);

  const clamped = Math.max(0, Math.min(1, moveProgress));
  const eased = 1 - Math.pow(1 - clamped, 3);
  const curX = startX + (targetPos.x - startX) * eased;
  const curY = startY + (targetPos.y - startY) * eased;

  return (
    <div
      ref={anchorRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-50 overflow-hidden"
    >
      {opacity > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: curX,
            top: curY,
            opacity,
            transform: `translate(-3px, -3px) scale(${clicking ? 0.84 : 1})`,
            transition: 'transform 110ms ease-out',
          }}
        >
          {/* Click ripple pulse */}
          {rippleProgress > 0 && rippleProgress < 1 && (
            <div
              style={{
                position: 'absolute',
                left: -22,
                top: -22,
                width: 48,
                height: 48,
                borderRadius: '9999px',
                border: '2.5px solid rgba(255,255,255,0.92)',
                boxShadow: '0 0 18px rgba(56,189,248,0.65)',
                transform: `scale(${0.28 + rippleProgress * 1.15})`,
                opacity: Math.max(0, 1 - rippleProgress),
              }}
            />
          )}

          {/* Sharp Apple macOS arrow pointer */}
          <svg
            width="30"
            height="30"
            viewBox="0 0 28 28"
            fill="none"
            style={{ filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.65))' }}
          >
            <path
              d="M4.5 2.5L23.5 14.2L14.2 15.8L10.3 24.4L4.5 2.5Z"
              fill="#09090b"
              stroke="#ffffff"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}
    </div>
  );
};

/**
 * Scales a true 1280x800 CountTo desktop viewport cleanly into the presentation laptop screen
 * so all real CountTo components render at native desktop proportions without layout breakage.
 */
export const VirtualDesktop1280: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState<number>(0.7);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setScale(w / 1280);
      }
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={hostRef}
      className="relative w-full h-full overflow-hidden bg-neutral-950 select-none pointer-events-none"
    >
      <div
        style={{
          width: 1280,
          height: 800,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
        className="relative overflow-hidden flex flex-col text-white"
      >
        {children}
      </div>
    </div>
  );
};

/* ============================================================================
 * ACT 1 (0.0s - 16.69s): CLEAN OPENING HOME SCREEN — ŞU ANKİ SAAT (HH:MM:SS)
 * Beat-synced transitions across all 5 styles, NO NoteIntelligence, NO Days
 * ========================================================================== */
interface RealHomeActProps {
  t: number;
  clockEvent: CountdownEvent;
  activeTheme: ThemeConfig;
  clockTime: TimeRemaining;
}

export const RealHomeAct: React.FC<RealHomeActProps> = ({
  t,
  clockEvent,
  activeTheme,
  clockTime,
}) => {
  // Synced to Tralala's intro chorus bars (0.95s -> 4.85s -> 8.61s -> 12.56s -> 16.69s)
  const activeStyle: CountdownStyle =
    t < 4.85
      ? 'countTo'
      : t < 7.75
        ? 'flip'
        : t < 10.6
          ? 'orbital'
          : t < 13.55
            ? 'kinetic'
            : 'monolith';

  const displayEvent = useMemo<CountdownEvent>(
    () => ({
      ...clockEvent,
      id: 'preset-current-time',
      title: 'Şu Anki Saat',
      theme: activeTheme.id,
      style: activeStyle,
    }),
    [clockEvent, activeTheme.id, activeStyle]
  );

  return (
    <VirtualDesktop1280>
      <AmbientBackground theme={activeTheme} contained={true} />

      <TopNav
        currentTheme={activeTheme.id}
        activeView="display"
        onNavigate={noop}
        onOpenCreateModal={noop}
      />

      <main className="flex-1 flex items-center justify-center relative z-10 w-full max-w-7xl px-4 mx-auto overflow-x-clip">
        <CountdownDisplay
          event={displayEvent}
          time={clockTime}
          theme={activeTheme}
          soundEnabled={false}
          isFullscreen={false}
          onToggleSound={noop}
          onToggleFullscreen={noop}
          onChangeStyle={noop}
          onEdit={noop}
          onShare={noop}
          onToggleMilliseconds={noop}
          disableFullscreenListeners={true}
          showcaseMusicOpen={false}
          showcaseMusicTrack={TRALALA_TRACK}
        />
      </main>
    </VirtualDesktop1280>
  );
};

/* ============================================================================
 * ACT 2 (16.69s - 32.06s): REAL FULLSCREEN & LIVE WEATHER NOTIFICATIONS
 * ========================================================================== */
interface RealFullscreenWeatherActProps {
  t: number;
  clockEvent: CountdownEvent;
  activeTheme: ThemeConfig;
  clockTime: TimeRemaining;
  trClock: TurkeyCurrentTime;
  weatherBundle: RealWeatherBundle | null;
}

export const RealFullscreenWeatherAct: React.FC<RealFullscreenWeatherActProps> = ({
  t,
  clockEvent,
  activeTheme,
  clockTime,
  trClock,
  weatherBundle,
}) => {
  const showFirstToast = t >= 18.96 && t < 24.8;
  const showSecondToast = t >= 25.32 && t < 32.06;

  const displayEvent = useMemo<CountdownEvent>(
    () => ({
      ...clockEvent,
      id: 'preset-current-time',
      title: 'Şu Anki Saat',
      style: t < 24.8 ? 'countTo' : 'orbital',
    }),
    [clockEvent, t]
  );

  const toastNotification = useMemo<RealWeatherNotification | null>(() => {
    if (!showFirstToast && !showSecondToast) return null;

    if (showFirstToast && weatherBundle?.notification) {
      return weatherBundle.notification;
    }

    if (showSecondToast && weatherBundle?.hourly && weatherBundle.hourly.length > 1) {
      const nextSlice = weatherBundle.hourly[1];
      return {
        header: 'CountTo Hava Durumu',
        message: `${nextSlice.hourLabel} için hava tahmini`,
        context:
          nextSlice.precipProb > 20
            ? `Yağış ihtimali %${nextSlice.precipProb}`
            : weatherBundle.notification.context || 'Canlı konum tahmini aktif',
        iconType: nextSlice.iconType,
        temperature: nextSlice.temperature,
        weatherCode: 0,
        isPredictive: true,
      };
    }

    const isNight = trClock.hours >= 19 || trClock.hours < 6;
    return {
      header: 'CountTo Hava Durumu',
      message: showSecondToast ? 'Saatlik atmosfer takibi açık' : 'Canlı Hava Durumu Bildirimi',
      context: `${String(trClock.hours).padStart(2, '0')}:${String(trClock.minutes).padStart(2, '0')} · Tam ekran odak modu`,
      iconType: showSecondToast ? 'cloud' : isNight ? 'moon' : 'sun',
      temperature: weatherBundle?.notification.temperature ?? 21,
      weatherCode: 0,
      isPredictive: showSecondToast,
    };
  }, [showFirstToast, showSecondToast, weatherBundle, trClock.hours, trClock.minutes]);

  return (
    <VirtualDesktop1280>
      <AmbientBackground theme={activeTheme} isFullscreen={true} contained={true} />

      <main className="flex-1 flex flex-col justify-center items-center relative z-10 w-full h-full px-4 overflow-hidden">
        <CountdownDisplay
          event={displayEvent}
          time={clockTime}
          theme={activeTheme}
          soundEnabled={false}
          isFullscreen={true}
          onToggleSound={noop}
          onToggleFullscreen={noop}
          onChangeStyle={noop}
          onEdit={noop}
          onShare={noop}
          onToggleMilliseconds={noop}
          disableFullscreenListeners={true}
        />
      </main>

      <FullscreenWeatherToast
        notification={toastNotification}
        onDismiss={noop}
        contained={true}
        disableDucking={true}
      />
    </VirtualDesktop1280>
  );
};

/* ============================================================================
 * ACT 3 (32.06s - 46.2s): REAL EVENTS VIEW & FLOATING MUSIC POP-UP WIDGET
 * ========================================================================== */
interface RealEventsAndMusicActProps {
  t: number;
  events: CountdownEvent[];
  clockEvent: CountdownEvent;
  activeTheme: ThemeConfig;
  clockTime: TimeRemaining;
}

export const RealEventsAndMusicAct: React.FC<RealEventsAndMusicActProps> = ({
  t,
  events,
  clockEvent,
  activeTheme,
  clockTime,
}) => {
  const showMusicPopup = t >= 39.56;

  if (!showMusicPopup) {
    return (
      <VirtualDesktop1280>
        <AmbientBackground theme={activeTheme} contained={true} />

        <TopNav
          currentTheme={activeTheme.id}
          activeView="list"
          onNavigate={noop}
          onOpenCreateModal={noop}
        />

        <main className="flex-1 flex flex-col items-center justify-start relative z-10 w-full max-w-7xl px-4 mx-auto overflow-hidden">
          <CountdownList
            events={events}
            activeEventId={clockEvent.id}
            theme={activeTheme}
            onSelectEvent={noop}
            onEditEvent={noop}
            onDeleteEvent={noop}
            onOpenCreateModal={noop}
            onShareEvent={noop}
          />
        </main>
      </VirtualDesktop1280>
    );
  }

  return (
    <VirtualDesktop1280>
      <AmbientBackground theme={activeTheme} contained={true} />

      <TopNav
        currentTheme={activeTheme.id}
        activeView="display"
        onNavigate={noop}
        onOpenCreateModal={noop}
      />

      <main className="flex-1 flex items-center justify-center relative z-10 w-full max-w-7xl px-4 mx-auto overflow-x-clip">
        <CountdownDisplay
          event={clockEvent}
          time={clockTime}
          theme={activeTheme}
          soundEnabled={false}
          isFullscreen={false}
          onToggleSound={noop}
          onToggleFullscreen={noop}
          onChangeStyle={noop}
          onEdit={noop}
          onShare={noop}
          onToggleMilliseconds={noop}
          disableFullscreenListeners={true}
          showcaseMusicOpen={true}
          showcaseMusicTrack={TRALALA_TRACK}
        />
      </main>
    </VirtualDesktop1280>
  );
};

/* ============================================================================
 * ACT 4 (46.2s - 62.84s): CHORUS 1 — SCATTERED 3D CARDS LOCK + 33 THEMES BEAT BLITZ
 * 46.2s -> 50.98s ("Can't get your eyes off my, um, tra-la-la"): Theme cards fly from scattered screen positions into 3D grid alignment
 * 50.98s -> 62.84s ("Look like an angel... Move to the beat..."): ALL 33 pure themes cycle rapidly on beat
 * ========================================================================== */
interface RealThemesShowcaseActProps {
  t: number;
  clockEvent: CountdownEvent;
  activeTheme: ThemeConfig;
  montageTheme: ThemeConfig;
  montageThemeIdx: number;
  totalThemes: number;
  styleForCut: CountdownStyle;
  clockTime: TimeRemaining;
}

export const RealThemesShowcaseAct: React.FC<RealThemesShowcaseActProps> = ({
  t,
  clockEvent,
  activeTheme,
  montageTheme,
  montageThemeIdx,
  totalThemes,
  styleForCut,
  clockTime,
}) => {
  const showScatterGrid = t < 50.98;
  // Smooth sweep 46.4 -> 50.45s so cards arrive flat and locked right before 50.98s lyric hit
  const scatterProgress = Math.max(0, Math.min(1, (t - 46.4) / 4.05));

  const themedEvent = useMemo<CountdownEvent>(
    () => ({
      ...clockEvent,
      id: 'preset-current-time',
      title: 'Şu Anki Saat',
      theme: montageTheme.id,
      style: styleForCut,
    }),
    [clockEvent, montageTheme.id, styleForCut]
  );

  if (showScatterGrid) {
    return (
      <VirtualDesktop1280>
        <AmbientBackground theme={activeTheme} contained={true} />

        <TopNav
          currentTheme={activeTheme.id}
          activeView="themes"
          onNavigate={noop}
          onOpenCreateModal={noop}
        />

        <main className="flex-1 flex flex-col items-center justify-start relative z-10 w-full max-w-7xl px-4 mx-auto overflow-hidden">
          <ThemesView
            currentTheme={activeTheme.id}
            onSelectTheme={noop}
            onBackToDisplay={noop}
            ambientEnabled={false}
            keynoteGridOnly={true}
            keynoteScatterProgress={scatterProgress}
            extraThemes={KEYNOTE_SPECIAL_THEMES}
          />
        </main>
      </VirtualDesktop1280>
    );
  }

  return (
    <VirtualDesktop1280>
      <AmbientBackground theme={montageTheme} contained={true} />

      <TopNav
        currentTheme={montageTheme.id}
        activeView="display"
        onNavigate={noop}
        onOpenCreateModal={noop}
      />

      <main className="flex-1 flex items-center justify-center relative z-10 w-full max-w-7xl px-4 mx-auto overflow-x-clip">
        <CountdownDisplay
          event={themedEvent}
          time={clockTime}
          theme={montageTheme}
          soundEnabled={false}
          isFullscreen={false}
          onToggleSound={noop}
          onToggleFullscreen={noop}
          onChangeStyle={noop}
          onEdit={noop}
          onShare={noop}
          onToggleMilliseconds={noop}
          disableFullscreenListeners={true}
          showcaseMusicOpen={false}
          showcaseMusicTrack={TRALALA_TRACK}
        />
      </main>
    </VirtualDesktop1280>
  );
};

/* ============================================================================
 * ACT 5 (62.84s - 110.70s): ZOOM -> CLICK FULLSCREEN -> COVERFLOW TO TRALALA -> LYRICS & TURNTABLE
 * 62.84 -> 66.40: Zoom smoothly into Floating Music Widget, cursor lands on & clicks Fullscreen (Maximize2)
 * 66.40 -> 73.20: CoverFlow 3D sweeps fast through songs to Tralala at the very end -> cursor clicks Tralala
 * 73.20 -> 98.50: Opens directly into Tralala Turntable WITH synced karaoke lyrics (Sing active)
 * 98.50 -> 110.70: Full-stage spinning vinyl platter showcase
 * ========================================================================== */
interface RealFullscreenMusicActProps {
  t: number;
  audioTime: number;
  lyricsResult: LyricsResult | null;
  clockEvent: CountdownEvent;
  activeTheme: ThemeConfig;
  clockTime: TimeRemaining;
}

export const RealFullscreenMusicAct: React.FC<RealFullscreenMusicActProps> = ({
  t,
  audioTime,
  lyricsResult,
  clockEvent,
  activeTheme,
  clockTime,
}) => {
  const tralalaLastIdx = KEYNOTE_CRATE_TRACKS.length - 1;

  // Phase 5A (62.84 -> 66.40): Mini widget open -> Zoom -> Cursor glides & clicks Fullscreen button
  if (t < 66.4) {
    const moveProgress = Math.max(0, Math.min(1, (t - 63.2) / 2.05));
    const isHover = t >= 65.25;
    const isPressed = t >= 65.72 && t < 66.15;
    const rippleProgress = t >= 65.72 ? Math.min(1, (t - 65.72) / 0.55) : 0;
    const cursorOpacity = Math.min(1, Math.max(0, (t - 62.95) / 0.35));

    return (
      <VirtualDesktop1280>
        <AmbientBackground theme={activeTheme} contained={true} />

        <TopNav
          currentTheme={activeTheme.id}
          activeView="display"
          onNavigate={noop}
          onOpenCreateModal={noop}
        />

        <main className="flex-1 flex items-center justify-center relative z-10 w-full max-w-7xl px-4 mx-auto overflow-x-clip">
          <CountdownDisplay
            event={clockEvent}
            time={clockTime}
            theme={activeTheme}
            soundEnabled={false}
            isFullscreen={false}
            onToggleSound={noop}
            onToggleFullscreen={noop}
            onChangeStyle={noop}
            onEdit={noop}
            onShare={noop}
            onToggleMilliseconds={noop}
            disableFullscreenListeners={true}
            showcaseMusicOpen={true}
            showcaseMusicTrack={KEYNOTE_CRATE_TRACKS[0]}
            showcaseMusicFullscreenHighlight={isHover}
            showcaseMusicFullscreenPressed={isPressed}
          />
        </main>

        <DomTargetCursor
          targetSelector="#showcase-music-fullscreen-btn"
          startX={880}
          startY={560}
          fallbackX={715}
          fallbackY={248}
          moveProgress={moveProgress}
          opacity={cursorOpacity}
          clicking={isPressed}
          rippleProgress={rippleProgress}
        />
      </VirtualDesktop1280>
    );
  }

  // Phase 5B (66.40 -> 73.20): CoverFlow 3D sweeps fast to Tralala at the very end -> cursor clicks Tralala
  const isCoverFlow = t < 73.2;
  const coverFlowElapsed = t - 66.4;
  const coverSweepIdx = Math.min(
    tralalaLastIdx,
    Math.max(0, Math.floor(coverFlowElapsed / 0.41))
  );
  const coverCursorVisible = isCoverFlow && t >= 70.85;
  const coverCursorMove = Math.max(0, Math.min(1, (t - 70.95) / 1.15));
  const coverCursorClick = isCoverFlow && t >= 72.52 && t < 73.1;
  const coverRipple = isCoverFlow && t >= 72.52 ? Math.min(1, (t - 72.52) / 0.55) : 0;

  // Phase 5C (73.20 -> 98.50): Turntable opens directly with Tralala + Synced Karaoke Lyrics
  const isSing = !isCoverFlow && t < 98.5;

  return (
    <VirtualDesktop1280>
      <FullscreenTurntableModal
        isOpen={true}
        onClose={noop}
        onMinimize={noop}
        activeTrack={isCoverFlow ? KEYNOTE_CRATE_TRACKS[coverSweepIdx] : TRALALA_TRACK}
        activeColors={(isCoverFlow ? KEYNOTE_CRATE_TRACKS[coverSweepIdx] : TRALALA_TRACK).colors}
        isPlaying={true}
        currentTime={audioTime}
        duration={TRALALA_TRACK.durationSec}
        isShuffle={false}
        isRepeat={false}
        onTogglePlayPause={noop}
        onNext={noop}
        onPrevious={noop}
        onToggleShuffle={noop}
        onToggleRepeat={noop}
        onSeek={noop}
        onSelectTrack={noop}
        crateTracks={KEYNOTE_CRATE_TRACKS}
        searchQuery=""
        onSearchQueryChange={noop}
        searchResults={KEYNOTE_CRATE_TRACKS}
        isSearchingOnline={false}
        onHoverTrack={noop}
        embedded={true}
        controlledView={isCoverFlow ? 'crate3d' : 'turntable'}
        controlledCrateLayout="shelf"
        controlledSingActive={isSing}
        controlledCrateIndex={coverSweepIdx}
        controlledLyricsData={lyricsResult}
        controlledCoverPressed={coverCursorClick}
      />

      {coverCursorVisible && (
        <DomTargetCursor
          targetSelector="#showcase-coverflow-centered"
          startX={900}
          startY={540}
          fallbackX={640}
          fallbackY={330}
          moveProgress={coverCursorMove}
          opacity={Math.min(1, (t - 70.85) / 0.25)}
          clicking={coverCursorClick}
          rippleProgress={coverRipple}
        />
      )}
    </VirtualDesktop1280>
  );
};

/* ============================================================================
 * ACT 6 (110.70s - 141.20s): COUNTDOWN PRECISION & KRONOMETRE FOCUS
 * 110.70 -> 126.10: Future Goal Countdown WITH Days + Salise (Cyber / Violet)
 * 126.10 -> 141.20: Integrated /kronometre mode with adjustable controls
 * ========================================================================== */
interface RealCountdownAndKronometreActProps {
  t: number;
  events: CountdownEvent[];
}

export const RealCountdownAndKronometreAct: React.FC<
  RealCountdownAndKronometreActProps
> = ({ t, events }) => {
  const isKrono = t >= 126.1;

  const targetGoalEvent = useMemo<CountdownEvent>(() => {
    const futureEvent = events.find(
      (ev) => ev.id !== 'preset-current-time' && !calculateTimeRemaining(ev.targetDate, ev.createdAt).isPast
    );
    const themeId: ThemeId = t < 118.4 ? 'cyber' : 'violet';
    const style: CountdownStyle = t < 118.4 ? 'countTo' : 'kinetic';
    if (futureEvent) {
      return {
        ...futureEvent,
        theme: themeId,
        style,
        showMilliseconds: true,
      };
    }
    const fallbackTarget = new Date(Date.now() + 30 * 86400 * 1000).toISOString();
    return {
      id: 'keynote-goal',
      title: 'Büyük Hedef',
      targetDate: fallbackTarget,
      createdAt: new Date().toISOString(),
      style,
      theme: themeId,
      showMilliseconds: true,
    };
  }, [events, t]);

  const goalRemaining = useMemo<TimeRemaining>(
    () =>
      calculateTimeRemaining(targetGoalEvent.targetDate, targetGoalEvent.createdAt),
    // Refresh alongside t ticks cleanly
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [targetGoalEvent.targetDate, targetGoalEvent.createdAt, Math.floor(t * 20)]
  );

  const activeTheme = isKrono
    ? THEMES.emerald
    : THEMES[targetGoalEvent.theme] || THEMES.cyber;

  const kronoSignal = useMemo(
    () =>
      isKrono
        ? {
            active: true,
            noteId: 'keynote-krono',
            presetMs: 90000,
            label: 'Odak Kronometresi',
            nonce: 901,
          }
        : undefined,
    [isKrono]
  );

  return (
    <VirtualDesktop1280>
      <AmbientBackground theme={activeTheme} contained={true} />

      <TopNav
        currentTheme={activeTheme.id}
        activeView="display"
        onNavigate={noop}
        onOpenCreateModal={noop}
      />

      <main className="flex-1 flex items-center justify-center relative z-10 w-full max-w-7xl px-4 mx-auto overflow-x-clip">
        <CountdownDisplay
          event={
            isKrono
              ? { ...targetGoalEvent, id: 'preset-current-time', theme: 'emerald', style: 'countTo' }
              : targetGoalEvent
          }
          time={goalRemaining}
          theme={activeTheme}
          soundEnabled={false}
          isFullscreen={false}
          onToggleSound={noop}
          onToggleFullscreen={noop}
          onChangeStyle={noop}
          onEdit={noop}
          onShare={noop}
          onToggleMilliseconds={noop}
          disableFullscreenListeners={true}
          kronometreSignal={kronoSignal}
          showcaseMusicOpen={false}
        />
      </main>
    </VirtualDesktop1280>
  );
};

/* ============================================================================
 * ACT 7 (141.20s - 171.96s): PART 2 DOUBLE CHORUS — TWO DISTINCT RHYTHM SHOWS
 * Part A (141.20 - 156.54): Fullscreen Şu Anki Saat style & color beat blitz (every 0.96s beat!)
 * Part B (156.54 - 171.96): ThemesView 3D Stepped Carousel + CoverFlow 3D + Turntable on beat
 * ========================================================================== */
interface RealDoubleChorusActProps {
  t: number;
  clockEvent: CountdownEvent;
  clockTime: TimeRemaining;
  audioTime: number;
  lyricsResult: LyricsResult | null;
}

const DOUBLE_A_BEATS: {
  theme: string;
  style: CountdownStyle;
}[] = [
  { theme: 'yoasobi', style: 'countTo' },
  { theme: 'jjk', style: 'flip' },
  { theme: 'kijigo', style: 'orbital' },
  { theme: 'rezero', style: 'kinetic' },
  { theme: 'minecraft', style: 'monolith' },
  { theme: 'peanuts', style: 'countTo' },
  { theme: 'huzurlu_koy', style: 'flip' },
  { theme: 'jjk', style: 'orbital' },
  { theme: 'kijigo', style: 'kinetic' },
  { theme: 'rezero', style: 'monolith' },
  { theme: 'yoasobi', style: 'countTo' },
  { theme: 'minecraft', style: 'flip' },
  { theme: 'peanuts', style: 'orbital' },
  { theme: 'crimson', style: 'kinetic' },
  { theme: 'huzurlu_koy', style: 'monolith' },
  { theme: 'aurora', style: 'countTo' },
];

export const RealDoubleChorusAct: React.FC<RealDoubleChorusActProps> = ({
  t,
  clockEvent,
  clockTime,
  audioTime,
  lyricsResult,
}) => {
  const isPartB = t >= 156.54;

  // Hook into Tralala's 2-beat cadence (0.96s per step)
  const beatStepA = Math.min(
    DOUBLE_A_BEATS.length - 1,
    Math.max(0, Math.floor((t - 141.2) / 0.96))
  );
  const specA = DOUBLE_A_BEATS[beatStepA];
  const themeA = resolveKeynoteTheme(specA.theme);

  const eventA = useMemo<CountdownEvent>(
    () => ({
      ...clockEvent,
      id: 'preset-current-time',
      title: 'Şu Anki Saat',
      theme: themeA.id,
      style: specA.style,
    }),
    [clockEvent, themeA.id, specA.style]
  );

  const tralalaIndex = KEYNOTE_CRATE_TRACKS.length - 1;

  if (!isPartB) {
    return (
      <VirtualDesktop1280>
        <AmbientBackground theme={themeA} isFullscreen={true} contained={true} />

        <main className="flex-1 flex flex-col justify-center items-center relative z-10 w-full h-full px-4 overflow-hidden">
          <CountdownDisplay
            event={eventA}
            time={clockTime}
            theme={themeA}
            soundEnabled={false}
            isFullscreen={true}
            isVertical={false}
            onToggleSound={noop}
            onToggleFullscreen={noop}
            onChangeStyle={noop}
            onEdit={noop}
            onShare={noop}
            onToggleMilliseconds={noop}
            disableFullscreenListeners={true}
          />
        </main>
      </VirtualDesktop1280>
    );
  }

  // Part B (156.54 -> 171.96): Alternating rhythmic bars between 3D Carousel & Music Views
  const partBElapsed = t - 156.54;
  // Bar 1 (0 -> 3.85s): 3D Stepped Carousel spinning on beat
  // Bar 2 (3.85 -> 7.65s): CoverFlow 3D shelf gliding on beat
  // Bar 3 (7.65 -> 11.49s): Fullscreen Sing lyrics with live rhythm
  // Bar 4 (11.49 -> 15.42s): 3D Stepped Carousel + Theme Glow Finale Build-up
  const carouselStep = Math.floor(partBElapsed / 0.96);
  const carouselThemeCycle: ThemeId[] = ['aurora', 'dustypink', 'gold', 'cyber', 'violet', 'emerald'];
  const partBTheme =
    THEMES[carouselThemeCycle[carouselStep % carouselThemeCycle.length]] || THEMES.aurora;

  if (partBElapsed < 3.85 || partBElapsed >= 11.49) {
    return (
      <VirtualDesktop1280>
        <AmbientBackground theme={partBTheme} contained={true} />

        <TopNav
          currentTheme={partBTheme.id}
          activeView="themes"
          onNavigate={noop}
          onOpenCreateModal={noop}
        />

        <main className="flex-1 flex flex-col items-center justify-start relative z-10 w-full max-w-7xl px-4 mx-auto overflow-hidden">
          <ThemesView
            currentTheme={partBTheme.id}
            onSelectTheme={noop}
            onBackToDisplay={noop}
            ambientEnabled={false}
            keynoteCarouselIndex={carouselStep}
            extraThemes={KEYNOTE_SPECIAL_THEMES}
          />
        </main>
      </VirtualDesktop1280>
    );
  }

  const showSingPartB = partBElapsed >= 7.65;
  const crateStep = Math.min(
    KEYNOTE_CRATE_TRACKS.length - 1,
    Math.floor((partBElapsed - 3.85) / 0.42)
  );

  return (
    <VirtualDesktop1280>
      <FullscreenTurntableModal
        isOpen={true}
        onClose={noop}
        onMinimize={noop}
        activeTrack={TRALALA_TRACK}
        activeColors={TRALALA_TRACK.colors}
        isPlaying={true}
        currentTime={audioTime}
        duration={TRALALA_TRACK.durationSec}
        isShuffle={false}
        isRepeat={false}
        onTogglePlayPause={noop}
        onNext={noop}
        onPrevious={noop}
        onToggleShuffle={noop}
        onToggleRepeat={noop}
        onSeek={noop}
        onSelectTrack={noop}
        crateTracks={KEYNOTE_CRATE_TRACKS}
        searchQuery=""
        onSearchQueryChange={noop}
        searchResults={KEYNOTE_CRATE_TRACKS}
        isSearchingOnline={false}
        onHoverTrack={noop}
        embedded={true}
        controlledView={showSingPartB ? 'turntable' : 'crate3d'}
        controlledCrateLayout="shelf"
        controlledSingActive={showSingPartB}
        controlledCrateIndex={showSingPartB ? tralalaIndex : crateStep}
        controlledLyricsData={lyricsResult}
      />
    </VirtualDesktop1280>
  );
};

/* ============================================================================
 * ACT 8 (171.96s - 183.49s): SONG ENDING TRIPLE FLASH MONTAGE
 * 171.96 -> 175.89: Şu Anki Saat Tasarımı (HH:MM:SS across sharp styles)
 * 175.89 -> 179.47: Temalar (3D Stepped Carousel + Grid bursts)
 * 179.47 -> 183.49: Müzik (Turntable -> Sing -> CoverFlow 3D rapid beat cuts)
 * ========================================================================== */
interface RealFinaleMontageActProps {
  t: number;
  clockEvent: CountdownEvent;
  clockTime: TimeRemaining;
  audioTime: number;
  lyricsResult: LyricsResult | null;
}

const FINALE_CLOCK_CUTS: { theme: string; style: CountdownStyle }[] = [
  { theme: 'jjk', style: 'countTo' },
  { theme: 'kijigo', style: 'flip' },
  { theme: 'rezero', style: 'orbital' },
  { theme: 'yoasobi', style: 'monolith' },
  { theme: 'minecraft', style: 'kinetic' },
];

export const RealFinaleMontageAct: React.FC<RealFinaleMontageActProps> = ({
  t,
  clockEvent,
  clockTime,
  audioTime,
  lyricsResult,
}) => {
  const tralalaIndex = KEYNOTE_CRATE_TRACKS.length - 1;

  // 1) 171.96s -> 175.89s: Hızlıca Şu Anki Saat Tasarımı (HH:MM:SS)
  const clockCutIdx = Math.min(
    FINALE_CLOCK_CUTS.length - 1,
    Math.max(0, Math.floor((t - 171.96) / 0.78))
  );
  const clockCut = FINALE_CLOCK_CUTS[clockCutIdx];
  const clockCutTheme = resolveKeynoteTheme(clockCut.theme);
  const clockCutEvent = useMemo<CountdownEvent>(
    () => ({
      ...clockEvent,
      id: 'preset-current-time',
      title: 'Şu Anki Saat',
      theme: clockCutTheme.id,
      style: clockCut.style,
    }),
    [clockEvent, clockCutTheme.id, clockCut.style]
  );

  if (t < 175.89) {
    return (
      <VirtualDesktop1280>
        <AmbientBackground theme={clockCutTheme} isFullscreen={true} contained={true} />
        <main className="flex-1 flex flex-col justify-center items-center relative z-10 w-full h-full px-4 overflow-hidden">
          <CountdownDisplay
            event={clockCutEvent}
            time={clockTime}
            theme={clockCutTheme}
            soundEnabled={false}
            isFullscreen={true}
            onToggleSound={noop}
            onToggleFullscreen={noop}
            onChangeStyle={noop}
            onEdit={noop}
            onShare={noop}
            onToggleMilliseconds={noop}
            disableFullscreenListeners={true}
          />
        </main>
      </VirtualDesktop1280>
    );
  }

  // 2) 175.89s -> 179.47s: Hızlıca Temalar (3D Carousel + Theme Palette Pop)
  if (t < 179.47) {
    const themeFlashOrder: ThemeId[] = ['violet', 'dustypink', 'gold', 'cyber', 'crimson', 'aurora'];
    const flashStep = Math.max(0, Math.floor((t - 175.89) / 0.6));
    const activeT = THEMES[themeFlashOrder[flashStep % themeFlashOrder.length]] || THEMES.aurora;
    return (
      <VirtualDesktop1280>
        <AmbientBackground theme={activeT} contained={true} />
        <TopNav
          currentTheme={activeT.id}
          activeView="themes"
          onNavigate={noop}
          onOpenCreateModal={noop}
        />
        <main className="flex-1 flex flex-col items-center justify-start relative z-10 w-full max-w-7xl px-4 mx-auto overflow-hidden">
          <ThemesView
            currentTheme={activeT.id}
            onSelectTheme={noop}
            onBackToDisplay={noop}
            ambientEnabled={false}
            keynoteCarouselIndex={flashStep}
            extraThemes={KEYNOTE_SPECIAL_THEMES}
          />
        </main>
      </VirtualDesktop1280>
    );
  }

  // 3) 179.47s -> 183.49s: Hızlıca Müzik (Turntable -> Sing -> CoverFlow 3D)
  const musicBeat = Math.max(0, Math.floor((t - 179.47) / 1.0));
  const useCrate = musicBeat >= 2;
  const useSing = musicBeat === 1;

  return (
    <VirtualDesktop1280>
      <FullscreenTurntableModal
        isOpen={true}
        onClose={noop}
        onMinimize={noop}
        activeTrack={TRALALA_TRACK}
        activeColors={TRALALA_TRACK.colors}
        isPlaying={true}
        currentTime={audioTime}
        duration={TRALALA_TRACK.durationSec}
        isShuffle={false}
        isRepeat={false}
        onTogglePlayPause={noop}
        onNext={noop}
        onPrevious={noop}
        onToggleShuffle={noop}
        onToggleRepeat={noop}
        onSeek={noop}
        onSelectTrack={noop}
        crateTracks={KEYNOTE_CRATE_TRACKS}
        searchQuery=""
        onSearchQueryChange={noop}
        searchResults={KEYNOTE_CRATE_TRACKS}
        isSearchingOnline={false}
        onHoverTrack={noop}
        embedded={true}
        controlledView={useCrate ? 'crate3d' : 'turntable'}
        controlledCrateLayout="shelf"
        controlledSingActive={useSing}
        controlledCrateIndex={musicBeat === 2 ? 2 : tralalaIndex}
        controlledLyricsData={lyricsResult}
      />
    </VirtualDesktop1280>
  );
};
