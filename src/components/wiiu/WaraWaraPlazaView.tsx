import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { WIIU_APPS, WiiUAppId, WiiUAppMeta, WiiUGlassTile, WiiUAppGlyph } from './wiiuApps';
import { playWiiUSfx } from './WiiUAudioPlayer';

interface WaraWaraPlazaViewProps {
  onLaunchApp: (appId: WiiUAppId) => void;
}

interface PlazaClusterSlot {
  appId: WiiUAppId;
  xPct: number;
  yPct: number;
  scale: number;
  bobDelay: number;
  crowdOffsets: Array<{
    dx: number;
    dy: number;
    shirt: string;
    hair: string;
    skin: string;
    walkPhase: number;
  }>;
}

const PLAZA_CLUSTERS: PlazaClusterSlot[] = [
  {
    appId: 'precision',
    xPct: 19,
    yPct: 24,
    scale: 1,
    bobDelay: 0,
    crowdOffsets: [
      { dx: -24, dy: 56, shirt: '#eab308', hair: '#451a03', skin: '#f5cfa0', walkPhase: 0.1 },
      { dx: 0, dy: 62, shirt: '#16a34a', hair: '#1c1917', skin: '#fbdcc4', walkPhase: 0.7 },
      { dx: 24, dy: 54, shirt: '#facc15', hair: '#92400e', skin: '#e6b89c', walkPhase: 1.4 },
      { dx: -12, dy: 72, shirt: '#22c55e', hair: '#292524', skin: '#f5cfa0', walkPhase: 2.1 },
      { dx: 15, dy: 70, shirt: '#eab308', hair: '#78350f', skin: '#d49a6a', walkPhase: 2.6 },
    ],
  },
  {
    appId: 'notehunt',
    xPct: 41,
    yPct: 18,
    scale: 0.96,
    bobDelay: 0.4,
    crowdOffsets: [
      { dx: -20, dy: 54, shirt: '#f97316', hair: '#1c1917', skin: '#f5cfa0', walkPhase: 0.3 },
      { dx: 5, dy: 60, shirt: '#f59e0b', hair: '#713f12', skin: '#fbdcc4', walkPhase: 1.1 },
      { dx: 26, dy: 55, shirt: '#fb923c', hair: '#27272a', skin: '#c68642', walkPhase: 1.9 },
      { dx: -6, dy: 70, shirt: '#facc15', hair: '#451a03', skin: '#f5cfa0', walkPhase: 2.4 },
    ],
  },
  {
    appId: 'blindclock',
    xPct: 62,
    yPct: 20,
    scale: 0.96,
    bobDelay: 0.9,
    crowdOffsets: [
      { dx: -22, dy: 56, shirt: '#8b5cf6', hair: '#0f172a', skin: '#fbdcc4', walkPhase: 0.5 },
      { dx: 3, dy: 62, shirt: '#6366f1', hair: '#78350f', skin: '#f5cfa0', walkPhase: 1.3 },
      { dx: 24, dy: 55, shirt: '#a855f7', hair: '#451a03', skin: '#e6b89c', walkPhase: 2.0 },
    ],
  },
  {
    appId: 'youtube',
    xPct: 83,
    yPct: 25,
    scale: 1,
    bobDelay: 0.2,
    crowdOffsets: [
      { dx: -24, dy: 58, shirt: '#ef4444', hair: '#18181b', skin: '#f5cfa0', walkPhase: 0.2 },
      { dx: -2, dy: 65, shirt: '#dc2626', hair: '#713f12', skin: '#fbdcc4', walkPhase: 0.9 },
      { dx: 21, dy: 58, shirt: '#f87171', hair: '#27272a', skin: '#8d5524', walkPhase: 1.7 },
      { dx: 10, dy: 74, shirt: '#ef4444', hair: '#92400e', skin: '#f5cfa0', walkPhase: 2.5 },
    ],
  },
  {
    appId: 'pulse',
    xPct: 16,
    yPct: 60,
    scale: 1.08,
    bobDelay: 0.65,
    crowdOffsets: [
      { dx: -26, dy: 62, shirt: '#ec4899', hair: '#451a03', skin: '#fbdcc4', walkPhase: 0.4 },
      { dx: 2, dy: 68, shirt: '#f43f5e', hair: '#18181b', skin: '#f5cfa0', walkPhase: 1.2 },
      { dx: 25, dy: 60, shirt: '#fb7185', hair: '#78350f', skin: '#d49a6a', walkPhase: 2.0 },
      { dx: -10, dy: 78, shirt: '#22c55e', hair: '#27272a', skin: '#fbdcc4', walkPhase: 2.8 },
    ],
  },
  {
    appId: 'browser',
    xPct: 58,
    yPct: 67,
    scale: 1.1,
    bobDelay: 0.35,
    crowdOffsets: [
      { dx: -28, dy: 60, shirt: '#3b82f6', hair: '#1c1917', skin: '#f5cfa0', walkPhase: 0.6 },
      { dx: -4, dy: 68, shirt: '#2563eb', hair: '#713f12', skin: '#fbdcc4', walkPhase: 1.5 },
      { dx: 23, dy: 62, shirt: '#0ea5e9', hair: '#451a03', skin: '#e6b89c', walkPhase: 2.2 },
      { dx: 8, dy: 78, shirt: '#1d4ed8', hair: '#0f172a', skin: '#c68642', walkPhase: 2.9 },
    ],
  },
  {
    appId: 'memory',
    xPct: 81,
    yPct: 58,
    scale: 1.05,
    bobDelay: 1.05,
    crowdOffsets: [
      { dx: -22, dy: 60, shirt: '#06b6d4', hair: '#27272a', skin: '#fbdcc4', walkPhase: 0.2 },
      { dx: 4, dy: 66, shirt: '#0ea5e9', hair: '#78350f', skin: '#f5cfa0', walkPhase: 1.0 },
      { dx: 24, dy: 58, shirt: '#38bdf8', hair: '#18181b', skin: '#8d5524', walkPhase: 1.8 },
    ],
  },
];

interface PlazaBubbleItem {
  speaker: string;
  appId: WiiUAppId;
  text: string;
  xPct: number;
  yPct: number;
}

const PLAZA_BUBBLES: PlazaBubbleItem[] = [
  {
    speaker: 'Emre K.',
    appId: 'precision',
    text: 'Şu an oynuyor: Milisaniye Avcısı',
    xPct: 48,
    yPct: 37,
  },
  {
    speaker: 'Zeynep',
    appId: 'notehunt',
    text: 'Altın notu yakalayınca +2sn veriyor!',
    xPct: 38,
    yPct: 44,
  },
  {
    speaker: 'CountTo',
    appId: 'blindclock',
    text: 'Bugün hangisini oynasam?',
    xPct: 28,
    yPct: 72,
  },
  {
    speaker: 'Mert',
    appId: 'youtube',
    text: 'YouTube açtım, klip izliyorum',
    xPct: 70,
    yPct: 42,
  },
  {
    speaker: 'Deniz',
    appId: 'browser',
    text: 'Tarayıcıdan internete girdim!',
    xPct: 55,
    yPct: 50,
  },
];

const MiniMiiPerson: React.FC<{
  shirt: string;
  hair: string;
  skin: string;
  walkPhase: number;
  size?: number;
}> = ({ shirt, hair, skin, walkPhase, size = 28 }) => {
  return (
    <motion.div
      animate={{
        y: [0, -2.5, 0],
        rotate: [-1.5, 1.5, -1.5],
      }}
      transition={{
        duration: 1.5 + (walkPhase % 0.8),
        repeat: Infinity,
        delay: walkPhase * 0.4,
        ease: 'easeInOut',
      }}
      style={{ width: size, height: size * 1.45 }}
      className="pointer-events-none select-none drop-shadow-[0_3px_3px_rgba(0,0,0,0.22)]"
    >
      <svg viewBox="0 0 32 46" className="w-full h-full overflow-visible">
        {/* Floor oval shadow */}
        <ellipse cx="16" cy="44" rx="9" ry="2.6" fill="rgba(15,23,42,0.16)" />
        {/* Legs */}
        <rect x="11.5" y="32" width="3.8" height="10" rx="1.8" fill="#1e293b" />
        <rect x="16.7" y="32" width="3.8" height="10" rx="1.8" fill="#1e293b" />
        {/* Torso */}
        <path
          d="M9 21 C9 18, 23 18, 23 21 L24.5 33 C24.5 34.5, 7.5 34.5, 7.5 33 Z"
          fill={shirt}
        />
        {/* Arms */}
        <circle cx="8" cy="24" r="2.2" fill={skin} />
        <circle cx="24" cy="24" r="2.2" fill={skin} />
        {/* Head */}
        <circle cx="16" cy="11.5" r="7.5" fill={skin} />
        {/* Hair cap */}
        <path
          d="M8.5 10.5 C8.5 4.2, 23.5 4.2, 23.5 10.5 C21.5 7.2, 10.5 7.2, 8.5 10.5 Z"
          fill={hair}
        />
        {/* Eyes & Smile */}
        <circle cx="13.2" cy="11.8" r="1.05" fill="#18181b" />
        <circle cx="18.8" cy="11.8" r="1.05" fill="#18181b" />
        <path
          d="M13.8 14.8 Q16 16.5 18.2 14.8"
          fill="none"
          stroke="#451a03"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </svg>
    </motion.div>
  );
};

export const WaraWaraPlazaView: React.FC<WaraWaraPlazaViewProps> = ({ onLaunchApp }) => {
  const [hoveredId, setHoveredId] = useState<WiiUAppId | null>(null);
  const [bubbleIndex, setBubbleIndex] = useState<number>(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setBubbleIndex((prev) => (prev + 1) % PLAZA_BUBBLES.length);
    }, 4400);
    return () => window.clearInterval(interval);
  }, []);

  const appMap = useMemo(() => {
    const map = new Map<WiiUAppId, WiiUAppMeta>();
    WIIU_APPS.forEach((a) => map.set(a.id, a));
    return map;
  }, []);

  const activeBubble = PLAZA_BUBBLES[bubbleIndex];
  const secondaryBubble = PLAZA_BUBBLES[(bubbleIndex + 2) % PLAZA_BUBBLES.length];

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#eef1f5]">
      {/* Luminous Pearlescent Sky Mist at Horizon */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[36%] z-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, #ffffff 0%, #f6f8fa 55%, rgba(235,240,245,0) 100%)',
        }}
      />

      {/* Perspective Glossy Diagonal Mosaic Plaza Floor */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          perspective: '640px',
        }}
      >
        <div
          className="absolute -inset-x-[30%] top-[10%] bottom-[-25%]"
          style={{
            transform: 'rotateX(52deg)',
            transformOrigin: '50% 0%',
            backgroundColor: '#e6eaef',
            backgroundImage: `
              radial-gradient(circle at 50% 10%, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.2) 55%, rgba(215,222,230,0.45) 100%),
              repeating-linear-gradient(45deg, rgba(255,255,255,0.68) 0px, rgba(255,255,255,0.68) 16px, rgba(214,220,228,0.48) 16px, rgba(214,220,228,0.48) 19px),
              repeating-linear-gradient(-45deg, rgba(255,255,255,0.55) 0px, rgba(255,255,255,0.55) 16px, rgba(208,215,224,0.45) 16px, rgba(208,215,224,0.45) 19px)
            `,
          }}
        />
      </div>

      {/* Top Horizon Glow Blend */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[28%] pointer-events-none z-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.72) 55%, rgba(255,255,255,0) 100%)',
        }}
      />

      {/* Roaming Background Plaza Visitors */}
      <div className="absolute inset-0 pointer-events-none z-10">
        {[
          { x: 10, y: 38, shirt: '#38bdf8', hair: '#451a03', skin: '#f5cfa0', phase: 0.2 },
          { x: 31, y: 35, shirt: '#10b981', hair: '#18181b', skin: '#fbdcc4', phase: 1.1 },
          { x: 48, y: 44, shirt: '#2563eb', hair: '#78350f', skin: '#f5cfa0', phase: 0.6 },
          { x: 52, y: 45, shirt: '#dc2626', hair: '#0f172a', skin: '#e6b89c', phase: 1.6 },
          { x: 74, y: 44, shirt: '#a855f7', hair: '#27272a', skin: '#fbdcc4', phase: 2.1 },
          { x: 91, y: 47, shirt: '#22c55e', hair: '#713f12', skin: '#d49a6a', phase: 0.9 },
          { x: 35, y: 80, shirt: '#f59e0b', hair: '#451a03', skin: '#fbdcc4', phase: 1.4 },
          { x: 45, y: 84, shirt: '#ec4899', hair: '#18181b', skin: '#f5cfa0', phase: 2.5 },
        ].map((p, idx) => (
          <div
            key={idx}
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2"
          >
            <MiniMiiPerson
              shirt={p.shirt}
              hair={p.hair}
              skin={p.skin}
              walkPhase={p.phase}
              size={22}
            />
          </div>
        ))}
      </div>

      {/* Floating Wii U Icons + Crowd Clusters */}
      <div className="absolute inset-0 z-20">
        {PLAZA_CLUSTERS.map((cluster) => {
          const app = appMap.get(cluster.appId);
          if (!app) return null;
          const isHovered = hoveredId === cluster.appId;

          return (
            <div
              key={cluster.appId}
              style={{
                left: `${cluster.xPct}%`,
                top: `${cluster.yPct}%`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
            >
              {/* Crowd standing underneath the floating tile */}
              <div className="pointer-events-none relative w-0 h-0">
                {cluster.crowdOffsets.map((person, i) => (
                  <div
                    key={i}
                    style={{
                      transform: `translate(${person.dx}px, ${person.dy}px)`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                  >
                    <MiniMiiPerson
                      shirt={person.shirt}
                      hair={person.hair}
                      skin={person.skin}
                      walkPhase={person.walkPhase}
                      size={cluster.yPct > 50 ? 27 : 21}
                    />
                  </div>
                ))}
              </div>

              {/* Elliptical Floor Shadow underneath floating tile */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-7 w-16 sm:w-20 h-3 rounded-full bg-slate-900/18 blur-[3px]"
              />

              {/* Floating Glossy Wii U Icon Button */}
              <motion.button
                type="button"
                onClick={() => {
                  playWiiUSfx('select');
                  onLaunchApp(app.id);
                }}
                onMouseEnter={() => {
                  setHoveredId(app.id);
                  playWiiUSfx('hover');
                }}
                onMouseLeave={() => setHoveredId((prev) => (prev === app.id ? null : prev))}
                animate={{
                  y: [0, -5, 0],
                  scale: isHovered ? cluster.scale * 1.12 : cluster.scale,
                }}
                transition={{
                  y: {
                    duration: 3.4,
                    repeat: Infinity,
                    delay: cluster.bobDelay,
                    ease: 'easeInOut',
                  },
                  scale: { duration: 0.14, ease: [0.16, 1, 0.3, 1] },
                }}
                className="relative w-16 h-16 sm:w-24 sm:h-24 md:w-28 md:h-28 cursor-pointer focus-visible:outline-none group"
                aria-label={`${app.title} uygulamasını aç`}
              >
                <WiiUGlassTile app={app} selected={isHovered} />

                {/* Hover Title Balloon */}
                <AnimatePresence>
                  {isHovered && (
                    <motion.div
                      initial={{ opacity: 0, y: 4, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.94 }}
                      transition={{ duration: 0.14 }}
                      className="pointer-events-none absolute left-1/2 -translate-x-1/2 -bottom-11 z-40 whitespace-nowrap bg-white/96 text-slate-800 text-xs sm:text-sm font-semibold px-3.5 py-1.5 rounded-xl shadow-[0_8px_20px_rgba(15,23,42,0.18)] border border-slate-200/80"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white rotate-45 border-l border-t border-slate-200/80"
                      />
                      <span className="relative z-10">{app.title}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            </div>
          );
        })}
      </div>

      {/* Authentic Wii U Plaza Speech Bubbles (Top Name Tab + App Thumbnail + Text) */}
      <div className="absolute inset-0 pointer-events-none z-30">
        <AnimatePresence mode="wait">
          <motion.div
            key={`bubble-a-${bubbleIndex}`}
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.28 }}
            style={{
              left: `${activeBubble.xPct}%`,
              top: `${activeBubble.yPct}%`,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 hidden sm:block"
          >
            <div className="relative bg-white/96 rounded-2xl px-3.5 py-2.5 shadow-[0_12px_28px_rgba(15,23,42,0.16)] border border-slate-200/70 flex items-center gap-2.5 min-w-[215px]">
              {/* Dark grey speaker name tag perched on top-left */}
              <div className="absolute -top-3.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#4a4e54] text-white text-[10px] font-bold shadow-xs">
                {activeBubble.speaker}
              </div>

              <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0 shadow-xs border border-black/10">
                <WiiUAppGlyph id={activeBubble.appId} />
              </div>
              <div className="text-xs font-medium text-slate-700 leading-snug max-w-[160px]">
                {activeBubble.text}
              </div>

              {/* Downward speech triangle */}
              <div
                aria-hidden="true"
                className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white rotate-45 border-r border-b border-slate-200/70"
              />
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Secondary Bottom-Left Plaza Thought Bubble (like "What should I play today?" in screenshot 2) */}
        <motion.div
          key={`bubble-b-${bubbleIndex}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.15 }}
          className="absolute bottom-14 left-5 sm:bottom-16 sm:left-8"
        >
          <div className="relative bg-white/95 rounded-2xl px-3 py-2 shadow-[0_10px_24px_rgba(15,23,42,0.14)] border border-slate-200/70 flex items-center gap-2">
            <div className="absolute -top-3.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#4a4e54] text-white text-[10px] font-bold shadow-xs">
              {secondaryBubble.speaker}
            </div>
            <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0 border border-black/10">
              <WiiUAppGlyph id={secondaryBubble.appId} />
            </div>
            <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
              {secondaryBubble.text}
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
