import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { ThemeConfig } from '../types/countdown';

interface CountToLogoProps {
  theme: ThemeConfig;
  size?: 'xs' | 'sm' | 'md';
  showWordmark?: boolean;
  wordmarkClassName?: string;
  chargeLevel?: number;
  markRef?: React.Ref<HTMLSpanElement>;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

function parseHex(hex: string): RGB | null {
  const cleaned = hex.trim().replace('#', '');
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return { r, g, b };
  }
  if (cleaned.length === 6) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return { r, g, b };
  }
  return null;
}

function toHex({ r, g, b }: RGB): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

function relativeLuminance({ r, g, b }: RGB): number {
  const linear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function rgbDistance(a: RGB, b: RGB): number {
  return Math.sqrt(
    Math.pow(a.r - b.r, 2) + Math.pow(a.g - b.g, 2) + Math.pow(a.b - b.b, 2)
  );
}

const WHITE_RGB: RGB = { r: 248, g: 250, b: 252 };

export function resolveMonogramColors(
  primaryHex: string,
  secondaryHex: string
): { cColor: string; tColor: string } {
  const pRaw = parseHex(primaryHex);
  const sRaw = parseHex(secondaryHex);
  if (!pRaw || !sRaw) {
    return { cColor: '#f4f4f5', tColor: primaryHex };
  }

  // Keep T crisp and faithful to theme.primary while guaranteeing visibility on dark bg
  let tRgb = pRaw;
  if (relativeLuminance(tRgb) < 0.14) {
    tRgb = mixRgb(tRgb, WHITE_RGB, 0.22);
  }

  // Ensure C (theme.secondary) is readable on dark surfaces and distinct from T
  let cRgb = sRaw;
  if (relativeLuminance(cRgb) < 0.22) {
    cRgb = mixRgb(cRgb, WHITE_RGB, 0.48);
  }

  if (rgbDistance(cRgb, tRgb) < 68) {
    cRgb = mixRgb(sRaw, WHITE_RGB, 0.68);
  }

  return {
    cColor: toHex(cRgb),
    tColor: toHex(tRgb),
  };
}

const SIZE_MAP = {
  xs: {
    svgClass: 'w-[22px] h-[16px]',
    gapClass: 'gap-2',
    textClass: 'text-xs font-semibold tracking-tight',
  },
  sm: {
    svgClass: 'w-[26px] h-[19px]',
    gapClass: 'gap-2',
    textClass: 'text-base font-bold tracking-[-0.025em]',
  },
  md: {
    svgClass: 'w-[30px] h-[22px]',
    gapClass: 'gap-2.5',
    textClass: 'text-lg sm:text-[21px] font-extrabold tracking-[-0.03em]',
  },
} as const;

export const CountToLogo: React.FC<CountToLogoProps> = ({
  theme,
  size = 'md',
  showWordmark = true,
  wordmarkClassName,
  chargeLevel = 0,
  markRef,
}) => {
  const { cColor, tColor } = useMemo(
    () => resolveMonogramColors(theme.primary, theme.secondary),
    [theme.primary, theme.secondary]
  );

  const dims = SIZE_MAP[size];
  const chargeScale = chargeLevel >= 2 ? 1 + (chargeLevel - 1) * 0.08 : 1;
  const shakeAmplitude = chargeLevel >= 5 ? (chargeLevel - 4) * 0.7 : 0;

  return (
    <span className={`inline-flex items-center ${dims.gapClass} select-none min-w-0`}>
      <motion.span
        ref={markRef}
        animate={
          chargeLevel >= 5
            ? {
                scale: chargeScale,
                x: [0, -shakeAmplitude, shakeAmplitude, -shakeAmplitude * 0.6, 0],
                y: [0, shakeAmplitude * 0.5, -shakeAmplitude * 0.5, 0],
              }
            : {
                scale: chargeScale,
                x: 0,
                y: 0,
              }
        }
        transition={
          chargeLevel >= 5
            ? {
                scale: { type: 'spring', stiffness: 460, damping: 20 },
                x: {
                  repeat: Infinity,
                  duration: Math.max(0.14, 0.34 - chargeLevel * 0.022),
                },
                y: {
                  repeat: Infinity,
                  duration: Math.max(0.14, 0.34 - chargeLevel * 0.022),
                },
              }
            : { type: 'spring', stiffness: 420, damping: 24 }
        }
        className="inline-flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-[1.03]"
        style={
          chargeLevel >= 2
            ? {
                filter: `drop-shadow(0 0 ${4 + chargeLevel * 1.8}px ${tColor})`,
              }
            : undefined
        }
      >
        <svg
          viewBox="0 0 34 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`${dims.svgClass} block overflow-visible`}
          aria-hidden="true"
        >
          {/* Minimalist Architectural C */}
          <path
            d="M 15.2 3 H 11 A 9 9 0 0 0 11 21 H 15.2 V 17.8 H 11 A 5.8 5.8 0 0 1 11 6.2 H 15.2 Z"
            fill={cColor}
            className="transition-colors duration-300"
          />
          {/* Minimalist Architectural T */}
          <path
            d="M 17.4 3 H 31.6 V 6.2 H 26.1 V 21 H 22.9 V 6.2 H 17.4 Z"
            fill={tColor}
            className="transition-colors duration-300"
          />
        </svg>
      </motion.span>

      {showWordmark && (
        <span
          className={
            wordmarkClassName ||
            `${dims.textClass} text-neutral-100 whitespace-nowrap truncate leading-none`
          }
        >
          CountTo
        </span>
      )}
    </span>
  );
};
