import { useEffect, useRef, useState } from 'react';

export type MultitaskingView = 'display' | 'list' | 'themes';

export const MULTITASKING_VIEW_ORDER: readonly MultitaskingView[] = ['display', 'list', 'themes'];

interface UseMultitaskingSwipeOptions {
  activeView: MultitaskingView;
  disabled: boolean;
  onNavigateView: (view: MultitaskingView, direction: 1 | -1) => void;
}

function isEditableElement(el: HTMLElement): boolean {
  const tag = el.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    el.isContentEditable
  );
}

function isBlockedGestureTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  if (isEditableElement(target)) return true;

  if (target.closest('[data-no-view-swipe="true"], [data-sticky-note="true"]')) {
    return true;
  }

  // Respect nested horizontally scrollable containers (e.g. theme strips, pill scrollers)
  let node: HTMLElement | null = target;
  while (node && node !== document.body && node !== document.documentElement) {
    if (node.scrollWidth > node.clientWidth + 6) {
      const style = window.getComputedStyle(node);
      if (style.overflowX === 'auto' || style.overflowX === 'scroll') {
        return true;
      }
    }
    node = node.parentElement;
  }

  return false;
}

function getTouchCentroid(touches: TouchList): { x: number; y: number } {
  const count = Math.min(touches.length, 3);
  if (count === 0) return { x: 0, y: 0 };
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < count; i++) {
    sumX += touches[i].clientX;
    sumY += touches[i].clientY;
  }
  return { x: sumX / count, y: sumY / count };
}

export function useMultitaskingSwipe({
  activeView,
  disabled,
  onNavigateView,
}: UseMultitaskingSwipeOptions) {
  const [dragOffsetX, setDragOffsetX] = useState<number>(0);

  const activeViewRef = useRef(activeView);
  const disabledRef = useRef(disabled);
  const onNavigateRef = useRef(onNavigateView);

  activeViewRef.current = activeView;
  disabledRef.current = disabled;
  onNavigateRef.current = onNavigateView;

  const wheelAccumXRef = useRef<number>(0);
  const wheelCooldownUntilRef = useRef<number>(0);
  const wheelResetTimerRef = useRef<number | null>(null);
  const bounceTimerRef = useRef<number | null>(null);

  const touchStateRef = useRef<{
    active: boolean;
    blocked: boolean;
    axis: 'none' | 'horizontal' | 'vertical';
    startX: number;
    startY: number;
    lastDx: number;
    startTime: number;
  }>({
    active: false,
    blocked: false,
    axis: 'none',
    startX: 0,
    startY: 0,
    lastDx: 0,
    startTime: 0,
  });

  useEffect(() => {
    const triggerEdgeBounce = (direction: 1 | -1) => {
      if (bounceTimerRef.current) window.clearTimeout(bounceTimerRef.current);
      setDragOffsetX(-direction * 22);
      bounceTimerRef.current = window.setTimeout(() => {
        setDragOffsetX(0);
        bounceTimerRef.current = null;
      }, 150);
    };

    const handleWheel = (e: WheelEvent) => {
      if (disabledRef.current || e.ctrlKey) return;
      if (isBlockedGestureTarget(e.target)) return;

      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);

      // Require clear horizontal 2-finger trackpad motion
      if (absX <= 2 || absX <= absY * 1.35) {
        return;
      }

      const now = performance.now();
      if (now < wheelCooldownUntilRef.current) {
        wheelAccumXRef.current = 0;
        return;
      }

      wheelAccumXRef.current += e.deltaX;

      if (wheelResetTimerRef.current) {
        window.clearTimeout(wheelResetTimerRef.current);
      }
      wheelResetTimerRef.current = window.setTimeout(() => {
        wheelAccumXRef.current = 0;
        wheelResetTimerRef.current = null;
      }, 170);

      const threshold = 56;
      if (Math.abs(wheelAccumXRef.current) >= threshold) {
        const direction: 1 | -1 = wheelAccumXRef.current > 0 ? 1 : -1;
        wheelAccumXRef.current = 0;
        wheelCooldownUntilRef.current = now + 520;

        const currentIndex = MULTITASKING_VIEW_ORDER.indexOf(activeViewRef.current);
        const targetIndex = currentIndex + direction;

        if (targetIndex >= 0 && targetIndex < MULTITASKING_VIEW_ORDER.length) {
          setDragOffsetX(0);
          onNavigateRef.current(MULTITASKING_VIEW_ORDER[targetIndex], direction);
        } else {
          triggerEdgeBounce(direction);
        }
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (disabledRef.current || e.touches.length === 0 || e.touches.length > 3) {
        touchStateRef.current.active = false;
        return;
      }

      const blocked = isBlockedGestureTarget(e.target);
      const centroid = getTouchCentroid(e.touches);
      touchStateRef.current = {
        active: !blocked,
        blocked,
        axis: 'none',
        startX: centroid.x,
        startY: centroid.y,
        lastDx: 0,
        startTime: performance.now(),
      };
    };

    const handleTouchMove = (e: TouchEvent) => {
      const st = touchStateRef.current;
      if (!st.active || st.blocked || disabledRef.current || e.touches.length === 0) return;
      if (typeof document !== 'undefined' && document.body?.dataset.snowDragging === 'true') return;

      const centroid = getTouchCentroid(e.touches);
      const dx = centroid.x - st.startX;
      const dy = centroid.y - st.startY;
      st.lastDx = dx;

      if (st.axis === 'none') {
        if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.25) {
          st.axis = 'horizontal';
        } else {
          st.axis = 'vertical';
          return;
        }
      }

      if (st.axis === 'horizontal') {
        const currentIndex = MULTITASKING_VIEW_ORDER.indexOf(activeViewRef.current);
        const isAtStartEdge = currentIndex === 0 && dx > 0;
        const isAtEndEdge = currentIndex === MULTITASKING_VIEW_ORDER.length - 1 && dx < 0;

        if (isAtStartEdge || isAtEndEdge) {
          const clampedEdge = Math.max(-42, Math.min(42, dx * 0.22));
          setDragOffsetX(clampedEdge);
        } else {
          const clampedDrag = Math.max(-88, Math.min(88, dx * 0.42));
          setDragOffsetX(clampedDrag);
        }
      }
    };

    const finishTouch = (e: TouchEvent) => {
      const st = touchStateRef.current;
      if (!st.active) {
        setDragOffsetX(0);
        return;
      }

      // Wait until all fingers lift or evaluate when transitioning cleanly
      if (e.touches.length > 0) return;

      const wasHorizontal = st.axis === 'horizontal';
      const dx = st.lastDx;
      const elapsed = Math.max(16, performance.now() - st.startTime);
      const velocity = Math.abs(dx) / elapsed;

      st.active = false;
      st.axis = 'none';
      setDragOffsetX(0);

      if (!wasHorizontal || disabledRef.current) return;

      const shouldSwitch = Math.abs(dx) >= 62 || (Math.abs(dx) >= 30 && velocity >= 0.36);
      if (!shouldSwitch) return;

      const direction: 1 | -1 = dx < 0 ? 1 : -1;
      const currentIndex = MULTITASKING_VIEW_ORDER.indexOf(activeViewRef.current);
      const targetIndex = currentIndex + direction;

      if (targetIndex >= 0 && targetIndex < MULTITASKING_VIEW_ORDER.length) {
        onNavigateRef.current(MULTITASKING_VIEW_ORDER[targetIndex], direction);
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', finishTouch, { passive: true });
    window.addEventListener('touchcancel', finishTouch, { passive: true });

    return () => {
      if (wheelResetTimerRef.current) window.clearTimeout(wheelResetTimerRef.current);
      if (bounceTimerRef.current) window.clearTimeout(bounceTimerRef.current);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', finishTouch);
      window.removeEventListener('touchcancel', finishTouch);
    };
  }, []);

  return { dragOffsetX };
}
