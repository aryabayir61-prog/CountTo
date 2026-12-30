import React from 'react';
import {
  PETAL_EDITION_META,
  PETAL_LABEL_ART,
  PETAL_PRESSINGS,
  PetalPressingId,
  PetalVinylSide,
} from '../../utils/petalVinyl';

interface PetalVinylDiscProps {
  pressing: PetalPressingId;
  side?: PetalVinylSide;
  compact?: boolean;
  /** Optional ref attached to the rotating inner element for 60fps RAF spin inertia */
  discRef?: React.RefObject<HTMLDivElement | null>;
  /** For CSS-animated spinning discs inside compact widgets */
  useCssSpin?: boolean;
  isPlaying?: boolean;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  title?: string;
}

// Hand-placed pressed flower petals suspended inside the translucent vinyl wax
const EMBEDDED_PETALS: Array<{
  cx: number;
  cy: number;
  rot: number;
  scale: number;
  colorIdx: 0 | 1 | 2;
  opacity: number;
}> = [
  { cx: 52, cy: 26, rot: -28, scale: 1.05, colorIdx: 0, opacity: 0.9 },
  { cx: 148, cy: 38, rot: 46, scale: 0.85, colorIdx: 1, opacity: 0.85 },
  { cx: 176, cy: 96, rot: 102, scale: 1.15, colorIdx: 0, opacity: 0.88 },
  { cx: 158, cy: 156, rot: 148, scale: 0.92, colorIdx: 2, opacity: 0.82 },
  { cx: 108, cy: 178, rot: 196, scale: 0.88, colorIdx: 1, opacity: 0.86 },
  { cx: 48, cy: 162, rot: -134, scale: 1.1, colorIdx: 0, opacity: 0.85 },
  { cx: 24, cy: 112, rot: -84, scale: 0.96, colorIdx: 2, opacity: 0.82 },
  { cx: 34, cy: 62, rot: -52, scale: 0.78, colorIdx: 1, opacity: 0.78 },
  { cx: 126, cy: 24, rot: 16, scale: 0.74, colorIdx: 2, opacity: 0.75 },
  { cx: 170, cy: 66, rot: 74, scale: 0.72, colorIdx: 1, opacity: 0.74 },
  { cx: 74, cy: 174, rot: -162, scale: 0.72, colorIdx: 0, opacity: 0.76 },
];

// Organic double-lobed petal SVG path centered near (0,0)
const PETAL_PATH =
  'M 0 -10 C 6 -12, 11 -5, 9 3 C 7 9, 2 13, 0 14 C -2 13, -7 9, -9 3 C -11 -5, -6 -12, 0 -10 Z';

/**
 * Ultra-detailed Ariana Grande "petal" CountTo Collector's Vinyl Disc.
 * Supports 3 physical translucent pressings (Opal / Silver / Rosewater),
 * Side A pressed-petal linen label, Side B botanical laser etching,
 * and engraved dead-wax run-out matrix numbers.
 */
export const PetalVinylDisc: React.FC<PetalVinylDiscProps> = ({
  pressing,
  side = 'A',
  compact = false,
  discRef,
  useCssSpin = false,
  isPlaying = false,
  onClick,
  title,
}) => {
  const cfg = PETAL_PRESSINGS[pressing];
  const uid = React.useId().replace(/:/g, '');
  const matrixText =
    side === 'A' ? PETAL_EDITION_META.matrixSideA : PETAL_EDITION_META.matrixSideB;

  return (
    <div
      onClick={onClick}
      title={title}
      className="relative w-full h-full rounded-full cursor-pointer overflow-hidden"
      style={{
        boxShadow:
          pressing === 'silver'
            ? '0 24px 60px rgba(0,0,0,0.92), 0 0 0 1px rgba(255,255,255,0.16)'
            : '0 24px 60px rgba(0,0,0,0.84), 0 0 28px rgba(235,222,232,0.12), 0 0 0 1px rgba(255,255,255,0.28)',
      }}
    >
      {/* Rotating Platter Surface */}
      <div
        ref={discRef}
        className={`w-full h-full rounded-full relative will-change-transform flex items-center justify-center ${
          useCssSpin ? 'animate-vinyl-spin' : ''
        }`}
        style={{
          animationPlayState: useCssSpin ? (isPlaying ? 'running' : 'paused') : undefined,
          background: cfg.waxRadial,
        }}
      >
        {/* 1. Translucent Marbled Conic Pearl Swirl */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            background: cfg.marbleConic,
            mixBlendMode: pressing === 'silver' ? 'screen' : 'soft-light',
          }}
        />

        {/* 2. Organic Cloudy Inner Wax Wisps + Suspended Pressed Petals + Engraved Dead-Wax */}
        <svg
          viewBox="0 0 200 200"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            {/* Circular path for dead-wax run-out matrix engraving */}
            <path
              id={`petal-matrix-${uid}`}
              d="M 100,100 m -54,0 a 54,54 0 1,1 108,0 a 54,54 0 1,1 -108,0"
            />
            <radialGradient id={`petal-cloud-${uid}`} cx="38%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity={pressing === 'silver' ? '0.18' : '0.42'} />
              <stop offset="60%" stopColor="#e8dce4" stopOpacity={pressing === 'silver' ? '0.04' : '0.12'} />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
            <clipPath id={`petal-disc-clip-${uid}`}>
              <circle cx="100" cy="100" r="98.5" />
            </clipPath>
          </defs>

          <g clipPath={`url(#petal-disc-clip-${uid})`}>
            {/* Subtle milky marble cloud veins inside the translucent wax */}
            <ellipse
              cx="64"
              cy="48"
              rx="48"
              ry="26"
              transform="rotate(-24 64 48)"
              fill={`url(#petal-cloud-${uid})`}
            />
            <ellipse
              cx="144"
              cy="148"
              rx="52"
              ry="24"
              transform="rotate(32 144 148)"
              fill={`url(#petal-cloud-${uid})`}
            />

            {/* Suspended real-looking botanical petals embedded inside the pressing */}
            {EMBEDDED_PETALS.map((p, idx) => (
              <g
                key={idx}
                transform={`translate(${p.cx} ${p.cy}) rotate(${p.rot}) scale(${p.scale})`}
                opacity={p.opacity}
              >
                <path d={PETAL_PATH} fill={cfg.petalColors[p.colorIdx]} />
                {/* Delicate center petal vein */}
                <path
                  d="M 0 -8 Q 0.8 2 0 12 M 0 -2 Q -3.5 1 -5.2 4 M 0 -2 Q 3.5 1 5.2 4"
                  fill="none"
                  stroke={pressing === 'silver' ? 'rgba(255,255,255,0.28)' : 'rgba(130,112,126,0.28)'}
                  strokeWidth="0.45"
                  strokeLinecap="round"
                />
              </g>
            ))}

            {/* Side B Exclusive Laser-Etched Botanical Blossom Line-Art */}
            {side === 'B' && !compact && (
              <g
                fill="none"
                stroke={cfg.sideBEtchStroke}
                strokeWidth="0.7"
                strokeLinecap="round"
              >
                {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                  <g key={deg} transform={`translate(100 100) rotate(${deg})`}>
                    <path d="M 0 -64 C 8 -76, 12 -86, 0 -92 C -12 -86, -8 -76, 0 -64 Z" />
                    <path d="M 0 -68 L 0 -87" strokeWidth="0.45" opacity="0.7" />
                  </g>
                ))}
                <circle cx="100" cy="100" r="61" strokeDasharray="1.8 2.6" strokeWidth="0.6" />
                <circle cx="100" cy="100" r="93" strokeWidth="0.45" opacity="0.65" />
              </g>
            )}

            {/* Curved Run-Out Dead-Wax Matrix Engraving (Fullsize Turntable) */}
            {!compact && (
              <text
                fill={cfg.etchInk}
                fontSize="3.45"
                fontFamily="'JetBrains Mono', monospace"
                letterSpacing="1.25"
                fontWeight="500"
              >
                <textPath href={`#petal-matrix-${uid}`} startOffset="6%">
                  {matrixText}
                </textPath>
              </text>
            )}
          </g>
        </svg>

        {/* 3. Authentic Micro-Grooves Layer (sits above embedded petals so petals appear pressed *inside* the wax!) */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{ background: cfg.groovePattern }}
        />

        {/* 4. Subtle LP Track Band Divider Rings */}
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            inset: '11%',
            border:
              pressing === 'silver'
                ? '1px solid rgba(255,255,255,0.16)'
                : '1px solid rgba(82,74,88,0.18)',
          }}
        />
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            inset: '20%',
            border:
              pressing === 'silver'
                ? '1px solid rgba(255,255,255,0.12)'
                : '1px solid rgba(82,74,88,0.14)',
          }}
        />

        {/* 5. Dead-Wax Inner Run-Out Zone */}
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            inset: '27.5%',
            border:
              pressing === 'silver'
                ? '1px solid rgba(255,255,255,0.22)'
                : '1px solid rgba(72,62,78,0.24)',
            background:
              pressing === 'silver'
                ? 'radial-gradient(circle, rgba(22,22,26,0.3) 0%, transparent 100%)'
                : 'radial-gradient(circle, rgba(255,255,255,0.22) 0%, transparent 100%)',
          }}
        />

        {/* 6. Thick Outer Translucent Bevel Rim */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            border: `2px solid ${cfg.rimColor}`,
            boxShadow: 'inset 0 0 8px rgba(0,0,0,0.18)',
          }}
        />

        {/* 7. Handmade Cotton Linen Center Paper Label (zoomed to crop outer wood border cleanly!) */}
        <div
          className={`relative rounded-full flex flex-col items-center justify-between text-center overflow-hidden ${
            compact
              ? 'w-[66px] h-[66px] sm:w-[72px] sm:h-[72px] py-2 px-1.5'
              : 'w-[96px] h-[96px] sm:w-[130px] sm:h-[130px] md:w-[148px] md:h-[148px] py-3.5 sm:py-5 md:py-6 px-2.5'
          }`}
          style={{
            boxShadow:
              'inset 0 0 14px rgba(40,30,38,0.22), 0 0 0 2px rgba(40,34,42,0.52), 0 2px 10px rgba(0,0,0,0.28)',
          }}
        >
          {/* Zoomed cotton-linen pressed-petal texture background */}
          <img
            src={PETAL_LABEL_ART}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-[1.72] pointer-events-none select-none"
          />
          {/* Subtle pressing-matched linen tint veil */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{ background: cfg.labelTint }}
          />
          {/* Concentric debossed fine rings */}
          <div
            className={`absolute rounded-full pointer-events-none ${
              compact ? 'inset-[3px]' : 'inset-[5px] sm:inset-[7px]'
            }`}
            style={{ border: `1px solid ${cfg.labelBorder}` }}
          />
          {!compact && (
            <div
              className="absolute inset-[9px] sm:inset-[12px] rounded-full pointer-events-none"
              style={{ border: `0.5px dashed ${cfg.labelBorder}` }}
            />
          )}

          {/* Top Half Label Copy */}
          <div className="relative z-10 flex flex-col items-center leading-none">
            <span
              className={
                compact
                  ? 'text-[11px] font-medium tracking-tight leading-none'
                  : 'text-[14px] sm:text-[19px] md:text-[22px] font-medium tracking-[-0.02em] leading-none'
              }
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                color: cfg.labelInk,
                fontStyle: 'italic',
              }}
            >
              {PETAL_EDITION_META.title}
            </span>
            {!compact && (
              <span
                className="text-[5.5px] sm:text-[7px] md:text-[7.5px] tracking-[0.16em] uppercase mt-1 font-semibold"
                style={{ color: cfg.labelMutedInk }}
              >
                {side === 'A' ? 'side a · 33⅓ rpm' : 'side b · etched'}
              </span>
            )}
          </div>

          {/* Bottom Half Label Copy */}
          <div className="relative z-10 flex flex-col items-center leading-none">
            <span
              className={
                compact
                  ? 'text-[6.5px] font-semibold tracking-tight'
                  : 'text-[7.5px] sm:text-[10px] md:text-[11px] font-semibold tracking-[0.06em]'
              }
              style={{ color: cfg.labelInk }}
            >
              {PETAL_EDITION_META.artist}
            </span>
            {!compact && (
              <span
                className="text-[4.8px] sm:text-[6px] md:text-[6.5px] tracking-[0.12em] uppercase mt-0.5 font-medium"
                style={{ color: cfg.labelMutedInk }}
              >
                {side === 'A' ? 'republic · babydoll' : 'max martin · ilya'}
              </span>
            )}
            {!compact && (
              <span
                className="text-[4.5px] sm:text-[5.5px] font-mono tracking-[0.1em] mt-1 opacity-75"
                style={{ color: cfg.labelMutedInk }}
              >
                {PETAL_EDITION_META.catalogNumber}
              </span>
            )}
          </div>

          {/* Sculpted Metallic Spindle Pin + Center Ring */}
          <div
            className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-neutral-800/70 shadow-[0_2px_5px_rgba(0,0,0,0.55)] ${
              compact ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5 sm:w-4 sm:h-4'
            }`}
            style={{ background: cfg.spindleGradient }}
          />
        </div>
      </div>

      {/* Stationary Overhead Studio Softbox Light Sheen (stays fixed while wax rotates beneath!) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full pointer-events-none mix-blend-screen"
        style={{
          opacity: pressing === 'silver' ? 0.52 : 0.65,
          background:
            'conic-gradient(from 26deg at 50% 50%, transparent 0deg, rgba(255,255,255,0.42) 22deg, rgba(255,255,255,0.08) 46deg, transparent 86deg, transparent 180deg, rgba(255,255,255,0.34) 204deg, rgba(255,255,255,0.06) 228deg, transparent 272deg)',
        }}
      />

      {/* Subtle Iridescent Opal Prism Edge Reflection */}
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{
          opacity: pressing === 'silver' ? 0.22 : 0.34,
          mixBlendMode: 'color-dodge',
          background:
            'conic-gradient(from 110deg at 50% 50%, transparent 0deg, rgba(244,196,214,0.32) 32deg, rgba(196,226,246,0.28) 62deg, transparent 96deg, transparent 200deg, rgba(216,204,246,0.28) 232deg, rgba(248,220,206,0.24) 264deg, transparent 298deg)',
        }}
      />
    </div>
  );
};
