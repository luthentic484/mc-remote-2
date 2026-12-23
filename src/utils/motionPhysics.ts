export interface Point2D {
  x: number;
  y: number;
}

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Clamp a number between min and max inclusive.
 */
export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Computes damped magnetic pull offset for a cursor position relative to element center.
 * Returns { x, y } strictly clamped within [-maxOffset, +maxOffset].
 */
export function computeMagneticOffset(
  clientX: number,
  clientY: number,
  rect: RectLike,
  maxOffset = 5,
): Point2D {
  const halfW = Math.max(1, rect.width / 2);
  const halfH = Math.max(1, rect.height / 2);
  const normX = clamp((clientX - (rect.left + halfW)) / halfW, -1, 1);
  const normY = clamp((clientY - (rect.top + halfH)) / halfH, -1, 1);
  // Subtle non-linear ease near center so small jitter stays calm
  const ease = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), 1.15);
  return {
    x: Number((ease(normX) * maxOffset).toFixed(2)),
    y: Number((ease(normY) * maxOffset).toFixed(2)),
  };
}

/**
 * Converts pointer or drag horizontal velocity (px/s) into a subtle clamped tilt angle (deg).
 */
export function computeVelocityTilt(velocityPxPerSec: number, maxDeg = 4.5): number {
  if (!Number.isFinite(velocityPxPerSec)) return 0;
  // Soft saturation curve (tanh) prevents snapping hard on fast flicks
  const scaled = Math.tanh(velocityPxPerSec / 1200) * maxDeg;
  return Number(clamp(scaled, -maxDeg, maxDeg).toFixed(2));
}

/**
 * Computes normalized 0..1 hold-to-confirm progress.
 */
export function computeHoldProgress(elapsedMs: number, durationMs = 1050): number {
  if (durationMs <= 0) return 1;
  return clamp(elapsedMs / durationMs, 0, 1);
}

/**
 * Computes a CSS transform-origin string anchored to the trigger button center
 * relative to the destination menu/modal bounding box.
 */
export function computeTransformOrigin(
  trigger: RectLike | null | undefined,
  panel: RectLike,
): string {
  if (!trigger || panel.width <= 0 || panel.height <= 0) {
    return '50% 18%';
  }
  const tx = trigger.left + trigger.width / 2;
  const ty = trigger.top + trigger.height / 2;
  const px = clamp(((tx - panel.left) / panel.width) * 100, 0, 100);
  const py = clamp(((ty - panel.top) / panel.height) * 100, 0, 100);
  return `${px.toFixed(1)}% ${py.toFixed(1)}%`;
}

/**
 * Immutable toggle helper for persisted favorite IDs (players, mods, snapshots).
 */
export function toggleFavoriteId(list: readonly string[], id: string): string[] {
  if (list.includes(id)) {
    return list.filter((item) => item !== id);
  }
  return [...list, id];
}

const FAVORITES_STORAGE_KEY = 'mc263_favorites_v1';

export type FavoriteBucket = 'players' | 'mods' | 'backups';

export type FavoritesMap = Record<FavoriteBucket, string[]>;

const EMPTY_FAVORITES: FavoritesMap = {
  players: [],
  mods: [],
  backups: [],
};

export function loadFavorites(): FavoritesMap {
  if (typeof window === 'undefined') return { ...EMPTY_FAVORITES };
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return { ...EMPTY_FAVORITES };
    const parsed = JSON.parse(raw) as Partial<FavoritesMap>;
    return {
      players: Array.isArray(parsed.players) ? parsed.players.filter((x) => typeof x === 'string') : [],
      mods: Array.isArray(parsed.mods) ? parsed.mods.filter((x) => typeof x === 'string') : [],
      backups: Array.isArray(parsed.backups) ? parsed.backups.filter((x) => typeof x === 'string') : [],
    };
  } catch {
    return { ...EMPTY_FAVORITES };
  }
}

export function saveFavorites(map: FavoritesMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}
