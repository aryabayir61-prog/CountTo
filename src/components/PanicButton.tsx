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
        style={{ perspective: '520px' }}
      >
        {/* Machined Jet-Black Housing Block */}
        <div
          className="relative w-[66px] h-[78px] rounded-[11px] flex flex-col items-center justify-end pb-[9px]"
          style={{
            background:
              'linear-gradient(155deg, #2b2d35 0%, #121318 34%, #06070a 100%)',
            boxShadow:
              '0 14px 30px rgba(0,0,0,0.72), 0 4px 10px rgba(0,0,0,0.5), inset 0 1px 0.5px rgba(255,255,255,0.24), inset 0 -2px 4px rgba(0,0,0,0.88)',
            border: '1px solid rgba(255,255,255,0.14)',
          }}
        >
          {/* Upper Hinge Block / Bevel Shoulder */}
          <div
            aria-hidden="true"
            className="w-[58px] h-[14px] mb-auto mt-[4px] rounded-[5px] flex items-center justify-between px-2"
            style={{
              background:
                'linear-gradient(180deg, #2f313a 0%, #15161c 100%)',
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.22), 0 1.5px 2.5px rgba(0,0,0,0.78)',
            }}
          >
            <span className="w-[3.5px] h-[3.5px] rounded-full bg-zinc-400/55" />
            <span className="w-[22px] h-[2.5px] rounded-full bg-black/75" />
            <span className="w-[3.5px] h-[3.5px] rounded-full bg-zinc-400/55" />
          </div>

          {/* Recessed Collar Well + Bright Glossy Red Dome Button */}
          <div
            className="relative w-[50px] h-[50px] rounded-full flex items-center justify-center"
            style={{
              background: 'radial-gradient(circle, #020203 58%, #181a20 100%)',
              boxShadow:
                'inset 0 3.5px 7px rgba(0,0,0,0.96), 0 1px 0 rgba(255,255,255,0.15)',
            }}
          >
            <motion.button
              type="button"
              onPointerDown={handleRedButtonPointerDown}
              animate={{
                y: isPressed ? 3.5 : 0,
                scale: isPressed ? 0.94 : 1,
              }}
              transition={{ duration: 0.055, ease: [0.16, 1, 0.3, 1] }}
              aria-label="Panik Butonu — Müziği durdur ve temiz tam ekran saate geç"
              title={isCoverOpen ? 'Bas: Müziği kes ve temiz tam ekrana geç' : 'Önce cam kapağı kaldır'}
              className="relative z-10 w-[42px] h-[42px] rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              style={{
                background:
                  'radial-gradient(circle at 36% 28%, #ff8a8a 0%, #ef4444 34%, #dc2626 70%, #991b1b 100%)',
                boxShadow: isPressed
                  ? '0 1px 2px rgba(0,0,0,0.9), inset 0 2.5px 6px rgba(0,0,0,0.45)'
                  : '0 5px 9px rgba(0,0,0,0.88), 0 0 14px rgba(239,68,68,0.38), inset 0 -3.5px 6px rgba(127,29,29,0.78)',
              }}
            >
              {/* Glossy Dome Specular Reflection */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[4.5px] left-[8px] w-[18px] h-[8px] rounded-full rotate-[-18deg]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 100%)',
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
              y: isCoverOpen ? -4 : 0,
            }}
            transition={{
              type: 'spring',
              stiffness: 680,
              damping: 32,
              mass: 0.55,
            }}
            style={{
              transformOrigin: '50% 5px',
              transformStyle: 'preserve-3d',
              pointerEvents: 'auto',
            }}
            className={`absolute inset-x-[2px] top-[4px] bottom-[2.5px] rounded-[10px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
              isCoverOpen ? 'z-0' : 'z-20'
            }`}
          >
            {/* Molded Clear Acrylic Body & Gloss Streaks */}
            <span
              aria-hidden="true"
              className="block w-full h-full rounded-[10px] relative overflow-hidden"
              style={{
                background: isCoverOpen
                  ? 'linear-gradient(160deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.12) 55%, rgba(255,255,255,0.28) 100%)'
                  : 'linear-gradient(145deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.06) 46%, rgba(255,255,255,0.22) 100%)',
                border: '1.3px solid rgba(255,255,255,0.58)',
                boxShadow: isCoverOpen
                  ? '0 -5px 12px rgba(0,0,0,0.42), inset 0 1px 2px rgba(255,255,255,0.65)'
                  : 'inset 0 1.5px 2.5px rgba(255,255,255,0.65), inset 0 -2px 5px rgba(255,255,255,0.2), 0 3.5px 8px rgba(0,0,0,0.38)',
                backdropFilter: 'blur(0.6px)',
              }}
            >
              {/* Diagonal Glass Glare Streak */}
              <span
                className="absolute -top-4 left-1.5 w-[16px] h-[96px] rotate-[24deg] pointer-events-none"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.42) 50%, rgba(255,255,255,0) 100%)',
                }}
              />
              {/* Bottom Lift Lip */}
              <span className="absolute bottom-[3px] left-1/2 -translate-x-1/2 w-[22px] h-[2.5px] rounded-full bg-white/75" />
            </span>
          </motion.button>
        </div>
      </div>
    </div>
  );
};
