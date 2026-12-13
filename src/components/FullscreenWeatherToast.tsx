import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RealWeatherNotification } from '../utils/weatherService';
import { AnimatedWeatherIcon } from './AnimatedWeatherIcon';

interface FullscreenWeatherToastProps {
  notification: RealWeatherNotification | null;
  onDismiss: () => void;
  contained?: boolean;
  disableDucking?: boolean;
}

export const FullscreenWeatherToast: React.FC<FullscreenWeatherToastProps> = ({
  notification,
  onDismiss,
  contained = false,
  disableDucking = false,
}) => {
  // Smoothly duck background music/video audio when notification arrives, restore when it exits
  const isVisible = Boolean(notification);

  useEffect(() => {
    if (typeof window === 'undefined' || disableDucking) return;
    window.dispatchEvent(
      new CustomEvent('countto-notification-duck', {
        detail: { source: 'toast', active: isVisible },
      })
    );
    return () => {
      if (isVisible) {
        window.dispatchEvent(
          new CustomEvent('countto-notification-duck', {
            detail: { source: 'toast', active: false },
          })
        );
      }
    };
  }, [isVisible]);

  return (
    <AnimatePresence mode="wait">
      {notification && (
        <motion.div
          key="weather-toast"
          initial={{ opacity: 0, x: 110, scale: 0.93, filter: 'blur(8px)' }}
          animate={{ opacity: 1, x: 0, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, x: 90, scale: 0.94, filter: 'blur(8px)' }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          onClick={onDismiss}
          className={`${contained ? 'absolute' : 'fixed'} top-6 right-6 sm:top-8 sm:right-8 z-50 cursor-pointer select-none group`}
        >
          {/* Header Text */}
          <p className="text-xs sm:text-sm font-medium text-white/90 drop-shadow-md mb-2 pl-1 tracking-tight">
            {notification.header}
          </p>

          {/* Clean White Bubble with Animated SVG Weather Icon */}
          <div className="bg-white text-neutral-900 rounded-2xl px-5 py-3.5 shadow-2xl flex flex-col gap-2 border border-black/5 hover:scale-[1.01] transition-transform relative overflow-hidden">
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm sm:text-base tracking-tight text-neutral-900">
                    {notification.message}
                  </span>
                  <span className="text-xs sm:text-sm font-medium text-neutral-500 tabular-nums">
                    {notification.temperature}°C
                  </span>
                </div>
                {notification.context && (
                  <p className="text-xs text-neutral-500 font-normal mt-0.5">
                    {notification.context}
                  </p>
                )}
              </div>

              <motion.div
                initial={{ scale: 0.65, rotate: -10, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ delay: 0.12, type: 'spring', stiffness: 320, damping: 20 }}
                className="pl-1 flex items-center justify-center"
              >
                <AnimatedWeatherIcon
                  type={notification.iconType}
                  variant="toast"
                  size={38}
                />
              </motion.div>
            </div>

            {/* Smooth dynamic hairline progress indicator */}
            <div className="w-full h-[2px] bg-neutral-100 rounded-full overflow-hidden mt-0.5">
              <motion.div
                initial={{ width: '100%' }}
                animate={{ width: '0%' }}
                transition={{ duration: 7.5, ease: 'linear' }}
                className="h-full bg-neutral-900/30"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
