/** Coordinate & tile viewport utilities for the real Anvil .mca World Map. */

export type MapDimension = 'overworld' | 'the_nether' | 'the_end';

export function normalizeMapDimension(raw?: string | null): MapDimension {
  const clean = String(raw || 'overworld').replace(/^minecraft:/, '').toLowerCase();
  if (clean === 'the_nether' || clean === 'nether') return 'the_nether';
  if (clean === 'the_end' || clean === 'end') return 'the_end';
  return 'overworld';
}

export interface RegionCoord {
  rx: number;
  rz: number;
}

/**
 * Returns intersecting `(rx, rz)` region coordinates within current viewport,
 * ordered nearest-to-center first so the focused area loads first.
 */
export function getVisibleRegions(
  centerX: number,
  centerZ: number,
  halfSpanX: number,
  halfSpanZ: number,
  knownRegions?: [number, number][],
): RegionCoord[] {
  const minRx = Math.floor((centerX - halfSpanX) / 512);
  const maxRx = Math.floor((centerX + halfSpanX) / 512);
  const minRz = Math.floor((centerZ - halfSpanZ) / 512);
  const maxRz = Math.floor((centerZ + halfSpanZ) / 512);

  let knownSet: Set<string> | null = null;
  if (Array.isArray(knownRegions) && knownRegions.length > 0) {
    knownSet = new Set(knownRegions.map(([rx, rz]) => `${rx},${rz}`));
  }

  const cRx = Math.floor(centerX / 512);
  const cRz = Math.floor(centerZ / 512);
  const res: { rx: number; rz: number; dist: number }[] = [];

  for (let rz = minRz; rz <= maxRz; rz++) {
    for (let rx = minRx; rx <= maxRx; rx++) {
      if (knownSet && !knownSet.has(`${rx},${rz}`)) continue;
      res.push({
        rx,
        rz,
        dist: (rx - cRx) * (rx - cRx) + (rz - cRz) * (rz - cRz),
      });
    }
  }
  res.sort((a, b) => a.dist - b.dist);
  return res.slice(0, 64).map(({ rx, rz }) => ({ rx, rz }));
}

/** Returns a human-friendly Minecraft distance bar size (chunks / blocks / km) fitting ~70-130px. */
export function pickMapScaleBar(
  canvasWidthPx: number,
  halfSpanBlocks: number,
): { blocks: number; px: number; label: string } {
  const pxPerBlock = canvasWidthPx / (halfSpanBlocks * 2);
  const targetBlocks = 100 / Math.max(0.01, pxPerBlock);
  const niceSteps = [8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096];
  let best = niceSteps[0];
  let bestErr = Math.abs(best - targetBlocks);
  for (const s of niceSteps) {
    const err = Math.abs(s - targetBlocks);
    if (err < bestErr) {
      best = s;
      bestErr = err;
    }
  }
  const label =
    best === 16
      ? '16b (1 chunk)'
      : best === 512
        ? '512b (1 region)'
        : best >= 1024
          ? `${(best / 1000).toFixed(best % 1000 === 0 ? 0 : 1)}k blocks`
          : `${best} blocks`;
  return { blocks: best, px: Math.round(best * pxPerBlock), label };
}
