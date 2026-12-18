import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { WIIU_APPS, WiiUAppId, WiiUAppMeta, WiiUGlassTile, WiiUAppGlyph } from './wiiuApps';
import { playWiiUSfx } from './WiiUAudioPlayer';

interface WaraWaraPlazaViewProps {
  onLaunchApp: (appId: WiiUAppId) => void;
}

interface PlazaIconLayout {
  appId: WiiUAppId;
  xPct: number;
  yPct: number;
  groundYPct: number;
  scale: number;
  bobDelay: number;
  crowdColors: string[];
  crowdCount: number;
}

// Arranged cleanly like the real Wii U WaraWara Plaza perspective field
const PLAZA_ICONS: PlazaIconLayout[] = [
  {
    appId: 'precision',
    xPct: 18,
    yPct: 24,
    groundYPct: 38,
    scale: 0.94,
    bobDelay: 0.0,
    crowdColors: ['#eab308', '#22c55e', '#facc15', '#16a34a'],
    crowdCount: 10,
  },
  {
    appId: 'notehunt',
    xPct: 40,
    yPct: 18,
    groundYPct: 32,
    scale: 0.90,
    bobDelay: 0.45,
    crowdColors: ['#38bdf8', '#0284c7', '#f59e0b', '#fb923c'],
    crowdCount: 9,
  },
  {
    appId: 'blindclock',
    xPct: 62,
    yPct: 19,
    groundYPct: 33,
    scale: 0.90,
    bobDelay: 0.9,
    crowdColors: ['#f97316', '#8b5cf6', '#a855f7', '#fb923c'],
    crowdCount: 9,
  },
  {
    appId: 'youtube',
    xPct: 83,
    yPct: 25,
    groundYPct: 39,
    scale: 0.95,
    bobDelay: 0.25,
    crowdColors: ['#ef4444', '#dc2626', '#ffffff', '#f87171'],
    crowdCount: 9,
  },
  {
    appId: 'pulse',
    xPct: 16,
    yPct: 62,
    groundYPct: 79,
    scale: 1.08,
    bobDelay: 0.65,
    crowdColors: ['#22c55e', '#16a34a', '#ec4899', '#f43f5e'],
    crowdCount: 11,
  },
  {
    appId: 'browser',
    xPct: 58,
    yPct: 69,
    groundYPct: 86,
    scale: 1.10,
    bobDelay: 0.35,
    crowdColors: ['#2563eb', '#3b82f6', '#0ea5e9', '#1d4ed8'],
    crowdCount: 10,
  },
  {
    appId: 'memory',
    xPct: 82,
    yPct: 61,
    groundYPct: 78,
    scale: 1.05,
    bobDelay: 1.1,
    crowdColors: ['#ec4899', '#06b6d4', '#38bdf8', '#22c55e'],
    crowdCount: 10,
  },
];

type HairStyle = 'spiky' | 'bob' | 'parted' | 'bangs' | 'round' | 'ponytail';

interface MiiActor {
  id: number;
  baseX: number; // normalized 0..1
  baseY: number; // normalized 0..1
  walkRadiusX: number;
  walkRadiusY: number;
  speed: number;
  phase: number;
  skin: string;
  hairColor: string;
  hairStyle: HairStyle;
  shirt: string;
  pants: string;
  glasses: boolean;
  isRoamer: boolean;
  waveOffset: number;
}

const SKIN_TONES = ['#fbdcc4', '#f5cfa0', '#e6b89c', '#d49a6a', '#8d5524'];
const HAIR_COLORS = ['#18181b', '#3f2314', '#78350f', '#92400e', '#ca8a04', '#6b7280'];
const HAIR_STYLES: HairStyle[] = ['spiky', 'bob', 'parted', 'bangs', 'round', 'ponytail'];
const PANTS_COLORS = ['#1e293b', '#334155', '#374151', '#1e3a8a', '#4b5563'];

function buildPlazaActors(): MiiActor[] {
  const actors: MiiActor[] = [];
  let idCounter = 1;

  // Deterministic pseudo-random helper so initial Plaza always looks hand-curated & stable
  const rand = (seed: number) => {
    const x = Math.sin(seed * 91.345 + 17.13) * 43758.5453;
    return x - Math.floor(x);
  };

  // Clustered crowd beneath each floating icon
  PLAZA_ICONS.forEach((icon, cIdx) => {
    const cx = icon.xPct / 100;
    const cy = icon.groundYPct / 100;

    for (let i = 0; i < icon.crowdCount; i++) {
      const seed = cIdx * 100 + i * 7 + 3;
      const angle = (i / icon.crowdCount) * Math.PI * 2 + rand(seed) * 0.5;
      const radiusX = (0.022 + rand(seed + 1) * 0.038) * (0.9 + cy * 0.35);
      const radiusY = (0.012 + rand(seed + 2) * 0.024) * (0.85 + cy * 0.3);

      actors.push({
        id: idCounter++,
        baseX: Math.min(0.96, Math.max(0.04, cx + Math.cos(angle) * radiusX)),
        baseY: Math.min(0.94, Math.max(0.24, cy + Math.sin(angle) * radiusY)),
        walkRadiusX: 0.004 + rand(seed + 3) * 0.007,
        walkRadiusY: 0.002 + rand(seed + 4) * 0.004,
        speed: 0.55 + rand(seed + 5) * 0.65,
        phase: rand(seed + 6) * Math.PI * 2,
        skin: SKIN_TONES[Math.floor(rand(seed + 7) * SKIN_TONES.length)],
        hairColor: HAIR_COLORS[Math.floor(rand(seed + 8) * HAIR_COLORS.length)],
        hairStyle: HAIR_STYLES[Math.floor(rand(seed + 9) * HAIR_STYLES.length)],
        shirt: icon.crowdColors[i % icon.crowdColors.length],
        pants: PANTS_COLORS[i % PANTS_COLORS.length],
        glasses: rand(seed + 10) > 0.82,
        isRoamer: false,
        waveOffset: rand(seed + 11) * 10,
      });
    }
  });

  // Roaming center-floor Plaza visitors (like Luis U & friends in the center)
  const roamAnchors = [
    { x: 0.48, y: 0.49, shirt: '#1d4ed8' },
    { x: 0.52, y: 0.51, shirt: '#dc2626' },
    { x: 0.45, y: 0.53, shirt: '#2563eb' },
    { x: 0.32, y: 0.44, shirt: '#10b981' },
    { x: 0.69, y: 0.48, shirt: '#f59e0b' },
    { x: 0.74, y: 0.46, shirt: '#8b5cf6' },
    { x: 0.36, y: 0.78, shirt: '#f97316' },
    { x: 0.43, y: 0.84, shirt: '#0ea5e9' },
    { x: 0.11, y: 0.42, shirt: '#64748b' },
    { x: 0.91, y: 0.47, shirt: '#22c55e' },
    { x: 0.28, y: 0.29, shirt: '#f43f5e' },
    { x: 0.54, y: 0.27, shirt: '#e11d48' },
  ];

  roamAnchors.forEach((r, idx) => {
    const seed = 900 + idx * 13;
    actors.push({
      id: idCounter++,
      baseX: r.x,
      baseY: r.y,
      walkRadiusX: 0.015 + rand(seed + 1) * 0.025,
      walkRadiusY: 0.006 + rand(seed + 2) * 0.012,
      speed: 0.4 + rand(seed + 3) * 0.45,
      phase: rand(seed + 4) * Math.PI * 2,
      skin: SKIN_TONES[Math.floor(rand(seed + 5) * SKIN_TONES.length)],
      hairColor: HAIR_COLORS[Math.floor(rand(seed + 6) * HAIR_COLORS.length)],
      hairStyle: HAIR_STYLES[Math.floor(rand(seed + 7) * HAIR_STYLES.length)],
      shirt: r.shirt,
      pants: PANTS_COLORS[idx % PANTS_COLORS.length],
      glasses: rand(seed + 8) > 0.78,
      isRoamer: true,
      waveOffset: rand(seed + 9) * 10,
    });
  });

  return actors;
}

interface PlazaBubbleSpec {
  speaker: string;
  appId: WiiUAppId;
  text: string;
  xPct: number;
  yPct: number;
}

const CENTER_BUBBLES: PlazaBubbleSpec[] = [
  {
    speaker: 'Emre K.',
    appId: 'precision',
    text: 'Şu an oynuyor:\nMilisaniye Avcısı',
    xPct: 49,
    yPct: 42,
  },
  {
    speaker: 'Zeynep',
    appId: 'notehunt',
    text: 'Altın notu yakalayınca +2sn veriyor!',
    xPct: 41,
    yPct: 40,
  },
  {
    speaker: 'Mert',
    appId: 'youtube',
    text: 'YouTube açtım, klip izliyorum',
    xPct: 71,
    yPct: 42,
  },
  {
    speaker: 'Deniz',
    appId: 'browser',
    text: 'Tarayıcıdan her siteye giriyor!',
    xPct: 57,
    yPct: 54,
  },
  {
    speaker: 'Kaan',
    appId: 'memory',
    text: 'Zaman Matrisi rekorumu kırdım :D',
    xPct: 76,
    yPct: 52,
  },
];

const SECONDARY_BUBBLES: Array<{ speaker: string; appId: WiiUAppId; text: string }> = [
  { speaker: 'CountTo', appId: 'blindclock', text: 'Bugün hangisini oynasam?' },
  { speaker: 'CountTo', appId: 'pulse', text: 'Ritim Nabzı tam senkron istiyor!' },
  { speaker: 'CountTo', appId: 'precision', text: '±5 ms altında durdurabilir misin?' },
];

/**
 * Renders the authentic Wii U perspective pearlescent floor with recessed concave dimples
 * and luminous horizon mist into an offscreen buffer for 60fps zero-lag rendering.
 */
function renderDimpleFloorBackdrop(width: number, height: number): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  // Base bright silver-pearl sky-to-floor gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0.0, '#ffffff');
  bgGrad.addColorStop(0.18, '#f8fafc');
  bgGrad.addColorStop(0.45, '#e8edf2');
  bgGrad.addColorStop(1.0, '#d8dfe7');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Horizon perspective parameters
  const horizonY = height * 0.08;
  const centerX = width * 0.5;

  // Perspective rows of concave pearlescent dimples (exact look of image_1461b9c8 & image_f40cb1fb)
  const rows = 44;
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1);
    const depth = Math.pow(t, 1.82); // Non-linear perspective spacing
    const y = horizonY + depth * (height * 1.06 - horizonY);
    if (y < height * 0.12) continue;

    // Fade dimples gently into bright white horizon fog
    const alpha = Math.min(1, Math.max(0, (depth - 0.04) * 2.2));
    if (alpha <= 0.01) continue;

    const colSpacing = 12 + depth * 52;
    const rx = 3.2 + depth * 12.5;
    const ry = rx * (0.34 + depth * 0.22);

    const rowShift = r % 2 === 0 ? 0 : colSpacing * 0.5;
    const colsHalf = Math.ceil((width * 0.72) / colSpacing);

    for (let c = -colsHalf; c <= colsHalf; c++) {
      const x = centerX + c * colSpacing + rowShift;
      if (x < -rx || x > width + rx) continue;

      // Subtle elliptical concave dimple shadow (top darker recessed edge, bottom soft gleam)
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);

      const dimpleGrad = ctx.createLinearGradient(x, y - ry, x, y + ry);
      dimpleGrad.addColorStop(0, `rgba(170, 180, 194, ${0.44 * alpha})`);
      dimpleGrad.addColorStop(0.55, `rgba(218, 224, 232, ${0.26 * alpha})`);
      dimpleGrad.addColorStop(1, `rgba(255, 255, 255, ${0.65 * alpha})`);
      ctx.fillStyle = dimpleGrad;
      ctx.fill();
      ctx.restore();
    }
  }

  // Luminous radial sunlit center glow + bright top mist veil
  const sunMist = ctx.createRadialGradient(
    centerX,
    height * 0.22,
    width * 0.05,
    centerX,
    height * 0.42,
    width * 0.75
  );
  sunMist.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
  sunMist.addColorStop(0.55, 'rgba(255, 255, 255, 0.16)');
  sunMist.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sunMist;
  ctx.fillRect(0, 0, width, height);

  const horizonFog = ctx.createLinearGradient(0, 0, 0, height * 0.34);
  horizonFog.addColorStop(0, 'rgba(255, 255, 255, 1)');
  horizonFog.addColorStop(0.55, 'rgba(255, 255, 255, 0.85)');
  horizonFog.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = horizonFog;
  ctx.fillRect(0, 0, width, height * 0.34);

  return off;
}

/**
 * Draws a single 3D-shaded animated Mii character onto the 2.5D Plaza Canvas
 */
function drawMiiCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  actor: MiiActor,
  timeSec: number,
  walkSpeedFactor: number
) {
  const stepWave = Math.sin(timeSec * (actor.isRoamer ? 5.2 : 3.2) + actor.phase);
  const bobY = Math.abs(stepWave) * 1.8 * walkSpeedFactor;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft floor contact shadow
  ctx.beginPath();
  ctx.ellipse(0, 0, 9.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(71, 85, 105, 0.24)';
  ctx.fill();

  ctx.translate(0, -bobY);

  // Legs with gentle stride
  const leftLegY = stepWave * 1.6 * walkSpeedFactor;
  const rightLegY = -stepWave * 1.6 * walkSpeedFactor;

  ctx.fillStyle = actor.pants;
  ctx.beginPath();
  ctx.roundRect(-5.2, -13 + leftLegY * 0.4, 4.2, 11.5, 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(1.0, -13 + rightLegY * 0.4, 4.2, 11.5, 2);
  ctx.fill();

  // Shoes
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(-3.1, -1 + leftLegY * 0.4, 2.7, 1.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(3.1, -1 + rightLegY * 0.4, 2.7, 1.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Arms (occasional friendly little wave!)
  const armWave = Math.sin(timeSec * 2.1 + actor.waveOffset);
  const rightArmRaised = !actor.isRoamer && armWave > 0.72;

  ctx.fillStyle = actor.shirt;
  // Left arm
  ctx.save();
  ctx.translate(-7.5, -24);
  ctx.rotate(0.18 + stepWave * 0.14);
  ctx.beginPath();
  ctx.roundRect(-2.2, 0, 4.2, 10.5, 2);
  ctx.fill();
  ctx.fillStyle = actor.skin;
  ctx.beginPath();
  ctx.arc(0, 11, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Right arm
  ctx.save();
  ctx.translate(7.5, -24);
  ctx.rotate(rightArmRaised ? -2.2 + Math.sin(timeSec * 9) * 0.2 : -0.18 - stepWave * 0.14);
  ctx.fillStyle = actor.shirt;
  ctx.beginPath();
  ctx.roundRect(-2.0, 0, 4.2, 10.5, 2);
  ctx.fill();
  ctx.fillStyle = actor.skin;
  ctx.beginPath();
  ctx.arc(0, 11, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Shaded Torso Shirt
  const shirtGrad = ctx.createLinearGradient(-8, -26, 8, -12);
  shirtGrad.addColorStop(0, actor.shirt);
  shirtGrad.addColorStop(1, '#00000028');
  ctx.fillStyle = actor.shirt;
  ctx.beginPath();
  ctx.moveTo(-7.2, -25.5);
  ctx.quadraticCurveTo(0, -27.5, 7.2, -25.5);
  ctx.lineTo(8.5, -12.5);
  ctx.quadraticCurveTo(0, -11, -8.5, -12.5);
  ctx.closePath();
  ctx.fill();

  // Subtle torso 3D highlight
  const torsoSheen = ctx.createRadialGradient(-3, -23, 1, 0, -19, 10);
  torsoSheen.addColorStop(0, 'rgba(255,255,255,0.28)');
  torsoSheen.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = torsoSheen;
  ctx.fill();

  // Neck shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, -26.5, 3.6, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3D-Shaded Spherical Mii Head
  const headY = -36;
  const headR = 9.5;

  // Back ponytail if applicable
  if (actor.hairStyle === 'ponytail') {
    ctx.fillStyle = actor.hairColor;
    ctx.beginPath();
    ctx.ellipse(7.5, headY - 1, 4, 6.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ears
  ctx.fillStyle = actor.skin;
  ctx.beginPath();
  ctx.arc(-headR + 0.5, headY + 1, 2.2, 0, Math.PI * 2);
  ctx.arc(headR - 0.5, headY + 1, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Face sphere
  ctx.beginPath();
  ctx.arc(0, headY, headR, 0, Math.PI * 2);
  ctx.fillStyle = actor.skin;
  ctx.fill();

  // 3D lighting on face
  const faceShade = ctx.createRadialGradient(-3.5, headY - 4, 1.5, 0, headY, headR);
  faceShade.addColorStop(0, 'rgba(255,255,255,0.34)');
  faceShade.addColorStop(0.65, 'rgba(255,255,255,0)');
  faceShade.addColorStop(1, 'rgba(60,25,10,0.22)');
  ctx.fillStyle = faceShade;
  ctx.fill();

  // Eyes & eyebrows & smile
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.ellipse(-3.2, headY + 0.5, 1.15, 1.45, 0, 0, Math.PI * 2);
  ctx.ellipse(3.2, headY + 0.5, 1.15, 1.45, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny eye glints
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-3.6, headY - 0.3, 0.7, 0.7);
  ctx.fillRect(2.8, headY - 0.3, 0.7, 0.7);

  // Glasses
  if (actor.glasses) {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(-5.6, headY - 1.3, 4.4, 3.4);
    ctx.strokeRect(1.2, headY - 1.3, 4.4, 3.4);
    ctx.beginPath();
    ctx.moveTo(-1.2, headY + 0.3);
    ctx.lineTo(1.2, headY + 0.3);
    ctx.stroke();
  }

  // Smile
  ctx.strokeStyle = '#6b2d14';
  ctx.lineWidth = 1.05;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2.3, headY + 4.3);
  ctx.quadraticCurveTo(0, headY + 6.1, 2.3, headY + 4.3);
  ctx.stroke();

  // Varied Hairstyles
  ctx.fillStyle = actor.hairColor;
  ctx.beginPath();
  if (actor.hairStyle === 'bob') {
    ctx.arc(0, headY - 2, headR + 1.1, Math.PI * 0.92, Math.PI * 2.08);
    ctx.lineTo(headR + 1.2, headY + 6);
    ctx.lineTo(headR - 2.5, headY + 4);
    ctx.quadraticCurveTo(0, headY - 4.5, -headR + 2.5, headY + 4);
    ctx.lineTo(-headR - 1.2, headY + 6);
    ctx.closePath();
  } else if (actor.hairStyle === 'spiky') {
    ctx.arc(0, headY - 1.5, headR + 0.6, Math.PI * 1.05, Math.PI * 1.95);
    ctx.lineTo(7, headY - 4.5);
    ctx.lineTo(3, headY - 7.5);
    ctx.lineTo(0, headY - 4);
    ctx.lineTo(-4, headY - 7.2);
    ctx.lineTo(-7.5, headY - 4.2);
    ctx.closePath();
  } else if (actor.hairStyle === 'bangs') {
    ctx.arc(0, headY - 1.2, headR + 0.8, Math.PI, Math.PI * 2);
    ctx.lineTo(headR + 0.4, headY - 2);
    ctx.quadraticCurveTo(0, headY - 4.8, -headR - 0.4, headY - 2);
    ctx.closePath();
  } else if (actor.hairStyle === 'parted') {
    ctx.arc(0, headY - 1.5, headR + 0.7, Math.PI * 1.02, Math.PI * 1.98);
    ctx.lineTo(headR - 1, headY - 3);
    ctx.lineTo(2, headY - 5.2);
    ctx.lineTo(-headR + 1, headY - 2.5);
    ctx.closePath();
  } else {
    ctx.arc(0, headY - 1.5, headR + 0.6, Math.PI * 1.04, Math.PI * 1.96);
    ctx.closePath();
  }
  ctx.fill();

  ctx.restore();
}

export const WaraWaraPlazaView: React.FC<WaraWaraPlazaViewProps> = ({ onLaunchApp }) => {
  const [hoveredId, setHoveredId] = useState<WiiUAppId | null>(null);
  const [bubbleIndex, setBubbleIndex] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const backdropRef = useRef<HTMLCanvasElement | null>(null);
  const actorsRef = useRef<MiiActor[]>(buildPlazaActors());

  // Cycle Plaza player quotes every 4.6 seconds
  useEffect(() => {
    const interval = window.setInterval(() => {
      setBubbleIndex((prev) => (prev + 1) % CENTER_BUBBLES.length);
    }, 4600);
    return () => window.clearInterval(interval);
  }, []);

  // 60fps High-DPI Canvas Engine for Perspective Dimple Floor, Shadows & 3D Mii Crowds
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const handleResize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      backdropRef.current = renderDimpleFloorBackdrop(canvas.width, canvas.height);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const startTime = performance.now();

    const frame = (now: number) => {
      const t = (now - startTime) * 0.001;
      if (width > 0 && height > 0) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (backdropRef.current) {
          ctx.drawImage(backdropRef.current, 0, 0);
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        ctx.scale(dpr, dpr);

        // Draw elliptical soft ring floor shadows underneath each floating crystal icon
        PLAZA_ICONS.forEach((icon) => {
          const sx = (icon.xPct / 100) * width;
          const sy = (icon.groundYPct / 100) * height;
          const shadowW = Math.min(width * 0.055, 58) * icon.scale;
          const shadowH = shadowW * 0.28;

          ctx.save();
          // Outer soft ring shadow (just like Wii U WaraWara Plaza!)
          ctx.beginPath();
          ctx.ellipse(sx, sy, shadowW, shadowH, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(130, 142, 160, 0.22)';
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(sx, sy, shadowW * 0.78, shadowH * 0.72, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(218, 224, 232, 0.35)';
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(sx, sy, shadowW * 0.94, shadowH * 0.94, 0, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        });

        // Compute current positions & depth-sort all Mii characters by Y
        const positioned = actorsRef.current.map((actor) => {
          const pxNorm = actor.baseX + Math.sin(t * actor.speed + actor.phase) * actor.walkRadiusX;
          const pyNorm = actor.baseY + Math.cos(t * actor.speed * 0.8 + actor.phase) * actor.walkRadiusY;
          const walkVel = Math.abs(Math.cos(t * actor.speed + actor.phase));
          return {
            actor,
            x: pxNorm * width,
            y: pyNorm * height,
            pyNorm,
            walkSpeedFactor: actor.isRoamer ? 0.85 + walkVel * 0.45 : 0.42,
          };
        });

        positioned.sort((a, b) => a.y - b.y);

        positioned.forEach(({ actor, x, y, pyNorm, walkSpeedFactor }) => {
          // Perspective depth scale: background Miis smaller, foreground Miis larger
          const perspectiveScale = (0.58 + pyNorm * 0.65) * Math.min(1.08, Math.max(0.75, width / 1180));
          drawMiiCharacter(ctx, x, y, perspectiveScale, actor, t, walkSpeedFactor);
        });

        ctx.restore();
      }

      animId = window.requestAnimationFrame(frame);
    };

    animId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const appMap = useMemo(() => {
    const map = new Map<WiiUAppId, WiiUAppMeta>();
    WIIU_APPS.forEach((a) => map.set(a.id, a));
    return map;
  }, []);

  const activeBubble = CENTER_BUBBLES[bubbleIndex];
  const secondaryBubble = SECONDARY_BUBBLES[bubbleIndex % SECONDARY_BUBBLES.length];

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#e8edf2]">
      {/* High-DPI 60fps Canvas: Pearlescent Dimple Floor + Elliptical Shadows + Animated 3D Mii Crowds */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-0"
      />

      {/* Floating 3D Crystal-Glass Wii U App Cubes */}
      <div className="absolute inset-0 z-20">
        {PLAZA_ICONS.map((slot) => {
          const app = appMap.get(slot.appId);
          if (!app) return null;
          const isHovered = hoveredId === slot.appId;

          return (
            <div
              key={slot.appId}
              style={{
                left: `${slot.xPct}%`,
                top: `${slot.yPct}%`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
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
                  y: [0, -4.5, 0],
                  scale: isHovered ? slot.scale * 1.11 : slot.scale,
                }}
                transition={{
                  y: {
                    duration: 3.6,
                    repeat: Infinity,
                    delay: slot.bobDelay,
                    ease: 'easeInOut',
                  },
                  scale: { duration: 0.14, ease: [0.16, 1, 0.3, 1] },
                }}
                className="relative w-16 h-16 sm:w-24 sm:h-24 md:w-[114px] md:h-[114px] cursor-pointer focus-visible:outline-none"
                aria-label={`${app.title} uygulamasını aç`}
              >
                <WiiUGlassTile app={app} selected={isHovered} />

                {/* Hover Balloon Label */}
                <AnimatePresence>
                  {isHovered && (
                    <motion.div
                      initial={{ opacity: 0, y: 4, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.94 }}
                      transition={{ duration: 0.13 }}
                      className="pointer-events-none absolute left-1/2 -translate-x-1/2 -bottom-11 z-40 whitespace-nowrap bg-white/97 text-[#31363d] text-xs sm:text-sm font-medium px-3.5 py-1.5 rounded-xl"
                      style={{
                        boxShadow: '0 10px 24px rgba(51, 65, 85, 0.22)',
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white rotate-45"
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

      {/* Authentic Borderless Wii U Speech Bubbles (matching image_1461b9c8 & image_f40cb1fb) */}
      <div className="absolute inset-0 pointer-events-none z-30">
        <AnimatePresence mode="wait">
          <motion.div
            key={`center-bubble-${bubbleIndex}`}
            initial={{ opacity: 0, y: 5, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.25 }}
            style={{
              left: `${activeBubble.xPct}%`,
              top: `${activeBubble.yPct}%`,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 hidden sm:block"
          >
            <div
              className="relative bg-white/97 rounded-[18px] px-3 py-2.5 flex items-center gap-3 min-w-[235px]"
              style={{
                boxShadow: '0 14px 32px rgba(71, 85, 105, 0.18), 0 2px 6px rgba(15, 23, 42, 0.08)',
              }}
            >
              {/* Dark Grey Pill Speaker Name Tag Perched Top-Left */}
              <div className="absolute -top-3.5 left-1.5 px-2.5 py-[2px] rounded-full bg-[#45484e] text-white text-[11px] font-semibold tracking-tight shadow-xs">
                {activeBubble.speaker}
              </div>

              <div className="w-11 h-11 rounded-[10px] overflow-hidden shrink-0 shadow-[0_2px_6px_rgba(15,23,42,0.12)]">
                <WiiUAppGlyph id={activeBubble.appId} />
              </div>

              <p className="text-[13px] font-medium text-[#2d3239] leading-snug whitespace-pre-line max-w-[170px]">
                {activeBubble.text}
              </p>

              {/* Smooth Downward White Speech Tail */}
              <div
                aria-hidden="true"
                className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white rotate-45"
                style={{ boxShadow: '4px 4px 10px rgba(71,85,105,0.08)' }}
              />
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Bottom-Left Secondary CountTo Bubble (matching "NINTENDO / What should I play today?") */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`secondary-bubble-${bubbleIndex}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 3 }}
            transition={{ duration: 0.28, delay: 0.1 }}
            className="absolute bottom-5 left-4 sm:bottom-6 sm:left-6"
          >
            <div
              className="relative bg-white/97 rounded-[18px] px-3 py-2 flex items-center gap-2.5"
              style={{
                boxShadow: '0 12px 26px rgba(71, 85, 105, 0.16), 0 2px 6px rgba(15, 23, 42, 0.06)',
              }}
            >
              <div className="absolute -top-3.5 left-1.5 px-2.5 py-[2px] rounded-full bg-[#45484e] text-white text-[10px] font-semibold tracking-tight shadow-xs">
                {secondaryBubble.speaker}
              </div>

              <div className="w-8 h-8 rounded-[8px] overflow-hidden shrink-0 shadow-xs">
                <WiiUAppGlyph id={secondaryBubble.appId} />
              </div>

              <span className="text-xs sm:text-[13px] font-medium text-[#2d3239] whitespace-nowrap pr-1">
                {secondaryBubble.text}
              </span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};
