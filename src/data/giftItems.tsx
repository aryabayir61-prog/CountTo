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
  category: 'music_toy' | 'winter_classic';
  defaultSurprises: string[];
}

export const GIFT_ITEMS_CATALOG: GiftItemCatalogEntry[] = [
  {
    type: 'vinyl_record',
    name: 'CountTo Plağı',
    subtitle: 'Seçili şarkıyla çalan mini pikap plağı',
    interactionHint: 'Plağa dokunarak şarkıyı çal',
    category: 'music_toy',
    defaultSurprises: [
      'Bu şarkı her çaldığında güzel anılarımız yeniden canlansın.',
    ],
  },
  {
    type: 'music_box',
    name: 'Kurmalı Müzik Kutusu',
    subtitle: 'Dönen yıldızlı ve melodili antika kutu',
    interactionHint: 'Melodiyi çalmak için dokun',
    category: 'music_toy',
    defaultSurprises: [
      'Kalbinin ritmi yeni yılda hep en sevdiğin melodiyle atsın.',
      'Her nota sana huzur, her saniye yeni bir tebessüm getirsin.',
    ],
  },
  {
    type: 'fortune_cookie',
    name: 'Şans Kurabiyesi',
    subtitle: 'İçinde gizli yılbaşı dileği saklı kurabiye',
    interactionHint: 'Kırıp şans mesajını oku',
    category: 'music_toy',
    defaultSurprises: [
      'Bu yıl beklediğin o güzel haber hiç ummadığın bir anda kapını çalacak.',
      'İyi kalbinin ektiği tüm güzellikler bu yıl çiçek açıyor.',
      'Cesaret ettiğin her adım seni hayal ettiğinden daha güzel bir yere götürecek.',
    ],
  },
  {
    type: 'mini_camera',
    name: 'Anı Kamerası',
    subtitle: 'Flaşlı retro anlık fotoğraf makinesi',
    interactionHint: 'Deklanşöre basıp anı yakala',
    category: 'music_toy',
    defaultSurprises: [
      'Yeni yılda objektifine hep kahkahalar, samimi sofralar ve unutulmaz anlar takılsın.',
      'Birlikte biriktireceğimiz en güzel kareler henüz çekilmedi!',
    ],
  },
  {
    type: 'wish_bottle',
    name: 'Dilek Şişesi',
    subtitle: 'Yıldız tozlu parşömen dilek şişesi',
    interactionHint: 'Tıpayı açıp dileği serbest bırak',
    category: 'music_toy',
    defaultSurprises: [
      'Şişeden çıkan her ışık, yeni yılda gerçek olacak bir dileğini simgeliyor.',
      'Gökyüzüne bıraktığın tüm iyi niyetler katlanarak sana geri dönsün.',
    ],
  },
  {
    type: 'party_popper',
    name: 'Konfeti Roketi',
    subtitle: 'Kutlama konfetili yılbaşı fişeği',
    interactionHint: 'Kutlama konfetisi patlat',
    category: 'music_toy',
    defaultSurprises: [
      'Kutlamaya hazır ol! Bu yıl hayatın tam anlamıyla ışıldayacağı yıl olacak.',
      'Küçük mutlulukları bile büyük bir şölene dönüştürdüğün harika bir yıl dilerim!',
    ],
  },
  {
    type: 'gingerbread_house',
    name: 'Zencefilli Kurabiye Ev',
    subtitle: 'Kremalı çatılı, şöminesi yanan sıcak ev',
    interactionHint: 'Sıcak yuva ışığını yak',
    category: 'winter_classic',
    defaultSurprises: [
      'Evin hep tarçın kokusu, sıcak kahkahalar ve sevdiklerinle dolsun.',
      'Dışarısı ne kadar soğuk olursa olsun, kalbin hep böyle sıcacık kalsın.',
    ],
  },
  {
    type: 'scented_candle',
    name: 'Tarçınlı Yılbaşı Mumu',
    subtitle: 'Amber kavanozda dingin kış alevi',
    interactionHint: 'Alevi parlatıp huzur dile',
    category: 'winter_classic',
    defaultSurprises: [
      'Bu mumun ışığı, yorulduğun her akşam ruhuna dinginlik ve umut taşısın.',
      'Yeni yılda zihnin berrak, akşamların hep böyle yumuşak ve huzurlu geçsin.',
    ],
  },
  {
    type: 'holiday_stocking',
    name: 'Yılbaşı Çorabı',
    subtitle: 'Şömine süslü, sürpriz dolu örgü çorap',
    interactionHint: 'Çorabı sallayıp sürprizi gör',
    category: 'winter_classic',
    defaultSurprises: [
      'Şöminenin kenarında seni bekleyen tatlı sürprizler hiç eksik olmasın!',
      'Yeni yıl sabahına çocukluk heyecanı ve kocaman bir gülümsemeyle uyan.',
    ],
  },
  {
    type: 'mini_pine_tree',
    name: 'Işıklı Mini Çam Ağacı',
    subtitle: 'Altın yıldızlı ve renkli toplu yılbaşı ağacı',
    interactionHint: 'Ağacın ışıklarını parlat',
    category: 'winter_classic',
    defaultSurprises: [
      'Ağacın tepesindeki yıldız gibi, yeni yılda en parlak hayallerin yolunu aydınlatsın.',
      'Her dalında ayrı bir umut, her ışığında yepyeni bir başlangıç saklı.',
    ],
  },
  {
    type: 'snow_globe',
    name: 'Kar Küresi',
    subtitle: 'İçinde çam ağacı ve uçuşan karlar',
    interactionHint: 'Sallamak için dokun',
    category: 'winter_classic',
    defaultSurprises: [
      'Kar taneleri gibi her yeni gün sana bambaşka ve eşsiz bir güzellik getirsin.',
    ],
  },
  {
    type: 'teddy_bear',
    name: 'Atkılı Ayıcık',
    subtitle: 'Kış atkılı sevimli peluş dost',
    interactionHint: 'Sarılınca kalp saçar',
    category: 'winter_classic',
    defaultSurprises: [
      'İhtiyacın olan her anda sımsıcak bir sarılma kadar yakınındayım.',
    ],
  },
  {
    type: 'hot_cocoa',
    name: 'Sıcak Çikolata',
    subtitle: 'Marshmallowlu sıcacık kış kupası',
    interactionHint: 'Dumanı tütüyor',
    category: 'winter_classic',
    defaultSurprises: [
      'En soğuk kış günlerini bile ısıtan tatlı sohbetlerin hiç bitmesin.',
    ],
  },
  {
    type: 'star_lantern',
    name: 'Peri Feneri',
    subtitle: 'Altın ateşböcekli cam fener',
    interactionHint: 'Işığı parıldıyor',
    category: 'music_toy',
    defaultSurprises: [
      'En karanlık gecede bile yolunu aydınlatan minik bir mucize hep yanında olsun.',
    ],
  },
  {
    type: 'polaroid',
    name: 'Anı Polaroidi',
    subtitle: 'Kuzey ışıklı hatıra karesi',
    interactionHint: 'Özel anı kartı',
    category: 'music_toy',
    defaultSurprises: [
      'Bu yıl unutulmaz güzellikte yeni anılar biriktirme zamanı.',
    ],
  },
  {
    type: 'candy_cane',
    name: 'Şeker & Çan',
    subtitle: 'Naneli baston şeker ve altın çan',
    interactionHint: 'Tatlı yılbaşı detayı',
    category: 'winter_classic',
    defaultSurprises: [
      'Hayatın bu yıl nane şekeri gibi ferah ve tatlı sürprizlerle dolu olsun!',
    ],
  },
  {
    type: 'mini_snowman',
    name: 'Kardan Adam',
    subtitle: 'Silindir şapkalı minik dost',
    interactionHint: 'Neşeyle zıplar',
    category: 'winter_classic',
    defaultSurprises: [
      'Kışın neşesi ve çocuksu heyecanı yıl boyu seninle kalsın!',
    ],
  },
  {
    type: 'heart_crystal',
    name: 'Kalp Kristali',
    subtitle: 'Işıltılı elmas kesim tılsım',
    interactionHint: 'Işıltı yayar',
    category: 'music_toy',
    defaultSurprises: [
      'Kalbinin güzelliği bu yıl etrafındaki her şeye ışık saçsın.',
    ],
  },
];

export const getSurpriseMessageForItem = (
  type: GiftItemType,
  customMessage?: string,
  tapCount = 0
): { title: string; message: string } => {
  const entry = GIFT_ITEMS_CATALOG.find((item) => item.type === type);
  const title = entry?.name || 'Özel Hediye';
  const trimmed = customMessage?.trim();
  if (trimmed) {
    return { title, message: trimmed };
  }
  const pool = entry?.defaultSurprises || ['Yeni yılda her anın mutlulukla parlasın!'];
  return {
    title,
    message: pool[tapCount % pool.length],
  };
};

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
  { type: 'cinnamon_orange', name: 'Tarçın & Portakal' },
  { type: 'peppermint_swirl', name: 'Nane Şekeri' },
  { type: 'north_star', name: 'Kuzey Yıldızı' },
  { type: 'wax_seal', name: 'Balmumu Mührü' },
  { type: 'confetti_cluster', name: 'Altın Konfeti' },
  { type: 'mistletoe', name: 'Ökse Otu' },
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
          <path d="M26 88 H84 L89 104 C89 108 21 108 21 104 Z" fill="url(#sgWood)" stroke="#fbbf24" strokeOpacity="0.45" strokeWidth="1.5" />
          <rect x="36" y="93" width="38" height="7" rx="3" fill="#fde68a" opacity="0.85" />
          <circle cx="55" cy="52" r="40" fill="url(#sgGlass)" stroke="rgba(255,255,255,0.55)" strokeWidth="2" />
          <path d="M21 68 Q55 58 89 68 A39 39 0 0 1 21 68 Z" fill="#f8fafc" />
          <polygon points="44,40 31,62 57,62" fill="#047857" />
          <polygon points="44,31 34,48 54,48" fill="#10b981" />
          <polygon points="44,24 37,37 51,37" fill="#34d399" />
          <rect x="59" y="51" width="16" height="13" rx="1.5" fill="#d97706" />
          <polygon points="57,52 67,43 77,52" fill="#dc2626" />
          <rect x="64" y="56" width="5" height="5" rx="1" fill="#fef08a" />
          <g className={active ? 'animate-bounce' : ''}>
            <circle cx="34" cy="36" r="2" fill="#ffffff" />
            <circle cx="67" cy="32" r="2.2" fill="#ffffff" />
            <circle cx="52" cy="22" r="1.6" fill="#ffffff" />
            <circle cx="76" cy="45" r="1.8" fill="#ffffff" />
            <circle cx="29" cy="52" r="1.5" fill="#ffffff" />
            <circle cx="56" cy="44" r="1.8" fill="#e0f2fe" />
          </g>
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
          <circle cx="31" cy="27" r="13" fill="#b97b4c" />
          <circle cx="31" cy="27" r="7" fill="#f5d0b5" />
          <circle cx="79" cy="27" r="13" fill="#b97b4c" />
          <circle cx="79" cy="27" r="7" fill="#f5d0b5" />
          <ellipse cx="55" cy="79" rx="28" ry="26" fill="url(#bearFur)" />
          <ellipse cx="55" cy="81" rx="16" ry="17" fill="#f5d0b5" opacity="0.88" />
          <ellipse cx="26" cy="73" rx="10" ry="14" transform="rotate(24 26 73)" fill="#c08457" />
          <ellipse cx="84" cy="73" rx="10" ry="14" transform="rotate(-24 84 73)" fill="#c08457" />
          <circle cx="35" cy="99" r="11" fill="#b97b4c" />
          <circle cx="35" cy="100" r="6" fill="#f5d0b5" />
          <circle cx="75" cy="99" r="11" fill="#b97b4c" />
          <circle cx="75" cy="100" r="6" fill="#f5d0b5" />
          <circle cx="55" cy="44" r="26" fill="url(#bearFur)" />
          <ellipse cx="55" cy="51" rx="12" ry="9.5" fill="#fae5d3" />
          <ellipse cx="55" cy="48" rx="4.5" ry="3.2" fill="#3b2314" />
          <path d="M51 53 Q55 57 59 53" fill="none" stroke="#3b2314" strokeWidth="2" strokeLinecap="round" />
          <circle cx="44" cy="40" r="3.4" fill="#1f1209" />
          <circle cx="43" cy="38.8" r="1.2" fill="#ffffff" />
          <circle cx="66" cy="40" r="3.4" fill="#1f1209" />
          <circle cx="65" cy="38.8" r="1.2" fill="#ffffff" />
          <ellipse cx="38" cy="48" rx="4.5" ry="2.6" fill="#fb7185" opacity="0.55" />
          <ellipse cx="72" cy="48" rx="4.5" ry="2.6" fill="#fb7185" opacity="0.55" />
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
          <g className={active ? 'animate-pulse' : ''}>
            <path d="M40 31 Q35 22 42 14" fill="none" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="3" strokeLinecap="round" />
            <path d="M55 28 Q50 18 57 9" fill="none" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="3" strokeLinecap="round" />
            <path d="M70 31 Q65 22 71 14" fill="none" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="3" strokeLinecap="round" />
          </g>
          <path d="M79 49 H89 C96 49 99 55 99 64 C99 73 95 79 88 79 H79" fill="none" stroke="#e11d48" strokeWidth="7" strokeLinecap="round" />
          <ellipse cx="53" cy="100" rx="38" ry="8" fill="#f8fafc" opacity="0.9" />
          <path d="M23 43 H82 V83 C82 94 72 99 52.5 99 C33 99 23 94 23 83 Z" fill="url(#cocoaMug)" />
          <path d="M23 64 Q52.5 70 82 64" fill="none" stroke="#ffe4e6" strokeWidth="4" strokeDasharray="6 5" strokeLinecap="round" />
          <path d="M52.5 85 C52.5 85 45 79.5 45 75.5 A4 4 0 0 1 52.5 73.5 A4 4 0 0 1 60 75.5 C60 79.5 52.5 85 52.5 85 Z" fill="#fff1f2" />
          <ellipse cx="52.5" cy="43" rx="29.5" ry="8.5" fill="#fff1f2" />
          <ellipse cx="52.5" cy="44" rx="26" ry="6.5" fill="#451a03" />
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
          <circle cx="55" cy="18" r="7" fill="none" stroke="#d4d4d8" strokeWidth="3" />
          <path d="M35 34 Q55 22 75 34 Z" fill="#92400e" stroke="#fbbf24" strokeWidth="1.5" />
          <rect x="32" y="34" width="46" height="6" rx="3" fill="#b45309" />
          <rect x="34" y="40" width="42" height="54" rx="8" fill="rgba(254, 249, 195, 0.25)" stroke="#fde68a" strokeOpacity="0.7" strokeWidth="2" />
          <g className={active ? 'animate-pulse' : ''}>
            <polygon points="55,50 57.5,57 65,59 57.5,61 55,68 52.5,61 45,59 52.5,57" fill="#fef08a" />
            <circle cx="44" cy="76" r="2.8" fill="#fde047" />
            <circle cx="65" cy="72" r="2.4" fill="#ffffff" />
            <circle cx="58" cy="83" r="2" fill="#fef08a" />
            <circle cx="43" cy="54" r="1.8" fill="#ffffff" />
          </g>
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
          <rect x="17" y="10" width="76" height="94" rx="5" fill="#fafaf9" stroke="#e7e5e4" strokeWidth="1.5" />
          <rect x="40" y="5" width="30" height="9" rx="1.5" fill="#fb7185" opacity="0.85" />
          <rect x="23" y="18" width="64" height="62" rx="2.5" fill="url(#polSky)" />
          <path d="M23 64 L41 44 L54 57 L68 38 L87 64 V80 H23 Z" fill="#1e293b" />
          <path d="M35 50 L41 44 L47 51 L41 49 Z" fill="#f8fafc" />
          <path d="M62 46 L68 38 L74 47 L68 45 Z" fill="#f8fafc" />
          <circle cx="34" cy="30" r="4" fill="#fef08a" />
          <circle cx="72" cy="27" r="1.4" fill="#ffffff" />
          <circle cx="55" cy="25" r="1.2" fill="#ffffff" />
          <path d="M55 97 C55 97 50 93 50 90.5 A2.6 2.6 0 0 1 55 89 A2.6 2.6 0 0 1 60 90.5 C60 93 55 97 55 97 Z" fill="#e11d48" />
        </svg>
      );

    case 'candy_cane':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.48)]">
          <path d="M36 42 C36 22 68 22 68 42 L68 94" fill="none" stroke="#ffffff" strokeWidth="15" strokeLinecap="round" />
          <path d="M36 42 C36 22 68 22 68 42 L68 94" fill="none" stroke="#ef4444" strokeWidth="14.5" strokeDasharray="10 11" strokeLinecap="butt" />
          <path d="M34 40 C34 25 65 24 65 42 L65 92" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
          <path d="M56 58 Q68 50 82 56 Q72 67 56 62 Z" fill="#10b981" />
          <circle cx="73" cy="70" r="10" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
          <circle cx="70" cy="67" r="2.8" fill="#fef3c7" opacity="0.85" />
          <line x1="69" y1="76" x2="77" y2="76" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'mini_snowman':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.48)]">
          <circle cx="55" cy="82" r="23" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="55" cy="77" r="2.2" fill="#1e293b" />
          <circle cx="55" cy="87" r="2.2" fill="#1e293b" />
          <circle cx="55" cy="50" r="17" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
          <circle cx="49" cy="46" r="2.2" fill="#0f172a" />
          <circle cx="61" cy="46" r="2.2" fill="#0f172a" />
          <polygon points="55,49 67,52 55,54" fill="#f97316" />
          <path d="M39 63 Q55 70 71 63 L69 69 Q55 75 41 69 Z" fill="#06b6d4" />
          <path d="M60 66 L66 81 L58 82 L54 68 Z" fill="#0891b2" />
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
          <circle cx="55" cy="18" r="5" fill="none" stroke="#fde047" strokeWidth="2.5" />
          <path d="M55 98 L17 56 A21 21 0 0 1 55 36 A21 21 0 0 1 93 56 Z" fill="url(#hcGem)" stroke="#fbcfe8" strokeWidth="2" />
          <polygon points="55,44 37,54 55,86 73,54" fill="#ffffff" fillOpacity="0.24" />
          <polygon points="55,44 37,54 22,52 38,34" fill="#ffffff" fillOpacity="0.18" />
          <circle cx="36" cy="40" r="3" fill="#ffffff" opacity="0.85" />
        </svg>
      );

    // ==================== 9 NEW INTERACTIVE & COZY WINTER GIFT ITEMS ====================

    case 'music_box':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_12px_20px_rgba(0,0,0,0.52)]">
          <defs>
            <linearGradient id="mbWood" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#9a3412" />
              <stop offset="55%" stopColor="#7c2d12" />
              <stop offset="100%" stopColor="#431407" />
            </linearGradient>
            <linearGradient id="mbBrass" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          {/* Open Lid with Velvet Inside */}
          <path d="M22 44 L31 18 Q55 12 79 18 L88 44 Z" fill="url(#mbWood)" stroke="#fbbf24" strokeOpacity="0.6" strokeWidth="1.5" />
          <path d="M28 42 L34 22 Q55 17 76 22 L82 42 Z" fill="#4c0519" />
          {/* Golden Star Emblem inside Lid */}
          <polygon points="55,23 57.2,28.5 63,29 58.5,32.5 60,38 55,34.8 50,38 51.5,32.5 47,29 52.8,28.5" fill="#fde047" />
          {/* Box Stage & Brass Comb */}
          <rect x="18" y="44" width="74" height="14" rx="4" fill="#29120b" stroke="#fbbf24" strokeOpacity="0.45" strokeWidth="1.2" />
          <rect x="25" y="47" width="38" height="7" rx="2" fill="url(#mbBrass)" opacity="0.88" />
          {/* Spinning Center Star Figurine */}
          <g className={active ? 'animate-spin' : ''} style={{ transformOrigin: '69px 41px' }}>
            <line x1="69" y1="36" x2="69" y2="49" stroke="#fef3c7" strokeWidth="2.5" strokeLinecap="round" />
            <polygon points="69,26 71.5,32 78,33 73,37 74.5,43 69,39.5 63.5,43 65,37 60,33 66.5,32" fill="#fef08a" stroke="#f59e0b" strokeWidth="1" />
          </g>
          {/* Mahogany Lower Cabinet */}
          <rect x="16" y="57" width="78" height="40" rx="6" fill="url(#mbWood)" stroke="#fbbf24" strokeOpacity="0.5" strokeWidth="1.5" />
          <rect x="26" y="65" width="58" height="24" rx="3" fill="none" stroke="#fde68a" strokeOpacity="0.4" strokeWidth="1.2" />
          <circle cx="55" cy="77" r="4" fill="url(#mbBrass)" />
          {/* Brass Wind-up Key on Right Side */}
          <g className={active ? 'animate-pulse' : ''}>
            <line x1="94" y1="77" x2="101" y2="77" stroke="#fbbf24" strokeWidth="3.5" />
            <circle cx="102" cy="72" r="4.5" fill="none" stroke="#fde68a" strokeWidth="2.4" />
            <circle cx="102" cy="82" r="4.5" fill="none" stroke="#fde68a" strokeWidth="2.4" />
          </g>
          {/* Floating Musical Notes when Tapped */}
          {active && (
            <g fill="#fef08a">
              <circle cx="29" cy="14" r="3" />
              <path d="M32 14 V4 L39 6 V11" fill="none" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" />
              <circle cx="84" cy="15" r="2.6" />
              <path d="M86.5 15 V6" fill="none" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
            </g>
          )}
        </svg>
      );

    case 'fortune_cookie':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)]">
          <defs>
            <linearGradient id="fcGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id="fcInner" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#92400e" />
              <stop offset="100%" stopColor="#451a03" />
            </linearGradient>
          </defs>
          {/* Peeking Fortune Paper Strip */}
          <g transform={active ? 'translate(8,-6) rotate(8 78 36)' : 'rotate(4 78 36)'}>
            <path d="M62 42 L97 24 L103 36 L68 54 Z" fill="#fffdf5" stroke="#e7e5e4" strokeWidth="1.2" />
            <line x1="72" y1="43" x2="93" y2="32" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
          </g>
          {/* Back Fold Shadow */}
          <ellipse cx="52" cy="64" rx="34" ry="22" fill="url(#fcInner)" />
          {/* Left Cookie Wing */}
          <path d="M18 68 C14 42 36 22 57 26 C64 28 63 42 54 55 C45 68 38 92 27 88 C20 85 19 76 18 68 Z" fill="url(#fcGold)" stroke="#fef3c7" strokeOpacity="0.6" strokeWidth="1.5" />
          {/* Right Cookie Wing */}
          <path d="M55 26 C77 23 94 45 91 71 C89 84 78 92 67 86 C56 79 51 64 53 50 Z" fill="url(#fcGold)" stroke="#fef3c7" strokeOpacity="0.5" strokeWidth="1.5" />
          {/* Warm Toasted Edge Highlight */}
          <path d="M27 57 Q42 32 56 32" fill="none" stroke="#fef9c3" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
          {active && (
            <g fill="#fef08a">
              <polygon points="34,18 35.5,22 39.5,23.5 35.5,25 34,29 32.5,25 28.5,23.5 32.5,22" />
              <circle cx="88" cy="18" r="2.2" />
              <circle cx="52" cy="96" r="2.5" />
            </g>
          )}
        </svg>
      );

    case 'mini_camera':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)]">
          <defs>
            <linearGradient id="camBody" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fafaf9" />
              <stop offset="100%" stopColor="#d6d3d1" />
            </linearGradient>
            <radialGradient id="camLens" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#67e8f9" />
              <stop offset="45%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
          </defs>
          {/* Shutter Button */}
          <rect x="22" y="21" width="14" height="7" rx="3" fill="#f43f5e" />
          {/* Camera Main Body */}
          <rect x="13" y="27" width="84" height="62" rx="14" fill="url(#camBody)" stroke="#ffffff" strokeWidth="1.5" />
          {/* Mint Pastel Accent Band */}
          <rect x="13" y="45" width="84" height="24" fill="#2dd4bf" opacity="0.88" />
          {/* Rainbow Mini Stripe */}
          <rect x="20" y="69" width="6" height="20" fill="#fb7185" />
          <rect x="26" y="69" width="6" height="20" fill="#fbbf24" />
          <rect x="32" y="69" width="6" height="20" fill="#38bdf8" />
          {/* Viewfinder & Flash Window */}
          <rect x="22" y="33" width="14" height="10" rx="3" fill="#18181b" />
          <rect x="74" y="33" width="16" height="10" rx="3" fill={active ? '#fef08a' : '#e2e8f0'} stroke="#94a3b8" strokeWidth="1" />
          {/* Central Glass Lens */}
          <circle cx="57" cy="57" r="19" fill="#18181b" stroke="#f8fafc" strokeWidth="2.5" />
          <circle cx="57" cy="57" r="13" fill="url(#camLens)" />
          <circle cx="52" cy="52" r="3.2" fill="#ffffff" opacity="0.85" />
          {/* Photo Slot at Bottom */}
          <rect x="32" y="87" width="46" height="5" rx="2" fill="#18181b" />
          {/* Popping Snapshot with Heart when Active */}
          {active && (
            <g>
              <circle cx="82" cy="38" r="18" fill="#fef08a" opacity="0.45" />
              <rect x="36" y="89" width="38" height="22" rx="3" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
              <rect x="40" y="92" width="30" height="12" rx="1.5" fill="#0e7490" />
              <path d="M55 102 C55 102 51 98.5 51 96.5 A2.2 2.2 0 0 1 55 95 A2.2 2.2 0 0 1 59 96.5 C59 98.5 55 102 55 102 Z" fill="#fb7185" />
            </g>
          )}
        </svg>
      );

    case 'wish_bottle':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_20px_rgba(56,189,248,0.3)]">
          <defs>
            <radialGradient id="wbGlass" cx="35%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.8" />
              <stop offset="55%" stopColor="#0284c7" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0.85" />
            </radialGradient>
          </defs>
          {/* Cork Stopper (pops up slightly when active) */}
          <g transform={active ? 'translate(0,-8) rotate(-10 55 20)' : ''}>
            <path d="M46 13 H64 L62 27 H48 Z" fill="#b45309" stroke="#fde68a" strokeOpacity="0.4" strokeWidth="1" />
          </g>
          {/* Bottle Neck */}
          <rect x="45" y="25" width="20" height="13" rx="3" fill="rgba(224,242,254,0.4)" stroke="rgba(255,255,255,0.65)" strokeWidth="1.5" />
          {/* Twine & Mini Heart Tag */}
          <line x1="44" y1="34" x2="66" y2="34" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
          <path d="M68 35 L76 46 L68 51 L62 43 Z" fill="#fef3c7" />
          {/* Bottle Body */}
          <path d="M45 38 L27 56 C22 62 22 92 29 98 C35 103 75 103 81 98 C88 92 88 62 83 56 L65 38 Z" fill="url(#wbGlass)" stroke="rgba(255,255,255,0.65)" strokeWidth="2" />
          {/* Rolled Wish Scrolls Inside */}
          <rect x="35" y="70" width="14" height="24" rx="4" transform="rotate(-14 42 82)" fill="#fef3c7" stroke="#d97706" strokeWidth="1" />
          <rect x="52" y="66" width="14" height="25" rx="4" transform="rotate(10 59 78)" fill="#fffbeb" stroke="#b45309" strokeWidth="1" />
          <rect x="64" y="72" width="12" height="22" rx="4" transform="rotate(24 70 83)" fill="#fde68a" stroke="#d97706" strokeWidth="1" />
          {/* Starlight Dust */}
          <g className={active ? 'animate-pulse' : ''}>
            <polygon points="55,48 56.8,53 62,54.5 56.8,56 55,61 53.2,56 48,54.5 53.2,53" fill="#fef08a" />
            <circle cx="38" cy="60" r="2.2" fill="#ffffff" />
            <circle cx="72" cy="58" r="2" fill="#fde047" />
          </g>
          <path d="M32 61 Q29 76 33 91" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'party_popper':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.48)]">
          <defs>
            <linearGradient id="ppTube" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#be123c" />
              <stop offset="50%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
          </defs>
          {/* Celebration Confetti & Streamers */}
          <g className={active ? 'animate-bounce' : ''}>
            <path d="M58 40 Q68 22 84 20" fill="none" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M46 34 Q42 15 54 10" fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M68 48 Q84 42 94 52" fill="none" stroke="#34d399" strokeWidth="3.5" strokeLinecap="round" />
            <polygon points="73,12 75,18 81,19 75,21 73,27 71,21 65,19 71,18" fill="#fef08a" />
            <circle cx="36" cy="22" r="3.5" fill="#fb7185" />
            <rect x="86" y="30" width="7" height="7" rx="1.5" transform="rotate(24 89 33)" fill="#a78bfa" />
            <circle cx="94" cy="40" r="3" fill="#fde047" />
          </g>
          {/* Cone Popper Body */}
          <polygon points="22,96 42,40 68,66" fill="url(#ppTube)" stroke="#fef3c7" strokeOpacity="0.65" strokeWidth="1.5" />
          {/* Diagonal Gold Stripes on Cone */}
          <line x1="33" y1="67" x2="51" y2="83" stroke="#fde047" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="39" y1="51" x2="60" y2="73" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="3.5" strokeLinecap="round" />
          {/* Mouth Ring */}
          <ellipse cx="55" cy="53" rx="19" ry="7" transform="rotate(45 55 53)" fill="#fef08a" stroke="#b45309" strokeWidth="1.5" />
          {/* Pull String Ring */}
          <path d="M22 96 Q14 103 20 108" fill="none" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'gingerbread_house':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.52)]">
          <defs>
            <linearGradient id="gbWall" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
          </defs>
          {/* Chimney & Puffing Cozy Smoke */}
          <rect x="70" y="23" width="12" height="22" rx="2" fill="#b45309" />
          <rect x="68" y="21" width="16" height="5" rx="2.5" fill="#ffffff" />
          <g className={active ? 'animate-pulse' : ''} opacity={active ? '0.95' : '0.65'}>
            <circle cx="77" cy="14" r="4" fill="#ffffff" opacity="0.7" />
            <circle cx="83" cy="8" r="5" fill="#ffffff" opacity="0.5" />
          </g>
          {/* House Base */}
          <rect x="23" y="51" width="64" height="47" rx="4" fill="url(#gbWall)" stroke="#78350f" strokeWidth="1.5" />
          {/* Royal Icing Roof */}
          <polygon points="55,19 14,54 96,54" fill="#b45309" />
          <path d="M13 54 L55 18 L97 54" fill="none" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          {/* Candy Roof Dots */}
          <circle cx="34" cy="40" r="3.2" fill="#ef4444" />
          <circle cx="55" cy="23" r="3.5" fill="#10b981" />
          <circle cx="76" cy="40" r="3.2" fill="#ef4444" />
          {/* Glowing Hearth Door & Windows */}
          <path d="M46 98 V74 A9 9 0 0 1 64 74 V98 Z" fill={active ? '#fde047' : '#f59e0b'} stroke="#ffffff" strokeWidth="2.5" />
          <rect x="29" y="65" width="12" height="12" rx="2.5" fill={active ? '#fef08a' : '#fbbf24'} stroke="#ffffff" strokeWidth="2" />
          <rect x="69" y="65" width="12" height="12" rx="2.5" fill={active ? '#fef08a' : '#fbbf24'} stroke="#ffffff" strokeWidth="2" />
          {/* Snow Mound Ground */}
          <ellipse cx="55" cy="100" rx="41" ry="6" fill="#f8fafc" />
        </svg>
      );

    case 'scented_candle':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_22px_rgba(251,146,60,0.4)]">
          <defs>
            <radialGradient id="scAura" cx="50%" cy="32%" r="50%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.9" />
              <stop offset="55%" stopColor="#f97316" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="scAmber" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fb923c" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#9a3412" stopOpacity="0.95" />
            </linearGradient>
          </defs>
          {/* Warm Flame Glow Aura */}
          <circle cx="55" cy="36" r={active ? 38 : 30} fill="url(#scAura)" />
          {/* Organic Flickering Flame */}
          <g className={active ? 'animate-pulse' : ''}>
            <path d="M55 15 C64 27 65 37 55 41 C45 37 46 27 55 15 Z" fill="#f97316" />
            <path d="M55 21 C60 29 60 36 55 39 C50 36 50 29 55 21 Z" fill="#fef08a" />
          </g>
          <line x1="55" y1="39" x2="55" y2="46" stroke="#292524" strokeWidth="2" />
          {/* Glass Candle Jar */}
          <rect x="29" y="45" width="52" height="55" rx="9" fill="url(#scAmber)" stroke="#fed7aa" strokeOpacity="0.65" strokeWidth="2" />
          {/* Cream Soy Wax Top */}
          <ellipse cx="55" cy="48" rx="23" ry="6" fill="#fef3c7" />
          {/* Kraft Paper Label & Cinnamon Ribbon */}
          <rect x="34" y="61" width="42" height="24" rx="4" fill="#fffbeb" opacity="0.94" />
          <polygon points="55,66 57,70 61.5,70.5 58,73.5 59,78 55,75.5 51,78 52,73.5 48.5,70.5 53,70" fill="#d97706" />
          {/* Twine & Mini Cinnamon Stick on Side */}
          <line x1="29" y1="89" x2="81" y2="89" stroke="#d6d3d1" strokeWidth="2.5" />
          <rect x="74" y="69" width="8" height="27" rx="3" transform="rotate(14 78 82)" fill="#7c2d12" stroke="#b45309" strokeWidth="1" />
        </svg>
      );

    case 'holiday_stocking':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.48)]">
          <defs>
            <linearGradient id="hsKnit" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#991b1b" />
            </linearGradient>
          </defs>
          {/* Peeking Candy Cane & Mini Gift Inside Cuff */}
          <path d="M40 31 C40 16 58 16 58 31" fill="none" stroke="#ffffff" strokeWidth="8" strokeLinecap="round" />
          <path d="M40 31 C40 16 58 16 58 31" fill="none" stroke="#dc2626" strokeWidth="7.5" strokeDasharray="5 5" />
          <rect x="61" y="16" width="18" height="18" rx="3" transform="rotate(10 70 25)" fill="#10b981" stroke="#fde047" strokeWidth="1.5" />
          {/* Hanging Loop */}
          <circle cx="34" cy="24" r="5" fill="none" stroke="#fef3c7" strokeWidth="2.5" />
          {/* Sock Leg & Foot */}
          <path d="M35 34 H74 V71 C74 88 61 101 41 101 H28 C17 101 15 86 24 79 L35 71 Z" fill="url(#hsKnit)" stroke="#fca5a5" strokeOpacity="0.4" strokeWidth="1.5" />
          {/* Heel & Toe Cream Patches */}
          <path d="M22 81 C17 87 19 99 28 100 L33 88 Z" fill="#fef3c7" opacity="0.9" />
          <circle cx="63" cy="83" r="9" fill="#fef3c7" opacity="0.85" />
          {/* Fluffy White Plush Cuff */}
          <rect x="30" y="29" width="49" height="17" rx="7" fill="#fafaf9" stroke="#e7e5e4" strokeWidth="1.5" />
          {/* Golden Bell on Cuff */}
          <circle cx="55" cy="48" r="5.5" fill="#fbbf24" stroke="#b45309" strokeWidth="1.2" />
          {active && (
            <g fill="#fef08a">
              <polygon points="88,44 90,49 95,50 90,52 88,57 86,52 81,50 86,49" />
              <circle cx="17" cy="56" r="2.5" />
            </g>
          )}
        </svg>
      );

    case 'mini_pine_tree':
      return (
        <svg viewBox="0 0 110 116" className="w-24 h-24 drop-shadow-[0_10px_20px_rgba(16,185,129,0.3)]">
          <defs>
            <linearGradient id="ptGreen" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#065f46" />
            </linearGradient>
          </defs>
          {/* Wooden Pot */}
          <path d="M41 85 H69 L65 103 H45 Z" fill="#92400e" stroke="#fbbf24" strokeOpacity="0.45" strokeWidth="1.5" />
          {/* Tree Foliage Tiers */}
          <polygon points="55,44 19,86 91,86" fill="#047857" />
          <polygon points="55,31 25,67 85,67" fill="#059669" />
          <polygon points="55,19 32,48 78,48" fill="url(#ptGreen)" />
          {/* Golden Garland */}
          <path d="M36 45 Q55 54 74 44" fill="none" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M27 65 Q55 76 83 64" fill="none" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
          {/* Twinkling Ornaments */}
          <g className={active ? 'animate-pulse' : ''}>
            <circle cx="46" cy="40" r="3.6" fill="#f43f5e" />
            <circle cx="64" cy="42" r="3.6" fill="#38bdf8" />
            <circle cx="38" cy="60" r="4" fill="#fbbf24" />
            <circle cx="56" cy="58" r="4" fill="#f43f5e" />
            <circle cx="71" cy="61" r="3.6" fill="#a78bfa" />
            <circle cx="32" cy="79" r="4" fill="#38bdf8" />
            <circle cx="51" cy="78" r="4.2" fill="#fde047" />
            <circle cx="75" cy="79" r="4" fill="#fb7185" />
          </g>
          {/* Glowing Topper Star */}
          <polygon points="55,6 58,14 66.5,15 60,20.5 62,28.5 55,24 48,28.5 50,20.5 43.5,15 52,14" fill="#fef08a" stroke="#f59e0b" strokeWidth="1" />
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
    case 'cinnamon_orange':
      return (
        <svg viewBox="0 0 64 64" className="w-13 h-13 drop-shadow-md">
          <circle cx="30" cy="32" r="19" fill="#ea580c" stroke="#fed7aa" strokeWidth="2.5" />
          <circle cx="30" cy="32" r="14" fill="#fb923c" />
          <path d="M30 18 V46 M16 32 H44 M20 22 L40 42 M40 22 L20 42" stroke="#fed7aa" strokeWidth="1.6" />
          <rect x="34" y="34" width="22" height="7" rx="3" transform="rotate(-24 45 37)" fill="#7c2d12" stroke="#b45309" strokeWidth="1" />
        </svg>
      );
    case 'peppermint_swirl':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-md">
          <circle cx="32" cy="32" r="18" fill="#ffffff" stroke="#fca5a5" strokeWidth="2" />
          <path d="M32 32 L32 14 A18 18 0 0 1 48 23 Z" fill="#ef4444" />
          <path d="M32 32 L48 41 A18 18 0 0 1 32 50 Z" fill="#ef4444" />
          <path d="M32 32 L16 41 A18 18 0 0 1 16 23 Z" fill="#ef4444" />
          <circle cx="32" cy="32" r="4" fill="#ffffff" />
        </svg>
      );
    case 'north_star':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-[0_0_10px_rgba(186,230,253,0.6)]">
          <polygon points="32,6 37,27 58,32 37,37 32,58 27,37 6,32 27,27" fill="#e0f2fe" />
          <polygon points="32,16 34.5,29.5 48,32 34.5,34.5 32,48 29.5,34.5 16,32 29.5,29.5" fill="#ffffff" />
        </svg>
      );
    case 'wax_seal':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-md">
          <circle cx="32" cy="32" r="20" fill="#be123c" stroke="#fda4af" strokeOpacity="0.45" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="14" fill="#9f1239" stroke="#fb7185" strokeOpacity="0.5" strokeWidth="1.5" />
          <path d="M32 39 C32 39 24 33.5 24 29.5 A4 4 0 0 1 32 27.5 A4 4 0 0 1 40 29.5 C40 33.5 32 39 32 39 Z" fill="#fda4af" />
        </svg>
      );
    case 'confetti_cluster':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-md">
          <rect x="14" y="16" width="9" height="5" rx="1.5" transform="rotate(28 18 18)" fill="#fbbf24" />
          <rect x="38" y="14" width="8" height="8" rx="1.5" transform="rotate(-18 42 18)" fill="#fb7185" />
          <circle cx="28" cy="34" r="4" fill="#38bdf8" />
          <rect x="42" y="38" width="10" height="5" rx="1.5" transform="rotate(42 47 40)" fill="#34d399" />
          <polygon points="18,44 20,48 24,49 20,51 18,55 16,51 12,49 16,48" fill="#fde047" />
        </svg>
      );
    case 'mistletoe':
      return (
        <svg viewBox="0 0 64 64" className="w-13 h-13 drop-shadow-md">
          <path d="M32 10 V24" stroke="#b45309" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="22" cy="34" rx="8" ry="15" transform="rotate(26 22 34)" fill="#10b981" />
          <ellipse cx="42" cy="34" rx="8" ry="15" transform="rotate(-26 42 34)" fill="#059669" />
          <circle cx="32" cy="39" r="4" fill="#ffffff" />
          <circle cx="26" cy="46" r="3.5" fill="#f8fafc" />
          <circle cx="38" cy="46" r="3.5" fill="#f8fafc" />
        </svg>
      );
  }
};
