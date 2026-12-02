import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Play, Pause } from 'lucide-react';
import { BoxColorOption, RibbonColorOption } from '../data/giftItems';
import { SongTrack } from '../utils/trackConstants';

interface WrappedGiftBoxProps {
  boxColor: BoxColorOption;
  ribbonColor: RibbonColorOption;
  label?: string;
  size?: 'mini' | 'hero';
  unwrapStage?: 'closed' | 'shaking' | 'unwrapping' | 'open';
  onClick?: () => void;
}

export const WrappedGiftBox: React.FC<WrappedGiftBoxProps> = ({
  boxColor,
  ribbonColor,
  label,
  size = 'hero',
  unwrapStage = 'closed',
  onClick,
}) => {
  const isMini = size === 'mini';
  const isUnwrapping = unwrapStage === 'unwrapping' || unwrapStage === 'open';
  const isShaking = unwrapStage === 'shaking';

  const boxWidthClass = isMini ? 'w-[66px] h-[58px]' : 'w-[250px] sm:w-[290px] h-[210px] sm:h-[240px]';
  const lidWidthClass = isMini ? 'w-[72px] h-[18px]' : 'w-[272px] sm:w-[314px] h-[54px] sm:h-[60px]';
  const ribbonVWidth = isMini ? 'w-3' : 'w-10 sm:w-12';
  const ribbonHHeight = isMini ? 'h-3' : 'h-10 sm:h-12';

  return (
    <motion.div
      onClick={onClick}
      animate={
        isShaking
          ? {
              rotate: [0, -3.5, 3.5, -2.5, 2.5, 0],
              scale: [1, 1.03, 0.98, 1.04, 1],
            }
          : { rotate: 0, scale: 1 }
      }
      transition={{ duration: 0.36, ease: 'easeInOut' }}
      className={`relative flex flex-col items-center justify-end select-none ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      {/* Ambient Radial Glow under Box */}
      <div
        className={`absolute -bottom-3 rounded-full blur-2xl pointer-events-none transition-opacity duration-500 ${
          isMini ? 'w-16 h-6 opacity-60' : 'w-64 h-16 opacity-80'
        }`}
        style={{ background: boxColor.glow }}
      />

      {/* Sculpted Lid + Satin Bow */}
      <motion.div
        animate={
          isUnwrapping
            ? {
                y: isMini ? -24 : -130,
                x: isMini ? 14 : 78,
                rotate: 26,
                opacity: 0,
                scale: 0.9,
              }
            : { y: 0, x: 0, rotate: 0, opacity: 1, scale: 1 }
        }
        transition={{ duration: 0.58, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-20 flex flex-col items-center"
      >
        {/* Multi-loop Sculpted Bow (SVG) */}
        <motion.svg
          viewBox="0 0 120 56"
          animate={
            isUnwrapping ? { scale: 0.6, opacity: 0 } : { scale: 1, opacity: 1 }
          }
          transition={{ duration: 0.25 }}
          className={`${
            isMini ? 'w-11 h-5 -mb-1.5' : 'w-36 h-16 sm:w-40 sm:h-[70px] -mb-3'
          } relative z-30 drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]`}
        >
          {/* Left & Right Ribbon Tails */}
          <path
            d="M54 34 Q36 44 26 54 L37 52 L47 40 Z"
            fill={ribbonColor.shadow}
          />
          <path
            d="M66 34 Q84 44 94 54 L83 52 L73 40 Z"
            fill={ribbonColor.shadow}
          />
          {/* Left Bow Loop */}
          <path
            d="M56 32 C34 8 10 14 14 33 C17 44 38 41 56 32 Z"
            fill={ribbonColor.main}
            stroke={ribbonColor.highlight}
            strokeOpacity="0.6"
            strokeWidth="1.5"
          />
          <path
            d="M52 31 C36 17 20 21 22 31 C24 38 38 36 52 31 Z"
            fill={ribbonColor.shadow}
            opacity="0.35"
          />
          {/* Right Bow Loop */}
          <path
            d="M64 32 C86 8 110 14 106 33 C103 44 82 41 64 32 Z"
            fill={ribbonColor.main}
            stroke={ribbonColor.highlight}
            strokeOpacity="0.6"
            strokeWidth="1.5"
          />
          <path
            d="M68 31 C84 17 100 21 98 31 C96 38 82 36 68 31 Z"
            fill={ribbonColor.shadow}
            opacity="0.35"
          />
          {/* Center Satin Knot */}
          <rect
            x="51"
            y="22"
            width="18"
            height="17"
            rx="6"
            fill={ribbonColor.main}
            stroke={ribbonColor.highlight}
            strokeWidth="1.6"
          />
        </motion.svg>

        {/* Lid Body */}
        <div
          className={`${lidWidthClass} relative rounded-lg overflow-hidden shadow-[0_10px_22px_rgba(0,0,0,0.5)] border`}
          style={{
            background: boxColor.lidBg,
            borderColor: boxColor.border,
          }}
        >
          {/* Specular Top Sheen */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-black/25 pointer-events-none" />
          {/* Vertical Ribbon Over Lid */}
          <div
            className={`absolute inset-y-0 left-1/2 -translate-x-1/2 ${ribbonVWidth}`}
            style={{
              background: `linear-gradient(90deg, ${ribbonColor.shadow} 0%, ${ribbonColor.main} 35%, ${ribbonColor.highlight} 52%, ${ribbonColor.main} 75%, ${ribbonColor.shadow} 100%)`,
            }}
          />
        </div>
      </motion.div>

      {/* Main Box Base */}
      <div
        className={`${boxWidthClass} -mt-1 relative z-10 rounded-b-xl rounded-t-sm overflow-hidden shadow-[0_22px_45px_rgba(0,0,0,0.72)] border-x border-b`}
        style={{
          background: boxColor.boxBg,
          borderColor: boxColor.border,
        }}
      >
        {/* Top Lid Cast Shadow */}
        <div
          className={`w-full ${isMini ? 'h-2' : 'h-4'} bg-gradient-to-b from-black/45 to-transparent pointer-events-none`}
        />

        {/* Foil Diagonal Pattern Sheen */}
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage:
              'repeating-linear-gradient(45deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 2px, transparent 2px, transparent 14px)',
          }}
        />

        {/* Vertical Ribbon */}
        <motion.div
          animate={isUnwrapping ? { scaleX: 0, opacity: 0 } : { scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.28 }}
          className={`absolute inset-y-0 left-1/2 -translate-x-1/2 ${ribbonVWidth} shadow-md`}
          style={{
            background: `linear-gradient(90deg, ${ribbonColor.shadow} 0%, ${ribbonColor.main} 35%, ${ribbonColor.highlight} 52%, ${ribbonColor.main} 75%, ${ribbonColor.shadow} 100%)`,
          }}
        />

        {/* Horizontal Ribbon */}
        <motion.div
          animate={isUnwrapping ? { scaleY: 0, opacity: 0 } : { scaleY: 1, opacity: 1 }}
          transition={{ duration: 0.28 }}
          className={`absolute inset-x-0 top-1/2 -translate-y-1/2 ${ribbonHHeight} shadow-md`}
          style={{
            background: `linear-gradient(180deg, ${ribbonColor.shadow} 0%, ${ribbonColor.main} 35%, ${ribbonColor.highlight} 52%, ${ribbonColor.main} 75%, ${ribbonColor.shadow} 100%)`,
          }}
        />

        {/* Hanging Gift Tag (Hero mode only when label exists) */}
        {!isMini && label && (
          <motion.div
            initial={{ rotate: -6 }}
            animate={{ rotate: [-5, 3, -5] }}
            transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut' }}
            style={{ transformOrigin: 'top center' }}
            className="absolute top-3 right-5 sm:right-7 z-20 px-3 py-1.5 rounded-md bg-[#fffdf7] text-neutral-900 shadow-lg border border-amber-200 max-w-[125px]"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mx-auto mb-1" />
            <div className="text-[11px] font-bold tracking-tight text-center truncate">
              {label}
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

interface GiftVinylDiscProps {
  track: SongTrack;
  isPlaying: boolean;
  interactive?: boolean;
  onTogglePlay?: () => void;
}

export const GiftVinylDisc: React.FC<GiftVinylDiscProps> = ({
  track,
  isPlaying,
  interactive = true,
  onTogglePlay,
}) => {
  const discRef = useRef<HTMLDivElement | null>(null);
  const angleRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(isPlaying);
  isPlayingRef.current = isPlaying;

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (isPlayingRef.current) {
        angleRef.current = (angleRef.current + 78 * dt) % 360;
        if (discRef.current) {
          discRef.current.style.transform = `rotate(${angleRef.current.toFixed(2)}deg)`;
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative flex items-center select-none w-[138px] h-[94px]">
      {/* Album Sleeve */}
      <div
        className="relative z-20 w-[82px] h-[82px] rounded-[4px] overflow-hidden shrink-0 border border-white/20"
        style={{
          boxShadow: '0 10px 22px rgba(0,0,0,0.7), 3px 0 10px rgba(0,0,0,0.4)',
        }}
      >
        <img
          src={track.albumCover}
          alt={track.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
          draggable={false}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-black/30 pointer-events-none" />
      </div>

      {/* CountTo Grooved Vinyl Platter */}
      <div
        className="relative z-10 -ml-8 w-[86px] h-[86px] rounded-full shrink-0 flex items-center justify-center shadow-[0_10px_24px_rgba(0,0,0,0.8)]"
        style={{ background: '#0a0a0c' }}
      >
        <div
          ref={discRef}
          className="w-full h-full rounded-full relative flex items-center justify-center"
          style={{
            background:
              'repeating-radial-gradient(circle at center, #0c0c0f 0px, #0c0c0f 1.5px, #17171d 2.2px, #0a0a0d 3px)',
          }}
        >
          <div className="absolute inset-0 rounded-full border border-white/15 pointer-events-none" />
          <div
            className="relative w-[36px] h-[36px] rounded-full flex flex-col items-center justify-center text-center px-1 shadow-inner"
            style={{
              background: `radial-gradient(circle at 38% 32%, ${track.colors[0]} 0%, #1c1c21 85%)`,
            }}
          >
            <div className="absolute inset-[2px] rounded-full border border-white/30 pointer-events-none" />
            <span className="text-[5.5px] font-bold text-white leading-none truncate max-w-[26px]">
              {track.name}
            </span>
            <div className="w-1.5 h-1.5 rounded-full bg-zinc-200 border border-black mt-0.5" />
          </div>
        </div>

        {/* Overhead Specular Sheen */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none opacity-45 mix-blend-screen"
          style={{
            background:
              'conic-gradient(from 25deg at 50% 50%, transparent 0deg, rgba(255,255,255,0.24) 28deg, transparent 90deg, transparent 180deg, rgba(255,255,255,0.2) 208deg, transparent 270deg)',
          }}
        />
      </div>

      {/* Interactive Play/Pause mini trigger */}
      {interactive && onTogglePlay && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onTogglePlay();
          }}
          title={isPlaying ? 'Plağımı Durdur' : 'Hediyeyi Çal'}
          className="absolute -bottom-1 right-1 z-30 w-7 h-7 rounded-full bg-white text-neutral-950 shadow-lg flex items-center justify-center hover:scale-110 active:scale-95 transition-transform cursor-pointer"
        >
          {isPlaying ? (
            <Pause className="w-3.5 h-3.5 fill-neutral-950" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-neutral-950 ml-0.5" />
          )}
        </button>
      )}
    </div>
  );
};
