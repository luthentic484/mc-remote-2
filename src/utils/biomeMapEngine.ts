/**
 * Fast client-side seeded biome & coastline outline generator for MC 26.3 minimap.
 * Deterministic per world seed via SplitMix64 hashing (zero external requests, <8ms render).
 */

export type MapDimension = 'overworld' | 'the_nether' | 'the_end';

export interface BiomeDef {
  id: number;
  name: string;
  rgb: [number, number, number];
}

export interface BiomeSample {
  id: number;
  name: string;
  rgb: [number, number, number];
  isBoundaryGroup: number; // 0 = water/void/lava, 1 = shore/special, 2 = land/island
}

export interface SeedNoiseOffsets {
  ox1: number;
  oz1: number;
  ox2: number;
  oz2: number;
  ox3: number;
  oz3: number;
  ox4: number;
  oz4: number;
  sCont: number;
  sTemp: number;
  sHum: number;
  sRiv: number;
}

const BIOME_TABLE: Record<number, BiomeDef> = {
  // Overworld biomes
  0: { id: 0, name: 'Deep Ocean', rgb: [24, 58, 120] },
  1: { id: 1, name: 'Ocean', rgb: [38, 86, 162] },
  2: { id: 2, name: 'Warm Ocean Coast', rgb: [52, 124, 184] },
  3: { id: 3, name: 'River', rgb: [49, 114, 188] },
  4: { id: 4, name: 'Beach', rgb: [232, 212, 146] },
  5: { id: 5, name: 'Plains', rgb: [142, 186, 94] },
  6: { id: 6, name: 'Forest', rgb: [82, 148, 66] },
  7: { id: 7, name: 'Dark Forest', rgb: [54, 96, 46] },
  8: { id: 8, name: 'Birch Forest', rgb: [122, 174, 92] },
  9: { id: 9, name: 'Swamp', rgb: [92, 120, 74] },
  10: { id: 10, name: 'Jungle', rgb: [64, 152, 52] },
  11: { id: 11, name: 'Desert', rgb: [234, 206, 132] },
  12: { id: 12, name: 'Savanna', rgb: [182, 178, 88] },
  13: { id: 13, name: 'Badlands', rgb: [204, 114, 72] },
  14: { id: 14, name: 'Taiga', rgb: [72, 126, 88] },
  15: { id: 15, name: 'Snowy Plains', rgb: [226, 236, 240] },
  16: { id: 16, name: 'Snowy Peaks', rgb: [184, 198, 208] },
  17: { id: 17, name: 'Stony Peaks', rgb: [134, 140, 144] },
  // Nether biomes
  20: { id: 20, name: 'Lava Sea', rgb: [214, 86, 32] },
  21: { id: 21, name: 'Nether Wastes', rgb: [126, 54, 48] },
  22: { id: 22, name: 'Crimson Forest', rgb: [158, 38, 52] },
  23: { id: 23, name: 'Warped Forest', rgb: [38, 134, 124] },
  24: { id: 24, name: 'Soul Sand Valley', rgb: [88, 72, 64] },
  25: { id: 25, name: 'Basalt Deltas', rgb: [74, 76, 88] },
  // End biomes
  30: { id: 30, name: 'The End Void', rgb: [16, 12, 24] },
  31: { id: 31, name: 'Main End Island', rgb: [220, 214, 158] },
  32: { id: 32, name: 'End Highlands', rgb: [212, 204, 142] },
  33: { id: 33, name: 'End Barrens', rgb: [158, 152, 108] },
};

function splitMix64(x: bigint): bigint {
  let z = BigInt.asUintN(64, x + 0x9e3779b97f4a7c15n);
  z = BigInt.asUintN(64, (z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n);
  z = BigInt.asUintN(64, (z ^ (z >> 27n)) * 0x94d049bb133111ebn);
  return BigInt.asUintN(64, z ^ (z >> 31n));
}

export function parseWorldSeed(rawSeed?: string | null): bigint {
  const s = String(rawSeed ?? '').trim();
  if (/^-?\d+$/.test(s)) {
    try {
      return BigInt(s);
    } catch {
      return 0n;
    }
  }
  return 0n;
}

export function deriveSeedOffsets(rawSeed?: string | null): SeedNoiseOffsets {
  let cur = splitMix64(parseWorldSeed(rawSeed));
  const nextCoord = () => {
    cur = splitMix64(cur);
    return (Number(cur & 0xfffffn) / 1048576) * 4096 - 2048;
  };
  const nextSalt = () => {
    cur = splitMix64(cur);
    return Number(cur & 0xffffffffn) >>> 0;
  };
  return {
    ox1: nextCoord(),
    oz1: nextCoord(),
    ox2: nextCoord(),
    oz2: nextCoord(),
    ox3: nextCoord(),
    oz3: nextCoord(),
    ox4: nextCoord(),
    oz4: nextCoord(),
    sCont: nextSalt(),
    sTemp: nextSalt(),
    sHum: nextSalt(),
    sRiv: nextSalt(),
  };
}

function hash2D(ix: number, iz: number, seed32: number): number {
  let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + seed32) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

function valueNoise2D(x: number, z: number, seed32: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz, seed32);
  const b = hash2D(ix + 1, iz, seed32);
  const c = hash2D(ix, iz + 1, seed32);
  const d = hash2D(ix + 1, iz + 1, seed32);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm2(x: number, z: number, seed32: number): number {
  return (
    valueNoise2D(x, z, seed32) * 0.68 +
    valueNoise2D(x * 2.07 + 19.3, z * 2.07 - 11.7, seed32 ^ 0x517cc1b7) * 0.32
  );
}

export function normalizeMapDimension(raw?: string | null): MapDimension {
  const clean = String(raw || 'overworld').replace(/^minecraft:/, '').toLowerCase();
  if (clean === 'the_nether' || clean === 'nether') return 'the_nether';
  if (clean === 'the_end' || clean === 'end') return 'the_end';
  return 'overworld';
}

function classifyBiomeFast(
  x: number,
  z: number,
  dim: MapDimension,
  offs: SeedNoiseOffsets,
): { id: number; group: number } {
  if (dim === 'the_end') {
    const dist = Math.hypot(x, z);
    if (dist < 145) return { id: 31, group: 2 };
    if (dist < 920) return { id: 30, group: 0 };
    const n = fbm2((x + offs.ox1) / 360, (z + offs.oz1) / 360, offs.sCont);
    if (n > 0.56) return { id: 32, group: 2 };
    if (n > 0.45) return { id: 33, group: 2 };
    return { id: 30, group: 0 };
  }

  if (dim === 'the_nether') {
    const nLava = fbm2((x + offs.ox1) / 340, (z + offs.oz1) / 340, offs.sCont);
    if (nLava < 0.32) return { id: 20, group: 0 };
    const t = fbm2((x + offs.ox2) / 480, (z + offs.oz2) / 480, offs.sTemp);
    const h = fbm2((x + offs.ox3) / 460, (z + offs.oz3) / 460, offs.sHum);
    if (t > 0.64 && h > 0.52) return { id: 22, group: 2 };
    if (t < 0.38 && h > 0.54) return { id: 23, group: 2 };
    if (t < 0.42 && h <= 0.45) return { id: 24, group: 2 };
    if (h < 0.35 && t >= 0.42) return { id: 25, group: 2 };
    return { id: 21, group: 2 };
  }

  // Overworld
  const cont = fbm2((x + offs.ox1) / 1350, (z + offs.oz1) / 1350, offs.sCont);
  const temp = fbm2((x + offs.ox2) / 980, (z + offs.oz2) / 980, offs.sTemp);
  const hum = fbm2((x + offs.ox3) / 920, (z + offs.oz3) / 920, offs.sHum);

  if (cont < 0.33) return { id: 0, group: 0 };
  if (cont < 0.415) return { id: temp > 0.64 ? 2 : 1, group: 0 };

  const rivRaw = Math.abs(fbm2((x + offs.ox4) / 520, (z + offs.oz4) / 520, offs.sRiv) - 0.5);
  if (rivRaw < 0.017 && cont < 0.72) return { id: 3, group: 1 };

  if (cont < 0.445) return { id: 4, group: 1 };

  if (cont > 0.75) {
    return { id: temp < 0.42 ? 16 : 17, group: 2 };
  }

  if (temp < 0.31) {
    return { id: hum > 0.54 ? 14 : 15, group: 2 };
  }
  if (temp > 0.69) {
    if (hum < 0.36) return { id: 13, group: 2 };
    if (hum < 0.56) return { id: 11, group: 2 };
    return { id: 12, group: 2 };
  }
  if (hum > 0.68 && temp > 0.5) return { id: 10, group: 2 };
  if (hum > 0.58 && temp < 0.48) return { id: 7, group: 2 };
  if (hum > 0.6 && cont < 0.51) return { id: 9, group: 2 };
  if (hum > 0.52) return { id: temp > 0.52 ? 6 : 8, group: 2 };
  return { id: 5, group: 2 };
}

function getBiomeDef(id: number): BiomeDef {
  return BIOME_TABLE[id] ?? BIOME_TABLE[5];
}

export function sampleBiomeAt(
  rawSeed: string | undefined | null,
  dimension: string,
  x: number,
  z: number,
): BiomeSample {
  const offs = deriveSeedOffsets(rawSeed);
  const dim = normalizeMapDimension(dimension);
  const res = classifyBiomeFast(x, z, dim, offs);
  const def = getBiomeDef(res.id);
  return {
    id: def.id,
    name: def.name,
    rgb: def.rgb,
    isBoundaryGroup: res.group,
  };
}

/**
 * Renders crisp biome fills & coastline/biome border outlines into RGBA bytes.
 * Tests can assert pixel values directly without DOM `ImageData` globals.
 */
export function buildBiomeOutlinePixels(
  gridW: number,
  gridH: number,
  centerX: number,
  centerZ: number,
  halfSpanBlocks: number,
  dim: MapDimension,
  offs: SeedNoiseOffsets,
): Uint8ClampedArray {
  const len = gridW * gridH;
  const ids = new Uint8Array(len);
  const groups = new Uint8Array(len);
  const blocksPerCol = (halfSpanBlocks * 2) / gridW;
  const halfSpanZ = halfSpanBlocks * (gridH / gridW);
  const startX = centerX - halfSpanBlocks;
  const startZ = centerZ - halfSpanZ;

  for (let row = 0; row < gridH; row++) {
    const wz = startZ + (row + 0.5) * blocksPerCol;
    const rowOff = row * gridW;
    for (let col = 0; col < gridW; col++) {
      const wx = startX + (col + 0.5) * blocksPerCol;
      const cls = classifyBiomeFast(wx, wz, dim, offs);
      ids[rowOff + col] = cls.id;
      groups[rowOff + col] = cls.group;
    }
  }

  const pixels = new Uint8ClampedArray(len * 4);
  for (let row = 0; row < gridH; row++) {
    const rowOff = row * gridW;
    for (let col = 0; col < gridW; col++) {
      const idx = rowOff + col;
      const id = ids[idx];
      const grp = groups[idx];
      const def = getBiomeDef(id);
      let [r, g, b] = def.rgb;

      const diffGroup =
        (col + 1 < gridW && groups[idx + 1] !== grp) ||
        (row + 1 < gridH && groups[idx + gridW] !== grp);
      const diffBiome =
        diffGroup ||
        (col + 1 < gridW && ids[idx + 1] !== id) ||
        (row + 1 < gridH && ids[idx + gridW] !== id);

      if (diffGroup) {
        r = Math.max(0, r - 44);
        g = Math.max(0, g - 44);
        b = Math.max(0, b - 44);
      } else if (diffBiome) {
        r = Math.max(0, r - 22);
        g = Math.max(0, g - 22);
        b = Math.max(0, b - 22);
      }

      const p = idx * 4;
      pixels[p] = r;
      pixels[p + 1] = g;
      pixels[p + 2] = b;
      pixels[p + 3] = 255;
    }
  }

  return pixels;
}
