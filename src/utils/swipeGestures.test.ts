import assert from 'node:assert/strict';
import test from 'node:test';
import {
  TAB_ORDER,
  applyRubberBand,
  detectSwipeAxisLock,
  evaluateDrawerGesture,
  evaluateSheetDismiss,
  evaluateTabSwipe,
  getAdjacentTab,
  getTabTransitionDirection,
} from './swipeGestures.ts';

test('getAdjacentTab and getTabTransitionDirection follow navigation order', () => {
  assert.equal(TAB_ORDER[0], 'console');
  assert.equal(getAdjacentTab('console', 'prev'), null);
  assert.equal(getAdjacentTab('console', 'next'), 'health');
  assert.equal(getAdjacentTab('health', 'prev'), 'console');
  assert.equal(getAdjacentTab('backups', 'next'), null);

  assert.equal(getTabTransitionDirection('console', 'players'), 'next');
  assert.equal(getTabTransitionDirection('health', 'map'), 'next');
  assert.equal(getAdjacentTab('health', 'next'), 'map');
  assert.equal(getAdjacentTab('map', 'next'), 'players');
  assert.equal(getAdjacentTab('players', 'next'), 'server');
  assert.equal(getAdjacentTab('server', 'next'), 'backups');
  assert.equal(getTabTransitionDirection('backups', 'health'), 'prev');
  assert.equal(getTabTransitionDirection('server', 'server'), 'none');
});

test('detectSwipeAxisLock favors vertical scrolling unless gesture is clearly horizontal', () => {
  assert.equal(detectSwipeAxisLock(4, 3), 'pending');
  assert.equal(detectSwipeAxisLock(18, 28), 'vertical');
  assert.equal(detectSwipeAxisLock(20, 18), 'horizontal');
  assert.equal(detectSwipeAxisLock(26, 10), 'horizontal');
  assert.equal(detectSwipeAxisLock(-35, 12), 'horizontal');
});

test('evaluateTabSwipe handles normal snap, fast flick, and edge rubber-banding', () => {
  const fastFlickNext = evaluateTabSwipe({
    deltaX: -32,
    velocityX: -0.35,
    viewportWidth: 390,
    canGoPrev: true,
    canGoNext: true,
  });
  assert.equal(fastFlickNext.snap, 'next');
  assert.ok(fastFlickNext.offsetX < 0);

  const shortDrag = evaluateTabSwipe({
    deltaX: -20,
    velocityX: -0.08,
    viewportWidth: 390,
    canGoPrev: true,
    canGoNext: true,
  });
  assert.equal(shortDrag.snap, null);

  const edgeBlocked = evaluateTabSwipe({
    deltaX: 160,
    velocityX: 0.9,
    viewportWidth: 390,
    canGoPrev: false,
    canGoNext: true,
  });
  assert.equal(edgeBlocked.snap, null);
  assert.ok(edgeBlocked.offsetX > 0 && edgeBlocked.offsetX <= 42);
  assert.ok(Math.abs(applyRubberBand(-200, 40)) <= 40);
});

test('evaluateDrawerGesture and evaluateSheetDismiss compute commit thresholds accurately', () => {
  const openHalf = evaluateDrawerGesture({
    mode: 'opening',
    deltaX: 140,
    velocityX: 0.12,
    drawerWidth: 300,
  });
  assert.equal(openHalf.commit, true);
  assert.ok(openHalf.translateX < 0 && openHalf.translateX > -300);

  const closeFlick = evaluateDrawerGesture({
    mode: 'closing',
    deltaX: -42,
    velocityX: -0.65,
    drawerWidth: 300,
  });
  assert.equal(closeFlick.commit, true);

  const cancelSheet = evaluateSheetDismiss(30, 0.1);
  assert.equal(cancelSheet.dismiss, false);
  assert.equal(cancelSheet.offsetY, 30);

  const flickSheet = evaluateSheetDismiss(48, 0.72);
  assert.equal(flickSheet.dismiss, true);
});
