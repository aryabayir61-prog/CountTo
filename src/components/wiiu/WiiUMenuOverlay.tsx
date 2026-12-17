import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowDown, ArrowUp, Home, Volume2, VolumeX, X } from 'lucide-react';
import { ThemeConfig } from '../../types/countdown';
import { ArcadeHighScores, loadArcadeHighScores, saveArcadeHighScores } from '../../utils/arcadeScores';
import { BlindClockGame } from '../arcade/BlindClockGame';
import { OrbitalPulseGame } from '../arcade/OrbitalPulseGame';
import { ChronoSequenceGame } from '../arcade/ChronoSequenceGame';
import { PrecisionHunterGame } from '../arcade/PrecisionHunterGame';
import { NoteHuntGame } from '../arcade/NoteHuntGame';
import { getWiiUAppById, WiiUAppId, WiiUAppGlyph } from './wiiuApps';
import { WiiUAudioMode, WiiUAudioPlayer, playWiiUSfx } from './WiiUAudioPlayer';
import { WaraWaraPlazaView } from './WaraWaraPlazaView';
import { WiiUGridView } from './WiiUGridView';
import { WiiUSplashScreen } from './WiiUSplashScreen';
import { WiiUYouTubeApp } from './WiiUYouTubeApp';
import { WiiUBrowserApp } from './WiiUBrowserApp';

interface WiiUMenuOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeConfig;
}

type WiiUScreenStage = 'boot' | 'plaza' | 'grid' | 'splash' | 'app';

export const WiiUMenuOverlay: React.FC<WiiUMenuOverlayProps> = ({
  isOpen,
  onClose,
  theme,
}) => {
  const [stage, setStage] = useState<WiiUScreenStage>('boot');
  const [activeAppId, setActiveAppId] = useState<WiiUAppId>('precision');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [scores, setScores] = useState<ArcadeHighScores>(() => loadArcadeHighScores());

  const bootTimerRef = useRef<number | null>(null);
  const splashTimerRef = useRef<number | null>(null);
  const wheelLockRef = useRef<number>(0);
  const touchStartYRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (bootTimerRef.current) {
      window.clearTimeout(bootTimerRef.current);
      bootTimerRef.current = null;
    }
    if (splashTimerRef.current) {
      window.clearTimeout(splashTimerRef.current);
      splashTimerRef.current = null;
    }
  }, []);

  // Bootup sequence whenever opened via 10 clicks on CountTo logo
  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      setStage('boot');
      return;
    }

    setStage('boot');
    bootTimerRef.current = window.setTimeout(() => {
      setStage((prev) => (prev === 'boot' ? 'plaza' : prev));
    }, 2800);

    return clearTimers;
  }, [isOpen, clearTimers]);

  // Keyboard navigation: Escape exits/returns, ArrowUp -> Grid, ArrowDown -> Plaza
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (stage === 'app') {
          playWiiUSfx('back');
          setStage('grid');
        } else if (stage === 'plaza' || stage === 'grid' || stage === 'boot') {
          onClose();
        }
        return;
      }

      if (stage === 'plaza' && (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W')) {
        e.preventDefault();
        playWiiUSfx('swipe');
        setStage('grid');
      } else if (stage === 'grid' && (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        playWiiUSfx('swipe');
        setStage('plaza');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, stage, onClose]);

  const handleLaunchApp = useCallback(
    (appId: WiiUAppId) => {
      clearTimers();
      setActiveAppId(appId);
      setStage('splash');
      splashTimerRef.current = window.setTimeout(() => {
        setStage('app');
      }, 2200);
    },
    [clearTimers]
  );

  const handleReturnToMenu = useCallback(() => {
    clearTimers();
    playWiiUSfx('back');
    setStage('grid');
  }, [clearTimers]);

  const handleSwapPlazaGrid = useCallback(() => {
    playWiiUSfx('swipe');
    setStage((prev) => (prev === 'plaza' ? 'grid' : 'plaza'));
  }, []);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (stage !== 'plaza' && stage !== 'grid') return;
    const now = performance.now();
    if (now - wheelLockRef.current < 420) return;

    if (stage === 'plaza' && e.deltaY < -24) {
      // Scrolling/swiping up reveals the Grid Menu
      wheelLockRef.current = now;
      playWiiUSfx('swipe');
      setStage('grid');
    } else if (stage === 'grid' && e.deltaY > 24) {
      // Scrolling/swiping down returns to WaraWara Plaza
      wheelLockRef.current = now;
      playWiiUSfx('swipe');
      setStage('plaza');
    } else if (stage === 'plaza' && e.deltaY > 36) {
      // Natural trackpad scroll-up gesture alternative
      wheelLockRef.current = now;
      playWiiUSfx('swipe');
      setStage('grid');
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (stage !== 'plaza' && stage !== 'grid') return;
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY;
    if (typeof endY !== 'number') {
      touchStartYRef.current = null;
      return;
    }
    const dy = endY - touchStartYRef.current;
    touchStartYRef.current = null;

    if (stage === 'plaza' && dy < -45) {
      // Swipe up -> Grid menu
      playWiiUSfx('swipe');
      setStage('grid');
    } else if (stage === 'grid' && dy > 45) {
      // Swipe down -> WaraWara Plaza
      playWiiUSfx('swipe');
      setStage('plaza');
    }
  };

  const audioMode: WiiUAudioMode = !isOpen
    ? 'silent'
    : stage === 'boot'
      ? 'boot'
      : stage === 'splash'
        ? 'splash'
        : stage === 'plaza' || stage === 'grid'
          ? 'menu'
          : 'silent';

  const activeAppMeta = getWiiUAppById(activeAppId);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          onWheel={handleWheel}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="fixed inset-0 z-[100] overflow-hidden bg-[#eef2f6] select-none"
        >
          {/* Dedicated Hidden YouTube Audio Player for Bootup, Menu BGM, and Loading Splash */}
          <WiiUAudioPlayer mode={audioMode} isMuted={isMuted} />

          {/* ==================== STAGE 1: WII U BOOTUP SCREEN ==================== */}
          <AnimatePresence>
            {stage === 'boot' && (
              <motion.div
                key="wiiu-boot"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                onClick={() => {
                  clearTimers();
                  setStage('plaza');
                }}
                className="fixed inset-0 z-[130] bg-white flex flex-col items-center justify-center cursor-pointer"
              >
                <motion.div
                  initial={{ scale: 0.88, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center gap-3"
                >
                  <span className="text-4xl sm:text-6xl font-bold tracking-tight text-[#5a6069]">
                    Wii
                  </span>
                  <span
                    className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center text-white text-4xl sm:text-6xl font-black shadow-md"
                    style={{
                      background: 'linear-gradient(180deg, #32c5ff 0%, #0099dd 100%)',
                    }}
                  >
                    U
                  </span>
                </motion.div>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.45 }}
                  className="mt-5 text-xs sm:text-sm font-medium text-slate-400"
                >
                  CountTo Console · Başlatılıyor...
                </motion.p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ==================== STAGE 2 & 3: VERTICAL PLAZA <-> GRID STAGE ==================== */}
          {(stage === 'plaza' || stage === 'grid') && (
            <div className="relative w-full h-full overflow-hidden">
              <motion.div
                animate={{ y: stage === 'grid' ? '0%' : '-50%' }}
                transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
                className="w-full h-[200%] flex flex-col"
              >
                {/* Top Half (y: 0%): Wii U 5x3 Box Grid Menu */}
                <div className="w-full h-1/2 shrink-0 relative">
                  <WiiUGridView onLaunchApp={handleLaunchApp} />
                </div>

                {/* Bottom Half (y: -50%): WaraWara Plaza with Crowds & Speech Bubbles */}
                <div className="w-full h-1/2 shrink-0 relative">
                  <WaraWaraPlazaView onLaunchApp={handleLaunchApp} />
                </div>
              </motion.div>

              {/* Top-Right Quiet Controls: Sound Mute + Return to CountTo */}
              <div className="fixed top-4 right-4 sm:top-5 sm:right-6 z-50 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsMuted((m) => !m)}
                  aria-label={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
                  title={isMuted ? 'Wii U Müziğini Aç' : 'Wii U Müziğini Kapat'}
                  className="w-10 h-10 rounded-full bg-white/85 hover:bg-white text-slate-700 border border-slate-300/70 shadow-sm flex items-center justify-center transition-all cursor-pointer backdrop-blur-md"
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="CountTo'ya Dön"
                  className="h-10 px-3.5 rounded-full bg-white/85 hover:bg-white text-slate-700 border border-slate-300/70 shadow-sm text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer backdrop-blur-md whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>CountTo'ya Dön</span>
                </button>
              </div>

              {/* Subtle Top-Center / Bottom-Center Swipe Cue */}
              <div className="pointer-events-none fixed left-1/2 -translate-x-1/2 bottom-4 z-40 hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-slate-500/80">
                {stage === 'plaza' ? (
                  <span>Yukarı kaydırarak kutu menüye geç</span>
                ) : (
                  <span className="opacity-65">Aşağı kaydırarak meydana dön</span>
                )}
              </div>

              {/* Iconic Bottom-Right Wii U Circular Swap Button (Plaza <-> Grid) */}
              <motion.button
                type="button"
                onClick={handleSwapPlazaGrid}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.94 }}
                aria-label={stage === 'plaza' ? 'Kutu Menüye Geç' : "WaraWara Plaza'ya İn"}
                title={stage === 'plaza' ? 'Kutu Menüye Geç (Yukarı)' : "WaraWara Plaza'ya İn (Aşağı)"}
                className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 w-14 h-14 rounded-full bg-gradient-to-b from-white to-[#e2e8f0] border-2 border-white shadow-[0_8px_22px_rgba(15,23,42,0.2)] flex flex-col items-center justify-center text-slate-700 hover:text-sky-600 cursor-pointer"
              >
                {stage === 'plaza' ? (
                  <ArrowUp className="w-5 h-5" />
                ) : (
                  <ArrowDown className="w-5 h-5" />
                )}
                <span className="text-[9px] font-bold leading-none mt-0.5">
                  {stage === 'plaza' ? 'Menü' : 'Plaza'}
                </span>
              </motion.button>
            </div>
          )}

          {/* ==================== STAGE 4: LOADING SPLASH SCREEN ==================== */}
          <AnimatePresence>
            {stage === 'splash' && <WiiUSplashScreen app={activeAppMeta} />}
          </AnimatePresence>

          {/* ==================== STAGE 5: ACTIVE GAME / YOUTUBE / BROWSER ==================== */}
          {stage === 'app' && activeAppId === 'youtube' && (
            <WiiUYouTubeApp onBack={handleReturnToMenu} />
          )}

          {stage === 'app' && activeAppId === 'browser' && (
            <WiiUBrowserApp onBack={handleReturnToMenu} />
          )}

          {stage === 'app' &&
            activeAppId !== 'youtube' &&
            activeAppId !== 'browser' && (
              <div className="fixed inset-0 z-[115] bg-neutral-950 text-white flex flex-col">
                {/* Wii U Game Header with HOME Return Button */}
                <header className="h-16 px-4 sm:px-6 bg-neutral-900/90 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-white/15 shrink-0">
                      <WiiUAppGlyph id={activeAppId} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm sm:text-base font-bold text-white truncate">
                        {activeAppMeta.title}
                      </h2>
                      <p className="text-xs text-neutral-400 truncate">
                        {activeAppMeta.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleReturnToMenu}
                      className="h-9 px-4 rounded-full bg-gradient-to-b from-[#38bdf8] to-[#0284c7] text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm hover:brightness-105 cursor-pointer whitespace-nowrap"
                    >
                      <Home className="w-4 h-4" />
                      <span>Menüye Dön</span>
                    </button>
                  </div>
                </header>

                {/* Active CountTo Arcade Game Stage */}
                <main className="flex-1 overflow-y-auto flex items-center justify-center p-4 sm:p-8">
                  <div className="w-full max-w-2xl rounded-2xl bg-neutral-900/95 border border-white/12 p-5 sm:p-6 shadow-2xl">
                    {activeAppId === 'precision' && (
                      <PrecisionHunterGame
                        theme={theme}
                        isActive={true}
                        bestScore={scores.precisionBest}
                        onReportScore={(nextScore, diffMs) => {
                          setScores((prev) => {
                            const updated = {
                              ...prev,
                              precisionBest: Math.max(prev.precisionBest, nextScore),
                              precisionBestDiffMs:
                                prev.precisionBestDiffMs === null
                                  ? diffMs
                                  : Math.min(prev.precisionBestDiffMs, diffMs),
                            };
                            saveArcadeHighScores(updated);
                            return updated;
                          });
                        }}
                      />
                    )}

                    {activeAppId === 'notehunt' && (
                      <NoteHuntGame
                        theme={theme}
                        isActive={true}
                        bestScore={scores.noteHuntBest}
                        onReportBestScore={(nextScore) => {
                          setScores((prev) => {
                            if (nextScore <= prev.noteHuntBest) return prev;
                            const updated = { ...prev, noteHuntBest: nextScore };
                            saveArcadeHighScores(updated);
                            return updated;
                          });
                        }}
                      />
                    )}

                    {activeAppId === 'blindclock' && (
                      <BlindClockGame
                        theme={theme}
                        isActive={true}
                        bestScore={scores.blindClockBest}
                        onReportBestScore={(nextScore) => {
                          setScores((prev) => {
                            if (nextScore <= prev.blindClockBest) return prev;
                            const updated = { ...prev, blindClockBest: nextScore };
                            saveArcadeHighScores(updated);
                            return updated;
                          });
                        }}
                      />
                    )}

                    {activeAppId === 'pulse' && (
                      <OrbitalPulseGame
                        theme={theme}
                        isActive={true}
                        bestScore={scores.pulseBest}
                        onReportBestScore={(nextScore) => {
                          setScores((prev) => {
                            if (nextScore <= prev.pulseBest) return prev;
                            const updated = { ...prev, pulseBest: nextScore };
                            saveArcadeHighScores(updated);
                            return updated;
                          });
                        }}
                      />
                    )}

                    {activeAppId === 'memory' && (
                      <ChronoSequenceGame
                        theme={theme}
                        isActive={true}
                        bestScore={scores.memoryBest}
                        onReportBestScore={(nextScore) => {
                          setScores((prev) => {
                            if (nextScore <= prev.memoryBest) return prev;
                            const updated = { ...prev, memoryBest: nextScore };
                            saveArcadeHighScores(updated);
                            return updated;
                          });
                        }}
                      />
                    )}
                  </div>
                </main>
              </div>
            )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
