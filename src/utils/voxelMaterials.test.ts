import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getVoxelMaterial,
  parseVoxelPatchBuffer,
  VOXEL_MATERIAL_MAP,
} from './voxelMaterials';
import { generateDemoVoxelPatch } from './demoWorldMap';

test('parseVoxelPatchBuffer decodes MCV1 binary voxel header and packed records cleanly', async () => {
  const count = 2;
  const buf = new ArrayBuffer(16 + count * 7);
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);
  bytes[0] = 'M'.charCodeAt(0);
  bytes[1] = 'C'.charCodeAt(0);
  bytes[2] = 'V'.charCodeAt(0);
  bytes[3] = '1'.charCodeAt(0);
  view.setInt32(4, -2, true);
  view.setInt32(8, 3, true);
  view.setUint32(12, count, true);

  // Voxel 0: stone ceiling at (12, 70, 5) with bottom -Y exposed
  bytes[16] = 12;
  bytes[17] = 5;
  view.setInt16(18, 70, true);
  bytes[20] = 9;
  bytes[21] = 0x02;
  bytes[22] = 0x4c;

  // Voxel 1: birch_leaves at (12, 72, 5)
  bytes[23] = 12;
  bytes[24] = 5;
  view.setInt16(25, 72, true);
  bytes[27] = 54;
  bytes[28] = 0x3f;
  bytes[29] = 0xf0;

  const decoded = await parseVoxelPatchBuffer(buf);
  assert.equal(decoded.px, -2);
  assert.equal(decoded.pz, 3);
  assert.equal(decoded.count, 2);
  assert.equal(decoded.lx[0], 12);
  assert.equal(decoded.y[0], 70);
  assert.equal(decoded.mat[0], 9);
  assert.equal(decoded.mask[0], 0x02);
  assert.equal(decoded.light[0], 0x4c);
  assert.equal(decoded.mat[1], 54);
  assert.equal(getVoxelMaterial(54).shape, 'cutout_cube');
});

test('VOXEL_MATERIAL_MAP defines authentic shapes for slabs, stairs, plants, leaves, and water', () => {
  assert.equal(VOXEL_MATERIAL_MAP[1]?.shape, 'cube');
  assert.equal(VOXEL_MATERIAL_MAP[30]?.shape, 'water');
  assert.equal(VOXEL_MATERIAL_MAP[54]?.shape, 'cutout_cube');
  assert.equal(VOXEL_MATERIAL_MAP[70]?.shape, 'plant');
  assert.equal(VOXEL_MATERIAL_MAP[91]?.shape, 'slab');
  assert.equal(VOXEL_MATERIAL_MAP[97]?.shape, 'stair');
  assert.equal(VOXEL_MATERIAL_MAP[101]?.shape, 'fence');
});

test('generateDemoVoxelPatch leaves interior hut & tree canopy air hollow', () => {
  const patch = generateDemoVoxelPatch('overworld', 0, 0, 'live');
  assert.ok(patch.count > 100);
  const hasLantern = patch.mat.some((m) => m === 86);
  const hasHutRoof = patch.mat.some((m) => m === 97);
  assert.ok(hasLantern);
  assert.ok(hasHutRoof);
  // Check door gap inside fishing hut (lx=17, lz=20, y=65..66) has ZERO wall block emitted!
  for (let i = 0; i < patch.count; i += 1) {
    if (patch.lx[i] === 17 && patch.lz[i] === 20 && (patch.y[i] === 65 || patch.y[i] === 66)) {
      assert.fail('Doorway air gap must not render any solid block');
    }
  }
});
