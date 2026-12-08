import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ArrowRight } from 'lucide-react';
import { ThemeId } from '../types/countdown';
import { THEMES } from '../utils/themes';
import { playThemePromoSlideTick, playThemePromoExitSound } from '../utils/audio';

interface PromoSlideItem {
  id: ThemeId;
  title: string;
  tagline: string;
  accentColor: string;
  bgGradient: string;
  thumbnailUrl: string;
  fallbackUrl: string;
}

const PROMO_THEME_IDS: ThemeId[] = ['yoasobi', 'huzurlukoy', 'peantus'];
const SLIDE_DURATION_MS = 2900;

const PROMO_TAGLINES: Record<string, string> = {
  yoasobi: 'Neon gece temposu · 1 hafta içinde kalkıyor',
  huzurlukoy: 'Sıcak köy fenerleri · 1 hafta içinde kalkıyor',
  peantus: 'Sonbahar nostaljisi · 1 hafta içinde kalkıyor',
};

const PROMO_SLIDES: PromoSlideItem[] = PROMO_THEME_IDS.map((id) => {
  const theme = THEMES[id];
  return {
    id,
    title: theme.name,
    tagline: PROMO_TAGLINES[id] || 'Sınırlı süreli özel tema',
    accentColor: theme.primary,
    bgGradient: theme.bgGradient,
    thumbnailUrl: theme.videoBackground?.thumbnailUrl ?? '',
    fallbackUrl: theme.videoBackground?.thumbnailFallbackUrl ?? '',
  };
});

interface FullscreenThemePromoToastProps {
  isOpen: boolean;
  onSelectTheme: (themeId: ThemeId) => void;
  onClose: () => void;
}

export const FullscreenThemePromoToast: React.FC<FullscreenThemePromoToastProps> = ({
  isOpen,
  onSelectTheme,
  onClose,
}) => {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [failedPrimaryMap, setFailedPrimaryMap] = useState<Record<string, boolean>>({});
  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;

  // Duck background video/music audio slightly while this fullscreen notification is visible
  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('countto-notification-duck', {
        detail: { source: 'toast', active: isOpen },
      })
    );
    return () => {
      if (isOpen) {
        window.dispatchEvent(
          new CustomEvent('countto-notification-duck', {
            detail: { source: 'toast', active: false },
          })
        );
      }
    };
  }, [isOpen]);

  // Smoothly advance through Yoasobi -> Huzurlu Köy -> Peantus, then finish cleanly
  useEffect(() => {
    if (!isOpen) {
      setActiveIndex(0);
      return;
    }

    setActiveIndex(0);

    const t1 = window.setTimeout(() => {
      setActiveIndex(1);
      playThemePromoSlideTick(1);
    }, SLIDE_DURATION_MS);

    const t2 = window.setTimeout(() => {
      setActiveIndex(2);
      playThemePromoSlideTick(2);
    }, SLIDE_DURATION_MS * 2);

    const tEnd = window.setTimeout(() => {
      playThemePromoExitSound();
      onCloseRef.current();
    }, SLIDE_DURATION_MS * 3);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(tEnd);
    };
  }, [isOpen]);

  const handleDismiss = () => {
    playThemePromoExitSound();
    onClose();
  };

  const handleChooseSlide = (themeId: ThemeId) => {
    onSelectTheme(themeId);
    onClose();
  };

  return (
    <AnimatePresence mode="wait">
      {isOpen && (
        <motion.aside
          key="fullscreen-theme-promo-toast"
          role="region"
          aria-label="Sınırlı süreli temalar bildirimi"
          initial={{ opacity: 0, x: 110, scale: 0.93, filter: 'blur(8px)' }}
          animate={{ opacity: 1, x: 0, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, x: 90, scale: 0.94, filter: 'blur(8px)' }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="fixed top-6 right-6 sm:top-8 sm:right-8 z-50 w-[min(calc(100vw-3rem),560px)] sm:w-[min(calc(100vw-4rem),600px)] select-none"
        >
          <div className="bg-white text-neutral-950 rounded-2xl p-4 sm:p-5 shadow-[0_28px_80px_-14px_rgba(0,0,0,0.58)] border border-black/10">
            {/* Top Copy & Dismiss Controls */}
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-amber-600 tracking-tight">
                  Sınırlı Süreli Temalar · Son 1 Hafta
                </p>
                <h3 className="text-base sm:text-lg font-bold tracking-tight text-neutral-950 mt-0.5 text-balance">
                  Acele Edin! Bu Özel Temaların Süresi Doluyor
                </h3>
                <p className="text-xs sm:text-[13px] text-neutral-600 mt-0.5 leading-snug">
                  Yoasobi, Huzurlu Köy ve Peantus temalarının kaldırılmasına 1 hafta kaldı. Süre dolmadan favorini seç.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-medium text-neutral-500 tabular-nums whitespace-nowrap">
                  {activeIndex + 1} / {PROMO_SLIDES.length}
                </span>
                <button
                  type="button"
                  onClick={handleDismiss}
                  aria-label="Bildirimi kapat"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Wide Horizontal Thumbnail Slideshow */}
            <div className="mt-3.5 relative w-full h-[142px] sm:h-[168px] rounded-xl overflow-hidden bg-neutral-900">
              <motion.div
                className="flex h-full"
                style={{ width: `${PROMO_SLIDES.length * 100}%` }}
                animate={{ x: `-${(activeIndex * 100) / PROMO_SLIDES.length}%` }}
                transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
              >
                {PROMO_SLIDES.map((slide) => {
                  const imgSrc = failedPrimaryMap[slide.id]
                    ? slide.fallbackUrl
                    : slide.thumbnailUrl || slide.fallbackUrl;

                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => handleChooseSlide(slide.id)}
                      style={{
                        width: `${100 / PROMO_SLIDES.length}%`,
                        background: slide.bgGradient,
                      }}
                      className="relative h-full shrink-0 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white cursor-pointer overflow-hidden"
                    >
                      {imgSrc && (
                        <img
                          src={imgSrc}
                          alt={`${slide.title} tema önizlemesi`}
                          referrerPolicy="no-referrer"
                          onError={() => {
                            if (!failedPrimaryMap[slide.id] && slide.fallbackUrl) {
                              setFailedPrimaryMap((prev) => ({ ...prev, [slide.id]: true }));
                            }
                          }}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                        />
                      )}

                      {/* Contrast scrim ensuring 4.5:1+ legibility across all thumbnail frames */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10 pointer-events-none" />

                      <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4 flex items-end justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-base sm:text-lg font-bold text-white tracking-tight truncate">
                            {slide.title}
                          </div>
                          <div className="text-xs text-white/80 truncate mt-0.5">
                            {slide.tagline}
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 backdrop-blur-md border border-white/25 text-xs font-semibold text-white whitespace-nowrap shrink-0 group-hover:bg-white group-hover:text-neutral-950 transition-colors">
                          <span>Temayı Dene</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </motion.div>
            </div>

            {/* Segmented Hairline Progress Strip tracking each slide before auto-closing */}
            <div className="mt-3 grid grid-cols-3 gap-2" aria-hidden="true">
              {PROMO_SLIDES.map((slide, idx) => {
                const isDone = idx < activeIndex;
                const isCurrent = idx === activeIndex;
                return (
                  <div
                    key={slide.id}
                    className="h-[3px] rounded-full bg-neutral-200 overflow-hidden"
                  >
                    {isDone && <div className="h-full w-full bg-neutral-900" />}
                    {isCurrent && (
                      <motion.div
                        key={`progress-slide-${activeIndex}`}
                        initial={{ width: '0%' }}
                        animate={{ width: '100%' }}
                        transition={{
                          duration: SLIDE_DURATION_MS / 1000,
                          ease: 'linear',
                        }}
                        className="h-full bg-neutral-900"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
