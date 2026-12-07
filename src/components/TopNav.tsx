import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Plus } from 'lucide-react';
import { ThemeId } from '../types/countdown';
import { THEMES } from '../utils/themes';
import { playArcadeChargeBlip } from '../utils/audio';

interface TopNavProps {
  currentTheme: ThemeId;
  activeView: 'display' | 'list' | 'themes';
  onNavigate: (view: 'display' | 'list' | 'themes') => void;
  onOpenCreateModal: () => void;
  onTriggerLogoEasterEgg?: (origin: { x: number; y: number }) => void;
  introAnimate?: boolean;
}

export const TopNav: React.FC<TopNavProps> = ({
  currentTheme,
  activeView,
  onNavigate,
  onOpenCreateModal,
  onTriggerLogoEasterEgg,
  introAnimate = false,
}) => {
  const theme = THEMES[currentTheme] || THEMES.aurora;
  const playIntroRef = useRef<boolean>(introAnimate);
  const playIntro = playIntroRef.current;
  const [logoCharge, setLogoCharge] = useState<number>(0);
  const chargeTimeoutRef = useRef<number | null>(null);
  const dotRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    return () => {
      if (chargeTimeoutRef.current) {
        window.clearTimeout(chargeTimeoutRef.current);
      }
    };
  }, []);

  const handleLogoClick = () => {
    onNavigate('display');

    if (chargeTimeoutRef.current) {
      window.clearTimeout(chargeTimeoutRef.current);
    }

    const next = logoCharge + 1;
    if (next >= 10) {
      setLogoCharge(0);
      const rect = dotRef.current?.getBoundingClientRect();
      const origin = rect
        ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        : { x: 80, y: 32 };
      onTriggerLogoEasterEgg?.(origin);
      return;
    }

    setLogoCharge(next);
    if (next >= 2) {
      playArcadeChargeBlip(next);
    }

    chargeTimeoutRef.current = window.setTimeout(() => {
      setLogoCharge(0);
    }, 2400);
  };

  const navItems: { id: 'display' | 'list' | 'themes'; label: string }[] = [
    { id: 'display', label: 'Geri Sayım' },
    { id: 'list', label: 'Etkinlikler' },
    { id: 'themes', label: 'Temalar' },
  ];

  // Dynamic charge scaling & tremor intensity as logo approaches 10 clicks
  const chargeScale = logoCharge >= 2 ? 1 + (logoCharge - 1) * 0.14 : 1;
  const chargeGlowPx = logoCharge >= 2 ? 10 + logoCharge * 3.5 : 10;
  const shakeAmplitude = logoCharge >= 5 ? (logoCharge - 4) * 0.8 : 0;

  return (
    <motion.header
      initial={playIntro ? { opacity: 0, y: -24 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="w-full border-b border-white/10 backdrop-blur-2xl bg-neutral-950/80 sticky top-0 z-40 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between relative">
        {/* Zone 1: Wordmark Logo */}
        <motion.div
          initial={playIntro ? { opacity: 0, x: -14 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.36, delay: playIntro ? 0.08 : 0, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center min-w-0 max-w-[calc(50%-190px)] sm:max-w-[calc(50%-220px)] z-10"
        >
          <button
            onClick={handleLogoClick}
            className="text-base sm:text-xl md:text-2xl font-black tracking-tight text-white hover:opacity-90 transition-opacity flex items-center gap-1.5 focus-visible:outline-none cursor-pointer shrink-0 select-none group min-w-0"
            title="CountTo"
          >
            <span className="inline-block tracking-tight whitespace-nowrap truncate">
              CountTo
            </span>
            <motion.span
              ref={dotRef}
              animate={
                logoCharge >= 5
                  ? {
                      scale: chargeScale,
                      x: [0, -shakeAmplitude, shakeAmplitude, -shakeAmplitude * 0.6, 0],
                      y: [0, shakeAmplitude * 0.6, -shakeAmplitude * 0.6, 0],
                    }
                  : {
                      scale: chargeScale,
                      x: 0,
                      y: 0,
                    }
              }
              transition={
                logoCharge >= 5
                  ? {
                      scale: { type: 'spring', stiffness: 460, damping: 20 },
                      x: { repeat: Infinity, duration: Math.max(0.14, 0.34 - logoCharge * 0.022) },
                      y: { repeat: Infinity, duration: Math.max(0.14, 0.34 - logoCharge * 0.022) },
                    }
                  : { type: 'spring', stiffness: 420, damping: 22 }
              }
              className="w-2.5 h-2.5 rounded-full inline-block animate-pulse shrink-0"
              style={{
                backgroundColor: theme.primary,
                boxShadow: `0 0 ${chargeGlowPx}px ${theme.primary}${logoCharge >= 6 ? `, 0 0 ${chargeGlowPx * 1.8}px ${theme.primary}` : ''}`,
              }}
            />
          </button>
        </motion.div>

        {/* Zone 2: Modern Segmented Pill Switcher - Absolutely Centered so it NEVER shifts */}
        <nav className="absolute left-1/2 -translate-x-1/2 flex items-center pointer-events-auto z-20">
          <motion.div
            initial={playIntro ? { opacity: 0, y: -10, scale: 0.94 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.34, delay: playIntro ? 0.2 : 0, ease: [0.16, 1, 0.3, 1] }}
            className="p-1 rounded-full bg-neutral-900/90 border border-white/10 backdrop-blur-xl flex items-center shadow-inner relative"
          >
            {navItems.map((item, idx) => {
              const isActive = activeView === item.id;
              return (
                <motion.button
                  key={item.id}
                  initial={playIntro ? { opacity: 0, y: -8, scale: 0.92 } : false}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.32,
                    delay: playIntro ? 0.28 + idx * 0.11 : 0,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  onClick={() => onNavigate(item.id)}
                  className="relative px-3.5 sm:px-5 py-1.5 rounded-full text-xs font-semibold select-none whitespace-nowrap transition-colors focus-visible:outline-none cursor-pointer"
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeTopNavPill"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-full border shadow-sm"
                      style={{
                        backgroundColor: theme.primary,
                        borderColor: `${theme.primary}dd`,
                        boxShadow: `0 4px 15px -3px ${theme.glow}`,
                      }}
                    />
                  )}
                  <span
                    className={`relative z-10 transition-colors duration-200 ${
                      isActive ? 'text-neutral-950 font-bold' : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </span>
                </motion.button>
              );
            })}
          </motion.div>
        </nav>

        {/* Zone 3: Primary action button (Pinned to right) */}
        <motion.div
          initial={playIntro ? { opacity: 0, x: 14 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.36, delay: playIntro ? 0.12 : 0, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center gap-2 shrink-0 z-10"
        >
          <button
            onClick={onOpenCreateModal}
            className="px-4 py-1.5 text-xs font-bold text-neutral-950 rounded-full transition-all duration-200 flex items-center gap-1.5 shadow-md hover:brightness-110 active:scale-95 whitespace-nowrap border border-white/20 cursor-pointer"
            style={{
              backgroundColor: theme.primary,
            }}
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span className="hidden sm:inline">Yeni Ekle</span>
          </button>
        </motion.div>
      </div>
    </motion.header>
  );
};
