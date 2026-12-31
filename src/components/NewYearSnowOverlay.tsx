import React, { useEffect, useRef } from 'react';
import {
  CELL_SIZE,
  GIFT_PALETTES,
  GRAVITY,
  MAX_BALL_RADIUS,
  MAX_GIFTS,
  MAX_SNOWBALLS,
  MIN_BALL_RADIUS,
  SNOW_BOND_BREAK_SPEED,
  SNOW_SHATTER_SPEED,
  GiftBox,
  LooseHat,
  SantaFlyby,
  SnowLedge,
  SnowParticle,
  Snowball,
  Snowflake,
  buildLedgeGeometry,
  carveSnowFromLedge,
  createImpactCrater,
  createSnowballGrains,
  depositSnowOnLedge,
  drawGiftBox,
  drawLooseHat,
  drawSantaSleigh,
  drawSnowLedge,
  drawSnowball,
  getLedgeBaseY,
  getLedgeSnowHeight,
  getLedgeSurfaceY,
  getSnowmanChainSize,
  getSnowmanTier,
  relaxLedgeSnow,
} from '../utils/snowPhysics';

interface NewYearSnowOverlayProps {
  /** Whether pointer interaction with snow/snowballs/gifts is currently allowed */
  interactive?: boolean;
}

interface DragState {
  ballId: number;
  pointerId: number;
  lastX: number;
  lastY: number;
  targetX: number;
  targetY: number;
  samples: Array<{ x: number; y: number; t: number }>;
  startedFromDrift: boolean;
}

function isInteractiveDomTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'button, a, input, textarea, select, label, [role="button"], [role="slider"], [data-snow-ignore="true"], [contenteditable="true"]'
    )
  );
}

export const NewYearSnowOverlay: React.FC<NewYearSnowOverlayProps> = ({
  interactive = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const interactiveRef = useRef<boolean>(interactive);
  interactiveRef.current = interactive;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Pre-render soft bokeh snowflake sprite once (way faster than per-flake gradients)
    const bokehSprite = document.createElement('canvas');
    bokehSprite.width = 32;
    bokehSprite.height = 32;
    const bCtx = bokehSprite.getContext('2d');
    if (bCtx) {
      const g = bCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(255, 255, 255, 1)');
      g.addColorStop(0.45, 'rgba(232, 244, 255, 0.7)');
      g.addColorStop(1, 'rgba(224, 242, 254, 0)');
      bCtx.fillStyle = g;
      bCtx.fillRect(0, 0, 32, 32);
    }

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      syncLedges(true);
    };

    const elementIds = new WeakMap<Element, string>();
    let nextElementId = 1;
    let nextBallId = 1;
    let nextGiftId = 1;
    let syncStamp = 1;

    let ledges: SnowLedge[] = [];
    const ledgeMap = new Map<string, SnowLedge>();
    const snowballs: Snowball[] = [];
    const particles: SnowParticle[] = [];
    const looseHats: LooseHat[] = [];
    const gifts: GiftBox[] = [];

    let hoveredBallId: number | null = null;
    let hoveredGiftId: number | null = null;
    let cursorMode: '' | 'grab' | 'grabbing' | 'pointer' = '';
    let drag: DragState | null = null;

    const setCursor = (mode: '' | 'grab' | 'grabbing' | 'pointer') => {
      if (cursorMode === mode) return;
      cursorMode = mode;
      if (document.body) {
        document.body.style.cursor = mode;
      }
    };

    const setDraggingFlag = (active: boolean) => {
      if (!document.body) return;
      if (active) {
        document.body.dataset.snowDragging = 'true';
      } else {
        delete document.body.dataset.snowDragging;
      }
    };

    const syncLedges = (forceReseedFloor = false) => {
      syncStamp++;
      const nextLedges: SnowLedge[] = [];

      // 1. Floor ledge spanning full bottom of viewport
      const existingFloor = ledgeMap.get('__floor__');
      if (
        existingFloor &&
        !forceReseedFloor &&
        Math.abs(existingFloor.width - width) < 4 &&
        Math.abs(existingFloor.top - height) < 4
      ) {
        existingFloor.seenStamp = syncStamp;
        nextLedges.push(existingFloor);
      } else {
        const floor = buildLedgeGeometry(
          '__floor__',
          'floor',
          0,
          width,
          height,
          40,
          0,
          syncStamp,
          true
        );
        // Preserve previous floor snow height proportionally if resizing
        if (existingFloor) {
          for (let i = 0; i < floor.heights.length; i++) {
            const norm = i / Math.max(1, floor.heights.length - 1);
            const oldIdx = Math.min(
              existingFloor.heights.length - 1,
              Math.floor(norm * (existingFloor.heights.length - 1))
            );
            floor.heights[i] = existingFloor.heights[oldIdx];
          }
        }
        ledgeMap.set('__floor__', floor);
        nextLedges.push(floor);
      }

      // 2. Discover visible clock/countdown surfaces via [data-snow-surface="true"]
      const els = document.querySelectorAll('[data-snow-surface="true"]');
      for (let i = 0; i < els.length; i++) {
        const el = els[i];
        const rect = el.getBoundingClientRect();
        // Skip hidden, tiny, or off-screen elements
        if (
          rect.width < 42 ||
          rect.height < 42 ||
          rect.bottom < 0 ||
          rect.top > height - 24 ||
          rect.right < 0 ||
          rect.left > width
        ) {
          continue;
        }
        // Check ancestor opacity/visibility cleanly
        const style = window.getComputedStyle(el);
        if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) < 0.15) {
          continue;
        }

        let id = elementIds.get(el);
        if (!id) {
          id = `surface-${nextElementId++}`;
          elementIds.set(el, id);
        }

        const shapeAttr = el.getAttribute('data-snow-shape');
        const shape = shapeAttr === 'circle' ? 'circle' : 'rect';
        const radAttr = Number(el.getAttribute('data-snow-radius'));
        const borderRadius = Number.isFinite(radAttr) && radAttr > 0 ? radAttr : shape === 'circle' ? rect.width * 0.5 : 18;

        const existing = ledgeMap.get(id);
        const movedHard =
          !existing ||
          Math.abs(existing.width - rect.width) > 6 ||
          Math.abs(existing.height - rect.height) > 6;

        if (movedHard) {
          const fresh = buildLedgeGeometry(
            id,
            shape,
            rect.left,
            rect.right,
            rect.top,
            rect.height,
            borderRadius,
            syncStamp,
            true
          );
          if (existing) {
            for (let c = 0; c < fresh.heights.length; c++) {
              const norm = c / Math.max(1, fresh.heights.length - 1);
              const oldIdx = Math.min(
                existing.heights.length - 1,
                Math.floor(norm * (existing.heights.length - 1))
              );
              fresh.heights[c] = existing.heights[oldIdx];
            }
          }
          ledgeMap.set(id, fresh);
          nextLedges.push(fresh);
        } else {
          // Smoothly track minor layout shifts (e.g. fullscreen/scroll/digit bounce)
          const dx = rect.left - existing.left;
          const dy = rect.top - existing.top;
          existing.left = rect.left;
          existing.right = rect.right;
          existing.top = rect.top;
          existing.width = rect.width;
          existing.height = rect.height;
          existing.seenStamp = syncStamp;
          if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) {
            for (const b of snowballs) {
              if (b.ledgeId === existing.id && !b.isDragging) {
                b.x += dx;
                b.y += dy;
              }
            }
            for (const g of gifts) {
              if (g.ledgeId === existing.id) {
                g.x += dx;
                g.y += dy;
              }
            }
          }
          nextLedges.push(existing);
        }
      }

      // Drop snowballs/gifts resting on vanished ledges so they fall naturally
      const activeIds = new Set(nextLedges.map((l) => l.id));
      for (const b of snowballs) {
        if (b.ledgeId && !activeIds.has(b.ledgeId)) {
          b.ledgeId = null;
          b.resting = false;
        }
      }
      for (const g of gifts) {
        if (g.ledgeId && !activeIds.has(g.ledgeId)) {
          g.ledgeId = null;
          g.resting = false;
        }
      }
      // Clean stale entries from map
      for (const [k, v] of ledgeMap.entries()) {
        if (v.seenStamp !== syncStamp && k !== '__floor__') {
          ledgeMap.delete(k);
        }
      }

      ledges = nextLedges;
    };

    const spawnSnowBurst = (
      x: number,
      y: number,
      count: number,
      speedMin: number,
      speedMax: number,
      baseVx = 0,
      baseVy = -60
    ) => {
      if (particles.length > 420) return;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        particles.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 8,
          vx: baseVx + Math.cos(angle) * speed,
          vy: baseVy + Math.sin(angle) * speed - 40,
          radius: 1.4 + Math.random() * 2.8,
          alpha: 0.78 + Math.random() * 0.22,
          life: 0.5 + Math.random() * 0.9,
          maxLife: 1.4,
          color: Math.random() > 0.25 ? '#ffffff' : '#dbeafe',
          gravity: 580 + Math.random() * 260,
          kind: 'snow',
        });
      }
    };

    const spawnGiftCelebration = (x: number, y: number, primary: string, secondary: string) => {
      const colors = [primary, secondary, '#fde047', '#ffffff', '#fb7185', '#34d399'];
      for (let i = 0; i < 34; i++) {
        const angle = -Math.PI * 0.92 + Math.random() * Math.PI * 0.84;
        const speed = 130 + Math.random() * 280;
        const isSparkle = i % 3 === 0;
        particles.push({
          x,
          y: y - 4,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 50,
          radius: isSparkle ? 2.2 + Math.random() * 2.4 : 2,
          alpha: 1,
          life: 0.9 + Math.random() * 0.8,
          maxLife: 1.7,
          color: colors[i % colors.length],
          gravity: isSparkle ? 220 : 380,
          kind: isSparkle ? 'sparkle' : 'confetti',
          angle: Math.random() * Math.PI * 2,
          angularVel: (Math.random() - 0.5) * 14,
          w: 5 + Math.random() * 5,
          h: 2.8 + Math.random() * 2.8,
        });
      }
    };

    const detachSnowmanFrom = (ball: Snowball, impulseVx: number, impulseVy: number) => {
      const byId = new Map(snowballs.map((b) => [b.id, b]));
      const info = getSnowmanChainSize(ball, snowballs, byId);
      const startIdx = info.chain.findIndex((b) => b.id === ball.id);
      const wasThreeBall = info.chain.length === 3;

      // Break bond on hit ball and everything stacked above it
      for (let i = Math.max(0, startIdx); i < info.chain.length; i++) {
        const part = info.chain[i];
        const tierBoost = 1 + (i - startIdx) * 0.35;
        const wasBonded = part.bondParentId !== null;
        part.bondParentId = null;
        part.ledgeId = null;
        part.resting = false;
        part.vx += impulseVx * (0.65 + Math.random() * 0.35) * tierBoost + (Math.random() - 0.5) * 140;
        part.vy += impulseVy * (0.55 + Math.random() * 0.35) - (wasBonded ? 130 + i * 55 : 70);
        part.angularVel += (Math.random() - 0.5) * 10 + impulseVx * 0.015;
        part.squash = 1.24;
        spawnSnowBurst(part.x, part.y, 10, 50, 190, part.vx * 0.25, -90);
      }

      // Pop the miniature top hat loose when a 3-ball snowman's head is knocked free!
      if (wasThreeBall && startIdx <= 2 && looseHats.length < 6) {
        const head = info.chain[2];
        looseHats.push({
          x: head.x,
          y: head.y - head.radius * 0.95,
          vx: impulseVx * 0.55 + (Math.random() - 0.5) * 130,
          vy: -240 - Math.random() * 110,
          angle: head.hatTilt,
          angularVel: (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 6),
          scale: head.radius,
          life: 6.5,
          maxLife: 6.5,
          resting: false,
        });
      }
    };

    const enforceSnowballLimit = () => {
      while (snowballs.length > MAX_SNOWBALLS) {
        const idx = snowballs.findIndex((b) => !b.isDragging && b.bondParentId === null);
        if (idx === -1) break;
        const removed = snowballs.splice(idx, 1)[0];
        // Detach any child referencing removed ball
        for (const b of snowballs) {
          if (b.bondParentId === removed.id) {
            b.bondParentId = null;
            b.resting = false;
          }
        }
      }
    };

    // Hit-test helpers
    const findGiftAt = (x: number, y: number): GiftBox | null => {
      for (let i = gifts.length - 1; i >= 0; i--) {
        const g = gifts[i];
        if (g.opened) continue;
        const pad = g.size * 0.72;
        if (Math.abs(x - g.x) <= pad && Math.abs(y - g.y) <= pad) {
          return g;
        }
      }
      return null;
    };

    const findSnowballAt = (x: number, y: number): Snowball | null => {
      for (let i = snowballs.length - 1; i >= 0; i--) {
        const b = snowballs[i];
        const dx = x - b.x;
        const dy = y - b.y;
        const hitR = b.radius + 7;
        if (dx * dx + dy * dy <= hitR * hitR) {
          return b;
        }
      }
      return null;
    };

    const findDriftAt = (x: number, y: number): SnowLedge | null => {
      // Check elevated ledges first so clock snow takes priority over floor
      for (let i = ledges.length - 1; i >= 0; i--) {
        const l = ledges[i];
        if (x < l.left + 4 || x > l.right - 4) continue;
        const h = getLedgeSnowHeight(l, x);
        if (h < 1.2) continue;
        const surfY = getLedgeSurfaceY(l, x);
        const baseY = getLedgeBaseY(l, x);
        if (y >= surfY - 22 && y <= baseY + 14) {
          return l;
        }
      }
      return null;
    };

    // Pointer Event Handlers (non-blocking for normal UI buttons/controls!)
    const handlePointerDown = (e: PointerEvent) => {
      if (!interactiveRef.current || e.button !== 0) return;
      if (isInteractiveDomTarget(e.target)) return;

      const x = e.clientX;
      const y = e.clientY;

      // 1. Clicking a wrapped gift pops it open!
      const gift = findGiftAt(x, y);
      if (gift) {
        gift.opened = true;
        gift.hasParachute = false;
        spawnGiftCelebration(gift.x, gift.y, gift.boxColor, gift.ribbonColor);
        e.preventDefault();
        return;
      }

      // 2. Grabbing an existing snowball (or snowman piece)
      const ball = findSnowballAt(x, y);
      if (ball) {
        // Unbond cleanly from parent so you can lift a head off a snowman!
        if (ball.bondParentId !== null) {
          ball.bondParentId = null;
        }
        // Any ball sitting ABOVE this one falls naturally when you yank out its support
        for (const other of snowballs) {
          if (other.bondParentId === ball.id) {
            other.bondParentId = null;
            other.resting = false;
            other.vy = -40;
          }
        }
        ball.isDragging = true;
        ball.isRollingOnLedge = false;
        ball.resting = false;
        ball.ledgeId = null;
        ball.vx = 0;
        ball.vy = 0;
        drag = {
          ballId: ball.id,
          pointerId: e.pointerId,
          lastX: x,
          lastY: y,
          targetX: x,
          targetY: y,
          samples: [{ x, y, t: performance.now() }],
          startedFromDrift: false,
        };
        setCursor('grabbing');
        setDraggingFlag(true);
        e.preventDefault();
        return;
      }

      // 3. Dragging on any snowdrift scoops & rolls a growing snowball!
      const drift = findDriftAt(x, y);
      if (drift) {
        const surfY = getLedgeSurfaceY(drift, x);
        const startR = MIN_BALL_RADIUS;
        const fresh: Snowball = {
          id: nextBallId++,
          x,
          y: Math.min(surfY - startR * 0.5, y),
          vx: 0,
          vy: 0,
          radius: startR,
          angle: 0,
          angularVel: 0,
          seed: Math.random() * 1000,
          isDragging: true,
          isRollingOnLedge: true,
          ledgeId: drift.id,
          resting: false,
          bondParentId: null,
          bondOffsetX: 0,
          squash: 1.06,
          squashVel: 0,
          scarfWave: Math.random() * Math.PI * 2,
          hatTilt: 0,
          hatTiltVel: 0,
          grains: createSnowballGrains(nextBallId),
          createdAt: performance.now(),
          ageOutAlpha: 1,
        };
        // Take a tiny initial scoop so rolling immediately feels responsive
        carveSnowFromLedge(drift, x, 10, 2.2);
        spawnSnowBurst(x, surfY, 4, 20, 60, 0, -45);
        snowballs.push(fresh);
        enforceSnowballLimit();
        drag = {
          ballId: fresh.id,
          pointerId: e.pointerId,
          lastX: x,
          lastY: y,
          targetX: x,
          targetY: fresh.y,
          samples: [{ x, y: fresh.y, t: performance.now() }],
          startedFromDrift: true,
        };
        setCursor('grabbing');
        setDraggingFlag(true);
        e.preventDefault();
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const x = e.clientX;
      const y = e.clientY;

      if (drag && e.pointerId === drag.pointerId) {
        drag.targetX = x;
        drag.targetY = y;
        drag.samples.push({ x, y, t: performance.now() });
        if (drag.samples.length > 7) drag.samples.shift();
        e.preventDefault();
        return;
      }

      if (!interactiveRef.current || isInteractiveDomTarget(e.target)) {
        hoveredBallId = null;
        hoveredGiftId = null;
        setCursor('');
        return;
      }

      const gift = findGiftAt(x, y);
      if (gift) {
        hoveredGiftId = gift.id;
        hoveredBallId = null;
        setCursor('pointer');
        return;
      }
      hoveredGiftId = null;

      const ball = findSnowballAt(x, y);
      if (ball) {
        hoveredBallId = ball.id;
        setCursor('grab');
        return;
      }
      hoveredBallId = null;

      const drift = findDriftAt(x, y);
      setCursor(drift ? 'grab' : '');
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const ball = snowballs.find((b) => b.id === drag!.ballId);
      if (ball) {
        ball.isDragging = false;
        ball.isRollingOnLedge = false;

        // Compute smoothed release velocity from recent pointer samples
        const now = performance.now();
        const recent = drag.samples.filter((s) => now - s.t <= 140);
        let vx = 0;
        let vy = 0;
        if (recent.length >= 2) {
          const first = recent[0];
          const last = recent[recent.length - 1];
          const dt = Math.max(0.016, (last.t - first.t) / 1000);
          vx = (last.x - first.x) / dt;
          vy = (last.y - first.y) / dt;
        }
        // Clamp extreme launch speed for believable physics
        const speed = Math.hypot(vx, vy);
        const maxSpeed = 1280;
        if (speed > maxSpeed) {
          const k = maxSpeed / speed;
          vx *= k;
          vy *= k;
        }
        ball.vx = vx * 0.92;
        ball.vy = vy * 0.92;
        ball.angularVel = ball.vx / Math.max(10, ball.radius);

        // If gently released directly above another resting snowball, let gravity settle & snap into snowman!
        if (speed < 210) {
          const candidate = snowballs.find((other) => {
            if (other.id === ball.id || other.isDragging) return false;
            const dx = Math.abs(ball.x - other.x);
            const dy = other.y - ball.y;
            return (
              dx < other.radius * 0.78 &&
              dy > other.radius * 0.2 &&
              dy < other.radius + ball.radius + 32
            );
          });
          if (candidate) {
            const byId = new Map(snowballs.map((b) => [b.id, b]));
            if (
              getSnowmanTier(candidate, byId) < 3 &&
              candidate.radius >= ball.radius * 0.56
            ) {
              ball.bondParentId = candidate.id;
              ball.bondOffsetX = Math.max(-candidate.radius * 0.24, Math.min(candidate.radius * 0.24, ball.x - candidate.x));
              ball.vx = 0;
              ball.vy = 0;
              ball.resting = true;
              ball.ledgeId = null;
              ball.squash = 1.15;
              spawnSnowBurst(ball.x, candidate.y - candidate.radius * 0.85, 7, 25, 80, 0, -40);
            }
          }
        }
      }
      drag = null;
      setCursor('');
      setDraggingFlag(false);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: false });
    window.addEventListener('pointermove', handlePointerMove, { passive: false });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    // Snowflakes (persistent across CountTo — zero 1-minute cutoff!)
    const flakeCount = prefersReducedMotion
      ? 55
      : Math.min(200, Math.max(115, Math.round((width * height) / 9800)));

    const createFlake = (randomY: boolean): Snowflake => {
      const roll = Math.random();
      const layer: 0 | 1 | 2 = roll < 0.45 ? 0 : roll < 0.82 ? 1 : 2;
      const radius =
        layer === 0
          ? 0.9 + Math.random() * 0.9
          : layer === 1
          ? 1.7 + Math.random() * 1.4
          : 2.9 + Math.random() * 2.1;

      const speedScale = prefersReducedMotion ? 0.35 : 1;
      const speedY =
        (layer === 0
          ? 28 + Math.random() * 22
          : layer === 1
          ? 54 + Math.random() * 34
          : 82 + Math.random() * 44) * speedScale;

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -12 - Math.random() * 40,
        radius,
        speedY,
        speedX: (Math.random() - 0.38) * (layer === 0 ? 10 : 18) * speedScale,
        swayAmp: (layer === 0 ? 8 : layer === 1 ? 16 : 24) * speedScale,
        swayFreq: 0.45 + Math.random() * 0.85,
        phase: Math.random() * Math.PI * 2,
        opacity:
          layer === 0
            ? 0.28 + Math.random() * 0.26
            : layer === 1
            ? 0.50 + Math.random() * 0.28
            : 0.66 + Math.random() * 0.26,
        layer,
      };
    };

    const flakes: Snowflake[] = Array.from({ length: flakeCount }, (_, idx) =>
      createFlake(idx < flakeCount * 0.72)
    );

    // Santa Sleigh flyby state (first cozy pass ~12s after load, then every ~38-58s)
    const santa: SantaFlyby = {
      active: false,
      dir: 1,
      x: -240,
      baseY: height * 0.76,
      speed: 138,
      phase: 0,
      dropXs: [],
      droppedCount: 0,
      trail: [],
      nextSpawnAt: 12,
    };

    const spawnGiftFromSanta = (sx: number, sy: number) => {
      const palette = GIFT_PALETTES[Math.floor(Math.random() * GIFT_PALETTES.length)];
      const gift: GiftBox = {
        id: nextGiftId++,
        x: sx,
        y: sy + 12,
        vx: santa.dir * (30 + Math.random() * 45),
        vy: 30,
        size: 19 + Math.random() * 6,
        angle: (Math.random() - 0.5) * 0.25,
        angularVel: (Math.random() - 0.5) * 2.2,
        boxColor: palette.box,
        lidColor: palette.lid,
        ribbonColor: palette.ribbon,
        resting: false,
        ledgeId: null,
        openingProgress: 0,
        opened: false,
        age: 0,
        fadeOut: 1,
        hasParachute: true,
        swayPhase: Math.random() * Math.PI * 2,
      };
      gifts.push(gift);
      // Gracefully fade out oldest if too many gifts accumulate
      if (gifts.length > MAX_GIFTS) {
        const oldest = gifts.find((g) => !g.opened && g.fadeOut >= 0.99);
        if (oldest) oldest.fadeOut = 0.95;
      }
    };

    const mountPerf = performance.now();
    let lastPerf = mountPerf;
    let lastLedgeSync = 0;
    let rafId: number | null = null;
    let relaxTick = 0;

    const resolveLedgeLanding = (ball: Snowball) => {
      // Skip if bonded to another ball
      if (ball.bondParentId !== null || ball.isDragging) return;

      for (let i = 0; i < ledges.length; i++) {
        const l = ledges[i];
        if (ball.x < l.left + (l.shape === 'floor' ? 0 : 4) || ball.x > l.right - (l.shape === 'floor' ? 0 : 4)) {
          continue;
        }
        const surfY = getLedgeSurfaceY(l, ball.x);
        const prevBottom = ball.y - ball.vy * 0.016 + ball.radius * 0.9;
        const currBottom = ball.y + ball.radius * 0.9;

        // Avoid snapping upward through the bottom of an elevated card
        if (l.shape !== 'floor' && prevBottom > surfY + Math.max(22, ball.radius * 0.95)) {
          continue;
        }

        if (currBottom >= surfY && ball.vy >= 0) {
          const impactVy = ball.vy;
          ball.y = surfY - ball.radius * 0.88;

          // Very hard vertical splat shatters small snowballs into powder & deposits into drift!
          if (impactVy > SNOW_SHATTER_SPEED && ball.radius < 22) {
            depositSnowOnLedge(l, ball.x, ball.radius * 0.34, 4.5);
            spawnSnowBurst(ball.x, surfY, 22, 65, 220, ball.vx * 0.2, -130);
            const idx = snowballs.indexOf(ball);
            if (idx !== -1) snowballs.splice(idx, 1);
            return;
          }

          if (impactVy > 135) {
            createImpactCrater(l, ball.x, ball.radius * 0.95, Math.min(8, impactVy * 0.013));
            spawnSnowBurst(ball.x, surfY, Math.min(16, Math.round(impactVy / 45)), 35, 140, ball.vx * 0.2, -80);
            ball.squash = Math.min(1.26, 1 + impactVy * 0.00038);
            ball.vy = -impactVy * 0.24;
            ball.vx *= 0.82;
            ball.angularVel = ball.vx / Math.max(10, ball.radius);
            ball.ledgeId = null;
            ball.resting = false;
          } else {
            ball.vy = 0;
            ball.vx *= 0.91;
            ball.angularVel = ball.vx / Math.max(10, ball.radius);
            ball.ledgeId = l.id;
            ball.resting = Math.abs(ball.vx) < 12;
            if (Math.abs(ball.vx) < 8) ball.vx = 0;
          }
          return;
        }
      }

      // Check if ball rolled off its ledge edge
      if (ball.ledgeId && ball.ledgeId !== '__floor__') {
        const l = ledgeMap.get(ball.ledgeId);
        if (!l || ball.x < l.left - 3 || ball.x > l.right + 3) {
          ball.ledgeId = null;
          ball.resting = false;
        }
      }
    };

    const renderFrame = (nowPerf: number) => {
      const dtSec = Math.min(0.036, Math.max(0.004, (nowPerf - lastPerf) / 1000));
      lastPerf = nowPerf;
      const elapsedSec = (nowPerf - mountPerf) / 1000;

      // Subtle living winter breeze
      const windForce =
        Math.sin(elapsedSec * 0.34) * 14 + Math.sin(elapsedSec * 0.82) * 7;

      // Periodically re-measure clock card bounding boxes (~6 Hz)
      if (nowPerf - lastLedgeSync > 165) {
        syncLedges(false);
        lastLedgeSync = nowPerf;
      }

      // Soft gentle angle-of-repose drift relaxation
      relaxTick++;
      if (relaxTick % 2 === 0) {
        for (let i = 0; i < ledges.length; i++) {
          relaxLedgeSnow(ledges[i]);
        }
      }

      const fadeIn = Math.min(1, elapsedSec / 1.4);

      ctx.clearRect(0, 0, width, height);

      // 1. Update & Draw Falling Snowflakes (accumulate into drifts on contact!)
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speedY * dtSec;
        f.x +=
          (f.speedX + windForce * (f.layer === 0 ? 0.35 : f.layer === 1 ? 0.65 : 0.95) +
            Math.sin(elapsedSec * f.swayFreq + f.phase) * f.swayAmp) *
          dtSec;

        if (f.x < -16) f.x = width + 16;
        if (f.x > width + 16) f.x = -16;

        // Check if mid/near flake hits a ledge surface & deposits real snow mass!
        let landed = false;
        if (f.layer >= 1) {
          for (let j = ledges.length - 1; j >= 0; j--) {
            const l = ledges[j];
            if (f.x < l.left + 2 || f.x > l.right - 2) continue;
            const surfY = getLedgeSurfaceY(l, f.x);
            if (f.y >= surfY && f.y <= surfY + f.speedY * dtSec + 8) {
              depositSnowOnLedge(l, f.x, f.layer === 2 ? 0.22 : 0.11, f.layer === 2 ? 2.4 : 1.7);
              landed = true;
              break;
            }
          }
        }

        if (landed || f.y > height + 12) {
          f.y = -10 - Math.random() * 26;
          f.x = Math.random() * width;
          continue;
        }

        const alpha = f.opacity * fadeIn;
        if (alpha <= 0.01) continue;

        if (f.layer === 2) {
          const size = f.radius * 3.1;
          ctx.globalAlpha = alpha;
          ctx.drawImage(bokehSprite, f.x - size * 0.5, f.y - size * 0.5, size, size);
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle =
            f.layer === 1
              ? `rgba(240, 249, 255, ${alpha})`
              : `rgba(255, 255, 255, ${alpha})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Santa Claus Sleigh Flyby (gliding low across CountTo occasionally!)
      if (!santa.active && elapsedSec >= santa.nextSpawnAt) {
        santa.active = true;
        santa.dir = santa.dir === 1 ? -1 : 1;
        santa.x = santa.dir === 1 ? -220 : width + 220;
        santa.baseY = Math.max(height * 0.66, Math.min(height - 135, height * 0.78));
        santa.speed = 118 + Math.random() * 34;
        santa.phase = 0;
        santa.droppedCount = 0;
        const margin = Math.min(180, width * 0.18);
        santa.dropXs = [
          margin + Math.random() * (width - margin * 2) * 0.35,
          width * 0.42 + Math.random() * (width * 0.16),
          width - margin - Math.random() * (width - margin * 2) * 0.32,
        ].sort((a, b) => (santa.dir === 1 ? a - b : b - a));
        santa.trail = [];
      }

      if (santa.active) {
        santa.phase += dtSec;
        santa.x += santa.dir * santa.speed * dtSec;

        // Golden twinkling stardust trail behind runners
        if (Math.random() < 0.7) {
          santa.trail.push({
            x: santa.x - santa.dir * (38 + Math.random() * 14),
            y: santa.baseY + Math.sin(santa.phase * 2.2) * 8 + 10 + (Math.random() - 0.5) * 14,
            r: 1.2 + Math.random() * 2.2,
            alpha: 0.75 + Math.random() * 0.25,
            life: 0.9 + Math.random() * 0.5,
          });
        }
        for (let i = santa.trail.length - 1; i >= 0; i--) {
          const t = santa.trail[i];
          t.life -= dtSec;
          t.alpha = Math.max(0, t.life * 0.65);
          t.y += 12 * dtSec;
          if (t.life <= 0) santa.trail.splice(i, 1);
        }

        // Drop wrapped gifts at scheduled points along the screen
        if (santa.droppedCount < santa.dropXs.length) {
          const targetX = santa.dropXs[santa.droppedCount];
          const passed = santa.dir === 1 ? santa.x >= targetX : santa.x <= targetX;
          if (passed) {
            spawnGiftFromSanta(santa.x - santa.dir * 18, santa.baseY + Math.sin(santa.phase * 2.2) * 8);
            santa.droppedCount++;
          }
        }

        drawSantaSleigh(ctx, santa);

        // End pass & schedule next cozy flyby
        if ((santa.dir === 1 && santa.x > width + 260) || (santa.dir === -1 && santa.x < -260)) {
          santa.active = false;
          santa.trail = [];
          santa.nextSpawnAt = elapsedSec + 38 + Math.random() * 20;
        }
      }

      // 3. Draw Accumulated Snowdrifts (Floor + Clock Surfaces)
      for (let i = 0; i < ledges.length; i++) {
        drawSnowLedge(ctx, ledges[i]);
      }

      // 4. Update Active Dragged Snowball (Rolling & Growing on Drifts!)
      if (drag) {
        const ball = snowballs.find((b) => b.id === drag!.ballId);
        if (ball) {
          const prevX = ball.x;
          const prevY = ball.y;
          // Smooth spring-follow so rolling feels weighted & tactile
          ball.x += (drag.targetX - ball.x) * 0.42;
          ball.y += (drag.targetY - ball.y) * 0.42;

          const dx = ball.x - prevX;
          const dy = ball.y - prevY;
          const moveDist = Math.hypot(dx, dy);

          // Check if dragging along any ledge snowdrift -> carve snow & grow!
          let rolledLedge: SnowLedge | null = null;
          for (let i = ledges.length - 1; i >= 0; i--) {
            const l = ledges[i];
            if (ball.x < l.left + 3 || ball.x > l.right - 3) continue;
            const surfY = getLedgeSurfaceY(l, ball.x);
            if (Math.abs(drag.targetY - surfY) < ball.radius + 26 && drag.targetY >= surfY - ball.radius * 1.45) {
              rolledLedge = l;
              break;
            }
          }

          if (rolledLedge) {
            const surfY = getLedgeSurfaceY(rolledLedge, ball.x);
            ball.y = Math.min(ball.y, surfY - ball.radius * 0.72);
            ball.isRollingOnLedge = true;
            ball.ledgeId = rolledLedge.id;
            ball.angle += dx / Math.max(8, ball.radius);

            if (moveDist > 0.8 && ball.radius < MAX_BALL_RADIUS) {
              const collected = carveSnowFromLedge(
                rolledLedge,
                ball.x,
                Math.max(10, ball.radius * 0.78),
                Math.min(4.2, moveDist * 0.32)
              );
              if (collected > 0.5) {
                const newArea = ball.radius * ball.radius + collected * 0.46;
                ball.radius = Math.min(MAX_BALL_RADIUS, Math.sqrt(newArea));
                ball.squash = 1.07;
                if (Math.random() < 0.55) {
                  spawnSnowBurst(
                    ball.x - Math.sign(dx || 1) * ball.radius * 0.6,
                    surfY - 1,
                    1,
                    18,
                    58,
                    -dx * 1.4,
                    -45
                  );
                }
              }
            }
          } else {
            ball.isRollingOnLedge = false;
            ball.ledgeId = null;
            ball.angle += dx * 0.015;
          }

          drag.lastX = ball.x;
          drag.lastY = ball.y;
          void dy;
        }
      }

      // 5. Update Snowball Physics, Gravity, Bonding, and Collisions
      const byId = new Map<number, Snowball>();
      for (const b of snowballs) byId.set(b.id, b);

      for (let i = snowballs.length - 1; i >= 0; i--) {
        const b = snowballs[i];

        // Spring-recover squash & hat tilt
        b.squashVel += (1 - b.squash) * 180 * dtSec;
        b.squashVel *= Math.pow(0.08, dtSec);
        b.squash = Math.max(0.76, Math.min(1.3, b.squash + b.squashVel * dtSec));

        b.hatTiltVel += (0 - b.hatTilt) * 85 * dtSec;
        b.hatTiltVel *= Math.pow(0.14, dtSec);
        b.hatTilt += b.hatTiltVel * dtSec;

        if (b.isDragging) continue;

        if (b.bondParentId !== null) {
          const parent = byId.get(b.bondParentId);
          if (!parent) {
            b.bondParentId = null;
            b.resting = false;
          } else {
            const targetX = parent.x + b.bondOffsetX;
            const targetY = parent.y - (parent.radius + b.radius) * 0.85;
            b.x += (targetX - b.x) * 0.35;
            b.y += (targetY - b.y) * 0.35;
            b.vx = parent.vx;
            b.vy = parent.vy;
            b.resting = parent.resting;
            continue;
          }
        }

        // Free physical motion
        if (!b.resting) {
          b.vy += GRAVITY * dtSec;
          b.vx *= Math.pow(0.92, dtSec);
          b.x += b.vx * dtSec;
          b.y += b.vy * dtSec;
          b.angle += b.angularVel * dtSec;

          // Side viewport bounce
          if (b.x < b.radius) {
            b.x = b.radius;
            b.vx = Math.abs(b.vx) * 0.55;
            b.angularVel = b.vx / Math.max(10, b.radius);
          } else if (b.x > width - b.radius) {
            b.x = width - b.radius;
            b.vx = -Math.abs(b.vx) * 0.55;
            b.angularVel = b.vx / Math.max(10, b.radius);
          }

          // Top guard
          if (b.y < -180) {
            b.vy = Math.abs(b.vy) * 0.4;
          }

          resolveLedgeLanding(b);
        } else if (b.ledgeId) {
          const l = ledgeMap.get(b.ledgeId);
          if (!l || b.x < l.left - 3 || b.x > l.right + 3) {
            b.ledgeId = null;
            b.resting = false;
          } else {
            const surfY = getLedgeSurfaceY(l, b.x);
            b.y = surfY - b.radius * 0.88;
          }
        }
      }

      // Circle-Circle Collisions + Real Demolition / Snowman Stacking!
      for (let i = 0; i < snowballs.length; i++) {
        for (let j = i + 1; j < snowballs.length; j++) {
          const a = snowballs[i];
          const b = snowballs[j];

          // Skip bonded parent-child pair
          if (a.bondParentId === b.id || b.bondParentId === a.id) continue;

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = a.radius + b.radius;

          if (dist >= minDist || dist < 0.001) continue;

          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;

          // Relative speed along impact
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const relSpeed = Math.hypot(rvx, rvy);
          const velAlongNormal = rvx * nx + rvy * ny;

          // Softly push non-dragged balls apart
          const massA = a.radius * a.radius;
          const massB = b.radius * b.radius;
          const invMassA = a.isDragging ? 0 : 1 / massA;
          const invMassB = b.isDragging ? 0 : 1 / massB;
          const totalInvMass = invMassA + invMassB;

          if (totalInvMass > 0) {
            const sep = overlap * 0.85;
            a.x -= nx * sep * (invMassA / totalInvMass);
            a.y -= ny * sep * (invMassA / totalInvMass);
            b.x += nx * sep * (invMassB / totalInvMass);
            b.y += ny * sep * (invMassB / totalInvMass);
          }

          // Check if fast thrown ball hits a resting/stacked snowman -> DEMOLITION!
          const hitSpeed = Math.max(relSpeed, a.isDragging || b.isDragging ? 185 : 0);
          const aPartOfStack = a.bondParentId !== null || snowballs.some((c) => c.bondParentId === a.id);
          const bPartOfStack = b.bondParentId !== null || snowballs.some((c) => c.bondParentId === b.id);

          if (hitSpeed > SNOW_BOND_BREAK_SPEED && (aPartOfStack || bPartOfStack)) {
            const impX = -velAlongNormal * nx * 0.8 + (a.vx - b.vx) * 0.45;
            const impY = -velAlongNormal * ny * 0.8 + (a.vy - b.vy) * 0.45;
            if (bPartOfStack && !b.isDragging) {
              detachSnowmanFrom(b, Math.abs(impX) > 40 ? impX : (dx >= 0 ? 180 : -180), impY);
            }
            if (aPartOfStack && !a.isDragging) {
              detachSnowmanFrom(a, Math.abs(impX) > 40 ? -impX : (dx >= 0 ? -180 : 180), -impY);
            }
          }

          // Gentle landing on top -> auto-bond into a 2- or 3-ball snowman!
          if (!a.isDragging && !b.isDragging && relSpeed < 220) {
            const upper = a.y < b.y ? a : b;
            const lower = a.y < b.y ? b : a;
            if (
              upper.bondParentId === null &&
              Math.abs(upper.x - lower.x) < lower.radius * 0.65 &&
              lower.y - upper.y > lower.radius * 0.45 &&
              lower.radius >= upper.radius * 0.56 &&
              getSnowmanTier(lower, byId) < 3 &&
              !snowballs.some((c) => c.bondParentId === lower.id) &&
              !snowballs.some((c) => c.bondParentId === upper.id)
            ) {
              upper.bondParentId = lower.id;
              upper.bondOffsetX = Math.max(-lower.radius * 0.22, Math.min(lower.radius * 0.22, upper.x - lower.x));
              upper.vx = 0;
              upper.vy = 0;
              upper.ledgeId = null;
              upper.resting = true;
              upper.squash = 1.14;
              spawnSnowBurst(upper.x, lower.y - lower.radius * 0.85, 6, 20, 65, 0, -35);
              continue;
            }
          }

          // Standard elastic-ish snow momentum transfer
          if (velAlongNormal < 0 && totalInvMass > 0) {
            const restitution = 0.34;
            const jImp = (-(1 + restitution) * velAlongNormal) / totalInvMass;
            a.vx -= jImp * nx * invMassA;
            a.vy -= jImp * ny * invMassA;
            b.vx += jImp * nx * invMassB;
            b.vy += jImp * ny * invMassB;
            a.resting = false;
            b.resting = false;
            a.ledgeId = null;
            b.ledgeId = null;
            a.hatTiltVel += (Math.random() - 0.5) * 4;
            b.hatTiltVel += (Math.random() - 0.5) * 4;

            if (Math.abs(velAlongNormal) > 95) {
              a.squash = Math.min(1.24, 1 + Math.abs(velAlongNormal) * 0.00035);
              b.squash = Math.min(1.24, 1 + Math.abs(velAlongNormal) * 0.00035);
              spawnSnowBurst(
                (a.x + b.x) * 0.5,
                (a.y + b.y) * 0.5,
                Math.min(12, Math.round(Math.abs(velAlongNormal) / 35)),
                35,
                145,
                0,
                -50
              );
            }
          }
        }
      }

      // 6. Update & Draw Gift Boxes (physics + snowball bumps + click-to-open!)
      for (let i = gifts.length - 1; i >= 0; i--) {
        const g = gifts[i];
        g.age += dtSec;

        if (g.opened) {
          g.openingProgress += dtSec * 2.1;
          if (g.openingProgress >= 1) {
            gifts.splice(i, 1);
            continue;
          }
        } else if (g.fadeOut < 1) {
          g.fadeOut -= dtSec * 0.7;
          if (g.fadeOut <= 0) {
            gifts.splice(i, 1);
            continue;
          }
        }

        if (!g.resting && !g.opened) {
          if (g.hasParachute) {
            g.vy += 120 * dtSec;
            g.vy = Math.min(g.vy, 78);
            g.vx += (windForce * 0.8 + Math.sin(elapsedSec * 2.4 + g.swayPhase) * 28 - g.vx) * dtSec * 2.0;
          } else {
            g.vy += GRAVITY * dtSec;
            g.vx *= Math.pow(0.88, dtSec);
          }
          g.x += g.vx * dtSec;
          g.y += g.vy * dtSec;
          g.angle += g.angularVel * dtSec;

          // Keep inside viewport bounds
          if (g.x < g.size) {
            g.x = g.size;
            g.vx = Math.abs(g.vx) * 0.45;
          } else if (g.x > width - g.size) {
            g.x = width - g.size;
            g.vx = -Math.abs(g.vx) * 0.45;
          }

          // Land on floor drift (or elevated clock surface!)
          for (let j = ledges.length - 1; j >= 0; j--) {
            const l = ledges[j];
            if (g.x < l.left + 8 || g.x > l.right - 8) continue;
            const surfY = getLedgeSurfaceY(l, g.x);
            if (g.y + g.size * 0.48 >= surfY && g.vy >= 0) {
              g.y = surfY - g.size * 0.46;
              if (g.hasParachute) {
                g.hasParachute = false;
                g.vy = -80;
                g.vx *= 0.4;
                g.angle *= 0.4;
                g.angularVel = 0;
                createImpactCrater(l, g.x, g.size * 0.65, 3.2);
                spawnSnowBurst(g.x, surfY, 6, 20, 75, 0, -50);
              } else if (g.vy > 140) {
                g.vy = -g.vy * 0.28;
                g.vx *= 0.65;
                g.angle *= 0.5;
              } else {
                g.vy = 0;
                g.vx = 0;
                g.angle = Math.max(-0.18, Math.min(0.18, g.angle * 0.5));
                g.angularVel = 0;
                g.resting = true;
                g.ledgeId = l.id;
              }
              break;
            }
          }
        } else if (g.resting && g.ledgeId && !g.opened) {
          const l = ledgeMap.get(g.ledgeId);
          if (!l || g.x < l.left || g.x > l.right) {
            g.resting = false;
            g.ledgeId = null;
          } else {
            g.y = getLedgeSurfaceY(l, g.x) - g.size * 0.46;
          }
        }

        // Allow thrown snowballs to knock wrapped gifts across the snow!
        if (!g.opened) {
          for (let bIdx = 0; bIdx < snowballs.length; bIdx++) {
            const b = snowballs[bIdx];
            const dist = Math.hypot(b.x - g.x, b.y - g.y);
            const minD = b.radius + g.size * 0.5;
            if (dist < minD && dist > 0.1 && Math.hypot(b.vx, b.vy) > 45) {
              g.resting = false;
              g.ledgeId = null;
              g.vx += b.vx * 0.6;
              g.vy += Math.min(-70, b.vy * 0.45);
              g.angularVel += b.vx * 0.018;
              spawnSnowBurst(g.x, g.y, 4, 20, 70, b.vx * 0.2, -55);
            }
          }
        }

        drawGiftBox(ctx, g, elapsedSec);

        // Subtle shimmer ring on hovered gift
        if (hoveredGiftId === g.id && !g.opened) {
          ctx.save();
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(g.x, g.y, g.size * 0.85 + Math.sin(elapsedSec * 7) * 2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 7. Draw Snowballs & Completed Snowmen (sorted base -> torso -> head!)
      const drawById = new Map<number, Snowball>();
      for (const b of snowballs) drawById.set(b.id, b);

      const orderedBalls = [...snowballs].sort((a, b) => {
        const ta = getSnowmanTier(a, drawById);
        const tb = getSnowmanTier(b, drawById);
        if (ta !== tb) return ta - tb;
        return a.y - b.y;
      });

      for (let i = 0; i < orderedBalls.length; i++) {
        const b = orderedBalls[i];
        const { chain } = getSnowmanChainSize(b, snowballs, drawById);
        const tierIdx = chain.findIndex((c) => c.id === b.id);
        drawSnowball(
          ctx,
          b,
          Math.max(0, tierIdx),
          chain.length,
          elapsedSec,
          windForce,
          hoveredBallId === b.id || drag?.ballId === b.id
        );
      }

      // 8. Update & Draw Loose Tumbling Top Hats
      for (let i = looseHats.length - 1; i >= 0; i--) {
        const h = looseHats[i];
        h.life -= dtSec;
        if (h.life <= 0) {
          looseHats.splice(i, 1);
          continue;
        }
        if (!h.resting) {
          h.vy += 680 * dtSec;
          h.x += h.vx * dtSec;
          h.y += h.vy * dtSec;
          h.angle += h.angularVel * dtSec;
          for (let j = ledges.length - 1; j >= 0; j--) {
            const l = ledges[j];
            if (h.x < l.left || h.x > l.right) continue;
            const surfY = getLedgeSurfaceY(l, h.x);
            if (h.y + h.scale * 0.25 >= surfY && h.vy >= 0) {
              h.y = surfY - h.scale * 0.22;
              if (h.vy > 110) {
                h.vy = -h.vy * 0.3;
                h.vx *= 0.65;
                h.angularVel *= 0.6;
              } else {
                h.resting = true;
                h.vy = 0;
                h.vx = 0;
                h.angularVel = 0;
              }
              break;
            }
          }
        }
        drawLooseHat(ctx, h);
      }

      // 9. Update & Draw Snow Spray + Gift Sparkles / Confetti
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dtSec;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dtSec;
        p.vx *= Math.pow(p.kind === 'snow' ? 0.85 : 0.72, dtSec);
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;

        const lifeRatio = Math.max(0, Math.min(1, p.life / p.maxLife));

        // Loose snow spray settles softly back into drifts!
        if (p.kind === 'snow' && p.vy > 0) {
          const floor = ledgeMap.get('__floor__');
          if (floor && p.y >= getLedgeSurfaceY(floor, p.x)) {
            depositSnowOnLedge(floor, p.x, 0.28, 1.8);
            particles.splice(i, 1);
            continue;
          }
        }

        ctx.save();
        ctx.globalAlpha = p.alpha * lifeRatio;
        if (p.kind === 'confetti') {
          p.angle = (p.angle ?? 0) + (p.angularVel ?? 0) * dtSec;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.fillStyle = p.color;
          ctx.fillRect(-(p.w ?? 6) * 0.5, -(p.h ?? 3) * 0.5, p.w ?? 6, p.h ?? 3);
        } else if (p.kind === 'sparkle') {
          ctx.translate(p.x, p.y);
          ctx.fillStyle = p.color;
          const s = p.radius * (0.7 + lifeRatio * 0.6);
          ctx.beginPath();
          ctx.moveTo(0, -s * 1.4);
          ctx.lineTo(s * 0.45, -s * 0.45);
          ctx.lineTo(s * 1.4, 0);
          ctx.lineTo(s * 0.45, s * 0.45);
          ctx.lineTo(0, s * 1.4);
          ctx.lineTo(-s * 0.45, s * 0.45);
          ctx.lineTo(-s * 1.4, 0);
          ctx.lineTo(-s * 0.45, -s * 0.45);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      void CELL_SIZE;
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      setCursor('');
      setDraggingFlag(false);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[35]"
    />
  );
};
