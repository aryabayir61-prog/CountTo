import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  WIIU_BROWSER_APP,
  WIIU_GRID_APPS,
  WiiUAppId,
  WiiUAppMeta,
  WiiUGlassTile,
  WiiUAppGlyph,
} from './wiiuApps';
import { playWiiUSfx } from './WiiUAudioPlayer';

interface WiiUGridViewProps {
  onLaunchApp: (appId: WiiUAppId) => void;
}

const TOTAL_SLOTS = 15; // Authentic 5x3 Wii U Home Grid

export const WiiUGridView: React.FC<WiiUGridViewProps> = ({ onLaunchApp }) => {
  const [hoveredSlot, setHoveredSlot] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<number>(0);

  // Build exact 15 slots: first 6 are real apps (5 Arcade games + YouTube), remaining 9 are clean empty Wii U glass slots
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
      {/* Bright Luminous Pearl Atmospheric Background + Floating Soft 3D Symbols (matching screenshot 3 & 4) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 35%, #ffffff 0%, #f1f4f8 58%, #dde3eb 100%)',
        }}
      />

      {/* Floating Subtle Translucent Background Shapes */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div
          animate={{ y: [0, -14, 0], rotate: [12, 18, 12] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-[18%] left-[12%] w-16 h-16 rounded-2xl border-4 border-white/80 bg-white/30 shadow-[0_8px_24px_rgba(148,163,184,0.18)] blur-[0.5px]"
        />
        <motion.div
          animate={{ y: [0, 12, 0], rotate: [-10, -4, -10] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-[22%] right-[16%] w-20 h-20 rounded-full border-[6px] border-white/85 bg-white/20 shadow-[0_8px_24px_rgba(148,163,184,0.16)] blur-[0.5px]"
        />
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-[24%] left-[22%] w-14 h-10 rounded-xl border-4 border-white/80 bg-white/25 blur-[0.5px]"
        />
      </div>

      {/* Top Bar: Left User Mii Profile Tile + Center Page Indicator Dots */}
      <div className="relative z-20 flex items-center justify-center px-5 sm:px-8 pt-4 sm:pt-6 shrink-0">
        {/* Top-Left Mii User Tile (matching screenshot 4) */}
        <div className="absolute left-4 sm:left-7 top-4 sm:top-5">
          <div
            className="relative w-14 h-14 sm:w-[74px] sm:h-[74px] rounded-[16px] sm:rounded-[20px] p-1"
            style={{
              background:
                'linear-gradient(160deg, rgba(255,255,255,0.96) 0%, rgba(215,221,229,0.86) 100%)',
              boxShadow:
                '0 8px 18px rgba(15,23,42,0.12), inset 0 1.5px 1.5px rgba(255,255,255,0.95)',
            }}
          >
            <div className="w-full h-full rounded-[12px] sm:rounded-[15px] bg-gradient-to-b from-[#f1f5f9] to-[#dce3ec] flex items-end justify-center overflow-hidden">
              <svg viewBox="0 0 60 60" className="w-[88%] h-[88%]">
                <path d="M12 60 C12 43, 48 43, 48 60 Z" fill="#1d4ed8" />
                <circle cx="30" cy="26" r="14" fill="#f5cfa0" />
                <path d="M16 24 C16 10, 44 10, 44 24 C40 16, 20 16, 16 24 Z" fill="#3f2314" />
                <circle cx="24.5" cy="26" r="2.1" fill="#18181b" />
                <circle cx="35.5" cy="26" r="2.1" fill="#18181b" />
                <path d="M25 32.5 Q30 36 35 32.5" fill="none" stroke="#451a03" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </div>
            {/* Classic Orange Badge at Top-Right Corner of User Tile */}
            <div
              className="absolute -top-1 -right-1 w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-gradient-to-b from-[#fb923c] to-[#ea580c] border border-white flex items-center justify-center shadow-sm"
              aria-hidden="true"
            >
              <span className="text-[10px] sm:text-xs font-black text-white leading-none">C</span>
            </div>
          </div>
        </div>

        {/* Center Page Dots (Cyan active bar + muted square dots) */}
        <div className="flex items-center gap-2 sm:gap-2.5 py-2">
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
                    ? 'w-6 h-3.5 sm:w-7 sm:h-4 bg-[#00b4f0] shadow-[0_2px_8px_rgba(0,180,240,0.45)]'
                    : 'w-2.5 h-2.5 bg-slate-400/55 hover:bg-slate-400/80'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Center 5x3 Wii U Tiles Grid */}
      <div className="relative z-20 flex-1 flex items-center justify-center px-4 sm:px-14 md:px-24 py-2 min-h-0">
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 sm:gap-4 md:gap-5 w-full max-w-[820px]">
          {slots.map((slot) => {
            const isHovered = hoveredSlot === slot.key;

            if (!slot.app) {
              // Authentic Empty Blank Wii U Slot (clean frosted glass outline, zero fake icons)
              return (
                <div
                  key={slot.key}
                  onMouseEnter={() => setHoveredSlot(slot.key)}
                  onMouseLeave={() => setHoveredSlot((p) => (p === slot.key ? null : p))}
                  className="aspect-square relative rounded-[18px] sm:rounded-[22px] p-[5px] sm:p-[6px] transition-transform duration-150"
                  style={{
                    background: isHovered
                      ? 'linear-gradient(180deg, rgba(125,211,252,0.85) 0%, rgba(14,165,233,0.75) 100%)'
                      : 'linear-gradient(160deg, rgba(255,255,255,0.88) 0%, rgba(214,221,230,0.68) 100%)',
                    boxShadow:
                      '0 6px 14px rgba(15,23,42,0.06), inset 0 1px 1.5px rgba(255,255,255,0.9)',
                  }}
                >
                  <div
                    className="w-full h-full rounded-[13px] sm:rounded-[16px]"
                    style={{
                      background:
                        'repeating-linear-gradient(45deg, rgba(241,245,249,0.9) 0px, rgba(241,245,249,0.9) 10px, rgba(232,238,245,0.82) 10px, rgba(232,238,245,0.82) 20px)',
                      boxShadow: 'inset 0 2px 5px rgba(148,163,184,0.16)',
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
                  <WiiUGlassTile app={app} selected={isSelected} />

                  {/* Authentic Wii U "Başlat / Start" label on bottom lip of cyan bezel + Gloved "1" Pointer */}
                  {isSelected && (
                    <>
                      <div className="pointer-events-none absolute inset-x-0 -bottom-1.5 flex justify-center z-20">
                        <span className="px-2.5 py-[1px] rounded-full bg-[#0094d8] text-white text-[10px] sm:text-[11px] font-bold tracking-tight shadow-sm border border-white/70">
                          Başlat
                        </span>
                      </div>

                      {/* Gloved "1" Hand Pointer (matching screenshot 5) */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none hidden sm:flex absolute right-1 top-3 z-30 drop-shadow-[0_4px_8px_rgba(0,119,182,0.45)]"
                      >
                        <svg viewBox="0 0 40 48" className="w-8 h-9">
                          <path
                            d="M15 4 C13 4 12 6 12 8 L12 20 L9 18 C7 17 5 18 5 20 C5 22 7 24 10 27 L14 35 C15 37 17 39 20 39 L28 39 C31 39 33 36 33 32 L33 20 C33 17 30 16 28 17 L28 15 C28 13 25 12 23 13 L23 12 C23 10 20 9 18 10 L18 8 C18 6 17 4 15 4 Z"
                            fill="#ffffff"
                            stroke="#0088cc"
                            strokeWidth="2.4"
                            strokeLinejoin="round"
                          />
                          <text
                            x="22"
                            y="33"
                            textAnchor="middle"
                            fill="#0088cc"
                            fontSize="12"
                            fontWeight="900"
                            fontFamily="sans-serif"
                          >
                            1
                          </text>
                        </svg>
                      </div>
                    </>
                  )}
                </motion.button>

                {/* Floating White Speech-Balloon Tooltip Below Selected Tile (matching screenshot 5) */}
                <AnimatePresence>
                  {isSelected && activeHoveredApp?.id === app.id && (
                    <motion.div
                      initial={{ opacity: 0, y: 4, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.95 }}
                      transition={{ duration: 0.14 }}
                      className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[calc(100%+12px)] z-40 whitespace-nowrap bg-white/96 text-[#333840] text-xs sm:text-base font-medium px-4 py-2 rounded-2xl shadow-[0_12px_28px_rgba(15,23,42,0.18)] border border-slate-200/80"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white rotate-45 border-l border-t border-slate-200/80"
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

      {/* Bottom Dock: Standalone Wii U Blue Globe Browser Icon (matching screenshot 4 & 5) */}
      <div className="relative z-20 flex items-center justify-center pb-5 sm:pb-7 pt-2 shrink-0">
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
            whileHover={{ scale: 1.14, y: -3 }}
            whileTap={{ scale: 0.94 }}
            transition={{ duration: 0.14 }}
            aria-label={WIIU_BROWSER_APP.title}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full cursor-pointer focus-visible:outline-none shadow-[0_8px_20px_rgba(29,78,216,0.28)] ring-2 ring-white/90 overflow-hidden"
          >
            <WiiUAppGlyph id="browser" />
          </motion.button>

          <AnimatePresence>
            {hoveredSlot === 'dock-browser' && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.14 }}
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[calc(100%+10px)] z-40 whitespace-nowrap bg-white/96 text-slate-800 text-xs font-semibold px-3 py-1.5 rounded-xl shadow-lg border border-slate-200/80"
              >
                İnternet Tarayıcısı
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
