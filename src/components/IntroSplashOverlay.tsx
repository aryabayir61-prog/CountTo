import React from 'react';
import { motion } from 'motion/react';
import { ThemeConfig } from '../types/countdown';

interface IntroSplashOverlayProps {
  theme: ThemeConfig;
}

export const IntroSplashOverlay: React.FC<IntroSplashOverlayProps> = ({ theme }) => {
  return (
    <motion.div
      key="countto-intro-splash"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.97, filter: 'blur(8px)' }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090a0f]/88 backdrop-blur-md pointer-events-none select-none"
      aria-live="polite"
      aria-label="CountTo Yükleniyor"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.96, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center text-center px-6"
      >
        <div className="flex items-center gap-2.5">
          <span className="text-3xl sm:text-5xl font-black tracking-tight text-white">
            CountTo
          </span>
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{
              backgroundColor: theme.primary,
              boxShadow: `0 0 14px ${theme.primary}`,
            }}
          />
          <span className="text-2xl sm:text-4xl font-medium tracking-tight text-neutral-400">
            Yükleniyor...
          </span>
        </div>

        <div className="mt-5 w-44 sm:w-56 h-[2px] rounded-full bg-white/10 overflow-hidden">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.9, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full origin-left rounded-full"
            style={{ backgroundColor: theme.primary }}
          />
        </div>
      </motion.div>
    </motion.div>
  );
};
