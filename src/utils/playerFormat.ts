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

const MC_TEX_BASE = 'https://assets.mcasset.cloud/1.21.4/assets/minecraft/textures';
const MC_RAW_BASE = 'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.4/assets/minecraft/textures';

const ITEM_TEXTURE_ALIASES: Record<string, string[]> = {
  crossbow: ['item/crossbow_standby'],
  compass: ['item/compass_00'],
  recovery_compass: ['item/recovery_compass_00'],
  clock: ['item/clock_00'],
  crafting_table: ['block/crafting_table_front'],
  furnace: ['block/furnace_front'],
  blast_furnace: ['block/blast_furnace_front'],
  smoker: ['block/smoker_front'],
  barrel: ['block/barrel_side'],
  grass_block: ['block/grass_block_side'],
  podzol: ['block/podzol_side'],
  mycelium: ['block/mycelium_side'],
  tnt: ['block/tnt_side'],
  hay_block: ['block/hay_block_side'],
  cactus: ['block/cactus_side'],
  dried_kelp_block: ['block/dried_kelp_side'],
  ancient_debris: ['block/ancient_debris_side'],
  enchanting_table: ['block/enchanting_table_top'],
  jukebox: ['block/jukebox_top'],
  respawn_anchor: ['block/respawn_anchor_top_off'],
  lodestone: ['block/lodestone_top'],
  melon: ['block/melon_side'],
  pumpkin: ['block/pumpkin_side'],
  carved_pumpkin: ['block/carved_pumpkin'],
  jack_o_lantern: ['block/jack_o_lantern'],
};

export function getSpecialItemSvgKey(
  rawId: string,
): 'chest' | 'ender_chest' | 'shield' | 'trident' | null {
  const clean = String(rawId || '').split(':').pop()?.toLowerCase() ?? '';
  if (clean === 'chest' || clean === 'trapped_chest') return 'chest';
  if (clean === 'ender_chest') return 'ender_chest';
  if (clean === 'shield') return 'shield';
  if (clean === 'trident') return 'trident';
  return null;
}

export function getItemTextureCandidates(rawId: string): string[] {
  const clean = String(rawId || '').split(':').pop()?.toLowerCase().trim() ?? '';
  if (!clean) return [];
  const alias = ITEM_TEXTURE_ALIASES[clean] ?? [];
  const rels = [
    ...alias,
    `item/${clean}`,
    `block/${clean}`,
    `block/${clean}_front`,
    `block/${clean}_side`,
    `block/${clean}_top`,
  ];
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const rel of rels) {
    const primary = `${MC_TEX_BASE}/${rel}.png`;
    if (!seen.has(primary)) {
      seen.add(primary);
      urls.push(primary);
    }
  }
  const ghFallback = `${MC_RAW_BASE}/item/${clean}.png`;
  if (!seen.has(ghFallback)) urls.push(ghFallback);
  return urls;
}

export function isContainerItem(item: { id: string; contents?: unknown[] } | null | undefined): boolean {
  if (!item) return false;
  if (Array.isArray(item.contents) && item.contents.length > 0) return true;
  const clean = item.id.toLowerCase();
  return clean.includes('shulker_box') || clean.includes('bundle');
}

export function isBundleItem(rawId: string): boolean {
  return String(rawId || '').toLowerCase().includes('bundle');
}

export interface SearchableItem {
  id: string;
  name: string;
  enchantments?: string[];
  contents?: SearchableItem[];
}

export function itemMatchesSearch(item: SearchableItem | null, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q || !item) return true;
  if (
    item.name.toLowerCase().includes(q) ||
    item.id.toLowerCase().includes(q) ||
    (item.enchantments ?? []).some((e) => e.toLowerCase().includes(q))
  ) {
    return true;
  }
  return (item.contents ?? []).some((sub) => itemMatchesSearch(sub, q));
}

export function getPlayerHeadUrl(name: string, bedrock: boolean): string | null {
  const clean = name.trim();
  if (!clean || bedrock) return null;
  return `https://mc-heads.net/avatar/${encodeURIComponent(clean)}/64`;
}
