export type LedgeShape = 'floor' | 'rect' | 'circle';

export interface SnowLedge {
  id: string;
  shape: LedgeShape;
  left: number;
  right: number;
  top: number;
  width: number;
  height: number;
  borderRadius: number;
  cellSize: number;
  heights: Float32Array;
  baseYOffset: Float32Array; // Offset downward from `top` for rounded rect corners & circle arcs
  seenStamp: number;
}

export interface Snowball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  angularVel: number;
  seed: number;
  isDragging: boolean;
  isRollingOnLedge: boolean;
  ledgeId: string | null;
  resting: boolean;
  // Snowman stacking hierarchy
  bondParentId: number | null;
  bondOffsetX: number;
  squash: number; // >1 wider/flatter on impact, <1 stretched
  squashVel: number;
  scarfWave: number;
  hatTilt: number;
  hatTiltVel: number;
  // Visual micro-texture grains rotated with angle
  grains: Array<{ ox: number; oy: number; r: number; a: number }>;
  // Damage / longevity
  createdAt: number;
  ageOutAlpha: number;
}

export interface LooseHat {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  angularVel: number;
  scale: number;
  life: number;
  maxLife: number;
  resting: boolean;
}

export interface SnowParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
  kind: 'snow' | 'sparkle' | 'confetti';
  angle?: number;
  angularVel?: number;
  w?: number;
  h?: number;
}

export interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  opacity: number;
  layer: 0 | 1 | 2;
}

export interface GiftBox {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  angularVel: number;
  boxColor: string;
  ribbonColor: string;
  lidColor: string;
  resting: boolean;
  ledgeId: string | null;
  openingProgress: number; // 0 = closed, >0 = popping open animation
  opened: boolean;
  age: number;
  fadeOut: number;
  hasParachute: boolean;
  swayPhase: number;
}

export interface SantaFlyby {
  active: boolean;
  dir: 1 | -1;
  x: number;
  baseY: number;
  speed: number;
  phase: number;
  dropXs: number[];
  droppedCount: number;
  trail: Array<{ x: number; y: number; r: number; alpha: number; life: number }>;
  nextSpawnAt: number;
}

export const CELL_SIZE = 3;
export const GRAVITY = 1180;
export const SNOW_BOND_BREAK_SPEED = 165;
export const SNOW_SHATTER_SPEED = 640;
export const MIN_BALL_RADIUS = 7.5;
export const MAX_BALL_RADIUS = 42;
export const MAX_SNOWBALLS = 28;
export const MAX_GIFTS = 12;

export const GIFT_PALETTES = [
  { box: '#c81e3a', lid: '#e11d48', ribbon: '#fcd34d' },
  { box: '#0f766e', lid: '#14b8a6', ribbon: '#fef08a' },
  { box: '#1e3a8a', lid: '#2563eb', ribbon: '#f8fafc' },
  { box: '#7e22ce', lid: '#9333ea', ribbon: '#fde68a' },
  { box: '#b45309', lid: '#d97706', ribbon: '#fef3c7' },
];

export function createSnowballGrains(seed: number): Snowball['grains'] {
  const grains: Snowball['grains'] = [];
  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  for (let i = 0; i < 11; i++) {
    const a = rand() * Math.PI * 2;
    const d = 0.22 + rand() * 0.58;
    grains.push({
      ox: Math.cos(a) * d,
      oy: Math.sin(a) * d,
      r: 0.055 + rand() * 0.065,
      a: 0.14 + rand() * 0.18,
    });
  }
  return grains;
}

export function buildLedgeGeometry(
  id: string,
  shape: LedgeShape,
  left: number,
  right: number,
  top: number,
  height: number,
  borderRadius: number,
  stamp: number,
  seedStarterDrift: boolean
): SnowLedge {
  const width = Math.max(12, right - left);
  const cols = Math.max(4, Math.ceil(width / CELL_SIZE) + 1);
  const heights = new Float32Array(cols);
  const baseYOffset = new Float32Array(cols);

  const clampedRadius = Math.min(borderRadius, width * 0.45, Math.max(0, height * 0.45));
  const halfW = width * 0.5;
  const circleR = Math.min(width, height) * 0.5;

  for (let i = 0; i < cols; i++) {
    const localX = Math.min(width, i * CELL_SIZE);
    if (shape === 'circle') {
      const dx = localX - halfW;
      const maxChord = circleR * 0.94;
      if (Math.abs(dx) >= maxChord) {
        baseYOffset[i] = circleR * 0.65;
      } else {
        baseYOffset[i] = circleR - Math.sqrt(Math.max(0, circleR * circleR - dx * dx));
      }
    } else if (shape === 'rect' && clampedRadius > 1) {
      if (localX < clampedRadius) {
        const dx = clampedRadius - localX;
        baseYOffset[i] = clampedRadius - Math.sqrt(Math.max(0, clampedRadius * clampedRadius - dx * dx));
      } else if (localX > width - clampedRadius) {
        const dx = localX - (width - clampedRadius);
        baseYOffset[i] = clampedRadius - Math.sqrt(Math.max(0, clampedRadius * clampedRadius - dx * dx));
      } else {
        baseYOffset[i] = 0;
      }
    } else {
      baseYOffset[i] = 0;
    }

    if (seedStarterDrift) {
      const t = i / Math.max(1, cols - 1);
      const edgeTaper = shape === 'floor' ? 1 : Math.sin(t * Math.PI);
      const wave =
        Math.sin(t * 9.5 + top * 0.03) * 0.35 +
        Math.sin(t * 21.0 + left * 0.02) * 0.2 +
        0.55;
      if (shape === 'floor') {
        heights[i] = Math.max(4, (7 + wave * 9) * (0.85 + 0.15 * Math.sin(t * 5.2)));
      } else if (shape === 'circle') {
        const arcMask = Math.pow(Math.max(0, Math.sin(t * Math.PI)), 1.7);
        heights[i] = Math.max(0, (4 + wave * 6.5) * arcMask);
      } else {
        heights[i] = Math.max(0, (3.2 + wave * 6.2) * Math.pow(edgeTaper, 0.48));
      }
    }
  }

  return {
    id,
    shape,
    left,
    right,
    top,
    width,
    height,
    borderRadius: clampedRadius,
    cellSize: CELL_SIZE,
    heights,
    baseYOffset,
    seenStamp: stamp,
  };
}

export function getLedgeBaseY(ledge: SnowLedge, x: number): number {
  const idxFloat = Math.max(0, Math.min(ledge.heights.length - 1, (x - ledge.left) / ledge.cellSize));
  const i0 = Math.floor(idxFloat);
  const i1 = Math.min(ledge.heights.length - 1, i0 + 1);
  const frac = idxFloat - i0;
  return ledge.top + ledge.baseYOffset[i0] * (1 - frac) + ledge.baseYOffset[i1] * frac;
}

export function getLedgeSnowHeight(ledge: SnowLedge, x: number): number {
  if (x < ledge.left || x > ledge.right) return 0;
  const idxFloat = Math.max(0, Math.min(ledge.heights.length - 1, (x - ledge.left) / ledge.cellSize));
  const i0 = Math.floor(idxFloat);
  const i1 = Math.min(ledge.heights.length - 1, i0 + 1);
  const frac = idxFloat - i0;
  return ledge.heights[i0] * (1 - frac) + ledge.heights[i1] * frac;
}

export function getLedgeSurfaceY(ledge: SnowLedge, x: number): number {
  return getLedgeBaseY(ledge, x) - getLedgeSnowHeight(ledge, x);
}

export function depositSnowOnLedge(ledge: SnowLedge, x: number, amount: number, spreadCells = 2.6): void {
  const maxH = ledge.shape === 'floor' ? 68 : ledge.shape === 'circle' ? 28 : 38;
  const centerIdx = (x - ledge.left) / ledge.cellSize;
  const r = Math.ceil(spreadCells * 1.4);
  const start = Math.max(0, Math.floor(centerIdx - r));
  const end = Math.min(ledge.heights.length - 1, Math.ceil(centerIdx + r));
  for (let i = start; i <= end; i++) {
    const dist = Math.abs(i - centerIdx);
    const weight = Math.exp(-(dist * dist) / (2 * spreadCells * spreadCells * 0.45));
    ledge.heights[i] = Math.min(maxH, ledge.heights[i] + amount * weight);
  }
}

export function carveSnowFromLedge(ledge: SnowLedge, x: number, halfWidth: number, maxTake: number): number {
  const start = Math.max(0, Math.floor((x - halfWidth - ledge.left) / ledge.cellSize));
  const end = Math.min(ledge.heights.length - 1, Math.ceil((x + halfWidth - ledge.left) / ledge.cellSize));
  let taken = 0;
  for (let i = start; i <= end; i++) {
    const cellX = ledge.left + i * ledge.cellSize;
    const normDist = Math.abs(cellX - x) / Math.max(1, halfWidth);
    if (normDist > 1) continue;
    const factor = Math.cos(normDist * Math.PI * 0.5);
    const avail = ledge.heights[i];
    if (avail <= 0.15) continue;
    const take = Math.min(avail, maxTake * factor);
    ledge.heights[i] = Math.max(0, avail - take);
    taken += take * ledge.cellSize;
  }
  return taken;
}

export function createImpactCrater(ledge: SnowLedge, x: number, radius: number, depth: number): void {
  const start = Math.max(0, Math.floor((x - radius * 1.55 - ledge.left) / ledge.cellSize));
  const end = Math.min(ledge.heights.length - 1, Math.ceil((x + radius * 1.55 - ledge.left) / ledge.cellSize));
  const maxH = ledge.shape === 'floor' ? 72 : 40;
  for (let i = start; i <= end; i++) {
    const cellX = ledge.left + i * ledge.cellSize;
    const dist = Math.abs(cellX - x) / Math.max(1, radius);
    if (dist < 0.85) {
      const carve = Math.cos((dist / 0.85) * Math.PI * 0.5) * depth;
      ledge.heights[i] = Math.max(0, ledge.heights[i] - carve);
    } else if (dist < 1.55) {
      const rim = Math.sin(((dist - 0.85) / 0.7) * Math.PI) * depth * 0.48;
      ledge.heights[i] = Math.min(maxH, ledge.heights[i] + rim);
    }
  }
}

export function relaxLedgeSnow(ledge: SnowLedge): void {
  const h = ledge.heights;
  const n = h.length;
  if (n < 3) return;
  const maxSlope = ledge.shape === 'circle' ? 1.55 : 1.75;
  const transfer = 0.28;

  // Forward pass
  for (let i = 0; i < n - 1; i++) {
    const slope = (h[i] - ledge.baseYOffset[i]) - (h[i + 1] - ledge.baseYOffset[i + 1]);
    // Actually relax pure thickness against local height slope gently
    const diff = h[i] - h[i + 1];
    if (diff > maxSlope && h[i] > 0.2) {
      const move = (diff - maxSlope) * transfer;
      h[i] -= move;
      h[i + 1] += move;
    } else if (-diff > maxSlope && h[i + 1] > 0.2) {
      const move = (-diff - maxSlope) * transfer;
      h[i + 1] -= move;
      h[i] += move;
    }
    void slope;
  }

  // Taper very edge cells on elevated ledges so snow doesn't form sharp vertical walls
  if (ledge.shape !== 'floor') {
    h[0] *= 0.82;
    h[n - 1] *= 0.82;
    if (n > 4) {
      h[1] = Math.min(h[1], h[2] + 2.2);
      h[n - 2] = Math.min(h[n - 2], h[n - 3] + 2.2);
    }
    // Circle outer steep slopes naturally hold less snow
    if (ledge.shape === 'circle') {
      for (let i = 0; i < n; i++) {
        const t = i / Math.max(1, n - 1);
        const cap = 26 * Math.pow(Math.max(0, Math.sin(t * Math.PI)), 1.25);
        if (h[i] > cap) {
          h[i] += (cap - h[i]) * 0.14;
        }
      }
    }
  }
}

export function getSnowmanTier(ball: Snowball, byId: Map<number, Snowball>): number {
  let tier = 1;
  let cur: Snowball | undefined = ball;
  const visited = new Set<number>();
  while (cur && cur.bondParentId !== null && !visited.has(cur.bondParentId)) {
    visited.add(cur.bondParentId);
    const parent = byId.get(cur.bondParentId);
    if (!parent) break;
    tier++;
    cur = parent;
  }
  return tier;
}

export function getSnowmanChainSize(ball: Snowball, balls: Snowball[], byId: Map<number, Snowball>): {
  rootId: number;
  chain: Snowball[];
} {
  let root: Snowball = ball;
  const visited = new Set<number>();
  while (root.bondParentId !== null && !visited.has(root.bondParentId)) {
    visited.add(root.bondParentId);
    const p = byId.get(root.bondParentId);
    if (!p) break;
    root = p;
  }

  const chain: Snowball[] = [root];
  let current = root;
  while (chain.length < 5) {
    const child = balls.find((b) => b.bondParentId === current.id);
    if (!child) break;
    chain.push(child);
    current = child;
  }
  return { rootId: root.id, chain };
}

export function drawSnowLedge(ctx: CanvasRenderingContext2D, ledge: SnowLedge): void {
  const h = ledge.heights;
  const n = h.length;
  if (n < 2) return;

  // Quick bail if almost no snow on this ledge
  let maxH = 0;
  for (let i = 0; i < n; i++) {
    if (h[i] > maxH) maxH = h[i];
  }
  if (maxH < 0.7) return;

  // Build smooth top contour points
  const topXs: number[] = [];
  const topYs: number[] = [];
  const step = ledge.shape === 'floor' ? 2 : 1;

  for (let i = 0; i < n; i += step) {
    const x = Math.min(ledge.right, ledge.left + i * ledge.cellSize);
    const baseY = ledge.top + ledge.baseYOffset[i];
    topXs.push(x);
    topYs.push(baseY - h[i]);
  }
  if ((n - 1) % step !== 0) {
    topXs.push(ledge.right);
    topYs.push(ledge.top + ledge.baseYOffset[n - 1] - h[n - 1]);
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(topXs[0], topYs[0]);

  for (let i = 1; i < topXs.length - 1; i++) {
    const xc = (topXs[i] + topXs[i + 1]) * 0.5;
    const yc = (topYs[i] + topYs[i + 1]) * 0.5;
    ctx.quadraticCurveTo(topXs[i], topYs[i], xc, yc);
  }
  ctx.lineTo(topXs[topXs.length - 1], topYs[topYs.length - 1]);

  // Close along the ledge's bottom contact surface so it hugs rounded corners & circles
  for (let i = n - 1; i >= 0; i -= step) {
    const x = Math.min(ledge.right, ledge.left + i * ledge.cellSize);
    const baseY = ledge.top + ledge.baseYOffset[i] + (ledge.shape === 'floor' ? 2 : 2.5);
    ctx.lineTo(x, baseY);
  }
  ctx.lineTo(ledge.left, ledge.top + ledge.baseYOffset[0] + 2);
  ctx.closePath();

  // Soft cool underside shadow for real tactile depth against dark CountTo cards
  ctx.shadowColor = ledge.shape === 'floor' ? 'rgba(15, 23, 42, 0.25)' : 'rgba(2, 6, 23, 0.35)';
  ctx.shadowBlur = ledge.shape === 'floor' ? 10 : 8;
  ctx.shadowOffsetY = ledge.shape === 'floor' ? -1 : 3;

  const grad = ctx.createLinearGradient(0, ledge.top - maxH, 0, ledge.top + (ledge.shape === 'circle' ? 16 : 6));
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
  grad.addColorStop(0.55, 'rgba(241, 245, 249, 0.96)');
  grad.addColorStop(1, 'rgba(203, 213, 225, 0.94)');
  ctx.fillStyle = grad;
  ctx.fill();

  // Crisp sunlit top snow ridge highlight (no harsh blur)
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.beginPath();
  ctx.moveTo(topXs[0], topYs[0]);
  for (let i = 1; i < topXs.length - 1; i++) {
    const xc = (topXs[i] + topXs[i + 1]) * 0.5;
    const yc = (topYs[i] + topYs[i + 1]) * 0.5;
    ctx.quadraticCurveTo(topXs[i], topYs[i], xc, yc);
  }
  ctx.lineTo(topXs[topXs.length - 1], topYs[topYs.length - 1]);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.restore();
}

export function drawSnowball(
  ctx: CanvasRenderingContext2D,
  ball: Snowball,
  tierIndex: number,
  totalInChain: number,
  timeSec: number,
  windForce: number,
  isHovered: boolean
): void {
  const r = ball.radius;
  const sx = ball.squash;
  const sy = 1 / Math.max(0.76, Math.min(1.3, sx));

  ctx.save();
  ctx.translate(ball.x, ball.y);
  ctx.globalAlpha = Math.max(0, Math.min(1, ball.ageOutAlpha));

  // Soft contact occlusion shadow directly beneath ball
  if (ball.resting || ball.bondParentId !== null) {
    ctx.save();
    ctx.scale(1, 0.34);
    const shGrad = ctx.createRadialGradient(0, r * 2.55, r * 0.1, 0, r * 2.55, r * 1.05);
    shGrad.addColorStop(0, 'rgba(15, 23, 42, 0.32)');
    shGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.arc(0, r * 2.55, r * 1.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw twig arms BEHIND the torso ball when part of a 3-ball snowman
  if (totalInChain === 3 && tierIndex === 1) {
    ctx.save();
    ctx.rotate(ball.bondOffsetX * 0.015);
    ctx.strokeStyle = '#5c3a21';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.8, r * 0.11);

    // Left twig arm
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, -r * 0.1);
    ctx.lineTo(-r * 1.75, -r * 0.72);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.2, r * 0.07);
    ctx.beginPath();
    ctx.moveTo(-r * 1.48, -r * 0.54);
    ctx.lineTo(-r * 1.62, -r * 0.94);
    ctx.moveTo(-r * 1.56, -r * 0.6);
    ctx.lineTo(-r * 1.92, -r * 0.56);
    ctx.stroke();

    // Right twig arm
    ctx.lineWidth = Math.max(1.8, r * 0.11);
    ctx.beginPath();
    ctx.moveTo(r * 0.85, -r * 0.1);
    ctx.lineTo(r * 1.72, -r * 0.68);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.2, r * 0.07);
    ctx.beginPath();
    ctx.moveTo(r * 1.44, -r * 0.5);
    ctx.lineTo(r * 1.58, -r * 0.9);
    ctx.moveTo(r * 1.52, -r * 0.56);
    ctx.lineTo(r * 1.88, -r * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  // Ball sphere with squash-and-stretch
  ctx.save();
  ctx.scale(sx, sy);

  // Outer drop shadow for separation against bright drifts
  ctx.shadowColor = isHovered ? 'rgba(186, 230, 253, 0.45)' : 'rgba(15, 23, 42, 0.28)';
  ctx.shadowBlur = isHovered ? 14 : 9;
  ctx.shadowOffsetY = 3;

  const sphereGrad = ctx.createRadialGradient(-r * 0.34, -r * 0.38, r * 0.08, 0, 0, r * 1.05);
  sphereGrad.addColorStop(0, '#ffffff');
  sphereGrad.addColorStop(0.55, '#f1f5f9');
  sphereGrad.addColorStop(0.84, '#d8e4f0');
  sphereGrad.addColorStop(1, '#b6c7d9');

  ctx.fillStyle = sphereGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Rotating crystalline snow grains (makes physical rolling unmistakable!)
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
  ctx.clip();
  ctx.rotate(ball.angle);
  for (let i = 0; i < ball.grains.length; i++) {
    const g = ball.grains[i];
    ctx.fillStyle = i % 2 === 0 ? `rgba(148, 163, 184, ${g.a})` : `rgba(255, 255, 255, ${g.a + 0.28})`;
    ctx.beginPath();
    ctx.arc(g.ox * r, g.oy * r, g.r * r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Subtle rim highlight
  ctx.strokeStyle = isHovered ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.55)';
  ctx.lineWidth = isHovered ? 1.6 : 1;
  ctx.beginPath();
  ctx.arc(0, 0, r - 0.5, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle warm top-light bounce on bottom snowballs
  if (totalInChain >= 2) {
    const faceAngle = ball.bondParentId !== null ? ball.bondOffsetX * 0.012 : 0;
    ctx.save();
    ctx.rotate(faceAngle);

    // HEAD decorations (top ball of a 2- or 3-ball snowman)
    if (tierIndex === totalInChain - 1) {
      // Coal eyes
      const eyeY = -r * 0.2;
      const eyeX = r * 0.3;
      const eyeR = Math.max(1.5, r * 0.105);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-eyeX, eyeY, eyeR, 0, Math.PI * 2);
      ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();
      // Tiny eye catchlights
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(-eyeX - eyeR * 0.28, eyeY - eyeR * 0.28, eyeR * 0.3, 0, Math.PI * 2);
      ctx.arc(eyeX - eyeR * 0.28, eyeY - eyeR * 0.28, eyeR * 0.3, 0, Math.PI * 2);
      ctx.fill();

      // Rosy cold cheeks
      ctx.fillStyle = 'rgba(244, 114, 182, 0.24)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.44, r * 0.08, r * 0.16, r * 0.09, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.44, r * 0.08, r * 0.16, r * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();

      // Smiling coal pebbles
      ctx.fillStyle = '#1e293b';
      const smileDots = 5;
      for (let s = 0; s < smileDots; s++) {
        const a = Math.PI * 0.24 + (s / (smileDots - 1)) * Math.PI * 0.52;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.46, Math.sin(a) * r * 0.42 + r * 0.04, Math.max(1.0, r * 0.055), 0, Math.PI * 2);
        ctx.fill();
      }

      // Orange carrot nose pointing slightly right
      const noseGrad = ctx.createLinearGradient(0, -r * 0.06, r * 0.78, r * 0.1);
      noseGrad.addColorStop(0, '#fb923c');
      noseGrad.addColorStop(1, '#c2410c');
      ctx.fillStyle = noseGrad;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.07);
      ctx.lineTo(r * 0.78, r * 0.06);
      ctx.lineTo(0, r * 0.12);
      ctx.closePath();
      ctx.fill();

      // Cozy miniature dark felt top hat with red ribbon on 3-ball snowman
      if (totalInChain === 3) {
        ctx.save();
        ctx.translate(0, -r * 0.88);
        ctx.rotate(ball.hatTilt);
        // Brim
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(-r * 0.88, -r * 0.12, r * 1.76, r * 0.22, r * 0.08);
        ctx.fill();
        // Crown
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(-r * 0.56, -r * 0.92, r * 1.12, r * 0.86, [r * 0.14, r * 0.14, 0, 0]);
        ctx.fill();
        // Red satin hatband
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-r * 0.56, -r * 0.28, r * 1.12, r * 0.18);
        // Subtle crown specular
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(-r * 0.36, -r * 0.82, r * 0.16, r * 0.48);
        ctx.restore();
      }
    }

    // TORSO buttons & cozy swaying red knit scarf (middle ball of 3-ball OR bottom of 2-ball)
    if ((totalInChain === 3 && tierIndex === 1) || (totalInChain === 2 && tierIndex === 0)) {
      ctx.fillStyle = '#0f172a';
      const btnOffsets = totalInChain === 3 ? [-0.26, 0.12, 0.5] : [-0.15, 0.25];
      for (const oy of btnOffsets) {
        ctx.beginPath();
        ctx.arc(0, oy * r, Math.max(1.5, r * 0.095), 0, Math.PI * 2);
        ctx.fill();
      }

      if (totalInChain === 3) {
        const wave = Math.sin(timeSec * 3.1 + ball.scarfWave) * (0.12 + Math.abs(windForce) * 0.008);
        ctx.save();
        ctx.translate(0, -r * 0.72);
        // Hanging fluttering tail
        ctx.save();
        ctx.translate(r * 0.45, r * 0.06);
        ctx.rotate(0.18 + wave + windForce * 0.004);
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.roundRect(-r * 0.17, 0, r * 0.34, r * 0.92, r * 0.1);
        ctx.fill();
        // Gold stripe on scarf tail
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-r * 0.17, r * 0.62, r * 0.34, r * 0.09);
        ctx.restore();
        // Neck wrap
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.roundRect(-r * 0.84, -r * 0.14, r * 1.68, r * 0.32, r * 0.14);
        ctx.fill();
        // Wrap knit highlight
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.roundRect(-r * 0.65, -r * 0.09, r * 1.3, r * 0.08, r * 0.04);
        ctx.fill();
        ctx.restore();
      }
    }

    // Bottom ball subtle coal pebbles on 3-ball snowman
    if (totalInChain === 3 && tierIndex === 0) {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(0, -r * 0.18, Math.max(1.5, r * 0.075), 0, Math.PI * 2);
      ctx.arc(0, r * 0.28, Math.max(1.5, r * 0.075), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}

export function drawLooseHat(ctx: CanvasRenderingContext2D, hat: LooseHat): void {
  const alpha = Math.max(0, Math.min(1, hat.life < 1.2 ? hat.life / 1.2 : 1));
  const r = hat.scale;
  ctx.save();
  ctx.translate(hat.x, hat.y);
  ctx.rotate(hat.angle);
  ctx.globalAlpha = alpha;

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(-r * 0.88, -r * 0.12, r * 1.76, r * 0.22, r * 0.08);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(-r * 0.56, -r * 0.92, r * 1.12, r * 0.86, [r * 0.14, r * 0.14, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(-r * 0.56, -r * 0.28, r * 1.12, r * 0.18);
  ctx.restore();
}

export function drawGiftBox(ctx: CanvasRenderingContext2D, gift: GiftBox, timeSec: number): void {
  const s = gift.size;
  const openT = gift.openingProgress;

  ctx.save();
  ctx.translate(gift.x, gift.y);
  ctx.globalAlpha = Math.max(0, gift.fadeOut * (1 - Math.max(0, openT - 0.55) / 0.45));

  // Parachute while drifting slowly from Santa's sleigh
  if (gift.hasParachute && !gift.resting && !gift.opened) {
    const sway = Math.sin(timeSec * 3.8 + gift.swayPhase) * 0.14;
    ctx.save();
    ctx.rotate(sway);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-s * 0.45, -s * 0.4);
    ctx.lineTo(-s * 0.92, -s * 1.35);
    ctx.moveTo(s * 0.45, -s * 0.4);
    ctx.lineTo(s * 0.92, -s * 1.35);
    ctx.stroke();

    const chuteGrad = ctx.createRadialGradient(-s * 0.2, -s * 1.65, 2, 0, -s * 1.35, s * 1.1);
    chuteGrad.addColorStop(0, '#fff7ed');
    chuteGrad.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = chuteGrad;
    ctx.beginPath();
    ctx.arc(0, -s * 1.35, s * 0.96, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.rotate(gift.angle);

  // Subtle shadow on resting gift
  if (gift.resting) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.52, s * 0.62, s * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Gift body
  ctx.fillStyle = gift.boxColor;
  ctx.beginPath();
  ctx.roundRect(-s * 0.5, -s * 0.34, s, s * 0.84, 3);
  ctx.fill();

  // Vertical satin ribbon
  ctx.fillStyle = gift.ribbonColor;
  ctx.fillRect(-s * 0.11, -s * 0.34, s * 0.22, s * 0.84);

  // Lid pops up & tilts when opened
  ctx.save();
  ctx.translate(0, -s * 0.34 - openT * s * 0.9);
  ctx.rotate(openT * 0.7);
  ctx.fillStyle = gift.lidColor;
  ctx.beginPath();
  ctx.roundRect(-s * 0.56, -s * 0.18, s * 1.12, s * 0.22, 2.5);
  ctx.fill();
  ctx.fillStyle = gift.ribbonColor;
  ctx.fillRect(-s * 0.12, -s * 0.18, s * 0.24, s * 0.22);

  // Cute ribbon bow loops
  ctx.strokeStyle = gift.ribbonColor;
  ctx.lineWidth = Math.max(1.8, s * 0.09);
  ctx.beginPath();
  ctx.ellipse(-s * 0.18, -s * 0.26, s * 0.16, s * 0.1, -0.45, 0, Math.PI * 2);
  ctx.ellipse(s * 0.18, -s * 0.26, s * 0.16, s * 0.1, 0.45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Subtle rim highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(-s * 0.5, -s * 0.34, s, s * 0.84, 3);
  ctx.stroke();

  ctx.restore();
}

export function drawSantaSleigh(ctx: CanvasRenderingContext2D, santa: SantaFlyby): void {
  // Draw soft golden stardust wake behind the sleigh
  for (let i = 0; i < santa.trail.length; i++) {
    const t = santa.trail[i];
    ctx.save();
    ctx.fillStyle = `rgba(254, 240, 138, ${t.alpha})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const bobY = Math.sin(santa.phase * 2.2) * 8;
  ctx.save();
  ctx.translate(santa.x, santa.baseY + bobY);
  ctx.scale(santa.dir, 1);

  // Subtle warm atmospheric halo around sleigh + Rudolph
  const sleighHalo = ctx.createRadialGradient(25, -10, 6, 25, -10, 95);
  sleighHalo.addColorStop(0, 'rgba(254, 240, 138, 0.22)');
  sleighHalo.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = sleighHalo;
  ctx.beginPath();
  ctx.arc(25, -10, 95, 0, Math.PI * 2);
  ctx.fill();

  // Golden harness reins from sleigh to reindeer
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(26, -6);
  ctx.quadraticCurveTo(60, -14, 98, -10);
  ctx.quadraticCurveTo(126, -6, 152, -12);
  ctx.stroke();

  // Draw 2 leaping reindeer (front lead Rudolph + back teammate)
  const drawReindeer = (rx: number, ry: number, phaseOffset: number, isRudolph: boolean) => {
    const stride = Math.sin(santa.phase * 7.2 + phaseOffset);
    ctx.save();
    ctx.translate(rx, ry + stride * 3.5);
    ctx.rotate(-0.08 + stride * 0.08);

    // Legs
    ctx.strokeStyle = '#5c341f';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    // Back legs
    ctx.moveTo(-10, 4);
    ctx.lineTo(-18 - stride * 5, 16);
    ctx.moveTo(-7, 5);
    ctx.lineTo(-13 + stride * 4, 15);
    // Front legs
    ctx.moveTo(10, 3);
    ctx.lineTo(18 + stride * 6, 13);
    ctx.moveTo(7, 4);
    ctx.lineTo(14 - stride * 4, 15);
    ctx.stroke();

    // Torso
    ctx.fillStyle = '#783f22';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 7.5, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // Tail
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(-14, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Neck & head
    ctx.fillStyle = '#8b4a2b';
    ctx.beginPath();
    ctx.moveTo(9, -2);
    ctx.lineTo(18, -14);
    ctx.lineTo(24, -10);
    ctx.lineTo(14, 3);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(22, -13, 6.5, 4.2, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Antlers
    ctx.strokeStyle = '#452414';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(19, -16);
    ctx.lineTo(15, -26);
    ctx.moveTo(16.5, -22);
    ctx.lineTo(11, -24);
    ctx.moveTo(21, -16);
    ctx.lineTo(22, -27);
    ctx.moveTo(21.6, -22);
    ctx.lineTo(26, -24);
    ctx.stroke();

    // Red harness bell collar
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(10, -4);
    ctx.lineTo(16, 2);
    ctx.stroke();

    // Rudolph glowing red nose!
    if (isRudolph) {
      const noseGlow = ctx.createRadialGradient(29, -12, 0.5, 29, -12, 13);
      noseGlow.addColorStop(0, 'rgba(248, 113, 113, 0.95)');
      noseGlow.addColorStop(0.4, 'rgba(239, 68, 68, 0.45)');
      noseGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = noseGlow;
      ctx.beginPath();
      ctx.arc(29, -12, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(28.5, -12, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  drawReindeer(86, -12, 0, false);
  drawReindeer(144, -14, 1.5, true);

  // Gift sack overflowing in back of sleigh
  ctx.save();
  ctx.fillStyle = '#92400e';
  ctx.beginPath();
  ctx.ellipse(-26, -12, 14, 16, -0.25, 0, Math.PI * 2);
  ctx.fill();
  // Little colorful boxes poking out
  ctx.fillStyle = '#14b8a6';
  ctx.fillRect(-35, -30, 11, 11);
  ctx.fillStyle = '#fcd34d';
  ctx.fillRect(-30.5, -30, 2.2, 11);
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(-23, -33, 9, 9);
  ctx.restore();

  // Santa Claus sitting inside sleigh
  ctx.save();
  ctx.translate(-2, -16);
  // Red coat body
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.ellipse(0, 2, 11, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Waving arm tossing gifts
  const wave = Math.sin(santa.phase * 5.2) * 0.35;
  ctx.save();
  ctx.translate(6, -3);
  ctx.rotate(-0.6 + wave);
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.roundRect(0, -3.5, 13, 6.5, 3);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(12, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Head
  ctx.fillStyle = '#fed7aa';
  ctx.beginPath();
  ctx.arc(2, -12, 7.2, 0, Math.PI * 2);
  ctx.fill();
  // Fluffy white beard
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(3.5, -7, 7.5, 5.5, 0.1, 0, Math.PI);
  ctx.fill();
  // Red Santa hat + fluttering tip & pom-pom
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(-5.5, -14);
  ctx.quadraticCurveTo(-2, -26, -15, -20 + Math.sin(santa.phase * 8) * 2.5);
  ctx.lineTo(-4, -17);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(-6.5, -16.5, 15.5, 4.2, 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-15.5, -19.5 + Math.sin(santa.phase * 8) * 2.5, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Golden curved sleigh runners
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-42, 16);
  ctx.lineTo(24, 16);
  ctx.quadraticCurveTo(40, 16, 40, 4);
  ctx.quadraticCurveTo(39, -3, 33, -1);
  ctx.stroke();

  // Runner struts
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, 16);
  ctx.lineTo(-22, 6);
  ctx.moveTo(14, 16);
  ctx.lineTo(14, 6);
  ctx.stroke();

  // Crimson & gold sleigh body
  const bodyGrad = ctx.createLinearGradient(0, -14, 0, 10);
  bodyGrad.addColorStop(0, '#ef4444');
  bodyGrad.addColorStop(1, '#991b1b');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-42, -8);
  ctx.quadraticCurveTo(-40, 9, -22, 9);
  ctx.lineTo(18, 9);
  ctx.quadraticCurveTo(30, 9, 32, -8);
  ctx.quadraticCurveTo(22, -4, 12, -2);
  ctx.lineTo(-10, -2);
  ctx.quadraticCurveTo(-24, -14, -42, -8);
  ctx.closePath();
  ctx.fill();

  // Gold trim rail
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Warm glowing brass lantern at front prow
  const lanternGlow = ctx.createRadialGradient(34, -8, 1, 34, -8, 16);
  lanternGlow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
  lanternGlow.addColorStop(0.45, 'rgba(251, 191, 36, 0.35)');
  lanternGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = lanternGlow;
  ctx.beginPath();
  ctx.arc(34, -8, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(34, -8, 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
