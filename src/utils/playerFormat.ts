/** Shared formatting helpers for player inventories, stats, and dimensions. */

export function formatPlaytime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return `${safe}s`;
}

export function formatMcId(rawId: string): string {
  const stripped = String(rawId || '').split(':').pop() ?? '';
  if (!stripped) return 'Unknown';
  return stripped
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function formatDimension(dim?: string | null): string {
  if (!dim) return 'Unknown';
  const clean = dim.replace(/^minecraft:/, '');
  if (clean === 'overworld') return 'Overworld';
  if (clean === 'the_nether') return 'The Nether';
  if (clean === 'the_end') return 'The End';
  return formatMcId(clean);
}

export interface ItemVisualBadge {
  short: string;
  accent: string;
  emoji: string;
}

export function getItemBadge(rawId: string): ItemVisualBadge {
  const id = rawId.toLowerCase();
  if (id.includes('netherite')) {
    if (id.includes('sword') || id.includes('axe')) return { short: 'NTH', accent: '#a855f7', emoji: '⚔️' };
    if (id.includes('pickaxe') || id.includes('shovel') || id.includes('hoe')) {
      return { short: 'NTH', accent: '#a855f7', emoji: '⛏️' };
    }
    if (id.includes('helmet') || id.includes('chestplate') || id.includes('leggings') || id.includes('boots')) {
      return { short: 'NTH', accent: '#a855f7', emoji: '🛡️' };
    }
    return { short: 'NTH', accent: '#a855f7', emoji: '⬛' };
  }
  if (id.includes('diamond')) {
    if (id.includes('sword') || id.includes('axe')) return { short: 'DIA', accent: '#38bdf8', emoji: '⚔️' };
    if (id.includes('pickaxe') || id.includes('shovel') || id.includes('hoe')) {
      return { short: 'DIA', accent: '#38bdf8', emoji: '⛏️' };
    }
    if (id.includes('helmet') || id.includes('chestplate') || id.includes('leggings') || id.includes('boots')) {
      return { short: 'DIA', accent: '#38bdf8', emoji: '🛡️' };
    }
    return { short: 'DIA', accent: '#38bdf8', emoji: '💎' };
  }
  if (id.includes('elytra')) return { short: 'ELY', accent: '#c084fc', emoji: '🪽' };
  if (id.includes('totem')) return { short: 'TOT', accent: '#facc15', emoji: '🗿' };
  if (id.includes('trident')) return { short: 'TRI', accent: '#2dd4bf', emoji: '🔱' };
  if (id.includes('bow') || id.includes('crossbow')) return { short: 'BOW', accent: '#f59e0b', emoji: '🏹' };
  if (id.includes('shield')) return { short: 'SHD', accent: '#94a3b8', emoji: '🛡️' };
  if (id.includes('shulker_box')) return { short: 'SHK', accent: '#ec4899', emoji: '📦' };
  if (id.includes('ender_pearl') || id.includes('ender_eye')) return { short: 'END', accent: '#14b8a6', emoji: '🟢' };
  if (id.includes('firework')) return { short: 'RKT', accent: '#f97316', emoji: '🎆' };
  if (id.includes('golden_apple') || id.includes('carrot') || id.includes('beef') || id.includes('bread')) {
    return { short: 'FD', accent: '#fbbf24', emoji: id.includes('apple') ? '🍎' : '🥩' };
  }
  if (id.includes('potion')) return { short: 'POT', accent: '#e879f9', emoji: '🧪' };
  if (id.includes('torch') || id.includes('lantern')) return { short: 'LGT', accent: '#facc15', emoji: '🔦' };
  if (id.includes('iron')) return { short: 'IRN', accent: '#cbd5e1', emoji: '⚙️' };
  if (id.includes('gold')) return { short: 'GLD', accent: '#facc15', emoji: '🪙' };
  if (id.includes('redstone')) return { short: 'RED', accent: '#ef4444', emoji: '🔴' };
  if (id.includes('emerald')) return { short: 'EMR', accent: '#10b981', emoji: '❇️' };
  if (id.includes('book')) return { short: 'BK', accent: '#fb923c', emoji: '📘' };
  const letters = (rawId.split(':').pop() ?? 'ITM').slice(0, 3).toUpperCase();
  return { short: letters, accent: '#94a3b8', emoji: '🧱' };
}
