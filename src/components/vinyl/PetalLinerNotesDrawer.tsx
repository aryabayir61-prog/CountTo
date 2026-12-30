import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCw, X } from 'lucide-react';
import {
  PETAL_EDITION_META,
  PETAL_PRESSINGS,
  PETAL_SLEEVE_ART,
  PetalPressingId,
  PetalVinylSide,
} from '../../utils/petalVinyl';

interface PetalLinerNotesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  pressing: PetalPressingId;
  onChangePressing: (id: PetalPressingId) => void;
  side: PetalVinylSide;
  onFlipSide: () => void;
}

const PRESSING_ORDER: PetalPressingId[] = ['opal', 'silver', 'rosewater'];

export const PetalLinerNotesDrawer: React.FC<PetalLinerNotesDrawerProps> = ({
  isOpen,
  onClose,
  pressing,
  onChangePressing,
  side,
  onFlipSide,
}) => {
  const cfg = PETAL_PRESSINGS[pressing];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 z-40 bg-black/45 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ opacity: 0, x: 36 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 36 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 top-0 bottom-0 z-50 w-full max-w-[360px] bg-[#161518]/96 backdrop-blur-2xl border-l border-white/10 text-zinc-100 p-6 flex flex-col justify-between overflow-y-auto"
          >
            <div className="flex flex-col gap-6">
              {/* Header */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3
                    className="text-3xl italic text-white leading-none"
                    style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                  >
                    {PETAL_EDITION_META.title}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-zinc-400 mt-1.5">
                    <span>{PETAL_EDITION_META.artist}</span>
                    <span aria-hidden="true">·</span>
                    <span>{PETAL_EDITION_META.editionLabel}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Kapat"
                  className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.16] flex items-center justify-center text-zinc-300 hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Sleeve Mini Preview + Unboxed Specs */}
              <div className="flex items-center gap-4 pb-5 border-b border-white/10">
                <img
                  src={PETAL_SLEEVE_ART}
                  alt="petal özel kapak"
                  className="w-16 h-16 rounded-md object-cover shrink-0 shadow-lg"
                />
                <div className="flex flex-col gap-1 text-xs text-zinc-300 min-w-0">
                  <span className="font-medium text-white">{PETAL_EDITION_META.label}</span>
                  <span className="text-zinc-400 font-mono text-[11px] tabular-nums">
                    {PETAL_EDITION_META.catalogNumber} · {PETAL_EDITION_META.releaseDate}
                  </span>
                  <span className="text-zinc-400 text-[11px]">
                    {PETAL_EDITION_META.speedLabel} · {PETAL_EDITION_META.weightLabel}
                  </span>
                </div>
              </div>

              {/* Pressing Variant Selector */}
              <div className="flex flex-col gap-2.5">
                <span className="text-xs font-medium text-zinc-400">Baskı Rengi</span>
                <div className="grid grid-cols-3 gap-2">
                  {PRESSING_ORDER.map((id) => {
                    const item = PETAL_PRESSINGS[id];
                    const active = pressing === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangePressing(id)}
                        className={`flex flex-col items-center gap-2 p-2.5 rounded-xl transition-colors cursor-pointer ${
                          active
                            ? 'bg-white/[0.12] text-white'
                            : 'bg-white/[0.04] hover:bg-white/[0.08] text-zinc-400'
                        }`}
                      >
                        <span
                          className="w-9 h-9 rounded-full shadow-inner"
                          style={{
                            background: item.swatch,
                            border: active
                              ? `2px solid ${item.swatchBorder}`
                              : '1px solid rgba(255,255,255,0.16)',
                          }}
                        />
                        <span className="text-xs font-medium whitespace-nowrap">
                          {item.turkishLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{cfg.pressingSpec}</p>
              </div>

              {/* Side Flip Control */}
              <div className="flex items-center justify-between gap-3 py-3 border-y border-white/10">
                <div>
                  <div className="text-xs font-medium text-zinc-200">
                    {side === 'A' ? 'A Yüzü — Ana Kayıt' : 'B Yüzü — Kazıma Baskı'}
                  </div>
                  <div className="text-[11px] font-mono text-zinc-400 mt-0.5 truncate max-w-[210px]">
                    {side === 'A'
                      ? PETAL_EDITION_META.matrixSideA
                      : PETAL_EDITION_META.matrixSideB}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onFlipSide}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.1] hover:bg-white/[0.18] text-xs font-medium text-white flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Çevir</span>
                </button>
              </div>

              {/* Poetic Liner Note */}
              <div className="flex flex-col gap-2">
                <blockquote
                  className="text-lg italic text-zinc-100 leading-snug"
                  style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                >
                  {PETAL_EDITION_META.quote}
                </blockquote>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {PETAL_EDITION_META.linerNote}
                </p>
              </div>

              {/* Credits */}
              <div className="flex flex-col gap-1.5 pt-2">
                <span className="text-xs font-medium text-zinc-400">Künye</span>
                <ul className="flex flex-col gap-1 text-xs text-zinc-300">
                  {PETAL_EDITION_META.credits.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-6 text-[11px] text-zinc-500 flex items-center justify-between border-t border-white/10 mt-6">
              <span>CountTo Plak Arşivi</span>
              <span className="font-mono">{PETAL_EDITION_META.durationLabel}</span>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
