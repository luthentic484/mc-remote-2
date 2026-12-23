import type { VoxelShape } from './voxelMaterials';

export type CardinalFacing = 'north' | 'south' | 'east' | 'west';
export type StairCornerShape =
  | 'straight'
  | 'inner_left'
  | 'inner_right'
  | 'outer_left'
  | 'outer_right';

export interface DecodedBlockState {
  facing: CardinalFacing;
  isTopHalf: boolean;
  isOpen: boolean;
  axis: 'y' | 'x' | 'z';
}

export interface NeighborVoxelInfo {
  matId: number;
  shape: VoxelShape;
  isTopHalf: boolean;
  facing?: CardinalFacing;
}

export interface LocalBox {
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
}

export interface FenceConnections {
  north: boolean; // -Z
  south: boolean; // +Z
  east: boolean;  // +X
  west: boolean;  // -X
}

const FACING_ORDER: readonly CardinalFacing[] = ['north', 'east', 'south', 'west'];

/**
 * Unpack an optional MCV2 per-voxel state byte:
 * - bits 0..1: facing (0=north/-Z, 1=east/+X, 2=south/+Z, 3=west/-X)
 * - bit 2: isTopHalf (slab/stair/trapdoor)
 * - bit 3: isOpen (trapdoor/door)
 * - bits 4..5: axis (0=y, 1=x, 2=z)
 */
export function decodeVoxelStateByte(stateByte: number): DecodedBlockState {
  const facingIdx = stateByte & 0x03;
  const isTopHalf = (stateByte & 0x04) !== 0;
  const isOpen = (stateByte & 0x08) !== 0;
  const axisCode = (stateByte >> 4) & 0x03;
  const axis: 'y' | 'x' | 'z' = axisCode === 1 ? 'x' : axisCode === 2 ? 'z' : 'y';
  return {
    facing: FACING_ORDER[facingIdx] ?? 'south',
    isTopHalf,
    isOpen,
    axis,
  };
}

export function encodeVoxelStateByte(state: Partial<DecodedBlockState>): number {
  const facingIdx = state.facing ? FACING_ORDER.indexOf(state.facing) : 0;
  let b = facingIdx >= 0 ? facingIdx & 0x03 : 0;
  if (state.isTopHalf) b |= 0x04;
  if (state.isOpen) b |= 0x08;
  if (state.axis === 'x') b |= 0x10;
  else if (state.axis === 'z') b |= 0x20;
  return b;
}

function getFacingVector(facing: CardinalFacing): [number, number] {
  switch (facing) {
    case 'north': return [0, -1];
    case 'south': return [0, 1];
    case 'east': return [1, 0];
    case 'west': return [-1, 0];
  }
}

function getOppositeFacing(facing: CardinalFacing): CardinalFacing {
  switch (facing) {
    case 'north': return 'south';
    case 'south': return 'north';
    case 'east': return 'west';
    case 'west': return 'east';
  }
}

function rotateLeft(facing: CardinalFacing): CardinalFacing {
  switch (facing) {
    case 'north': return 'west';
    case 'west': return 'south';
    case 'south': return 'east';
    case 'east': return 'north';
  }
}

function rotateRight(facing: CardinalFacing): CardinalFacing {
  switch (facing) {
    case 'north': return 'east';
    case 'east': return 'south';
    case 'south': return 'west';
    case 'west': return 'north';
  }
}

function isSolidConnectable(shape: VoxelShape | undefined): boolean {
  if (!shape) return false;
  return (
    shape === 'cube' ||
    shape === 'fence' ||
    shape === 'wall' ||
    shape === 'stair' ||
    shape === 'slab' ||
    shape === 'door'
  );
}

/**
 * Determine which cardinal neighbors a fence or cobblestone wall connects to,
 * matching Minecraft's neighbor connection rules.
 */
export function computeFenceConnections(
  selfShape: 'fence' | 'wall',
  getNeighbor: (dx: number, dy: number, dz: number) => NeighborVoxelInfo | undefined,
): FenceConnections {
  const canConnect = (n: NeighborVoxelInfo | undefined): boolean => {
    if (!n) return false;
    if (selfShape === 'wall') {
      return n.shape === 'wall' || n.shape === 'cube' || n.shape === 'fence' || n.shape === 'door';
    }
    // Fences connect to other fences, walls, doors, and solid opaque cubes
    return n.shape === 'fence' || n.shape === 'wall' || n.shape === 'cube' || n.shape === 'door';
  };
  return {
    north: canConnect(getNeighbor(0, 0, -1)),
    south: canConnect(getNeighbor(0, 0, 1)),
    east: canConnect(getNeighbor(1, 0, 0)),
    west: canConnect(getNeighbor(-1, 0, 0)),
  };
}

/**
 * Build exact unit-local [0..1] box primitives for a Minecraft fence (post + 2 rails per arm)
 * or cobblestone wall (post + full-height wall segments + subtle top cap).
 */
export function buildFenceBoxes(
  kind: 'fence' | 'wall',
  conns: FenceConnections,
): LocalBox[] {
  if (kind === 'wall') {
    const anyConn = conns.north || conns.south || conns.east || conns.west;
    const straightNS = conns.north && conns.south && !conns.east && !conns.west;
    const straightEW = conns.east && conns.west && !conns.north && !conns.south;
    const boxes: LocalBox[] = [];
    // Show thick center pillar unless running cleanly in a straight line
    if (!straightNS && !straightEW) {
      boxes.push({ x0: 0.25, y0: 0, z0: 0.25, x1: 0.75, y1: anyConn ? 1.0 : 1.0, z1: 0.75 });
    } else {
      // Subtle continuous wall core
      boxes.push({ x0: 0.3125, y0: 0, z0: 0.3125, x1: 0.6875, y1: 0.875, z1: 0.6875 });
    }
    if (conns.north) boxes.push({ x0: 0.3125, y0: 0, z0: 0, x1: 0.6875, y1: 0.875, z1: 0.5 });
    if (conns.south) boxes.push({ x0: 0.3125, y0: 0, z0: 0.5, x1: 0.6875, y1: 0.875, z1: 1 });
    if (conns.west) boxes.push({ x0: 0, y0: 0, z0: 0.3125, x1: 0.5, y1: 0.875, z1: 0.6875 });
    if (conns.east) boxes.push({ x0: 0.5, y0: 0, z0: 0.3125, x1: 1, y1: 0.875, z1: 0.6875 });
    return boxes;
  }

  // Standard Minecraft fence: 4px center post (0.375..0.625) + two 2px wide horizontal bars
  const boxes: LocalBox[] = [{ x0: 0.375, y0: 0, z0: 0.375, x1: 0.625, y1: 1.0, z1: 0.625 }];
  const railHeights: [number, number][] = [
    [0.375, 0.5625], // lower bar (y=6..9px)
    [0.75, 0.9375],  // upper bar (y=12..15px)
  ];
  for (const [ry0, ry1] of railHeights) {
    if (conns.north) boxes.push({ x0: 0.4375, y0: ry0, z0: 0, x1: 0.5625, y1: ry1, z1: 0.4375 });
    if (conns.south) boxes.push({ x0: 0.4375, y0: ry0, z0: 0.5625, x1: 0.5625, y1: ry1, z1: 1 });
    if (conns.west) boxes.push({ x0: 0, y0: ry0, z0: 0.4375, x1: 0.4375, y1: ry1, z1: 0.5625 });
    if (conns.east) boxes.push({ x0: 0.5625, y0: ry0, z0: 0.4375, x1: 1, y1: ry1, z1: 0.5625 });
  }
  return boxes;
}

/**
 * Infer natural stair facing direction when MCV1 payload lacks explicit blockstate facing.
 * Facing points toward the HIGH BACK of the stair (matching Minecraft's placement convention).
 */
export function inferStairFacing(
  getNeighbor: (dx: number, dy: number, dz: number) => NeighborVoxelInfo | undefined,
): CardinalFacing {
  // Prefer pointing toward an adjacent elevated stair/solid roof block (forming pitched roofs!)
  const candidates: CardinalFacing[] = ['north', 'south', 'east', 'west'];
  let best: CardinalFacing = 'south';
  let bestScore = -999;

  for (const dir of candidates) {
    const [dx, dz] = getFacingVector(dir);
    const front = getNeighbor(dx, 0, dz);
    const back = getNeighbor(-dx, 0, -dz);
    const frontUp = getNeighbor(dx, 1, dz);
    const backUp = getNeighbor(-dx, 1, -dz);

    let score = 0;
    // Higher block on `dir` side -> stair rises toward `dir`
    if (frontUp && (frontUp.shape === 'stair' || frontUp.shape === 'cube' || frontUp.shape === 'slab')) {
      score += 4;
    }
    if (front && isSolidConnectable(front.shape) && front.shape !== 'stair') {
      score += 2.2;
    }
    if (front && front.shape === 'stair') {
      score += 1.0;
    }
    // Lower/open air on opposite side reinforces facing toward `dir`
    if (!back) score += 1.4;
    if (!backUp) score += 0.6;
    if (back && isSolidConnectable(back.shape) && back.shape !== 'stair') score -= 1.2;

    if (score > bestScore) {
      bestScore = score;
      best = dir;
    }
  }
  return best;
}

/**
 * Compute Minecraft stair corner shape (straight / inner_left / inner_right / outer_left / outer_right)
 * from neighboring stairs on the same half (bottom or top).
 */
export function computeStairShape(
  facing: CardinalFacing,
  isTopHalf: boolean,
  getNeighbor: (dx: number, dy: number, dz: number) => NeighborVoxelInfo | undefined,
): StairCornerShape {
  const [fx, fz] = getFacingVector(facing);
  const front = getNeighbor(fx, 0, fz);
  const back = getNeighbor(-fx, 0, -fz);

  const isDiffAxisStair = (n: NeighborVoxelInfo | undefined): CardinalFacing | null => {
    if (!n || n.shape !== 'stair' || n.isTopHalf !== isTopHalf || !n.facing) return null;
    if (n.facing === facing || n.facing === getOppositeFacing(facing)) return null;
    return n.facing;
  };

  // Outer corners take precedence if neighbor in front (high side) faces perpendicular
  const frontFacing = isDiffAxisStair(front);
  if (frontFacing) {
    if (frontFacing === rotateLeft(facing)) return 'outer_left';
    if (frontFacing === rotateRight(facing)) return 'outer_right';
  }

  // Inner corners if neighbor behind (low side) faces perpendicular
  const backFacing = isDiffAxisStair(back);
  if (backFacing) {
    if (backFacing === rotateLeft(facing)) return 'inner_left';
    if (backFacing === rotateRight(facing)) return 'inner_right';
  }

  return 'straight';
}

/**
 * Check whether a quadrant (qx=0 west / 1 east, qz=0 north / 1 south) has the raised step half.
 * Matches Minecraft's exact stair facing & corner rules (facing points toward the raised back).
 */
function hasRaisedQuadrant(
  qx: 0 | 1,
  qz: 0 | 1,
  facing: CardinalFacing,
  shape: StairCornerShape,
): boolean {
  const isFacingSide = (dir: CardinalFacing): boolean => {
    switch (dir) {
      case 'north': return qz === 0;
      case 'south': return qz === 1;
      case 'west': return qx === 0;
      case 'east': return qx === 1;
    }
  };
  const backSide = isFacingSide(facing);
  if (shape === 'straight') return backSide;
  if (shape === 'outer_left') return backSide && isFacingSide(rotateLeft(facing));
  if (shape === 'outer_right') return backSide && isFacingSide(rotateRight(facing));
  if (shape === 'inner_left') return backSide || isFacingSide(rotateLeft(facing));
  if (shape === 'inner_right') return backSide || isFacingSide(rotateRight(facing));
  return backSide;
}

/**
 * Generate exact unit-local [0..1] box geometry for a Minecraft stair block
 * with full facing rotation, bottom/top inversion, and inner/outer corner merging.
 */
export function buildStairBoxes(
  facing: CardinalFacing,
  isTopHalf: boolean,
  shape: StairCornerShape,
): LocalBox[] {
  const baseY0 = isTopHalf ? 0.5 : 0.0;
  const baseY1 = isTopHalf ? 1.0 : 0.5;
  const stepY0 = isTopHalf ? 0.0 : 0.5;
  const stepY1 = isTopHalf ? 0.5 : 1.0;

  const boxes: LocalBox[] = [{ x0: 0, y0: baseY0, z0: 0, x1: 1, y1: baseY1, z1: 1 }];

  // Collect raised quadrants in a 2x2 grid
  const q: boolean[][] = [
    [hasRaisedQuadrant(0, 0, facing, shape), hasRaisedQuadrant(0, 1, facing, shape)],
    [hasRaisedQuadrant(1, 0, facing, shape), hasRaisedQuadrant(1, 1, facing, shape)],
  ];

  // Fast clean merge for straight stairs into a single box
  if (shape === 'straight') {
    if (facing === 'north') boxes.push({ x0: 0, y0: stepY0, z0: 0, x1: 1, y1: stepY1, z1: 0.5 });
    else if (facing === 'south') boxes.push({ x0: 0, y0: stepY0, z0: 0.5, x1: 1, y1: stepY1, z1: 1 });
    else if (facing === 'west') boxes.push({ x0: 0, y0: stepY0, z0: 0, x1: 0.5, y1: stepY1, z1: 1 });
    else boxes.push({ x0: 0.5, y0: stepY0, z0: 0, x1: 1, y1: stepY1, z1: 1 });
    return boxes;
  }

  for (let qx = 0; qx <= 1; qx += 1) {
    for (let qz = 0; qz <= 1; qz += 1) {
      if (!q[qx][qz]) continue;
      boxes.push({
        x0: qx * 0.5,
        y0: stepY0,
        z0: qz * 0.5,
        x1: (qx + 1) * 0.5,
        y1: stepY1,
        z1: (qz + 1) * 0.5,
      });
    }
  }
  return boxes;
}

/**
 * Generate unit-local box for a trapdoor (closed bottom/top or open against facing wall).
 */
export function buildTrapdoorBox(
  isTopHalf: boolean,
  isOpen: boolean,
  facing: CardinalFacing = 'south',
): LocalBox {
  const t = 0.1875; // exact Minecraft 3/16 block thickness
  if (!isOpen) {
    return isTopHalf
      ? { x0: 0, y0: 1 - t, z0: 0, x1: 1, y1: 1, z1: 1 }
      : { x0: 0, y0: 0, z0: 0, x1: 1, y1: t, z1: 1 };
  }
  switch (facing) {
    case 'north': return { x0: 0, y0: 0, z0: 1 - t, x1: 1, y1: 1, z1: 1 };
    case 'south': return { x0: 0, y0: 0, z0: 0, x1: 1, y1: 1, z1: t };
    case 'west': return { x0: 1 - t, y0: 0, z0: 0, x1: 1, y1: 1, z1: 1 };
    case 'east': return { x0: 0, y0: 0, z0: 0, x1: t, y1: 1, z1: 1 };
  }
}

/**
 * Infer door panel facing from adjacent solid wall/doorway blocks.
 */
export function inferDoorFacing(
  getNeighbor: (dx: number, dy: number, dz: number) => NeighborVoxelInfo | undefined,
): CardinalFacing {
  const solidEW =
    isSolidConnectable(getNeighbor(-1, 0, 0)?.shape) ||
    isSolidConnectable(getNeighbor(1, 0, 0)?.shape);
  const solidNS =
    isSolidConnectable(getNeighbor(0, 0, -1)?.shape) ||
    isSolidConnectable(getNeighbor(0, 0, 1)?.shape);
  if (solidEW && !solidNS) return 'south';
  if (solidNS && !solidEW) return 'east';
  return 'south';
}

export function buildDoorBox(facing: CardinalFacing, isOpen = false): LocalBox {
  const t = 0.1875;
  const effFacing = isOpen ? rotateRight(facing) : facing;
  switch (effFacing) {
    case 'north': return { x0: 0, y0: 0, z0: 1 - t, x1: 1, y1: 1, z1: 1 };
    case 'south': return { x0: 0, y0: 0, z0: 0, x1: 1, y1: 1, z1: t };
    case 'west': return { x0: 1 - t, y0: 0, z0: 0, x1: 1, y1: 1, z1: 1 };
    case 'east': return { x0: 0, y0: 0, z0: 0, x1: t, y1: 1, z1: 1 };
  }
}

/**
 * Clamp spectator fly-around camera coordinates cleanly inside the single active region
 * (512x512 horizontal bounds centered on anchor region, Y in Minecraft world height range).
 */
export function clampFlyPositionToRegion(
  x: number,
  y: number,
  z: number,
  regionOriginX: number,
  regionOriginZ: number,
  halfSpan = 256,
  minY = -64,
  maxY = 320,
): { x: number; y: number; z: number } {
  const margin = 4;
  const minX = regionOriginX - halfSpan + margin;
  const maxX = regionOriginX + halfSpan - margin;
  const minZ = regionOriginZ - halfSpan + margin;
  const maxZ = regionOriginZ + halfSpan - margin;
  return {
    x: Math.max(minX, Math.min(maxX, x)),
    y: Math.max(minY, Math.min(maxY, y)),
    z: Math.max(minZ, Math.min(maxZ, z)),
  };
}
