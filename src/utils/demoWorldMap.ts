import type { MapBlockInfo, MapSource } from '../types/server';
import { blockToChunk, blockToRegion, formatMcId, type MapDimension } from './playerFormat';
import type { DecodedVoxelPatch } from './voxelMaterials';
import { encodeVoxelStateByte } from './voxelGeometry';

interface SampledBlock {
  blockId: string;
  biome: string;
  y: number;
  waterDepth: number;
  rgb: [number, number, number];
}

function hash2D(x: number, z: number, seed = 1337): number {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x: number, z: number, scale: number, seed = 1337): number {
  const sx = x / scale;
  const sz = z / scale;
  const ix = Math.floor(sx);
  const iz = Math.floor(sz);
  const fx = sx - ix;
  const fz = sz - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz, seed);
  const b = hash2D(ix + 1, iz, seed);
  const c = hash2D(ix, iz + 1, seed);
  const d = hash2D(ix + 1, iz + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, z: number, seed = 1337): number {
  return (
    smoothNoise(x, z, 110, seed) * 0.56 +
    smoothNoise(x, z, 42, seed + 17) * 0.29 +
    smoothNoise(x, z, 16, seed + 53) * 0.15
  );
}

/** Deterministic block-by-block surface sampler for Demo Mode (1 pixel = 1 block). */
function sampleDemoSurfaceBlock(
  dim: MapDimension,
  bx: number,
  bz: number,
  source: MapSource = 'live',
): SampledBlock {
  if (dim === 'the_end') {
    const distCenter = Math.hypot(bx, bz);
    const n = fbm(bx, bz, 991);
    const onMainIsland = distCenter < 95 + n * 24;
    const outerIsland = distCenter > 320 && smoothNoise(bx, bz, 88, 707) > 0.68;
    if (onMainIsland || outerIsland) {
      const y = Math.round(56 + n * 16);
      if (Math.abs(bx) <= 3 && Math.abs(bz) <= 3 && onMainIsland) {
        return {
          blockId: 'minecraft:bedrock',
          biome: 'minecraft:the_end',
          y: 64,
          waterDepth: 0,
          rgb: [66, 66, 68],
        };
      }
      if (onMainIsland && Math.abs(Math.hypot(bx, bz) - 42) < 2.2 && (Math.abs(bx) < 6 || Math.abs(bz) < 6)) {
        return {
          blockId: 'minecraft:obsidian',
          biome: 'minecraft:the_end',
          y: 92,
          waterDepth: 0,
          rgb: [24, 18, 36],
        };
      }
      return {
        blockId: outerIsland && n > 0.72 ? 'minecraft:chorus_flower' : 'minecraft:end_stone',
        biome: outerIsland ? 'minecraft:end_highlands' : 'minecraft:the_end',
        y,
        waterDepth: 0,
        rgb: outerIsland && n > 0.72 ? [154, 118, 158] : [220, 217, 158],
      };
    }
    return {
      blockId: 'minecraft:void_air',
      biome: 'minecraft:small_end_islands',
      y: 0,
      waterDepth: 0,
      rgb: [13, 10, 21],
    };
  }

  if (dim === 'the_nether') {
    const h = fbm(bx, bz, 404);
    const fortressBridge =
      source === 'live'
        ? Math.abs(bx + 92) <= 3 && bz >= 160 && bz <= 255
        : Math.abs(bx + 92) <= 3 && bz >= 185 && bz <= 245;
    if (fortressBridge) {
      return {
        blockId: 'minecraft:nether_bricks',
        biome: 'minecraft:nether_wastes',
        y: 54,
        waterDepth: 0,
        rgb: [56, 28, 34],
      };
    }
    if (h < 0.34) {
      return {
        blockId: 'minecraft:lava',
        biome: 'minecraft:nether_wastes',
        y: 31,
        waterDepth: 0,
        rgb: [236, 98, 28],
      };
    }
    const biomeN = smoothNoise(bx, bz, 150, 811);
    if (biomeN > 0.65) {
      return {
        blockId: 'minecraft:warped_nylium',
        biome: 'minecraft:warped_forest',
        y: Math.round(42 + h * 34),
        waterDepth: 0,
        rgb: [26, 134, 122],
      };
    }
    if (biomeN < 0.28) {
      return {
        blockId: 'minecraft:crimson_nylium',
        biome: 'minecraft:crimson_forest',
        y: Math.round(42 + h * 34),
        waterDepth: 0,
        rgb: [156, 34, 46],
      };
    }
    return {
      blockId: h > 0.62 ? 'minecraft:basalt' : 'minecraft:netherrack',
      biome: h > 0.62 ? 'minecraft:basalt_deltas' : 'minecraft:nether_wastes',
      y: Math.round(40 + h * 40),
      waterDepth: 0,
      rgb: h > 0.62 ? [74, 74, 82] : [112, 44, 44],
    };
  }

  // Overworld: realistic spawn plaza, player bases, roads, river, forests & mountains
  // Spawn plaza near (0, 0) & Base near (120, -290)
  const distBase = Math.hypot(bx - 120, bz + 290);
  if (source === 'live' && distBase < 16) {
    if (Math.abs(bx - 120) <= 6 && Math.abs(bz + 290) <= 6) {
      return {
        blockId: 'minecraft:spruce_planks',
        biome: 'minecraft:plains',
        y: 72,
        waterDepth: 0,
        rgb: [106, 78, 46],
      };
    }
    return {
      blockId: 'minecraft:cobblestone',
      biome: 'minecraft:plains',
      y: 68,
      waterDepth: 0,
      rgb: [112, 112, 114],
    };
  }
  // Road connecting Spawn (0,0) toward Spawn Base (120, -290)
  const tRoad = Math.max(0, Math.min(1, (bx * 120 + bz * -290) / (120 * 120 + 290 * 290)));
  const roadX = tRoad * 120;
  const roadZ = tRoad * -290;
  if (Math.hypot(bx - roadX, bz - roadZ) < 2.1) {
    return {
      blockId: 'minecraft:dirt_path',
      biome: 'minecraft:plains',
      y: 67,
      waterDepth: 0,
      rgb: [148, 122, 76],
    };
  }

  const elev = fbm(bx, bz, 1337);
  const riverVal = Math.abs(smoothNoise(bx, bz, 140, 202) - 0.5);
  const moisture = smoothNoise(bx, bz, 180, 909);

  if (elev < 0.36 || riverVal < 0.025) {
    const depth = elev < 0.36 ? Math.min(18, Math.max(1, Math.round((0.36 - elev) * 75))) : 3;
    return {
      blockId: 'minecraft:water',
      biome: riverVal < 0.025 ? 'minecraft:river' : 'minecraft:ocean',
      y: 62,
      waterDepth: depth,
      rgb: [44, 108, 208],
    };
  }

  const y = Math.round(62 + (elev - 0.36) * 115);
  if (elev < 0.385) {
    return {
      blockId: 'minecraft:sand',
      biome: 'minecraft:beach',
      y: 63,
      waterDepth: 0,
      rgb: [222, 212, 160],
    };
  }
  if (elev > 0.72) {
    return {
      blockId: elev > 0.78 ? 'minecraft:snow_block' : 'minecraft:stone',
      biome: 'minecraft:stony_peaks',
      y,
      waterDepth: 0,
      rgb: elev > 0.78 ? [242, 248, 254] : [126, 126, 128],
    };
  }
  if (moisture > 0.62 && hash2D(bx, bz, 77) > 0.58) {
    return {
      blockId: 'minecraft:oak_leaves',
      biome: 'minecraft:forest',
      y: y + 4,
      waterDepth: 0,
      rgb: [74, 138, 52],
    };
  }
  if (moisture < 0.31) {
    return {
      blockId: 'minecraft:sand',
      biome: 'minecraft:desert',
      y,
      waterDepth: 0,
      rgb: [222, 212, 160],
    };
  }
  if (moisture > 0.74) {
    return {
      blockId: 'minecraft:cherry_leaves',
      biome: 'minecraft:cherry_grove',
      y: y + 3,
      waterDepth: 0,
      rgb: [244, 172, 206],
    };
  }
  return {
    blockId: 'minecraft:grass_block',
    biome: 'minecraft:plains',
    y,
    waterDepth: 0,
    rgb: [122, 178, 86],
  };
}

/** Generate a crisp 512x512 1-block-per-pixel terrain canvas for Demo Mode. */
export function renderDemoRegionTileCanvas(
  dim: MapDimension,
  rx: number,
  rz: number,
  source: MapSource = 'live',
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const img = ctx.createImageData(512, 512);
  const data = img.data;
  const x0 = rx * 512;
  const z0 = rz * 512;
  const prevRowY = new Int16Array(512);
  prevRowY.fill(64);

  for (let pz = 0; pz < 512; pz += 1) {
    let prevX = 64;
    for (let px = 0; px < 512; px += 1) {
      const s = sampleDemoSurfaceBlock(dim, x0 + px, z0 + pz, source);
      let [r, g, b] = s.rgb;
      if (s.blockId === 'minecraft:void_air') {
        const idx = (pz * 512 + px) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 0;
        continue;
      }
      if (s.waterDepth > 0) {
        const df = Math.max(0.56, 1.04 - Math.min(s.waterDepth, 18) * 0.028);
        r = Math.min(255, Math.round(r * df));
        g = Math.min(255, Math.round(g * df));
        b = Math.min(255, Math.round(b * df));
      } else {
        const yn = pz > 0 ? prevRowY[px] : s.y;
        const yw = px > 0 ? prevX : s.y;
        const dh = Math.max(-4.5, Math.min(4.5, (s.y - yn) * 0.72 + (s.y - yw) * 0.28));
        const shade = 1 + dh * 0.055;
        r = Math.max(0, Math.min(255, Math.round(r * shade)));
        g = Math.max(0, Math.min(255, Math.round(g * shade)));
        b = Math.max(0, Math.min(255, Math.round(b * shade)));
      }
      prevRowY[px] = s.y;
      prevX = s.y;
      const idx = (pz * 512 + px) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Generate matching 512x512 RGBA heightmap+waterDepth canvas (R=(y+128)>>8, G=(y+128)&255, B=waterDepth) for 3D Demo Mode. */
export function renderDemoRegionHeightCanvas(
  dim: MapDimension,
  rx: number,
  rz: number,
  source: MapSource = 'live',
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const img = ctx.createImageData(512, 512);
  const data = img.data;
  const x0 = rx * 512;
  const z0 = rz * 512;

  for (let pz = 0; pz < 512; pz += 1) {
    for (let px = 0; px < 512; px += 1) {
      const s = sampleDemoSurfaceBlock(dim, x0 + px, z0 + pz, source);
      const idx = (pz * 512 + px) * 4;
      if (s.blockId === 'minecraft:void_air') {
        data[idx] = 0;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
        data[idx + 3] = 0;
        continue;
      }
      const yEnc = Math.max(0, Math.min(65535, Math.round(s.y) + 128));
      data[idx] = (yEnc >> 8) & 0xff;
      data[idx + 1] = yEnc & 0xff;
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(s.waterDepth)));
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function getDemoMapBlock(
  dim: MapDimension,
  x: number,
  z: number,
  source: MapSource = 'live',
): MapBlockInfo {
  const bx = Math.floor(x);
  const bz = Math.floor(z);
  const s = sampleDemoSurfaceBlock(dim, bx, bz, source);
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return {
    found: s.blockId !== 'minecraft:void_air',
    x: bx,
    y: s.blockId === 'minecraft:void_air' ? null : s.y,
    z: bz,
    block_id: s.blockId,
    block_name: s.blockId === 'minecraft:void_air' ? 'End Void' : formatMcId(s.blockId),
    biome: s.biome,
    water_depth: s.waterDepth,
    color: `#${toHex(s.rgb[0])}${toHex(s.rgb[1])}${toHex(s.rgb[2])}`,
    chunk: [blockToChunk(bx), blockToChunk(bz)],
    region: [blockToRegion(bx), blockToRegion(bz)],
  };
}

/** Generate a hollow 3D exposed-voxel demo patch with trees, fishing hut, shore pier roof, and wildflowers. */
export function generateDemoVoxelPatch(
  dim: MapDimension,
  px: number,
  pz: number,
  source: MapSource = 'live',
): DecodedVoxelPatch {
  const x0 = px * 64;
  const z0 = pz * 64;
  const lxs: number[] = [];
  const lzs: number[] = [];
  const ys: number[] = [];
  const mats: number[] = [];
  const masks: number[] = [];
  const lights: number[] = [];
  const states: number[] = [];
  const extras: number[] = [];

  const isHutShowcase = dim === 'overworld' && px === 0 && pz === 0;
  // Clear natural grass/plants/trees inside the expanded showcase courtyard + cave cutaway
  const inHutPlot = (wx: number, wz: number) =>
    isHutShowcase && wx >= 2 && wx <= 36 && wz >= 10 && wz <= 33;

  const pushVox = (
    wx: number,
    wy: number,
    wz: number,
    mat: number,
    mask = 0x3f,
    light = 0xf0,
    state = 0,
    extra = 0,
  ) => {
    if (wx < x0 || wx >= x0 + 64 || wz < z0 || wz >= z0 + 64) return;
    lxs.push(wx - x0);
    lzs.push(wz - z0);
    ys.push(wy);
    mats.push(mat);
    masks.push(mask);
    lights.push(light);
    states.push(state);
    extras.push(extra & 0xff);
  };

  const hutBaseY = dim === 'overworld' ? 66 : 64;

  // Smooth plateau blending around the showcase meadow at (x=2..36, z=10..33) across ALL overworld patches
  // so neighboring patches (-1,0), (0,-1), (-1,-1) join seamlessly with zero vertical canyon gaps!
  const sampleTerrainCol = (wx: number, wz: number) => {
    const raw = sampleDemoSurfaceBlock(dim, wx, wz, source);
    if (dim !== 'overworld' || raw.blockId === 'minecraft:void_air') {
      return { s: raw, y: raw.y, forceMeadow: false };
    }
    const dx = wx < 2 ? 2 - wx : wx > 36 ? wx - 36 : 0;
    const dz = wz < 10 ? 10 - wz : wz > 33 ? wz - 33 : 0;
    const dist = Math.hypot(dx, dz);
    if (dist <= 0) {
      return { s: raw, y: hutBaseY, forceMeadow: true };
    }
    if (dist < 24) {
      const t = dist / 24;
      const smooth = t * t * (3 - 2 * t);
      const blendedY = Math.round(hutBaseY * (1 - smooth) + raw.y * smooth);
      return { s: raw, y: blendedY, forceMeadow: dist < 12 };
    }
    return { s: raw, y: raw.y, forceMeadow: false };
  };

  // Pre-sample 66x66 height grid so we can emit solid vertical cliff skirts with zero see-through stripes.
  const gridY = new Int16Array(66 * 66);
  const gridWater = new Uint8Array(66 * 66);
  const gridForceMeadow = new Uint8Array(66 * 66);
  const gridBlocks: ReturnType<typeof sampleDemoSurfaceBlock>[] = new Array(64 * 64);

  for (let gz = -1; gz <= 64; gz += 1) {
    const wz = z0 + gz;
    for (let gx = -1; gx <= 64; gx += 1) {
      const wx = x0 + gx;
      const idx = (gz + 1) * 66 + (gx + 1);
      const col = sampleTerrainCol(wx, wz);
      gridY[idx] = col.y;
      gridWater[idx] = col.s.waterDepth > 0 && !col.forceMeadow ? 1 : 0;
      gridForceMeadow[idx] = col.forceMeadow ? 1 : 0;
      if (gx >= 0 && gx < 64 && gz >= 0 && gz < 64) {
        gridBlocks[gz * 64 + gx] = col.s;
      }
    }
  }

  for (let lz = 0; lz < 64; lz += 1) {
    const wz = z0 + lz;
    for (let lx = 0; lx < 64; lx += 1) {
      const wx = x0 + lx;
      if (inHutPlot(wx, wz)) {
        // Skip surface floor right above the cutaway cave mouth so players can peer straight in!
        const inCaveOpening = wx >= 3 && wx <= 10 && wz >= 21 && wz <= 30;
        if (inCaveOpening) continue;

        const isPath = wx >= 16 && wx <= 18 && wz >= 13 && wz <= 20;
        const isYardFlower =
          !isPath &&
          ((wx === 12 && (wz === 20 || wz === 22 || wz === 24)) ||
            (wx === 13 && (wz === 19 || wz === 21 || wz === 23)) ||
            (wx === 22 && (wz === 21 || wz === 22 || wz === 24)) ||
            (wx === 23 && (wz === 20 || wz === 23)) ||
            (wx === 15 && wz === 17) ||
            (wx === 20 && wz === 17) ||
            (wx === 19 && wz === 18));
        pushVox(wx, hutBaseY, wz, isPath ? 4 : 1, 0x3f, 0xf0);
        // Solid dirt rim under courtyard border so cave edges & meadow edges never float
        if (wx === 2 || wx === 36 || wz === 10 || wz === 33) {
          const gi = (lz + 1) * 66 + (lx + 1);
          const minN = Math.min(gridY[gi - 1], gridY[gi + 1], gridY[gi - 66], gridY[gi + 66]);
          for (let fy = hutBaseY - 1; fy >= Math.max(minN, hutBaseY - 5); fy -= 1) {
            pushVox(wx, fy, wz, 2, 0x3f, 0xd8);
          }
        }
        if (isYardFlower) {
          // Wildflowers (70), pink_petals (174), and leaf_litter (203) with 1–2 px height variation!
          const mod = (wx + wz) % 3;
          const flowerMat = mod === 0 ? 174 : mod === 1 ? 70 : 203;
          const countVar = ((wx * 3 + wz) & 3); // 0..3 -> 1..4 petals/leaves
          pushVox(wx, hutBaseY + 1, wz, flowerMat, 0x3f, 0xf0, encodeVoxelStateByte({ variant: countVar }));
        }
        continue;
      }

      const gi = (lz + 1) * 66 + (lx + 1);
      const s = gridBlocks[lz * 64 + lx];
      const sy = gridY[gi];
      const forceMeadow = gridForceMeadow[gi] === 1;
      if (s.blockId === 'minecraft:void_air') continue;

      if (s.waterDepth > 0 && !forceMeadow) {
        const bedY = sy - Math.max(2, Math.min(10, Math.round(s.waterDepth * 0.5)));
        pushVox(wx, bedY, wz, 21, 0x3f, 0xa0);
        pushVox(wx, sy, wz, 30, 0x01, 0xf0);
        continue;
      }

      const groundMat =
        forceMeadow
          ? 1
          : dim === 'the_end'
            ? s.blockId.includes('obsidian')
              ? 32
              : 132
            : dim === 'the_nether'
              ? s.blockId.includes('nether_bricks')
                ? 123
                : s.blockId.includes('crimson')
                  ? 124
                  : 122
              : s.blockId.includes('sand')
                ? 21
                : s.blockId.includes('cobble')
                  ? 10
                  : s.blockId.includes('farmland')
                    ? 5
                    : s.blockId.includes('dirt_path')
                      ? 4
                      : s.blockId.includes('stone')
                        ? 9
                        : 1;

      const skirtMat =
        dim === 'the_end'
          ? 132
          : dim === 'the_nether'
            ? 122
            : groundMat === 21
              ? 22 // sandstone under sand
              : groundMat === 9 || groundMat === 10
                ? 9 // stone under stone/cobble
                : 2; // dirt under grass/path/farmland

      const baseLight = dim === 'the_nether' ? 0x66 : 0xf0;
      pushVox(wx, sy, wz, groundMat, 0x3f, baseLight);

      // Fill vertical cliff skirt downward to lowest adjacent column (capped at 6 blocks deep for fast mesh build).
      const minNeighborY = Math.min(
        gridWater[gi - 1] ? sy - 2 : gridY[gi - 1],
        gridWater[gi + 1] ? sy - 2 : gridY[gi + 1],
        gridWater[gi - 66] ? sy - 2 : gridY[gi - 66],
        gridWater[gi + 66] ? sy - 2 : gridY[gi + 66],
      );
      if (minNeighborY < sy - 1) {
        const stopY = Math.max(minNeighborY + 1, sy - 6);
        for (let fy = sy - 1; fy >= stopY; fy -= 1) {
          pushVox(wx, fy, wz, fy <= sy - 3 && groundMat === 1 ? 9 : skirtMat, 0x3f, dim === 'the_nether' ? 0x56 : 0xd0);
        }
      }

      if (s.blockId.includes('wheat') && !forceMeadow) {
        pushVox(wx, sy + 1, wz, 72, 0x3f, 0xf0);
      } else if (dim === 'overworld' && groundMat === 1 && hash2D(wx, wz, 4242) > 0.88) {
        const h = hash2D(wx, wz, 99);
        const floraMat = h > 0.6 ? 64 : h > 0.35 ? 70 : h > 0.15 ? 174 : 203;
        pushVox(wx, sy + 1, wz, floraMat, 0x3f, 0xf0, encodeVoxelStateByte({ variant: Math.floor(h * 4) & 3 }));
      }

      // Hollow demo birch trees every ~11 blocks in forested bands (skip near showcase courtyard)
      const nearHut = isHutShowcase && wx >= -2 && wx <= 42 && wz >= 4 && wz <= 38;
      if (
        !nearHut &&
        dim === 'overworld' &&
        groundMat === 1 &&
        Math.abs(wx % 11) === 4 &&
        Math.abs(wz % 11) === 4 &&
        hash2D(wx, wz, 771) > 0.35
      ) {
        for (let ty = 1; ty <= 4; ty += 1) {
          pushVox(wx, sy + ty, wz, 36, 0x3f, 0xb0);
        }
        for (let dz = -2; dz <= 2; dz += 1) {
          for (let dx = -2; dx <= 2; dx += 1) {
            const cx = wx + dx;
            const cz = wz + dz;
            if (cx < x0 || cx >= x0 + 64 || cz < z0 || cz >= z0 + 64) continue;
            if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
            pushVox(cx, sy + 4, cz, 54, 0x3f, 0xe0);
            if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) {
              pushVox(cx, sy + 5, cz, 54, 0x3f, 0xf0);
            }
          }
        }
      }
    }
  }

  // Hollow showcase Spruce Cabin + Porch + Workstations + Chests + Beds + Banners + Rails + Carpets + Crops + Wood Gallery + Deepslate Cave!
  if (isHutShowcase) {
    const floorY = hutBaseY + 1;
    const enc = (
      facing: 'north' | 'east' | 'south' | 'west' = 'north',
      isTopHalf = false,
      isOpen = false,
      axis: 'y' | 'x' | 'z' = 'y',
      isSpecial = false,
      attachment: 'floor' | 'wall' | 'ceiling' = 'floor',
      variant = 0,
      style = 0,
    ) =>
      encodeVoxelStateByte({ facing, isTopHalf, isOpen, axis, isSpecial, attachment, variant, style });

    // === 1. Foundation & Porch ===
    for (let x = 14; x <= 20; x += 1) {
      for (let z = 20; z <= 25; z += 1) {
        const isCorner = (x === 14 || x === 20) && (z === 20 || z === 25);
        pushVox(x, floorY, z, isCorner ? 38 : 35, 0x3f, 0xa8);
      }
    }
    for (let x = 14; x <= 20; x += 1) {
      for (let z = 18; z <= 19; z += 1) {
        if (z === 18 && x === 17) {
          pushVox(x, floorY, z, 97, 0x3f, 0xf0, enc('south'));
        } else {
          pushVox(x, floorY, z, 92, 0x3f, 0xe8, enc('north', false));
        }
      }
    }
    for (const fx of [14, 15, 16, 18, 19, 20]) {
      pushVox(fx, floorY + 1, 18, 102, 0x3f, 0xf0);
    }
    pushVox(14, floorY + 1, 19, 102, 0x3f, 0xf0);
    pushVox(20, floorY + 1, 19, 102, 0x3f, 0xf0);
    pushVox(21, floorY, 18, 103, 0x3f, 0xf0);
    pushVox(22, floorY, 18, 103, 0x3f, 0xf0);
    pushVox(22, floorY, 19, 103, 0x3f, 0xf0);

    // === 2. Cabin Walls & Proper Two-Half Spruce Door ===
    for (let x = 14; x <= 20; x += 1) {
      for (let z = 20; z <= 25; z += 1) {
        const onEdge = x === 14 || x === 20 || z === 20 || z === 25;
        if (!onEdge) continue;
        const isCorner = (x === 14 || x === 20) && (z === 20 || z === 25);
        const isDoor = z === 20 && x === 17;
        for (let wy = 1; wy <= 3; wy += 1) {
          if (isDoor && wy <= 2) {
            pushVox(x, floorY + wy, z, 105, 0x3f, 0xc8, enc('south', wy === 2, false));
            continue;
          }
          const isWin =
            wy === 2 &&
            ((z === 20 && (x === 15 || x === 19)) ||
              (z === 25 && (x === 16 || x === 18)) ||
              ((x === 14 || x === 20) && (z === 22 || z === 23)));
          pushVox(x, floorY + wy, z, isCorner ? 38 : isWin ? 81 : 39, 0x3f, isWin ? 0xf0 : 0xc0);
        }
      }
    }
    // Trapdoor shutters + awning
    pushVox(16, floorY + 2, 19, 162, 0x3f, 0xf0, enc('north', false, true));
    pushVox(18, floorY + 2, 19, 162, 0x3f, 0xf0, enc('north', false, true));
    pushVox(13, floorY + 2, 22, 162, 0x3f, 0xf0, enc('west', false, true));
    pushVox(13, floorY + 2, 23, 162, 0x3f, 0xf0, enc('west', false, true));
    pushVox(21, floorY + 2, 22, 162, 0x3f, 0xf0, enc('east', false, true));
    pushVox(21, floorY + 2, 23, 162, 0x3f, 0xf0, enc('east', false, true));
    pushVox(17, floorY + 3, 19, 162, 0x3f, 0xf0, enc('south', true, false));
    pushVox(15, floorY + 1, 22, 162, 0x3f, 0xd0, enc('north', false, false));

    // Pitched A-frame roof
    for (let z = 19; z <= 26; z += 1) {
      pushVox(13, floorY + 4, z, 97, 0x3f, 0xf0, enc('east'));
      pushVox(14, floorY + 4, z, 97, 0x7f, 0xf0, enc('west', true));
      pushVox(20, floorY + 4, z, 97, 0x7f, 0xf0, enc('east', true));
      pushVox(21, floorY + 4, z, 97, 0x3f, 0xf0, enc('west'));
      pushVox(14, floorY + 5, z, 97, 0x3f, 0xf0, enc('east'));
      pushVox(15, floorY + 5, z, 39, 0x3f, 0xf0);
      pushVox(19, floorY + 5, z, 39, 0x3f, 0xf0);
      pushVox(20, floorY + 5, z, 97, 0x3f, 0xf0, enc('west'));
      pushVox(15, floorY + 6, z, 97, 0x3f, 0xf0, enc('east'));
      pushVox(16, floorY + 6, z, 97, 0x3f, 0xf0, enc('east'));
      pushVox(18, floorY + 6, z, 97, 0x3f, 0xf0, enc('west'));
      pushVox(19, floorY + 6, z, 97, 0x3f, 0xf0, enc('west'));
      pushVox(17, floorY + 7, z, 92, 0x3f, 0xf0, enc('north', false));
      if (z === 20 || z === 25) {
        pushVox(16, floorY + 5, z, 39, 0x3f, 0xd8);
        pushVox(17, floorY + 5, z, 39, 0x3f, 0xd8);
        pushVox(18, floorY + 5, z, 39, 0x3f, 0xd8);
        pushVox(17, floorY + 6, z, 39, 0x3f, 0xd8);
      }
    }
    // Hanging lantern inside cabin (isSpecial=true) + standing porch lantern + slanted wall torches!
    pushVox(17, floorY + 3, 23, 86, 0x3f, 0x4f, enc('north', false, false, 'y', true));
    pushVox(16, floorY + 2, 18, 86, 0x3f, 0x6f);
    pushVox(15, floorY + 2, 19, 196, 0x3f, 0x4f, enc('north')); // wall torch mounted on cabin front wall facing north
    pushVox(19, floorY + 2, 19, 196, 0x3f, 0x4f, enc('north'));

    // === 3. Outdoor Workshop Row (single-face Furnace, Smoker, Blast Furnace, Crafting Table, Barrel, 3 Chests) ===
    pushVox(23, floorY, 15, 83, 0x3f, 0xf0, enc('north')); // furnace facing north (ONLY 1 front face!)
    pushVox(24, floorY, 15, 183, 0x3f, 0xf0, enc('north')); // smoker
    pushVox(25, floorY, 15, 184, 0x3f, 0xf0, enc('north')); // blast_furnace
    pushVox(26, floorY, 15, 82, 0x3f, 0xf0, enc('north')); // crafting_table
    pushVox(27, floorY, 15, 84, 0x3f, 0xf0); // barrel (distinct from chest!)
    pushVox(28, floorY, 15, 159, 0x3f, 0xf0, enc('north')); // real 3D chest
    pushVox(29, floorY, 15, 185, 0x3f, 0xf0, enc('north')); // trapped chest
    pushVox(30, floorY, 15, 186, 0x3f, 0xf0, enc('north')); // ender chest
    pushVox(26, floorY + 1, 15, 85, 0x3f, 0x4f); // standing torch on crafting table
    pushVox(27, floorY + 1, 15, 197, 0x3f, 0x4f); // soul torch on barrel
    pushVox(28, floorY + 1, 15, 199, 0x3f, 0x4f); // redstone torch on chest

    // Extra workstations + campfire + lever + buttons
    pushVox(23, floorY, 17, 190, 0x3f, 0xf0, enc('north')); // smithing_table
    pushVox(24, floorY, 17, 191, 0x3f, 0xf0, enc('north')); // cartography_table
    pushVox(25, floorY, 17, 192, 0x3f, 0xf0, enc('north')); // fletching_table
    pushVox(26, floorY, 17, 189, 0x3f, 0xf0, enc('north')); // loom
    pushVox(27, floorY, 17, 187, 0x3f, 0xf0, enc('north')); // chiseled_bookshelf
    pushVox(28, floorY, 17, 194, 0x3f, 0xf0, enc('north')); // composter
    pushVox(29, floorY, 17, 87, 0x3f, 0x4f); // campfire
    pushVox(30, floorY, 17, 220, 0x3f, 0x4f); // soul_campfire
    pushVox(25, floorY + 1, 17, 202, 0x3f, 0xf0, enc('south', false, true, 'y', false, 'floor')); // powered lever

    // === 4. All 16 Carpets (4x4 rug at x=23..26, z=20..23) ===
    for (let idx = 0; idx < 16; idx += 1) {
      pushVox(23 + (idx & 3), floorY, 20 + (idx >> 2), 288 + idx, 0x3f, 0xf0);
    }

    // === 5. Colored Beds (head + foot pairs, red/cyan/yellow/purple) ===
    const demoBeds = [
      { x: 28, mat: 304 + 14 }, // red
      { x: 30, mat: 304 + 9 },  // cyan
      { x: 32, mat: 304 + 4 },  // yellow
      { x: 34, mat: 304 + 10 }, // purple
    ];
    for (const db of demoBeds) {
      pushVox(db.x, floorY, 21, db.mat, 0x3f, 0xf0, enc('north', false, false, 'y', true));  // head with pillow
      pushVox(db.x, floorY, 22, db.mat, 0x3f, 0xf0, enc('north', false, false, 'y', false)); // foot
    }

    // === 6. Patterned Standing Banners (cross, border, diamond, creeper) ===
    pushVox(23, floorY, 25, 320 + 14, 0x3f, 0xf0, enc('north', false, false, 'y', false, 'floor', 0, 7), 0);  // red + white cross
    pushVox(25, floorY, 25, 320 + 11, 0x3f, 0xf0, enc('north', false, false, 'y', false, 'floor', 0, 8), 4);  // blue + yellow border
    pushVox(27, floorY, 25, 320 + 9, 0x3f, 0xf0, enc('north', false, false, 'y', false, 'floor', 0, 10), 0);  // cyan + white diamond
    pushVox(29, floorY, 25, 320 + 5, 0x3f, 0xf0, enc('north', false, false, 'y', false, 'floor', 0, 14), 15); // lime + black creeper

    // === 7. Wood Gallery Row (all 10 wood doors, trapdoors, fences, gates, shelves, buttons at z=11..12) ===
    const trapdoorIds = [163, 162, 164, 221, 222, 223, 224, 225, 226, 227, 228];
    const doorIds = [104, 105, 229, 230, 231, 232, 233, 234, 235, 236, 237];
    const fenceIds = [101, 102, 168, 167, 238, 239, 240, 241, 242, 243];
    const gateIds = [244, 245, 246, 247, 248, 249, 250, 251, 252, 253];
    const shelfIds = [278, 279, 280, 281, 282, 283, 284, 285, 286, 287];
    const buttonIds = [266, 267, 268, 269, 270, 271, 272, 273, 274, 275, 276, 277];
    for (let i = 0; i < trapdoorIds.length; i += 1) {
      pushVox(22 + i, floorY, 12, trapdoorIds[i], 0x3f, 0xf0, enc('south', false, true)); // open vertical showcase
    }
    for (let i = 0; i < doorIds.length; i += 1) {
      pushVox(22 + i, floorY, 10, doorIds[i], 0x3f, 0xf0, enc('south', false, false));
      pushVox(22 + i, floorY + 1, 10, doorIds[i], 0x3f, 0xf0, enc('south', true, false));
    }
    for (let i = 0; i < fenceIds.length; i += 1) {
      pushVox(22 + i, floorY, 27, fenceIds[i], 0x3f, 0xf0);
      pushVox(22 + i, floorY, 28, gateIds[i], 0x3f, 0xf0, enc('south', false, i % 3 === 0));
      pushVox(22 + i, floorY, 29, shelfIds[i], 0x3f, 0xf0, enc('north'));
    }
    for (let i = 0; i < buttonIds.length; i += 1) {
      pushVox(22 + i, floorY, 30, buttonIds[i], 0x3f, 0xf0, enc('north', false, false, 'y', false, 'floor'));
    }

    // === 8. Rails Track (normal, powered, detector, activator along z=13) ===
    const railSeq = [204, 205, 206, 207, 204, 205, 204, 206];
    for (let i = 0; i < railSeq.length; i += 1) {
      pushVox(12 + i, floorY, 13, railSeq[i], 0x3f, 0xf0, enc('north', false, false, 'x'));
    }

    // === 9. Crop Plot ('#' hash crops: wheat, carrots, potatoes, beetroots) ===
    const cropMats = [72, 73, 74, 208];
    for (let i = 0; i < 4; i += 1) {
      for (let k = 0; k < 4; k += 1) {
        pushVox(13 + i, hutBaseY, 27 + k, 5, 0x3f, 0xf0);
        pushVox(13 + i, floorY, 27 + k, cropMats[i], 0x3f, 0xf0);
      }
    }

    // === 10. Cutaway Deepslate Ore Cave Grotto (x=3..10, z=21..30) ===
    const caveFloorY = hutBaseY - 4;
    const caveCeilY = hutBaseY + 2;
    const deepOres = [175, 176, 177, 178, 179, 180, 181, 182];
    for (let x = 3; x <= 10; x += 1) {
      for (let z = 21; z <= 30; z += 1) {
        // Cave floor (deepslate)
        pushVox(x, caveFloorY, z, 13, 0x3f, 0x5d);
        // Back/west/east walls with ALL 8 deepslate ores clearly embedded!
        const isBack = z === 30;
        const isWest = x === 3;
        const isEast = x === 10;
        if (isBack || isWest || isEast) {
          for (let y = caveFloorY + 1; y <= caveCeilY; y += 1) {
            let blockMat = 13; // deepslate
            if (isBack && y === caveFloorY + 2) {
              blockMat = deepOres[(x - 3) % deepOres.length];
            } else if (isBack && y === caveFloorY + 3) {
              blockMat = deepOres[(x - 3 + 4) % deepOres.length];
            } else if (isWest && y === caveFloorY + 2) {
              blockMat = deepOres[(z - 21) % deepOres.length];
            }
            pushVox(x, y, z, blockMat, 0x3f, 0x5d);
          }
        }
        // Partial cave ceiling overhang on south half so undersides (-Y) can be inspected from below!
        if (z >= 25 && z <= 30 && x >= 3 && x <= 10) {
          const ceilOre = (z === 27 && x >= 4 && x <= 9) ? deepOres[(x - 4) % deepOres.length] : 13;
          pushVox(x, caveCeilY, z, ceilOre, 0x3f, 0x5d);
          pushVox(x, caveCeilY + 1, z, 1, 0x3f, 0xf0); // grass cap above cave roof
        }
      }
    }
    // Slanted 3D wall torches + soul wall torch + redstone wall torch + hanging soul lantern inside cave!
    pushVox(4, caveFloorY + 3, 29, 196, 0x3f, 0x2f, enc('north')); // mounted on back wall z=30 leaning -Z
    pushVox(7, caveFloorY + 3, 29, 198, 0x3f, 0x2f, enc('north')); // soul wall torch
    pushVox(9, caveFloorY + 3, 29, 200, 0x3f, 0x2f, enc('north')); // redstone wall torch
    pushVox(4, caveFloorY + 3, 24, 196, 0x3f, 0x2f, enc('east'));  // mounted on west wall x=3 leaning +X
    pushVox(6, caveCeilY - 1, 27, 201, 0x3f, 0x2f, enc('north', false, false, 'y', true)); // hanging soul lantern
    pushVox(8, caveCeilY - 1, 27, 86, 0x3f, 0x2f, enc('north', false, false, 'y', true));  // hanging warm lantern
    pushVox(5, caveFloorY + 1, 23, 85, 0x3f, 0x2f); // standing torch on cave floor
  }

  return {
    px,
    pz,
    count: lxs.length,
    lx: Uint8Array.from(lxs),
    lz: Uint8Array.from(lzs),
    y: Int16Array.from(ys),
    mat: Uint16Array.from(mats),
    mask: Uint8Array.from(masks),
    light: Uint8Array.from(lights),
    state: Uint16Array.from(states),
    extra: Uint8Array.from(extras),
  };
}
