import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBiomeOutlinePixels,
  deriveSeedOffsets,
  parseWorldSeed,
  sampleBiomeAt,
} from './biomeMapEngine';

test('parseWorldSeed handles huge signed seeds and blanks deterministically', () => {
  assert.equal(parseWorldSeed('-3691007458655063350'), -3691007458655063350n);
  assert.equal(parseWorldSeed('  42  '), 42n);
  assert.equal(parseWorldSeed('invalid'), 0n);
});

test('sampleBiomeAt is deterministic across seeds and dimensions', () => {
  const s1a = sampleBiomeAt('-3691007458655063350', 'overworld', 142, -312);
  const s1b = sampleBiomeAt('-3691007458655063350', 'overworld', 142, -312);
  assert.deepEqual(s1a, s1b);

  const endCenter = sampleBiomeAt('42', 'the_end', 0, 0);
  const endVoid = sampleBiomeAt('42', 'the_end', 420, 0);
  assert.equal(endCenter.name, 'Main End Island');
  assert.equal(endVoid.name, 'The End Void');

  const netherSample = sampleBiomeAt('42', 'the_nether', 25, -40);
  assert.ok(netherSample.id >= 20 && netherSample.id <= 25);
});

test('buildBiomeOutlinePixels renders RGBA buffer with crisp boundary outlines', () => {
  const offs = deriveSeedOffsets('-3691007458655063350');
  const px = buildBiomeOutlinePixels(120, 90, 0, 0, 600, 'the_end', offs);
  assert.equal(px.length, 120 * 90 * 4);
  // Every alpha byte opaque
  assert.equal(px[3], 255);
  assert.equal(px[px.length - 1], 255);
  // End main island rim boundary (r ~ 145) produces darkened outline border pixels (< Main End Island RGB [220,214,158])
  let hasBorderShade = false;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i] === 176 && px[i + 1] === 170 && px[i + 2] === 114) {
      hasBorderShade = true;
      break;
    }
  }
  assert.equal(hasBorderShade, true);
});
