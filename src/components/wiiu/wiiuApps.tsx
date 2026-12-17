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
    shirtColor: '#facc15',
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
    shirtColor: '#a855f7',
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
    shirtColor: '#ef4444',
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
    accentColor: '#06b6d4',
    shirtColor: '#0ea5e9',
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
    shirtColor: '#dc2626',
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

// Only the 5 CountTo Arcade games + YouTube appear in the 5x3 menu grid (rest are clean blank slots)
export const WIIU_GRID_APPS: WiiUAppMeta[] = WIIU_APPS.filter((a) => a.id !== 'browser');

export const WIIU_BROWSER_APP: WiiUAppMeta = WIIU_APPS.find((a) => a.id === 'browser')!;

export function getWiiUAppById(id: WiiUAppId): WiiUAppMeta {
  return WIIU_APPS.find((a) => a.id === id) || WIIU_APPS[0];
}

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
            background: 'linear-gradient(155deg, #10b981 0%, #059669 52%, #064e3b 100%)',
          }}
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 30% 20%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 60%)',
            }}
          />
          <svg viewBox="0 0 80 80" className="w-[74%] h-[74%] drop-shadow-[0_3px_5px_rgba(0,0,0,0.3)]">
            <rect x="34" y="8" width="12" height="7" rx="2.5" fill="#ffffff" />
            <circle cx="40" cy="44" r="24" fill="#ffffff" />
            <circle cx="40" cy="44" r="19.5" fill="#065f46" />
            <circle cx="40" cy="44" r="17" fill="#047857" />
            <path d="M40 44 L40 30" stroke="#a7f3d0" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M40 44 L51 50" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
            <circle cx="40" cy="44" r="3.5" fill="#ffffff" />
            <text
              x="40"
              y="60"
              textAnchor="middle"
              fill="#d1fae5"
              fontSize="7.5"
              fontWeight="800"
              fontFamily="sans-serif"
            >
              MS
            </text>
          </svg>
        </div>
      );

    case 'notehunt':
      return (
        <div
          className={`${className} relative flex items-center justify-center overflow-hidden`}
          style={{
            background: 'linear-gradient(155deg, #fde047 0%, #f59e0b 65%, #d97706 100%)',
          }}
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 28% 18%, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0) 58%)',
            }}
          />
          <svg viewBox="0 0 80 80" className="w-[74%] h-[74%] drop-shadow-[0_4px_6px_rgba(0,0,0,0.22)]">
            <rect
              x="17"
              y="18"
              width="42"
              height="44"
              rx="6"
              transform="rotate(-8 38 40)"
              fill="#fef9c3"
            />
            <rect
              x="22"
              y="19"
              width="42"
              height="44"
              rx="6"
              transform="rotate(5 43 41)"
              fill="#ffffff"
            />
            <rect
              x="22"
              y="19"
              width="42"
              height="10"
              rx="3"
              transform="rotate(5 43 41)"
              fill="#f97316"
            />
            <path d="M29 39 H52 M28 47 H46" stroke="#92400e" strokeWidth="3.2" strokeLinecap="round" />
            <polygon points="61,15 64,22 71,23 65,28 67,35 61,31 55,35 57,28 51,23 58,22" fill="#ef4444" stroke="#ffffff" strokeWidth="1.5" />
          </svg>
        </div>
      );

    case 'blindclock':
      return (
        <div
          className={`${className} relative flex items-center justify-center overflow-hidden`}
          style={{
            background: 'linear-gradient(155deg, #8b5cf6 0%, #5b21b6 62%, #2e1065 100%)',
          }}
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 28% 20%, rgba(255,255,255,0.36) 0%, rgba(255,255,255,0) 60%)',
            }}
          />
          <svg viewBox="0 0 80 80" className="w-[74%] h-[74%] drop-shadow-[0_4px_6px_rgba(0,0,0,0.35)]">
            <circle cx="40" cy="40" r="23" fill="rgba(255,255,255,0.16)" stroke="#ffffff" strokeWidth="3.5" />
            <path
              d="M17 40 C24 27, 56 27, 63 40 C56 53, 24 53, 17 40 Z"
              fill="#ffffff"
            />
            <circle cx="40" cy="40" r="8" fill="#4c1d95" />
            <line x1="20" y1="60" x2="60" y2="20" stroke="#c4b5fd" strokeWidth="5" strokeLinecap="round" />
            <line x1="20" y1="60" x2="60" y2="20" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'pulse':
      return (
        <div
          className={`${className} relative flex items-center justify-center overflow-hidden`}
          style={{
            background: 'linear-gradient(155deg, #fb7185 0%, #e11d48 56%, #881337 100%)',
          }}
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 28% 20%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 60%)',
            }}
          />
          <svg viewBox="0 0 80 80" className="w-[74%] h-[74%] drop-shadow-[0_3px_6px_rgba(0,0,0,0.32)]">
            <circle cx="40" cy="40" r="25" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="3.2" strokeDasharray="6 4" />
            <circle cx="40" cy="40" r="17" fill="none" stroke="#ffffff" strokeWidth="4.2" />
            <circle cx="40" cy="40" r="8" fill="#ffffff" />
            <circle cx="40" cy="40" r="3.5" fill="#e11d48" />
          </svg>
        </div>
      );

    case 'memory':
      return (
        <div
          className={`${className} relative flex items-center justify-center overflow-hidden`}
          style={{
            background: 'linear-gradient(155deg, #38bdf8 0%, #0284c7 58%, #0c4a6e 100%)',
          }}
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 28% 20%, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 60%)',
            }}
          />
          <svg viewBox="0 0 80 80" className="w-[72%] h-[72%] drop-shadow-[0_3px_6px_rgba(0,0,0,0.3)]">
            {[0, 1, 2].map((row) =>
              [0, 1, 2].map((col) => {
                const active = (row === 0 && col === 1) || (row === 1 && col === 2) || (row === 2 && col === 0);
                return (
                  <rect
                    key={`${row}-${col}`}
                    x={14 + col * 18.5}
                    y={14 + row * 18.5}
                    width="15"
                    height="15"
                    rx="3.8"
                    fill={active ? '#ffffff' : 'rgba(255,255,255,0.32)'}
                  />
                );
              })
            )}
          </svg>
        </div>
      );

    case 'youtube':
      // Classic Wii U crimson YouTube rounded square icon
      return (
        <div
          className={`${className} relative flex flex-col items-center justify-center overflow-hidden`}
          style={{
            background: 'linear-gradient(180deg, #df1e1e 0%, #ba1414 100%)',
          }}
        >
          <div
            className="absolute inset-x-0 top-0 h-[44%] pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 100%)',
            }}
          />
          <div className="flex items-center justify-center gap-[3px] px-1 select-none">
            <span
              className="text-white font-bold tracking-tight leading-none"
              style={{ fontSize: 'clamp(11px, 1.35vw, 17px)' }}
            >
              You
            </span>
            <span
              className="bg-white text-[#cc181e] font-extrabold tracking-tight leading-none px-1 py-[2px] rounded-[4px] shadow-xs"
              style={{ fontSize: 'clamp(10px, 1.28vw, 16px)' }}
            >
              Tube
            </span>
          </div>
        </div>
      );

    case 'browser':
      // Classic Wii U blue glossy globe browser icon
      return (
        <div
          className={`${className} relative flex items-center justify-center overflow-hidden bg-white`}
        >
          <svg viewBox="0 0 80 80" className="w-[88%] h-[88%] drop-shadow-[0_2px_4px_rgba(29,78,216,0.35)]">
            <defs>
              <linearGradient id="wiiuGlobeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="50%" stopColor="#1d4ed8" />
                <stop offset="100%" stopColor="#1e3a8a" />
              </linearGradient>
            </defs>
            <circle cx="40" cy="40" r="32" fill="url(#wiiuGlobeGrad)" />
            <ellipse cx="40" cy="40" rx="14.5" ry="31" fill="none" stroke="#ffffff" strokeWidth="3.2" />
            <line x1="40" y1="8.5" x2="40" y2="71.5" stroke="#ffffff" strokeWidth="3.2" />
            <line x1="9" y1="40" x2="71" y2="40" stroke="#ffffff" strokeWidth="3.2" />
            <path d="M13.5 25.5 H66.5" stroke="#ffffff" strokeWidth="2.8" fill="none" />
            <path d="M13.5 54.5 H66.5" stroke="#ffffff" strokeWidth="2.8" fill="none" />
            <circle cx="40" cy="40" r="31.2" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
          </svg>
        </div>
      );
  }
};

/**
 * Molded translucent glass Wii U bezel frame wrapping an icon
 */
export const WiiUGlassTile: React.FC<{
  app: WiiUAppMeta;
  sizeClass?: string;
  selected?: boolean;
}> = ({ app, sizeClass = 'w-full h-full', selected = false }) => {
  return (
    <div
      className={`${sizeClass} relative rounded-[20px] sm:rounded-[24px] p-[5px] sm:p-[6px] transition-transform duration-150`}
      style={{
        background: selected
          ? 'linear-gradient(180deg, #52d7ff 0%, #00a2e8 50%, #0077b6 100%)'
          : 'linear-gradient(160deg, rgba(255,255,255,0.95) 0%, rgba(216,222,230,0.85) 52%, rgba(240,244,248,0.92) 100%)',
        boxShadow: selected
          ? '0 10px 24px rgba(0, 162, 232, 0.42), inset 0 1.5px 2px rgba(255,255,255,0.85)'
          : '0 8px 18px rgba(15, 23, 42, 0.14), 0 2px 4px rgba(15, 23, 42, 0.08), inset 0 1.5px 1.5px rgba(255,255,255,0.95), inset 0 -1.5px 2px rgba(148,163,184,0.35)',
      }}
    >
      <div className="w-full h-full rounded-[15px] sm:rounded-[18px] overflow-hidden relative shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)]">
        <WiiUAppGlyph id={app.id} />
      </div>
    </div>
  );
};
