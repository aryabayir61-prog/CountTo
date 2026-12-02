import React from 'react';
import { GiftDecorationType, GiftItemType, GiftNoteStyle } from '../types/giftBox';

export interface BoxColorOption {
  id: string;
  name: string;
  lidBg: string;
  boxBg: string;
  innerVelvet: string;
  border: string;
  glow: string;
}

export const GIFT_BOX_COLORS: BoxColorOption[] = [
  {
    id: 'crimson_velvet',
    name: 'Yılbaşı Kırmızısı',
    lidBg: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 55%, #7f1d1d 100%)',
    boxBg: 'linear-gradient(180deg, #dc2626 0%, #991b1b 100%)',
    innerVelvet: 'radial-gradient(circle at 50% 45%, #450a0a 0%, #2a0606 72%, #180303 100%)',
    border: 'rgba(252, 165, 165, 0.35)',
    glow: 'rgba(239, 68, 68, 0.42)',
  },
  {
    id: 'emerald_pine',
    name: 'Çam Zümrüdü',
    lidBg: 'linear-gradient(135deg, #10b981 0%, #047857 58%, #064e3b 100%)',
    boxBg: 'linear-gradient(180deg, #059669 0%, #065f46 100%)',
    innerVelvet: 'radial-gradient(circle at 50% 45%, #052e23 0%, #021c15 72%, #01110d 100%)',
    border: 'rgba(110, 231, 183, 0.32)',
    glow: 'rgba(16, 185, 129, 0.4)',
  },
  {
    id: 'midnight_sapphire',
    name: 'Gece Safiri',
    lidBg: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 55%, #1e3a8a 100%)',
    boxBg: 'linear-gradient(180deg, #2563eb 0%, #1e3a8a 100%)',
    innerVelvet: 'radial-gradient(circle at 50% 45%, #0f1b3d 0%, #091026 75%, #050918 100%)',
    border: 'rgba(147, 197, 253, 0.34)',
    glow: 'rgba(59, 130, 246, 0.4)',
  },
  {
    id: 'champagne_gold',
    name: 'Altın Şampanya',
    lidBg: 'linear-gradient(135deg, #fde68a 0%, #d97706 58%, #92400e 100%)',
    boxBg: 'linear-gradient(180deg, #f59e0b 0%, #b45309 100%)',
    innerVelvet: 'radial-gradient(circle at 50% 45%, #3b2207 0%, #241404 75%, #140b02 100%)',
    border: 'rgba(253, 224, 71, 0.4)',
    glow: 'rgba(245, 158, 11, 0.4)',
  },
  {
    id: 'sakura_blush',
    name: 'Şeker Pembe',
    lidBg: 'linear-gradient(135deg, #f472b6 0%, #db2777 55%, #9d174d 100%)',
    boxBg: 'linear-gradient(180deg, #ec4899 0%, #be185d 100%)',
    innerVelvet: 'radial-gradient(circle at 50% 45%, #420c27 0%, #280617 75%, #17030d 100%)',
    border: 'rgba(249, 168, 212, 0.38)',
    glow: 'rgba(236, 72, 153, 0.42)',
  },
  {
    id: 'aurora_teal',
    name: 'Aurora Turkuaz',
    lidBg: 'linear-gradient(135deg, #22d3ee 0%, #0891b2 55%, #164e63 100%)',
    boxBg: 'linear-gradient(180deg, #06b6d4 0%, #0e7490 100%)',
    innerVelvet: 'radial-gradient(circle at 50% 45%, #072833 0%, #041920 75%, #020e12 100%)',
    border: 'rgba(103, 232, 249, 0.36)',
    glow: 'rgba(6, 182, 212, 0.4)',
  },
  {
    id: 'amethyst_violet',
    name: 'Ametist Mor',
    lidBg: 'linear-gradient(135deg, #a78bfa 0%, #7c3aed 55%, #4c1d95 100%)',
    boxBg: 'linear-gradient(180deg, #8b5cf6 0%, #5b21b6 100%)',
    innerVelvet: 'radial-gradient(circle at 50% 45%, #231047 0%, #16092e 75%, #0c041c 100%)',
    border: 'rgba(196, 181, 253, 0.36)',
    glow: 'rgba(139, 92, 246, 0.42)',
  },
  {
    id: 'obsidian_noir',
    name: 'Obsidyen Siyah',
    lidBg: 'linear-gradient(135deg, #3f3f46 0%, #18181b 55%, #09090b 100%)',
    boxBg: 'linear-gradient(180deg, #27272a 0%, #09090b 100%)',
    innerVelvet: 'radial-gradient(circle at 50% 45%, #1c1c21 0%, #101014 75%, #08080a 100%)',
    border: 'rgba(255, 255, 255, 0.22)',
    glow: 'rgba(255, 255, 255, 0.2)',
  },
];

export interface RibbonColorOption {
  id: string;
  name: string;
  main: string;
  highlight: string;
  shadow: string;
}

export const GIFT_RIBBON_COLORS: RibbonColorOption[] = [
  {
    id: 'gold_satin',
    name: 'Altın Saten',
    main: '#fbbf24',
    highlight: '#fef3c7',
    shadow: '#b45309',
  },
  {
    id: 'pearl_cream',
    name: 'İnci Krem',
    main: '#f5f5f4',
    highlight: '#ffffff',
    shadow: '#a8a29e',
  },
  {
    id: 'ruby_red',
    name: 'Yakut Kırmızı',
    main: '#f43f5e',
    highlight: '#ffe4e6',
    shadow: '#9f1239',
  },
  {
    id: 'ice_silver',
    name: 'Buz Gümüş',
    main: '#cbd5e1',
    highlight: '#f8fafc',
    shadow: '#64748b',
  },
  {
    id: 'mint_aqua',
    name: 'Nane Turkuaz',
    main: '#2dd4bf',
    highlight: '#ccfbf1',
    shadow: '#0f766e',
  },
];

export const GIFT_NOTE_STYLES: Record<
  GiftNoteStyle,
  { name: string; bg: string; text: string; subtext: string; border: string; accent: string }
> = {
  cream: {
    name: 'Krem Kart',
    bg: 'linear-gradient(145deg, #fffdf7 0%, #f5ebd9 100%)',
    text: '#292018',
    subtext: '#786652',
    border: '#e5d4b7',
    accent: '#dc2626',
  },
  midnight_gold: {
    name: 'Gece & Altın',
    bg: 'linear-gradient(145deg, #161822 0%, #0c0d14 100%)',
    text: '#fef3c7',
    subtext: '#cbd5e1',
    border: 'rgba(251, 191, 36, 0.45)',
    accent: '#fbbf24',
  },
  mint_frost: {
    name: 'Kış Nanesi',
    bg: 'linear-gradient(145deg, #ecfdf5 0%, #d1fae5 100%)',
    text: '#064e3b',
    subtext: '#047857',
    border: '#6ee7b7',
    accent: '#059669',
  },
  blush_rose: {
    name: 'Gül Kurusu',
    bg: 'linear-gradient(145deg, #fff1f2 0%, #ffe4e6 100%)',
    text: '#4c0519',
    subtext: '#9f1239',
    border: '#fda4af',
    accent: '#e11d48',
  },
};

export interface GiftItemCatalogEntry {
  type: GiftItemType;
  name: string;
  subtitle: string;
  interactionHint: string;
}

export const GIFT_ITEMS_CATALOG: GiftItemCatalogEntry[] = [
  {
    type: 'vinyl_record',
    name: 'CountTo Plağı',
    subtitle: 'Seçili şarkıyla çalan mini pikap plağı',
    interactionHint: 'Plağa dokunarak şarkıyı çal',
  },
  {
    type: 'snow_globe',
    name: 'Kar Küresi',
    subtitle: 'İçinde çam ağacı ve uçuşan karlar',
    interactionHint: 'Sallamak için dokun',
  },
  {
    type: 'teddy_bear',
    name: 'Atkılı Ayıcık',
    subtitle: 'Kış atkılı sevimli peluş dost',
    interactionHint: 'Sarılınca kalp saçar',
  },
  {
    type: 'hot_cocoa',
    name: 'Sıcak Çikolata',
    subtitle: 'Marshmallowlu sıcacık kış kupası',
    interactionHint: 'Dumanı tütüyor',
  },
  {
    type: 'star_lantern',
    name: 'Peri Feneri',
    subtitle: 'Altın ateşböcekli cam fener',
    interactionHint: 'Işığı parıldıyor',
  },
  {
    type: 'polaroid',
    name: 'Anı Polaroidi',
    subtitle: 'Kuzey ışıklı hatıra karesi',
    interactionHint: 'Özel anı kartı',
  },
  {
    type: 'candy_cane',
    name: 'Şeker & Çan',
    subtitle: 'Naneli baston şeker ve altın çan',
    interactionHint: 'Tatlı yılbaşı detayı',
  },
  {
    type: 'mini_snowman',
    name: 'Kardan Adam',
    subtitle: 'Silindir şapkalı minik dost',
    interactionHint: 'Neşeyle zıplar',
  },
  {
    type: 'heart_crystal',
    name: 'Kalp Kristali',
    subtitle: 'Işıltılı elmas kesim tılsım',
    interactionHint: 'Işıltı yayar',
  },
];

export interface GiftDecorationCatalogEntry {
  type: GiftDecorationType;
  name: string;
}

export const GIFT_DECORATIONS_CATALOG: GiftDecorationCatalogEntry[] = [
  { type: 'pine_sprig', name: 'Çam Dalı' },
  { type: 'gold_stars', name: 'Yıldız Tozu' },
  { type: 'snowflake_crystal', name: 'Kar Kristali' },
  { type: 'holly_berries', name: 'Yılbaşı Yaprağı' },
  { type: 'mini_bow', name: 'Minik Fiyonk' },
  { type: 'bell_ornament', name: 'Altın Çan' },
];

export const renderGiftItemArtwork = (
  type: GiftItemType,
  opts?: { isActiveAnim?: boolean }
): React.ReactNode => {
  const active = Boolean(opts?.isActiveAnim);

  switch (type) {
    case 'snow_globe':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)]">
          <defs>
            <radialGradient id="sgGlass" cx="38%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.92" />
              <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0.85" />
            </radialGradient>
            <linearGradient id="sgWood" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#78350f" />
              <stop offset="50%" stopColor="#b45309" />
              <stop offset="100%" stopColor="#713f12" />
            </linearGradient>
          </defs>
          {/* Wooden Pedestal Base */}
          <path d="M26 88 H84 L89 104 C89 108 21 108 21 104 Z" fill="url(#sgWood)" stroke="#fbbf24" strokeOpacity="0.45" strokeWidth="1.5" />
          <rect x="36" y="93" width="38" height="7" rx="3" fill="#fde68a" opacity="0.85" />
          {/* Glass Dome */}
          <circle cx="55" cy="52" r="40" fill="url(#sgGlass)" stroke="rgba(255,255,255,0.55)" strokeWidth="2" />
          {/* Snow Mound inside dome */}
          <path d="M21 68 Q55 58 89 68 A39 39 0 0 1 21 68 Z" fill="#f8fafc" />
          {/* Cozy Pine Tree & Mini Cabin */}
          <polygon points="44,40 31,62 57,62" fill="#047857" />
          <polygon points="44,31 34,48 54,48" fill="#10b981" />
          <polygon points="44,24 37,37 51,37" fill="#34d399" />
          <rect x="59" y="51" width="16" height="13" rx="1.5" fill="#d97706" />
          <polygon points="57,52 67,43 77,52" fill="#dc2626" />
          <rect x="64" y="56" width="5" height="5" rx="1" fill="#fef08a" />
          {/* Floating Snowflakes inside globe */}
          <g className={active ? 'animate-bounce' : ''}>
            <circle cx="34" cy="36" r="2" fill="#ffffff" />
            <circle cx="67" cy="32" r="2.2" fill="#ffffff" />
            <circle cx="52" cy="22" r="1.6" fill="#ffffff" />
            <circle cx="76" cy="45" r="1.8" fill="#ffffff" />
            <circle cx="29" cy="52" r="1.5" fill="#ffffff" />
            <circle cx="56" cy="44" r="1.8" fill="#e0f2fe" />
          </g>
          {/* Specular Glass Arc */}
          <path d="M26 37 A32 32 0 0 1 56 17" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity="0.65" />
        </svg>
      );

    case 'teddy_bear':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.48)]">
          <defs>
            <radialGradient id="bearFur" cx="40%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#e7b68a" />
              <stop offset="65%" stopColor="#c08457" />
              <stop offset="100%" stopColor="#8d5832" />
            </radialGradient>
          </defs>
          {/* Ears */}
          <circle cx="31" cy="27" r="13" fill="#b97b4c" />
          <circle cx="31" cy="27" r="7" fill="#f5d0b5" />
          <circle cx="79" cy="27" r="13" fill="#b97b4c" />
          <circle cx="79" cy="27" r="7" fill="#f5d0b5" />
          {/* Plush Body & Paws */}
          <ellipse cx="55" cy="79" rx="28" ry="26" fill="url(#bearFur)" />
          <ellipse cx="55" cy="81" rx="16" ry="17" fill="#f5d0b5" opacity="0.88" />
          <ellipse cx="26" cy="73" rx="10" ry="14" transform="rotate(24 26 73)" fill="#c08457" />
          <ellipse cx="84" cy="73" rx="10" ry="14" transform="rotate(-24 84 73)" fill="#c08457" />
          <circle cx="35" cy="99" r="11" fill="#b97b4c" />
          <circle cx="35" cy="100" r="6" fill="#f5d0b5" />
          <circle cx="75" cy="99" r="11" fill="#b97b4c" />
          <circle cx="75" cy="100" r="6" fill="#f5d0b5" />
          {/* Head */}
          <circle cx="55" cy="44" r="26" fill="url(#bearFur)" />
          {/* Muzzle */}
          <ellipse cx="55" cy="51" rx="12" ry="9.5" fill="#fae5d3" />
          <ellipse cx="55" cy="48" rx="4.5" ry="3.2" fill="#3b2314" />
          <path d="M51 53 Q55 57 59 53" fill="none" stroke="#3b2314" strokeWidth="2" strokeLinecap="round" />
          {/* Eyes & Rosy Cheeks */}
          <circle cx="44" cy="40" r="3.4" fill="#1f1209" />
          <circle cx="43" cy="38.8" r="1.2" fill="#ffffff" />
          <circle cx="66" cy="40" r="3.4" fill="#1f1209" />
          <circle cx="65" cy="38.8" r="1.2" fill="#ffffff" />
          <ellipse cx="38" cy="48" rx="4.5" ry="2.6" fill="#fb7185" opacity="0.55" />
          <ellipse cx="72" cy="48" rx="4.5" ry="2.6" fill="#fb7185" opacity="0.55" />
          {/* Festive Red & Cream Knit Scarf */}
          <path d="M32 62 Q55 71 78 62 L75 72 Q55 80 35 72 Z" fill="#dc2626" />
          <path d="M62 67 L70 90 L59 92 L54 71 Z" fill="#b91c1c" />
          <line x1="60" y1="75" x2="67" y2="74" stroke="#fef3c7" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="62" y1="83" x2="69" y2="82" stroke="#fef3c7" strokeWidth="2.5" strokeLinecap="round" />
          {active && (
            <path
              d="M89 24 C89 24 82 18 82 14 A3.5 3.5 0 0 1 89 12 A3.5 3.5 0 0 1 96 14 C96 18 89 24 89 24 Z"
              fill="#fb7185"
            />
          )}
        </svg>
      );

    case 'hot_cocoa':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.48)]">
          <defs>
            <linearGradient id="cocoaMug" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#be123c" />
            </linearGradient>
          </defs>
          {/* Steam wisps */}
          <g className={active ? 'animate-pulse' : ''}>
            <path d="M40 31 Q35 22 42 14" fill="none" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="3" strokeLinecap="round" />
            <path d="M55 28 Q50 18 57 9" fill="none" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="3" strokeLinecap="round" />
            <path d="M70 31 Q65 22 71 14" fill="none" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="3" strokeLinecap="round" />
          </g>
          {/* Mug Handle */}
          <path d="M79 49 H89 C96 49 99 55 99 64 C99 73 95 79 88 79 H79" fill="none" stroke="#e11d48" strokeWidth="7" strokeLinecap="round" />
          {/* Saucer */}
          <ellipse cx="53" cy="100" rx="38" ry="8" fill="#f8fafc" opacity="0.9" />
          {/* Mug Body */}
          <path d="M23 43 H82 V83 C82 94 72 99 52.5 99 C33 99 23 94 23 83 Z" fill="url(#cocoaMug)" />
          {/* Cozy Knit Stripes */}
          <path d="M23 64 Q52.5 70 82 64" fill="none" stroke="#ffe4e6" strokeWidth="4" strokeDasharray="6 5" strokeLinecap="round" />
          {/* Heart emblem */}
          <path d="M52.5 85 C52.5 85 45 79.5 45 75.5 A4 4 0 0 1 52.5 73.5 A4 4 0 0 1 60 75.5 C60 79.5 52.5 85 52.5 85 Z" fill="#fff1f2" />
          {/* Rim & Rich Cocoa */}
          <ellipse cx="52.5" cy="43" rx="29.5" ry="8.5" fill="#fff1f2" />
          <ellipse cx="52.5" cy="44" rx="26" ry="6.5" fill="#451a03" />
          {/* Mini Marshmallows & Candy Stick */}
          <rect x="37" y="37" width="11" height="8" rx="3" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
          <rect x="52" y="39" width="11" height="8" rx="3" fill="#fff7ed" stroke="#fed7aa" strokeWidth="1" />
          <rect x="64" y="36" width="9" height="7" rx="2.5" fill="#ffffff" />
        </svg>
      );

    case 'star_lantern':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_22px_rgba(251,191,36,0.35)]">
          <defs>
            <radialGradient id="lanternGlow" cx="50%" cy="55%" r="55%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="55" cy="64" r="44" fill="url(#lanternGlow)" />
          {/* Handle Ring */}
          <circle cx="55" cy="18" r="7" fill="none" stroke="#d4d4d8" strokeWidth="3" />
          {/* Brass Top Cap */}
          <path d="M35 34 Q55 22 75 34 Z" fill="#92400e" stroke="#fbbf24" strokeWidth="1.5" />
          <rect x="32" y="34" width="46" height="6" rx="3" fill="#b45309" />
          {/* Glass Jar Body */}
          <rect x="34" y="40" width="42" height="54" rx="8" fill="rgba(254, 249, 195, 0.25)" stroke="#fde68a" strokeOpacity="0.7" strokeWidth="2" />
          {/* Glowing Fireflies / Stars Inside */}
          <g className={active ? 'animate-pulse' : ''}>
            <polygon points="55,50 57.5,57 65,59 57.5,61 55,68 52.5,61 45,59 52.5,57" fill="#fef08a" />
            <circle cx="44" cy="76" r="2.8" fill="#fde047" />
            <circle cx="65" cy="72" r="2.4" fill="#ffffff" />
            <circle cx="58" cy="83" r="2" fill="#fef08a" />
            <circle cx="43" cy="54" r="1.8" fill="#ffffff" />
          </g>
          {/* Brass Base */}
          <rect x="30" y="94" width="50" height="8" rx="4" fill="#92400e" stroke="#fbbf24" strokeOpacity="0.5" strokeWidth="1.2" />
        </svg>
      );

    case 'polaroid':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)]">
          <defs>
            <linearGradient id="polSky" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="50%" stopColor="#0e7490" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
          </defs>
          {/* Paper Frame */}
          <rect x="17" y="10" width="76" height="94" rx="5" fill="#fafaf9" stroke="#e7e5e4" strokeWidth="1.5" />
          {/* Washi Tape at Top */}
          <rect x="40" y="5" width="30" height="9" rx="1.5" fill="#fb7185" opacity="0.85" />
          {/* Photo Viewport */}
          <rect x="23" y="18" width="64" height="62" rx="2.5" fill="url(#polSky)" />
          {/* Aurora & Snowy Mountains inside photo */}
          <path d="M23 64 L41 44 L54 57 L68 38 L87 64 V80 H23 Z" fill="#1e293b" />
          <path d="M35 50 L41 44 L47 51 L41 49 Z" fill="#f8fafc" />
          <path d="M62 46 L68 38 L74 47 L68 45 Z" fill="#f8fafc" />
          <circle cx="34" cy="30" r="4" fill="#fef08a" />
          <circle cx="72" cy="27" r="1.4" fill="#ffffff" />
          <circle cx="55" cy="25" r="1.2" fill="#ffffff" />
          {/* Handwritten heart & line at bottom */}
          <path d="M55 97 C55 97 50 93 50 90.5 A2.6 2.6 0 0 1 55 89 A2.6 2.6 0 0 1 60 90.5 C60 93 55 97 55 97 Z" fill="#e11d48" />
        </svg>
      );

    case 'candy_cane':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.48)]">
          {/* White Candy Base */}
          <path
            d="M36 42 C36 22 68 22 68 42 L68 94"
            fill="none"
            stroke="#ffffff"
            strokeWidth="15"
            strokeLinecap="round"
          />
          {/* Red Peppermint Stripes */}
          <path
            d="M36 42 C36 22 68 22 68 42 L68 94"
            fill="none"
            stroke="#ef4444"
            strokeWidth="14.5"
            strokeDasharray="10 11"
            strokeLinecap="butt"
          />
          {/* Glossy highlight */}
          <path
            d="M34 40 C34 25 65 24 65 42 L65 92"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.45"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Ribbon & Golden Bell */}
          <path d="M56 58 Q68 50 82 56 Q72 67 56 62 Z" fill="#10b981" />
          <circle cx="73" cy="70" r="10" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
          <circle cx="70" cy="67" r="2.8" fill="#fef3c7" opacity="0.85" />
          <line x1="69" y1="76" x2="77" y2="76" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'mini_snowman':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.48)]">
          {/* Bottom Snowball */}
          <circle cx="55" cy="82" r="23" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="55" cy="77" r="2.2" fill="#1e293b" />
          <circle cx="55" cy="87" r="2.2" fill="#1e293b" />
          {/* Head */}
          <circle cx="55" cy="50" r="17" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
          {/* Eyes & Carrot Nose */}
          <circle cx="49" cy="46" r="2.2" fill="#0f172a" />
          <circle cx="61" cy="46" r="2.2" fill="#0f172a" />
          <polygon points="55,49 67,52 55,54" fill="#f97316" />
          {/* Scarf */}
          <path d="M39 63 Q55 70 71 63 L69 69 Q55 75 41 69 Z" fill="#06b6d4" />
          <path d="M60 66 L66 81 L58 82 L54 68 Z" fill="#0891b2" />
          {/* Top Hat */}
          <rect x="37" y="32" width="36" height="5" rx="2.5" fill="#1e293b" />
          <rect x="43" y="15" width="24" height="18" rx="3" fill="#0f172a" />
          <rect x="43" y="28" width="24" height="4" fill="#ef4444" />
        </svg>
      );

    case 'heart_crystal':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_24px_rgba(236,72,153,0.45)]">
          <defs>
            <linearGradient id="hcGem" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fbcfe8" />
              <stop offset="45%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#831843" />
            </linearGradient>
          </defs>
          {/* Gold Necklace Loop */}
          <circle cx="55" cy="18" r="5" fill="none" stroke="#fde047" strokeWidth="2.5" />
          {/* Faceted Crystal Heart */}
          <path
            d="M55 98 L17 56 A21 21 0 0 1 55 36 A21 21 0 0 1 93 56 Z"
            fill="url(#hcGem)"
            stroke="#fbcfe8"
            strokeWidth="2"
          />
          {/* Crystal Facet Lines */}
          <polygon points="55,44 37,54 55,86 73,54" fill="#ffffff" fillOpacity="0.24" />
          <polygon points="55,44 37,54 22,52 38,34" fill="#ffffff" fillOpacity="0.18" />
          <circle cx="36" cy="40" r="3" fill="#ffffff" opacity="0.85" />
        </svg>
      );

    case 'vinyl_record':
    default:
      return null;
  }
};

export const renderGiftDecorationArtwork = (type: GiftDecorationType): React.ReactNode => {
  switch (type) {
    case 'pine_sprig':
      return (
        <svg viewBox="0 0 64 64" className="w-14 h-14 drop-shadow-md">
          <path d="M12 52 Q30 34 52 12" fill="none" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M22 42 L14 28 M27 37 L18 22 M33 31 L26 16 M39 25 L34 10" stroke="#10b981" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M22 42 L37 46 M28 36 L44 39 M34 30 L50 32 M40 24 L54 24" stroke="#059669" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="25" cy="39" r="3.5" fill="#ef4444" />
          <circle cx="31" cy="43" r="3" fill="#dc2626" />
        </svg>
      );
    case 'gold_stars':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-md">
          <polygon points="28,10 32,22 44,26 32,30 28,42 24,30 12,26 24,22" fill="#fde047" />
          <polygon points="48,36 50,42 56,44 50,46 48,52 46,46 40,44 46,42" fill="#fef08a" />
          <circle cx="16" cy="48" r="3" fill="#fbbf24" />
        </svg>
      );
    case 'snowflake_crystal':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-md">
          <g stroke="#e0f2fe" strokeWidth="2.8" strokeLinecap="round">
            <line x1="32" y1="8" x2="32" y2="56" />
            <line x1="11" y1="20" x2="53" y2="44" />
            <line x1="11" y1="44" x2="53" y2="20" />
            <path d="M26 14 L32 20 L38 14" fill="none" />
            <path d="M26 50 L32 44 L38 50" fill="none" />
          </g>
          <circle cx="32" cy="32" r="4" fill="#bae6fd" />
        </svg>
      );
    case 'holly_berries':
      return (
        <svg viewBox="0 0 64 64" className="w-13 h-13 drop-shadow-md">
          <path d="M32 32 C18 16 10 22 14 36 C20 38 26 38 32 32 Z" fill="#059669" />
          <path d="M32 32 C46 16 54 22 50 36 C44 38 38 38 32 32 Z" fill="#10b981" />
          <circle cx="32" cy="36" r="5" fill="#ef4444" />
          <circle cx="26" cy="43" r="4.5" fill="#dc2626" />
          <circle cx="38" cy="43" r="4.5" fill="#dc2626" />
        </svg>
      );
    case 'mini_bow':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-md">
          <path d="M32 30 C16 14 8 24 14 35 C19 41 28 36 32 30 Z" fill="#f43f5e" />
          <path d="M32 30 C48 14 56 24 50 35 C45 41 36 36 32 30 Z" fill="#fb7185" />
          <path d="M28 32 L21 52 L28 49 Z" fill="#e11d48" />
          <path d="M36 32 L43 52 L36 49 Z" fill="#be123c" />
          <circle cx="32" cy="31" r="5" fill="#ffe4e6" />
        </svg>
      );
    case 'bell_ornament':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-md">
          <circle cx="32" cy="14" r="4" fill="none" stroke="#fde047" strokeWidth="2.5" />
          <path d="M20 44 C20 26 24 18 32 18 C40 18 44 26 44 44 L49 48 H15 Z" fill="#fbbf24" />
          <circle cx="32" cy="51" r="4" fill="#d97706" />
        </svg>
      );
  }
};
