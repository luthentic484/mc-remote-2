import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeHoldProgress,
  computeMagneticOffset,
  computeTransformOrigin,
  computeVelocityTilt,
  toggleFavoriteId,
} from './motionPhysics.ts';

describe('motionPhysics', () => {
  it('clamps magnetic offset symmetrically around center', () => {
    const rect = { left: 100, top: 200, width: 100, height: 40 };
    assert.deepEqual(computeMagneticOffset(150, 220, rect, 6), { x: 0, y: 0 });
    assert.deepEqual(computeMagneticOffset(500, 500, rect, 6), { x: 6, y: 6 });
    assert.deepEqual(computeMagneticOffset(-100, -100, rect, 6), { x: -6, y: -6 });
  });

  it('produces soft clamped velocity tilt angles', () => {
    assert.equal(computeVelocityTilt(0, 4), 0);
    assert.equal(computeVelocityTilt(Number.NaN, 4), 0);
    const right = computeVelocityTilt(1200, 4);
    const extremeRight = computeVelocityTilt(50000, 4);
    assert.ok(right > 0 && right < 4);
    assert.ok(Math.abs(extremeRight - 4) < 0.01);
    assert.ok(computeVelocityTilt(-1200, 4) < 0);
  });

  it('clamps hold-to-confirm progress between 0 and 1', () => {
    assert.equal(computeHoldProgress(-50, 1000), 0);
    assert.equal(computeHoldProgress(500, 1000), 0.5);
    assert.equal(computeHoldProgress(1600, 1000), 1);
    assert.equal(computeHoldProgress(100, 0), 1);
  });

  it('computes origin-aware transform origin relative to panel bounds', () => {
    const panel = { left: 400, top: 100, width: 500, height: 400 };
    const triggerRight = { left: 850, top: 90, width: 100, height: 40 };
    assert.equal(computeTransformOrigin(triggerRight, panel), '100.0% 2.5%');
    assert.equal(computeTransformOrigin(null, panel), '50% 18%');
  });

  it('toggles favorite IDs immutably', () => {
    const base = ['Luth'];
    const added = toggleFavoriteId(base, '.Nav_desu');
    assert.deepEqual(base, ['Luth']);
    assert.deepEqual(added, ['Luth', '.Nav_desu']);
    assert.deepEqual(toggleFavoriteId(added, 'Luth'), ['.Nav_desu']);
  });
});
