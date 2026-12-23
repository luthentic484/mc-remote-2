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

const MC_TEX_BASE = 'https://assets.mcasset.cloud/26.3/assets/minecraft/textures';
export const MC_GLINT_TEXTURE_URL = `${MC_TEX_BASE}/misc/enchanted_glint_item.png`;
const MC_NEROTHE_BASE = 'https://mc.nerothe.com/img/1.21.4';
const MC_ITEMIDS_BASE = 'https://minecraftitemids.com/item/32';
const MC_RAW_BASE = 'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.4/assets/minecraft/textures';

const ITEM_2D_ALIASES: Record<string, string[]> = {
  crossbow: ['item/crossbow_standby'],
  compass: ['item/compass_00'],
  recovery_compass: ['item/recovery_compass_00'],
  clock: ['item/clock_00'],
  enchanted_golden_apple: ['item/golden_apple'],
};

const BLOCK_TEXTURE_ALIASES: Record<string, string[]> = {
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
  observer: ['block/observer_front'],
  sticky_piston: ['block/piston_top_sticky'],
  piston: ['block/piston_top'],
  torch: ['block/torch'],
  soul_torch: ['block/soul_torch'],
  redstone_torch: ['block/redstone_torch'],
  beacon: ['block/beacon'],
};

const BLOCK_ONLY_EXACT = new Set([
  'torch',
  'soul_torch',
  'redstone_torch',
  'beacon',
  'observer',
  'sticky_piston',
  'piston',
  'stone',
  'deepslate',
  'cobblestone',
  'netherrack',
  'obsidian',
  'crying_obsidian',
  'chest',
  'trapped_chest',
  'ender_chest',
  'crafting_table',
  'furnace',
  'blast_furnace',
  'smoker',
  'barrel',
  'grass_block',
  'podzol',
  'mycelium',
  'tnt',
  'cactus',
  'enchanting_table',
  'jukebox',
  'respawn_anchor',
  'lodestone',
  'melon',
  'pumpkin',
  'carved_pumpkin',
  'jack_o_lantern',
  'ancient_debris',
  'shulker_box',
]);

const BLOCK_ONLY_SUFFIXES = [
  '_shulker_box',
  '_block',
  '_ore',
  '_planks',
  '_log',
  '_wood',
  '_stairs',
  '_slab',
  '_wall',
  '_fence',
  '_leaves',
];

function isBlockOnlyTexture(cleanId: string): boolean {
  if (BLOCK_ONLY_EXACT.has(cleanId)) return true;
  return BLOCK_ONLY_SUFFIXES.some((s) => cleanId.endsWith(s));
}

export function isCorsAssetUrl(url: string): boolean {
  return url.startsWith('https://assets.mcasset.cloud/');
}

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
  const seen = new Set<string>();
  const urls: string[] = [];
  const push = (url: string) => {
    if (!seen.has(url)) {
      seen.add(url);
      urls.push(url);
    }
  };

  // Shulker boxes render cleanest as 3D isometric Invicons and have no /item/ or flat /block/ PNG.
  if (clean === 'shulker_box' || clean.endsWith('_shulker_box')) {
    push(`${MC_NEROTHE_BASE}/minecraft_${clean}.png`);
    push(`${MC_ITEMIDS_BASE}/${clean}.png`);
    push(`${MC_TEX_BASE}/block/${clean}.png`);
    return urls;
  }

  // Known block-only textures (e.g. torch, diamond_block, observer) skip missing /item/ probe to avoid 404s.
  if (isBlockOnlyTexture(clean)) {
    for (const rel of BLOCK_TEXTURE_ALIASES[clean] ?? []) {
      push(`${MC_TEX_BASE}/${rel}.png`);
    }
    push(`${MC_TEX_BASE}/block/${clean}.png`);
    push(`${MC_NEROTHE_BASE}/minecraft_${clean}.png`);
    push(`${MC_ITEMIDS_BASE}/${clean}.png`);
    for (const suffix of ['_front', '_side', '_top']) {
      push(`${MC_TEX_BASE}/block/${clean}${suffix}.png`);
    }
    return urls;
  }

  // 1. Mojang 26.3 flat 2D item sprites (CORS=* so enchanted_glint_item.png masks pixels cleanly)
  const itemAliases = ITEM_2D_ALIASES[clean];
  if (itemAliases && itemAliases.length > 0) {
    for (const rel of itemAliases) {
      push(`${MC_TEX_BASE}/${rel}.png`);
    }
  } else {
    push(`${MC_TEX_BASE}/item/${clean}.png`);
  }

  // 2. Aternos-style 64x64 / 32x31 3D isometric Invicons (blocks, beds, chests, boats, shield)
  push(`${MC_NEROTHE_BASE}/minecraft_${clean}.png`);
  push(`${MC_ITEMIDS_BASE}/${clean}.png`);

  // 3. Mojang 26.3 block face textures & raw GitHub fallback
  for (const rel of BLOCK_TEXTURE_ALIASES[clean] ?? []) {
    push(`${MC_TEX_BASE}/${rel}.png`);
  }
  for (const suffix of ['', '_front', '_side', '_top']) {
    push(`${MC_TEX_BASE}/block/${clean}${suffix}.png`);
  }
  if (!itemAliases) {
    push(`${MC_RAW_BASE}/item/${clean}.png`);
  }
  return urls;
}

const SINGLE_LEVEL_ENCHANTS = new Set([
  'silk touch',
  'mending',
  'infinity',
  'flame',
  'multishot',
  'aqua affinity',
  'channeling',
  'curse of binding',
  'curse of vanishing',
  'binding curse',
  'vanishing curse',
]);

const ROMAN_LEVELS: Record<number, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
  7: 'VII',
  8: 'VIII',
  9: 'IX',
  10: 'X',
};

/** Format `"Unbreaking 3"` -> `"Unbreaking III"` and omit `"I"` on single-level Vanilla enchants. */
export function formatEnchantmentRoman(enchStr: string): string {
  const trimmed = String(enchStr || '').trim();
  if (!trimmed) return '';
  const match = /^(.*?)(?:\s+(\d+))?$/.exec(trimmed);
  if (!match) return trimmed;
  const baseName = match[1].trim();
  const levelNum = match[2] ? parseInt(match[2], 10) : null;
  if (!levelNum || Number.isNaN(levelNum)) return baseName;
  if (levelNum === 1 && SINGLE_LEVEL_ENCHANTS.has(baseName.toLowerCase())) {
    return baseName;
  }
  const roman = ROMAN_LEVELS[levelNum] ?? String(levelNum);
  return `${baseName} ${roman}`;
}

export function isCurseEnchantment(enchStr: string): boolean {
  const lower = String(enchStr || '').toLowerCase();
  return lower.includes('curse');
}

const EXACT_DURABILITY_MAP: Record<string, number> = {
  elytra: 432,
  shield: 336,
  fishing_rod: 64,
  carrot_on_a_stick: 25,
  warped_fungus_on_a_stick: 100,
  flint_and_steel: 64,
  shears: 238,
  bow: 384,
  crossbow: 465,
  trident: 250,
  mace: 500,
  brush: 64,
  turtle_helmet: 275,
  wolf_armor: 64,
};

const TIER_TOOL_DURABILITY: Record<string, number> = {
  wooden: 59,
  stone: 131,
  copper: 190,
  iron: 250,
  golden: 32,
  diamond: 1561,
  netherite: 2031,
};

const TIER_ARMOR_DURABILITY: Record<string, [number, number, number, number]> = {
  leather: [55, 80, 75, 65],
  copper: [121, 176, 165, 143],
  golden: [77, 112, 105, 91],
  chainmail: [165, 240, 225, 195],
  iron: [165, 240, 225, 195],
  diamond: [363, 528, 495, 429],
  netherite: [407, 592, 555, 481],
};

export function getDefaultMaxDamage(rawId: string): number | null {
  const clean = String(rawId || '').split(':').pop()?.toLowerCase().trim() ?? '';
  if (!clean) return null;
  if (EXACT_DURABILITY_MAP[clean]) return EXACT_DURABILITY_MAP[clean];
  for (const [tier, maxDur] of Object.entries(TIER_TOOL_DURABILITY)) {
    if (
      clean.startsWith(`${tier}_`) &&
      ['_sword', '_pickaxe', '_axe', '_shovel', '_hoe'].some((s) => clean.endsWith(s))
    ) {
      return maxDur;
    }
  }
  const armorSlots = ['_helmet', '_chestplate', '_leggings', '_boots'];
  const slotIdx = armorSlots.findIndex((s) => clean.endsWith(s));
  if (slotIdx !== -1) {
    for (const [tier, vals] of Object.entries(TIER_ARMOR_DURABILITY)) {
      if (clean.startsWith(`${tier}_`)) return vals[slotIdx];
    }
  }
  return null;
}

const UNSTACKABLE_SUFFIXES = [
  '_sword',
  '_pickaxe',
  '_axe',
  '_shovel',
  '_hoe',
  '_helmet',
  '_chestplate',
  '_leggings',
  '_boots',
  '_shulker_box',
  '_bed',
  '_boat',
  '_chest_boat',
  '_raft',
  '_chest_raft',
  '_minecart',
  '_horse_armor',
  'music_disc_',
];

const UNSTACKABLE_EXACT = new Set([
  'elytra',
  'shield',
  'bow',
  'crossbow',
  'trident',
  'mace',
  'fishing_rod',
  'flint_and_steel',
  'shears',
  'brush',
  'spyglass',
  'totem_of_undying',
  'enchanted_book',
  'shulker_box',
  'potion',
  'splash_potion',
  'lingering_potion',
  'water_bucket',
  'lava_bucket',
  'powder_snow_bucket',
  'milk_bucket',
  'axolotl_bucket',
  'cod_bucket',
  'salmon_bucket',
  'pufferfish_bucket',
  'tropical_fish_bucket',
  'tadpole_bucket',
  'saddle',
  'goat_horn',
  'carrot_on_a_stick',
  'warped_fungus_on_a_stick',
]);

const STACK_16_EXACT = new Set([
  'ender_pearl',
  'snowball',
  'egg',
  'brown_egg',
  'blue_egg',
  'honey_bottle',
  'bucket',
  'written_book',
  'writable_book',
  'armor_stand',
  'end_crystal',
]);

function getSingleItemWeight(item: { id: string; contents?: { id: string; count: number }[] }): number {
  const clean = String(item.id || '').split(':').pop()?.toLowerCase().trim() ?? '';
  if (!clean) return 1;
  if (clean === 'bundle' || clean.endsWith('_bundle')) {
    const inner = Array.isArray(item.contents)
      ? item.contents.reduce((acc, sub) => acc + calcItemBundleTotalWeight(sub), 0)
      : 0;
    return 4 + inner;
  }
  if (UNSTACKABLE_EXACT.has(clean) || UNSTACKABLE_SUFFIXES.some((s) => clean.includes(s))) {
    return 64;
  }
  if (
    STACK_16_EXACT.has(clean) ||
    clean.endsWith('_sign') ||
    clean.endsWith('_hanging_sign') ||
    clean.endsWith('_banner')
  ) {
    return 4;
  }
  return 1;
}

function calcItemBundleTotalWeight(item: {
  id: string;
  count: number;
  contents?: { id: string; count: number }[];
}): number {
  const count = Math.max(1, Number(item.count) || 1);
  return getSingleItemWeight(item) * count;
}

export function calcBundleFullness(
  contents?: { id: string; count: number; contents?: { id: string; count: number }[] }[],
): { usedWeight: number; ratio: number } {
  if (!Array.isArray(contents) || contents.length === 0) {
    return { usedWeight: 0, ratio: 0 };
  }
  const usedWeight = contents.reduce((sum, entry) => sum + calcItemBundleTotalWeight(entry), 0);
  return {
    usedWeight: Math.min(64, Math.round(usedWeight)),
    ratio: Math.min(1, Math.max(0, usedWeight / 64)),
  };
}

const EPIC_ITEMS = new Set([
  'enchanted_golden_apple',
  'heavy_core',
  'dragon_egg',
  'command_block',
  'repeating_command_block',
  'chain_command_block',
  'structure_block',
  'jigsaw',
  'barrier',
  'music_disc_creator',
]);

const RARE_ITEMS = new Set([
  'beacon',
  'conduit',
  'end_crystal',
  'golden_apple',
  'heart_of_the_sea',
  'nether_star',
]);

const UNCOMMON_ITEMS = new Set([
  'totem_of_undying',
  'nautilus_shell',
  'dragon_breath',
  'elytra',
  'creeper_head',
  'zombie_head',
  'skeleton_skull',
  'wither_skeleton_skull',
  'piglin_head',
  'player_head',
  'dragon_head',
  'sniffer_egg',
  'enchanted_book',
  'experience_bottle',
  'trident',
  'mace',
]);

/** Mojang rarity / enchantment-bumped item title color matching Aternos tooltips. */
export function getItemRarityColor(item: { id: string; enchantments?: string[] }): string {
  const clean = String(item.id || '').split(':').pop()?.toLowerCase().trim() ?? '';
  const hasEnchants = Array.isArray(item.enchantments) && item.enchantments.length > 0;
  if (EPIC_ITEMS.has(clean)) return '#FF55FF';
  if (hasEnchants && UNCOMMON_ITEMS.has(clean)) return '#FF55FF';
  if (hasEnchants || RARE_ITEMS.has(clean) || clean.startsWith('music_disc_')) return '#55FFFF';
  if (UNCOMMON_ITEMS.has(clean)) return '#FFFF55';
  return '#FFFFFF';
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

export interface ContainerTreeItem {
  id: string;
  name: string;
  contents?: ContainerTreeItem[];
}

export interface NestedContainerEntry<T extends ContainerTreeItem> {
  rootLabel: string;
  path: T[];
  breadcrumbLabels: string[];
  item: T;
  depth: number;
}

/** Recursively collect every Shulker Box / Bundle (including Bundle inside Shulker inside Ender Chest). */
export function collectNestedContainerPaths<T extends ContainerTreeItem>(
  sources: { rootLabel: string; items: T[] }[],
): NestedContainerEntry<T>[] {
  const results: NestedContainerEntry<T>[] = [];
  const visit = (item: T, rootLabel: string, parents: T[]) => {
    if (!isContainerItem(item)) return;
    const nextPath = [...parents, item];
    results.push({
      rootLabel,
      path: nextPath,
      breadcrumbLabels: [rootLabel, ...nextPath.map((p) => p.name)],
      item,
      depth: parents.length,
    });
    for (const child of item.contents ?? []) {
      visit(child as T, rootLabel, nextPath);
    }
  };
  for (const source of sources) {
    for (const item of source.items) {
      visit(item, source.rootLabel, []);
    }
  }
  return results;
}

export type MapDimension = 'overworld' | 'the_nether' | 'the_end';

/** Normalize server dimension strings or IDs (`minecraft:overworld`, `-1`, `nether`, etc.) cleanly. */
export function normalizeMapDimension(raw?: string | number | null): MapDimension {
  const clean = String(raw ?? 'overworld').replace(/^minecraft:/, '').trim().toLowerCase();
  if (clean === 'the_nether' || clean === 'nether' || clean === '-1') return 'the_nether';
  if (clean === 'the_end' || clean === 'end' || clean === '1') return 'the_end';
  return 'overworld';
}

export function blockToChunk(blockCoord: number): number {
  return Math.floor(blockCoord / 16);
}

export function blockToRegion(blockCoord: number): number {
  return Math.floor(blockCoord / 512);
}

export function formatBiomeId(raw?: string | null): string {
  const clean = String(raw || '').trim();
  if (!clean) return 'Unknown Biome';
  return formatMcId(clean);
}

const TRAIL_PALETTE = [
  '#10b981', // emerald
  '#38bdf8', // sky
  '#f59e0b', // amber
  '#a855f7', // violet
  '#f43f5e', // rose
  '#22d3ee', // cyan
  '#84cc16', // lime
  '#fb923c', // orange
] as const;

export function pickPlayerTrailColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i += 1) {
    h = (h * 33 + name.charCodeAt(i)) | 0;
  }
  return TRAIL_PALETTE[Math.abs(h) % TRAIL_PALETTE.length];
}

export function calculateTrailDistanceBlocks(
  points: readonly { dim: string; x: number; y?: number; z: number }[],
  dimFilter?: MapDimension,
): number {
  if (!points || points.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const da = normalizeMapDimension(a.dim);
    const db = normalizeMapDimension(b.dim);
    if (da !== db) continue;
    if (dimFilter && da !== dimFilter) continue;
    total += Math.hypot(b.x - a.x, b.z - a.z);
  }
  return Math.round(total);
}
