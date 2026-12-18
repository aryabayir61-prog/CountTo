import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  WIIU_BROWSER_APP,
  WIIU_GRID_APPS,
  WiiUAppId,
  WiiUAppMeta,
  WiiUDockGlobeIcon,
  WiiUGlassTile,
} from './wiiuApps';
import { playWiiUSfx } from './WiiUAudioPlayer';

interface WiiUGridViewProps {
  onLaunchApp: (appId: WiiUAppId) => void;
}

const TOTAL_SLOTS = 15; // Authentic 5x3 Wii U Home Menu Grid

export const WiiUGridView: React.FC<WiiUGridViewProps> = ({ onLaunchApp }) => {
  const [hoveredSlot, setHoveredSlot] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<number>(0);

  // Only the 5 CountTo Arcade games + YouTube populate page 1; remaining slots are clean frosted Wii U empty glass tiles
  const slots: Array<{ key: string; app: WiiUAppMeta | null }> = Array.from(
    { length: TOTAL_SLOTS },
    (_, idx) => {
      if (activePage === 0 && idx < WIIU_GRID_APPS.length) {
        const app = WIIU_GRID_APPS[idx];
        return { key: app.id, app };
      }
      return { key: `empty-${activePage}-${idx}`, app: null };
    }
  );

  const activeHoveredApp =
    slots.find((s) => s.key === hoveredSlot)?.app || null;

  return (
    <div className="relative w-full h-full overflow-hidden select-none flex flex-col justify-between bg-[#eef2f6]">
      {/* Bright Luminous Pearl Atmospheric Sky Stage (matching image_c4551469 & image_375afd7d) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 38%, #ffffff 0%, #f4f6f9 55%, #dfe5ed 100%)',
        }}
      />

      {/* Floating Soft 3D Embossed Pearl Wii U Sky Symbols (matching image_baa7c9fa & image_c4551469) */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Drifting Ring / Disc Emblem */}
        <motion.svg
          viewBox="0 0 120 120"
          animate={{ y: [0, -14, 0], rotate: [-12, -4, -12] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-[10%] left-[21%] w-24 h-24 opacity-60 drop-shadow-[0_10px_18px_rgba(148,163,184,0.22)]"
        >
          <circle cx="60" cy="60" r="40" fill="none" stroke="rgba(255,255,255,0.92)" strokeWidth="14" />
          <circle cx="60" cy="60" r="40" fill="none" stroke="rgba(203,213,225,0.45)" strokeWidth="2" />
        </motion.svg>

        {/* Drifting Rounded Chat Bubble */}
        <motion.svg
          viewBox="0 0 120 100"
          animate={{ y: [0, 12, 0], rotate: [10, 18, 10] }}
          transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-[22%] right-[16%] w-28 h-24 opacity-55 drop-shadow-[0_10px_20px_rgba(148,163,184,0.2)]"
        >
          <rect
            x="16"
            y="14"
            width="88"
            height="58"
            rx="18"
            fill="rgba(255,255,255,0.78)"
            stroke="rgba(226,232,240,0.9)"
            strokeWidth="3"
          />
          <path d="M36 72 L30 88 L50 72 Z" fill="rgba(255,255,255,0.78)" />
        </motion.svg>

        {/* Drifting Frosted Pill Bar */}
        <motion.div
          animate={{ y: [0, -10, 0], rotate: [-18, -11, -18] }}
          transition={{ duration: 9.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-[22%] left-[12%] w-24 h-12 rounded-2xl border-[5px] border-white/85 bg-white/35 shadow-[0_8px_20px_rgba(148,163,184,0.18)]"
        />

        {/* Drifting Soft Square Glyph */}
        <motion.div
          animate={{ y: [0, 14, 0], rotate: [20, 28, 20] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-[26%] right-[14%] w-16 h-16 rounded-2xl border-[5px] border-white/85 bg-white/30 shadow-[0_8px_20px_rgba(148,163,184,0.18)]"
        />
      </div>

      {/* Top Bar: Left Mii User Tile + Center Page Indicator Bar */}
      <div className="relative z-20 flex items-center justify-center px-5 sm:px-8 pt-4 sm:pt-5 shrink-0">
        {/* Top-Left Mii User Tile (matching image_c4551469) */}
        <div className="absolute left-4 sm:left-7 top-3.5 sm:top-5">
          <div
            className="relative w-14 h-14 sm:w-[74px] sm:h-[74px] rounded-[18px] sm:rounded-[21px] p-[5px]"
            style={{
              background:
                'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(220,226,234,0.88) 65%, rgba(203,213,225,0.85) 100%)',
              boxShadow:
                '0 8px 18px rgba(30,41,59,0.12), inset 0 1.5px 1.5px rgba(255,255,255,0.98)',
            }}
          >
            <div className="w-full h-full rounded-[13px] sm:rounded-[16px] bg-gradient-to-b from-[#ffffff] to-[#e4e9f0] flex items-end justify-center overflow-hidden shadow-[inset_0_1px_2px_rgba(15,23,42,0.08)]">
              <svg viewBox="0 0 60 60" className="w-[88%] h-[88%]">
                <path d="M12 60 C12 43, 48 43, 48 60 Z" fill="#1d4ed8" />
                <circle cx="30" cy="26" r="14" fill="#f5cfa0" />
                <path d="M16 24 C16 10, 44 10, 44 24 C40 16, 20 16, 16 24 Z" fill="#3f2314" />
                <circle cx="24.5" cy="26" r="2.1" fill="#18181b" />
                <circle cx="35.5" cy="26" r="2.1" fill="#18181b" />
                <path d="M25 32.5 Q30 36 35 32.5" fill="none" stroke="#451a03" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </div>
            {/* Authentic Orange Badge Corner */}
            <div
              className="absolute -top-1 -right-1 w-5 h-5 sm:w-6 sm:h-6 rounded-[6px] bg-gradient-to-b from-[#fb923c] to-[#ea580c] border-[1.5px] border-white flex items-center justify-center shadow-sm"
              aria-hidden="true"
            >
              <span className="text-[10px] sm:text-xs font-black text-white leading-none">C</span>
            </div>
          </div>
        </div>

        {/* Center Page Dots (Cyan active bar + muted square dots) */}
        <div className="flex items-center gap-2 sm:gap-2.5 py-2.5">
          {[0, 1, 2, 3, 4].map((pageIdx) => {
            const isCurrent = activePage === pageIdx;
            return (
              <button
                key={pageIdx}
                type="button"
                onClick={() => {
                  playWiiUSfx('hover');
                  setActivePage(pageIdx);
                }}
                aria-label={`Menü Sayfası ${pageIdx + 1}`}
                className={`transition-all duration-200 cursor-pointer rounded-[4px] ${
                  isCurrent
                    ? 'w-7 h-3.5 sm:w-8 sm:h-4 bg-[#00b4f0] shadow-[0_2px_8px_rgba(0,180,240,0.42)]'
                    : 'w-2.5 h-2.5 bg-slate-400/50 hover:bg-slate-400/80'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Center 5x3 Wii U Crystal Tiles Grid */}
      <div className="relative z-20 flex-1 flex items-center justify-center px-4 sm:px-14 md:px-24 py-1 min-h-0">
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 sm:gap-4 md:gap-5 w-full max-w-[820px]">
          {slots.map((slot) => {
            const isHovered = hoveredSlot === slot.key;

            if (!slot.app) {
              // Authentic Clean Frosted Pearl Empty Wii U Slot (NO diagonal stripes)
              return (
                <div
                  key={slot.key}
                  onMouseEnter={() => setHoveredSlot(slot.key)}
                  onMouseLeave={() => setHoveredSlot((p) => (p === slot.key ? null : p))}
                  className="aspect-square relative rounded-[20px] sm:rounded-[25px] p-[6px] transition-all duration-150"
                  style={{
                    background: isHovered
                      ? 'linear-gradient(180deg, rgba(125,211,252,0.82) 0%, rgba(14,165,233,0.72) 100%)'
                      : 'linear-gradient(155deg, rgba(255,255,255,0.90) 0%, rgba(224,230,238,0.76) 55%, rgba(210,217,226,0.72) 100%)',
                    boxShadow:
                      '0 8px 18px rgba(30,41,59,0.08), inset 0 1.5px 1.5px rgba(255,255,255,0.96), inset 0 -1.5px 3px rgba(148,163,184,0.28)',
                  }}
                >
                  <div
                    className="w-full h-full rounded-[14px] sm:rounded-[18px]"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(235,240,245,0.52) 100%)',
                      boxShadow:
                        'inset 0 1px 4px rgba(148,163,184,0.16), 0 0 0 1px rgba(255,255,255,0.55)',
                    }}
                  />
                </div>
              );
            }

            const app = slot.app;
            const isSelected = isHovered;

            return (
              <div key={slot.key} className="relative aspect-square">
                <motion.button
                  type="button"
                  onClick={() => {
                    playWiiUSfx('select');
                    onLaunchApp(app.id);
                  }}
                  onMouseEnter={() => {
                    setHoveredSlot(slot.key);
                    playWiiUSfx('hover');
                  }}
                  onMouseLeave={() => setHoveredSlot((p) => (p === slot.key ? null : p))}
                  onFocus={() => setHoveredSlot(slot.key)}
                  whileHover={{ scale: 1.07 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                  className="relative w-full h-full cursor-pointer focus-visible:outline-none z-10"
                  aria-label={`${app.title} başlat`}
                >
                  <WiiUGlassTile
                    app={app}
                    selected={isSelected}
                    bottomLipText={isSelected ? 'Başlat' : undefined}
                  />

                  {/* Authentic Wii U Gloved "1" Hand Pointer (matching image_375afd7d) */}
                  {isSelected && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none hidden sm:flex absolute right-1 top-3 z-30 drop-shadow-[0_4px_8px_rgba(0,110,180,0.42)]"
                    >
                      <svg viewBox="0 0 42 50" className="w-9 h-10">
                        <path
                          d="M16 4 C14 4 12.5 6 12.5 8.5 L12.5 21 L9.5 18.8 C7.5 17.5 5 18.5 5 20.8 C5 22.8 7.5 25.5 10.5 28.5 L14.5 36.5 C15.8 39 18 40.5 21 40.5 L29 40.5 C32.5 40.5 34.5 37.5 34.5 33.5 L34.5 21 C34.5 17.8 31.5 16.8 29 17.8 L29 15.8 C29 13.5 26 12.5 23.8 13.8 L23.8 12.5 C23.8 10.2 20.8 9.2 18.8 10.5 L18.8 8.5 C18.8 6 17.5 4 16 4 Z"
                          fill="#ffffff"
                          stroke="#0085cc"
                          strokeWidth="2.6"
                          strokeLinejoin="round"
                        />
                        <text
                          x="22.8"
                          y="34.5"
                          textAnchor="middle"
                          fill="#0085cc"
                          fontSize="13.5"
                          fontWeight="900"
                          fontFamily="sans-serif"
                        >
                          1
                        </text>
                      </svg>
                    </div>
                  )}
                </motion.button>

                {/* Borderless Soft White Wii U Balloon Label Below Selected Tile (matching image_375afd7d) */}
                <AnimatePresence>
                  {isSelected && activeHoveredApp?.id === app.id && (
                    <motion.div
                      initial={{ opacity: 0, y: 4, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.95 }}
                      transition={{ duration: 0.13 }}
                      className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[calc(100%+12px)] z-40 whitespace-nowrap bg-white/97 text-[#32373f] text-sm sm:text-base font-medium px-5 py-2.5 rounded-[18px]"
                      style={{
                        boxShadow:
                          '0 14px 32px rgba(51, 65, 85, 0.2), 0 2px 6px rgba(15, 23, 42, 0.08)',
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-white rotate-45"
                      />
                      <span className="relative z-10">{app.title}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Dock: Standalone Glossy Blue Browser Globe (matching image_c4551469 — NO outer white box) */}
      <div className="relative z-20 flex items-center justify-center pb-5 sm:pb-7 pt-1 shrink-0">
        <div className="relative">
          <motion.button
            type="button"
            onClick={() => {
              playWiiUSfx('select');
              onLaunchApp('browser');
            }}
            onMouseEnter={() => {
              setHoveredSlot('dock-browser');
              playWiiUSfx('hover');
            }}
            onMouseLeave={() => setHoveredSlot((p) => (p === 'dock-browser' ? null : p))}
            whileHover={{ scale: 1.15, y: -3 }}
            whileTap={{ scale: 0.94 }}
            transition={{ duration: 0.14 }}
            aria-label={WIIU_BROWSER_APP.title}
            className="w-12 h-12 sm:w-14 sm:h-14 cursor-pointer focus-visible:outline-none"
          >
            <WiiUDockGlobeIcon />
          </motion.button>

          <AnimatePresence>
            {hoveredSlot === 'dock-browser' && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.13 }}
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[calc(100%+10px)] z-40 whitespace-nowrap bg-white/97 text-[#32373f] text-xs sm:text-sm font-medium px-3.5 py-1.5 rounded-xl"
                style={{
                  boxShadow: '0 10px 24px rgba(51, 65, 85, 0.2)',
                }}
              >
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white rotate-45"
                />
                <span className="relative z-10">İnternet Tarayıcısı</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
