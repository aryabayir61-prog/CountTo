import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowDownUp, Home, Volume2, VolumeX, X } from 'lucide-react';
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

  // Bootup sequence whenever opened via 10 clicks on CountTo logo (plays YTGgxnTffdg)
  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      setStage('boot');
      return;
    }

    setStage('boot');
    bootTimerRef.current = window.setTimeout(() => {
      setStage((prev) => (prev === 'boot' ? 'plaza' : prev));
    }, 3400);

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
      // Plays -QgI4w8FdjU during splash stage
      splashTimerRef.current = window.setTimeout(() => {
        setStage('app');
      }, 2400);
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
    if (now - wheelLockRef.current < 440) return;

    if (stage === 'plaza' && (e.deltaY < -22 || e.deltaY > 36)) {
      wheelLockRef.current = now;
      playWiiUSfx('swipe');
      setStage('grid');
    } else if (stage === 'grid' && e.deltaY > 22) {
      wheelLockRef.current = now;
      playWiiUSfx('swipe');
      setStage('plaza');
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
      playWiiUSfx('swipe');
      setStage('grid');
    } else if (stage === 'grid' && dy > 45) {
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
          {/* Real YouTube Background Music Engine: Boot (YTGgxnTffdg), Menu (plVdpR2t0bA), Splash (-QgI4w8FdjU) */}
          <WiiUAudioPlayer mode={audioMode} isMuted={isMuted} />

          {/* ==================== STAGE 1: AUTHENTIC WII U BOOTUP SCREEN ==================== */}
          <AnimatePresence>
            {stage === 'boot' && (
              <motion.div
                key="wiiu-boot"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                onClick={() => {
                  clearTimers();
                  setStage('plaza');
                }}
                className="fixed inset-0 z-[130] bg-white flex flex-col items-center justify-center cursor-pointer"
              >
                <motion.div
                  initial={{ scale: 0.88, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center gap-2.5 sm:gap-3"
                >
                  <span className="text-5xl sm:text-7xl font-bold tracking-tight text-[#5a6069]">
                    Wii
                  </span>
                  <span
                    className="w-16 h-16 sm:w-24 sm:h-24 rounded-[18px] sm:rounded-[24px] flex items-center justify-center text-white text-5xl sm:text-7xl font-black shadow-[0_8px_22px_rgba(0,153,221,0.3)]"
                    style={{
                      background: 'linear-gradient(180deg, #3ecbff 0%, #0099dd 100%)',
                    }}
                  >
                    U
                  </span>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ==================== STAGE 2 & 3: VERTICAL PLAZA <-> GRID STAGE ==================== */}
          {(stage === 'plaza' || stage === 'grid') && (
            <div className="relative w-full h-full overflow-hidden">
              <motion.div
                animate={{ y: stage === 'grid' ? '0%' : '-50%' }}
                transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
                className="w-full h-[200%] flex flex-col relative"
              >
                {/* Top Half (y: 0%): Wii U 5x3 Box Grid Menu */}
                <div className="w-full h-1/2 shrink-0 relative">
                  <WiiUGridView onLaunchApp={handleLaunchApp} />
                </div>

                {/* Bright White Mist Seam Between Grid & Plaza (matching image_baa7c9fa mid-swipe mist) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-36 z-30"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.92) 48%, rgba(255,255,255,0) 100%)',
                  }}
                />

                {/* Bottom Half (y: -50%): WaraWara Plaza with Canvas Dimples & Animated Mii Crowds */}
                <div className="w-full h-1/2 shrink-0 relative">
                  <WaraWaraPlazaView onLaunchApp={handleLaunchApp} />
                </div>
              </motion.div>

              {/* Top-Right Quiet Utility Buttons: Mute Audio & Close back to CountTo */}
              <div className="fixed top-4 right-4 sm:top-5 sm:right-6 z-50 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsMuted((m) => !m)}
                  aria-label={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
                  title={isMuted ? 'Wii U Müziğini Aç' : 'Wii U Müziğini Kapat'}
                  className="w-10 h-10 rounded-full bg-white/88 hover:bg-white text-[#464a50] shadow-[0_6px_16px_rgba(30,41,59,0.14)] flex items-center justify-center transition-all cursor-pointer backdrop-blur-md"
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="CountTo'ya Dön"
                  className="h-10 px-3.5 rounded-full bg-white/88 hover:bg-white text-[#464a50] shadow-[0_6px_16px_rgba(30,41,59,0.14)] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer backdrop-blur-md whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>CountTo</span>
                </button>
              </div>

              {/* Iconic Bottom-Right Circular Wii U Switch Screens Button (matching image_c4551469 & image_1461b9c8) */}
              <motion.button
                type="button"
                onClick={handleSwapPlazaGrid}
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.94 }}
                aria-label={stage === 'plaza' ? 'Kutu Menüye Geç' : "WaraWara Plaza'ya İn"}
                title={stage === 'plaza' ? 'Kutu Menüye Geç' : "WaraWara Plaza'ya İn"}
                className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 w-14 h-14 sm:w-16 sm:h-16 rounded-full cursor-pointer flex items-center justify-center text-[#555b64] hover:text-[#0094d8]"
                style={{
                  background:
                    'linear-gradient(160deg, #ffffff 0%, #edf1f5 60%, #dce2ea 100%)',
                  boxShadow:
                    '0 8px 22px rgba(30, 41, 59, 0.2), inset 0 2px 3px rgba(255,255,255,0.98), 0 0 0 2px rgba(255,255,255,0.8)',
                }}
              >
                <ArrowDownUp className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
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
              <div
                className="fixed inset-0 z-[115] flex flex-col"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 35%, #f8fafc 0%, #e6ebf2 55%, #d6dde7 100%)',
                }}
              >
                {/* Authentic Wii U Light-Silver Console Software Top Bar */}
                <header
                  className="h-16 px-4 sm:px-6 bg-white/92 backdrop-blur-md flex items-center justify-between gap-4 shrink-0"
                  style={{
                    boxShadow: '0 4px 18px rgba(30, 41, 59, 0.08)',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-[11px] overflow-hidden shadow-sm shrink-0">
                      <WiiUAppGlyph id={activeAppId} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm sm:text-base font-bold text-[#2d3239] truncate">
                        {activeAppMeta.title}
                      </h2>
                      <p className="text-xs text-slate-500 truncate">
                        {activeAppMeta.subtitle}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleReturnToMenu}
                    className="h-9 px-4 rounded-full bg-gradient-to-b from-[#33c7ff] to-[#0094d8] text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-[0_4px_12px_rgba(0,148,216,0.32)] hover:brightness-105 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Home className="w-4 h-4" />
                    <span>Menüye Dön</span>
                  </button>
                </header>

                {/* Active CountTo Arcade Game Stage */}
                <main className="flex-1 overflow-y-auto flex items-center justify-center p-4 sm:p-8">
                  <div
                    className="w-full max-w-2xl rounded-[26px] p-[6px]"
                    style={{
                      background:
                        'linear-gradient(155deg, rgba(255,255,255,0.95) 0%, rgba(215,222,232,0.88) 100%)',
                      boxShadow:
                        '0 22px 48px rgba(30, 41, 59, 0.22), inset 0 2px 3px rgba(255,255,255,0.95)',
                    }}
                  >
                    <div className="w-full rounded-[20px] bg-neutral-950 text-white p-5 sm:p-6 shadow-inner">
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
                  </div>
                </main>
              </div>
            )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
