import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';

interface PanicButtonProps {
  onPanic: () => void;
}

export const PanicButton: React.FC<PanicButtonProps> = ({ onPanic }) => {
  const [isCoverOpen, setIsCoverOpen] = useState<boolean>(false);
  const [isPressed, setIsPressed] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const panicCooldownRef = useRef<number>(0);

  // Close lifted glass cover automatically if user taps/clicks elsewhere
  useEffect(() => {
    if (!isCoverOpen) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsCoverOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutsidePointerDown, true);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown, true);
  }, [isCoverOpen]);

  const handleOpenCover = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    setIsCoverOpen(true);
  };

  const handleCloseCoverOnly = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    setIsCoverOpen(false);
  };

  const handleRedButtonPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    if (!isCoverOpen) {
      setIsCoverOpen(true);
      return;
    }

    const now = performance.now();
    if (now - panicCooldownRef.current < 220) return;
    panicCooldownRef.current = now;

    // 0ms synchronous panic execution directly inside user gesture
    setIsPressed(true);
    onPanic();

    window.setTimeout(() => {
      setIsPressed(false);
      setIsCoverOpen(false);
    }, 115);
  };

  return (
    <div
      ref={containerRef}
      data-no-view-swipe="true"
      onDoubleClick={(e) => e.stopPropagation()}
      className="no-sticky-create fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 select-none pointer-events-auto"
    >
      <div
        className="relative flex items-center justify-center"
        style={{ perspective: '900px' }}
      >
        {/* Machined Jet-Black Housing Block */}
        <div
          className="relative w-[132px] h-[152px] sm:w-[156px] sm:h-[178px] rounded-[20px] flex flex-col items-center justify-end pb-[17px] sm:pb-[20px]"
          style={{
            background:
              'linear-gradient(155deg, #2d3039 0%, #13151b 34%, #06070a 100%)',
            boxShadow:
              '0 22px 48px rgba(0,0,0,0.78), 0 6px 16px rgba(0,0,0,0.55), inset 0 1.5px 1px rgba(255,255,255,0.24), inset 0 -4px 8px rgba(0,0,0,0.9)',
            border: '1.5px solid rgba(255,255,255,0.14)',
          }}
        >
          {/* Upper Hinge Block / Bevel Shoulder */}
          <div
            aria-hidden="true"
            className="w-[114px] sm:w-[136px] h-[25px] sm:h-[29px] mb-auto mt-[8px] sm:mt-[9px] rounded-[9px] flex items-center justify-between px-4"
            style={{
              background:
                'linear-gradient(180deg, #323540 0%, #15171d 100%)',
              boxShadow:
                'inset 0 1.5px 0 rgba(255,255,255,0.22), 0 3px 5px rgba(0,0,0,0.8)',
            }}
          >
            <span className="w-[6px] h-[6px] rounded-full bg-zinc-400/55" />
            <span className="w-[46px] sm:w-[54px] h-[4px] rounded-full bg-black/75" />
            <span className="w-[6px] h-[6px] rounded-full bg-zinc-400/55" />
          </div>

          {/* Recessed Collar Well + Bright Glossy Red Dome Button */}
          <div
            className="relative w-[98px] h-[98px] sm:w-[116px] sm:h-[116px] rounded-full flex items-center justify-center"
            style={{
              background: 'radial-gradient(circle, #020203 58%, #181a20 100%)',
              boxShadow:
                'inset 0 7px 14px rgba(0,0,0,0.96), 0 1.5px 0 rgba(255,255,255,0.16)',
            }}
          >
            <motion.button
              type="button"
              onPointerDown={handleRedButtonPointerDown}
              animate={{
                y: isPressed ? 6 : 0,
                scale: isPressed ? 0.94 : 1,
              }}
              transition={{ duration: 0.055, ease: [0.16, 1, 0.3, 1] }}
              aria-label="Panik Butonu — Müziği durdur ve temiz tam ekran saate geç"
              title={isCoverOpen ? 'Bas: Müziği kes ve temiz tam ekrana geç' : 'Önce cam kapağı kaldır'}
              className="relative z-10 w-[84px] h-[84px] sm:w-[100px] sm:h-[100px] rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              style={{
                background:
                  'radial-gradient(circle at 36% 28%, #ff8e8e 0%, #ef4444 34%, #dc2626 70%, #991b1b 100%)',
                boxShadow: isPressed
                  ? '0 2px 4px rgba(0,0,0,0.92), inset 0 5px 12px rgba(0,0,0,0.48)'
                  : '0 9px 18px rgba(0,0,0,0.9), 0 0 24px rgba(239,68,68,0.42), inset 0 -7px 12px rgba(127,29,29,0.78)',
              }}
            >
              {/* Glossy Dome Specular Reflection */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[9px] left-[16px] sm:top-[10px] sm:left-[20px] w-[36px] sm:w-[42px] h-[16px] sm:h-[18px] rounded-full rotate-[-18deg]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.82) 0%, rgba(255,255,255,0) 100%)',
                }}
              />
            </motion.button>
          </div>

          {/* Hinged Transparent Glass Safety Cover */}
          <motion.button
            type="button"
            onClick={isCoverOpen ? handleCloseCoverOnly : handleOpenCover}
            aria-label={isCoverOpen ? 'Cam koruma kapağını kapat' : 'Cam koruma kapağını kaldır'}
            title={isCoverOpen ? 'Cam kapağı kapat' : 'Cam kapağı kaldır'}
            initial={false}
            animate={{
              rotateX: isCoverOpen ? 122 : 0,
              y: isCoverOpen ? -8 : 0,
            }}
            transition={{
              type: 'spring',
              stiffness: 680,
              damping: 32,
              mass: 0.55,
            }}
            style={{
              transformOrigin: '50% 10px',
              transformStyle: 'preserve-3d',
              pointerEvents: 'auto',
            }}
            className={`absolute inset-x-[4px] top-[7px] bottom-[4px] rounded-[18px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
              isCoverOpen ? 'z-0' : 'z-20'
            }`}
          >
            {/* Molded Clear Acrylic Body & Gloss Streaks */}
            <span
              aria-hidden="true"
              className="block w-full h-full rounded-[18px] relative overflow-hidden"
              style={{
                background: isCoverOpen
                  ? 'linear-gradient(160deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.12) 55%, rgba(255,255,255,0.28) 100%)'
                  : 'linear-gradient(145deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.06) 46%, rgba(255,255,255,0.22) 100%)',
                border: '1.8px solid rgba(255,255,255,0.58)',
                boxShadow: isCoverOpen
                  ? '0 -8px 20px rgba(0,0,0,0.45), inset 0 1.5px 3px rgba(255,255,255,0.65)'
                  : 'inset 0 2.5px 4px rgba(255,255,255,0.65), inset 0 -4px 10px rgba(255,255,255,0.2), 0 6px 14px rgba(0,0,0,0.4)',
                backdropFilter: 'blur(0.8px)',
              }}
            >
              {/* Diagonal Glass Glare Streak */}
              <span
                className="absolute -top-8 left-3 w-[34px] h-[220px] rotate-[24deg] pointer-events-none"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.42) 50%, rgba(255,255,255,0) 100%)',
                }}
              />
              {/* Bottom Lift Lip */}
              <span className="absolute bottom-[7px] left-1/2 -translate-x-1/2 w-[46px] sm:w-[54px] h-[4px] rounded-full bg-white/75" />
            </span>
          </motion.button>
        </div>
      </div>
    </div>
  );
};
