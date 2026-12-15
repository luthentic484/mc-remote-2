import type { TabId } from '../types/server';

export const TAB_ORDER: readonly TabId[] = [
  'console',
  'health',
  'map',
  'players',
  'audit',
  'mods',
  'network',
  'world',
  'runtime',
  'schedules',
  'discord',
  'backups',
];

export const TAB_LABELS: Record<TabId, string> = {
  console: 'Console',
  health: 'Health',
  map: 'World Map',
  players: 'Players',
  audit: 'Grief Audit',
  mods: 'Mods',
  network: 'Network',
  world: 'Gameplay',
  runtime: 'JVM & Idle',
  schedules: 'Automation',
  discord: 'Discord',
  backups: 'Backups',
};

export type SwipeDirection = 'prev' | 'next';
export type SwipeAxisLock = 'pending' | 'horizontal' | 'vertical';

export function getTabIndex(tab: TabId): number {
  const idx = TAB_ORDER.indexOf(tab);
  return idx >= 0 ? idx : 0;
}

export function getAdjacentTab(current: TabId, direction: SwipeDirection): TabId | null {
  const idx = getTabIndex(current);
  const nextIdx = direction === 'next' ? idx + 1 : idx - 1;
  if (nextIdx < 0 || nextIdx >= TAB_ORDER.length) return null;
  return TAB_ORDER[nextIdx];
}

export function getTabTransitionDirection(from: TabId, to: TabId): 'next' | 'prev' | 'none' {
  if (from === to) return 'none';
  return getTabIndex(to) > getTabIndex(from) ? 'next' : 'prev';
}

/**
 * Diminishing asymptotic drag resistance so edge pulls feel elastic and crisp
 * without ever pushing layout past screen bounds.
 */
export function applyRubberBand(delta: number, maxElastic = 44): number {
  if (delta === 0 || maxElastic <= 0) return 0;
  const sign = delta < 0 ? -1 : 1;
  const abs = Math.abs(delta);
  return sign * maxElastic * (1 - Math.exp(-abs / (maxElastic * 2.1)));
}

/**
 * Decides whether a touch movement locks horizontally (tab swipe) or vertically (scroll).
 */
export function detectSwipeAxisLock(
  deltaX: number,
  deltaY: number,
  slopPx = 10,
): SwipeAxisLock {
  const absX = Math.abs(deltaX);
  const absY = Math.abs(deltaY);
  if (absX < slopPx && absY < slopPx) return 'pending';
  if (absX > absY * 1.25) return 'horizontal';
  return 'vertical';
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
  const thresholdPx = Math.min(115, Math.max(58, width * 0.22));
  const flickMinPx = 30;
  const flickMinVel = 0.34;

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
 * Prevents page-level tab swiping from hijacking map canvas panning, range sliders,
 * form controls, or horizontally scrolling carousels that still have room to scroll.
 */
export function shouldIgnoreSwipeTarget(target: EventTarget | null): boolean {
  if (typeof Element === 'undefined' || !(target instanceof Element)) {
    return false;
  }

  let el: Element | null = target;
  while (el) {
    if (el.getAttribute('data-swipe-ignore') === 'true') {
      return true;
    }

    const tag = el.tagName;
    if (
      tag === 'CANVAS' ||
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      tag === 'OPTION'
    ) {
      return true;
    }

    const role = el.getAttribute('role');
    if (role === 'slider' || role === 'scrollbar' || el.getAttribute('contenteditable') === 'true') {
      return true;
    }

    if (
      typeof window !== 'undefined' &&
      el instanceof HTMLElement &&
      el.scrollWidth > el.clientWidth + 6
    ) {
      const style = window.getComputedStyle(el);
      if (style.overflowX === 'auto' || style.overflowX === 'scroll') {
        return true;
      }
    }

    el = el.parentElement;
  }

  return false;
}
