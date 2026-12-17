import React from 'react';
import { motion } from 'motion/react';
import { WiiUAppMeta, WiiUAppGlyph } from './wiiuApps';

interface WiiUSplashScreenProps {
  app: WiiUAppMeta;
}

/**
 * Exact 1:1 Wii U App Loading Screen matching screenshot 6:
 * Soft silver top border wrapping a huge luminous rounded white stage card,
 * centered rounded-square app icon with soft drop shadow and dark title below.
 */
export const WiiUSplashScreen: React.FC<WiiUSplashScreenProps> = ({ app }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.24 }}
      className="fixed inset-0 z-[120] select-none overflow-hidden flex flex-col justify-end"
      style={{
        background: 'linear-gradient(180deg, #b8bec7 0%, #d2d6dd 14%, #e9ecf0 45%, #f5f6f8 100%)',
      }}
    >
      {/* Large Rounded White Pearlescent Wii U Loading Stage */}
      <motion.div
        initial={{ y: 26, scale: 0.98 }}
        animate={{ y: 0, scale: 1 }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        className="w-full h-[94%] rounded-t-[44px] sm:rounded-t-[64px] flex flex-col items-center justify-center relative"
        style={{
          background:
            'radial-gradient(ellipse at 50% 42%, #ffffff 0%, #f5f6f8 58%, #e4e7ec 100%)',
          boxShadow:
            '0 -8px 36px rgba(15, 23, 42, 0.08), inset 0 2px 3px rgba(255,255,255,0.98)',
        }}
      >
        <div className="flex flex-col items-center justify-center gap-5 sm:gap-6 px-6 text-center">
          {/* Rounded-Square App Icon */}
          <motion.div
            initial={{ scale: 0.86, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.32, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-[20px] sm:rounded-[24px] overflow-hidden border border-black/8"
            style={{
              boxShadow:
                '0 14px 30px rgba(15, 23, 42, 0.16), 0 4px 8px rgba(15, 23, 42, 0.08)',
            }}
          >
            <WiiUAppGlyph id={app.id} />
          </motion.div>

          {/* Clean Dark Charcoal App Title */}
          <motion.h2
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.14 }}
            className="text-2xl sm:text-3xl font-medium tracking-tight text-[#3d424a]"
          >
            {app.title}
          </motion.h2>
        </div>
      </motion.div>
    </motion.div>
  );
};
