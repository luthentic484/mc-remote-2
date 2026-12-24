import type { TabId } from '../types/server';

const TAB_ORDER: readonly TabId[] = [
  'console',
  'health',
  'map',
  'players',
  'server',
  'backups',
];

export const TAB_LABELS: Record<TabId, string> = {
  home: 'About',
  console: 'Console',
  health: 'Health',
  map: 'World Map',
  players: 'Players',
  server: 'Server',
  backups: 'Backups',
};

export type SwipeDirection = 'prev' | 'next';
export type SwipeAxisLock = 'pending' | 'horizontal' | 'vertical';

function getTabIndex(tab: TabId): number {
  const idx = TAB_ORDER.indexOf(tab);
  return idx >= 0 ? idx : 0;
}

export function getAdjacentTab(
  current: TabId,
  direction: SwipeDirection,
  allowedTabs?: readonly TabId[],
): TabId | null {
  const order = allowedTabs && allowedTabs.length > 0 ? allowedTabs : TAB_ORDER;
  const idx = order.indexOf(current);
  const safeIdx = idx >= 0 ? idx : 0;
  const nextIdx = direction === 'next' ? safeIdx + 1 : safeIdx - 1;
  if (nextIdx < 0 || nextIdx >= order.length) return null;
  return order[nextIdx];
}

export function getTabTransitionDirection(from: TabId, to: TabId): 'next' | 'prev' | 'none' {
  if (from === to) return 'none';
  return getTabIndex(to) > getTabIndex(from) ? 'next' : 'prev';
}

/**
 * Diminishing asymptotic drag resistance so edge pulls feel elastic and crisp
 * without ever pushing layout past screen bounds.
 */
function applyRubberBand(delta: number, maxElastic = 44): number {
  if (delta === 0 || maxElastic <= 0) return 0;
  const sign = delta < 0 ? -1 : 1;
  const abs = Math.abs(delta);
  return sign * maxElastic * (1 - Math.exp(-abs / (maxElastic * 2.1)));
}

/**
 * Decides whether a touch movement locks horizontally (tab swipe) or vertically (scroll).
 * Generous toward natural diagonal thumb arcs on mobile screens so sideways swipes don't get
 * prematurely trapped as vertical scrolling.
 */
export function detectSwipeAxisLock(
  deltaX: number,
  deltaY: number,
  slopPx = 10,
): SwipeAxisLock {
  const absX = Math.abs(deltaX);
  const absY = Math.abs(deltaY);
  if (absX < slopPx && absY < slopPx) return 'pending';
  if (absX >= absY * 0.85 && absX >= slopPx) return 'horizontal';
  if (absY >= 14 && absY > absX * 1.35) return 'vertical';
  return 'pending';
}

export interface TabSwipeInput {
  deltaX: number;
  velocityX: number;
  viewportWidth: number;
  canGoPrev: boolean;
  canGoNext: boolean;
}

export interface TabSwipeResult {
  offsetX: number;
  snap: SwipeDirection | null;
  progress: number;
}

export function evaluateTabSwipe({
  deltaX,
  velocityX,
  viewportWidth,
  canGoPrev,
  canGoNext,
}: TabSwipeInput): TabSwipeResult {
  const width = Math.max(240, viewportWidth || 360);
  const thresholdPx = Math.min(76, Math.max(42, width * 0.14));
  const flickMinPx = 22;
  const flickMinVel = 0.2;

  // Swiping right (deltaX > 0) navigates toward previous tab; left (deltaX < 0) toward next tab.
  if (deltaX > 0) {
    if (!canGoPrev) {
      return { offsetX: Math.round(applyRubberBand(deltaX, 42)), snap: null, progress: 0 };
    }
    const clamped = Math.min(width * 0.42, deltaX * 0.85);
    const hit = deltaX >= thresholdPx || (deltaX >= flickMinPx && velocityX >= flickMinVel);
    return {
      offsetX: Math.round(clamped),
      snap: hit ? 'prev' : null,
      progress: Math.min(1, deltaX / thresholdPx),
    };
  }

  if (deltaX < 0) {
    if (!canGoNext) {
      return { offsetX: Math.round(applyRubberBand(deltaX, 42)), snap: null, progress: 0 };
    }
    const absX = Math.abs(deltaX);
    const clamped = -Math.min(width * 0.42, absX * 0.85);
    const hit = absX >= thresholdPx || (absX >= flickMinPx && velocityX <= -flickMinVel);
    return {
      offsetX: Math.round(clamped),
      snap: hit ? 'next' : null,
      progress: Math.min(1, absX / thresholdPx),
    };
  }

  return { offsetX: 0, snap: null, progress: 0 };
}

export interface DrawerGestureInput {
  mode: 'opening' | 'closing';
  deltaX: number;
  velocityX: number;
  drawerWidth: number;
}

export function evaluateDrawerGesture({
  mode,
  deltaX,
  velocityX,
  drawerWidth,
}: DrawerGestureInput): { translateX: number; backdropOpacity: number; commit: boolean } {
  const w = Math.max(220, drawerWidth || 300);
  if (mode === 'opening') {
    const progress = Math.max(0, Math.min(1, deltaX / w));
    const translateX = Math.round(-w + progress * w);
    const commit = deltaX >= w * 0.26 || (deltaX >= 28 && velocityX >= 0.32);
    return { translateX, backdropOpacity: Number(progress.toFixed(3)), commit };
  }
  // closing: user drags left (deltaX < 0)
  const clampedDelta = Math.min(0, Math.max(-w, deltaX));
  const progress = Math.max(0, Math.min(1, 1 + clampedDelta / w));
  const commit = Math.abs(clampedDelta) >= w * 0.26 || (clampedDelta <= -28 && velocityX <= -0.32);
  return {
    translateX: Math.round(clampedDelta),
    backdropOpacity: Number(progress.toFixed(3)),
    commit,
  };
}

export function evaluateSheetDismiss(
  deltaY: number,
  velocityY: number,
  thresholdPx = 92,
): { offsetY: number; dismiss: boolean; backdropScale: number } {
  const offsetY = deltaY > 0 ? Math.round(deltaY) : 0;
  const dismiss = deltaY >= thresholdPx || (deltaY >= 32 && velocityY >= 0.42);
  const backdropScale = Math.max(0.25, 1 - offsetY / 360);
  return { offsetY, dismiss, backdropScale: Number(backdropScale.toFixed(3)) };
}

/**
 * Prevents page-level tab swiping from hijacking sliders/inputs/inner canvas gestures,
 * while permitting screen-edge rail swipes over canvases and boundary-aware scrolling containers.
 */
export function shouldIgnoreSwipeTarget(
  target: EventTarget | null,
  clientX: number | null = null,
  viewportWidth = 390,
  deltaX = 0,
): boolean {
  if (typeof Element === 'undefined' || !(target instanceof Element)) {
    return false;
  }

  const isEdgeZone =
    clientX !== null && (clientX <= 38 || clientX >= Math.max(240, viewportWidth) - 38);

  let el: Element | null = target;
  while (el) {
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'OPTION') {
      return true;
    }

    const role = el.getAttribute('role');
    if (role === 'slider' || role === 'scrollbar' || el.getAttribute('contenteditable') === 'true') {
      return true;
    }

    if (!isEdgeZone && (el.getAttribute('data-swipe-ignore') === 'true' || tag === 'CANVAS')) {
      return true;
    }

    if (
      !isEdgeZone &&
      deltaX !== 0 &&
      typeof window !== 'undefined' &&
      el instanceof HTMLElement &&
      el.scrollWidth > el.clientWidth + 6
    ) {
      const style = window.getComputedStyle(el);
      if (style.overflowX === 'auto' || style.overflowX === 'scroll') {
        const canScrollRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
        const canScrollLeft = el.scrollLeft > 4;
        if ((deltaX < 0 && canScrollRight) || (deltaX > 0 && canScrollLeft)) {
          return true;
        }
      }
    }

    el = el.parentElement;
  }

  return false;
}
