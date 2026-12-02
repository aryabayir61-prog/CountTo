import React from 'react';
import { motion } from 'motion/react';
import { Edit3 } from 'lucide-react';
import { GiftBoxData } from '../types/giftBox';
import { GIFT_BOX_COLORS, GIFT_RIBBON_COLORS } from '../data/giftItems';
import { WrappedGiftBox } from './GiftBoxVisual';

interface CornerGiftBoxWidgetProps {
  savedGift: GiftBoxData | null;
  onOpenGiftOrStudio: () => void;
  onEditGift: () => void;
}

export const CornerGiftBoxWidget: React.FC<CornerGiftBoxWidgetProps> = ({
  savedGift,
  onOpenGiftOrStudio,
  onEditGift,
}) => {
  const boxColor =
    GIFT_BOX_COLORS.find((c) => c.id === savedGift?.boxColorId) || GIFT_BOX_COLORS[0];
  const ribbonColor =
    GIFT_RIBBON_COLORS.find((r) => r.id === savedGift?.ribbonColorId) || GIFT_RIBBON_COLORS[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 36, scale: 0.72 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.28 }}
      className="fixed bottom-16 right-5 sm:right-7 z-30 flex flex-col items-center select-none group no-sticky-create"
    >
      {/* Subtle Edit pencil when a gift is already saved */}
      {savedGift && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEditGift();
          }}
          title="Hediye Kutusunu Düzenle"
          className="absolute -top-2 -left-2 z-30 w-6 h-6 rounded-full bg-neutral-900/90 hover:bg-neutral-800 border border-white/20 text-neutral-200 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md cursor-pointer"
        >
          <Edit3 className="w-3 h-3" />
        </button>
      )}

      {/* Gentle Floating Mini Gift Box */}
      <motion.div
        animate={{ y: [0, -4, 0] }}
        transition={{ repeat: Infinity, duration: 3.4, ease: 'easeInOut' }}
        whileHover={{ scale: 1.08, rotate: -2 }}
        whileTap={{ scale: 0.94 }}
        onClick={onOpenGiftOrStudio}
        title={savedGift ? `${savedGift.name} — Açmak için tıkla` : 'Hediye Kutusu Hazırla'}
        className="cursor-pointer flex flex-col items-center"
      >
        <WrappedGiftBox
          boxColor={boxColor}
          ribbonColor={ribbonColor}
          size="mini"
          unwrapStage="closed"
        />

        {/* Gift Name Label (shows saved gift name or subtle invitation on hover) */}
        <span
          className={`mt-1.5 text-[11px] font-bold tracking-tight text-white/90 max-w-[116px] truncate text-center drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] transition-opacity duration-200 ${
            savedGift ? 'opacity-100' : 'opacity-75 group-hover:opacity-100'
          }`}
        >
          {savedGift ? savedGift.name : 'Hediye Hazırla'}
        </span>
      </motion.div>
    </motion.div>
  );
};
