import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildBannerParts,
  buildBedParts,
  buildButtonBox,
  buildChestParts,
  buildDoorBox,
  buildFenceBoxes,
  buildFenceGateBoxes,
  buildFloorClusterParts,
  buildLanternParts,
  buildLeverParts,
  buildRailParts,
  buildShelfBoxes,
  buildStairBoxes,
  buildTorchParts,
  buildTrapdoorBox,
  clampFlyPositionToRegion,
  computeBoxFaceUvs,
  computeFenceConnections,
  computeStairShape,
  decodeVoxelStateByte,
  encodeVoxelStateByte,
  FLY_SPEED_PRESETS,
  getNextFlySpeed,
  getNextRenderRadiusId,
  inferDoorFacing,
  inferStairFacing,
  RENDER_RADIUS_PRESETS,
  resolveFaceSlot,
  type NeighborVoxelInfo,
} from './voxelGeometry';
import { ATLAS_COLS, ATLAS_ROWS, getVoxelMaterial, parseVoxelPatchBuffer } from './voxelMaterials';

test('material shapes classify wildflowers, pink petals, leaf litter, ores, chests, workstations, doors, beds, banners, rails, carpets, and buttons properly', () => {
  assert.equal(getVoxelMaterial(70).shape, 'flower_cluster'); // wildflowers
  assert.equal(getVoxelMaterial(174).shape, 'flower_cluster'); // pink_petals
  assert.equal(getVoxelMaterial(203).shape, 'leaf_litter'); // leaf_litter
  assert.equal(getVoxelMaterial(72).shape, 'crop'); // wheat
  assert.equal(getVoxelMaterial(208).shape, 'crop'); // beetroots
  assert.equal(getVoxelMaterial(83).frontSlot, 89); // furnace single front face
  assert.notEqual(getVoxelMaterial(83).sideSlot, 89); // furnace side != front
  assert.equal(getVoxelMaterial(82).frontSlot, 87); // crafting_table front
  assert.equal(getVoxelMaterial(159).shape, 'chest'); // chest != barrel!
  assert.equal(getVoxelMaterial(84).shape, 'cube'); // barrel
  assert.equal(getVoxelMaterial(185).shape, 'chest'); // trapped_chest
  assert.equal(getVoxelMaterial(186).shape, 'chest'); // ender_chest
  for (let id = 175; id <= 182; id += 1) {
    assert.equal(getVoxelMaterial(id).shape, 'cube'); // all 8 deepslate ores
  }
  assert.equal(getVoxelMaterial(85).shape, 'torch');
  assert.equal(getVoxelMaterial(196).shape, 'wall_torch');
  assert.equal(getVoxelMaterial(86).shape, 'lantern');
  assert.equal(getVoxelMaterial(202).shape, 'lever');
  assert.equal(getVoxelMaterial(204).shape, 'rail');
  assert.equal(getVoxelMaterial(205).variant, 'powered');
  assert.equal(getVoxelMaterial(244).shape, 'fence_gate');
  assert.equal(getVoxelMaterial(266).shape, 'button');
  assert.equal(getVoxelMaterial(278).shape, 'shelf');
  assert.equal(getVoxelMaterial(288).shape, 'carpet');
  assert.equal(getVoxelMaterial(303).shape, 'carpet');
  assert.equal(getVoxelMaterial(304).shape, 'bed');
  assert.equal(getVoxelMaterial(319).shape, 'bed');
  assert.equal(getVoxelMaterial(320).shape, 'banner');
  assert.equal(getVoxelMaterial(335).shape, 'banner');
  assert.equal(getVoxelMaterial(103).shape, 'wall'); // cobble_wall
  assert.equal(getVoxelMaterial(169).shape, 'wall'); // stone_brick_wall
  assert.equal(getVoxelMaterial(104).shape, 'door'); // oak_door
  assert.equal(getVoxelMaterial(105).shape, 'door'); // spruce_door
  assert.equal(getVoxelMaterial(237).shape, 'door'); // iron_door
  assert.equal(getVoxelMaterial(106).shape, 'trapdoor'); // trapdoor
  assert.equal(getVoxelMaterial(162).shape, 'trapdoor'); // spruce_trapdoor
  assert.equal(getVoxelMaterial(163).shape, 'trapdoor'); // oak_trapdoor
  assert.equal(getVoxelMaterial(164).shape, 'trapdoor'); // birch_trapdoor
  assert.equal(getVoxelMaterial(228).shape, 'trapdoor'); // iron_trapdoor
  assert.equal(getVoxelMaterial(92).shape, 'slab'); // spruce_slab
  assert.equal(getVoxelMaterial(97).shape, 'stair'); // spruce_stairs
  assert.equal(getVoxelMaterial(102).shape, 'fence'); // spruce_fence
});

test('decodeVoxelStateByte and encodeVoxelStateByte roundtrip all 16-bit MCV3 fields cleanly', () => {
  const sample = {
    facing: 'west' as const,
    isTopHalf: true,
    isOpen: true,
    axis: 'z' as const,
    isSpecial: true,
    attachment: 'wall' as const,
    variant: 3,
    style: 14,
  };
  const encoded = encodeVoxelStateByte(sample);
  assert.deepEqual(decodeVoxelStateByte(encoded), sample);

  const sample2 = {
    facing: 'east' as const,
    isTopHalf: false,
    isOpen: false,
    axis: 'y' as const,
    isSpecial: false,
    attachment: 'floor' as const,
    variant: 0,
    style: 0,
  };
  assert.deepEqual(decodeVoxelStateByte(encodeVoxelStateByte(sample2)), sample2);
});

test('parseVoxelPatchBuffer parses MCV1 (7B), MCV2 (8B), and MCV3 (11B u16 mat + u16 state + u8 extra)', async () => {
  // MCV1 (7B)
  const buf1 = new ArrayBuffer(16 + 7);
  const v1 = new DataView(buf1);
  v1.setUint8(0, 77); v1.setUint8(1, 67); v1.setUint8(2, 86); v1.setUint8(3, 49); // MCV1
  v1.setInt32(4, 0, true); v1.setInt32(8, 0, true); v1.setUint32(12, 1, true);
  v1.setUint8(16, 1); v1.setUint8(17, 2); v1.setInt16(18, 64, true);
  v1.setUint8(20, 1); v1.setUint8(21, 0x3f); v1.setUint8(22, 0xf0);
  const p1 = await parseVoxelPatchBuffer(buf1);
  assert.equal(p1.count, 1);
  assert.equal(p1.mat[0], 1);
  assert.equal(p1.state, undefined);

  // MCV2 (8B)
  const buf2 = new ArrayBuffer(16 + 8);
  const v2 = new DataView(buf2);
  v2.setUint8(0, 77); v2.setUint8(1, 67); v2.setUint8(2, 86); v2.setUint8(3, 50); // MCV2
  v2.setInt32(4, 2, true); v2.setInt32(8, -1, true); v2.setUint32(12, 1, true);
  const stateByte = encodeVoxelStateByte({ facing: 'east', isTopHalf: true, isOpen: true, axis: 'y' });
  v2.setUint8(16, 7); v2.setUint8(17, 9); v2.setInt16(18, 65, true);
  v2.setUint8(20, 162); v2.setUint8(21, 0x3f); v2.setUint8(22, 0xf0); v2.setUint8(23, stateByte);
  const p2 = await parseVoxelPatchBuffer(buf2);
  assert.equal(p2.px, 2);
  assert.equal(p2.pz, -1);
  assert.equal(p2.mat[0], 162);
  assert.ok(p2.state);
  assert.equal(p2.state[0], stateByte);

  // MCV3 (11B)
  const buf3 = new ArrayBuffer(16 + 11);
  const v3 = new DataView(buf3);
  v3.setUint8(0, 77); v3.setUint8(1, 67); v3.setUint8(2, 86); v3.setUint8(3, 51); // MCV3
  v3.setInt32(4, -3, true); v3.setInt32(8, 4, true); v3.setUint32(12, 1, true);
  const stateWord = encodeVoxelStateByte({
    facing: 'south',
    isSpecial: true,
    attachment: 'wall',
    variant: 2,
    style: 14,
  });
  v3.setUint8(16, 12); v3.setUint8(17, 15); v3.setInt16(18, -12, true);
  v3.setUint16(20, 334, true); // red_banner (> 255!)
  v3.setUint8(22, 0x3f); v3.setUint8(23, 0x5f);
  v3.setUint16(24, stateWord, true);
  v3.setUint8(26, 4); // yellow pattern dye
  const p3 = await parseVoxelPatchBuffer(buf3);
  assert.equal(p3.px, -3);
  assert.equal(p3.pz, 4);
  assert.equal(p3.y[0], -12);
  assert.equal(p3.mat[0], 334);
  assert.ok(p3.state);
  assert.equal(p3.state[0], stateWord);
  assert.ok(p3.extra);
  assert.equal(p3.extra[0], 4);
});

test('proportional sub-box UV mapping prevents texture squeezing on non-full blocks', () => {
  const full = computeBoxFaceUvs(38, 'pz', 0, 0, 0, 1, 1, 1, ATLAS_COLS, ATLAS_ROWS, 0);
  const half = computeBoxFaceUvs(38, 'pz', 0, 0, 0, 1, 0.5, 1, ATLAS_COLS, ATLAS_ROWS, 0);
  const fullV = full.v1 - full.v0;
  const halfV = half.v1 - half.v0;
  assert.ok(Math.abs(halfV - fullV * 0.5) < 1e-6);
  assert.ok(Math.abs((half.u1 - half.u0) - (full.u1 - full.u0)) < 1e-6);
});

test('resolveFaceSlot places frontSlot strictly on the single facing side', () => {
  assert.equal(resolveFaceSlot('nz', 'north', 88, 178, 88, 89), 89);
  assert.equal(resolveFaceSlot('pz', 'north', 88, 178, 88, 89), 178);
  assert.equal(resolveFaceSlot('px', 'north', 88, 178, 88, 89), 178);
  assert.equal(resolveFaceSlot('nx', 'north', 88, 178, 88, 89), 178);
  assert.equal(resolveFaceSlot('py', 'north', 88, 178, 88, 89), 88);
  assert.equal(resolveFaceSlot('ny', 'north', 88, 178, 88, 89), 88);
});

test('FLY_SPEED_PRESETS cycles 5 -> 8 -> 16 -> 24 -> 32 -> 48 -> 5 and RENDER_RADIUS_PRESETS cycles cleanly', () => {
  assert.deepEqual([...FLY_SPEED_PRESETS], [5, 8, 16, 24, 32, 48]);
  assert.equal(getNextFlySpeed(5), 8);
  assert.equal(getNextFlySpeed(8), 16);
  assert.equal(getNextFlySpeed(16), 24);
  assert.equal(getNextFlySpeed(24), 32);
  assert.equal(getNextFlySpeed(32), 48);
  assert.equal(getNextFlySpeed(48), 5);
  assert.equal(getNextFlySpeed(28), 32);

  assert.equal(RENDER_RADIUS_PRESETS.length, 4);
  assert.equal(getNextRenderRadiusId('near'), 'std');
  assert.equal(getNextRenderRadiusId('std'), 'far');
  assert.equal(getNextRenderRadiusId('far'), 'ultra');
  assert.equal(getNextRenderRadiusId('ultra'), 'near');
});

test('3D torch, lantern, chest, bed, banner, rail, button, lever, shelf, fence gate, and floor clusters emit valid 3D geometry', () => {
  const standingTorch = buildTorchParts('north', false, 'normal');
  const wallTorch = buildTorchParts('south', true, 'soul');
  assert.equal(standingTorch.length, 4);
  assert.equal(standingTorch[0].rotate, undefined);
  assert.ok(wallTorch[0].rotate && (wallTorch[0].rotate.rx ?? 0) !== 0); // slanted!

  const standLantern = buildLanternParts(false, 'normal');
  const hangLantern = buildLanternParts(true, 'soul');
  assert.equal(hangLantern.length, standLantern.length + 1); // chain added when hanging

  const chest = buildChestParts('south', 277);
  assert.equal(chest.length, 3); // body + lid + latch

  const bedHead = buildBedParts('north', true, [161, 39, 34]);
  const bedFoot = buildBedParts('north', false, [161, 39, 34]);
  assert.ok(bedHead.some((p) => p.slotOverride === 276)); // white pillow on head
  assert.ok(!bedFoot.some((p) => p.slotOverride === 276));

  const bannerSolid = buildBannerParts('north', false, [161, 39, 34], [255, 255, 255], 0);
  const bannerCreeper = buildBannerParts('north', false, [112, 185, 25], [20, 21, 25], 14);
  assert.ok(bannerCreeper.length > bannerSolid.length); // creeper pattern adds overlays

  assert.equal(buildRailParts('z', 'normal').length, 6);
  assert.equal(buildRailParts('x', 'powered').length, 7);
  assert.equal(buildRailParts('z', 'detector').length, 8);

  const btnFloor = buildButtonBox('north', 'floor');
  assert.equal(btnFloor.y0, 0);
  assert.equal(btnFloor.y1, 0.125);
  assert.equal(buildLeverParts('south', 'floor', true).length, 2);
  assert.equal(buildShelfBoxes('north').length, 6);
  assert.ok(buildFenceGateBoxes('south', false).length > buildFenceGateBoxes('south', true).length);

  // Leaf litter / wildflowers / pink petals vary height strictly by 1–2 px
  const wf = buildFloorClusterParts('wildflowers', 12, 19, 3);
  const stemHeights = new Set(wf.filter((_, i) => i % 3 === 0).map((p) => p.box.y1));
  assert.ok(stemHeights.size >= 1 && stemHeights.size <= 2);
  for (const h of stemHeights) {
    assert.ok(h >= 0.12 && h <= 0.19); // 2-3 px total top including base pixel
  }
  const ll = buildFloorClusterParts('leaf_litter', 7, 14, 3);
  assert.equal(ll.length, 3);
});

test('fence and wall connections join neighboring fences, walls, doors, and solid cubes', () => {
  const map: Record<string, NeighborVoxelInfo> = {
    '1,0,0': { matId: 102, shape: 'fence', isTopHalf: false }, // east fence
    '0,0,-1': { matId: 38, shape: 'cube', isTopHalf: false }, // north solid spruce log
    '-1,0,0': { matId: 70, shape: 'flower_cluster', isTopHalf: false }, // west wildflower -> must NOT connect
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

  const outerNeighbors: Record<string, NeighborVoxelInfo> = {
    '0,0,-1': { matId: 97, shape: 'stair', isTopHalf: false, facing: 'east' },
  };
  const outerShape = computeStairShape('north', false, (dx, dy, dz) => outerNeighbors[`${dx},${dy},${dz}`]);
  assert.equal(outerShape, 'outer_right');
  const outerBoxes = buildStairBoxes('north', false, outerShape);
  assert.equal(outerBoxes.length, 2);

  const innerNeighbors: Record<string, NeighborVoxelInfo> = {
    '0,0,1': { matId: 97, shape: 'stair', isTopHalf: false, facing: 'west' },
  };
  const innerShape = computeStairShape('north', false, (dx, dy, dz) => innerNeighbors[`${dx},${dy},${dz}`]);
  assert.equal(innerShape, 'inner_left');
  const innerBoxes = buildStairBoxes('north', false, innerShape);
  assert.equal(innerBoxes.length, 4);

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
