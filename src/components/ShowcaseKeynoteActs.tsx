import React, { useMemo } from 'react';
import {
  Calendar,
  MapPin,
  Music,
  CloudSun,
  Wind,
} from 'lucide-react';
import {
  CountdownEvent,
  CountdownStyle,
  ThemeConfig,
  TimeRemaining,
} from '../types/countdown';
import { StickyNote } from '../types/stickyNote';
import { TurkeyCurrentTime, formatLocaleDate, getTurkishRelativeTime } from '../utils/time';
import { THEMES } from '../utils/themes';
import { PRESET_SONGS, SongTrack } from '../utils/trackConstants';
import { RealWeatherBundle } from '../utils/weatherService';
import { LyricsResult } from '../utils/lyricsService';
import { CountToLogo } from './CountToLogo';
import { AnimatedWeatherIcon } from './AnimatedWeatherIcon';
import { StickyNoteItem } from './StickyNoteItem';
import { CountToRollView } from './styles/CountToRollView';
import { FlipCardView } from './styles/FlipCardView';
import { OrbitalRingsView } from './styles/OrbitalRingsView';
import { KineticRollView } from './styles/KineticRollView';
import { MonolithView } from './styles/MonolithView';

export const TRALALA_TRACK: SongTrack =
  PRESET_SONGS.find((s) => s.id === 'tralala-manifest') || PRESET_SONGS[3];

export function renderRealStyleEngine(
  style: CountdownStyle,
  time: TimeRemaining,
  theme: ThemeConfig,
  hideDays: boolean
) {
  switch (style) {
    case 'flip':
      return (
        <FlipCardView
          time={time}
          theme={theme}
          showMilliseconds={false}
          hideDays={hideDays}
          isVertical={false}
        />
      );
    case 'orbital':
      return (
        <OrbitalRingsView
          time={time}
          theme={theme}
          showMilliseconds={false}
          hideDays={hideDays}
          isVertical={false}
        />
      );
    case 'kinetic':
      return (
        <KineticRollView
          time={time}
          theme={theme}
          showMilliseconds={false}
          hideDays={hideDays}
          isVertical={false}
        />
      );
    case 'monolith':
      return (
        <MonolithView
          time={time}
          theme={theme}
          showMilliseconds={false}
          hideDays={hideDays}
          isVertical={false}
        />
      );
    case 'countTo':
    default:
      return (
        <CountToRollView
          time={time}
          theme={theme}
          showMilliseconds={false}
          hideDays={hideDays}
          isVertical={false}
        />
      );
  }
}

interface DynamicMusicCapsuleProps {
  audioTime: number;
  isPlaying: boolean;
}

export const DynamicMusicCapsule: React.FC<DynamicMusicCapsuleProps> = ({
  audioTime,
  isPlaying,
}) => {
  const pulse = isPlaying ? 0.65 + 0.35 * Math.sin(audioTime * 8.2) : 0.4;
  return (
    <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-black/85 border border-white/15 shadow-2xl backdrop-blur-xl">
      <img
        src={TRALALA_TRACK.albumCover}
        alt={TRALALA_TRACK.name}
        referrerPolicy="no-referrer"
        className="w-5 h-5 rounded-full object-cover shrink-0"
      />
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-[11px] font-semibold text-white truncate max-w-[96px]">
          {TRALALA_TRACK.name}
        </span>
        <span className="text-[10px] text-neutral-400 truncate">
          {TRALALA_TRACK.artist}
        </span>
      </div>
      <div className="flex items-end gap-[2px] h-3 pl-1" aria-hidden="true">
        {[0.7, 1.0, 0.55, 0.85].map((h, i) => (
          <span
            key={i}
            className="w-[2px] rounded-full bg-fuchsia-400 transition-transform duration-150"
            style={{
              height: `${Math.round(4 + 8 * h * (i % 2 === 0 ? pulse : 1.15 - pulse * 0.4))}px`,
            }}
          />
        ))}
      </div>
    </div>
  );
};

interface Act1ScreenProps {
  t: number;
  activeEvent: CountdownEvent;
  activeTheme: ThemeConfig;
  effectiveLiveTime: TimeRemaining;
  isClockMode: boolean;
  trClock: TurkeyCurrentTime;
  weatherBundle: RealWeatherBundle | null;
}

export const Act1LockscreenStage: React.FC<Act1ScreenProps> = ({
  t,
  activeEvent,
  activeTheme,
  effectiveLiveTime,
  isClockMode,
  trClock,
  weatherBundle,
}) => {
  const hh = String(trClock.hours).padStart(2, '0');
  const mm = String(trClock.minutes).padStart(2, '0');
  const ss = String(trClock.seconds).padStart(2, '0');
  const showNotif = t >= 4.2;

  return (
    <div className="relative w-full h-full flex flex-col justify-between p-6 sm:p-8 overflow-hidden select-none">
      {/* Real Theme Backdrop */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{ background: activeTheme.bgGradient }}
      />
      {activeTheme.videoBackground?.thumbnailUrl && (
        <img
          src={activeTheme.videoBackground.thumbnailUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55 brightness-90"
        />
      )}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 35% 30%, rgba(56,189,248,0.22) 0%, rgba(4,8,18,0.68) 78%)',
        }}
      />

      {/* Top Row: Real Date + Large Tall Condensed Lockscreen Clock + Status */}
      <div className="relative z-10 flex items-start justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs sm:text-sm font-medium text-white/80 tracking-tight">
            {trClock.dateFormatted}
          </p>
          <div className="font-bold tracking-[-0.04em] leading-[0.86] text-white text-6xl sm:text-[88px] font-mono-numbers drop-shadow-[0_8px_28px_rgba(0,0,0,0.45)]">
            {hh}:{mm}
          </div>
          <p className="text-[11px] font-mono-numbers text-white/60 pl-0.5">
            {activeEvent.title} ·{' '}
            {isClockMode ? `${hh}:${mm}:${ss}` : getTurkishRelativeTime(activeEvent.targetDate)}
          </p>

          {/* Real Notification Capsule directly below Lockscreen Time */}
          <div
            className="mt-3 max-w-[300px] rounded-2xl bg-neutral-900/78 backdrop-blur-2xl border border-white/15 px-3.5 py-2.5 shadow-2xl transition-all duration-500"
            style={{
              opacity: showNotif ? 1 : 0,
              transform: showNotif ? 'translateY(0)' : 'translateY(8px)',
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-2 min-w-0">
                <CountToLogo theme={activeTheme} size="xs" showWordmark={false} />
                <span className="text-xs font-semibold text-white truncate">
                  {activeEvent.title}
                </span>
              </div>
              <span className="text-[10px] font-mono-numbers text-white/55 shrink-0">
                {hh}:{mm}
              </span>
            </div>
            <p className="text-[11px] text-white/75 leading-snug">
              {weatherBundle
                ? `${weatherBundle.notification.temperature}°C · ${weatherBundle.notification.message}`
                : `${formatLocaleDate(activeEvent.targetDate)} hedefi canlı olarak sayılıyor.`}
            </p>
          </div>
        </div>

        {/* Center/Right Live Real Countdown Engine Preview */}
        <div className="hidden sm:flex flex-col items-end justify-start pt-2 opacity-90 scale-[0.72] origin-top-right">
          {renderRealStyleEngine(
            activeEvent.style,
            effectiveLiveTime,
            activeTheme,
            isClockMode
          )}
        </div>
      </div>

      {/* Bottom Real Liquid Glass Control Capsule */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-4 py-2 rounded-full bg-black/55 backdrop-blur-2xl border border-white/15 shadow-xl">
        <div className="flex items-center gap-2.5 min-w-0">
          <CountToLogo theme={activeTheme} size="xs" showWordmark={true} />
          <span className="text-white/25 text-xs">·</span>
          <span className="text-[11px] font-medium text-neutral-300 truncate max-w-[140px]">
            {activeEvent.title}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-[10px] font-medium text-white/90">
            <Music className="w-3 h-3 text-fuchsia-400" />
            <span>{TRALALA_TRACK.name}</span>
          </div>
          <span className="text-[11px] font-mono-numbers text-neutral-200 tabular-nums">
            {hh}:{mm}:{ss}
          </span>
        </div>
      </div>
    </div>
  );
};

interface Act2WeatherStageProps {
  t: number;
  activeTheme: ThemeConfig;
  trClock: TurkeyCurrentTime;
  weatherBundle: RealWeatherBundle | null;
  audioTime: number;
}

export const Act2WeatherStage: React.FC<Act2WeatherStageProps> = ({
  t,
  activeTheme,
  trClock,
  weatherBundle,
  audioTime,
}) => {
  // 14.0 -> 16.5: Blur-to-crisp desktop reveal
  // 16.5 -> 21.0: Cut A (Current Live Open-Meteo Sky)
  // 21.0 -> 25.5: Cut B (Hourly Progression / Precipitation & Wind Cut)
  // 25.5 -> 30.0: Cut C (Real FullscreenWeatherToast Notification Reveal)
  if (t < 16.5) {
    const crispProgress = Math.max(0, Math.min(1, (t - 14.3) / 1.8));
    const blurPx = (1 - crispProgress) * 26;
    return (
      <div className="relative w-full h-full flex flex-col justify-between p-6 overflow-hidden bg-[#03152e]">
        <div
          className="absolute inset-0 transition-transform duration-300"
          style={{
            filter: `blur(${blurPx.toFixed(1)}px)`,
            transform: `scale(${1.08 - crispProgress * 0.08})`,
            background:
              'radial-gradient(circle at 52% 45%, #38bdf8 0%, #0284c7 28%, #07224d 58%, #020817 100%)',
          }}
        >
          <div className="absolute inset-10 rounded-full border border-sky-200/25 opacity-60" />
          <div className="absolute inset-20 rounded-full border border-white/15 opacity-50" />
        </div>

        <div
          className="relative z-10 flex justify-center pt-1"
          style={{ opacity: crispProgress }}
        >
          <DynamicMusicCapsule audioTime={audioTime} isPlaying={true} />
        </div>

        <div
          className="relative z-10 flex items-center justify-between px-4 py-2 rounded-full bg-black/55 backdrop-blur-2xl border border-white/15 shadow-xl"
          style={{ opacity: crispProgress }}
        >
          <CountToLogo theme={activeTheme} size="xs" showWordmark={true} />
          <div className="flex items-center gap-3 text-[11px] font-mono-numbers text-white/85">
            <span>{activeTheme.name}</span>
            <span>
              {String(trClock.hours).padStart(2, '0')}:
              {String(trClock.minutes).padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>
    );
  }

  const cutIndex = t < 21.0 ? 0 : t < 25.5 ? 1 : 2;
  const hourly = weatherBundle?.hourly || [];
  const activeSlice = hourly[cutIndex] || hourly[0] || null;
  const displayTemp =
    activeSlice?.temperature ?? weatherBundle?.notification.temperature ?? null;
  const displayIcon =
    cutIndex === 2
      ? weatherBundle?.notification.iconType ?? 'sun'
      : activeSlice?.iconType ?? weatherBundle?.notification.iconType ?? 'sun';

  const atmosphereGradients = [
    'linear-gradient(155deg, #0369a1 0%, #0ea5e9 48%, #0284c7 100%)',
    'linear-gradient(160deg, #091326 0%, #172554 55%, #0f172a 100%)',
    'linear-gradient(155deg, #0f172a 0%, #1e293b 52%, #0c4a6e 100%)',
  ];

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between p-6 overflow-hidden select-none"
      style={{ background: atmosphereGradients[cutIndex] }}
    >
      {/* Subtle weather texture layer */}
      {cutIndex === 1 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'repeating-linear-gradient(108deg, transparent, transparent 18px, rgba(186,230,253,0.45) 18px, rgba(186,230,253,0.45) 19px)',
          }}
        />
      )}
      {cutIndex === 2 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.9) 1.5px, transparent 1.5px)',
            backgroundSize: '28px 28px',
          }}
        />
      )}

      {/* Top Center: Real Dynamic Music Capsule */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/80">
          <MapPin className="w-3.5 h-3.5 text-sky-200" />
          <span>Açık-Kaynak Open-Meteo</span>
        </div>
        <DynamicMusicCapsule audioTime={audioTime} isPlaying={true} />
        <div className="text-[11px] font-mono-numbers text-white/80">
          {String(trClock.hours).padStart(2, '0')}:
          {String(trClock.minutes).padStart(2, '0')}
        </div>
      </div>

      {/* Center: Oversized Live Temperature + Real AnimatedWeatherIcon or Toast Notification */}
      {cutIndex < 2 ? (
        <div className="relative z-10 my-auto flex flex-col items-center text-center">
          <div className="flex items-center gap-5">
            <AnimatedWeatherIcon type={displayIcon} variant="toast" size={66} />
            <span className="text-6xl sm:text-[84px] font-light tracking-tighter text-white font-mono-numbers leading-none">
              {displayTemp !== null ? `${displayTemp}°` : `${trClock.hours}:${String(trClock.minutes).padStart(2, '0')}`}
            </span>
          </div>
          <p className="mt-2.5 text-sm sm:text-base font-medium text-white/90">
            {weatherBundle
              ? cutIndex === 0
                ? weatherBundle.notification.message
                : `${activeSlice?.hourLabel || 'Sonraki Saat'} · Yağış İhtimali %${activeSlice?.precipProb ?? 0}`
              : 'Gerçek zamanlı konum hava tahmini hazırlanıyor'}
          </p>
        </div>
      ) : (
        <div className="relative z-10 my-auto flex flex-col items-center justify-center">
          {/* Genuine CountTo FullscreenWeatherToast Bubble inside Screen */}
          <div className="w-full max-w-md bg-white text-neutral-900 rounded-2xl px-5 py-4 shadow-2xl border border-black/5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-neutral-400">
                  {weatherBundle?.notification.header || 'CountTo Hava Durumu'}
                </span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-bold text-base tracking-tight text-neutral-900">
                    {weatherBundle?.notification.message || 'Canlı Atmosfer Takibi'}
                  </span>
                  {weatherBundle && (
                    <span className="text-sm font-medium text-neutral-500 font-mono-numbers">
                      {weatherBundle.notification.temperature}°C
                    </span>
                  )}
                </div>
              </div>
              <AnimatedWeatherIcon type={displayIcon} variant="toast" size={44} />
            </div>
            <div className="w-full h-[2px] bg-neutral-100 rounded-full overflow-hidden mt-3">
              <div
                className="h-full bg-neutral-900/35 transition-all duration-300"
                style={{ width: `${Math.max(10, 100 - ((t - 25.5) / 4.5) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Bottom Real Hourly Open-Meteo Cards (or genuine status when offline) */}
      <div className="relative z-10 grid grid-cols-4 gap-2.5">
        {hourly.length > 0 ? (
          hourly.map((pt, idx) => (
            <div
              key={pt.hourLabel}
              className={`rounded-2xl px-3 py-2.5 backdrop-blur-xl border flex items-center justify-between ${
                idx === cutIndex
                  ? 'bg-white/22 border-white/40'
                  : 'bg-black/28 border-white/15'
              }`}
            >
              <div>
                <p className="text-[10px] font-mono-numbers text-white/70">
                  {pt.hourLabel}
                </p>
                <p className="text-sm font-bold text-white font-mono-numbers">
                  {pt.temperature}°
                </p>
              </div>
              <AnimatedWeatherIcon type={pt.iconType} variant="toast" size={24} />
            </div>
          ))
        ) : (
          <div className="col-span-4 rounded-2xl px-4 py-2.5 bg-black/30 border border-white/15 flex items-center justify-between text-xs text-white/80">
            <span className="inline-flex items-center gap-2">
              <CloudSun className="w-4 h-4 text-sky-300" />
              <span>Open-Meteo Gerçek Hava Servisi</span>
            </span>
            <span className="font-mono-numbers">
              <Wind className="w-3.5 h-3.5 inline mr-1" />
              Canlı Bağlantı
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

interface Act3WindowsStageProps {
  t: number;
  events: CountdownEvent[];
  activeEvent: CountdownEvent;
  activeTheme: ThemeConfig;
  effectiveLiveTime: TimeRemaining;
  isClockMode: boolean;
  stickyNote: StickyNote;
  audioTime: number;
}

export const Act3WindowsStage: React.FC<Act3WindowsStageProps> = ({
  t,
  events,
  activeEvent,
  activeTheme,
  effectiveLiveTime,
  isClockMode,
  stickyNote,
  audioTime,
}) => {
  const isMultitaskingView = t >= 38.0;

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#e8eef7]">
      {/* Subtle Clean Studio Sky Gradient Backdrop inside Laptop */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 25% 25%, #ffffff 0%, #dbeafe 52%, #bfdbfe 100%)',
        }}
      />

      {!isMultitaskingView ? (
        /* Macro Floating Windows: Real StickyNoteItem + Real CountdownList + Mini Tralala Player */
        <div className="relative z-10 w-full h-full p-5 sm:p-6 flex items-center justify-between gap-4">
          {/* Left Floating Window: Genuine StickyNoteItem */}
          <div className="relative w-[270px] h-[270px] shrink-0 hidden sm:block pointer-events-none">
            <StickyNoteItem
              note={{ ...stickyNote, x: 0, y: 0, width: 264, height: 256 }}
              theme={activeTheme}
              onUpdate={() => {}}
              onDelete={() => {}}
              onAddAnother={() => {}}
              onBringToFront={() => {}}
            />
          </div>

          {/* Right Overlapping Clean White CountTo Events Window */}
          <div className="flex-1 h-full max-h-[340px] rounded-2xl bg-white/88 backdrop-blur-2xl border border-black/10 shadow-[0_24px_60px_rgba(15,23,42,0.14)] flex flex-col overflow-hidden">
            {/* Crisp Window Titlebar (- □ × like LunariaOS) */}
            <div className="px-4 py-2.5 border-b border-black/8 flex items-center justify-between bg-white/60">
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-sky-600" />
                <span className="text-xs font-semibold text-neutral-900">
                  Etkinlikler · {events.length} Kayıtlı Geri Sayım
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-neutral-500">
                <span className="w-4 h-4 rounded-full bg-neutral-200/80 flex items-center justify-center">
                  –
                </span>
                <span className="w-4 h-4 rounded-full bg-neutral-200/80 flex items-center justify-center">
                  □
                </span>
                <span className="w-4 h-4 rounded-full bg-neutral-200/80 flex items-center justify-center">
                  ×
                </span>
              </div>
            </div>

            {/* Real Registered Events Rows */}
            <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-hidden">
              {events.slice(0, 4).map((ev) => {
                const evTheme = THEMES[ev.theme] || activeTheme;
                const isEvClock = ev.id === 'preset-current-time';
                return (
                  <div
                    key={ev.id}
                    className="rounded-xl p-3 bg-neutral-50/90 border border-black/8 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-neutral-900 truncate">
                        {ev.title}
                      </span>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: evTheme.primary }}
                      />
                    </div>
                    <div className="text-[11px] font-medium text-neutral-500 truncate">
                      {isEvClock
                        ? 'Canlı Türkiye Saati'
                        : getTurkishRelativeTime(ev.targetDate)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Mini Tralala Audio Bar */}
            <div className="mt-auto px-4 py-2.5 border-t border-black/8 bg-neutral-100/75 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src={TRALALA_TRACK.albumCover}
                  alt={TRALALA_TRACK.name}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-lg object-cover"
                />
                <div>
                  <p className="text-xs font-bold text-neutral-900 leading-tight">
                    {TRALALA_TRACK.name}
                  </p>
                  <p className="text-[10px] text-neutral-500">
                    {TRALALA_TRACK.artist}
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-mono-numbers text-neutral-500">
                {Math.floor(audioTime / 60)}:
                {String(Math.floor(audioTime % 60)).padStart(2, '0')}
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* Multitasking 3-View Stack after Whip-Pan: Geri Sayım · Etkinlikler · Temalar */
        <div className="relative z-10 w-full h-full p-5 sm:p-6 flex items-center justify-center">
          {/* Rear Window: Temalar */}
          <div className="absolute right-5 top-5 w-[52%] h-[70%] rounded-2xl bg-neutral-900/92 border border-white/15 shadow-2xl p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-white/80">
              <span className="font-semibold">Temalar</span>
              <span className="font-mono-numbers text-[10px]">
                {Object.keys(THEMES).length} Tema
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 my-auto">
              {Object.values(THEMES)
                .slice(0, 6)
                .map((th) => (
                  <div
                    key={th.id}
                    className="h-12 rounded-xl border border-white/15 p-1.5 flex items-end overflow-hidden relative"
                    style={{ background: th.bgGradient }}
                  >
                    {th.videoBackground?.thumbnailUrl && (
                      <img
                        src={th.videoBackground.thumbnailUrl}
                        alt={th.name}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover opacity-75"
                      />
                    )}
                    <span className="relative z-10 text-[9px] font-semibold text-white truncate drop-shadow">
                      {th.name}
                    </span>
                  </div>
                ))}
            </div>
          </div>

          {/* Middle Window: Etkinlikler (Real Saved Events) */}
          <div className="absolute right-14 bottom-4 w-[58%] h-[68%] rounded-2xl bg-neutral-950/92 backdrop-blur-2xl border border-white/15 shadow-2xl p-3.5 flex flex-col justify-between z-10">
            <div className="flex items-center justify-between text-[11px] text-white/85">
              <span className="font-semibold">Etkinlikler</span>
              <span className="font-mono-numbers text-[10px] text-white/60">
                {events.length} Kayıtlı
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 my-auto">
              {events.slice(0, 2).map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl bg-white/[0.06] border border-white/10 p-2.5"
                >
                  <p className="text-[11px] font-semibold text-white truncate">
                    {ev.title}
                  </p>
                  <p className="text-[10px] text-white/60 truncate mt-0.5">
                    {ev.id === 'preset-current-time'
                      ? 'Canlı Türkiye Saati'
                      : getTurkishRelativeTime(ev.targetDate)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Front Main Window: Live CountTo Countdown Stage */}
          <div
            className="relative z-20 w-[68%] h-[78%] -ml-20 -mt-2 rounded-2xl border border-white/20 shadow-[0_28px_70px_rgba(0,0,0,0.48)] overflow-hidden flex flex-col justify-between p-5"
            style={{ background: activeTheme.bgGradient }}
          >
            {activeTheme.videoBackground?.thumbnailUrl && (
              <img
                src={activeTheme.videoBackground.thumbnailUrl}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-45"
              />
            )}
            <div className="relative z-10 flex items-center justify-between text-xs text-white/80">
              <CountToLogo theme={activeTheme} size="xs" showWordmark={true} />
              <span className="font-medium truncate max-w-[160px]">
                {activeEvent.title}
              </span>
            </div>
            <div className="relative z-10 my-auto scale-[0.68] origin-center flex justify-center">
              {renderRealStyleEngine(
                activeEvent.style,
                effectiveLiveTime,
                activeTheme,
                isClockMode
              )}
            </div>
            <div className="relative z-10 flex items-center justify-between text-[10px] text-white/60">
              <span>İki Parmak Çoklu Geçiş</span>
              <span>Geri Sayım · Etkinlikler · Temalar</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface Act4LyricsStageProps {
  t: number;
  audioTime: number;
  lyricsResult: LyricsResult | null;
  lyricsLoading: boolean;
}

export const Act4TralalaLyricsStage: React.FC<Act4LyricsStageProps> = ({
  t,
  audioTime,
  lyricsResult,
  lyricsLoading,
}) => {
  const isLyricsMode = t >= 51.5;

  const activeLyricIndex = useMemo(() => {
    if (!lyricsResult?.found || !lyricsResult.lines.length) return -1;
    const lines = lyricsResult.lines;
    const target = audioTime + 0.25;
    let idx = -1;
    for (let i = 0; i < lines.length; i++) {
      const ts = lines[i].timeSec;
      if (ts !== null && ts <= target) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [lyricsResult, audioTime]);

  if (!isLyricsMode) {
    /* 46.0s -> 51.5s: Tralala Ambient Album Glow Player + Real PRESET_SONGS List */
    return (
      <div className="relative w-full h-full overflow-hidden select-none p-5 sm:p-6 flex items-center gap-4 bg-[#1a0924]">
        <div
          className="absolute inset-0 opacity-75"
          style={{
            background:
              'radial-gradient(circle at 28% 45%, #c026d3 0%, #4a0e4e 45%, #0d0614 100%)',
          }}
        />
        <div className="relative z-10 w-[46%] h-full rounded-2xl bg-black/35 backdrop-blur-2xl border border-white/15 p-4 flex flex-col justify-between">
          <img
            src={TRALALA_TRACK.albumCover}
            alt={TRALALA_TRACK.name}
            referrerPolicy="no-referrer"
            className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl object-cover shadow-2xl mx-auto my-auto"
          />
          <div>
            <p className="text-base font-bold text-white leading-tight">
              {TRALALA_TRACK.name}
            </p>
            <p className="text-xs text-fuchsia-200/80 mt-0.5">
              {TRALALA_TRACK.artist}
            </p>
            <div className="mt-3 w-full h-1 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-fuchsia-400"
                style={{
                  width: `${Math.min(100, (audioTime / TRALALA_TRACK.durationSec) * 100)}%`,
                }}
              />
            </div>
          </div>
        </div>

        <div className="relative z-10 flex-1 h-full rounded-2xl bg-black/30 backdrop-blur-2xl border border-white/12 p-4 flex flex-col justify-between overflow-hidden">
          <p className="text-xs font-semibold text-white/75">
            CountTo Müzik Kütüphanesi
          </p>
          <div className="space-y-2 my-auto">
            {PRESET_SONGS.slice(0, 5).map((song) => {
              const active = song.id === TRALALA_TRACK.id;
              return (
                <div
                  key={song.id}
                  className={`flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-xl transition-colors ${
                    active ? 'bg-white/18 border border-white/20' : 'opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={song.albumCover}
                      alt={song.name}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-md object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">
                        {song.name}
                      </p>
                      <p className="text-[10px] text-white/60 truncate">
                        {song.artist}
                      </p>
                    </div>
                  </div>
                  {active && (
                    <span className="text-[10px] font-mono-numbers text-fuchsia-300 shrink-0">
                      Çalıyor
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  /* 51.5s -> 64.0s: Moody Dark LunariaOS Fullscreen Lyrics Stage powered by real /api/lyrics + LRCLIB */
  const lines = lyricsResult?.lines || [];
  const startIdx = Math.max(0, activeLyricIndex - 1);
  const visibleSlice =
    lines.length > 0 ? lines.slice(startIdx, startIdx + 5) : [];

  return (
    <div className="relative w-full h-full overflow-hidden select-none p-6 sm:p-8 flex items-center justify-between gap-6 bg-[#07070c]">
      <div
        className="absolute inset-0 opacity-65"
        style={{
          background:
            'radial-gradient(circle at 25% 40%, rgba(192,38,211,0.34) 0%, rgba(56,189,248,0.12) 45%, rgba(7,7,12,0.98) 85%)',
        }}
      />

      {/* Left Album Identity */}
      <div className="relative z-10 hidden sm:flex flex-col items-start gap-3 w-[34%] shrink-0">
        <img
          src={TRALALA_TRACK.albumCover}
          alt={TRALALA_TRACK.name}
          referrerPolicy="no-referrer"
          className="w-28 h-28 rounded-2xl object-cover shadow-[0_18px_50px_rgba(192,38,211,0.35)] border border-white/15"
        />
        <div>
          <p className="text-lg font-bold text-white tracking-tight">
            {TRALALA_TRACK.name}
          </p>
          <p className="text-xs text-neutral-400">{TRALALA_TRACK.artist}</p>
        </div>
        <p className="text-[11px] font-mono-numbers text-neutral-500">
          {Math.floor(audioTime / 60)}:
          {String(Math.floor(audioTime % 60)).padStart(2, '0')} /{' '}
          {Math.floor(TRALALA_TRACK.durationSec / 60)}:
          {String(Math.floor(TRALALA_TRACK.durationSec % 60)).padStart(2, '0')}
        </p>
      </div>

      {/* Right Beat-Highlighted Real Synced Lyrics */}
      <div className="relative z-10 flex-1 flex flex-col justify-center gap-3.5 pr-2">
        {lyricsLoading && visibleSlice.length === 0 && (
          <p className="text-sm text-neutral-400">
            Canlı şarkı sözleri senkronize ediliyor...
          </p>
        )}

        {!lyricsLoading && visibleSlice.length === 0 && (
          <div className="space-y-2">
            <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {TRALALA_TRACK.name} — {TRALALA_TRACK.artist}
            </p>
            <p className="text-sm text-neutral-400">
              CountTo Pikap & Canlı Söz Motoru ile ritim senkronu aktif.
            </p>
          </div>
        )}

        {visibleSlice.map((line, offset) => {
          const absoluteIdx = startIdx + offset;
          const isCurrent = absoluteIdx === activeLyricIndex;
          const isPast = absoluteIdx < activeLyricIndex;
          if (line.isInstrumental) {
            return (
              <div
                key={`${absoluteIdx}-inst`}
                className={`text-sm font-medium transition-all duration-300 ${
                  isCurrent ? 'text-fuchsia-300' : 'text-white/25'
                }`}
              >
                • • •
              </div>
            );
          }

          return (
            <p
              key={`${absoluteIdx}-${line.text.slice(0, 12)}`}
              className={`font-bold tracking-tight leading-snug transition-all duration-300 ${
                isCurrent
                  ? 'text-xl sm:text-[26px] scale-[1.03] origin-left'
                  : isPast
                    ? 'text-base sm:text-lg text-white/25'
                    : 'text-base sm:text-lg text-white/35'
              }`}
              style={
                isCurrent
                  ? {
                      backgroundImage:
                        'linear-gradient(90deg, #fde047 0%, #f472b6 50%, #c084fc 100%)',
                      WebkitBackgroundClip: 'text',
                      color: 'transparent',
                      filter: 'drop-shadow(0 0 18px rgba(244,114,182,0.55))',
                    }
                  : undefined
              }
            >
              {line.text}
            </p>
          );
        })}
      </div>
    </div>
  );
};

interface Act45ThemesMontageProps {
  currentTheme: ThemeConfig;
  themeIndex: number;
  totalThemes: number;
  styleForCut: CountdownStyle;
  effectiveLiveTime: TimeRemaining;
  isClockMode: boolean;
}

export const Act45ThemesMontageStage: React.FC<Act45ThemesMontageProps> = ({
  currentTheme,
  themeIndex,
  totalThemes,
  styleForCut,
  effectiveLiveTime,
  isClockMode,
}) => {
  return (
    <div className="relative w-full h-full overflow-hidden select-none flex flex-col justify-between p-5 sm:p-6">
      {/* Real Theme Gradient & Artwork Layer */}
      <div
        className="absolute inset-0"
        style={{ background: currentTheme.bgGradient }}
      />
      {currentTheme.videoBackground?.thumbnailUrl && (
        <>
          <img
            src={currentTheme.videoBackground.thumbnailUrl}
            alt={currentTheme.name}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover brightness-90 saturate-110"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 45%, rgba(4,10,7,0.22) 0%, rgba(4,10,7,0.58) 100%)',
            }}
          />
        </>
      )}

      {/* Ambient Accent Spot */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full blur-[90px] opacity-35"
        style={{ backgroundColor: currentTheme.primary }}
      />

      {/* Top Real Brand + Theme Index */}
      <div className="relative z-10 flex items-center justify-between text-xs text-white/90">
        <CountToLogo theme={currentTheme} size="xs" showWordmark={true} />
        <span className="font-mono-numbers text-[11px] text-white/80">
          {themeIndex + 1} / {totalThemes} · {currentTheme.name}
        </span>
      </div>

      {/* Center Live Genuine CountTo Style Engine */}
      <div className="relative z-10 my-auto scale-[0.76] sm:scale-[0.82] origin-center flex justify-center">
        {renderRealStyleEngine(
          styleForCut,
          effectiveLiveTime,
          currentTheme,
          isClockMode
        )}
      </div>

      {/* Bottom Clean Progress Strip across all themes */}
      <div className="relative z-10 w-full h-1 rounded-full bg-white/15 overflow-hidden">
        <div
          className="h-full transition-all duration-150"
          style={{
            width: `${((themeIndex + 1) / totalThemes) * 100}%`,
            backgroundColor: currentTheme.primary,
          }}
        />
      </div>
    </div>
  );
};

interface Act5InfoWindowProps {
  activeEvent: CountdownEvent;
  activeTheme: ThemeConfig;
  eventsCount: number;
  themesCount: number;
}

export const Act5InfoWindowStage: React.FC<Act5InfoWindowProps> = ({
  activeEvent,
  activeTheme,
  eventsCount,
  themesCount,
}) => {
  const specs = [
    { label: 'Aktif Sayaç', value: activeEvent.title },
    { label: 'Kayıtlı Etkinlik', value: `${eventsCount} Geri Sayım` },
    { label: 'Temalar', value: `${themesCount} Atmosferik Tema` },
    { label: 'Saat Motoru', value: '5 Gerçek Zamanlı Stil' },
    { label: 'Hava Verisi', value: 'Open-Meteo Canlı Konum' },
    { label: 'Ses & Müzik', value: `${PRESET_SONGS.length} Parça + Canlı Söz` },
  ];

  return (
    <div className="relative w-full h-full overflow-hidden select-none flex items-center justify-center p-6 bg-[#f3f5f8]">
      <div
        className="absolute inset-0 opacity-50"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, #dbeafe 0%, #f1f5f9 60%, #e2e8f0 100%)',
        }}
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white/95 backdrop-blur-xl border border-black/10 shadow-[0_24px_64px_rgba(15,23,42,0.12)] overflow-hidden">
        <div className="px-4 py-2.5 border-b border-black/8 flex items-center justify-between">
          <span className="text-xs font-semibold text-neutral-800">
            CountTo Hakkında
          </span>
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-neutral-400">
            <span>–</span>
            <span>□</span>
            <span>×</span>
          </div>
        </div>

        <div className="p-5 sm:p-6 flex flex-col items-center">
          <div className="mb-4 p-3 rounded-2xl bg-neutral-950 shadow-lg">
            <CountToLogo theme={activeTheme} size="md" showWordmark={true} />
          </div>

          <div className="w-full space-y-2">
            {specs.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between px-3.5 py-2 rounded-full bg-neutral-100/90 border border-black/5 text-xs"
              >
                <span className="font-medium text-neutral-500">{item.label}</span>
                <span className="font-semibold text-neutral-900 truncate max-w-[200px]">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
