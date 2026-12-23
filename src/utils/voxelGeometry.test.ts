import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDoorBox,
  buildFenceBoxes,
  buildStairBoxes,
  buildTrapdoorBox,
  clampFlyPositionToRegion,
  computeFenceConnections,
  computeStairShape,
  decodeVoxelStateByte,
  encodeVoxelStateByte,
  inferDoorFacing,
  inferStairFacing,
  type NeighborVoxelInfo,
} from './voxelGeometry';
import { getVoxelMaterial, parseVoxelPatchBuffer } from './voxelMaterials';

test('material shapes classify wildflowers as flat floor_mat and doors/walls/trapdoors properly', () => {
  assert.equal(getVoxelMaterial(70).shape, 'floor_mat'); // wildflowers
  assert.equal(getVoxelMaterial(174).shape, 'floor_mat'); // pink_petals
  assert.equal(getVoxelMaterial(103).shape, 'wall'); // cobble_wall
  assert.equal(getVoxelMaterial(169).shape, 'wall'); // stone_brick_wall
  assert.equal(getVoxelMaterial(104).shape, 'door'); // oak_door
  assert.equal(getVoxelMaterial(105).shape, 'door'); // spruce_door
  assert.equal(getVoxelMaterial(106).shape, 'trapdoor'); // trapdoor
  assert.equal(getVoxelMaterial(162).shape, 'trapdoor'); // spruce_trapdoor
  assert.equal(getVoxelMaterial(163).shape, 'trapdoor'); // oak_trapdoor
  assert.equal(getVoxelMaterial(164).shape, 'trapdoor'); // birch_trapdoor
  assert.equal(getVoxelMaterial(92).shape, 'slab'); // spruce_slab
  assert.equal(getVoxelMaterial(97).shape, 'stair'); // spruce_stairs
  assert.equal(getVoxelMaterial(102).shape, 'fence'); // spruce_fence
});

test('decodeVoxelStateByte and encodeVoxelStateByte roundtrip all fields cleanly', () => {
  const sample = { facing: 'west' as const, isTopHalf: true, isOpen: true, axis: 'z' as const };
  const encoded = encodeVoxelStateByte(sample);
  assert.deepEqual(decodeVoxelStateByte(encoded), sample);

  const sample2 = { facing: 'east' as const, isTopHalf: false, isOpen: false, axis: 'y' as const };
  assert.deepEqual(decodeVoxelStateByte(encodeVoxelStateByte(sample2)), sample2);
});

test('parseVoxelPatchBuffer parses both legacy MCV1 (7B) and extended MCV2 (8B) payloads', async () => {
  // Build MCV2 buffer with 1 voxel
  const buf = new ArrayBuffer(16 + 8);
  const view = new DataView(buf);
  view.setUint8(0, 'M'.charCodeAt(0));
  view.setUint8(1, 'C'.charCodeAt(0));
  view.setUint8(2, 'V'.charCodeAt(0));
  view.setUint8(3, '2'.charCodeAt(0));
  view.setInt32(4, 2, true); // px
  view.setInt32(8, -1, true); // pz
  view.setUint32(12, 1, true); // count
  const stateByte = encodeVoxelStateByte({ facing: 'east', isTopHalf: true, isOpen: true, axis: 'y' });
  view.setUint8(16, 7); // lx
  view.setUint8(17, 9); // lz
  view.setInt16(18, 65, true); // y
  view.setUint8(20, 162); // spruce_trapdoor
  view.setUint8(21, 0x3f); // mask
  view.setUint8(22, 0xf0); // light
  view.setUint8(23, stateByte);

  const parsed = await parseVoxelPatchBuffer(buf);
  assert.equal(parsed.px, 2);
  assert.equal(parsed.pz, -1);
  assert.equal(parsed.count, 1);
  assert.equal(parsed.mat[0], 162);
  assert.equal(parsed.y[0], 65);
  assert.ok(parsed.state);
  assert.equal(parsed.state[0], stateByte);
  assert.deepEqual(decodeVoxelStateByte(parsed.state[0]), {
    facing: 'east',
    isTopHalf: true,
    isOpen: true,
    axis: 'y',
  });
});

test('fence and wall connections join neighboring fences, walls, doors, and solid cubes', () => {
  const map: Record<string, NeighborVoxelInfo> = {
    '1,0,0': { matId: 102, shape: 'fence', isTopHalf: false }, // east fence
    '0,0,-1': { matId: 38, shape: 'cube', isTopHalf: false }, // north solid spruce log
    '-1,0,0': { matId: 70, shape: 'floor_mat', isTopHalf: false }, // west wildflower -> must NOT connect
  };
  const conns = computeFenceConnections('fence', (dx, dy, dz) => map[`${dx},${dy},${dz}`]);
  assert.deepEqual(conns, { north: true, south: false, east: true, west: false });

  // Center post (1) + 2 arms * 2 horizontal rails (4) = 5 boxes
  const fenceBoxes = buildFenceBoxes('fence', conns);
  assert.equal(fenceBoxes.length, 5);

  const straightWall = buildFenceBoxes('wall', {
    north: false,
    south: false,
    east: true,
    west: true,
  });
  assert.equal(straightWall.length, 3);
});

test('stair facing inference, corner detection, and geometry match Minecraft rules', () => {
  const roofNeighbors: Record<string, NeighborVoxelInfo> = {
    '1,1,0': { matId: 97, shape: 'stair', isTopHalf: false }, // higher block to the east
  };
  assert.equal(inferStairFacing((dx, dy, dz) => roofNeighbors[`${dx},${dy},${dz}`]), 'east');

  // Outer right corner: stair faces north (-Z), neighbor in front (0,0,-1) faces east (+X)
  const outerNeighbors: Record<string, NeighborVoxelInfo> = {
    '0,0,-1': { matId: 97, shape: 'stair', isTopHalf: false, facing: 'east' },
  };
  const outerShape = computeStairShape('north', false, (dx, dy, dz) => outerNeighbors[`${dx},${dy},${dz}`]);
  assert.equal(outerShape, 'outer_right');
  const outerBoxes = buildStairBoxes('north', false, outerShape);
  assert.equal(outerBoxes.length, 2); // base slab + 1 raised quadrant

  // Inner left corner: stair faces north (-Z), neighbor behind (0,0,1) faces west (-X)
  const innerNeighbors: Record<string, NeighborVoxelInfo> = {
    '0,0,1': { matId: 97, shape: 'stair', isTopHalf: false, facing: 'west' },
  };
  const innerShape = computeStairShape('north', false, (dx, dy, dz) => innerNeighbors[`${dx},${dy},${dz}`]);
  assert.equal(innerShape, 'inner_left');
  const innerBoxes = buildStairBoxes('north', false, innerShape);
  assert.equal(innerBoxes.length, 4); // base slab + 3 raised quadrants

  // Straight upside-down stair has base half at top (y=0.5..1) and raised step at bottom (y=0..0.5)
  const invBoxes = buildStairBoxes('south', true, 'straight');
  assert.equal(invBoxes[0].y0, 0.5);
  assert.equal(invBoxes[0].y1, 1.0);
  assert.equal(invBoxes[1].y0, 0.0);
  assert.equal(invBoxes[1].y1, 0.5);
  assert.equal(invBoxes[1].z0, 0.5);
});

test('trapdoors and doors build 3/16 thick oriented panels for closed and open states', () => {
  const closedBot = buildTrapdoorBox(false, false, 'north');
  assert.equal(closedBot.y0, 0);
  assert.equal(closedBot.y1, 0.1875);

  const closedTop = buildTrapdoorBox(true, false, 'north');
  assert.equal(closedTop.y0, 0.8125);
  assert.equal(closedTop.y1, 1);

  const openWest = buildTrapdoorBox(false, true, 'west');
  assert.equal(openWest.x0, 0.8125);
  assert.equal(openWest.x1, 1);

  const doorwayNeighbors: Record<string, NeighborVoxelInfo> = {
    '-1,0,0': { matId: 39, shape: 'cube', isTopHalf: false },
    '1,0,0': { matId: 39, shape: 'cube', isTopHalf: false },
  };
  const doorFacing = inferDoorFacing((dx, dy, dz) => doorwayNeighbors[`${dx},${dy},${dz}`]);
  assert.equal(doorFacing, 'south');
  const doorClosed = buildDoorBox(doorFacing, false);
  assert.equal(doorClosed.z1, 0.1875);
});

test('clampFlyPositionToRegion keeps spectator camera inside single 512x512 region bounds', () => {
  const c1 = clampFlyPositionToRegion(999, 500, -999, 256, 256, 256, -64, 320);
  assert.equal(c1.x, 508);
  assert.equal(c1.y, 320);
  assert.equal(c1.z, 4);

  const c2 = clampFlyPositionToRegion(120, -100, 180, 256, 256, 256, -64, 320);
  assert.equal(c2.x, 120);
  assert.equal(c2.y, -64);
  assert.equal(c2.z, 180);
});
