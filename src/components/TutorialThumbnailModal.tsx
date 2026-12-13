import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, X, RotateCcw, Monitor, Disc3, Sun, Eye } from 'lucide-react';
import { ThemeConfig } from '../types/countdown';
import { playHoverClickSound, playLiquidPopSound } from '../utils/audio';

interface TutorialThumbnailModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeConfig;
}

type ThumbnailStyleId = 'studio-dark' | 'apple-white' | 'turntable-clock';

interface HookPreset {
  id: string;
  label: string;
  line1: string;
  line2: string;
  subline: string;
  style: ThumbnailStyleId;
}

const HOOK_PRESETS: HookPreset[] = [
  {
    id: 'not-a-timer',
    label: 'Merak Uyandıran',
    line1: 'BU BİR',
    line2: 'SAYAÇ DEĞİL.',
    subline: 'Saat  ·  40 Tema  ·  Pikap & Notlar',
    style: 'studio-dark',
  },
  {
    id: 'redesigned-time',
    label: 'Apple Stüdyo',
    line1: 'ZAMANI YENİDEN',
    line2: 'TASARLADIM.',
    subline: 'Karşınızda CountTo  ·  Ücretsiz Web',
    style: 'apple-white',
  },
  {
    id: 'desk-setup',
    label: 'Pikap & Kurulum',
    line1: 'SAYAÇ + PİKAP',
    line2: 'TEK EKRANDA.',
    subline: 'Canlı Şarkı Sözleri  ·  Dinamik Temalar',
    style: 'turntable-clock',
  },
  {
    id: 'just-clock',
    label: 'Minimalist Vurgu',
    line1: 'MASAÜSTÜNÜ',
    line2: 'DEĞİŞTİR.',
    subline: 'Sıfır Reklam  ·  Tam Ekran Deneyim',
    style: 'studio-dark',
  },
];

// Exact architectural CT monogram SVG paths from CountToLogo.tsx
const CT_PATH_C = 'M 15.2 3 H 11 A 9 9 0 0 0 11 21 H 15.2 V 17.8 H 11 A 5.8 5.8 0 0 1 11 6.2 H 15.2 Z';
const CT_PATH_T = 'M 17.4 3 H 31.6 V 6.2 H 26.1 V 21 H 22.9 V 6.2 H 17.4 Z';

const WIDTH = 1280;
const HEIGHT = 720;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCountToMonogram(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.fill(new Path2D(CT_PATH_C));
  ctx.fill(new Path2D(CT_PATH_T));
  ctx.restore();
}

function drawCountToLogoLockup(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  darkMode: boolean
) {
  // Architectural square badge + CountTo wordmark
  const badgeSize = 48 * scale;
  ctx.save();
  drawRoundedRect(ctx, x, y, badgeSize, badgeSize, 13 * scale);
  ctx.fillStyle = darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = darkMode ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.14)';
  ctx.stroke();

  drawCountToMonogram(
    ctx,
    x + badgeSize * 0.14,
    y + badgeSize * 0.25,
    scale * 1.04,
    darkMode ? '#ffffff' : '#0f172a'
  );

  ctx.font = `700 ${Math.round(31 * scale)}px "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillStyle = darkMode ? '#ffffff' : '#0f172a';
  ctx.textBaseline = 'middle';
  ctx.fillText('CountTo', x + badgeSize + 15 * scale, y + badgeSize / 2 + 1 * scale);
  ctx.restore();
}

function drawClockDigitCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  value: string,
  label: string,
  accentHex: string,
  isLightScreen = false
) {
  ctx.save();
  // Drop shadow
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 12;

  drawRoundedRect(ctx, x, y, w, h, Math.round(w * 0.18));
  const bgGrad = ctx.createLinearGradient(x, y, x, y + h);
  if (isLightScreen) {
    bgGrad.addColorStop(0, 'rgba(255,255,255,0.94)');
    bgGrad.addColorStop(1, 'rgba(241,245,249,0.88)');
  } else {
    bgGrad.addColorStop(0, 'rgba(255,255,255,0.15)');
    bgGrad.addColorStop(0.5, 'rgba(255,255,255,0.06)');
    bgGrad.addColorStop(1, 'rgba(15,23,42,0.52)');
  }
  ctx.fillStyle = bgGrad;
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = isLightScreen ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.22)';
  ctx.stroke();

  // Subtle horizontal divider (CountTo style)
  ctx.beginPath();
  ctx.moveTo(x + 8, y + h * 0.5);
  ctx.lineTo(x + w - 8, y + h * 0.5);
  ctx.strokeStyle = isLightScreen ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Digit
  ctx.fillStyle = isLightScreen ? '#0f172a' : '#ffffff';
  ctx.font = `700 ${Math.round(h * 0.52)}px "JetBrains Mono", "SF Mono", ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x + w / 2, y + h * 0.48);

  // Label
  ctx.fillStyle = accentHex;
  ctx.font = `700 ${Math.max(10, Math.round(h * 0.115))}px "Inter", -apple-system, sans-serif`;
  ctx.fillText(label, x + w / 2, y + h + Math.round(h * 0.16));
  ctx.restore();
}

function drawLaptopDisplay(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  screenW: number,
  screenH: number,
  tiltRad: number,
  options: {
    spaceBlackChassis?: boolean;
    accentPrimary: string;
    accentSecondary: string;
    showStickyHint?: boolean;
  }
) {
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(tiltRad);

  const bezel = 14;
  const outerW = screenW + bezel * 2;
  const outerH = screenH + bezel * 2;
  const left = -outerW / 2;
  const top = -outerH / 2;

  // Ambient shadow under hardware
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.58)';
  ctx.shadowBlur = 58;
  ctx.shadowOffsetY = 26;
  drawRoundedRect(ctx, left, top, outerW, outerH, 24);
  ctx.fillStyle = options.spaceBlackChassis ? '#111318' : '#0d1017';
  ctx.fill();
  ctx.restore();

  // Precision aluminum chassis rim
  drawRoundedRect(ctx, left - 2, top - 2, outerW + 4, outerH + 4, 26);
  const rimGrad = ctx.createLinearGradient(left, top, left + outerW, top + outerH);
  if (options.spaceBlackChassis) {
    rimGrad.addColorStop(0, '#525866');
    rimGrad.addColorStop(0.5, '#232730');
    rimGrad.addColorStop(1, '#434957');
  } else {
    rimGrad.addColorStop(0, '#eef2f6');
    rimGrad.addColorStop(0.45, '#9ca3af');
    rimGrad.addColorStop(1, '#d1d5db');
  }
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Inner display bezel
  drawRoundedRect(ctx, left, top, outerW, outerH, 24);
  ctx.fillStyle = '#07090d';
  ctx.fill();

  // Active Screen area
  const sx = -screenW / 2;
  const sy = -screenH / 2;
  ctx.save();
  drawRoundedRect(ctx, sx, sy, screenW, screenH, 13);
  ctx.clip();

  // Real Aurora CountTo wallpaper
  const wallGrad = ctx.createLinearGradient(sx, sy, sx + screenW, sy + screenH);
  wallGrad.addColorStop(0, '#04121c');
  wallGrad.addColorStop(0.5, '#071b24');
  wallGrad.addColorStop(1, '#090e1c');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(sx, sy, screenW, screenH);

  // Glowing Aurora blobs inside screen
  const orb1 = ctx.createRadialGradient(
    sx + screenW * 0.28,
    sy + screenH * 0.28,
    10,
    sx + screenW * 0.28,
    sy + screenH * 0.28,
    screenW * 0.5
  );
  orb1.addColorStop(0, `${options.accentPrimary}66`);
  orb1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(sx, sy, screenW, screenH);

  const orb2 = ctx.createRadialGradient(
    sx + screenW * 0.78,
    sy + screenH * 0.72,
    10,
    sx + screenW * 0.78,
    sy + screenH * 0.72,
    screenW * 0.45
  );
  orb2.addColorStop(0, `${options.accentSecondary}55`);
  orb2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(sx, sy, screenW, screenH);

  // Screen TopNav (minimal CountTo chrome)
  drawCountToMonogram(ctx, sx + 22, sy + 20, 0.7, '#ffffff');
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 13px "Inter", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('CountTo', sx + 50, sy + 28);

  // Top-right mini nav pills
  drawRoundedRect(ctx, sx + screenW - 142, sy + 18, 58, 22, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 10px "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Temalar', sx + screenW - 113, sy + 29);

  drawRoundedRect(ctx, sx + screenW - 76, sy + 18, 54, 22, 7);
  ctx.fillStyle = `${options.accentPrimary}33`;
  ctx.fill();
  ctx.strokeStyle = `${options.accentPrimary}88`;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillText('+ Yeni', sx + screenW - 49, sy + 29);

  // Center Title on screen
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = `700 ${Math.round(screenW * 0.042)}px "Inter", sans-serif`;
  ctx.fillText('Şu Anki Saat', 0, sy + screenH * 0.28);

  // 3 CountTo Clock cards inside screen
  const cardW = screenW * 0.225;
  const cardH = cardW * 1.06;
  const gap = screenW * 0.04;
  const cardsY = -cardH * 0.44;
  drawClockDigitCard(ctx, -cardW * 1.5 - gap, cardsY, cardW, cardH, '18', 'SAAT', options.accentPrimary);
  drawClockDigitCard(ctx, -cardW * 0.5, cardsY, cardW, cardH, '42', 'DAKİKA', options.accentPrimary);
  drawClockDigitCard(ctx, cardW * 0.5 + gap, cardsY, cardW, cardH, '09', 'SANİYE', options.accentPrimary);

  // Colons
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = `700 ${Math.round(cardH * 0.4)}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(':', -cardW * 0.5 - gap * 0.5, cardsY + cardH * 0.48);
  ctx.fillText(':', cardW * 0.5 + gap * 0.5, cardsY + cardH * 0.48);

  // Mini Floating Music Bar at bottom left of screen
  const mbW = screenW * 0.37;
  const mbH = 44;
  const mbX = sx + 20;
  const mbY = sy + screenH - mbH - 18;
  drawRoundedRect(ctx, mbX, mbY, mbW, mbH, 12);
  ctx.fillStyle = 'rgba(15,23,42,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Mini vinyl inside music bar
  ctx.beginPath();
  ctx.arc(mbX + 22, mbY + mbH / 2, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#09090b';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(mbX + 22, mbY + mbH / 2, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#f43f5e';
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 11px "Inter", sans-serif';
  ctx.fillText('Tralala', mbX + 43, mbY + 17);
  ctx.fillStyle = 'rgba(255,255,255,0.58)';
  ctx.font = '500 9.5px "Inter", sans-serif';
  ctx.fillText('Pikap · Şimdi Çalıyor', mbX + 43, mbY + 30);

  // Optional crisp sticky note inside screen bottom-right
  if (options.showStickyHint) {
    const snW = 148;
    const snH = 82;
    const snX = sx + screenW - snW - 18;
    const snY = sy + screenH - snH - 18;
    ctx.save();
    ctx.translate(snX + snW / 2, snY + snH / 2);
    ctx.rotate(0.03);
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 16;
    drawRoundedRect(ctx, -snW / 2, -snH / 2, snW, snH, 9);
    ctx.fillStyle = '#fef08a';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    drawRoundedRect(ctx, -snW / 2, -snH / 2, snW, 18, 9);
    ctx.fillStyle = '#eab308';
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.font = '600 10.5px "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Sesi kapat, temayı', -snW / 2 + 10, -snH / 2 + 36);
    ctx.fillText('aurora yap :)', -snW / 2 + 10, -snH / 2 + 52);
    ctx.restore();
  }

  // Screen glass diagonal reflection
  const glossGrad = ctx.createLinearGradient(sx, sy, sx + screenW * 0.6, sy + screenH);
  glossGrad.addColorStop(0, 'rgba(255,255,255,0.08)');
  glossGrad.addColorStop(0.45, 'rgba(255,255,255,0.015)');
  glossGrad.addColorStop(0.46, 'rgba(255,255,255,0)');
  ctx.fillStyle = glossGrad;
  ctx.fillRect(sx, sy, screenW, screenH);

  ctx.restore();

  // Camera Notch
  drawRoundedRect(ctx, -56, sy - 1, 112, 16, 6);
  ctx.fillStyle = '#07090d';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, sy + 7, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#1e293b';
  ctx.fill();

  // Laptop Base Lip (MacBook Pro bottom deck)
  const deckW = outerW * 1.12;
  const deckH = 18;
  const deckY = outerH / 2 - 1;
  drawRoundedRect(ctx, -deckW / 2, deckY, deckW, deckH, 8);
  const deckGrad = ctx.createLinearGradient(-deckW / 2, deckY, deckW / 2, deckY);
  if (options.spaceBlackChassis) {
    deckGrad.addColorStop(0, '#272b36');
    deckGrad.addColorStop(0.15, '#464d5c');
    deckGrad.addColorStop(0.85, '#464d5c');
    deckGrad.addColorStop(1, '#1e222b');
  } else {
    deckGrad.addColorStop(0, '#9ca3af');
    deckGrad.addColorStop(0.18, '#f1f5f9');
    deckGrad.addColorStop(0.82, '#e2e8f0');
    deckGrad.addColorStop(1, '#9ca3af');
  }
  ctx.fillStyle = deckGrad;
  ctx.fill();

  // Thumb notch on deck
  drawRoundedRect(ctx, -48, deckY, 96, 6, 3);
  ctx.fillStyle = options.spaceBlackChassis ? '#181b22' : '#94a3b8';
  ctx.fill();

  ctx.restore();
}

function drawVinylTurntable(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  labelColor1: string,
  labelColor2: string,
  trackTitle: string
) {
  ctx.save();
  // Outer platter glow & shadow
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 20;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 12, 0, Math.PI * 2);
  ctx.fillStyle = '#141720';
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Aluminum platter ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 8, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Vinyl disc body
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#09090d';
  ctx.fill();

  // Precision concentric grooves
  for (let r = radius * 0.44; r < radius * 0.96; r += 5.5) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = r % 11 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.025)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Anisotropic vinyl specular cone highlights
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  const shine1 = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  shine1.addColorStop(0.22, 'rgba(255,255,255,0)');
  shine1.addColorStop(0.45, 'rgba(255,255,255,0.09)');
  shine1.addColorStop(0.55, 'rgba(255,255,255,0.09)');
  shine1.addColorStop(0.78, 'rgba(255,255,255,0)');
  ctx.fillStyle = shine1;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, radius, -Math.PI * 0.78, -Math.PI * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, radius, Math.PI * 0.22, Math.PI * 0.58);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Center vinyl artwork label
  const labelR = radius * 0.36;
  const labelGrad = ctx.createLinearGradient(cx - labelR, cy - labelR, cx + labelR, cy + labelR);
  labelGrad.addColorStop(0, labelColor1);
  labelGrad.addColorStop(1, labelColor2);
  ctx.beginPath();
  ctx.arc(cx, cy, labelR, 0, Math.PI * 2);
  ctx.fillStyle = labelGrad;
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.round(labelR * 0.25)}px "Inter", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(trackTitle.toUpperCase(), cx, cy - labelR * 0.34);

  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = `600 ${Math.round(labelR * 0.14)}px "Inter", sans-serif`;
  ctx.fillText('COUNTTO PİKAP', cx, cy + labelR * 0.44);

  // Spindle hole
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.045, 0, Math.PI * 2);
  ctx.fillStyle = '#e2e8f0';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.02, 0, Math.PI * 2);
  ctx.fillStyle = '#09090d';
  ctx.fill();

  // Precision metallic Tonearm on right
  const pivotX = cx + radius * 1.02;
  const pivotY = cy - radius * 0.62;
  const headX = cx + radius * 0.56;
  const headY = cy + radius * 0.36;

  // Pivot gimbal housing
  ctx.beginPath();
  ctx.arc(pivotX, pivotY, radius * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = '#27272a';
  ctx.fill();
  ctx.strokeStyle = '#71717a';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Tonearm shaft
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(headX + 16, headY - 26);
  ctx.lineTo(headX, headY);
  ctx.strokeStyle = '#d4d4d8';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Headshell cartridge
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(0.45);
  drawRoundedRect(ctx, -10, -6, 24, 34, 4);
  ctx.fillStyle = '#18181b';
  ctx.fill();
  ctx.strokeStyle = '#a1a1aa';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export const TutorialThumbnailModal: React.FC<TutorialThumbnailModalProps> = ({
  isOpen,
  onClose,
  theme,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [styleId, setStyleId] = useState<ThumbnailStyleId>('studio-dark');
  const [line1, setLine1] = useState<string>('BU BİR');
  const [line2, setLine2] = useState<string>('SAYAÇ DEĞİL.');
  const [subline, setSubline] = useState<string>('Saat  ·  40 Tema  ·  Pikap & Notlar');
  const [showFeedPreview, setShowFeedPreview] = useState<boolean>(false);
  const [downloadedRecently, setDownloadedRecently] = useState<boolean>(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');

  const applyPreset = (preset: HookPreset) => {
    playHoverClickSound(0.08);
    setStyleId(preset.style);
    setLine1(preset.line1);
    setLine2(preset.line2);
    setSubline(preset.subline);
  };

  const renderThumbnail = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    const cleanL1 = (line1 || '').trim() || 'BU BİR';
    const cleanL2 = (line2 || '').trim() || 'SAYAÇ DEĞİL.';
    const cleanSub = (subline || '').trim();

    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    if (styleId === 'studio-dark') {
      // 1. Studio Obsidian + Aurora Glow + Angled Real Laptop
      const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
      bg.addColorStop(0, '#04060b');
      bg.addColorStop(0.55, '#070b14');
      bg.addColorStop(1, '#040a10');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Subtle architectural grid lines (ultra-faint studio floor/wall)
      ctx.strokeStyle = 'rgba(255,255,255,0.032)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < WIDTH; gx += 80) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, HEIGHT);
        ctx.stroke();
      }
      for (let gy = 0; gy < HEIGHT; gy += 80) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(WIDTH, gy);
        ctx.stroke();
      }

      // Emerald + Cyan Aurora Stage Glow behind laptop
      const glowA = ctx.createRadialGradient(930, 340, 30, 930, 340, 480);
      glowA.addColorStop(0, 'rgba(16, 185, 129, 0.34)');
      glowA.addColorStop(0.5, 'rgba(6, 182, 212, 0.14)');
      glowA.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glowA;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const glowB = ctx.createRadialGradient(210, 620, 20, 210, 620, 380);
      glowB.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
      glowB.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glowB;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Right: Tilted crisp studio MacBook running real CountTo
      drawLaptopDisplay(ctx, 885, 372, 576, 362, -0.045, {
        spaceBlackChassis: false,
        accentPrimary: '#34d399',
        accentSecondary: '#38bdf8',
        showStickyHint: true,
      });

      // Left: CountTo Brand Lockup
      drawCountToLogoLockup(ctx, 74, 86, 1.04, true);

      // Left: Massive High-CTR Typography
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 84px "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(cleanL1, 72, 326);

      // Gradient emerald/cyan second hook line
      const txtGrad = ctx.createLinearGradient(72, 340, 560, 445);
      txtGrad.addColorStop(0, '#6ee7b7');
      txtGrad.addColorStop(0.55, '#34d399');
      txtGrad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = txtGrad;
      ctx.font = '900 90px "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(cleanL2, 72, 428);

      // Crisp minimal accent rule
      drawRoundedRect(ctx, 74, 466, 86, 6, 3);
      ctx.fillStyle = '#34d399';
      ctx.fill();

      // Subline spec strip
      if (cleanSub) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
        ctx.font = '600 26px "Inter", -apple-system, sans-serif';
        ctx.fillText(cleanSub, 74, 534);
      }

      // Subtle bottom studio caption
      ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText('countto.app  ·  Yeni Nesil Zaman Deneyimi', 74, 646);
    } else if (styleId === 'apple-white') {
      // 2. Clean Apple Studio White (Massively stands out against dark YouTube UI)
      const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.55, '#f4f5f8');
      bg.addColorStop(1, '#e6e9f0');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Subtle soft cyan/emerald studio shadow behind laptop
      const softHalo = ctx.createRadialGradient(910, 380, 40, 910, 380, 440);
      softHalo.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
      softHalo.addColorStop(0.6, 'rgba(59, 130, 246, 0.08)');
      softHalo.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = softHalo;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Right: Space Black MacBook hardware contrast on pure white studio
      drawLaptopDisplay(ctx, 900, 365, 560, 352, -0.035, {
        spaceBlackChassis: true,
        accentPrimary: '#34d399',
        accentSecondary: '#38bdf8',
        showStickyHint: true,
      });

      // Left: Dark CountTo Brand Lockup
      drawCountToLogoLockup(ctx, 74, 88, 1.04, false);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      ctx.fillStyle = '#0f172a';
      ctx.font = '800 76px "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(cleanL1, 72, 326);

      ctx.fillStyle = '#059669';
      ctx.font = '900 84px "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(cleanL2, 72, 422);

      drawRoundedRect(ctx, 74, 462, 86, 6, 3);
      ctx.fillStyle = '#0f172a';
      ctx.fill();

      if (cleanSub) {
        ctx.fillStyle = '#334155';
        ctx.font = '600 25px "Inter", -apple-system, sans-serif';
        ctx.fillText(cleanSub, 74, 530);
      }

      ctx.fillStyle = '#64748b';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText('YENİ NESİL ZAMAN DENEYİMİ', 74, 646);
    } else {
      // 3. Pikap & Saat Split (Close-up CountTo clock + spinning Vinyl Turntable)
      const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
      bg.addColorStop(0, '#090710');
      bg.addColorStop(0.55, '#120b1c');
      bg.addColorStop(1, '#09111a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Rose / Indigo studio rim light
      const roseGlow = ctx.createRadialGradient(970, 380, 40, 970, 380, 440);
      roseGlow.addColorStop(0, 'rgba(244, 63, 94, 0.34)');
      roseGlow.addColorStop(0.55, 'rgba(139, 92, 246, 0.16)');
      roseGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = roseGlow;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const cyanGlow = ctx.createRadialGradient(280, 560, 20, 280, 560, 380);
      cyanGlow.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
      cyanGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cyanGlow;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Background subtle CoverFlow card silhouettes peeking above turntable
      const cardColors = [
        ['#1e293b', '#0f172a'],
        ['#312e81', '#1e1b4b'],
        ['#be123c', '#881337'],
      ];
      cardColors.forEach(([c1, c2], idx) => {
        ctx.save();
        ctx.translate(820 + idx * 96, 205 + idx * 14);
        ctx.rotate(-0.14 + idx * 0.11);
        drawRoundedRect(ctx, -78, -78, 156, 156, 16);
        const cg = ctx.createLinearGradient(-78, -78, 78, 78);
        cg.addColorStop(0, c1);
        cg.addColorStop(1, c2);
        ctx.fillStyle = cg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      });

      // Hero close-up grooved Vinyl Turntable
      drawVinylTurntable(ctx, 975, 415, 222, '#f43f5e', '#7c3aed', 'Tralala');

      // Foreground big CountTo glass clock cards at bottom-left
      drawClockDigitCard(ctx, 74, 442, 162, 174, '18', 'SAAT', '#f472b6');
      drawClockDigitCard(ctx, 266, 442, 162, 174, '42', 'DAKİKA', '#f472b6');
      drawClockDigitCard(ctx, 458, 442, 162, 174, '09', 'SANİYE', '#38bdf8');

      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = '700 62px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(':', 251, 524);
      ctx.fillText(':', 443, 524);

      // Top-left Lockup & Crisp Headline
      drawCountToLogoLockup(ctx, 74, 64, 0.96, true);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 76px "Inter", -apple-system, sans-serif';
      ctx.fillText(cleanL1, 72, 240);

      const pGrad = ctx.createLinearGradient(72, 260, 580, 340);
      pGrad.addColorStop(0, '#fb7185');
      pGrad.addColorStop(0.5, '#f472b6');
      pGrad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = pGrad;
      ctx.font = '900 82px "Inter", -apple-system, sans-serif';
      ctx.fillText(cleanL2, 72, 332);

      if (cleanSub) {
        ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
        ctx.font = '600 24px "Inter", sans-serif';
        ctx.fillText(cleanSub, 74, 386);
      }
    }

    try {
      setPreviewDataUrl(canvas.toDataURL('image/png'));
    } catch {
      // Ignore preview data URL errors if canvas unavailable
    }
  }, [line1, line2, subline, styleId]);

  useEffect(() => {
    if (!isOpen) return;
    renderThumbnail();
    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) renderThumbnail();
      });
    }
    return () => {
      cancelled = true;
    };
  }, [isOpen, renderThumbnail]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderThumbnail();
    playLiquidPopSound(0.14);

    const fileSlug = styleId === 'apple-white' ? 'beyaz-studyo' : styleId === 'turntable-clock' ? 'pikap-saat' : 'studyo-kontrast';
    const filename = `countto-kapak-${fileSlug}-1280x720.png`;

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setDownloadedRecently(true);
        window.setTimeout(() => setDownloadedRecently(false), 2400);
      },
      'image/png',
      1.0
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[180] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-xl"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl max-h-[92vh] overflow-y-auto rounded-3xl border border-white/15 bg-zinc-950/95 shadow-[0_32px_90px_rgba(0,0,0,0.75)] text-white p-5 sm:p-7"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/10">
              <div>
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: theme.primary }}
                  />
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight">
                    CountTo YouTube Kapak Fotoğrafı Stüdyosu
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                  Sıfır yapay zeka slop · Gerçek CountTo arayüzü ve vektör donanım ile 1280×720 HD PNG
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  playHoverClickSound(0.06);
                  onClose();
                }}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                aria-label="Kapat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 items-start">
              {/* Left: Live 16:9 Canvas Preview */}
              <div className="lg:col-span-8 space-y-4">
                <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-white/15 bg-black shadow-2xl">
                  <canvas
                    ref={canvasRef}
                    width={WIDTH}
                    height={HEIGHT}
                    className="w-full h-full block object-contain"
                  />
                </div>

                {/* YouTube Feed Scale Check */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      playHoverClickSound(0.06);
                      setShowFeedPreview((p) => !p);
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-emerald-400" />
                    {showFeedPreview ? 'YouTube Kart Önizlemesini Gizle' : 'YouTube Ana Sayfa Boyutunda Gör'}
                  </button>

                  <span className="text-xs font-mono text-zinc-400">
                    Çözünürlük: 1280 × 720 px (16:9 HD)
                  </span>
                </div>

                {showFeedPreview && previewDataUrl && (
                  <div className="p-4 rounded-2xl bg-[#0f0f0f] border border-white/10 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div className="w-full sm:w-[300px] shrink-0">
                      <div className="relative aspect-video rounded-xl overflow-hidden border border-white/10">
                        <img
                          src={previewDataUrl}
                          alt="YouTube Kart Önizleme"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/85 text-[11px] font-semibold text-white">
                          2:14
                        </span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="text-sm font-semibold text-white leading-snug">
                        Karşınızda CountTo — Sadece Bir Sayaç Değil
                      </div>
                      <div className="text-xs text-zinc-400">
                        CountTo · 8.6K görüntüleme · 1 gün önce
                      </div>
                      <p className="text-[11px] text-zinc-500 pt-1">
                        Küçük YouTube kartında bile başlık ve CountTo ekranı tek bakışta net okunur.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Style & Copy Controls */}
              <div className="lg:col-span-4 space-y-5">
                {/* Style Switcher */}
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
                    1. Tasarım Stili
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playHoverClickSound(0.07);
                        setStyleId('studio-dark');
                      }}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        styleId === 'studio-dark'
                          ? 'bg-emerald-500/15 border-emerald-400/60 text-white'
                          : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      <Monitor className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div>
                        <div className="text-sm font-semibold">Karanlık Stüdyo Kontrast</div>
                        <div className="text-[11px] text-zinc-400">Gerçek CountTo laptop + Aurora ışık</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playHoverClickSound(0.07);
                        setStyleId('apple-white');
                      }}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        styleId === 'apple-white'
                          ? 'bg-emerald-500/15 border-emerald-400/60 text-white'
                          : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      <Sun className="w-4 h-4 text-amber-300 shrink-0" />
                      <div>
                        <div className="text-sm font-semibold">Beyaz Apple Stüdyo</div>
                        <div className="text-[11px] text-zinc-400">Koyu YouTube akışında parlayan temiz beyaz</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playHoverClickSound(0.07);
                        setStyleId('turntable-clock');
                      }}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        styleId === 'turntable-clock'
                          ? 'bg-emerald-500/15 border-emerald-400/60 text-white'
                          : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      <Disc3 className="w-4 h-4 text-rose-400 shrink-0" />
                      <div>
                        <div className="text-sm font-semibold">Pikap & Büyük Saat</div>
                        <div className="text-[11px] text-zinc-400">Vinil pikap + CoverFlow + saat kartları</div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Preset Hooks */}
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                    2. Hazır Başlık Şablonları
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {HOOK_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyPreset(preset)}
                        className="px-2.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 text-left transition-colors cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Text Inputs */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      3. Metni Özelleştir
                    </span>
                    <button
                      type="button"
                      onClick={() => applyPreset(HOOK_PRESETS[0])}
                      className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Sıfırla
                    </button>
                  </div>

                  <input
                    type="text"
                    value={line1}
                    maxLength={20}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="Üst satır (ör. BU BİR)"
                    className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-400"
                  />
                  <input
                    type="text"
                    value={line2}
                    maxLength={20}
                    onChange={(e) => setLine2(e.target.value)}
                    placeholder="Vurgulu satır (ör. SAYAÇ DEĞİL.)"
                    className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sm font-semibold text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-400"
                  />
                  <input
                    type="text"
                    value={subline}
                    maxLength={46}
                    onChange={(e) => setSubline(e.target.value)}
                    placeholder="Alt bilgi (ör. Saat · 40 Tema · Pikap)"
                    className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>

                {/* Primary Download Button */}
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="w-full py-3.5 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-zinc-950 font-bold text-sm flex items-center justify-center gap-2.5 shadow-[0_12px_32px_rgba(16,185,129,0.35)] transition-all cursor-pointer"
                >
                  <Download className="w-4.5 h-4.5" />
                  {downloadedRecently ? 'İndirildi! (1280×720 PNG)' : '1280×720 PNG İndir'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
