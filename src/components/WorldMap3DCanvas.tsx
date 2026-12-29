import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Compass,
  Eye,
  Hand,
  Loader2,
  Move3D,
  Orbit,
  RefreshCw,
  X,
} from 'lucide-react';
import type {
  ConnectionMode,
  LedgerEvent,
  MapSource,
  RadarPlayer,
  TrailPoint,
  Waypoint,
} from '../types/server';
import {
  buildMapAtlasUrl,
  buildMapHeightUrl,
  buildMapMeshUrl,
  buildMapTileUrl,
} from '../utils/apiClient';
import {
  generateDemoVoxelPatch,
  renderDemoRegionHeightCanvas,
  renderDemoRegionTileCanvas,
} from '../utils/demoWorldMap';
import {
  formatDimension,
  getPlayerHeadUrl,
  normalizeMapDimension,
  pickPlayerTrailColor,
  type MapDimension,
} from '../utils/playerFormat';
import {
  ATLAS_COLS,
  ATLAS_ROWS,
  MC_DYE_COLORS,
  buildFallbackVoxelAtlasCanvas,
  getVoxelMaterial,
  parseVoxelPatchBuffer,
  type DecodedVoxelPatch,
} from '../utils/voxelMaterials';
import {
  RENDER_RADIUS_PRESETS,
  buildBannerParts,
  buildBedParts,
  buildButtonBox,
  buildCampfireParts,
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
  getNextFlySpeed,
  getNextRenderRadiusId,
  inferDoorFacing,
  inferStairFacing,
  resolveFaceSlot,
  type BoxFaceKey,
  type CardinalFacing,
  type NeighborVoxelInfo,
  type RenderRadiusPreset,
  type StyledBoxPart,
} from '../utils/voxelGeometry';

export interface WorldMap3DPlayer extends RadarPlayer {
  normDim: MapDimension;
  color: string;
}

export interface WorldMap3DWaypoint extends Waypoint {
  normDim: MapDimension;
}

interface WorldMap3DCanvasProps {
  dimension: MapDimension;
  source: MapSource;
  backup?: string;
  mode: ConnectionMode;
  apiUrl: string;
  token: string;
  exploredRegions: { rx: number; rz: number; rev: number }[];
  regionSet: Map<string, number>;
  allPlayers: WorldMap3DPlayer[];
  dimPlayers: WorldMap3DPlayer[];
  dimWaypoints: WorldMap3DWaypoint[];
  dimLedgerEvents: LedgerEvent[];
  trails?: Record<string, TrailPoint[]>;
  showTrails: boolean;
  showWaypoints: boolean;
  showBedsDeaths: boolean;
  showGrid: boolean;
  showPlayerLabels: boolean;
  flyMode: boolean;
  hiddenTrailPlayers: Record<string, boolean>;
  highlightedPlayer: string | null;
  followPlayerName: string | null;
  selectedCoord: { x: number; y: number | null; z: number } | null;
  cameraGoal: { x: number; y?: number; z: number; distance?: number; seq: number } | null;
  flushSeq: number;
  onStopFollow: () => void;
  onFlyModeChange: (active: boolean) => void;
  onSelectPlayer: (pl: WorldMap3DPlayer) => void;
  onSelectWaypoint: (wp: WorldMap3DWaypoint) => void;
  onInspectBlock: (x: number, z: number, y?: number) => void;
  onHoverWorld: (pt: { x: number; y?: number; z: number } | null) => void;
  renderRadius?: RenderRadiusPreset['id'];
  onRenderRadiusChange?: (id: RenderRadiusPreset['id']) => void;
}

interface RegionPixelBundle {
  colorPixels: Uint8ClampedArray;
  heightPixels: Uint8ClampedArray | null;
  synthesizedHeight: boolean;
}

type BundleState =
  | { status: 'loading' }
  | { status: 'error'; msg: string; code?: number }
  | { status: 'ready'; data: RegionPixelBundle };

type PatchState =
  | { status: 'loading' }
  | { status: 'legacy' }
  | { status: 'error'; msg: string }
  | { status: 'ready'; data: DecodedVoxelPatch };

const ATLAS_INSET = 0.0006;

const DIM_ATMOSPHERE: Record<
  MapDimension,
  { sky: number; fog: number; ambient: number; sun: number; ground: number }
> = {
  overworld: {
    sky: 0x0f1e24,
    fog: 0x0f1e24,
    ambient: 0xeaf9ff,
    sun: 0xfff6e3,
    ground: 0x3b4d47, // lifted bounce color so cave undersides & overhangs stay legible!
  },
  the_nether: {
    sky: 0x240d0d,
    fog: 0x240d0d,
    ambient: 0xffc4ad,
    sun: 0xff9160,
    ground: 0x3d1c19,
  },
  the_end: {
    sky: 0x110c20,
    fog: 0x110c20,
    ambient: 0xe9ddff,
    sun: 0xd9b8ff,
    ground: 0x2a2142,
  },
};

const FACE_SHADE = [1.0, 0.78, 0.88, 0.82, 0.78, 0.81] as const; // +Y, -Y (cave-readable!), +X, -X, +Z, -Z

class MeshBufferBuilder {
  maxVerts: number;
  vCount = 0;
  iCount = 0;
  pos: Float32Array;
  uv: Float32Array;
  col: Uint8Array;
  idx: Uint32Array;

  constructor(initQuads = 2048) {
    this.maxVerts = initQuads * 4;
    this.pos = new Float32Array(this.maxVerts * 3);
    this.uv = new Float32Array(this.maxVerts * 2);
    this.col = new Uint8Array(this.maxVerts * 3);
    this.idx = new Uint32Array(initQuads * 6);
  }

  private ensureQuads(extraQuads: number) {
    const needVerts = this.vCount + extraQuads * 4;
    if (needVerts <= this.maxVerts) return;
    let nextMax = this.maxVerts * 2;
    while (nextMax < needVerts) nextMax *= 2;

    const nPos = new Float32Array(nextMax * 3);
    nPos.set(this.pos.subarray(0, this.vCount * 3));
    this.pos = nPos;

    const nUv = new Float32Array(nextMax * 2);
    nUv.set(this.uv.subarray(0, this.vCount * 2));
    this.uv = nUv;

    const nCol = new Uint8Array(nextMax * 3);
    nCol.set(this.col.subarray(0, this.vCount * 3));
    this.col = nCol;

    const nIdx = new Uint32Array((nextMax / 4) * 6);
    nIdx.set(this.idx.subarray(0, this.iCount));
    this.idx = nIdx;
    this.maxVerts = nextMax;
  }

  pushQuad(
    x0: number, y0: number, z0: number,
    x1: number, y1: number, z1: number,
    x2: number, y2: number, z2: number,
    x3: number, y3: number, z3: number,
    u0: number, v0: number, u1: number, v1: number,
    r: number, g: number, b: number,
  ) {
    this.ensureQuads(1);
    const v = this.vCount;
    const p = v * 3;
    const u = v * 2;

    this.pos[p] = x0; this.pos[p + 1] = y0; this.pos[p + 2] = z0;
    this.pos[p + 3] = x1; this.pos[p + 4] = y1; this.pos[p + 5] = z1;
    this.pos[p + 6] = x2; this.pos[p + 7] = y2; this.pos[p + 8] = z2;
    this.pos[p + 9] = x3; this.pos[p + 10] = y3; this.pos[p + 11] = z3;

    this.uv[u] = u0; this.uv[u + 1] = v0;
    this.uv[u + 2] = u1; this.uv[u + 3] = v0;
    this.uv[u + 4] = u1; this.uv[u + 5] = v1;
    this.uv[u + 6] = u0; this.uv[u + 7] = v1;

    for (let k = 0; k < 4; k += 1) {
      this.col[p + k * 3] = r;
      this.col[p + k * 3 + 1] = g;
      this.col[p + k * 3 + 2] = b;
    }

    const io = this.iCount;
    this.idx[io] = v;
    this.idx[io + 1] = v + 1;
    this.idx[io + 2] = v + 2;
    this.idx[io + 3] = v;
    this.idx[io + 4] = v + 2;
    this.idx[io + 5] = v + 3;

    this.vCount += 4;
    this.iCount += 6;
  }

  pushBox(
    x0: number, y0: number, z0: number,
    x1: number, y1: number, z1: number,
    mask: number,
    topSlot: number, sideSlot: number, botSlot: number,
    lr: number, lg: number, lb: number,
    atlasRows = ATLAS_ROWS,
    localBounds?: { lx0: number; ly0: number; lz0: number; lx1: number; ly1: number; lz1: number },
    facing: CardinalFacing = 'south',
    frontSlot?: number,
  ) {
    const lb0 = localBounds ?? { lx0: 0, ly0: 0, lz0: 0, lx1: 1, ly1: 1, lz1: 1 };
    const safeSlot = (s: number) => (atlasRows === 16 && s >= 256 ? 11 : s);

    const emitFace = (
      face: BoxFaceKey,
      shadeIdx: number,
      ax0: number, ay0: number, az0: number,
      ax1: number, ay1: number, az1: number,
      ax2: number, ay2: number, az2: number,
      ax3: number, ay3: number, az3: number,
    ) => {
      const slot = safeSlot(resolveFaceSlot(face, facing, topSlot, sideSlot, botSlot, frontSlot));
      const uv = computeBoxFaceUvs(
        slot,
        face,
        lb0.lx0, lb0.ly0, lb0.lz0,
        lb0.lx1, lb0.ly1, lb0.lz1,
        ATLAS_COLS,
        atlasRows,
        ATLAS_INSET,
      );
      const s = FACE_SHADE[shadeIdx];
      this.pushQuad(
        ax0, ay0, az0, ax1, ay1, az1, ax2, ay2, az2, ax3, ay3, az3,
        uv.u0, uv.v0, uv.u1, uv.v1,
        Math.min(255, Math.round(lr * s)),
        Math.min(255, Math.round(lg * s)),
        Math.min(255, Math.round(lb * s)),
      );
    };

    // +Y Top (bit 0)
    if (mask & 0x01) emitFace('py', 0, x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0);
    // -Y Bottom (bit 1) — cave ceilings, overhangs, roof undersides
    if (mask & 0x02) emitFace('ny', 1, x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1);
    // +X East (bit 2)
    if (mask & 0x04) emitFace('px', 2, x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1);
    // -X West (bit 3)
    if (mask & 0x08) emitFace('nx', 3, x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0);
    // +Z South (bit 4)
    if (mask & 0x10) emitFace('pz', 4, x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1);
    // -Z North (bit 5)
    if (mask & 0x20) emitFace('nz', 5, x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0);
  }

  /** Emit a rotated 3D sub-box around a voxel-local pivot (for slanted wall torches & angled levers!). */
  pushRotatedBox(
    wx: number, wy: number, wz: number,
    part: StyledBoxPart,
    defaultSlot: number,
    lr: number, lg: number, lb: number,
    atlasRows = ATLAS_ROWS,
  ) {
    const b = part.box;
    const rot = part.rotate;
    const useSolid = part.useSolidColor && part.rgb;
    const rawSlot = useSolid ? 275 : (part.slotOverride ?? defaultSlot);
    const slot = atlasRows === 16 && rawSlot >= 256 ? 0 : rawSlot;
    const tr = useSolid ? Math.min(255, Math.round((part.rgb![0] * lr) / 255)) : lr;
    const tg = useSolid ? Math.min(255, Math.round((part.rgb![1] * lg) / 255)) : lg;
    const tb = useSolid ? Math.min(255, Math.round((part.rgb![2] * lb) / 255)) : lb;

    const px = rot?.pivotX ?? 0.5;
    const py = rot?.pivotY ?? 0.5;
    const pz = rot?.pivotZ ?? 0.5;
    const rx = rot?.rx ?? 0;
    const ry = rot?.ry ?? 0;
    const rz = rot?.rz ?? 0;
    const cx = Math.cos(rx), sx = Math.sin(rx);
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const cz = Math.cos(rz), sz = Math.sin(rz);

    const xform = (lx: number, ly: number, lz: number): [number, number, number] => {
      let x = lx - px, y = ly - py, z = lz - pz;
      if (rx !== 0) {
        const ny = y * cx - z * sx;
        const nz = y * sx + z * cx;
        y = ny; z = nz;
      }
      if (rz !== 0) {
        const nx = x * cz - y * sz;
        const ny = x * sz + y * cz;
        x = nx; y = ny;
      }
      if (ry !== 0) {
        const nx = x * cy + z * sy;
        const nz = -x * sy + z * cy;
        x = nx; z = nz;
      }
      return [wx + px + x, wy + py + y, wz + pz + z];
    };

    const faces: { key: BoxFaceKey; shadeIdx: number; pts: [number, number, number][] }[] = [
      { key: 'py', shadeIdx: 0, pts: [[b.x0, b.y1, b.z1], [b.x1, b.y1, b.z1], [b.x1, b.y1, b.z0], [b.x0, b.y1, b.z0]] },
      { key: 'ny', shadeIdx: 1, pts: [[b.x0, b.y0, b.z0], [b.x1, b.y0, b.z0], [b.x1, b.y0, b.z1], [b.x0, b.y0, b.z1]] },
      { key: 'px', shadeIdx: 2, pts: [[b.x1, b.y0, b.z1], [b.x1, b.y0, b.z0], [b.x1, b.y1, b.z0], [b.x1, b.y1, b.z1]] },
      { key: 'nx', shadeIdx: 3, pts: [[b.x0, b.y0, b.z0], [b.x0, b.y0, b.z1], [b.x0, b.y1, b.z1], [b.x0, b.y1, b.z0]] },
      { key: 'pz', shadeIdx: 4, pts: [[b.x0, b.y0, b.z1], [b.x1, b.y0, b.z1], [b.x1, b.y1, b.z1], [b.x0, b.y1, b.z1]] },
      { key: 'nz', shadeIdx: 5, pts: [[b.x1, b.y0, b.z0], [b.x0, b.y0, b.z0], [b.x0, b.y1, b.z0], [b.x1, b.y1, b.z0]] },
    ];

    for (const f of faces) {
      const uv = computeBoxFaceUvs(
        slot, f.key, b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, ATLAS_COLS, atlasRows, ATLAS_INSET,
      );
      const p0 = xform(...f.pts[0]);
      const p1 = xform(...f.pts[1]);
      const p2 = xform(...f.pts[2]);
      const p3 = xform(...f.pts[3]);
      const s = FACE_SHADE[f.shadeIdx];
      this.pushQuad(
        p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2],
        uv.u0, uv.v0, uv.u1, uv.v1,
        Math.min(255, Math.round(tr * s)),
        Math.min(255, Math.round(tg * s)),
        Math.min(255, Math.round(tb * s)),
      );
    }
  }

  /** Emit a styled box list (solid color tint, optional slot override, optional rotation, proportional UVs). */
  pushStyledParts(
    wx: number, wy: number, wz: number,
    parts: StyledBoxPart[],
    topSlot: number, sideSlot: number, botSlot: number,
    lr: number, lg: number, lb: number,
    atlasRows = ATLAS_ROWS,
    facing: CardinalFacing = 'south',
    frontSlot?: number,
  ) {
    for (const part of parts) {
      if (part.rotate) {
        this.pushRotatedBox(wx, wy, wz, part, sideSlot, lr, lg, lb, atlasRows);
        continue;
      }
      const b = part.box;
      const useSolid = Boolean(part.useSolidColor && part.rgb);
      const sTop = useSolid ? 275 : (part.slotOverride ?? topSlot);
      const sSide = useSolid ? 275 : (part.slotOverride ?? sideSlot);
      const sBot = useSolid ? 275 : (part.slotOverride ?? botSlot);
      const sFront = useSolid ? undefined : (part.slotOverride ?? frontSlot);
      const tr = useSolid ? Math.min(255, Math.round((part.rgb![0] * lr) / 255)) : lr;
      const tg = useSolid ? Math.min(255, Math.round((part.rgb![1] * lg) / 255)) : lg;
      const tb = useSolid ? Math.min(255, Math.round((part.rgb![2] * lb) / 255)) : lb;
      this.pushBox(
        wx + b.x0, wy + b.y0, wz + b.z0,
        wx + b.x1, wy + b.y1, wz + b.z1,
        part.mask ?? 0x3f,
        sTop, sSide, sBot,
        tr, tg, tb,
        atlasRows,
        { lx0: b.x0, ly0: b.y0, lz0: b.z0, lx1: b.x1, ly1: b.y1, lz1: b.z1 },
        facing,
        sFront,
      );
    }
  }

  toGeometry(): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos.subarray(0, this.vCount * 3), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(this.uv.subarray(0, this.vCount * 2), 2));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col.subarray(0, this.vCount * 3), 3, true));
    geo.setIndex(new THREE.BufferAttribute(this.idx.subarray(0, this.iCount), 1));
    geo.computeVertexNormals();
    return geo;
  }
}

function canvasToPixels(src: HTMLCanvasElement | ImageBitmap): Uint8ClampedArray {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(src, 0, 0);
  return ctx.getImageData(0, 0, 512, 512).data;
}

async function fetchBitmapOrError(
  url: string,
): Promise<{ ok: true; bitmap: ImageBitmap } | { ok: false; msg: string; code: number }> {
  try {
    const res = await fetch(url, { mode: 'cors', cache: 'default' });
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const j = (await res.json()) as { msg?: string };
        if (j?.msg) msg = j.msg;
      } catch {
        // ignore non-JSON body
      }
      return { ok: false, msg, code: res.status };
    }
    const blob = await res.blob();
    const bitmap = await createImageBitmap(blob);
    return { ok: true, bitmap };
  } catch (err) {
    return {
      ok: false,
      msg: err instanceof Error ? err.message : 'Network error loading map tile',
      code: 0,
    };
  }
}

function makeTextPillTexture(
  text: string,
  subText: string | null,
  accentHex: string,
  online: boolean,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  ctx.font = '700 30px "JetBrains Mono", monospace';
  const mainW = ctx.measureText(text).width;
  ctx.font = '600 22px "JetBrains Mono", monospace';
  const subW = subText ? ctx.measureText(subText).width : 0;
  const boxW = Math.min(490, Math.max(mainW, subW) + 46);
  const boxH = subText ? 86 : 56;
  const x0 = (c.width - boxW) / 2;
  const y0 = (c.height - boxH) / 2;

  ctx.fillStyle = online ? 'rgba(9, 15, 13, 0.90)' : 'rgba(20, 24, 23, 0.80)';
  ctx.beginPath();
  ctx.roundRect(x0, y0, boxW, boxH, 16);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = online ? 3.5 : 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = online ? '#f8faf9' : '#cbd5e1';
  ctx.font = '700 30px "JetBrains Mono", monospace';
  ctx.fillText(text, c.width / 2, y0 + 38);

  if (subText) {
    ctx.fillStyle = '#94a39c';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(subText, c.width / 2, y0 + 68);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeFallbackHeadTexture(name: string, accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 60, 60);
  ctx.fillStyle = '#090d0c';
  ctx.font = '800 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.replace(/^\./, '').slice(0, 2).toUpperCase(), 32, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function disposeObject3D(group: THREE.Group, preserveTex?: THREE.Texture | null) {
  while (group.children.length > 0) {
    const ch = group.children[0];
    group.remove(ch);
    ch.traverse((node) => {
      const m = node as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) {
        const sm = mat as THREE.SpriteMaterial & { map?: THREE.Texture | null };
        if (sm.map && sm.map !== preserveTex) sm.map.dispose();
        mat.dispose();
      }
    });
  }
}

export const WorldMap3DCanvas: React.FC<WorldMap3DCanvasProps> = ({
  dimension,
  source,
  backup,
  mode,
  apiUrl,
  token,
  exploredRegions,
  regionSet,
  allPlayers,
  dimPlayers,
  dimWaypoints,
  dimLedgerEvents,
  trails,
  showTrails,
  showWaypoints,
  showBedsDeaths,
  showGrid,
  showPlayerLabels,
  flyMode,
  hiddenTrailPlayers,
  highlightedPlayer,
  followPlayerName,
  selectedCoord,
  cameraGoal,
  flushSeq,
  onStopFollow,
  onFlyModeChange,
  onSelectPlayer,
  onSelectWaypoint,
  onInspectBlock,
  onHoverWorld,
  renderRadius: renderRadiusProp,
  onRenderRadiusChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [touchMode, setTouchMode] = useState<'orbit' | 'pan'>('orbit');
  const [flySpeed, setFlySpeed] = useState<number>(24);
  const [localRadiusId, setLocalRadiusId] = useState<RenderRadiusPreset['id']>('near');
  const radiusId = renderRadiusProp ?? localRadiusId;
  const radiusPreset = useMemo(
    () => RENDER_RADIUS_PRESETS.find((p) => p.id === radiusId) ?? RENDER_RADIUS_PRESETS[0],
    [radiusId],
  );
  const halfWindow = radiusPreset.halfWindow;
  const maxCachePatches = radiusPreset.maxCache;
  const rebuildThreshold = radiusPreset.rebuildThreshold;
  const halfWindowRef = useRef(halfWindow);
  halfWindowRef.current = halfWindow;
  const rebuildThresholdRef = useRef(rebuildThreshold);
  rebuildThresholdRef.current = rebuildThreshold;

  const setRadiusId = (next: RenderRadiusPreset['id']) => {
    if (onRenderRadiusChange) onRenderRadiusChange(next);
    else setLocalRadiusId(next);
  };

  const [buildOrigin, setBuildOrigin] = useState<{ x: number; z: number }>(() => {
    const first = allPlayers.find((p) => p.normDim === dimension && p.online) ?? allPlayers[0];
    return first ? { x: Math.round(first.x), z: Math.round(first.z) } : { x: 0, z: 0 };
  });
  const [tileStatus, setTileStatus] = useState<{
    loadingCount: number;
    errorMsg: string | null;
    synthRelief: boolean;
    hasMojangTex: boolean;
  }>({ loadingCount: 0, errorMsg: null, synthRelief: false, hasMojangTex: false });
  const [meshVer, setMeshVer] = useState(0);

  const meshCacheRef = useRef<Map<string, PatchState>>(new Map());
  const bundleCacheRef = useRef<Map<string, BundleState>>(new Map());
  const headTexCacheRef = useRef<Map<string, THREE.Texture>>(new Map());
  const atlasTexRef = useRef<THREE.Texture | null>(null);
  const atlasRowsRef = useRef<number>(ATLAS_ROWS);
  const hasMojangAtlasRef = useRef(false);
  const legacyBackendRef = useRef(false);

  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const worldGroupRef = useRef<THREE.Group | null>(null);
  const overlayGroupRef = useRef<THREE.Group | null>(null);
  const reticleGroupRef = useRef<THREE.Group | null>(null);
  const pickMeshesRef = useRef<{ mesh: THREE.Mesh; isCutout: boolean }[]>([]);
  const pickTargetsRef = useRef<{ object: THREE.Object3D; kind: 'player' | 'waypoint'; payload: unknown }[]>([]);
  const distanceSpritesRef = useRef<{ sprite: THREE.Sprite; baseW: number; baseH: number; minDist: number }[]>([]);
  const labelElsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const rebuildTimerRef = useRef<number | null>(null);

  const dimPlayersRef = useRef(dimPlayers);
  dimPlayersRef.current = dimPlayers;
  const showPlayerLabelsRef = useRef(showPlayerLabels);
  showPlayerLabelsRef.current = showPlayerLabels;

  // Spectator fly-around state stored in refs for silky 60fps updates (no React re-renders per frame)
  const flyModeRef = useRef(flyMode);
  flyModeRef.current = flyMode;
  const flySpeedRef = useRef(flySpeed);
  flySpeedRef.current = flySpeed;
  const flyKeysRef = useRef<Set<string>>(new Set());
  const flyDragRef = useRef<{ active: boolean; lastX: number; lastY: number; pointerId: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
    pointerId: -1,
  });
  const flyEulerRef = useRef({ yaw: 0, pitch: -0.35 });
  const flyRegionRef = useRef({ originX: 256, originZ: 256 });
  const flyLastBuildRef = useRef({ x: 0, z: 0 });
  const onFlyModeChangeRef = useRef(onFlyModeChange);
  onFlyModeChangeRef.current = onFlyModeChange;

  const sampleTerrainYRef = useRef<(wx: number, wz: number) => number>(() => 64);

  // Initialize crisp pixel-art atlas texture immediately + stream official Mojang textures when online
  useEffect(() => {
    if (!atlasTexRef.current) {
      const fbCanvas = buildFallbackVoxelAtlasCanvas();
      const fbTex = new THREE.CanvasTexture(fbCanvas);
      fbTex.magFilter = THREE.NearestFilter;
      fbTex.minFilter = THREE.NearestFilter;
      fbTex.generateMipmaps = false;
      fbTex.colorSpace = THREE.SRGBColorSpace;
      fbTex.needsUpdate = true;
      atlasTexRef.current = fbTex;
    }

    if (mode !== 'real' || !apiUrl || apiUrl === 'offline://cached') {
      hasMojangAtlasRef.current = false;
      return;
    }

    let cancelled = false;
    const atlasUrl = buildMapAtlasUrl(apiUrl, token);
    fetch(atlasUrl, { mode: 'cors', cache: 'force-cache' })
      .then(async (res) => {
        if (!res.ok) throw new Error('Atlas unavailable');
        const blob = await res.blob();
        const bmp = await createImageBitmap(blob);
        if (cancelled) {
          bmp.close();
          return;
        }
        const c = document.createElement('canvas');
        c.width = bmp.width;
        c.height = bmp.height;
        const ctx = c.getContext('2d')!;
        ctx.drawImage(bmp, 0, 0);
        // Adapt dynamically if a pre-v12 Colab serves a 16x16 (256x256) atlas vs v12 16x32 (256x512)
        atlasRowsRef.current = bmp.height >= bmp.width * 2 ? 32 : 16;
        bmp.close();

        const nextTex = new THREE.CanvasTexture(c);
        nextTex.magFilter = THREE.NearestFilter;
        nextTex.minFilter = THREE.NearestFilter;
        nextTex.generateMipmaps = false;
        nextTex.colorSpace = THREE.SRGBColorSpace;
        nextTex.needsUpdate = true;

        const old = atlasTexRef.current;
        atlasTexRef.current = nextTex;
        hasMojangAtlasRef.current = true;
        if (old && old !== nextTex) old.dispose();
        setMeshVer((v) => v + 1);
      })
      .catch(() => {
        // Silently keep crisp procedural 16x32 pixel-art fallback
        atlasRowsRef.current = ATLAS_ROWS;
      });

    return () => {
      cancelled = true;
    };
  }, [mode, apiUrl, token]);

  // Flush cached meshes/tiles when Flush Blocks completes
  useEffect(() => {
    if (flushSeq === 0) return;
    for (const k of Array.from(meshCacheRef.current.keys())) {
      if (k.startsWith(`live:${dimension}:`)) meshCacheRef.current.delete(k);
    }
    for (const k of Array.from(bundleCacheRef.current.keys())) {
      if (k.startsWith(`live:${dimension}:`)) bundleCacheRef.current.delete(k);
    }
    legacyBackendRef.current = false;
    setMeshVer((v) => v + 1);
  }, [flushSeq, dimension]);

  const recomputeStatus = useCallback(() => {
    let loadingCount = 0;
    let firstErr: string | null = null;
    let synth = false;

    if (!legacyBackendRef.current) {
      const minPx = Math.floor((buildOrigin.x - halfWindow) / 64);
      const maxPx = Math.floor((buildOrigin.x + halfWindow - 1) / 64);
      const minPz = Math.floor((buildOrigin.z - halfWindow) / 64);
      const maxPz = Math.floor((buildOrigin.z + halfWindow - 1) / 64);

      for (let pz = minPz; pz <= maxPz; pz += 1) {
        for (let px = minPx; px <= maxPx; px += 1) {
          const rx = px >> 3;
          const rz = pz >> 3;
          const rev = regionSet.get(`${rx},${rz}`);
          if (rev === undefined && regionSet.size > 0) continue;
          if (regionSet.size === 0 && mode !== 'demo') continue;
          const key =
            mode === 'demo'
              ? `demo:${source}:${backup || ''}:${dimension}:${px},${pz}`
              : `${source}:${backup || ''}:${dimension}:${px},${pz}:${rev ?? 0}`;
          const entry = meshCacheRef.current.get(key);
          if (entry?.status === 'loading') loadingCount += 1;
          else if (entry?.status === 'error' && !firstErr) firstErr = entry.msg;
        }
      }
    } else {
      const minRx = Math.floor((buildOrigin.x - halfWindow) / 512);
      const maxRx = Math.floor((buildOrigin.x + halfWindow - 1) / 512);
      const minRz = Math.floor((buildOrigin.z - halfWindow) / 512);
      const maxRz = Math.floor((buildOrigin.z + halfWindow - 1) / 512);
      for (let rz = minRz; rz <= maxRz; rz += 1) {
        for (let rx = minRx; rx <= maxRx; rx += 1) {
          const rev = regionSet.get(`${rx},${rz}`);
          if (rev === undefined && regionSet.size > 0) continue;
          const key = `${source}:${backup || ''}:${dimension}:${rx},${rz}:${rev ?? 0}`;
          const entry = bundleCacheRef.current.get(key);
          if (entry?.status === 'loading') loadingCount += 1;
          else if (entry?.status === 'error' && !firstErr) firstErr = entry.msg;
          else if (entry?.status === 'ready' && entry.data.synthesizedHeight) synth = true;
        }
      }
      synth = true;
    }

    setTileStatus({
      loadingCount,
      errorMsg: firstErr,
      synthRelief: synth,
      hasMojangTex: hasMojangAtlasRef.current,
    });
  }, [buildOrigin, halfWindow, regionSet, mode, source, backup, dimension]);

  const ensureVoxelPatch = useCallback(
    (px: number, pz: number, rev: number): PatchState | null => {
      const key =
        mode === 'demo'
          ? `demo:${source}:${backup || ''}:${dimension}:${px},${pz}`
          : `${source}:${backup || ''}:${dimension}:${px},${pz}:${rev}`;
      const existing = meshCacheRef.current.get(key);
      if (existing) return existing;

      while (meshCacheRef.current.size > maxCachePatches) {
        const fk = meshCacheRef.current.keys().next().value;
        if (fk) meshCacheRef.current.delete(fk);
        else break;
      }

      if (mode === 'demo') {
        const data = generateDemoVoxelPatch(dimension, px, pz, source);
        const entry: PatchState = { status: 'ready', data };
        meshCacheRef.current.set(key, entry);
        return entry;
      }

      if (!apiUrl || apiUrl === 'offline://cached') return null;

      meshCacheRef.current.set(key, { status: 'loading' });
      const meshUrl = buildMapMeshUrl(apiUrl, token, { dim: dimension, px, pz, source, rev, backup });

      fetch(meshUrl, { mode: 'cors', cache: 'default' })
        .then(async (res) => {
          if (res.status === 404 || res.status === 405) {
            legacyBackendRef.current = true;
            meshCacheRef.current.set(key, { status: 'legacy' });
            setMeshVer((v) => v + 1);
            recomputeStatus();
            return;
          }
          if (!res.ok) {
            let errMsg = `HTTP ${res.status}`;
            try {
              const j = (await res.json()) as { msg?: string };
              if (j?.msg) errMsg = j.msg;
            } catch {
              // ignore non-JSON body
            }
            meshCacheRef.current.set(key, { status: 'error', msg: errMsg });
            setMeshVer((v) => v + 1);
            recomputeStatus();
            return;
          }
          const buf = await res.arrayBuffer();
          const data = await parseVoxelPatchBuffer(buf);
          meshCacheRef.current.set(key, { status: 'ready', data });
          setMeshVer((v) => v + 1);
          recomputeStatus();
        })
        .catch((err) => {
          meshCacheRef.current.set(key, {
            status: 'error',
            msg: err instanceof Error ? err.message : 'Failed to load 3D voxel chunk',
          });
          setMeshVer((v) => v + 1);
          recomputeStatus();
        });

      return meshCacheRef.current.get(key) ?? null;
    },
    [mode, source, backup, dimension, apiUrl, token, maxCachePatches, recomputeStatus],
  );

  // Legacy 2D-heightmap fallback only for old pre-v9 Colab sessions
  const ensureRegionBundle = useCallback(
    (rx: number, rz: number, rev: number): BundleState | null => {
      const key =
        mode === 'demo'
          ? `demo:${source}:${backup || ''}:${dimension}:${rx},${rz}`
          : `${source}:${backup || ''}:${dimension}:${rx},${rz}:${rev}`;
      const existing = bundleCacheRef.current.get(key);
      if (existing) return existing;
      if (mode === 'demo') {
        const entry: BundleState = {
          status: 'ready',
          data: {
            colorPixels: canvasToPixels(renderDemoRegionTileCanvas(dimension, rx, rz, source)),
            heightPixels: canvasToPixels(renderDemoRegionHeightCanvas(dimension, rx, rz, source)),
            synthesizedHeight: false,
          },
        };
        bundleCacheRef.current.set(key, entry);
        return entry;
      }
      if (!apiUrl || apiUrl === 'offline://cached') return null;

      bundleCacheRef.current.set(key, { status: 'loading' });
      const cUrl = buildMapTileUrl(apiUrl, token, { dim: dimension, rx, rz, source, rev, backup });
      const hUrl = buildMapHeightUrl(apiUrl, token, { dim: dimension, rx, rz, source, rev, backup });
      Promise.all([fetchBitmapOrError(cUrl), fetchBitmapOrError(hUrl)]).then(([cRes, hRes]) => {
        if (!cRes.ok) {
          bundleCacheRef.current.set(key, { status: 'error', msg: cRes.msg, code: cRes.code });
          setMeshVer((v) => v + 1);
          recomputeStatus();
          return;
        }
        const colorPixels = canvasToPixels(cRes.bitmap);
        cRes.bitmap.close();
        let heightPixels: Uint8ClampedArray | null = null;
        let synth = false;
        if (hRes.ok) {
          heightPixels = canvasToPixels(hRes.bitmap);
          hRes.bitmap.close();
        } else synth = true;
        bundleCacheRef.current.set(key, {
          status: 'ready',
          data: { colorPixels, heightPixels, synthesizedHeight: synth },
        });
        setMeshVer((v) => v + 1);
        recomputeStatus();
      });
      return bundleCacheRef.current.get(key) ?? null;
    },
    [mode, source, backup, dimension, apiUrl, token, recomputeStatus],
  );

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError('WebGL 3D context could not initialize on this device — switch to 2D Map above.');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 480);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('data-swipe-ignore', 'true');
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const atm = DIM_ATMOSPHERE[dimension];
    scene.background = new THREE.Color(atm.sky);
    scene.fog = new THREE.FogExp2(atm.fog, 0.0036);

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 480;
    const camera = new THREE.PerspectiveCamera(46, w / Math.max(1, h), 0.15, 2400);
    camera.position.set(buildOrigin.x - 68, 128, buildOrigin.z + 74);
    cameraRef.current = camera;

    const hemi = new THREE.HemisphereLight(atm.ambient, atm.ground, 1.18);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(atm.sun, 1.12);
    sun.position.set(150, 240, 105);
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0x9be2cc, 0.45);
    fill.position.set(-140, 110, -110);
    scene.add(fill);
    // Soft upward cave-bounce light so block undersides (-Y), cave ceilings & overhangs are crystal clear!
    const bounce = new THREE.DirectionalLight(0xbcd8e6, 0.58);
    bounce.position.set(0, -180, 0);
    scene.add(bounce);

    const worldGroup = new THREE.Group();
    const overlayGroup = new THREE.Group();
    const reticleGroup = new THREE.Group();
    scene.add(worldGroup);
    scene.add(overlayGroup);
    scene.add(reticleGroup);
    worldGroupRef.current = worldGroup;
    overlayGroupRef.current = overlayGroup;
    reticleGroupRef.current = reticleGroup;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.6; // Zoom cleanly inside tight caves, under overhangs & right up to chests/furnaces!
    controls.maxDistance = 640;
    controls.maxPolarAngle = Math.PI * 0.96; // Unlocked so users can look UP at block undersides & cave ceilings!
    controls.minPolarAngle = 0.06;
    controls.screenSpacePanning = false;
    controls.target.set(buildOrigin.x, 65, buildOrigin.z);
    controls.update();
    controlsRef.current = controls;

    controls.addEventListener('start', () => {
      if (followPlayerName) onStopFollow();
    });
    controls.addEventListener('change', () => {
      if (rebuildTimerRef.current !== null) window.clearTimeout(rebuildTimerRef.current);
      rebuildTimerRef.current = window.setTimeout(() => {
        const tx = Math.round(controls.target.x);
        const tz = Math.round(controls.target.z);
        setBuildOrigin((prev) =>
          Math.hypot(tx - prev.x, tz - prev.z) >= rebuildThresholdRef.current ? { x: tx, z: tz } : prev,
        );
      }, 220);
    });

    const ro = new ResizeObserver(() => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      if (nw > 0 && nh > 0) {
        rendererRef.current.setSize(nw, nh);
        cameraRef.current.aspect = nw / nh;
        cameraRef.current.updateProjectionMatrix();
      }
    });
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    const projVec = new THREE.Vector3();
    const plVec = new THREE.Vector3();
    const fwdVec = new THREE.Vector3();
    const rightVec = new THREE.Vector3();
    const upVec = new THREE.Vector3(0, 1, 0);
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (flyModeRef.current) {
        euler.set(flyEulerRef.current.pitch, flyEulerRef.current.yaw, 0, 'YXZ');
        camera.quaternion.setFromEuler(euler);

        const keys = flyKeysRef.current;
        const speed = flySpeedRef.current;
        let moveF = 0;
        let moveR = 0;
        let moveY = 0;
        if (keys.has('KeyW') || keys.has('ArrowUp')) moveF += 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) moveF -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) moveR += 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) moveR -= 1;
        if (keys.has('Space') || keys.has('KeyE')) moveY += 1;
        if (keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyQ') || keys.has('KeyC')) moveY -= 1;

        if (moveF !== 0 || moveR !== 0 || moveY !== 0) {
          camera.getWorldDirection(fwdVec).normalize();
          rightVec.crossVectors(fwdVec, upVec).normalize();
          const step = plVec.set(0, 0, 0);
          step.addScaledVector(fwdVec, moveF);
          step.addScaledVector(rightVec, moveR);
          step.y += moveY;
          if (step.lengthSq() > 1) step.normalize();
          camera.position.addScaledVector(step, speed * dt);

          const clamped = clampFlyPositionToRegion(
            camera.position.x,
            camera.position.y,
            camera.position.z,
            flyRegionRef.current.originX,
            flyRegionRef.current.originZ,
            Math.max(256, halfWindowRef.current),
            -64,
            320,
          );
          camera.position.set(clamped.x, clamped.y, clamped.z);

          const lx = flyLastBuildRef.current.x;
          const lz = flyLastBuildRef.current.z;
          if (Math.hypot(clamped.x - lx, clamped.z - lz) >= rebuildThresholdRef.current) {
            const nx = Math.round(clamped.x);
            const nz = Math.round(clamped.z);
            flyLastBuildRef.current = { x: nx, z: nz };
            setBuildOrigin({ x: nx, z: nz });
          }
        }
      } else {
        controls.update();
      }

      renderer.render(scene, camera);

      // Gently clamp distance-scaled sprites (waypoints / death markers) so they never balloon up close
      for (const ds of distanceSpritesRef.current) {
        const dist = camera.position.distanceTo(ds.sprite.position);
        const factor = Math.max(0.22, Math.min(1.85, dist / ds.minDist));
        ds.sprite.scale.set(ds.baseW * factor, ds.baseH * factor, 1);
      }

      // Project screen-relative HTML player labels directly via DOM transform (zero React re-renders!)
      const cw = container.clientWidth;
      const ch = container.clientHeight;
      if (showPlayerLabelsRef.current && cw > 0 && ch > 0) {
        for (const pl of dimPlayersRef.current) {
          const el = labelElsRef.current.get(pl.name);
          if (!el) continue;
          const py = (Number.isFinite(pl.y) ? pl.y : sampleTerrainYRef.current(pl.x, pl.z)) + 2.8;
          plVec.set(pl.x + 0.5, py, pl.z + 0.5);
          projVec.copy(plVec).project(camera);
          const visible =
            projVec.z >= -1 &&
            projVec.z <= 1 &&
            projVec.x >= -1.15 &&
            projVec.x <= 1.15 &&
            projVec.y >= -1.15 &&
            projVec.y <= 1.15;
          if (!visible) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            continue;
          }
          const sx = (projVec.x * 0.5 + 0.5) * cw;
          const sy = (-projVec.y * 0.5 + 0.5) * ch;
          const dist = camera.position.distanceTo(plVec);
          // Subtle screen-relative shrink when zoomed super close so labels stay sleek & unobtrusive
          const relScale = dist < 38 ? 0.78 + (dist / 38) * 0.22 : Math.max(0.84, 1 - Math.max(0, dist - 140) * 0.0008);
          el.style.opacity = pl.online ? '1' : '0.82';
          el.style.pointerEvents = 'auto';
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%) scale(${relScale.toFixed(3)})`;
        }
      }
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      if (rebuildTimerRef.current !== null) window.clearTimeout(rebuildTimerRef.current);
      ro.disconnect();
      controls.dispose();
      disposeObject3D(worldGroup, atlasTexRef.current);
      disposeObject3D(overlayGroup, atlasTexRef.current);
      disposeObject3D(reticleGroup, atlasTexRef.current);
      if (atlasTexRef.current) {
        atlasTexRef.current.dispose();
        atlasTexRef.current = null;
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      worldGroupRef.current = null;
      overlayGroupRef.current = null;
      reticleGroupRef.current = null;
      pickMeshesRef.current = [];
    };
  }, []);

  // Toggle between OrbitControls and Spectator Fly-Around mode smoothly
  useEffect(() => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;

    if (flyMode) {
      if (followPlayerName) onStopFollow();
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir).normalize();
      const pitch = Math.asin(Math.max(-0.98, Math.min(0.98, dir.y)));
      const yaw = Math.atan2(-dir.x, -dir.z);
      flyEulerRef.current = { yaw, pitch };

      // Anchor spectator clamp to the single active 512x512 region around current focus
      const ax = Math.floor(controls.target.x / 512) * 512 + 256;
      const az = Math.floor(controls.target.z / 512) * 512 + 256;
      flyRegionRef.current = { originX: ax, originZ: az };
      flyLastBuildRef.current = { x: Math.round(camera.position.x), z: Math.round(camera.position.z) };
      flyKeysRef.current.clear();
      controls.enabled = false;
    } else {
      flyKeysRef.current.clear();
      flyDragRef.current.active = false;
      // Place orbit target ahead of current camera look vector to avoid jarring jumps
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir).normalize();
      const target = camera.position.clone().addScaledVector(dir, 28);
      target.y = Math.max(0, Math.min(260, target.y));
      controls.target.copy(target);
      controls.enabled = true;
      controls.update();
      setBuildOrigin({ x: Math.round(target.x), z: Math.round(target.z) });
    }
  }, [flyMode]);

  // Keyboard bindings for Spectator Fly-Around mode
  useEffect(() => {
    if (!flyMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Escape') {
        e.preventDefault();
        onFlyModeChangeRef.current(false);
        return;
      }
      if (
        e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD' ||
        e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight' ||
        e.code === 'Space' || e.code === 'KeyE' || e.code === 'KeyQ' || e.code === 'KeyC' ||
        e.code === 'ShiftLeft' || e.code === 'ShiftRight'
      ) {
        if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
        flyKeysRef.current.add(e.code);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      flyKeysRef.current.delete(e.code);
    };
    const onBlur = () => flyKeysRef.current.clear();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      flyKeysRef.current.clear();
    };
  }, [flyMode]);

  // Touch drag mode (1-finger orbit vs 1-finger pan)
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (touchMode === 'pan') {
      controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
      controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    } else {
      controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
      controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    }
  }, [touchMode]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const atm = DIM_ATMOSPHERE[dimension];
    scene.background = new THREE.Color(atm.sky);
    const fogDensity = Math.max(0.0011, 0.0034 * (96 / Math.max(96, halfWindow)));
    scene.fog = new THREE.FogExp2(atm.fog, fogDensity);
  }, [dimension, halfWindow]);

  useEffect(() => {
    if (!cameraGoal || !cameraRef.current || !controlsRef.current) return;
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    const ty = cameraGoal.y ?? sampleTerrainYRef.current(cameraGoal.x, cameraGoal.z);
    const oldTarget = controls.target.clone();
    const offset = camera.position.clone().sub(oldTarget);
    if (cameraGoal.distance) {
      offset.set(-cameraGoal.distance * 0.65, cameraGoal.distance * 0.72, cameraGoal.distance * 0.65);
    } else if (offset.length() < 12) {
      offset.set(-56, 62, 56);
    }
    controls.target.set(cameraGoal.x, ty, cameraGoal.z);
    camera.position.copy(controls.target).add(offset);
    controls.update();
    setBuildOrigin({ x: Math.round(cameraGoal.x), z: Math.round(cameraGoal.z) });
  }, [cameraGoal]);

  useEffect(() => {
    if (!followPlayerName || !cameraRef.current || !controlsRef.current) return;
    const targetPlayer = dimPlayers.find((p) => p.name === followPlayerName);
    if (!targetPlayer) return;
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    const delta = new THREE.Vector3(
      targetPlayer.x - controls.target.x,
      targetPlayer.y - controls.target.y,
      targetPlayer.z - controls.target.z,
    );
    controls.target.add(delta);
    camera.position.add(delta);
    controls.update();
    setBuildOrigin((prev) =>
      Math.hypot(targetPlayer.x - prev.x, targetPlayer.z - prev.z) >= rebuildThreshold
        ? { x: Math.round(targetPlayer.x), z: Math.round(targetPlayer.z) }
        : prev,
    );
  }, [followPlayerName, dimPlayers, rebuildThreshold]);

  // Build Hollow Exposed-Voxel 3D World Mesh (ZERO air pillars, textured slabs/stairs/trees/caves/huts!)
  useEffect(() => {
    const worldGroup = worldGroupRef.current;
    if (!worldGroup) return;

    const minWx = buildOrigin.x - halfWindow;
    const maxWx = buildOrigin.x + halfWindow;
    const minWz = buildOrigin.z - halfWindow;
    const maxWz = buildOrigin.z + halfWindow;
    const atlasRows = atlasRowsRef.current;

    if (!legacyBackendRef.current) {
      const minPx = Math.floor(minWx / 64);
      const maxPx = Math.floor((maxWx - 1) / 64);
      const minPz = Math.floor(minWz / 64);
      const maxPz = Math.floor((maxWz - 1) / 64);

      const loadedPatches: DecodedVoxelPatch[] = [];
      for (let pz = minPz; pz <= maxPz; pz += 1) {
        for (let px = minPx; px <= maxPx; px += 1) {
          const rx = px >> 3;
          const rz = pz >> 3;
          const rev = regionSet.get(`${rx},${rz}`);
          if (rev === undefined && regionSet.size > 0) continue;
          if (regionSet.size === 0 && mode !== 'demo') continue;
          const st = ensureVoxelPatch(px, pz, rev ?? 0);
          if (st?.status === 'ready') loadedPatches.push(st.data);
        }
      }
      recomputeStatus();

      if (!legacyBackendRef.current) {
        const solidB = new MeshBufferBuilder(8192);
        const cutoutB = new MeshBufferBuilder(4096);
        const waterB = new MeshBufferBuilder(2048);
        const colTopMap = new Map<number, number>();

        // Pass 1: Build neighbor lookup across all loaded patches (+1 border) for connecting fences, walls, doors & stairs
        const neighborMap = new Map<string, NeighborVoxelInfo>();
        const stairRecords: { key: string; wx: number; wy: number; wz: number }[] = [];

        for (const p of loadedPatches) {
          const baseX = p.px * 64;
          const baseZ = p.pz * 64;
          const stArr = p.state;
          for (let i = 0; i < p.count; i += 1) {
            const wx = baseX + p.lx[i];
            const wz = baseZ + p.lz[i];
            if (wx < minWx - 1 || wx > maxWx || wz < minWz - 1 || wz > maxWz) continue;
            const wy = p.y[i];
            const matId = p.mat[i];
            const mat = getVoxelMaterial(matId);
            const fmask = p.mask[i];
            const decoded = stArr ? decodeVoxelStateByte(stArr[i]) : null;
            const isTopHalf = decoded ? decoded.isTopHalf : (fmask & 0x40) !== 0;
            const key = `${wx},${wy},${wz}`;
            neighborMap.set(key, {
              matId,
              shape: mat.shape,
              isTopHalf,
              facing: decoded ? decoded.facing : undefined,
            });
            if (mat.shape === 'stair' && !decoded) {
              stairRecords.push({ key, wx, wy, wz });
            }
          }
        }

        const makeNeighborGetter = (wx: number, wy: number, wz: number) =>
          (dx: number, dy: number, dz: number): NeighborVoxelInfo | undefined =>
            neighborMap.get(`${wx + dx},${wy + dy},${wz + dz}`);

        // Pass 1b: Infer facing for MCV1 stairs lacking explicit state bytes so stair corners connect cleanly
        for (const sr of stairRecords) {
          const info = neighborMap.get(sr.key);
          if (!info) continue;
          info.facing = inferStairFacing(makeNeighborGetter(sr.wx, sr.wy, sr.wz));
        }

        // Pass 2: Emit voxel geometry with accurate rotations, corners, fence/wall arms, trapdoors, doors & flat wildflowers
        for (const p of loadedPatches) {
          const baseX = p.px * 64;
          const baseZ = p.pz * 64;
          const stArr = p.state;
          for (let i = 0; i < p.count; i += 1) {
            const wx = baseX + p.lx[i];
            const wz = baseZ + p.lz[i];
            if (wx < minWx || wx >= maxWx || wz < minWz || wz >= maxWz) continue;

            const wy = p.y[i];
            const mat = getVoxelMaterial(p.mat[i]);
            const fmask = p.mask[i];
            const decoded = stArr ? decodeVoxelStateByte(stArr[i]) : null;
            const isTopHalf = decoded ? decoded.isTopHalf : (fmask & 0x40) !== 0;
            const isOpen = decoded ? decoded.isOpen : (fmask & 0x80) !== 0;
            const lightB = p.light[i];
            const sky = (lightB >> 4) & 0x0f;
            const blk = lightB & 0x0f;

            // Update surface estimator cleanly for ground/camera defaults
            if (
              mat.shape !== 'plant' &&
              mat.shape !== 'crop' &&
              mat.shape !== 'floor_mat' &&
              mat.shape !== 'flower_cluster' &&
              mat.shape !== 'leaf_litter' &&
              mat.shape !== 'torch' &&
              mat.shape !== 'wall_torch'
            ) {
              const key = ((wx - minWx) << 10) | (wz - minWz);
              const curTop = colTopMap.get(key);
              if (curTop === undefined || wy + 1 > curTop) colTopMap.set(key, wy + 1);
            }

            // Smooth Sky + Torch illumination modulation (lifted minimum floor so cave ceilings stay inspectable!)
            const bri = mat.emissive
              ? 1.0
              : Math.min(1.0, 0.48 + Math.max(sky / 15, (blk / 15) * 0.96) * 0.52);
            const warm = !mat.emissive && blk >= 4 && blk > sky * 0.65 ? (blk - 3) / 12 : 0;
            const lr = Math.min(255, Math.round(255 * bri * (1 + warm * 0.14)));
            const lg = Math.min(255, Math.round(255 * bri * (1 + warm * 0.03)));
            const lb = Math.max(0, Math.round(255 * bri * (1 - warm * 0.16)));

            const facing: CardinalFacing = decoded?.facing ?? 'south';
            const extraByte = p.extra ? p.extra[i] : 0;

            if (mat.shape === 'water') {
              waterB.pushBox(
                wx, wy, wz, wx + 1, wy + 0.875, wz + 1,
                fmask & 0x3f,
                mat.topSlot, mat.sideSlot, mat.botSlot,
                lr, lg, lb,
                atlasRows,
                { lx0: 0, ly0: 0, lz0: 0, lx1: 1, ly1: 0.875, lz1: 1 },
              );
              continue;
            }

            if (mat.shape === 'leaf_litter' || mat.shape === 'flower_cluster') {
              // Authentic 1–2 pixel height variation (multi-level 3D micro-clusters, NOT a flat single sticker!)
              const kind =
                mat.shape === 'leaf_litter'
                  ? 'leaf_litter'
                  : mat.variant === 'pink_petals'
                    ? 'pink_petals'
                    : 'wildflowers';
              const parts = buildFloorClusterParts(kind, wx, wz, decoded?.variant ?? 3);
              solidB.pushStyledParts(wx, wy, wz, parts, mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows);
              continue;
            }

            if (mat.shape === 'floor_mat') {
              const uv = computeBoxFaceUvs(mat.topSlot, 'py', 0, 0, 0, 1, 1, 1, ATLAS_COLS, atlasRows, ATLAS_INSET);
              const my = wy + 0.035;
              cutoutB.pushQuad(
                wx + 0.02, my, wz + 0.98,
                wx + 0.98, my, wz + 0.98,
                wx + 0.98, my, wz + 0.02,
                wx + 0.02, my, wz + 0.02,
                uv.u0, uv.v0, uv.u1, uv.v1, lr, lg, lb,
              );
              continue;
            }

            if (mat.shape === 'crop') {
              // Minecraft's authentic 4-quad '#' hash grid (NOT an X-cross!)
              const uv = computeBoxFaceUvs(mat.topSlot, 'pz', 0, 0, 0, 1, 1, 1, ATLAS_COLS, atlasRows, ATLAS_INSET);
              const ch = 0.88;
              cutoutB.pushQuad(wx + 0.25, wy, wz + 0.04, wx + 0.25, wy, wz + 0.96, wx + 0.25, wy + ch, wz + 0.96, wx + 0.25, wy + ch, wz + 0.04, uv.u0, uv.v0, uv.u1, uv.v1, lr, lg, lb);
              cutoutB.pushQuad(wx + 0.75, wy, wz + 0.04, wx + 0.75, wy, wz + 0.96, wx + 0.75, wy + ch, wz + 0.96, wx + 0.75, wy + ch, wz + 0.04, uv.u0, uv.v0, uv.u1, uv.v1, lr, lg, lb);
              cutoutB.pushQuad(wx + 0.04, wy, wz + 0.25, wx + 0.96, wy, wz + 0.25, wx + 0.96, wy + ch, wz + 0.25, wx + 0.04, wy + ch, wz + 0.25, uv.u0, uv.v0, uv.u1, uv.v1, lr, lg, lb);
              cutoutB.pushQuad(wx + 0.04, wy, wz + 0.75, wx + 0.96, wy, wz + 0.75, wx + 0.96, wy + ch, wz + 0.75, wx + 0.04, wy + ch, wz + 0.75, uv.u0, uv.v0, uv.u1, uv.v1, lr, lg, lb);
              continue;
            }

            if (mat.shape === 'plant') {
              const uv = computeBoxFaceUvs(mat.topSlot, 'pz', 0, 0, 0, 1, 1, 1, ATLAS_COLS, atlasRows, ATLAS_INSET);
              cutoutB.pushQuad(
                wx + 0.14, wy, wz + 0.14, wx + 0.86, wy, wz + 0.86,
                wx + 0.86, wy + 0.92, wz + 0.86, wx + 0.14, wy + 0.92, wz + 0.14,
                uv.u0, uv.v0, uv.u1, uv.v1, lr, lg, lb,
              );
              cutoutB.pushQuad(
                wx + 0.86, wy, wz + 0.14, wx + 0.14, wy, wz + 0.86,
                wx + 0.14, wy + 0.92, wz + 0.86, wx + 0.86, wy + 0.92, wz + 0.14,
                uv.u0, uv.v0, uv.u1, uv.v1, lr, lg, lb,
              );
              continue;
            }

            if (mat.shape === 'torch' || mat.shape === 'wall_torch') {
              const tv = mat.variant === 'soul' ? 'soul' : mat.variant === 'redstone' ? 'redstone' : 'normal';
              const parts = buildTorchParts(facing, mat.shape === 'wall_torch', tv);
              solidB.pushStyledParts(wx, wy, wz, parts, mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows);
              continue;
            }

            if (mat.shape === 'lantern') {
              const getN = makeNeighborGetter(wx, wy, wz);
              const inferredHanging = !getN(0, -1, 0) && Boolean(getN(0, 1, 0));
              const isHanging = decoded ? decoded.isSpecial || inferredHanging : inferredHanging;
              const lv = mat.variant === 'soul' ? 'soul' : 'normal';
              const parts = buildLanternParts(isHanging, lv);
              solidB.pushStyledParts(wx, wy, wz, parts, mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows);
              continue;
            }

            if (mat.shape === 'campfire') {
              const cv = mat.variant === 'soul' ? 'soul' : 'normal';
              const parts = buildCampfireParts(cv);
              solidB.pushStyledParts(wx, wy, wz, parts, mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows);
              continue;
            }

            if (mat.shape === 'chest') {
              const parts = buildChestParts(facing, mat.altSlot ?? 277);
              solidB.pushStyledParts(wx, wy, wz, parts, mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows, facing, mat.frontSlot);
              continue;
            }

            if (mat.shape === 'bed') {
              const isHead = decoded?.isSpecial ?? isTopHalf;
              const parts = buildBedParts(facing, isHead, mat.rgb, mat.altSlot ?? 276);
              solidB.pushStyledParts(wx, wy, wz, parts, mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows);
              continue;
            }

            if (mat.shape === 'banner') {
              const isWall = decoded?.isSpecial ?? false;
              const patId = decoded?.style ?? 0;
              const patDye = MC_DYE_COLORS[extraByte & 0x0f] ?? MC_DYE_COLORS[0];
              const parts = buildBannerParts(facing, isWall, mat.rgb, patDye.rgb, patId);
              solidB.pushStyledParts(wx, wy, wz, parts, mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows);
              continue;
            }

            if (mat.shape === 'rail') {
              const rv =
                mat.variant === 'powered'
                  ? 'powered'
                  : mat.variant === 'detector'
                    ? 'detector'
                    : mat.variant === 'activator'
                      ? 'activator'
                      : 'normal';
              const parts = buildRailParts(decoded?.axis ?? 'z', rv);
              solidB.pushStyledParts(wx, wy, wz, parts, mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows);
              continue;
            }

            if (mat.shape === 'button') {
              const b = buildButtonBox(facing, decoded?.attachment ?? 'wall');
              solidB.pushBox(
                wx + b.x0, wy + b.y0, wz + b.z0,
                wx + b.x1, wy + b.y1, wz + b.z1,
                0x3f, mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows,
                { lx0: b.x0, ly0: b.y0, lz0: b.z0, lx1: b.x1, ly1: b.y1, lz1: b.z1 },
              );
              continue;
            }

            if (mat.shape === 'lever') {
              const parts = buildLeverParts(facing, decoded?.attachment ?? 'floor', isOpen);
              solidB.pushStyledParts(wx, wy, wz, parts, mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows);
              continue;
            }

            if (mat.shape === 'shelf') {
              const boxes = buildShelfBoxes(facing);
              for (const b of boxes) {
                solidB.pushBox(
                  wx + b.x0, wy + b.y0, wz + b.z0,
                  wx + b.x1, wy + b.y1, wz + b.z1,
                  0x3f, mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows,
                  { lx0: b.x0, ly0: b.y0, lz0: b.z0, lx1: b.x1, ly1: b.y1, lz1: b.z1 },
                );
              }
              continue;
            }

            const targetB =
              mat.shape === 'cutout_cube' || mat.shape === 'trapdoor' || mat.shape === 'door'
                ? cutoutB
                : solidB;

            if (mat.shape === 'slab') {
              const y0 = isTopHalf ? wy + 0.5 : wy;
              const y1 = isTopHalf ? wy + 1.0 : wy + 0.5;
              const ly0 = isTopHalf ? 0.5 : 0;
              const ly1 = isTopHalf ? 1.0 : 0.5;
              targetB.pushBox(
                wx, y0, wz, wx + 1, y1, wz + 1,
                (fmask & 0x3f) | 0x03,
                mat.topSlot, mat.sideSlot, mat.botSlot,
                lr, lg, lb,
                atlasRows,
                { lx0: 0, ly0, lz0: 0, lx1: 1, ly1, lz1: 1 },
                facing,
                mat.frontSlot,
              );
            } else if (mat.shape === 'stair') {
              const getN = makeNeighborGetter(wx, wy, wz);
              const sf: CardinalFacing =
                decoded?.facing ?? neighborMap.get(`${wx},${wy},${wz}`)?.facing ?? inferStairFacing(getN);
              const cornerShape = computeStairShape(sf, isTopHalf, getN);
              const boxes = buildStairBoxes(sf, isTopHalf, cornerShape);
              for (const b of boxes) {
                targetB.pushBox(
                  wx + b.x0, wy + b.y0, wz + b.z0,
                  wx + b.x1, wy + b.y1, wz + b.z1,
                  0x3f, mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows,
                  { lx0: b.x0, ly0: b.y0, lz0: b.z0, lx1: b.x1, ly1: b.y1, lz1: b.z1 },
                );
              }
            } else if (mat.shape === 'fence' || mat.shape === 'wall') {
              const getN = makeNeighborGetter(wx, wy, wz);
              const conns = computeFenceConnections(mat.shape, getN);
              const boxes = buildFenceBoxes(mat.shape, conns);
              for (const b of boxes) {
                targetB.pushBox(
                  wx + b.x0, wy + b.y0, wz + b.z0,
                  wx + b.x1, wy + b.y1, wz + b.z1,
                  0x3f, mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows,
                  { lx0: b.x0, ly0: b.y0, lz0: b.z0, lx1: b.x1, ly1: b.y1, lz1: b.z1 },
                );
              }
            } else if (mat.shape === 'fence_gate') {
              const boxes = buildFenceGateBoxes(facing, isOpen);
              for (const b of boxes) {
                targetB.pushBox(
                  wx + b.x0, wy + b.y0, wz + b.z0,
                  wx + b.x1, wy + b.y1, wz + b.z1,
                  0x3f, mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows,
                  { lx0: b.x0, ly0: b.y0, lz0: b.z0, lx1: b.x1, ly1: b.y1, lz1: b.z1 },
                );
              }
            } else if (mat.shape === 'trapdoor') {
              const b = buildTrapdoorBox(isTopHalf, isOpen, facing);
              targetB.pushBox(
                wx + b.x0, wy + b.y0, wz + b.z0,
                wx + b.x1, wy + b.y1, wz + b.z1,
                0x3f, mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows,
                { lx0: b.x0, ly0: b.y0, lz0: b.z0, lx1: b.x1, ly1: b.y1, lz1: b.z1 },
              );
            } else if (mat.shape === 'door') {
              const getN = makeNeighborGetter(wx, wy, wz);
              const df: CardinalFacing = decoded?.facing ?? inferDoorFacing(getN);
              const b = buildDoorBox(df, isOpen);
              // Use distinct top/bottom door half textures!
              const isUpperHalf = Boolean(decoded?.isTopHalf || getN(0, -1, 0)?.shape === 'door');
              const doorSlot = isUpperHalf ? mat.topSlot : (mat.altSlot ?? mat.topSlot);
              targetB.pushBox(
                wx + b.x0, wy + b.y0, wz + b.z0,
                wx + b.x1, wy + b.y1, wz + b.z1,
                0x3f, doorSlot, doorSlot, doorSlot, lr, lg, lb, atlasRows,
                { lx0: b.x0, ly0: b.y0, lz0: b.z0, lx1: b.x1, ly1: b.y1, lz1: b.z1 },
              );
            } else if (mat.shape === 'carpet') {
              const ch = mat.variant === 'snow' ? 0.125 : 0.0625;
              targetB.pushBox(
                wx, wy, wz, wx + 1, wy + ch, wz + 1,
                0x3f, mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows,
                { lx0: 0, ly0: 0, lz0: 0, lx1: 1, ly1: ch, lz1: 1 },
              );
            } else if (mat.shape === 'farmland') {
              targetB.pushBox(
                wx, wy, wz, wx + 1, wy + 0.9375, wz + 1,
                (fmask & 0x3f) | 0x01,
                mat.topSlot, mat.sideSlot, mat.botSlot, lr, lg, lb, atlasRows,
                { lx0: 0, ly0: 0, lz0: 0, lx1: 1, ly1: 0.9375, lz1: 1 },
              );
            } else {
              targetB.pushBox(
                wx, wy, wz, wx + 1, wy + 1, wz + 1,
                fmask & 0x3f,
                mat.topSlot, mat.sideSlot, mat.botSlot,
                lr, lg, lb,
                atlasRows,
                { lx0: 0, ly0: 0, lz0: 0, lx1: 1, ly1: 1, lz1: 1 },
                facing,
                mat.frontSlot,
              );
            }
          }
        }

        sampleTerrainYRef.current = (wx: number, wz: number) => {
          const gx = Math.floor(wx) - minWx;
          const gz = Math.floor(wz) - minWz;
          const span = halfWindow * 2;
          if (gx >= 0 && gx < span && gz >= 0 && gz < span) {
            const top = colTopMap.get((gx << 10) | gz);
            if (top !== undefined) return top;
          }
          return 65;
        };

        disposeObject3D(worldGroup, atlasTexRef.current);
        pickMeshesRef.current = [];
        const atlasTex = atlasTexRef.current;

        if (solidB.iCount > 0) {
          const geo = solidB.toGeometry();
          const mat = new THREE.MeshLambertMaterial({
            map: atlasTex ?? undefined,
            vertexColors: true,
          });
          const mesh = new THREE.Mesh(geo, mat);
          worldGroup.add(mesh);
          pickMeshesRef.current.push({ mesh, isCutout: false });
        }

        if (cutoutB.iCount > 0) {
          const geo = cutoutB.toGeometry();
          const mat = new THREE.MeshLambertMaterial({
            map: atlasTex ?? undefined,
            vertexColors: true,
            alphaTest: 0.42,
            side: THREE.DoubleSide,
          });
          const mesh = new THREE.Mesh(geo, mat);
          worldGroup.add(mesh);
          pickMeshesRef.current.push({ mesh, isCutout: true });
        }

        if (waterB.iCount > 0) {
          const geo = waterB.toGeometry();
          const mat = new THREE.MeshLambertMaterial({
            map: atlasTex ?? undefined,
            vertexColors: true,
            transparent: true,
            opacity: 0.78,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          const mesh = new THREE.Mesh(geo, mat);
          mesh.renderOrder = 2;
          worldGroup.add(mesh);
        }

        if (showGrid) {
          const span = halfWindow * 2;
          const gridHelper = new THREE.GridHelper(span, Math.floor(span / 16), 0x2dd4bf, 0x1e3a34);
          gridHelper.position.set(
            Math.floor(buildOrigin.x / 16) * 16,
            62.05,
            Math.floor(buildOrigin.z / 16) * 16,
          );
          const gm = gridHelper.material as THREE.Material;
          gm.transparent = true;
          gm.opacity = 0.22;
          worldGroup.add(gridHelper);
        }
        return;
      }
    }

    // Backwards-compatible legacy 2.5D heightmap fallback (pre-v9 Colab session)
    const span = halfWindow * 2;
    const minRx = Math.floor(minWx / 512);
    const maxRx = Math.floor((maxWx - 1) / 512);
    const minRz = Math.floor(minWz / 512);
    const maxRz = Math.floor((maxWz - 1) / 512);
    const tileMap = new Map<string, RegionPixelBundle>();
    for (let rz = minRz; rz <= maxRz; rz += 1) {
      for (let rx = minRx; rx <= maxRx; rx += 1) {
        const rev = regionSet.get(`${rx},${rz}`);
        if (rev === undefined && regionSet.size > 0) continue;
        const bundle = ensureRegionBundle(rx, rz, rev ?? 0);
        if (bundle && bundle.status === 'ready') tileMap.set(`${rx},${rz}`, bundle.data);
      }
    }
    recomputeStatus();
    disposeObject3D(worldGroup, atlasTexRef.current);
    pickMeshesRef.current = [];

    const heights = new Float32Array(span * span);
    const validMask = new Uint8Array(span * span);
    const waterMask = new Uint8Array(span * span);
    const rgbs = new Uint8Array(span * span * 3);
    for (let gz = 0; gz < span; gz += 1) {
      const wz = minWz + gz;
      const rz = Math.floor(wz / 512);
      const pz = ((wz % 512) + 512) % 512;
      for (let gx = 0; gx < span; gx += 1) {
        const wx = minWx + gx;
        const rx = Math.floor(wx / 512);
        const bundle = tileMap.get(`${rx},${rz}`);
        if (!bundle) continue;
        const px = ((wx % 512) + 512) % 512;
        const p4 = ((pz << 9) | px) << 2;
        if (bundle.colorPixels[p4 + 3] === 0) continue;
        const ci = gz * span + gx;
        validMask[ci] = 1;
        rgbs[ci * 3] = bundle.colorPixels[p4];
        rgbs[ci * 3 + 1] = bundle.colorPixels[p4 + 1];
        rgbs[ci * 3 + 2] = bundle.colorPixels[p4 + 2];
        if (bundle.heightPixels && bundle.heightPixels[p4 + 3] > 0) {
          const yRaw = ((bundle.heightPixels[p4] << 8) | bundle.heightPixels[p4 + 1]) - 128;
          const wd = bundle.heightPixels[p4 + 2];
          waterMask[ci] = wd > 0 ? 1 : 0;
          heights[ci] = yRaw + (wd > 0 ? 0.85 : 1);
        } else {
          heights[ci] = 64;
        }
      }
    }
    const legBuilder = new MeshBufferBuilder(2048);
    for (let gz = 0; gz < span; gz += 1) {
      const wz = minWz + gz;
      for (let gx = 0; gx < span; gx += 1) {
        const ci = gz * span + gx;
        if (!validMask[ci]) continue;
        const wx = minWx + gx;
        legBuilder.pushBox(
          wx, heights[ci] - 1, wz, wx + 1, heights[ci], wz + 1,
          0x3f, 0, 0, 0,
          rgbs[ci * 3], rgbs[ci * 3 + 1], rgbs[ci * 3 + 2],
        );
      }
    }
    if (legBuilder.iCount > 0) {
      const mesh = new THREE.Mesh(
        legBuilder.toGeometry(),
        new THREE.MeshLambertMaterial({ vertexColors: true }),
      );
      worldGroup.add(mesh);
      pickMeshesRef.current.push({ mesh, isCutout: false });
    }
  }, [
    buildOrigin,
    halfWindow,
    dimension,
    source,
    mode,
    exploredRegions,
    regionSet,
    meshVer,
    showGrid,
    ensureVoxelPatch,
    ensureRegionBundle,
    recomputeStatus,
  ]);

  // 3D Overlays: Player Trails, Waypoints, Beds/Deaths, Ledger Pins, Player Heads
  useEffect(() => {
    const overlayGroup = overlayGroupRef.current;
    if (!overlayGroup) return;
    disposeObject3D(overlayGroup, atlasTexRef.current);
    pickTargetsRef.current = [];
    distanceSpritesRef.current = [];

    const sampleY = sampleTerrainYRef.current;

    if (showTrails && trails) {
      for (const [playerKey, pts] of Object.entries(trails)) {
        if (hiddenTrailPlayers[playerKey]) continue;
        if (!Array.isArray(pts) || pts.length < 2) continue;
        const dimPts = pts.filter((pt) => normalizeMapDimension(pt.dim) === dimension);
        if (dimPts.length < 2) continue;

        const colorHex = pickPlayerTrailColor(playerKey);
        const isFocus = !highlightedPlayer || highlightedPlayer === playerKey;
        const verts: number[] = [];
        for (const pt of dimPts) {
          const py = Number.isFinite(pt.y) ? pt.y + 0.45 : sampleY(pt.x, pt.z) + 0.5;
          verts.push(pt.x + 0.5, py, pt.z + 0.5);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        const mat = new THREE.LineBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: isFocus ? 0.95 : 0.3,
        });
        overlayGroup.add(new THREE.Line(geo, mat));
      }
    }

    if (showWaypoints) {
      for (const wp of dimWaypoints) {
        const wy = Number.isFinite(wp.y) ? wp.y : sampleY(wp.x, wp.z);
        const wpCol = new THREE.Color(wp.color || '#f59e0b');
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.24, 18, 10),
          new THREE.MeshBasicMaterial({ color: wpCol, transparent: true, opacity: 0.45 }),
        );
        beam.position.set(wp.x + 0.5, wy + 9, wp.z + 0.5);
        overlayGroup.add(beam);

        const dia = new THREE.Mesh(
          new THREE.OctahedronGeometry(1.45, 0),
          new THREE.MeshLambertMaterial({ color: wpCol, emissive: wpCol, emissiveIntensity: 0.45 }),
        );
        dia.position.set(wp.x + 0.5, wy + 19, wp.z + 0.5);
        overlayGroup.add(dia);
        pickTargetsRef.current.push({ object: dia, kind: 'waypoint', payload: wp });

        const tex = makeTextPillTexture(
          wp.name,
          `(${Math.round(wp.x)}, ${Math.round(wp.y)}, ${Math.round(wp.z)})`,
          wp.color || '#f59e0b',
          true,
        );
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
        sp.scale.set(17, 4.2, 1);
        sp.position.set(wp.x + 0.5, wy + 23.2, wp.z + 0.5);
        sp.renderOrder = 20;
        overlayGroup.add(sp);
        distanceSpritesRef.current.push({ sprite: sp, baseW: 15, baseH: 3.7, minDist: 95 });
      }
    }

    if (showBedsDeaths) {
      for (const pl of allPlayers) {
        if (pl.spawn_pos && normalizeMapDimension(pl.spawn_pos.dimension) === dimension) {
          const sx = pl.spawn_pos.x;
          const sz = pl.spawn_pos.z;
          const sy = Number.isFinite(pl.spawn_pos.y) ? pl.spawn_pos.y + 0.6 : sampleY(sx, sz);
          const bed = new THREE.Mesh(
            new THREE.BoxGeometry(1.1, 0.65, 1.8),
            new THREE.MeshLambertMaterial({ color: 0x059669 }),
          );
          bed.position.set(sx + 0.5, sy, sz + 0.5);
          overlayGroup.add(bed);
        }
        if (pl.death_pos && normalizeMapDimension(pl.death_pos.dimension) === dimension) {
          const dx = pl.death_pos.x;
          const dz = pl.death_pos.z;
          const dy = Number.isFinite(pl.death_pos.y) ? pl.death_pos.y + 2.5 : sampleY(dx, dz) + 2;
          const tex = makeTextPillTexture(`✕ ${pl.name}`, 'Death', '#fb7185', false);
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
          sp.scale.set(14, 3.5, 1);
          sp.position.set(dx + 0.5, dy + 3.2, dz + 0.5);
          sp.renderOrder = 18;
          overlayGroup.add(sp);
          distanceSpritesRef.current.push({ sprite: sp, baseW: 13.5, baseH: 3.35, minDist: 95 });
        }
      }
    }

    for (const ev of dimLedgerEvents) {
      const ey = (Number.isFinite(ev.y) ? ev.y : sampleY(ev.x, ev.z)) + 1.1;
      const isBreak = ev.action.includes('break') || ev.action.includes('kill') || ev.action.includes('remove');
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 8, 8),
        new THREE.MeshBasicMaterial({
          color: ev.rolled_back ? 0x94a3b8 : isBreak ? 0xf43f5e : 0x38bdf8,
        }),
      );
      dot.position.set(ev.x + 0.5, ey, ev.z + 0.5);
      overlayGroup.add(dot);
    }

    for (const pl of dimPlayers) {
      const baseY = Number.isFinite(pl.y) ? pl.y : sampleY(pl.x, pl.z);
      // Subtle grounded ring beacon so player locations remain legible without giant floating sprites
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.72, 20),
        new THREE.MeshBasicMaterial({
          color: pl.color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: pl.online ? 0.85 : 0.4,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(pl.x + 0.5, baseY + 0.08, pl.z + 0.5);
      overlayGroup.add(ring);

      if (!showPlayerLabels) continue;

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 2.2, 8),
        new THREE.MeshBasicMaterial({ color: pl.color, transparent: true, opacity: pl.online ? 0.72 : 0.35 }),
      );
      stem.position.set(pl.x + 0.5, baseY + 1.1, pl.z + 0.5);
      overlayGroup.add(stem);

      const url = getPlayerHeadUrl(pl.name, pl.bedrock);
      let headTex = url ? headTexCacheRef.current.get(url) : undefined;
      if (!headTex) {
        headTex = makeFallbackHeadTexture(pl.name, pl.color);
        if (url) {
          const loader = new THREE.TextureLoader();
          loader.setCrossOrigin('anonymous');
          loader.load(
            url,
            (loaded) => {
              loaded.colorSpace = THREE.SRGBColorSpace;
              loaded.magFilter = THREE.NearestFilter;
              headTexCacheRef.current.set(url, loaded);
              setMeshVer((v) => v + 1);
            },
            undefined,
            () => {},
          );
        }
      }
      const headSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: headTex, transparent: true }));
      const sz = pl.online ? 1.15 : 0.9;
      headSprite.scale.set(sz, sz, 1);
      headSprite.position.set(pl.x + 0.5, baseY + 2.35, pl.z + 0.5);
      headSprite.renderOrder = 22;
      overlayGroup.add(headSprite);
      pickTargetsRef.current.push({ object: headSprite, kind: 'player', payload: pl });
    }
  }, [
    allPlayers,
    dimPlayers,
    dimWaypoints,
    dimLedgerEvents,
    trails,
    dimension,
    showTrails,
    showWaypoints,
    showBedsDeaths,
    showPlayerLabels,
    hiddenTrailPlayers,
    highlightedPlayer,
    meshVer,
  ]);

  // Selected Voxel Wireframe Reticle (highlights exact 3D cube X, Y, Z)
  useEffect(() => {
    const reticle = reticleGroupRef.current;
    if (!reticle) return;
    disposeObject3D(reticle, atlasTexRef.current);
    if (!selectedCoord) return;

    const ry = (selectedCoord.y ?? sampleTerrainYRef.current(selectedCoord.x, selectedCoord.z) - 1) + 0.5;
    const box = new THREE.BoxGeometry(1.06, 1.06, 1.06);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    const wire = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x2dd4bf }));
    wire.position.set(selectedCoord.x + 0.5, ry, selectedCoord.z + 0.5);
    reticle.add(wire);
  }, [selectedCoord]);

  // Pointer raycasting against solid + cutout voxels (exact 3D x, y, z inside caves & huts!)
  const downPosRef = useRef<{ x: number; y: number } | null>(null);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);

  const raycastWorld = (clientX: number, clientY: number) => {
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    if (!renderer || !camera) return null;
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);

    if (pickTargetsRef.current.length > 0) {
      const markerHits = raycaster.intersectObjects(
        pickTargetsRef.current.map((t) => t.object),
        false,
      );
      if (markerHits.length > 0) {
        const hitObj = markerHits[0].object;
        const entry = pickTargetsRef.current.find((t) => t.object === hitObj);
        if (entry) return { type: entry.kind, payload: entry.payload };
      }
    }

    if (pickMeshesRef.current.length > 0) {
      const objs = pickMeshesRef.current.map((m) => m.mesh);
      const hits = raycaster.intersectObjects(objs, false);
      if (hits.length > 0) {
        const h = hits[0];
        const info = pickMeshesRef.current.find((m) => m.mesh === h.object);
        if (info?.isCutout) {
          const dir = raycaster.ray.direction;
          return {
            type: 'block' as const,
            x: Math.floor(h.point.x + dir.x * 0.04),
            y: Math.floor(h.point.y + dir.y * 0.04),
            z: Math.floor(h.point.z + dir.z * 0.04),
          };
        }
        const norm = h.face?.normal ?? new THREE.Vector3(0, 1, 0);
        return {
          type: 'block' as const,
          x: Math.floor(h.point.x - norm.x * 0.05),
          y: Math.floor(h.point.y - norm.y * 0.05),
          z: Math.floor(h.point.z - norm.z * 0.05),
        };
      }
    }
    return null;
  };

  const resetTilt45 = () => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;
    const t = controls.target;
    camera.position.set(t.x - 68, t.y + 64, t.z + 68);
    controls.update();
  };

  const resetTopAngle = () => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;
    const t = controls.target;
    camera.position.set(t.x, t.y + 135, t.z + 10);
    controls.update();
  };

  if (webglError) {
    return (
      <div className="w-full h-full flex items-center justify-center p-6 text-center bg-[#090d0c] text-[#eef2f0]">
        <div className="max-w-sm space-y-2">
          <AlertTriangle className="h-6 w-6 text-amber-400 mx-auto" />
          <div className="text-sm font-bold">3D View Unavailable</div>
          <p className="text-xs text-[#94a39c]">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full bg-[#090d0c] overflow-hidden ${flyMode ? 'cursor-grab active:cursor-grabbing' : ''}`}
      data-swipe-ignore="true"
      onWheel={(e) => {
        if (!flyMode) return;
        e.stopPropagation();
        setFlySpeed((prev) => {
          const next =
            e.deltaY < 0
              ? getNextFlySpeed(prev)
              : Math.max(5, prev === 48 ? 32 : prev === 32 ? 24 : prev === 24 ? 16 : prev === 16 ? 8 : 5);
          flySpeedRef.current = next;
          return next;
        });
      }}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement)?.tagName !== 'CANVAS') {
          downPosRef.current = null;
          return;
        }
        downPosRef.current = { x: e.clientX, y: e.clientY };
        if (flyMode) {
          flyDragRef.current = {
            active: true,
            lastX: e.clientX,
            lastY: e.clientY,
            pointerId: e.pointerId,
          };
        }
      }}
      onPointerMove={(e) => {
        if (flyMode && flyDragRef.current.active && e.pointerId === flyDragRef.current.pointerId) {
          const dx = e.clientX - flyDragRef.current.lastX;
          const dy = e.clientY - flyDragRef.current.lastY;
          flyDragRef.current.lastX = e.clientX;
          flyDragRef.current.lastY = e.clientY;
          const sens = 0.0042;
          flyEulerRef.current.yaw -= dx * sens;
          flyEulerRef.current.pitch = Math.max(
            -1.52,
            Math.min(1.52, flyEulerRef.current.pitch - dy * sens),
          );
          return;
        }
        if (e.pointerType !== 'mouse' || (e.target as HTMLElement)?.tagName !== 'CANVAS') return;
        const hit = raycastWorld(e.clientX, e.clientY);
        if (hit && hit.type === 'block') {
          onHoverWorld({ x: hit.x, y: hit.y, z: hit.z });
        } else if (!hit) {
          onHoverWorld(null);
        }
      }}
      onPointerUp={(e) => {
        if (flyDragRef.current.active && e.pointerId === flyDragRef.current.pointerId) {
          flyDragRef.current.active = false;
        }
        const down = downPosRef.current;
        downPosRef.current = null;
        if (!down || (e.target as HTMLElement)?.tagName !== 'CANVAS') return;
        if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) return;
        const hit = raycastWorld(e.clientX, e.clientY);
        if (!hit) return;
        if (hit.type === 'player') {
          onSelectPlayer(hit.payload as WorldMap3DPlayer);
        } else if (hit.type === 'waypoint') {
          onSelectWaypoint(hit.payload as WorldMap3DWaypoint);
        } else if (hit.type === 'block') {
          onInspectBlock(hit.x, hit.z, hit.y);
        }
      }}
      onPointerCancel={() => {
        flyDragRef.current.active = false;
      }}
    >
      <div ref={mountRef} data-swipe-ignore="true" className="w-full h-full" />

      {/* Screen-Relative Frosted-Glass Player Labels (constant compact pixel size, never balloon!) */}
      {showPlayerLabels && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-[5]">
          {dimPlayers.map((pl) => {
            const headUrl = getPlayerHeadUrl(pl.name, pl.bedrock);
            return (
              <button
                key={pl.name}
                ref={(el) => {
                  if (el) labelElsRef.current.set(pl.name, el);
                  else labelElsRef.current.delete(pl.name);
                }}
                type="button"
                data-hover-static="true"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPlayer(pl);
                }}
                style={{
                  opacity: 0,
                  transform: 'translate3d(-999px, -999px, 0)',
                  willChange: 'transform, opacity',
                }}
                className="group absolute top-0 left-0 flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#090f0d]/82 hover:bg-[#0f1b17]/95 backdrop-blur-md px-2 py-1 shadow-[0_6px_20px_rgba(0,0,0,0.45)] transition-[background-color,border-color,box-shadow,filter] duration-150 cursor-pointer whitespace-nowrap"
              >
                <span
                  className="relative h-4 w-4 rounded-sm overflow-hidden shrink-0 border border-white/20 flex items-center justify-center text-[8px] font-bold text-[#090d0c]"
                  style={{ backgroundColor: pl.color }}
                >
                  {headUrl ? (
                    <img
                      src={headUrl}
                      alt=""
                      className="h-full w-full [image-rendering:pixelated]"
                      loading="lazy"
                    />
                  ) : (
                    pl.name.replace(/^\./, '').slice(0, 2).toUpperCase()
                  )}
                </span>
                <span className="flex flex-col items-start leading-none">
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold tracking-tight text-[#f3f6f4]">
                    <span
                      className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                        pl.online ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.85)]' : 'bg-slate-400'
                      }`}
                    />
                    {pl.name}
                  </span>
                  <span className="font-mono text-[8.5px] text-[#9cb0a7]/85 mt-0.5 tabular-nums">
                    {Math.round(pl.x)}, {Math.round(pl.y)}, {Math.round(pl.z)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Top-Right 3D Camera Controls */}
      <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-10">
        <button
          type="button"
          onClick={() => onFlyModeChange(!flyMode)}
          title={flyMode ? 'Exit Spectator Fly Mode (Esc)' : 'Fly Around Spectator Mode (wkd.gg style)'}
          className={`h-9 px-2.5 inline-flex items-center gap-1 rounded-xl border text-[11px] font-bold backdrop-blur-md shadow-lg active:scale-95 transition-all ${
            flyMode
              ? 'border-amber-400/60 bg-amber-500/25 text-amber-200 shadow-amber-900/30'
              : 'border-white/15 bg-[#0b110f]/88 text-[#eef2f0] hover:bg-[#172320]'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          <span>{flyMode ? 'Flying' : 'Fly'}</span>
        </button>

        {!flyMode && (
          <button
            type="button"
            onClick={() => setTouchMode((m) => (m === 'orbit' ? 'pan' : 'orbit'))}
            title={touchMode === 'orbit' ? '1-Finger Orbit (tap to switch to Pan)' : '1-Finger Pan (tap to switch to Orbit)'}
            className={`h-9 px-2.5 inline-flex items-center gap-1 rounded-xl border text-[11px] font-bold backdrop-blur-md shadow-lg active:scale-95 transition-all ${
              touchMode === 'pan'
                ? 'border-teal-400/50 bg-teal-950/90 text-teal-200'
                : 'border-white/15 bg-[#0b110f]/88 text-[#eef2f0] hover:bg-[#172320]'
            }`}
          >
            {touchMode === 'orbit' ? <Orbit className="h-3.5 w-3.5" /> : <Hand className="h-3.5 w-3.5" />}
            <span>{touchMode === 'orbit' ? 'Orbit' : 'Pan'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            if (flyMode) onFlyModeChange(false);
            resetTilt45();
          }}
          title="Angled 3D View (45°)"
          className="h-9 px-2.5 inline-flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-[#0b110f]/88 backdrop-blur-md text-[11px] font-bold text-[#eef2f0] hover:bg-[#172320] active:scale-95 shadow-lg"
        >
          <Move3D className="h-3.5 w-3.5" />
          <span>45°</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (flyMode) onFlyModeChange(false);
            resetTopAngle();
          }}
          title="High Isometric Top View"
          className="h-9 px-2.5 inline-flex items-center justify-center rounded-xl border border-white/15 bg-[#0b110f]/88 backdrop-blur-md text-[11px] font-bold text-[#eef2f0] hover:bg-[#172320] active:scale-95 shadow-lg"
        >
          Top
        </button>

        <button
          type="button"
          onClick={() => setRadiusId(getNextRenderRadiusId(radiusId))}
          title={`Render distance: ${radiusPreset.label} (${radiusPreset.halfWindow * 2}×${radiusPreset.halfWindow * 2} blocks) — tap to expand`}
          aria-label="Toggle chunk render distance"
          className="h-9 px-2.5 inline-flex items-center justify-center rounded-xl border border-white/15 bg-[#0b110f]/88 backdrop-blur-md text-[11px] font-mono font-bold text-teal-300 hover:bg-[#172320] active:scale-95 shadow-lg"
        >
          {radiusPreset.label}
        </button>

        <button
          type="button"
          onClick={() => {
            onStopFollow();
            if (flyMode) onFlyModeChange(false);
            const controls = controlsRef.current;
            const camera = cameraRef.current;
            if (controls && camera) {
              controls.target.set(0, 66, 0);
              camera.position.set(-68, 128, 74);
              controls.update();
            }
            setBuildOrigin({ x: 0, z: 0 });
          }}
          title="Center 3D View on World Spawn (0, 0)"
          aria-label="Center 3D view on world spawn"
          className="h-9 w-full flex items-center justify-center rounded-xl border border-white/15 bg-[#0b110f]/88 backdrop-blur-md text-amber-300 hover:bg-[#172320] active:scale-95 shadow-lg"
        >
          <Compass className="h-4 w-4" />
        </button>
      </div>

      {/* Spectator Fly-Around HUD (compact single-row frosted bar + clickable speed toggle 5/8/16/24/32/48) */}
      {flyMode && (
        <div
          className="pointer-events-auto absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 max-w-[calc(100%-24px)]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-fit flex items-center gap-2 rounded-2xl border border-amber-400/35 bg-[#090f0d]/92 px-3 py-1.5 text-[11px] text-[#eef2f0] shadow-[0_12px_32px_rgba(0,0,0,0.5)] whitespace-nowrap">
            <span className="inline-flex items-center gap-1.5 font-bold text-amber-300">
              <Eye className="h-3.5 w-3.5 shrink-0" />
              <span>Spectator Fly</span>
            </span>
            <span className="hidden sm:inline text-white/20">·</span>
            <span className="hidden sm:inline font-mono text-[10px] text-[#b4c4bc]">
              <kbd className="rounded bg-white/10 px-1 py-0.5 text-white">WASD</kbd> Move
            </span>
            <span className="hidden sm:inline font-mono text-[10px] text-[#b4c4bc]">
              <kbd className="rounded bg-white/10 px-1 py-0.5 text-white">Drag</kbd> Look
            </span>
            <span className="hidden lg:inline font-mono text-[10px] text-[#b4c4bc]">
              <kbd className="rounded bg-white/10 px-1 py-0.5 text-white">Space</kbd>/<kbd className="rounded bg-white/10 px-1 py-0.5 text-white">Shift</kbd> Alt
            </span>
            <button
              type="button"
              onClick={() => {
                setFlySpeed((prev) => {
                  const next = getNextFlySpeed(prev);
                  flySpeedRef.current = next;
                  return next;
                });
              }}
              title="Tap to cycle flying speed (5 → 8 → 16 → 24 → 32 → 48 b/s)"
              aria-label={`Flying speed ${flySpeed} blocks per second. Click to change.`}
              className="rounded-lg border border-teal-400/40 bg-teal-500/15 hover:bg-teal-500/25 active:scale-95 px-2 py-0.5 font-mono text-[10.5px] font-bold text-teal-200 tabular-nums transition-all cursor-pointer"
            >
              {flySpeed} b/s
            </button>
            <button
              type="button"
              onClick={() => onFlyModeChange(false)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 hover:bg-white/20 px-2 py-0.5 text-[10.5px] font-bold text-white transition-colors"
            >
              <X className="h-3 w-3" />
              <span>Exit</span>
            </button>
          </div>
          {/* Touch movement buttons for mobile/tablet spectator roaming */}
          <div className="flex sm:hidden items-center gap-1.5 rounded-xl border border-white/15 bg-[#090f0d]/85 backdrop-blur-md p-1 shadow-lg">
            <button
              type="button"
              onPointerDown={() => flyKeysRef.current.add('KeyW')}
              onPointerUp={() => flyKeysRef.current.delete('KeyW')}
              onPointerLeave={() => flyKeysRef.current.delete('KeyW')}
              aria-label="Fly Forward"
              className="h-8 px-2.5 rounded-lg bg-white/10 text-[10px] font-bold text-white active:bg-amber-500/30"
            >
              Fwd
            </button>
            <button
              type="button"
              onPointerDown={() => flyKeysRef.current.add('KeyS')}
              onPointerUp={() => flyKeysRef.current.delete('KeyS')}
              onPointerLeave={() => flyKeysRef.current.delete('KeyS')}
              aria-label="Fly Back"
              className="h-8 px-2.5 rounded-lg bg-white/10 text-[10px] font-bold text-white active:bg-amber-500/30"
            >
              Back
            </button>
            <button
              type="button"
              onPointerDown={() => flyKeysRef.current.add('Space')}
              onPointerUp={() => flyKeysRef.current.delete('Space')}
              onPointerLeave={() => flyKeysRef.current.delete('Space')}
              aria-label="Fly Up"
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-white/10 text-white active:bg-amber-500/30"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onPointerDown={() => flyKeysRef.current.add('ShiftLeft')}
              onPointerUp={() => flyKeysRef.current.delete('ShiftLeft')}
              onPointerLeave={() => flyKeysRef.current.delete('ShiftLeft')}
              aria-label="Fly Down"
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-white/10 text-white active:bg-amber-500/30"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Loading / Texture / Legacy Diagnostic Pill */}
      {(tileStatus.loadingCount > 0 || tileStatus.errorMsg || tileStatus.synthRelief || tileStatus.hasMojangTex) && (
        <div className="pointer-events-auto absolute bottom-3 right-3 max-w-[min(90vw,340px)] z-10 flex flex-col items-end gap-1.5">
          {tileStatus.hasMojangTex && tileStatus.loadingCount === 0 && !tileStatus.errorMsg && (
            <div className="rounded-xl border border-emerald-400/25 bg-[#0b110f]/82 backdrop-blur-md px-2.5 py-1 text-[10.5px] font-mono text-emerald-300/90 shadow-lg">
              MC 26.3 Textures · Hollow Voxel Mesh
            </div>
          )}
          {tileStatus.loadingCount > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-teal-400/35 bg-[#0b110f]/90 backdrop-blur-md px-2.5 py-1 text-[11px] font-mono text-teal-200 shadow-lg">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-400" />
              <span>Streaming 3D hollow voxel chunks...</span>
            </div>
          )}
          {tileStatus.errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/90 backdrop-blur-md px-3 py-2 text-[11px] text-rose-200 shadow-lg space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                <span>3D Chunk Issue ({formatDimension(dimension)})</span>
              </div>
              <div className="text-[10.5px] opacity-90">{tileStatus.errorMsg}</div>
              <button
                type="button"
                onClick={() => {
                  meshCacheRef.current.clear();
                  bundleCacheRef.current.clear();
                  legacyBackendRef.current = false;
                  setMeshVer((v) => v + 1);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2 py-0.5 text-[10.5px] font-bold"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Retry Voxels</span>
              </button>
            </div>
          )}
          {tileStatus.synthRelief && !tileStatus.errorMsg && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-950/88 backdrop-blur-md px-2.5 py-1.5 text-[10.5px] text-amber-200 shadow-lg">
              Legacy 2.5D fallback — restart updated <code className="font-mono font-semibold">UI_Minecraft_Server_Launcher.ipynb</code> in Colab for hollow 3D caves, trees &amp; real Minecraft textures.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
