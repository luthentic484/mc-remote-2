import type { MapBlockInfo, MapSource } from '../types/server';
import { blockToChunk, blockToRegion, formatMcId, type MapDimension } from './playerFormat';
import type { DecodedVoxelPatch } from './voxelMaterials';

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

  const isHutShowcase = dim === 'overworld' && px === 0 && pz === 0;
  // Clear natural grass/plants/trees inside the showcase plot so the hut & yard read cleanly
  const inHutPlot = (wx: number, wz: number) =>
    isHutShowcase && wx >= 11 && wx <= 24 && wz >= 16 && wz <= 29;

  const pushVox = (
    wx: number,
    wy: number,
    wz: number,
    mat: number,
    mask = 0x3f,
    light = 0xf0,
    state = 0,
  ) => {
    if (wx < x0 || wx >= x0 + 64 || wz < z0 || wz >= z0 + 64) return;
    lxs.push(wx - x0);
    lzs.push(wz - z0);
    ys.push(wy);
    mats.push(mat);
    masks.push(mask);
    lights.push(light);
    states.push(state);
  };

  let hutBaseY = 64;
  if (isHutShowcase) {
    const centerSample = sampleDemoSurfaceBlock(dim, 17, 22, source);
    hutBaseY = Math.max(63, Math.min(72, centerSample.y));
  }

  for (let lz = 0; lz < 64; lz += 1) {
    const wz = z0 + lz;
    for (let lx = 0; lx < 64; lx += 1) {
      const wx = x0 + lx;
      if (inHutPlot(wx, wz)) {
        // Level yard pad around the showcase hut (grass + cobble stepping path)
        const isPath = wx >= 16 && wx <= 18 && wz >= 16 && wz <= 20;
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
        if (isYardFlower) {
          // Alternate wildflowers (70) and pink_petals (174) — both flat 2D floor mats!
          const flowerMat = (wx + wz) % 3 === 0 ? 174 : 70;
          pushVox(wx, hutBaseY + 1, wz, flowerMat, 0x3f, 0xf0);
        }
        continue;
      }

      const s = sampleDemoSurfaceBlock(dim, wx, wz, source);
      if (s.blockId === 'minecraft:void_air') continue;

      if (s.waterDepth > 0) {
        const bedY = s.y - Math.max(2, Math.min(10, Math.round(s.waterDepth * 0.5)));
        pushVox(wx, bedY, wz, 21, 0x3f, 0xa0); // sand seabed visible beneath water
        pushVox(wx, s.y, wz, 30, 0x01, 0xf0); // water surface top
        continue;
      }

      const groundMat =
        dim === 'the_end'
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

      const baseLight = dim === 'the_nether' ? 0x66 : 0xf0;
      pushVox(wx, s.y, wz, groundMat, 0x3f, baseLight);

      if (s.blockId.includes('wheat')) {
        pushVox(wx, s.y + 1, wz, 72, 0x3f, 0xf0);
      } else if (dim === 'overworld' && groundMat === 1 && hash2D(wx, wz, 4242) > 0.88) {
        pushVox(wx, s.y + 1, wz, hash2D(wx, wz, 99) > 0.45 ? 64 : 70, 0x3f, 0xf0);
      }

      // Hollow demo birch trees every ~11 blocks in forested bands (skip near hut yard)
      const nearHut = isHutShowcase && wx >= 8 && wx <= 27 && wz >= 13 && wz <= 32;
      if (
        !nearHut &&
        dim === 'overworld' &&
        groundMat === 1 &&
        Math.abs(wx % 11) === 4 &&
        Math.abs(wz % 11) === 4 &&
        hash2D(wx, wz, 771) > 0.35
      ) {
        for (let ty = 1; ty <= 4; ty += 1) {
          pushVox(wx, s.y + ty, wz, 36, 0x3f, 0xb0); // hollow birch trunk!
        }
        for (let dz = -2; dz <= 2; dz += 1) {
          for (let dx = -2; dx <= 2; dx += 1) {
            const cx = wx + dx;
            const cz = wz + dz;
            if (cx < x0 || cx >= x0 + 64 || cz < z0 || cz >= z0 + 64) continue;
            if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
            pushVox(cx, s.y + 4, cz, 54, 0x3f, 0xe0);
            if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) {
              pushVox(cx, s.y + 5, cz, 54, 0x3f, 0xf0);
            }
          }
        }
      }
    }
  }

  // Hollow showcase Spruce Cabin + Porch + Connecting Fences + Trapdoors + Pitched Stair Roof
  if (isHutShowcase) {
    const floorY = hutBaseY + 1;
    // Encoding helper: facing(0=N,1=E,2=S,3=W) | topHalf(4) | open(8)
    const enc = (facing: 0 | 1 | 2 | 3, top = false, open = false) =>
      facing | (top ? 4 : 0) | (open ? 8 : 0);

    // Foundation planks & cobble border under cabin (x=14..20, z=20..25)
    for (let x = 14; x <= 20; x += 1) {
      for (let z = 20; z <= 25; z += 1) {
        const isCorner = (x === 14 || x === 20) && (z === 20 || z === 25);
        pushVox(x, floorY, z, isCorner ? 38 : 35, 0x3f, 0xa8);
      }
    }
    // Front porch deck made of bottom spruce slabs (x=14..20, z=18..19) + stairs entry
    for (let x = 14; x <= 20; x += 1) {
      for (let z = 18; z <= 19; z += 1) {
        if (z === 18 && x === 17) {
          pushVox(x, floorY, z, 97, 0x3f, 0xf0, enc(2)); // entry spruce stair rising south toward door
        } else {
          pushVox(x, floorY, z, 92, 0x3f, 0xe8, enc(0, false)); // spruce slab bottom
        }
      }
    }
    // Connecting spruce fences wrapping the front porch & connecting into corner logs
    for (const fx of [14, 15, 16, 18, 19, 20]) {
      pushVox(fx, floorY + 1, 18, 102, 0x3f, 0xf0); // front railing
    }
    pushVox(14, floorY + 1, 19, 102, 0x3f, 0xf0); // west return fence
    pushVox(20, floorY + 1, 19, 102, 0x3f, 0xf0); // east return fence
    // Cobblestone garden wall flanking the path east side
    pushVox(21, floorY, 18, 103, 0x3f, 0xf0);
    pushVox(22, floorY, 18, 103, 0x3f, 0xf0);
    pushVox(22, floorY, 19, 103, 0x3f, 0xf0);

    // Walls (spruce logs on corners, oak planks on sides, glass windows, spruce door)
    for (let x = 14; x <= 20; x += 1) {
      for (let z = 20; z <= 25; z += 1) {
        const onEdge = x === 14 || x === 20 || z === 20 || z === 25;
        if (!onEdge) continue;
        const isCorner = (x === 14 || x === 20) && (z === 20 || z === 25);
        const isDoor = z === 20 && x === 17;
        for (let wy = 1; wy <= 3; wy += 1) {
          if (isDoor && wy <= 2) {
            pushVox(x, floorY + wy, z, 105, 0x3f, 0xc8, enc(2, false, false)); // spruce door closed
            continue;
          }
          const isWin =
            wy === 2 &&
            ((z === 20 && (x === 15 || x === 19)) ||
              (z === 25 && (x === 16 || x === 18)) ||
              ((x === 14 || x === 20) && (z === 22 || z === 23)));
          pushVox(
            x,
            floorY + wy,
            z,
            isCorner ? 38 : isWin ? 81 : 39,
            0x3f,
            isWin ? 0xf0 : 0xc0,
          );
        }
      }
    }
    // Spruce trapdoor shutters open flush against exterior walls next to windows!
    pushVox(16, floorY + 2, 19, 162, 0x3f, 0xf0, enc(0, false, true)); // north-facing open shutter beside window
    pushVox(18, floorY + 2, 19, 162, 0x3f, 0xf0, enc(0, false, true));
    pushVox(13, floorY + 2, 22, 162, 0x3f, 0xf0, enc(3, false, true)); // west wall open shutter
    pushVox(13, floorY + 2, 23, 162, 0x3f, 0xf0, enc(3, false, true));
    pushVox(21, floorY + 2, 22, 162, 0x3f, 0xf0, enc(1, false, true)); // east wall open shutter
    pushVox(21, floorY + 2, 23, 162, 0x3f, 0xf0, enc(1, false, true));
    // Closed top spruce trapdoor awning over the doorway
    pushVox(17, floorY + 3, 19, 162, 0x3f, 0xf0, enc(2, true, false));
    // Closed bottom spruce trapdoor deck mat beside lantern post
    pushVox(15, floorY + 1, 22, 162, 0x3f, 0xd0, enc(0, false, false));

    // Pitched A-frame roof using oriented spruce stairs + inverted overhang stairs + slab ridge
    for (let z = 19; z <= 26; z += 1) {
      // Layer 0 (eaves at y = floorY + 4): west faces East(1), east faces West(3)
      pushVox(13, floorY + 4, z, 97, 0x3f, 0xf0, enc(1));
      pushVox(14, floorY + 4, z, 97, 0x7f, 0xf0, enc(3, true)); // upside-down soffit stair
      pushVox(20, floorY + 4, z, 97, 0x7f, 0xf0, enc(1, true)); // upside-down soffit stair
      pushVox(21, floorY + 4, z, 97, 0x3f, 0xf0, enc(3));
      // Layer 1 (y = floorY + 5)
      pushVox(14, floorY + 5, z, 97, 0x3f, 0xf0, enc(1));
      pushVox(15, floorY + 5, z, 39, 0x3f, 0xf0);
      pushVox(19, floorY + 5, z, 39, 0x3f, 0xf0);
      pushVox(20, floorY + 5, z, 97, 0x3f, 0xf0, enc(3));
      // Layer 2 (y = floorY + 6)
      pushVox(15, floorY + 6, z, 97, 0x3f, 0xf0, enc(1));
      pushVox(16, floorY + 6, z, 97, 0x3f, 0xf0, enc(1));
      pushVox(18, floorY + 6, z, 97, 0x3f, 0xf0, enc(3));
      pushVox(19, floorY + 6, z, 97, 0x3f, 0xf0, enc(3));
      // Ridge cap (spruce bottom slab at y = floorY + 7)
      pushVox(17, floorY + 7, z, 92, 0x3f, 0xf0, enc(0, false));
      // Gable infill triangles on front/back walls
      if (z === 20 || z === 25) {
        pushVox(16, floorY + 5, z, 39, 0x3f, 0xd8);
        pushVox(17, floorY + 5, z, 39, 0x3f, 0xd8);
        pushVox(18, floorY + 5, z, 39, 0x3f, 0xd8);
        pushVox(17, floorY + 6, z, 39, 0x3f, 0xd8);
      }
    }
    // Warm hanging lantern inside hut + porch lantern on fence post!
    pushVox(17, floorY + 3, 23, 86, 0x3f, 0x4f);
    pushVox(16, floorY + 2, 18, 86, 0x3f, 0x6f);
  }

  return {
    px,
    pz,
    count: lxs.length,
    lx: Uint8Array.from(lxs),
    lz: Uint8Array.from(lzs),
    y: Int16Array.from(ys),
    mat: Uint8Array.from(mats),
    mask: Uint8Array.from(masks),
    light: Uint8Array.from(lights),
    state: Uint8Array.from(states),
  };
}
