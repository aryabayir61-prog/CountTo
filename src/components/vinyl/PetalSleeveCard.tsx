import React from 'react';
import {
  PETAL_EDITION_META,
  PETAL_PRESSINGS,
  PETAL_SLEEVE_ART,
  PetalPressingId,
} from '../../utils/petalVinyl';

interface PetalSleeveArtworkProps {
  pressing: PetalPressingId;
  compact?: boolean;
  showBackCover?: boolean;
}

/**
 * Collector's Gatefold Sleeve for Ariana Grande - "petal" (CountTo Special Edition).
 * Features bespoke silver-gelatin wet-pavement petal cover photography,
 * translucent left Obi spine strip, embossed editorial serif title,
 * and optional back cover archival track credits.
 */
export const PetalSleeveArtwork: React.FC<PetalSleeveArtworkProps> = ({
  pressing,
  compact = false,
  showBackCover = false,
}) => {
  const cfg = PETAL_PRESSINGS[pressing];

  if (showBackCover && !compact) {
    return (
      <div className="relative w-full h-full bg-[#19181b] text-zinc-200 flex flex-col justify-between p-5 sm:p-7 text-left select-none">
        {/* Matte cotton archival grain */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 25% 20%, rgba(255,255,255,0.22), transparent 55%), radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)',
            backgroundSize: '100% 100%, 14px 14px',
          }}
        />

        {/* Top credits header */}
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div>
            <div
              className="text-xl sm:text-2xl italic leading-none text-white"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              {PETAL_EDITION_META.title}
            </div>
            <div className="text-[10px] tracking-[0.14em] uppercase text-zinc-400 mt-1">
              {PETAL_EDITION_META.artist}
            </div>
          </div>
          <span className="text-[9px] font-mono text-zinc-500">
            {PETAL_EDITION_META.catalogNumber}
          </span>
        </div>

        {/* Center track sides + quote */}
        <div className="relative z-10 flex flex-col gap-3 border-y border-white/10 py-4 my-2">
          <div className="flex items-center justify-between text-xs text-zinc-200">
            <span className="font-mono text-[10px] text-zinc-400">Side A</span>
            <span className="italic" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
              01. petal
            </span>
            <span className="font-mono text-[10px] tabular-nums text-zinc-400">
              {PETAL_EDITION_META.durationLabel}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-zinc-300">
            <span className="font-mono text-[10px] text-zinc-400">Side B</span>
            <span className="text-[11px] text-zinc-400">Botanical Etched Edition</span>
            <span className="font-mono text-[10px] text-zinc-500">—</span>
          </div>
          <p
            className="text-xs italic text-zinc-400 pt-1"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            {PETAL_EDITION_META.quote}
          </p>
        </div>

        {/* Bottom archival label + faux barcode */}
        <div className="relative z-10 flex items-end justify-between gap-3">
          <div className="text-[9px] leading-relaxed text-zinc-500">
            <div>{PETAL_EDITION_META.label}</div>
            <div>{cfg.turkishLabel} · {PETAL_EDITION_META.weightLabel}</div>
          </div>
          {/* Minimalist etched barcode graphic */}
          <div
            aria-hidden="true"
            className="flex items-stretch gap-[1.5px] h-7 bg-zinc-200/90 px-1.5 py-1 rounded-[2px] shrink-0"
          >
            {[2, 1, 2, 1, 1, 2, 1, 2, 1, 1, 2, 1, 2].map((w, idx) => (
              <span
                key={idx}
                className="bg-zinc-950 h-full"
                style={{ width: `${w}px` }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#141316]">
      <img
        src={PETAL_SLEEVE_ART}
        alt="Ariana Grande - petal"
        className="w-full h-full object-cover"
        loading="eager"
      />

      {/* Subtle pressing tint glaze */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none transition-colors duration-500"
        style={{
          background:
            pressing === 'rosewater'
              ? 'radial-gradient(circle at 50% 48%, rgba(252,205,220,0.22) 0%, rgba(24,14,18,0.28) 100%)'
              : pressing === 'opal'
                ? 'radial-gradient(circle at 50% 48%, rgba(248,244,250,0.14) 0%, rgba(16,14,18,0.22) 100%)'
                : 'none',
        }}
      />

      {/* Bottom dark vignette for crisp editorial foil typography */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-black/75 via-black/25 to-transparent pointer-events-none"
      />

      {/* Translucent Frosted Vellum Japanese-Style Obi Strip (Left Edge) */}
      {!compact && (
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-[26px] sm:w-[32px] bg-[#f4f1ef]/82 backdrop-blur-[2px] border-r border-black/15 flex flex-col items-center justify-between py-4 px-1 text-[#2b262c] pointer-events-none shadow-[3px_0_12px_rgba(0,0,0,0.35)]"
        >
          <span className="text-[7px] font-mono tracking-[0.14em] uppercase [writing-mode:vertical-rl] rotate-180 opacity-75">
            {PETAL_EDITION_META.catalogNumber}
          </span>
          <span
            className="text-[11px] italic tracking-wide [writing-mode:vertical-rl] rotate-180 font-medium"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            countto özel baskı
          </span>
          <span className="text-[6.5px] font-mono tracking-[0.12em] uppercase [writing-mode:vertical-rl] rotate-180 opacity-70">
            180g · {cfg.label.toLowerCase()}
          </span>
        </div>
      )}

      {/* Embossed Editorial Serif Title ("petal" lowercase) */}
      <div
        className={`relative z-10 w-full h-full flex flex-col items-center justify-end pointer-events-none ${
          compact ? 'pb-3 px-2' : 'pb-5 sm:pb-7 pl-9 pr-4'
        }`}
      >
        <span
          className={
            compact
              ? 'text-xl italic leading-none text-white/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]'
              : 'text-3xl sm:text-4xl md:text-[42px] italic leading-none text-white/95 tracking-[-0.02em] drop-shadow-[0_4px_18px_rgba(0,0,0,0.75)]'
          }
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          petal
        </span>
        {!compact && (
          <span className="text-[9px] sm:text-[10px] tracking-[0.22em] uppercase text-white/75 mt-1.5 font-medium">
            ariana grande
          </span>
        )}
      </div>

      {/* Cardboard crease & soft glossy foil sheen */}
      <div className="absolute inset-y-0 left-0 w-[6px] bg-gradient-to-r from-white/22 via-black/20 to-transparent pointer-events-none" />
      <div className="absolute inset-y-0 right-0 w-[4px] bg-gradient-to-l from-black/60 to-transparent pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-br from-white/14 via-transparent to-black/25 pointer-events-none" />
    </div>
  );
};
