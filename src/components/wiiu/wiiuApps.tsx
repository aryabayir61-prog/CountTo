import React from 'react';

export type WiiUAppId =
  | 'precision'
  | 'notehunt'
  | 'blindclock'
  | 'pulse'
  | 'memory'
  | 'youtube'
  | 'browser';

export interface WiiUAppMeta {
  id: WiiUAppId;
  title: string;
  subtitle: string;
  kind: 'game' | 'youtube' | 'browser';
  accentColor: string;
  shirtColor: string;
  plazaChatLines: string[];
}

export const WIIU_APPS: WiiUAppMeta[] = [
  {
    id: 'precision',
    title: 'Milisaniye Avcısı',
    subtitle: 'Zaman Refleksi · CountTo Arcade',
    kind: 'game',
    accentColor: '#10b981',
    shirtColor: '#22c55e',
    plazaChatLines: [
      'Şu an oynuyor: Milisaniye Avcısı',
      'Az önce ±8 ms yaptım!',
      'Tam zamanında durdurmak çok zevkli',
    ],
  },
  {
    id: 'notehunt',
    title: 'Not Avı',
    subtitle: 'Hızlı Refleks · CountTo Arcade',
    kind: 'game',
    accentColor: '#f59e0b',
    shirtColor: '#f59e0b',
    plazaChatLines: [
      'Şu an oynuyor: Not Avı',
      'Altın notu yakalayınca +2sn geliyor!',
      'Bombalara basmadan kombo kastım',
    ],
  },
  {
    id: 'blindclock',
    title: 'Kör Sayaç',
    subtitle: 'İçgüdüsel Zamanlama · CountTo Arcade',
    kind: 'game',
    accentColor: '#8b5cf6',
    shirtColor: '#8b5cf6',
    plazaChatLines: [
      'Şu an oynuyor: Kör Sayaç',
      'Sayaç kaybolunca içimden sayıyorum',
      'Bugün Kör Sayaç mı oynasam?',
    ],
  },
  {
    id: 'pulse',
    title: 'Ritim Nabzı',
    subtitle: 'Yörünge Senkronu · CountTo Arcade',
    kind: 'game',
    accentColor: '#f43f5e',
    shirtColor: '#ec4899',
    plazaChatLines: [
      'Şu an oynuyor: Ritim Nabzı',
      'Halka çembere tam oturunca efsane his',
      'Hız artınca fena heyecanlı oluyor!',
    ],
  },
  {
    id: 'memory',
    title: 'Zaman Matrisi',
    subtitle: 'Görsel Hafıza · CountTo Arcade',
    kind: 'game',
    accentColor: '#00a2e8',
    shirtColor: '#06b6d4',
    plazaChatLines: [
      'Şu an oynuyor: Zaman Matrisi',
      '8. diziyi hatasız geçtim!',
      'Renkli karelerin sırasını ezberledim',
    ],
  },
  {
    id: 'youtube',
    title: 'YouTube',
    subtitle: 'Video İzle & Ara',
    kind: 'youtube',
    accentColor: '#dc2626',
    shirtColor: '#ef4444',
    plazaChatLines: [
      'YouTube açtım, müzik dinliyorum',
      'Video izleyip menüye döneriz',
      'Yeni kliplere bakıyorum',
    ],
  },
  {
    id: 'browser',
    title: 'İnternet Tarayıcısı',
    subtitle: 'Wii U Web Tarayıcısı',
    kind: 'browser',
    accentColor: '#2563eb',
    shirtColor: '#2563eb',
    plazaChatLines: [
      'Tarayıcıda Wikipedia okuyorum',
      'Hatasız her siteye giriyor!',
      'Arama yapıyorum',
    ],
  },
];

// Only the 5 CountTo Arcade games + YouTube appear in the 5x3 grid (rest are clean empty crystal slots)
export const WIIU_GRID_APPS: WiiUAppMeta[] = WIIU_APPS.filter((a) => a.id !== 'browser');

export const WIIU_BROWSER_APP: WiiUAppMeta = WIIU_APPS.find((a) => a.id === 'browser')!;

export function getWiiUAppById(id: WiiUAppId): WiiUAppMeta {
  return WIIU_APPS.find((a) => a.id === id) || WIIU_APPS[0];
}

/**
 * Pure Crisp Wii U Inner Card Artwork:
 * Authentic white-card icons with glossy Nintendo-style vector emblems (plus iconic crimson YouTube)
 */
export const WiiUAppGlyph: React.FC<{ id: WiiUAppId; className?: string }> = ({
  id,
  className = 'w-full h-full',
}) => {
  switch (id) {
    case 'precision':
      return (
        <div
          className={`${className} relative flex items-center justify-center overflow-hidden`}
          style={{
            background: 'linear-gradient(180deg, #ffffff 0%, #f3f6f9 100%)',
          }}
        >
          <svg viewBox="0 0 88 88" className="w-[78%] h-[78%]">
            <defs>
              <linearGradient id="wiiuPrecGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="55%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
              <filter id="wiiuEmblemShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2.5" stdDeviation="2" floodColor="#047857" floodOpacity="0.28" />
              </filter>
            </defs>
            <g filter="url(#wiiuEmblemShadow)">
              <rect x="37" y="9" width="14" height="7" rx="3" fill="url(#wiiuPrecGrad)" />
              <rect x="41.5" y="15" width="5" height="4" fill="#059669" />
              <path d="M62 21 L67 16" stroke="#10b981" strokeWidth="5" strokeLinecap="round" />
              <circle cx="44" cy="48" r="28" fill="url(#wiiuPrecGrad)" />
              <circle cx="44" cy="48" r="22" fill="#ffffff" />
              <circle cx="44" cy="48" r="18.5" fill="#ecfdf5" />
              <path d="M44 33 V36 M44 60 V63 M29 48 H32 M56 48 H59" stroke="#10b981" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M44 48 L44 34.5" stroke="#059669" strokeWidth="3.8" strokeLinecap="round" />
              <path d="M44 48 L54.5 54" stroke="#f59e0b" strokeWidth="3.2" strokeLinecap="round" />
              <circle cx="44" cy="48" r="4" fill="#047857" />
              <circle cx="44" cy="48" r="1.7" fill="#ffffff" />
            </g>
          </svg>
        </div>
      );

    case 'notehunt':
      return (
        <div
          className={`${className} relative flex items-center justify-center overflow-hidden`}
          style={{
            background: 'linear-gradient(180deg, #ffffff 0%, #f5f7fa 100%)',
          }}
        >
          <svg viewBox="0 0 88 88" className="w-[78%] h-[78%]">
            <defs>
              <linearGradient id="wiiuNoteYellow" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="65%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#ea580c" />
              </linearGradient>
              <filter id="wiiuNoteShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2.5" stdDeviation="2" floodColor="#b45309" floodOpacity="0.26" />
              </filter>
            </defs>
            <g filter="url(#wiiuNoteShadow)">
              <rect
                x="18"
                y="19"
                width="44"
                height="48"
                rx="8"
                transform="rotate(-9 40 43)"
                fill="#fef08a"
              />
              <rect
                x="24"
                y="21"
                width="44"
                height="48"
                rx="8"
                transform="rotate(5 46 45)"
                fill="url(#wiiuNoteYellow)"
              />
              <rect
                x="26"
                y="22"
                width="40"
                height="10"
                rx="3.5"
                transform="rotate(5 46 45)"
                fill="#ffffff"
                fillOpacity="0.4"
              />
              <path d="M33 43 H56 M32 52 H49" stroke="#ffffff" strokeWidth="3.8" strokeLinecap="round" />
              <polygon
                points="66,15 69.5,23.5 78.5,24.5 71.5,30.5 73.5,39.5 66,34.8 58.5,39.5 60.5,30.5 53.5,24.5 62.5,23.5"
                fill="#ef4444"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        </div>
      );

    case 'blindclock':
      return (
        <div
          className={`${className} relative flex items-center justify-center overflow-hidden`}
          style={{
            background: 'linear-gradient(180deg, #ffffff 0%, #f4f6f9 100%)',
          }}
        >
          <svg viewBox="0 0 88 88" className="w-[78%] h-[78%]">
            <defs>
              <linearGradient id="wiiuBlindGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a78bfa" />
                <stop offset="55%" stopColor="#7c3aed" />
                <stop offset="100%" stopColor="#5b21b6" />
              </linearGradient>
              <filter id="wiiuBlindShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2.5" stdDeviation="2" floodColor="#4c1d95" floodOpacity="0.28" />
              </filter>
            </defs>
            <g filter="url(#wiiuBlindShadow)">
              <circle cx="44" cy="44" r="28" fill="url(#wiiuBlindGrad)" />
              <path
                d="M19 44 C28 29, 60 29, 69 44 C60 59, 28 59, 19 44 Z"
                fill="#ffffff"
              />
              <circle cx="44" cy="44" r="10.5" fill="#5b21b6" />
              <circle cx="44" cy="44" r="4.5" fill="#ffffff" />
              <line
                x1="23"
                y1="65"
                x2="65"
                y2="23"
                stroke="#ffffff"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <line
                x1="23"
                y1="65"
                x2="65"
                y2="23"
                stroke="#6d28d9"
                strokeWidth="3.6"
                strokeLinecap="round"
              />
            </g>
          </svg>
        </div>
      );

    case 'pulse':
      return (
        <div
          className={`${className} relative flex items-center justify-center overflow-hidden`}
          style={{
            background: 'linear-gradient(180deg, #ffffff 0%, #f5f7fa 100%)',
          }}
        >
          <svg viewBox="0 0 88 88" className="w-[78%] h-[78%]">
            <defs>
              <linearGradient id="wiiuPulseGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fb7185" />
                <stop offset="50%" stopColor="#f43f5e" />
                <stop offset="100%" stopColor="#be123c" />
              </linearGradient>
              <filter id="wiiuPulseShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2.5" stdDeviation="2" floodColor="#be123c" floodOpacity="0.28" />
              </filter>
            </defs>
            <g filter="url(#wiiuPulseShadow)">
              <circle cx="44" cy="44" r="28" fill="none" stroke="#fda4af" strokeWidth="4.5" />
              <circle cx="44" cy="44" r="20" fill="none" stroke="url(#wiiuPulseGrad)" strokeWidth="6.5" />
              <circle cx="44" cy="44" r="10.5" fill="url(#wiiuPulseGrad)" />
              <circle cx="44" cy="44" r="4" fill="#ffffff" />
              <circle cx="67" cy="28" r="5" fill="#f43f5e" stroke="#ffffff" strokeWidth="2" />
            </g>
          </svg>
        </div>
      );

    case 'memory':
      return (
        <div
          className={`${className} relative flex items-center justify-center overflow-hidden`}
          style={{
            background: 'linear-gradient(180deg, #ffffff 0%, #f3f7fb 100%)',
          }}
        >
          <svg viewBox="0 0 88 88" className="w-[78%] h-[78%]">
            <defs>
              <linearGradient id="wiiuMemBlue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#0284c7" />
              </linearGradient>
              <filter id="wiiuMemShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="1.6" floodColor="#0369a1" floodOpacity="0.22" />
              </filter>
            </defs>
            <g filter="url(#wiiuMemShadow)">
              {[0, 1, 2].map((row) =>
                [0, 1, 2].map((col) => {
                  const isCyan =
                    (row === 0 && col === 1) ||
                    (row === 1 && col === 0) ||
                    (row === 1 && col === 2) ||
                    (row === 2 && col === 1);
                  const isCenter = row === 1 && col === 1;
                  return (
                    <rect
                      key={`${row}-${col}`}
                      x={15 + col * 20}
                      y={15 + row * 20}
                      width="17"
                      height="17"
                      rx="4.2"
                      fill={
                        isCenter
                          ? '#009fe3'
                          : isCyan
                            ? 'url(#wiiuMemBlue)'
                            : '#dbeafe'
                      }
                    />
                  );
                })
              )}
            </g>
          </svg>
        </div>
      );

    case 'youtube':
      // Classic crimson Wii U YouTube card
      return (
        <div
          className={`${className} relative flex flex-col items-center justify-center overflow-hidden`}
          style={{
            background: 'linear-gradient(180deg, #dc2626 0%, #bd1414 100%)',
          }}
        >
          <div
            className="absolute inset-x-0 top-0 h-[46%] pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 100%)',
            }}
          />
          <div className="relative z-10 flex items-center justify-center gap-[3px] px-1.5 select-none">
            <span
              className="text-white font-bold tracking-tight leading-none"
              style={{ fontSize: 'clamp(11px, 1.35vw, 17px)' }}
            >
              You
            </span>
            <span
              className="bg-white text-[#c4151a] font-extrabold tracking-tight leading-none px-1.5 py-[2.5px] rounded-[5px] shadow-[0_2px_4px_rgba(0,0,0,0.2)]"
              style={{ fontSize: 'clamp(10px, 1.25vw, 16px)' }}
            >
              Tube
            </span>
          </div>
        </div>
      );

    case 'browser':
      // Iconic Wii U glossy royal-blue globe on crisp white card
      return (
        <div
          className={`${className} relative flex items-center justify-center overflow-hidden`}
          style={{
            background: 'linear-gradient(180deg, #ffffff 0%, #f5f7fa 100%)',
          }}
        >
          <svg viewBox="0 0 88 88" className="w-[82%] h-[82%]">
            <defs>
              <linearGradient id="wiiuGlobeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="45%" stopColor="#2563eb" />
                <stop offset="100%" stopColor="#1d4ed8" />
              </linearGradient>
              <filter id="wiiuGlobeShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2.5" stdDeviation="2" floodColor="#1e3a8a" floodOpacity="0.32" />
              </filter>
            </defs>
            <g filter="url(#wiiuGlobeShadow)">
              <circle cx="44" cy="44" r="33" fill="url(#wiiuGlobeGrad)" />
              <ellipse cx="44" cy="44" rx="15" ry="32" fill="none" stroke="#ffffff" strokeWidth="3.5" />
              <line x1="44" y1="11" x2="44" y2="77" stroke="#ffffff" strokeWidth="3.5" />
              <line x1="11.5" y1="44" x2="76.5" y2="44" stroke="#ffffff" strokeWidth="3.5" />
              <path d="M16 28.5 H72" stroke="#ffffff" strokeWidth="3.2" fill="none" />
              <path d="M16 59.5 H72" stroke="#ffffff" strokeWidth="3.2" fill="none" />
              <circle cx="44" cy="44" r="32.2" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1.8" />
            </g>
          </svg>
        </div>
      );
  }
};

/**
 * Standalone circular glossy Browser icon for the bottom dock (matching image_c4551469.png — NO outer circle box)
 */
export const WiiUDockGlobeIcon: React.FC<{ className?: string }> = ({
  className = 'w-full h-full',
}) => (
  <svg viewBox="0 0 88 88" className={`${className} drop-shadow-[0_6px_12px_rgba(29,78,216,0.34)]`}>
    <defs>
      <linearGradient id="wiiuDockGlobe" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#4cc9ff" />
        <stop offset="48%" stopColor="#1e64ff" />
        <stop offset="100%" stopColor="#163fc2" />
      </linearGradient>
    </defs>
    <circle cx="44" cy="44" r="39" fill="url(#wiiuDockGlobe)" />
    {/* Top glassy sheen */}
    <ellipse cx="44" cy="24" rx="26" ry="12" fill="rgba(255,255,255,0.22)" />
    <ellipse cx="44" cy="44" rx="17.5" ry="37.5" fill="none" stroke="#ffffff" strokeWidth="4.2" />
    <line x1="44" y1="6" x2="44" y2="82" stroke="#ffffff" strokeWidth="4.2" />
    <line x1="6" y1="44" x2="82" y2="44" stroke="#ffffff" strokeWidth="4.2" />
    <path d="M12 26 H76" stroke="#ffffff" strokeWidth="3.8" fill="none" />
    <path d="M12 62 H76" stroke="#ffffff" strokeWidth="3.8" fill="none" />
    <circle cx="44" cy="44" r="38.2" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="2.2" />
  </svg>
);

/**
 * True 3D Crystal-Glass Wii U Cube Bezel (matching image_1461b9c8.png & image_c4551469.png):
 * Thick molded crystal walls with realistic refraction highlights, side-wall color bleed, and pure inner card.
 */
export const WiiUGlassTile: React.FC<{
  app: WiiUAppMeta;
  sizeClass?: string;
  selected?: boolean;
  bottomLipText?: string;
}> = ({ app, sizeClass = 'w-full h-full', selected = false, bottomLipText }) => {
  return (
    <div
      className={`${sizeClass} relative rounded-[20px] sm:rounded-[25px] transition-all duration-150`}
      style={{
        padding: selected ? '6px 6px 20px 6px' : '6px',
        background: selected
          ? 'linear-gradient(180deg, #6ee2ff 0%, #1bb8f5 38%, #0095da 78%, #0074b8 100%)'
          : `linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(226,232,240,0.88) 45%, rgba(196,205,217,0.82) 78%, rgba(241,245,249,0.95) 100%)`,
        boxShadow: selected
          ? '0 14px 30px rgba(0, 152, 224, 0.44), 0 4px 10px rgba(0, 95, 160, 0.25), inset 0 2px 3px rgba(255,255,255,0.92), inset 0 -2px 4px rgba(0, 68, 120, 0.35)'
          : '0 10px 22px rgba(30, 41, 59, 0.16), 0 3px 6px rgba(30, 41, 59, 0.10), inset 0 2px 2px rgba(255,255,255,0.98), inset 0 -2.5px 4px rgba(100,116,139,0.38)',
      }}
    >
      {/* Subtle 3D curved glass side-wall refraction & accent reflection on left/right edges */}
      {!selected && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[1px] rounded-[19px] sm:rounded-[24px] opacity-40"
            style={{
              background: `linear-gradient(90deg, ${app.accentColor}26 0%, transparent 14%, transparent 86%, ${app.accentColor}26 100%)`,
            }}
          />
          {/* Top-left bright crystal rim specular */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[10%] top-[2px] h-[3px] rounded-full bg-white/90 blur-[0.3px]"
          />
        </>
      )}

      {/* Inner Crisp Card */}
      <div
        className="w-full h-full rounded-[14px] sm:rounded-[18px] overflow-hidden relative"
        style={{
          boxShadow: selected
            ? 'inset 0 1px 3px rgba(0,0,0,0.18), 0 1px 2px rgba(255,255,255,0.55)'
            : 'inset 0 1px 2px rgba(15,23,42,0.10), 0 0 0 1px rgba(255,255,255,0.7)',
        }}
      >
        <WiiUAppGlyph id={app.id} />

        {/* Subtle curved glass sheen across upper quarter of inner card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[32%]"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 100%)',
          }}
        />
      </div>

      {/* Selected bottom cyan lip label ("Başlat") */}
      {selected && bottomLipText && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[2px] flex items-center justify-center">
          <span className="text-[11px] sm:text-[13px] font-bold tracking-tight text-white drop-shadow-[0_1px_2px_rgba(0,70,120,0.65)] leading-none">
            {bottomLipText}
          </span>
        </div>
      )}
    </div>
  );
};
