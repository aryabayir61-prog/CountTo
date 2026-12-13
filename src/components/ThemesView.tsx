import React from 'react';
import { Check, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { ThemeConfig, ThemeId } from '../types/countdown';
import { THEMES } from '../utils/themes';
import { playThemeSound, playHoverClickSound } from '../utils/audio';
import { recordThemeSelection } from '../utils/themeRecommendations';
import { RecommendedThemesSlider } from './RecommendedThemesSlider';
import { ThemesCollectionsSection } from './ThemesCollectionsSection';

interface ThemesViewProps {
  currentTheme: ThemeId;
  onSelectTheme: (themeId: ThemeId) => void;
  onBackToDisplay: () => void;
  ambientEnabled?: boolean;
  onToggleAmbient?: () => void;
  keynoteScatterProgress?: number;
  keynoteGridOnly?: boolean;
  keynoteCarouselIndex?: number;
  extraThemes?: ThemeConfig[];
}

const SCATTER_OFFSETS: {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
}[] = [
  { x: -240, y: -155, z: 160, rx: 24, ry: -32, rz: -14, scale: 1.06 },
  { x: 35, y: -215, z: 220, rx: 30, ry: 12, rz: 7, scale: 1.12 },
  { x: 255, y: -140, z: 150, rx: 18, ry: 34, rz: 16, scale: 1.05 },
  { x: -310, y: 20, z: 130, rx: -16, ry: -36, rz: -10, scale: 0.96 },
  { x: 10, y: 45, z: 280, rx: -22, ry: 10, rz: -6, scale: 1.16 },
  { x: 295, y: -15, z: 185, rx: -14, ry: 28, rz: 13, scale: 1.08 },
  { x: -220, y: 185, z: 120, rx: -28, ry: -24, rz: 10, scale: 0.94 },
  { x: -25, y: 205, z: 195, rx: -24, ry: -12, rz: -9, scale: 1.04 },
  { x: 235, y: 165, z: 170, rx: -20, ry: 30, rz: -12, scale: 1.02 },
];

function easeOutQuint(v: number): number {
  const x = Math.max(0, Math.min(1, v));
  return 1 - Math.pow(1 - x, 5);
}

export const ThemesView: React.FC<ThemesViewProps> = ({
  currentTheme,
  onSelectTheme,
  onBackToDisplay,
  ambientEnabled = false,
  onToggleAmbient,
  keynoteScatterProgress,
  keynoteGridOnly = false,
  keynoteCarouselIndex,
  extraThemes = [],
}) => {
  const baseThemes = Object.values(THEMES);
  const allThemes = extraThemes.length > 0 ? [...extraThemes, ...baseThemes] : baseThemes;
  const activeThemeConfig = THEMES[currentTheme] || THEMES.aurora;
  const isScatterControlled = keynoteScatterProgress !== undefined;

  const handleCardClick = (tid: ThemeId) => {
    recordThemeSelection(tid);
    onSelectTheme(tid);
    if (!THEMES[tid]?.videoBackground) {
      playThemeSound(tid);
    }
  };

  return (
    <div
      className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 z-10 select-none"
      style={isScatterControlled ? { perspective: '1500px' } : undefined}
    >
      {/* Sizin İçin Önerdiğimiz CountTo Temaları 3D Carousel Slider */}
      {!keynoteGridOnly && (
        <RecommendedThemesSlider
          currentTheme={currentTheme}
          onSelectTheme={onSelectTheme}
          controlledActiveIndex={keynoteCarouselIndex}
        />
      )}

      {/* Clean Divider & Section Header */}
      <div
        className={`mb-6 sm:mb-8 ${
          keynoteGridOnly ? 'pt-0' : 'pt-3 sm:pt-4 border-t border-white/10'
        } flex items-center justify-between transition-opacity duration-300`}
        style={
          isScatterControlled
            ? { opacity: easeOutQuint(Math.max(0.25, keynoteScatterProgress ?? 1)) }
            : undefined
        }
      >
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-cyan-400" />
            <span>Tüm Görsel Renk Temaları</span>
          </h2>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Geri sayım ekranınız için tasarlanmış sinematik renk ve atmosfer temaları
          </p>
        </div>
        <span className="text-xs font-semibold text-neutral-400 bg-white/5 border border-white/10 px-3 py-1 rounded-full">
          {allThemes.length} Tema
        </span>
      </div>

      {/* Grid of Themes - Expansive 3 Columns with Generous Width */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7"
        style={isScatterControlled ? { transformStyle: 'preserve-3d' } : undefined}
      >
        {allThemes.map((t, idx) => {
          const tid = t.id;
          const isSelected = tid === currentTheme && idx >= extraThemes.length;

          let scatterStyle: React.CSSProperties | undefined;
          if (isScatterControlled) {
            const pRaw = keynoteScatterProgress ?? 1;
            const stagger = (idx % 9) * 0.045;
            const localP = easeOutQuint(
              Math.max(0, Math.min(1, (pRaw - stagger) / Math.max(0.15, 1 - stagger)))
            );
            const inv = 1 - localP;
            const off = SCATTER_OFFSETS[idx % SCATTER_OFFSETS.length];
            const tx = (off.x * inv).toFixed(1);
            const ty = (off.y * inv).toFixed(1);
            const tz = (off.z * inv).toFixed(1);
            const rx = (off.rx * inv).toFixed(1);
            const ry = (off.ry * inv).toFixed(1);
            const rz = (off.rz * inv).toFixed(1);
            const sc = (1 + (off.scale - 1) * inv).toFixed(3);
            scatterStyle = {
              transform: `translate3d(${tx}px, ${ty}px, ${tz}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${sc})`,
              transformStyle: 'preserve-3d',
              opacity: Math.min(1, 0.45 + localP * 0.55),
              boxShadow: isSelected
                ? `0 18px 40px -12px ${t.glow}`
                : inv > 0.04
                  ? `0 24px 48px -12px ${t.glow}`
                  : undefined,
            };
          } else if (isSelected) {
            scatterStyle = {
              boxShadow: `0 18px 40px -12px ${t.glow}`,
            };
          }

          return (
            <div
              key={`${tid}-${idx}`}
              onClick={() => handleCardClick(tid)}
              onMouseEnter={() => playHoverClickSound()}
              className={`group cursor-pointer rounded-3xl border p-6 ${
                isScatterControlled ? '' : 'transition-all duration-300'
              } relative overflow-hidden bg-black/35 backdrop-blur-xl ${
                isSelected
                  ? 'border-white/50 ring-2 ring-white/20 shadow-2xl scale-[1.01]'
                  : 'border-white/10 hover:border-white/25'
              }`}
              style={scatterStyle}
            >
              {/* Preview Sphere or Video Cover Thumbnail */}
              <div className="relative h-32 sm:h-36 w-full rounded-2xl overflow-hidden mb-5 border border-white/10 flex items-center justify-center">
                {t.videoBackground ? (
                  <>
                    <img
                      src={t.videoBackground.thumbnailUrl}
                      alt={t.name}
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (t.videoBackground && img.src !== t.videoBackground.thumbnailFallbackUrl) {
                          img.src = t.videoBackground.thumbnailFallbackUrl;
                        }
                      }}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/20" />
                    {t.videoBackground.hasCornerWatermark && (
                      <>
                        <div
                          className="absolute bottom-0 left-0 w-36 h-12 pointer-events-none"
                          style={{
                            backdropFilter: 'blur(18px)',
                            WebkitBackdropFilter: 'blur(18px)',
                            maskImage:
                              'radial-gradient(ellipse 90% 85% at 15% 85%, #000 48%, rgba(0,0,0,0.7) 72%, transparent 100%)',
                            WebkitMaskImage:
                              'radial-gradient(ellipse 90% 85% at 15% 85%, #000 48%, rgba(0,0,0,0.7) 72%, transparent 100%)',
                          }}
                        />
                        <div className="absolute bottom-2 left-2 px-2.5 py-0.5 bg-white/10 backdrop-blur-md border border-white/15 rounded-full flex items-center gap-1.5 z-10">
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: t.primary }}
                          />
                          <span className="text-[10px] font-medium tracking-wide text-white/90 whitespace-nowrap">
                            CountTo Special Theme
                          </span>
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <div
                      className="absolute inset-0 opacity-80"
                      style={{ background: t.bgGradient }}
                    />
                    <div
                      className="w-20 h-20 rounded-full blur-xl opacity-80 transition-transform duration-300 group-hover:scale-125"
                      style={{ backgroundColor: t.primary }}
                    />
                    <div
                      className="w-14 h-14 rounded-full blur-lg opacity-70 -ml-6"
                      style={{ backgroundColor: t.secondary }}
                    />
                  </>
                )}
                {/* Sample numbers preview - Guaranteed single line with whitespace-nowrap */}
                <div className="relative z-10 font-mono-numbers text-2xl sm:text-3xl font-black text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] whitespace-nowrap tracking-wide flex items-center justify-center gap-2 select-none">
                  <span>07</span>
                  <span className="text-white/50 font-light text-xl sm:text-2xl pb-0.5">:</span>
                  <span>42</span>
                  <span className="text-white/50 font-light text-xl sm:text-2xl pb-0.5">:</span>
                  <span>19</span>
                </div>
              </div>

              {/* Title & Selection */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-bold text-base sm:text-lg text-white truncate tracking-tight">
                    {t.name}
                  </h3>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span 
                      className="w-3.5 h-3.5 rounded-full inline-block border border-white/20 shrink-0"
                      style={{ backgroundColor: t.primary }}
                    />
                    <span 
                      className="w-3.5 h-3.5 rounded-full inline-block border border-white/20 shrink-0"
                      style={{ backgroundColor: t.secondary }}
                    />
                    <span className="text-xs text-neutral-400 capitalize">{tid.replace(/_/g, ' ')}</span>
                  </div>
                </div>

                {isSelected ? (
                  <div 
                    className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-950 font-bold shadow-md shrink-0"
                    style={{ backgroundColor: t.primary }}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                ) : (
                  <span className="text-xs font-semibold px-3.5 py-1.5 rounded-full bg-white/5 group-hover:bg-white/15 text-neutral-400 group-hover:text-white border border-white/5 transition-all shrink-0">
                    Seç
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Minik Ambiyans Sesi Açma / Kapatma Switchi */}
      {onToggleAmbient && (
        <div className="mt-8 p-3.5 sm:p-4 rounded-2xl bg-black/40 backdrop-blur-xl border border-white/10 max-w-md mx-auto shadow-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div 
              className={`p-2 sm:p-2.5 rounded-xl border transition-all ${
                ambientEnabled ? 'border-white/20 shadow-md' : 'border-white/5 bg-white/5 text-neutral-500'
              }`}
              style={
                ambientEnabled
                  ? { backgroundColor: `${activeThemeConfig.primary}25`, color: activeThemeConfig.primary }
                  : undefined
              }
            >
              {ambientEnabled ? (
                <Volume2 className="w-4 h-4 animate-pulse" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </div>
            <div>
              <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                <span>Arka Plan Ambiyans Sesi</span>
                {ambientEnabled && (
                  <span 
                    className="w-1.5 h-1.5 rounded-full inline-block animate-ping" 
                    style={{ backgroundColor: activeThemeConfig.primary }} 
                  />
                )}
              </div>
              <p className="text-[11px] text-neutral-400 leading-tight">
                Seçili temanın kısık sesli, uzun ve süzülen kozmik akor akışı
              </p>
            </div>
          </div>

          {/* Smooth Toggle Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={ambientEnabled}
            onClick={onToggleAmbient}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              ambientEnabled ? 'bg-cyan-400' : 'bg-neutral-800'
            }`}
            style={ambientEnabled ? { backgroundColor: activeThemeConfig.primary } : undefined}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-neutral-950 shadow-md ring-0 transition duration-200 ease-in-out ${
                ambientEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      )}

      {/* Koleksiyonlar & İlham Blogu (En Altta) */}
      <ThemesCollectionsSection
        currentTheme={currentTheme}
        onSelectTheme={onSelectTheme}
        onBackToDisplay={onBackToDisplay}
      />

      {/* Return Button */}
      <div className="mt-12 text-center pb-8">
        <button
          onClick={onBackToDisplay}
          className="px-6 py-2.5 rounded-full bg-black/40 border border-white/15 hover:bg-black/60 hover:border-white/30 backdrop-blur-xl text-white font-semibold text-xs shadow-xl transition-all hover:scale-105 active:scale-95 cursor-pointer"
        >
          Geri Sayım Ekranına Dön
        </button>
      </div>
    </div>
  );
};
