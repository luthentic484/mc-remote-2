/**
 * IndexedDB cache for rendered 512x512 Anvil `.mca` satellite PNG tiles
 * plus sharp realistic terrain tiles for UI Sandbox mode.
 */

const DB_NAME = 'mc263_map_tiles_v1';
const STORE_NAME = 'tiles';
const MAX_CACHED_TILES = 160;

export interface CachedMapTileRecord {
  key: string;
  rev: number;
  blob: Blob;
  accessedAt: number;
}

function tileKey(dim: string, rx: number, rz: number): string {
  return `${dim}/${rx}/${rz}`;
}

function openTileDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getCachedMapTile(
  dim: string,
  rx: number,
  rz: number,
): Promise<{ rev: number; blob: Blob } | null> {
  const db = await openTileDb();
  if (!db) return null;
  const key = tileKey(dim, rx, rz);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const rec = req.result as CachedMapTileRecord | undefined;
        if (rec?.blob instanceof Blob) {
          resolve({ rev: Number(rec.rev) || 0, blob: rec.blob });
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function putCachedMapTile(
  dim: string,
  rx: number,
  rz: number,
  rev: number,
  blob: Blob,
): Promise<void> {
  const db = await openTileDb();
  if (!db) return;
  const rec: CachedMapTileRecord = {
    key: tileKey(dim, rx, rz),
    rev,
    blob,
    accessedAt: Date.now(),
  };
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(rec);
      const allReq = store.getAll();
      allReq.onsuccess = () => {
        const rows = (allReq.result as CachedMapTileRecord[]) || [];
        if (rows.length > MAX_CACHED_TILES) {
          rows.sort((a, b) => a.accessedAt - b.accessedAt);
          for (const stale of rows.slice(0, rows.length - MAX_CACHED_TILES)) {
            store.delete(stale.key);
          }
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/** Generate a realistic 512x512 hillshaded sandbox terrain tile when running UI Sandbox mode. */
export function renderSandboxRegionTile(dim: string, rx: number, rz: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const img = ctx.createImageData(512, 512);
  const d = img.data;
  const x0 = rx * 512;
  const z0 = rz * 512;

  for (let pz = 0; pz < 512; pz++) {
    const wz = z0 + pz;
    for (let px = 0; px < 512; px++) {
      const wx = x0 + px;
      const p4 = (pz * 512 + px) * 4;
      if (dim === 'the_end') {
        const dist = Math.hypot(wx, wz);
        if (dist < 130) {
          const sh = 0.94 + Math.sin(wx * 0.14) * Math.cos(wz * 0.14) * 0.06;
          d[p4] = Math.round(220 * sh);
          d[p4 + 1] = Math.round(216 * sh);
          d[p4 + 2] = Math.round(156 * sh);
          d[p4 + 3] = 255;
        } else if (dist > 280 && Math.sin(wx * 0.015) + Math.cos(wz * 0.015) > 0.7) {
          d[p4] = 204;
          d[p4 + 1] = 198;
          d[p4 + 2] = 142;
          d[p4 + 3] = 255;
        }
        continue;
      }

      if (dim === 'the_nether') {
        const lava = Math.sin(wx * 0.018) * Math.cos(wz * 0.018);
        if (lava < -0.25) {
          d[p4] = 236;
          d[p4 + 1] = 98 + (((wx ^ wz) & 1) ? 10 : -4);
          d[p4 + 2] = 28;
        } else if (Math.sin((wx + wz) * 0.01) > 0.35) {
          d[p4] = 152;
          d[p4 + 1] = 36;
          d[p4 + 2] = 48;
        } else {
          const sh = 0.9 + Math.sin(wx * 0.09) * 0.1;
          d[p4] = Math.round(112 * sh);
          d[p4 + 1] = Math.round(44 * sh);
          d[p4 + 2] = Math.round(44 * sh);
        }
        d[p4 + 3] = 255;
        continue;
      }

      // Overworld sandbox: Spawn Base (120, -290), winding river, cobblestone paths, forests & hills
      const elev =
        Math.sin(wx * 0.008) * Math.cos(wz * 0.008) * 18 +
        Math.sin(wx * 0.03 + 1.2) * Math.sin(wz * 0.025) * 6;
      const riverDist = Math.abs(wz + 190 + Math.sin(wx * 0.012) * 75);
      const isBaseRoad =
        Math.abs(wx - 120) <= 2 && wz >= -330 && wz <= -240 ||
        Math.abs(wz - -290) <= 2 && wx >= 70 && wx <= 165;
      const isHouse =
        Math.abs(wx - 120) <= 10 && Math.abs(wz - -290) <= 8;

      if (isHouse) {
        const isRoofEdge = Math.abs(wx - 120) === 10 || Math.abs(wz - -290) === 8;
        d[p4] = isRoofEdge ? 112 : 168;
        d[p4 + 1] = isRoofEdge ? 112 : 132;
        d[p4 + 2] = isRoofEdge ? 114 : 78;
      } else if (isBaseRoad) {
        d[p4] = 122;
        d[p4 + 1] = 120;
        d[p4 + 2] = 118;
      } else if (riverDist < 16 || elev < -11) {
        d[p4] = 40;
        d[p4 + 1] = 106;
        d[p4 + 2] = 204;
      } else if (riverDist < 20 || elev < -8) {
        d[p4] = 222;
        d[p4 + 1] = 212;
        d[p4 + 2] = 160;
      } else {
        const treeNoise = Math.sin(wx * 0.43 + Math.cos(wz * 0.37) * 2.1);
        const shade =
          1 +
          Math.max(-0.22, Math.min(0.22, (Math.cos(wx * 0.008) - Math.sin(wz * 0.008)) * 0.16));
        const isCherry = wx > 160 && wz < -180 && treeNoise > 0.65;
        const isTree = treeNoise > 0.68;
        const base = isCherry
          ? [244, 172, 206]
          : isTree
            ? [68, 134, 48]
            : elev > 14
              ? [132, 132, 134]
              : [122, 178, 84];
        d[p4] = Math.min(255, Math.round(base[0] * shade));
        d[p4 + 1] = Math.min(255, Math.round(base[1] * shade));
        d[p4 + 2] = Math.min(255, Math.round(base[2] * shade));
      }
      d[p4 + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
