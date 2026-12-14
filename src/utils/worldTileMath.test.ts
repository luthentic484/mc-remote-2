import test from 'node:test';
import assert from 'node:assert/strict';
import { getVisibleRegions, normalizeMapDimension, pickMapScaleBar } from './worldTileMath';

test('normalizeMapDimension normalizes vanilla and shorthand dimension IDs', () => {
  assert.equal(normalizeMapDimension('minecraft:overworld'), 'overworld');
  assert.equal(normalizeMapDimension('nether'), 'the_nether');
  assert.equal(normalizeMapDimension('minecraft:the_end'), 'the_end');
});

test('getVisibleRegions finds overlapping 512x512 regions sorted center-first and respects knownRegions', () => {
  const known: [number, number][] = [
    [-1, -1],
    [0, -1],
    [0, 0],
    [5, 5],
  ];
  const vis = getVisibleRegions(120, -200, 700, 500, known);
  assert.deepEqual(vis[0], { rx: 0, rz: -1 });
  assert.equal(vis.some((r) => r.rx === 5 && r.rz === 5), false);
  assert.equal(vis.some((r) => r.rx === -1 && r.rz === -1), true);
});

test('pickMapScaleBar selects clean Minecraft block/chunk/region increments', () => {
  const close = pickMapScaleBar(640, 48);
  assert.equal(close.blocks, 16);
  assert.equal(close.label, '16b (1 chunk)');

  const region = pickMapScaleBar(640, 1600);
  assert.equal(region.blocks, 512);
  assert.equal(region.label, '512b (1 region)');
});
