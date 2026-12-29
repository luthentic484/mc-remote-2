import type { VoxelShape } from './voxelMaterials';

export type CardinalFacing = 'north' | 'south' | 'east' | 'west';
export type BlockAttachment = 'floor' | 'wall' | 'ceiling';
export type BoxFaceKey = 'py' | 'ny' | 'px' | 'nx' | 'pz' | 'nz';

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
  /** Bed head (vs foot), hanging lantern (vs standing), or wall banner (vs standing). */
  isSpecial: boolean;
  /** Attachment surface for buttons & levers. */
  attachment: BlockAttachment;
  /** 0..3 count/variant for leaf litter, wildflowers, pink petals, rail curve/slope. */
  variant: number;
  /** 0..31 banner pattern index or extra style byte. */
  style: number;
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

/** A styled 3D box part with optional solid RGB tint, rotation around a pivot, and slot override. */
export interface StyledBoxPart {
  box: LocalBox;
  /** Optional RGBA solid tint (overrides atlas texture tint via white pixel slot 0 or direct vertex color). */
  rgb?: [number, number, number];
  /** If true, uses white solid slot 275 and vertex color rgb for crisp flat-colored parts (torch stick, lantern iron, rails, banner patterns). */
  useSolidColor?: boolean;
  /** Optional dedicated atlas slot override (e.g., white pillow 276, chest latch 277). */
  slotOverride?: number;
  /** Optional rotation around a local block pivot (radians). */
  rotate?: {
    pivotX: number;
    pivotY: number;
    pivotZ: number;
    rx?: number;
    ry?: number;
    rz?: number;
  };
  /** Optional face mask (default 0x3f = all 6 faces). */
  mask?: number;
}

export interface FenceConnections {
  north: boolean; // -Z
  south: boolean; // +Z
  east: boolean;  // +X
  west: boolean;  // -X
}

export interface UvRect {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

export interface BannerPatternDef {
  id: number;
  name: string;
}

export const BANNER_PATTERNS: readonly BannerPatternDef[] = [
  { id: 0, name: 'solid' },
  { id: 1, name: 'stripe_bottom' },
  { id: 2, name: 'stripe_top' },
  { id: 3, name: 'stripe_left' },
  { id: 4, name: 'stripe_right' },
  { id: 5, name: 'stripe_center' },
  { id: 6, name: 'stripe_middle' },
  { id: 7, name: 'cross' },
  { id: 8, name: 'border' },
  { id: 9, name: 'chevron' },
  { id: 10, name: 'diamond' },
  { id: 11, name: 'circle' },
  { id: 12, name: 'saltire' },
  { id: 13, name: 'gradient' },
  { id: 14, name: 'creeper' },
  { id: 15, name: 'half_vertical' },
] as const;

export const FLY_SPEED_PRESETS = [5, 8, 16, 24, 32, 48] as const;

/** Cycle flying speed strictly through 5 -> 8 -> 16 -> 24 -> 32 -> 48 -> 5 b/s. */
export function getNextFlySpeed(current: number): number {
  for (const preset of FLY_SPEED_PRESETS) {
    if (preset > current) return preset;
  }
  return FLY_SPEED_PRESETS[0];
}

export interface RenderRadiusPreset {
  id: 'near' | 'std' | 'far' | 'ultra';
  label: string;
  halfWindow: number;
  maxCache: number;
  rebuildThreshold: number;
}

export const RENDER_RADIUS_PRESETS: readonly RenderRadiusPreset[] = [
  { id: 'near', label: '12c', halfWindow: 96, maxCache: 64, rebuildThreshold: 44 },
  { id: 'std', label: '16c', halfWindow: 128, maxCache: 96, rebuildThreshold: 56 },
  { id: 'far', label: '24c', halfWindow: 192, maxCache: 160, rebuildThreshold: 64 },
  { id: 'ultra', label: '32c', halfWindow: 256, maxCache: 256, rebuildThreshold: 80 },
] as const;

export function getNextRenderRadiusId(current: RenderRadiusPreset['id']): RenderRadiusPreset['id'] {
  const idx = RENDER_RADIUS_PRESETS.findIndex((p) => p.id === current);
  return RENDER_RADIUS_PRESETS[(idx + 1) % RENDER_RADIUS_PRESETS.length].id;
}

const FACING_ORDER: readonly CardinalFacing[] = ['north', 'east', 'south', 'west'];
const ATTACH_ORDER: readonly BlockAttachment[] = ['floor', 'wall', 'ceiling'];

/**
 * Unpack an MCV2 (8-bit) or MCV3 (16-bit) per-voxel state value:
 * - bits 0..1: facing (0=north/-Z, 1=east/+X, 2=south/+Z, 3=west/-X)
 * - bit 2: isTopHalf (slab/stair/trapdoor/upper door)
 * - bit 3: isOpen (trapdoor/door/fence_gate/powered lever)
 * - bits 4..5: axis (0=y, 1=x, 2=z)
 * - bit 6: isSpecial (bed head / hanging lantern / wall banner)
 * - bits 7..8: attachment (0=floor, 1=wall, 2=ceiling)
 * - bits 9..10: variant (0..3)
 * - bits 11..15: style (0..31 banner pattern / crop stage)
 */
export function decodeVoxelStateByte(stateWord: number): DecodedBlockState {
  const facingIdx = stateWord & 0x03;
  const isTopHalf = (stateWord & 0x04) !== 0;
  const isOpen = (stateWord & 0x08) !== 0;
  const axisCode = (stateWord >> 4) & 0x03;
  const axis: 'y' | 'x' | 'z' = axisCode === 1 ? 'x' : axisCode === 2 ? 'z' : 'y';
  const isSpecial = (stateWord & 0x40) !== 0;
  const attachIdx = (stateWord >> 7) & 0x03;
  const variant = (stateWord >> 9) & 0x03;
  const style = (stateWord >> 11) & 0x1f;
  return {
    facing: FACING_ORDER[facingIdx] ?? 'south',
    isTopHalf,
    isOpen,
    axis,
    isSpecial,
    attachment: ATTACH_ORDER[attachIdx] ?? 'floor',
    variant,
    style,
  };
}

export function encodeVoxelStateByte(state: Partial<DecodedBlockState>): number {
  const facingIdx = state.facing ? FACING_ORDER.indexOf(state.facing) : 0;
  let b = facingIdx >= 0 ? facingIdx & 0x03 : 0;
  if (state.isTopHalf) b |= 0x04;
  if (state.isOpen) b |= 0x08;
  if (state.axis === 'x') b |= 0x10;
  else if (state.axis === 'z') b |= 0x20;
  if (state.isSpecial) b |= 0x40;
  if (state.attachment) {
    const ai = ATTACH_ORDER.indexOf(state.attachment);
    if (ai >= 0) b |= (ai & 0x03) << 7;
  }
  if (state.variant) b |= (state.variant & 0x03) << 9;
  if (state.style) b |= (state.style & 0x1f) << 11;
  return b;
}

/**
 * Rotate a unit-local [0..1] box around the block center (0.5, 0.5, 0.5) so a model authored
 * facing 'south' (+Z) turns cleanly to match north/east/south/west.
 */
export function rotateLocalBoxForFacing(box: LocalBox, facing: CardinalFacing): LocalBox {
  if (facing === 'south') return box;
  const cx = 0.5;
  const cz = 0.5;
  const pts: [number, number][] = [
    [box.x0 - cx, box.z0 - cz],
    [box.x1 - cx, box.z1 - cz],
  ];
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [dx, dz] of pts) {
    let rx = dx;
    let rz = dz;
    if (facing === 'north') {
      rx = -dx;
      rz = -dz;
    } else if (facing === 'east') {
      rx = dz;
      rz = -dx;
    } else if (facing === 'west') {
      rx = -dz;
      rz = dx;
    }
    const wx = rx + cx;
    const wz = rz + cz;
    if (wx < minX) minX = wx;
    if (wx > maxX) maxX = wx;
    if (wz < minZ) minZ = wz;
    if (wz > maxZ) maxZ = wz;
  }
  return { x0: minX, y0: box.y0, z0: minZ, x1: maxX, y1: box.y1, z1: maxZ };
}

/**
 * Compute proportional sub-region UVs inside an atlas slot so non-full blocks
 * (slabs, stairs, fences, doors, trapdoors, shelves, buttons, carpets) NEVER squeeze textures!
 */
export function computeBoxFaceUvs(
  slot: number,
  face: BoxFaceKey,
  lx0: number,
  ly0: number,
  lz0: number,
  lx1: number,
  ly1: number,
  lz1: number,
  atlasCols = 16,
  atlasRows = 32,
  inset = 0.0008,
): UvRect {
  const col = slot & (atlasCols - 1);
  const row = Math.floor(slot / atlasCols);
  const slotU0 = col / atlasCols;
  const slotU1 = (col + 1) / atlasCols;
  const slotV1 = 1 - row / atlasRows;
  const slotV0 = 1 - (row + 1) / atlasRows;

  // Clamp normalized local texel spans to [0..1]
  const c01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
  const fx0 = c01(lx0);
  const fx1 = c01(lx1);
  const fy0 = c01(ly0);
  const fy1 = c01(ly1);
  const fz0 = c01(lz0);
  const fz1 = c01(lz1);

  let su0 = 0;
  let su1 = 1;
  let sv0 = 0;
  let sv1 = 1;

  if (face === 'py' || face === 'ny') {
    su0 = fx0; su1 = fx1;
    sv0 = fz0; sv1 = fz1;
  } else if (face === 'px' || face === 'nx') {
    su0 = fz0; su1 = fz1;
    sv0 = fy0; sv1 = fy1;
  } else {
    su0 = fx0; su1 = fx1;
    sv0 = fy0; sv1 = fy1;
  }

  const uSpan = slotU1 - slotU0;
  const vSpan = slotV1 - slotV0;
  const u0 = slotU0 + su0 * uSpan + inset;
  const u1 = slotU0 + su1 * uSpan - inset;
  const v0 = slotV0 + sv0 * vSpan + inset;
  const v1 = slotV0 + sv1 * vSpan - inset;
  return {
    u0: Math.min(u0, u1),
    u1: Math.max(u0, u1),
    v0: Math.min(v0, v1),
    v1: Math.max(v0, v1),
  };
}

/** Resolve which texture slot applies to a specific box face (honoring frontSlot ONLY on the facing side!). */
export function resolveFaceSlot(
  face: BoxFaceKey,
  facing: CardinalFacing,
  topSlot: number,
  sideSlot: number,
  botSlot: number,
  frontSlot?: number,
): number {
  if (face === 'py') return topSlot;
  if (face === 'ny') return botSlot;
  if (frontSlot !== undefined) {
    if (
      (facing === 'north' && face === 'nz') ||
      (facing === 'south' && face === 'pz') ||
      (facing === 'east' && face === 'px') ||
      (facing === 'west' && face === 'nx')
    ) {
      return frontSlot;
    }
  }
  return sideSlot;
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
    shape === 'fence_gate' ||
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
      return (
        n.shape === 'wall' ||
        n.shape === 'cube' ||
        n.shape === 'fence' ||
        n.shape === 'fence_gate' ||
        n.shape === 'door'
      );
    }
    return (
      n.shape === 'fence' ||
      n.shape === 'fence_gate' ||
      n.shape === 'wall' ||
      n.shape === 'cube' ||
      n.shape === 'door'
    );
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
 * or cobblestone wall (post + full-height wall segments).
 */
export function buildFenceBoxes(
  kind: 'fence' | 'wall',
  conns: FenceConnections,
): LocalBox[] {
  if (kind === 'wall') {
    const straightNS = conns.north && conns.south && !conns.east && !conns.west;
    const straightEW = conns.east && conns.west && !conns.north && !conns.south;
    const boxes: LocalBox[] = [];
    if (!straightNS && !straightEW) {
      boxes.push({ x0: 0.25, y0: 0, z0: 0.25, x1: 0.75, y1: 1.0, z1: 0.75 });
    } else {
      boxes.push({ x0: 0.3125, y0: 0, z0: 0.3125, x1: 0.6875, y1: 0.875, z1: 0.6875 });
    }
    if (conns.north) boxes.push({ x0: 0.3125, y0: 0, z0: 0, x1: 0.6875, y1: 0.875, z1: 0.5 });
    if (conns.south) boxes.push({ x0: 0.3125, y0: 0, z0: 0.5, x1: 0.6875, y1: 0.875, z1: 1 });
    if (conns.west) boxes.push({ x0: 0, y0: 0, z0: 0.3125, x1: 0.5, y1: 0.875, z1: 0.6875 });
    if (conns.east) boxes.push({ x0: 0.5, y0: 0, z0: 0.3125, x1: 1, y1: 0.875, z1: 0.6875 });
    return boxes;
  }

  // Standard Minecraft fence: 4px center post (6..10/16) + two 2px wide horizontal bars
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

/** Build authentic Minecraft 3D Fence Gate (side posts + swinging inner bars). */
export function buildFenceGateBoxes(facing: CardinalFacing, isOpen: boolean): LocalBox[] {
  const base: LocalBox[] = [
    // Two outer posts (2x11x2 px)
    { x0: 0, y0: 0.3125, z0: 0.4375, x1: 0.125, y1: 1.0, z1: 0.5625 },
    { x0: 0.875, y0: 0.3125, z0: 0.4375, x1: 1, y1: 1.0, z1: 0.5625 },
  ];
  if (!isOpen) {
    base.push(
      { x0: 0.125, y0: 0.375, z0: 0.4375, x1: 0.875, y1: 0.5625, z1: 0.5625 },
      { x0: 0.125, y0: 0.75, z0: 0.4375, x1: 0.875, y1: 0.9375, z1: 0.5625 },
      { x0: 0.375, y0: 0.5625, z0: 0.4375, x1: 0.625, y1: 0.75, z1: 0.5625 },
    );
  } else {
    // Swung open inward toward +Z
    base.push(
      { x0: 0, y0: 0.375, z0: 0.5625, x1: 0.125, y1: 0.9375, z1: 0.9375 },
      { x0: 0.875, y0: 0.375, z0: 0.5625, x1: 1, y1: 0.9375, z1: 0.9375 },
    );
  }
  return base.map((b) => rotateLocalBoxForFacing(b, facing));
}

export function inferStairFacing(
  getNeighbor: (dx: number, dy: number, dz: number) => NeighborVoxelInfo | undefined,
): CardinalFacing {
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
    if (frontUp && (frontUp.shape === 'stair' || frontUp.shape === 'cube' || frontUp.shape === 'slab')) {
      score += 4;
    }
    if (front && isSolidConnectable(front.shape) && front.shape !== 'stair') score += 2.2;
    if (front && front.shape === 'stair') score += 1.0;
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

  const frontFacing = isDiffAxisStair(front);
  if (frontFacing) {
    if (frontFacing === rotateLeft(facing)) return 'outer_left';
    if (frontFacing === rotateRight(facing)) return 'outer_right';
  }

  const backFacing = isDiffAxisStair(back);
  if (backFacing) {
    if (backFacing === rotateLeft(facing)) return 'inner_left';
    if (backFacing === rotateRight(facing)) return 'inner_right';
  }

  return 'straight';
}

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

  if (shape === 'straight') {
    if (facing === 'north') boxes.push({ x0: 0, y0: stepY0, z0: 0, x1: 1, y1: stepY1, z1: 0.5 });
    else if (facing === 'south') boxes.push({ x0: 0, y0: stepY0, z0: 0.5, x1: 1, y1: stepY1, z1: 1 });
    else if (facing === 'west') boxes.push({ x0: 0, y0: stepY0, z0: 0, x1: 0.5, y1: stepY1, z1: 1 });
    else boxes.push({ x0: 0.5, y0: stepY0, z0: 0, x1: 1, y1: stepY1, z1: 1 });
    return boxes;
  }

  for (let qx = 0; qx <= 1; qx += 1) {
    for (let qz = 0; qz <= 1; qz += 1) {
      if (!hasRaisedQuadrant(qx as 0 | 1, qz as 0 | 1, facing, shape)) continue;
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

export function buildTrapdoorBox(
  isTopHalf: boolean,
  isOpen: boolean,
  facing: CardinalFacing = 'south',
): LocalBox {
  const t = 0.1875;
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

// === Real 3D Decorative & Workstation Block Models (ZERO 2D sprites / ZERO squashed cubes!) ===

/**
 * Real 3D Torch (standing OR slanted wall-attached!).
 * - Standing: vertical 2x10x2 wooden stick + ember collar + glowing 3D flame core!
 * - Wall: anchored flush against the wall behind `facing`, tilted ~22.5° outward into the room!
 */
export function buildTorchParts(
  facing: CardinalFacing,
  isWall: boolean,
  variant: 'normal' | 'soul' | 'redstone' = 'normal',
): StyledBoxPart[] {
  const stickRgb: [number, number, number] = [138, 102, 58];
  const bandRgb: [number, number, number] = [74, 52, 30];
  const flameOuter: [number, number, number] =
    variant === 'soul' ? [68, 224, 240] : variant === 'redstone' ? [232, 38, 28] : [255, 168, 42];
  const flameCore: [number, number, number] =
    variant === 'soul' ? [196, 250, 255] : variant === 'redstone' ? [255, 128, 92] : [255, 244, 148];

  const baseParts: StyledBoxPart[] = [
    // Stick (2x8x2 px)
    {
      box: { x0: 0.4375, y0: 0, z0: 0.4375, x1: 0.5625, y1: 0.5, z1: 0.5625 },
      rgb: stickRgb,
      useSolidColor: true,
    },
    // Dark charred collar (2x1x2 px)
    {
      box: { x0: 0.432, y0: 0.5, z0: 0.432, x1: 0.568, y1: 0.5625, z1: 0.568 },
      rgb: bandRgb,
      useSolidColor: true,
    },
    // Glowing outer flame head (2.2x2x2.2 px)
    {
      box: { x0: 0.43, y0: 0.5625, z0: 0.43, x1: 0.57, y1: 0.6875, z1: 0.57 },
      rgb: flameOuter,
      useSolidColor: true,
    },
    // Bright hot inner ember tip
    {
      box: { x0: 0.455, y0: 0.66, z0: 0.455, x1: 0.545, y1: 0.77, z1: 0.545 },
      rgb: flameCore,
      useSolidColor: true,
    },
  ];

  if (!isWall) return baseParts;

  // Wall torch: mount base near wall opposite `facing` (e.g. facing='south' -> mounted on north z=0 wall, leaning +Z!)
  const tilt = 0.4; // ~22.9° authentic Minecraft slant
  let offsetX = 0;
  let offsetZ = 0;
  let rx = 0;
  let rz = 0;
  if (facing === 'south') {
    offsetZ = -0.34;
    rx = tilt;
  } else if (facing === 'north') {
    offsetZ = 0.34;
    rx = -tilt;
  } else if (facing === 'east') {
    offsetX = -0.34;
    rz = -tilt;
  } else {
    offsetX = 0.34;
    rz = tilt;
  }

  return baseParts.map((p) => ({
    ...p,
    box: {
      x0: p.box.x0 + offsetX,
      y0: p.box.y0 + 0.19,
      z0: p.box.z0 + offsetZ,
      x1: p.box.x1 + offsetX,
      y1: p.box.y1 + 0.19,
      z1: p.box.z1 + offsetZ,
    },
    rotate: {
      pivotX: 0.5 + offsetX,
      pivotY: 0.24,
      pivotZ: 0.5 + offsetZ,
      rx,
      rz,
    },
  }));
}

/** Real 3D Lantern (6x7x6 iron cage + top cap + glowing core + optional hanging chain!). */
export function buildLanternParts(
  isHanging: boolean,
  variant: 'normal' | 'soul' = 'normal',
): StyledBoxPart[] {
  const iron: [number, number, number] = [66, 70, 78];
  const ironDark: [number, number, number] = [44, 46, 54];
  const glow: [number, number, number] = variant === 'soul' ? [88, 224, 238] : [255, 206, 102];
  const core: [number, number, number] = variant === 'soul' ? [196, 252, 255] : [255, 246, 192];
  const oy = isHanging ? 0.0625 : 0; // 1px lift when hanging

  const parts: StyledBoxPart[] = [
    // Iron base plate
    { box: { x0: 0.3125, y0: oy, z0: 0.3125, x1: 0.6875, y1: oy + 0.0625, z1: 0.6875 }, rgb: ironDark, useSolidColor: true },
    // Glowing inner lantern glass
    { box: { x0: 0.34375, y0: oy + 0.0625, z0: 0.34375, x1: 0.65625, y1: oy + 0.375, z1: 0.65625 }, rgb: glow, useSolidColor: true },
    // Bright ember core inside
    { box: { x0: 0.40625, y0: oy + 0.14, z0: 0.40625, x1: 0.59375, y1: oy + 0.31, z1: 0.59375 }, rgb: core, useSolidColor: true },
    // Four vertical corner iron bars
    { box: { x0: 0.3125, y0: oy + 0.0625, z0: 0.3125, x1: 0.355, y1: oy + 0.375, z1: 0.355 }, rgb: iron, useSolidColor: true },
    { box: { x0: 0.645, y0: oy + 0.0625, z0: 0.3125, x1: 0.6875, y1: oy + 0.375, z1: 0.355 }, rgb: iron, useSolidColor: true },
    { box: { x0: 0.3125, y0: oy + 0.0625, z0: 0.645, x1: 0.355, y1: oy + 0.375, z1: 0.6875 }, rgb: iron, useSolidColor: true },
    { box: { x0: 0.645, y0: oy + 0.0625, z0: 0.645, x1: 0.6875, y1: oy + 0.375, z1: 0.6875 }, rgb: iron, useSolidColor: true },
    // Top iron rim
    { box: { x0: 0.3125, y0: oy + 0.375, z0: 0.3125, x1: 0.6875, y1: oy + 0.4375, z1: 0.6875 }, rgb: ironDark, useSolidColor: true },
    // Stepped top chimney cap (4x2x4 px)
    { box: { x0: 0.375, y0: oy + 0.4375, z0: 0.375, x1: 0.625, y1: oy + 0.5625, z1: 0.625 }, rgb: iron, useSolidColor: true },
    // Handle ring
    { box: { x0: 0.4375, y0: oy + 0.5625, z0: 0.46875, x1: 0.5625, y1: oy + 0.6875, z1: 0.53125 }, rgb: ironDark, useSolidColor: true },
  ];
  if (isHanging) {
    // Chain connecting lantern handle to ceiling block above
    parts.push({
      box: { x0: 0.46875, y0: oy + 0.6875, z0: 0.46875, x1: 0.53125, y1: 1.0, z1: 0.53125 },
      rgb: ironDark,
      useSolidColor: true,
    });
  }
  return parts;
}

/** Real 3D Chest (inset 14x14 body + distinct lid + protruding metal clasp latch — NOT a barrel!). */
export function buildChestParts(facing: CardinalFacing, latchSlot = 277): StyledBoxPart[] {
  const parts: StyledBoxPart[] = [
    // Lower chest body (14x10x14 px)
    { box: { x0: 0.0625, y0: 0, z0: 0.0625, x1: 0.9375, y1: 0.625, z1: 0.9375 } },
    // Slightly overhanging chest lid (14x5x14 px)
    { box: { x0: 0.0625, y0: 0.5625, z0: 0.0625, x1: 0.9375, y1: 0.875, z1: 0.9375 } },
    // Protruding front clasp/latch (2x4x1 px on +Z front face before facing rotation)
    {
      box: { x0: 0.4375, y0: 0.4375, z0: 0.9375, x1: 0.5625, y1: 0.6875, z1: 1.0 },
      slotOverride: latchSlot,
    },
  ];
  return parts.map((p) => ({
    ...p,
    box: rotateLocalBoxForFacing(p.box, facing),
  }));
}

/** Real 3D Bed half (4 wooden legs + oak bed frame + colored mattress/blanket + white pillow on head!). */
export function buildBedParts(
  facing: CardinalFacing,
  isHead: boolean,
  blanketRgb: [number, number, number],
  pillowSlot = 276,
): StyledBoxPart[] {
  const wood: [number, number, number] = [162, 130, 78];
  const parts: StyledBoxPart[] = [
    // Wooden frame base (y = 3..6/16)
    { box: { x0: 0, y0: 0.1875, z0: 0, x1: 1, y1: 0.375, z1: 1 }, rgb: wood, useSolidColor: true },
    // Colored blanket/mattress top (y = 6..9/16)
    { box: { x0: 0, y0: 0.375, z0: 0, x1: 1, y1: 0.5625, z1: 1 }, rgb: blanketRgb, useSolidColor: true },
  ];
  if (isHead) {
    // 2 head-end legs + white pillow sheet covering head edge
    parts.push(
      { box: { x0: 0, y0: 0, z0: 0, x1: 0.1875, y1: 0.1875, z1: 0.1875 }, rgb: wood, useSolidColor: true },
      { box: { x0: 0.8125, y0: 0, z0: 0, x1: 1, y1: 0.1875, z1: 0.1875 }, rgb: wood, useSolidColor: true },
      { box: { x0: 0.0625, y0: 0.555, z0: 0.0625, x1: 0.9375, y1: 0.625, z1: 0.4375 }, slotOverride: pillowSlot },
    );
  } else {
    // 2 foot-end legs
    parts.push(
      { box: { x0: 0, y0: 0, z0: 0.8125, x1: 0.1875, y1: 0.1875, z1: 1 }, rgb: wood, useSolidColor: true },
      { box: { x0: 0.8125, y0: 0, z0: 0.8125, x1: 1, y1: 0.1875, z1: 1 }, rgb: wood, useSolidColor: true },
    );
  }
  return parts.map((p) => ({
    ...p,
    box: rotateLocalBoxForFacing(p.box, facing),
  }));
}

/**
 * Real 3D Banner with pole, crossbar, colored cloth panel, AND crisp geometric pattern overlays!
 */
export function buildBannerParts(
  facing: CardinalFacing,
  isWall: boolean,
  baseRgb: [number, number, number],
  patternRgb: [number, number, number],
  patternId: number,
): StyledBoxPart[] {
  const poleRgb: [number, number, number] = [132, 98, 56];
  const clothZ0 = isWall ? 0.08 : 0.53;
  const clothZ1 = isWall ? 0.14 : 0.59;
  const clothY0 = isWall ? 0.0 : 0.12;
  const clothY1 = isWall ? 1.0 : 1.72;
  const barY = isWall ? 0.94 : 1.72;

  const parts: StyledBoxPart[] = [
    // Horizontal wooden crossbar holding cloth
    { box: { x0: 0.02, y0: barY, z0: clothZ0 - 0.04, x1: 0.98, y1: barY + 0.08, z1: clothZ1 + 0.04 }, rgb: poleRgb, useSolidColor: true },
    // Main hanging cloth panel
    { box: { x0: 0.06, y0: clothY0, z0: clothZ0, x1: 0.94, y1: clothY1, z1: clothZ1 }, rgb: baseRgb, useSolidColor: true },
  ];

  if (!isWall) {
    // Standing vertical oak pole
    parts.push({
      box: { x0: 0.44, y0: 0, z0: 0.44, x1: 0.56, y1: 1.78, z1: 0.56 },
      rgb: poleRgb,
      useSolidColor: true,
    });
  }

  // Pattern overlay slightly proud on both front & back of cloth so designs read cleanly from any angle!
  const pZ0 = clothZ0 - 0.008;
  const pZ1 = clothZ1 + 0.008;
  const addPat = (x0: number, y0: number, x1: number, y1: number) => {
    parts.push({
      box: {
        x0: 0.06 + x0 * 0.88,
        y0: clothY0 + y0 * (clothY1 - clothY0),
        z0: pZ0,
        x1: 0.06 + x1 * 0.88,
        y1: clothY0 + y1 * (clothY1 - clothY0),
        z1: pZ1,
      },
      rgb: patternRgb,
      useSolidColor: true,
    });
  };

  switch (patternId & 0x0f) {
    case 1: addPat(0, 0, 1, 0.25); break; // stripe_bottom
    case 2: addPat(0, 0.75, 1, 1); break; // stripe_top
    case 3: addPat(0, 0, 0.28, 1); break; // stripe_left
    case 4: addPat(0.72, 0, 1, 1); break; // stripe_right
    case 5: addPat(0.36, 0, 0.64, 1); break; // stripe_center
    case 6: addPat(0, 0.38, 1, 0.62); break; // stripe_middle
    case 7: // cross
      addPat(0.36, 0, 0.64, 1);
      addPat(0, 0.42, 1, 0.62);
      break;
    case 8: // border
      addPat(0, 0, 1, 0.12);
      addPat(0, 0.88, 1, 1);
      addPat(0, 0, 0.14, 1);
      addPat(0.86, 0, 1, 1);
      break;
    case 9: // chevron
      addPat(0.08, 0.08, 0.38, 0.24);
      addPat(0.35, 0.2, 0.65, 0.36);
      addPat(0.62, 0.08, 0.92, 0.24);
      break;
    case 10: // diamond
      addPat(0.35, 0.25, 0.65, 0.75);
      addPat(0.2, 0.38, 0.8, 0.62);
      break;
    case 11: // circle
      addPat(0.28, 0.36, 0.72, 0.64);
      break;
    case 12: // saltire
      addPat(0.08, 0.72, 0.38, 0.9);
      addPat(0.62, 0.72, 0.92, 0.9);
      addPat(0.35, 0.4, 0.65, 0.6);
      addPat(0.08, 0.1, 0.38, 0.28);
      addPat(0.62, 0.1, 0.92, 0.28);
      break;
    case 13: // gradient bands
      addPat(0, 0, 1, 0.18);
      addPat(0, 0.24, 1, 0.36);
      addPat(0, 0.42, 1, 0.48);
      break;
    case 14: // creeper emblem
      addPat(0.2, 0.62, 0.42, 0.76);
      addPat(0.58, 0.62, 0.8, 0.76);
      addPat(0.38, 0.42, 0.62, 0.62);
      addPat(0.26, 0.28, 0.42, 0.48);
      addPat(0.58, 0.28, 0.74, 0.48);
      break;
    case 15: // half vertical
      addPat(0, 0, 0.5, 1);
      break;
    default: break;
  }

  return parts.map((p) => ({
    ...p,
    box: rotateLocalBoxForFacing(p.box, facing),
  }));
}

/** Real 3D Rail track (wooden ties + twin iron/gold rails + redstone accents). */
export function buildRailParts(
  axis: 'x' | 'z' | 'y',
  variant: 'normal' | 'powered' | 'detector' | 'activator' = 'normal',
): StyledBoxPart[] {
  const tieRgb: [number, number, number] = [118, 86, 52];
  const railRgb: [number, number, number] =
    variant === 'powered' ? [228, 188, 62] : [168, 174, 182];
  const parts: StyledBoxPart[] = [];

  // Four wooden cross-ties (12x0.8x2 px)
  for (const cz of [0.1, 0.35, 0.6, 0.85]) {
    parts.push({
      box: { x0: 0.125, y0: 0.0, z0: cz - 0.05, x1: 0.875, y1: 0.045, z1: cz + 0.05 },
      rgb: tieRgb,
      useSolidColor: true,
    });
  }
  // Twin longitudinal metal rails (2x1x16 px)
  parts.push(
    { box: { x0: 0.15, y0: 0.045, z0: 0, x1: 0.27, y1: 0.095, z1: 1 }, rgb: railRgb, useSolidColor: true },
    { box: { x0: 0.73, y0: 0.045, z0: 0, x1: 0.85, y1: 0.095, z1: 1 }, rgb: railRgb, useSolidColor: true },
  );
  // Redstone center detail for powered/detector/activator rails
  if (variant === 'powered' || variant === 'activator') {
    parts.push({
      box: { x0: 0.4375, y0: 0.045, z0: 0.18, x1: 0.5625, y1: 0.075, z1: 0.82 },
      rgb: [218, 38, 32],
      useSolidColor: true,
    });
  } else if (variant === 'detector') {
    parts.push({
      box: { x0: 0.3125, y0: 0.045, z0: 0.3125, x1: 0.6875, y1: 0.085, z1: 0.6875 },
      rgb: [132, 134, 138],
      useSolidColor: true,
    });
    parts.push({
      box: { x0: 0.4375, y0: 0.085, z0: 0.4375, x1: 0.5625, y1: 0.1, z1: 0.5625 },
      rgb: [224, 48, 36],
      useSolidColor: true,
    });
  }

  if (axis === 'x') {
    return parts.map((p) => ({
      ...p,
      box: rotateLocalBoxForFacing(p.box, 'east'),
    }));
  }
  return parts;
}

/** Real 3D Button (6x2x4 px attached to floor, wall, or ceiling!). */
export function buildButtonBox(facing: CardinalFacing, attachment: BlockAttachment = 'wall'): LocalBox {
  if (attachment === 'floor') {
    const b: LocalBox = { x0: 0.3125, y0: 0, z0: 0.375, x1: 0.6875, y1: 0.125, z1: 0.625 };
    return rotateLocalBoxForFacing(b, facing);
  }
  if (attachment === 'ceiling') {
    const b: LocalBox = { x0: 0.3125, y0: 0.875, z0: 0.375, x1: 0.6875, y1: 1.0, z1: 0.625 };
    return rotateLocalBoxForFacing(b, facing);
  }
  // Wall-mounted opposite `facing` (e.g. facing='south' -> mounted on north z=0 wall)
  const b: LocalBox = { x0: 0.3125, y0: 0.375, z0: 0, x1: 0.6875, y1: 0.625, z1: 0.125 };
  return rotateLocalBoxForFacing(b, getOppositeFacing(facing));
}

/** Real 3D Lever (cobblestone base + angled wooden handle stick toggled on/off!). */
export function buildLeverParts(
  facing: CardinalFacing,
  attachment: BlockAttachment = 'floor',
  powered = false,
): StyledBoxPart[] {
  const baseRgb: [number, number, number] = [112, 112, 116];
  const stickRgb: [number, number, number] = [132, 98, 56];
  const tilt = powered ? 0.65 : -0.65;
  const parts: StyledBoxPart[] = [
    {
      box: { x0: 0.3125, y0: 0, z0: 0.25, x1: 0.6875, y1: 0.1875, z1: 0.75 },
      rgb: baseRgb,
      useSolidColor: true,
    },
    {
      box: { x0: 0.4375, y0: 0.15, z0: 0.4375, x1: 0.5625, y1: 0.68, z1: 0.5625 },
      rgb: stickRgb,
      useSolidColor: true,
      rotate: { pivotX: 0.5, pivotY: 0.16, pivotZ: 0.5, rx: tilt },
    },
  ];
  if (attachment === 'wall') {
    return parts.map((p) => ({
      ...p,
      box: rotateLocalBoxForFacing(
        {
          x0: p.box.x0,
          y0: p.box.z0,
          z0: p.box.y0,
          x1: p.box.x1,
          y1: p.box.z1,
          z1: p.box.y1,
        },
        getOppositeFacing(facing),
      ),
      rotate: undefined,
    }));
  }
  return parts.map((p) => ({
    ...p,
    box: rotateLocalBoxForFacing(p.box, facing),
  }));
}

/** Real 3D Wooden Shelf (recessed backing + top/bottom shelves + side trim — NOT a squashed cube!). */
export function buildShelfBoxes(facing: CardinalFacing): LocalBox[] {
  const boxes: LocalBox[] = [
    // Back board flush on north z=0 side
    { x0: 0, y0: 0, z0: 0, x1: 1, y1: 1, z1: 0.1875 },
    // Top plank lip
    { x0: 0, y0: 0.8125, z0: 0.1875, x1: 1, y1: 1.0, z1: 0.375 },
    // Bottom plank lip
    { x0: 0, y0: 0, z0: 0.1875, x1: 1, y1: 0.1875, z1: 0.375 },
    // Left & right side brackets
    { x0: 0, y0: 0.1875, z0: 0.1875, x1: 0.125, y1: 0.8125, z1: 0.3125 },
    { x0: 0.875, y0: 0.1875, z0: 0.1875, x1: 1.0, y1: 0.8125, z1: 0.3125 },
    // Center divider
    { x0: 0.4375, y0: 0.1875, z0: 0.1875, x1: 0.5625, y1: 0.8125, z1: 0.28125 },
  ];
  return boxes.map((b) => rotateLocalBoxForFacing(b, getOppositeFacing(facing)));
}

/** Real 3D Campfire (crossed wooden logs + glowing ember bed + bright flames!). */
export function buildCampfireParts(variant: 'normal' | 'soul' = 'normal'): StyledBoxPart[] {
  const logRgb: [number, number, number] = [94, 68, 40];
  const ashRgb: [number, number, number] = [48, 44, 42];
  const flame1: [number, number, number] = variant === 'soul' ? [68, 224, 240] : [248, 128, 28];
  const flame2: [number, number, number] = variant === 'soul' ? [186, 250, 255] : [255, 222, 76];
  return [
    { box: { x0: 0, y0: 0, z0: 0.0625, x1: 1, y1: 0.25, z1: 0.3125 }, rgb: logRgb, useSolidColor: true },
    { box: { x0: 0, y0: 0, z0: 0.6875, x1: 1, y1: 0.25, z1: 0.9375 }, rgb: logRgb, useSolidColor: true },
    { box: { x0: 0.0625, y0: 0.1875, z0: 0, x1: 0.3125, y1: 0.4375, z1: 1 }, rgb: logRgb, useSolidColor: true },
    { box: { x0: 0.6875, y0: 0.1875, z0: 0, x1: 0.9375, y1: 0.4375, z1: 1 }, rgb: logRgb, useSolidColor: true },
    { box: { x0: 0.1875, y0: 0.0, z0: 0.1875, x1: 0.8125, y1: 0.14, z1: 0.8125 }, rgb: ashRgb, useSolidColor: true },
    { box: { x0: 0.28, y0: 0.18, z0: 0.28, x1: 0.72, y1: 0.62, z1: 0.72 }, rgb: flame1, useSolidColor: true },
    { box: { x0: 0.38, y0: 0.26, z0: 0.38, x1: 0.62, y1: 0.84, z1: 0.62 }, rgb: flame2, useSolidColor: true },
  ];
}

/**
 * Multi-level 3D micro-clusters for **leaf_litter**, **wildflowers**, and **pink_petals**
 * with authentic **1–2 pixel height variation** (y = 0.02..0.1875) matching in-game models!
 */
export function buildFloorClusterParts(
  kind: 'wildflowers' | 'pink_petals' | 'leaf_litter',
  wx: number,
  wz: number,
  variant = 3,
): StyledBoxPart[] {
  const count = Math.max(1, Math.min(4, variant === 0 ? 3 : variant));
  const seed = Math.abs(Math.imul(wx, 374761393) ^ Math.imul(wz, 668265263));
  const parts: StyledBoxPart[] = [];
  const corners: [number, number][] = [
    [0.08, 0.08],
    [0.54, 0.12],
    [0.14, 0.54],
    [0.56, 0.56],
  ];

  const px = 1 / 16; // 0.0625
  for (let i = 0; i < count; i += 1) {
    const [cx, cz] = corners[(i + (seed & 3)) & 3];
    // 1-2 pixel height variation per clump (matching Minecraft's stepped flowers & litter!)
    const pxH = ((seed >> (i * 2)) & 1) + 1; // strictly 1 or 2 pixels height variation
    const topY = pxH * px; // 0.0625 or 0.125

    if (kind === 'leaf_litter') {
      const palette: [number, number, number][] = [
        [152, 102, 52],
        [124, 78, 38],
        [174, 122, 62],
        [106, 72, 42],
      ];
      const leafCol = palette[(i + (seed & 3)) & 3];
      // Slight varied leaf plate resting 1px or 2px high
      parts.push({
        box: { x0: cx, y0: 0.005, z0: cz, x1: cx + 0.34, y1: 0.005 + topY * 0.45, z1: cz + 0.3 },
        rgb: leafCol,
        useSolidColor: true,
      });
    } else if (kind === 'pink_petals') {
      const stemRgb: [number, number, number] = [84, 138, 56];
      const petalRgb: [number, number, number] = i % 2 === 0 ? [252, 194, 224] : [238, 152, 198];
      const centerRgb: [number, number, number] = [248, 226, 138];
      // Tiny green stem lifting blossom 1–2 px (or 3 px on tallest cluster)
      const flowerH = topY + 0.0625;
      parts.push(
        {
          box: { x0: cx + 0.12, y0: 0, z0: cz + 0.12, x1: cx + 0.18, y1: flowerH, z1: cz + 0.18 },
          rgb: stemRgb,
          useSolidColor: true,
        },
        {
          box: { x0: cx + 0.02, y0: flowerH, z0: cz + 0.02, x1: cx + 0.28, y1: flowerH + 0.04, z1: cz + 0.28 },
          rgb: petalRgb,
          useSolidColor: true,
        },
        {
          box: { x0: cx + 0.11, y0: flowerH + 0.04, z0: cz + 0.11, x1: cx + 0.19, y1: flowerH + 0.055, z1: cz + 0.19 },
          rgb: centerRgb,
          useSolidColor: true,
        },
      );
    } else {
      // Wildflowers: yellow & white blossoms on 1–2 px varied green stems
      const stemRgb: [number, number, number] = [88, 146, 52];
      const petalRgb: [number, number, number] = i % 2 === 0 ? [248, 222, 74] : [248, 246, 232];
      const centerRgb: [number, number, number] = i % 2 === 0 ? [255, 248, 194] : [244, 198, 52];
      const flowerH = topY + 0.0625;
      parts.push(
        {
          box: { x0: cx + 0.11, y0: 0, z0: cz + 0.11, x1: cx + 0.17, y1: flowerH, z1: cz + 0.17 },
          rgb: stemRgb,
          useSolidColor: true,
        },
        {
          box: { x0: cx + 0.02, y0: flowerH, z0: cz + 0.02, x1: cx + 0.26, y1: flowerH + 0.045, z1: cz + 0.26 },
          rgb: petalRgb,
          useSolidColor: true,
        },
        {
          box: { x0: cx + 0.1, y0: flowerH + 0.045, z0: cz + 0.1, x1: cx + 0.18, y1: flowerH + 0.06, z1: cz + 0.18 },
          rgb: centerRgb,
          useSolidColor: true,
        },
      );
    }
  }
  return parts;
}

/**
 * Clamp spectator fly-around camera coordinates cleanly inside active world bounds
 * (scales cleanly with increased render distance presets!).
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
