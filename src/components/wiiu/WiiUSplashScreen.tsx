import React from 'react';
import { motion } from 'motion/react';
import { WiiUAppMeta, WiiUAppGlyph } from './wiiuApps';

interface WiiUSplashScreenProps {
  app: WiiUAppMeta;
}

/**
 * Exact 1:1 Wii U Loading Splash Screen (matching image_2b6e3a60):
 * Cool silver outer vignette arching cleanly into a vast luminous off-white stage,
 * centered rounded-square app icon with realistic elevation shadow and dark grey title below.
 */
export const WiiUSplashScreen: React.FC<WiiUSplashScreenProps> = ({ app }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-[120] select-none overflow-hidden flex flex-col justify-end"
      style={{
        background:
          'linear-gradient(180deg, #b6bcc6 0%, #cfd4dc 12%, #e6e9ef 40%, #f1f3f6 100%)',
      }}
    >
      {/* Massive Arching Luminous Off-White Wii U Stage */}
      <motion.div
        initial={{ y: 22, scale: 0.985 }}
        animate={{ y: 0, scale: 1 }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        className="w-full h-[94.5%] rounded-t-[44px] sm:rounded-t-[72px] flex flex-col items-center justify-center relative overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse at 50% 42%, #ffffff 0%, #f6f7f9 55%, #e5e8ee 100%)',
          boxShadow:
            '0 -8px 34px rgba(15, 23, 42, 0.08), inset 0 2px 3px rgba(255,255,255,0.98)',
        }}
      >
        {/* Subtle Wii U micro-dot diagonal pearl finish */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              'radial-gradient(rgba(148,163,184,0.22) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        />

        <div className="relative z-10 flex flex-col items-center justify-center gap-6 px-6 text-center">
          {/* Centered Rounded-Square App Icon */}
          <motion.div
            initial={{ scale: 0.88, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="w-24 h-24 sm:w-28 sm:h-28 md:w-[120px] md:h-[120px] rounded-[20px] sm:rounded-[24px] overflow-hidden"
            style={{
              boxShadow:
                '0 14px 28px rgba(15, 23, 42, 0.17), 0 4px 10px rgba(15, 23, 42, 0.09)',
            }}
          >
            <WiiUAppGlyph id={app.id} />
          </motion.div>

          {/* Clean Dark Charcoal Title Directly Below Icon */}
          <motion.h2
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, delay: 0.12 }}
            className="text-2xl sm:text-[32px] font-medium tracking-tight text-[#3d4249]"
          >
            {app.title}
          </motion.h2>
        </div>
      </motion.div>
    </motion.div>
  );
};
