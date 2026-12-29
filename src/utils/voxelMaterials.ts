export type VoxelShape =
  | 'cube'
  | 'cutout_cube'
  | 'water'
  | 'slab'
  | 'plant'
  | 'crop'
  | 'floor_mat'
  | 'flower_cluster'
  | 'leaf_litter'
  | 'fence'
  | 'fence_gate'
  | 'wall'
  | 'door'
  | 'trapdoor'
  | 'stair'
  | 'carpet'
  | 'farmland'
  | 'torch'
  | 'wall_torch'
  | 'lantern'
  | 'campfire'
  | 'chest'
  | 'bed'
  | 'banner'
  | 'rail'
  | 'button'
  | 'lever'
  | 'shelf';

export type DyeColorName =
  | 'white'
  | 'orange'
  | 'magenta'
  | 'light_blue'
  | 'yellow'
  | 'lime'
  | 'pink'
  | 'gray'
  | 'light_gray'
  | 'cyan'
  | 'purple'
  | 'blue'
  | 'brown'
  | 'green'
  | 'red'
  | 'black';

export interface DyeColorDef {
  idx: number;
  name: DyeColorName;
  rgb: [number, number, number];
  woolHex: string;
}

/** Exact Minecraft dye color palette in canonical order (0..15). */
export const MC_DYE_COLORS: readonly DyeColorDef[] = [
  { idx: 0, name: 'white', rgb: [233, 236, 236], woolHex: '#e9ecec' },
  { idx: 1, name: 'orange', rgb: [240, 118, 19], woolHex: '#f07613' },
  { idx: 2, name: 'magenta', rgb: [189, 68, 179], woolHex: '#bd44b3' },
  { idx: 3, name: 'light_blue', rgb: [58, 175, 217], woolHex: '#3aafd9' },
  { idx: 4, name: 'yellow', rgb: [248, 198, 39], woolHex: '#f8c627' },
  { idx: 5, name: 'lime', rgb: [112, 185, 25], woolHex: '#70b919' },
  { idx: 6, name: 'pink', rgb: [237, 141, 172], woolHex: '#ed8dac' },
  { idx: 7, name: 'gray', rgb: [62, 68, 71], woolHex: '#3e4447' },
  { idx: 8, name: 'light_gray', rgb: [142, 142, 134], woolHex: '#8e8e86' },
  { idx: 9, name: 'cyan', rgb: [21, 137, 145], woolHex: '#158991' },
  { idx: 10, name: 'purple', rgb: [121, 42, 172], woolHex: '#792aac' },
  { idx: 11, name: 'blue', rgb: [53, 57, 157], woolHex: '#35399d' },
  { idx: 12, name: 'brown', rgb: [114, 71, 40], woolHex: '#724728' },
  { idx: 13, name: 'green', rgb: [84, 109, 27], woolHex: '#546d1b' },
  { idx: 14, name: 'red', rgb: [161, 39, 34], woolHex: '#a12722' },
  { idx: 15, name: 'black', rgb: [20, 21, 25], woolHex: '#141519' },
] as const;

export const ATLAS_COLS = 16;
export const ATLAS_ROWS = 32;
export const ATLAS_WIDTH = ATLAS_COLS * 16; // 256
export const ATLAS_HEIGHT = ATLAS_ROWS * 16; // 512

export interface VoxelMaterialDef {
  id: number;
  shape: VoxelShape;
  topSlot: number;
  sideSlot: number;
  botSlot: number;
  /** Optional dedicated front face slot (facing side ONLY — furnace, crafting_table, smoker, blast_furnace, chest, etc.). */
  frontSlot?: number;
  /** Optional secondary texture slot (e.g. door bottom half, flame accent, rail overlay). */
  altSlot?: number;
  rgb: [number, number, number];
  emissive?: boolean;
  /** Optional semantic color index (0..15) for beds/carpets/banners. */
  dyeIdx?: number;
  /** Optional sub-variant hint (e.g. 'soul' | 'redstone' | 'powered' | 'detector' | 'activator' | 'wildflowers' | 'pink_petals'). */
  variant?: string;
}

export interface DecodedVoxelPatch {
  px: number;
  pz: number;
  count: number;
  lx: Uint8Array;
  lz: Uint8Array;
  y: Int16Array;
  /** Material ID (supports up to 65,535 in MCV3; 0..255 in MCV1/MCV2). */
  mat: Uint16Array;
  mask: Uint8Array;
  light: Uint8Array;
  /** Optional MCV2 (8-bit) or MCV3 (16-bit) per-voxel blockstate flags. */
  state?: Uint16Array;
  /** Optional MCV3 extra metadata byte (banner pattern color 0..15, crop age, etc.). */
  extra?: Uint8Array;
}

// Dye solid texture slots start at 232 (232..247)
const DYE_SLOT_BASE = 232;

const MAT_DEFS: VoxelMaterialDef[] = [
  // === Core MCV1 IDs 1..161 (exact backward compatibility preserved!) ===
  { id: 1, shape: 'cube', topSlot: 1, sideSlot: 2, botSlot: 3, rgb: [114, 178, 78] }, // grass_block
  { id: 2, shape: 'cube', topSlot: 3, sideSlot: 3, botSlot: 3, rgb: [134, 96, 67] }, // dirt
  { id: 3, shape: 'cube', topSlot: 4, sideSlot: 4, botSlot: 4, rgb: [119, 85, 59] }, // coarse_dirt
  { id: 4, shape: 'farmland', topSlot: 5, sideSlot: 6, botSlot: 3, rgb: [148, 122, 76] }, // dirt_path
  { id: 5, shape: 'farmland', topSlot: 7, sideSlot: 3, botSlot: 3, rgb: [92, 58, 34] }, // farmland
  { id: 6, shape: 'cube', topSlot: 8, sideSlot: 2, botSlot: 3, rgb: [106, 77, 42] }, // podzol
  { id: 7, shape: 'cube', topSlot: 9, sideSlot: 2, botSlot: 3, rgb: [112, 98, 114] }, // mycelium
  { id: 8, shape: 'cube', topSlot: 10, sideSlot: 10, botSlot: 10, rgb: [60, 57, 62] }, // mud
  { id: 9, shape: 'cube', topSlot: 11, sideSlot: 11, botSlot: 11, rgb: [126, 126, 128] }, // stone
  { id: 10, shape: 'cube', topSlot: 12, sideSlot: 12, botSlot: 12, rgb: [112, 112, 114] }, // cobblestone
  { id: 11, shape: 'cube', topSlot: 13, sideSlot: 13, botSlot: 13, rgb: [94, 114, 88] }, // mossy_cobblestone
  { id: 12, shape: 'cube', topSlot: 14, sideSlot: 14, botSlot: 14, rgb: [122, 122, 124] }, // stone_bricks
  { id: 13, shape: 'cube', topSlot: 15, sideSlot: 15, botSlot: 15, rgb: [76, 78, 84] }, // deepslate
  { id: 14, shape: 'cube', topSlot: 16, sideSlot: 16, botSlot: 16, rgb: [72, 74, 80] }, // cobbled_deepslate
  { id: 15, shape: 'cube', topSlot: 17, sideSlot: 17, botSlot: 17, rgb: [108, 109, 102] }, // tuff
  { id: 16, shape: 'cube', topSlot: 18, sideSlot: 18, botSlot: 18, rgb: [154, 106, 88] }, // granite
  { id: 17, shape: 'cube', topSlot: 19, sideSlot: 19, botSlot: 19, rgb: [190, 190, 192] }, // diorite
  { id: 18, shape: 'cube', topSlot: 20, sideSlot: 20, botSlot: 20, rgb: [136, 136, 138] }, // andesite
  { id: 19, shape: 'cube', topSlot: 21, sideSlot: 21, botSlot: 21, rgb: [222, 224, 218] }, // calcite
  { id: 20, shape: 'cube', topSlot: 22, sideSlot: 22, botSlot: 22, rgb: [134, 107, 92] }, // dripstone_block
  { id: 21, shape: 'cube', topSlot: 23, sideSlot: 23, botSlot: 23, rgb: [222, 212, 160] }, // sand
  { id: 22, shape: 'cube', topSlot: 24, sideSlot: 24, botSlot: 24, rgb: [192, 104, 38] }, // red_sand
  { id: 23, shape: 'cube', topSlot: 25, sideSlot: 26, botSlot: 25, rgb: [214, 202, 152] }, // sandstone
  { id: 24, shape: 'cube', topSlot: 27, sideSlot: 27, botSlot: 27, rgb: [132, 128, 126] }, // gravel
  { id: 25, shape: 'cube', topSlot: 28, sideSlot: 28, botSlot: 28, rgb: [162, 168, 182] }, // clay
  { id: 26, shape: 'cube', topSlot: 29, sideSlot: 29, botSlot: 29, rgb: [242, 248, 254] }, // snow_block
  { id: 27, shape: 'carpet', topSlot: 29, sideSlot: 29, botSlot: 29, rgb: [242, 248, 254], variant: 'snow' }, // snow_layer
  { id: 28, shape: 'cutout_cube', topSlot: 30, sideSlot: 30, botSlot: 30, rgb: [154, 194, 252] }, // ice
  { id: 29, shape: 'cube', topSlot: 31, sideSlot: 31, botSlot: 31, rgb: [142, 182, 246] }, // packed_ice
  { id: 30, shape: 'water', topSlot: 32, sideSlot: 32, botSlot: 32, rgb: [54, 126, 218] }, // water
  { id: 31, shape: 'cube', topSlot: 33, sideSlot: 33, botSlot: 33, rgb: [238, 102, 28], emissive: true }, // lava
  { id: 32, shape: 'cube', topSlot: 34, sideSlot: 34, botSlot: 34, rgb: [24, 18, 36] }, // obsidian
  { id: 33, shape: 'cube', topSlot: 35, sideSlot: 35, botSlot: 35, rgb: [66, 66, 68] }, // bedrock
  { id: 34, shape: 'cube', topSlot: 37, sideSlot: 36, botSlot: 37, rgb: [108, 84, 52] }, // oak_log
  { id: 35, shape: 'cube', topSlot: 38, sideSlot: 38, botSlot: 38, rgb: [162, 130, 78] }, // oak_planks
  { id: 36, shape: 'cube', topSlot: 40, sideSlot: 39, botSlot: 40, rgb: [224, 222, 216] }, // birch_log
  { id: 37, shape: 'cube', topSlot: 41, sideSlot: 41, botSlot: 41, rgb: [192, 175, 121] }, // birch_planks
  { id: 38, shape: 'cube', topSlot: 43, sideSlot: 42, botSlot: 43, rgb: [68, 48, 28] }, // spruce_log
  { id: 39, shape: 'cube', topSlot: 44, sideSlot: 44, botSlot: 44, rgb: [114, 84, 48] }, // spruce_planks
  { id: 40, shape: 'cube', topSlot: 45, sideSlot: 45, botSlot: 45, rgb: [54, 42, 26] }, // dark_oak_log
  { id: 41, shape: 'cube', topSlot: 46, sideSlot: 46, botSlot: 46, rgb: [66, 43, 20] }, // dark_oak_planks
  { id: 42, shape: 'cube', topSlot: 47, sideSlot: 47, botSlot: 47, rgb: [94, 74, 38] }, // jungle_log
  { id: 43, shape: 'cube', topSlot: 48, sideSlot: 48, botSlot: 48, rgb: [160, 115, 80] }, // jungle_planks
  { id: 44, shape: 'cube', topSlot: 49, sideSlot: 49, botSlot: 49, rgb: [104, 98, 92] }, // acacia_log
  { id: 45, shape: 'cube', topSlot: 50, sideSlot: 50, botSlot: 50, rgb: [168, 90, 50] }, // acacia_planks
  { id: 46, shape: 'cube', topSlot: 51, sideSlot: 51, botSlot: 51, rgb: [54, 36, 42] }, // cherry_log
  { id: 47, shape: 'cube', topSlot: 52, sideSlot: 52, botSlot: 52, rgb: [226, 178, 172] }, // cherry_planks
  { id: 48, shape: 'cube', topSlot: 53, sideSlot: 53, botSlot: 53, rgb: [86, 66, 52] }, // mangrove_log
  { id: 49, shape: 'cube', topSlot: 54, sideSlot: 54, botSlot: 54, rgb: [117, 54, 48] }, // mangrove_planks
  { id: 50, shape: 'cube', topSlot: 55, sideSlot: 55, botSlot: 55, rgb: [193, 173, 80] }, // bamboo_planks
  { id: 51, shape: 'cube', topSlot: 56, sideSlot: 56, botSlot: 56, rgb: [86, 84, 82] }, // pale_oak_log
  { id: 52, shape: 'cube', topSlot: 57, sideSlot: 57, botSlot: 57, rgb: [227, 217, 212] }, // pale_oak_planks
  { id: 53, shape: 'cutout_cube', topSlot: 58, sideSlot: 58, botSlot: 58, rgb: [94, 162, 62] }, // oak_leaves
  { id: 54, shape: 'cutout_cube', topSlot: 59, sideSlot: 59, botSlot: 59, rgb: [126, 170, 84] }, // birch_leaves
  { id: 55, shape: 'cutout_cube', topSlot: 60, sideSlot: 60, botSlot: 60, rgb: [88, 138, 88] }, // spruce_leaves
  { id: 56, shape: 'cutout_cube', topSlot: 61, sideSlot: 61, botSlot: 61, rgb: [82, 174, 54] }, // jungle_leaves
  { id: 57, shape: 'cutout_cube', topSlot: 62, sideSlot: 62, botSlot: 62, rgb: [114, 158, 66] }, // acacia_leaves
  { id: 58, shape: 'cutout_cube', topSlot: 63, sideSlot: 63, botSlot: 63, rgb: [76, 134, 52] }, // dark_oak_leaves
  { id: 59, shape: 'cutout_cube', topSlot: 64, sideSlot: 64, botSlot: 64, rgb: [94, 154, 68] }, // mangrove_leaves
  { id: 60, shape: 'cutout_cube', topSlot: 65, sideSlot: 65, botSlot: 65, rgb: [244, 172, 206] }, // cherry_leaves
  { id: 61, shape: 'cutout_cube', topSlot: 66, sideSlot: 66, botSlot: 66, rgb: [88, 136, 56] }, // azalea_leaves
  { id: 62, shape: 'cutout_cube', topSlot: 67, sideSlot: 67, botSlot: 67, rgb: [122, 134, 92] }, // flowering_azalea
  { id: 63, shape: 'cutout_cube', topSlot: 68, sideSlot: 68, botSlot: 68, rgb: [146, 154, 144] }, // pale_oak_leaves
  { id: 64, shape: 'plant', topSlot: 69, sideSlot: 69, botSlot: 69, rgb: [114, 174, 80] }, // short_grass
  { id: 65, shape: 'plant', topSlot: 70, sideSlot: 70, botSlot: 70, rgb: [114, 174, 80] }, // tall_grass
  { id: 66, shape: 'plant', topSlot: 71, sideSlot: 71, botSlot: 71, rgb: [104, 162, 72] }, // fern
  { id: 67, shape: 'plant', topSlot: 72, sideSlot: 72, botSlot: 72, rgb: [238, 212, 54] }, // dandelion
  { id: 68, shape: 'plant', topSlot: 73, sideSlot: 73, botSlot: 73, rgb: [218, 54, 48] }, // poppy
  { id: 69, shape: 'plant', topSlot: 74, sideSlot: 74, botSlot: 74, rgb: [226, 232, 240] }, // azure_bluet
  { id: 70, shape: 'flower_cluster', topSlot: 75, sideSlot: 75, botSlot: 75, rgb: [236, 208, 114], variant: 'wildflowers' }, // wildflowers (3D 1-2px height variation!)
  { id: 71, shape: 'plant', topSlot: 76, sideSlot: 76, botSlot: 76, rgb: [126, 182, 82] }, // sugar_cane
  { id: 72, shape: 'crop', topSlot: 77, sideSlot: 77, botSlot: 77, rgb: [218, 186, 64] }, // wheat (# hash crop!)
  { id: 73, shape: 'crop', topSlot: 78, sideSlot: 78, botSlot: 78, rgb: [96, 154, 48] }, // carrots
  { id: 74, shape: 'crop', topSlot: 79, sideSlot: 79, botSlot: 79, rgb: [98, 158, 52] }, // potatoes
  { id: 75, shape: 'cube', topSlot: 80, sideSlot: 80, botSlot: 80, rgb: [90, 118, 46] }, // moss_block
  { id: 76, shape: 'carpet', topSlot: 104, sideSlot: 104, botSlot: 104, rgb: [90, 118, 46] }, // moss_carpet
  { id: 77, shape: 'carpet', topSlot: 81, sideSlot: 81, botSlot: 81, rgb: [66, 146, 54] }, // lily_pad
  { id: 78, shape: 'plant', topSlot: 82, sideSlot: 82, botSlot: 82, rgb: [64, 154, 88] }, // seagrass
  { id: 79, shape: 'plant', topSlot: 83, sideSlot: 83, botSlot: 83, rgb: [62, 128, 64] }, // kelp
  { id: 80, shape: 'cube', topSlot: 84, sideSlot: 84, botSlot: 84, rgb: [150, 82, 68] }, // bricks
  { id: 81, shape: 'cutout_cube', topSlot: 85, sideSlot: 85, botSlot: 85, rgb: [194, 228, 238] }, // glass
  // Fixed crafting_table: grid top, saw/tools front ONLY, hammer/pliers side, oak plank bottom
  { id: 82, shape: 'cube', topSlot: 86, frontSlot: 87, sideSlot: 179, botSlot: 38, rgb: [168, 122, 78] },
  // Fixed furnace: ONLY 1 front face on facing side, smooth stone sides/top/bottom!
  { id: 83, shape: 'cube', topSlot: 88, frontSlot: 89, sideSlot: 178, botSlot: 88, rgb: [118, 118, 120] },
  { id: 84, shape: 'cube', topSlot: 90, sideSlot: 91, botSlot: 90, rgb: [138, 108, 72] }, // barrel
  // Fixed torch & lantern: real 3D geometry, NO intersecting 2D sprite X-crosses!
  { id: 85, shape: 'torch', topSlot: 92, sideSlot: 92, botSlot: 92, rgb: [254, 212, 108], emissive: true, variant: 'normal' },
  { id: 86, shape: 'lantern', topSlot: 93, sideSlot: 93, botSlot: 93, rgb: [248, 196, 98], emissive: true, variant: 'normal' },
  { id: 87, shape: 'campfire', topSlot: 94, sideSlot: 94, botSlot: 94, rgb: [238, 142, 48], emissive: true, variant: 'normal' },
  { id: 88, shape: 'cube', topSlot: 95, sideSlot: 96, botSlot: 95, rgb: [208, 176, 48] }, // hay_block
  { id: 89, shape: 'cube', topSlot: 97, frontSlot: 98, sideSlot: 97, botSlot: 97, rgb: [216, 126, 24] }, // pumpkin
  { id: 90, shape: 'cube', topSlot: 99, sideSlot: 99, botSlot: 99, rgb: [132, 174, 44] }, // melon
  { id: 91, shape: 'slab', topSlot: 38, sideSlot: 38, botSlot: 38, rgb: [162, 130, 78] }, // oak_slab
  { id: 92, shape: 'slab', topSlot: 44, sideSlot: 44, botSlot: 44, rgb: [114, 84, 48] }, // spruce_slab
  { id: 93, shape: 'slab', topSlot: 41, sideSlot: 41, botSlot: 41, rgb: [192, 175, 121] }, // birch_slab
  { id: 94, shape: 'slab', topSlot: 12, sideSlot: 12, botSlot: 12, rgb: [112, 112, 114] }, // cobble_slab
  { id: 95, shape: 'slab', topSlot: 14, sideSlot: 14, botSlot: 14, rgb: [122, 122, 124] }, // stone_brick_slab
  { id: 96, shape: 'stair', topSlot: 38, sideSlot: 38, botSlot: 38, rgb: [162, 130, 78] }, // oak_stairs
  { id: 97, shape: 'stair', topSlot: 44, sideSlot: 44, botSlot: 44, rgb: [114, 84, 48] }, // spruce_stairs
  { id: 98, shape: 'stair', topSlot: 41, sideSlot: 41, botSlot: 41, rgb: [192, 175, 121] }, // birch_stairs
  { id: 99, shape: 'stair', topSlot: 12, sideSlot: 12, botSlot: 12, rgb: [112, 112, 114] }, // cobble_stairs
  { id: 100, shape: 'stair', topSlot: 14, sideSlot: 14, botSlot: 14, rgb: [122, 122, 124] }, // stone_brick_stairs
  { id: 101, shape: 'fence', topSlot: 38, sideSlot: 38, botSlot: 38, rgb: [162, 130, 78] }, // oak_fence
  { id: 102, shape: 'fence', topSlot: 44, sideSlot: 44, botSlot: 44, rgb: [114, 84, 48] }, // spruce_fence
  { id: 103, shape: 'wall', topSlot: 12, sideSlot: 12, botSlot: 12, rgb: [112, 112, 114] }, // cobble_wall
  { id: 104, shape: 'door', topSlot: 101, sideSlot: 101, botSlot: 101, altSlot: 208, rgb: [162, 130, 78] }, // oak_door
  { id: 105, shape: 'door', topSlot: 155, sideSlot: 155, botSlot: 155, altSlot: 209, rgb: [114, 84, 48] }, // spruce_door
  { id: 106, shape: 'trapdoor', topSlot: 102, sideSlot: 102, botSlot: 102, rgb: [162, 130, 78] }, // trapdoor (oak)
  { id: 107, shape: 'cube', topSlot: 38, sideSlot: 103, botSlot: 38, rgb: [148, 112, 76] }, // bookshelf
  { id: 108, shape: 'fence', topSlot: 100, sideSlot: 100, botSlot: 100, rgb: [126, 132, 136] }, // iron_bars
  { id: 109, shape: 'cube', topSlot: 105, sideSlot: 105, botSlot: 105, rgb: [98, 98, 102] }, // coal_ore
  { id: 110, shape: 'cube', topSlot: 106, sideSlot: 106, botSlot: 106, rgb: [142, 128, 120] }, // iron_ore
  { id: 111, shape: 'cube', topSlot: 107, sideSlot: 107, botSlot: 107, rgb: [138, 126, 108] }, // copper_ore
  { id: 112, shape: 'cube', topSlot: 108, sideSlot: 108, botSlot: 108, rgb: [168, 152, 92] }, // gold_ore
  { id: 113, shape: 'cube', topSlot: 109, sideSlot: 109, botSlot: 109, rgb: [98, 168, 178] }, // diamond_ore
  { id: 114, shape: 'cube', topSlot: 110, sideSlot: 110, botSlot: 110, rgb: [154, 92, 92] }, // redstone_ore
  { id: 115, shape: 'cube', topSlot: 111, sideSlot: 111, botSlot: 111, rgb: [96, 114, 158] }, // lapis_ore
  { id: 116, shape: 'cube', topSlot: 112, sideSlot: 112, botSlot: 112, rgb: [98, 158, 112] }, // emerald_ore
  { id: 117, shape: 'cube', topSlot: 113, sideSlot: 113, botSlot: 113, rgb: [192, 107, 79] }, // copper_block
  { id: 118, shape: 'cube', topSlot: 114, sideSlot: 114, botSlot: 114, rgb: [154, 124, 96] }, // exposed_copper
  { id: 119, shape: 'cube', topSlot: 115, sideSlot: 115, botSlot: 115, rgb: [106, 152, 108] }, // weathered_copper
  { id: 120, shape: 'cube', topSlot: 116, sideSlot: 116, botSlot: 116, rgb: [82, 162, 132] }, // oxidized_copper
  { id: 121, shape: 'cube', topSlot: 117, sideSlot: 117, botSlot: 117, rgb: [18, 42, 48] }, // sculk
  { id: 122, shape: 'cube', topSlot: 118, sideSlot: 118, botSlot: 118, rgb: [112, 44, 44] }, // netherrack
  { id: 123, shape: 'cube', topSlot: 119, sideSlot: 119, botSlot: 119, rgb: [56, 28, 34] }, // nether_bricks
  { id: 124, shape: 'cube', topSlot: 120, sideSlot: 118, botSlot: 118, rgb: [156, 34, 46] }, // crimson_nylium
  { id: 125, shape: 'cube', topSlot: 121, sideSlot: 118, botSlot: 118, rgb: [26, 134, 122] }, // warped_nylium
  { id: 126, shape: 'cube', topSlot: 122, sideSlot: 122, botSlot: 122, rgb: [82, 64, 52] }, // soul_sand
  { id: 127, shape: 'cube', topSlot: 123, sideSlot: 123, botSlot: 123, rgb: [76, 60, 48] }, // soul_soil
  { id: 128, shape: 'cube', topSlot: 124, sideSlot: 124, botSlot: 124, rgb: [74, 74, 82] }, // basalt
  { id: 129, shape: 'cube', topSlot: 125, sideSlot: 125, botSlot: 125, rgb: [48, 46, 54] }, // blackstone
  { id: 130, shape: 'cube', topSlot: 126, sideSlot: 126, botSlot: 126, rgb: [238, 198, 114], emissive: true }, // glowstone
  { id: 131, shape: 'cube', topSlot: 127, sideSlot: 127, botSlot: 127, rgb: [242, 148, 78], emissive: true }, // shroomlight
  { id: 132, shape: 'cube', topSlot: 128, sideSlot: 128, botSlot: 128, rgb: [220, 217, 158] }, // end_stone
  { id: 133, shape: 'cube', topSlot: 129, sideSlot: 129, botSlot: 129, rgb: [214, 211, 152] }, // end_stone_bricks
  { id: 134, shape: 'cube', topSlot: 130, sideSlot: 130, botSlot: 130, rgb: [168, 121, 168] }, // purpur_block
  { id: 135, shape: 'cube', topSlot: 131, sideSlot: 131, botSlot: 131, rgb: [152, 92, 67] }, // terracotta
  { id: 136, shape: 'cube', topSlot: 132, sideSlot: 132, botSlot: 132, rgb: [233, 236, 236] }, // white_wool
  { id: 137, shape: 'cube', topSlot: 133, sideSlot: 133, botSlot: 133, rgb: [161, 39, 34] }, // red_wool
  { id: 138, shape: 'cube', topSlot: 134, sideSlot: 134, botSlot: 134, rgb: [53, 57, 157] }, // blue_wool
  { id: 139, shape: 'cube', topSlot: 135, sideSlot: 135, botSlot: 135, rgb: [248, 198, 39] }, // yellow_wool
  { id: 140, shape: 'cube', topSlot: 136, sideSlot: 136, botSlot: 136, rgb: [114, 71, 40] }, // brown_wool
  { id: 141, shape: 'cube', topSlot: 137, sideSlot: 137, botSlot: 137, rgb: [62, 68, 71] }, // gray_wool
  { id: 142, shape: 'cube', topSlot: 138, sideSlot: 138, botSlot: 138, rgb: [20, 21, 25] }, // black_wool
  { id: 143, shape: 'cube', topSlot: 139, sideSlot: 139, botSlot: 139, rgb: [84, 109, 27] }, // green_wool
  { id: 144, shape: 'cube', topSlot: 140, sideSlot: 140, botSlot: 140, rgb: [21, 137, 145] }, // cyan_wool
  { id: 145, shape: 'cube', topSlot: 141, sideSlot: 141, botSlot: 141, rgb: [240, 118, 19] }, // orange_wool
  { id: 146, shape: 'cube', topSlot: 142, sideSlot: 142, botSlot: 142, rgb: [136, 103, 79] }, // mud_bricks
  { id: 147, shape: 'cube', topSlot: 143, sideSlot: 143, botSlot: 143, rgb: [98, 102, 94] }, // tuff_bricks
  { id: 148, shape: 'cube', topSlot: 144, sideSlot: 144, botSlot: 144, rgb: [98, 162, 146] }, // prismarine
  { id: 149, shape: 'cube', topSlot: 145, sideSlot: 145, botSlot: 145, rgb: [134, 98, 192] }, // amethyst_block
  { id: 150, shape: 'fence', topSlot: 147, sideSlot: 146, botSlot: 147, rgb: [86, 136, 52] }, // cactus
  { id: 151, shape: 'cube', topSlot: 158, sideSlot: 158, botSlot: 158, rgb: [162, 74, 34], emissive: true }, // magma
  { id: 152, shape: 'cube', topSlot: 159, sideSlot: 159, botSlot: 159, rgb: [142, 144, 144] }, // polished_andesite
  { id: 153, shape: 'cube', topSlot: 160, sideSlot: 160, botSlot: 160, rgb: [158, 158, 158] }, // smooth_stone
  { id: 154, shape: 'plant', topSlot: 161, sideSlot: 161, botSlot: 161, rgb: [108, 156, 62] }, // oak_sapling
  { id: 155, shape: 'plant', topSlot: 162, sideSlot: 162, botSlot: 162, rgb: [126, 168, 78] }, // birch_sapling
  { id: 156, shape: 'cube', topSlot: 37, sideSlot: 163, botSlot: 37, rgb: [176, 144, 90] }, // stripped_oak
  { id: 157, shape: 'cube', topSlot: 40, sideSlot: 164, botSlot: 40, rgb: [204, 188, 132] }, // stripped_birch
  { id: 158, shape: 'cube', topSlot: 43, sideSlot: 165, botSlot: 43, rgb: [118, 90, 56] }, // stripped_spruce
  // Fixed chest: real 3D chest model with lid + clasp (NOT barrel!)
  { id: 159, shape: 'chest', topSlot: 186, frontSlot: 188, sideSlot: 187, botSlot: 186, altSlot: 277, rgb: [162, 118, 62], variant: 'normal' },
  { id: 160, shape: 'plant', topSlot: 156, sideSlot: 156, botSlot: 156, rgb: [108, 168, 76] }, // bush
  { id: 161, shape: 'plant', topSlot: 157, sideSlot: 157, botSlot: 157, rgb: [94, 154, 62] }, // vine

  // === MCV2 IDs 162..174 (preserved!) ===
  { id: 162, shape: 'trapdoor', topSlot: 167, sideSlot: 167, botSlot: 167, rgb: [114, 84, 48] }, // spruce_trapdoor
  { id: 163, shape: 'trapdoor', topSlot: 102, sideSlot: 102, botSlot: 102, rgb: [162, 130, 78] }, // oak_trapdoor
  { id: 164, shape: 'trapdoor', topSlot: 168, sideSlot: 168, botSlot: 168, rgb: [192, 175, 121] }, // birch_trapdoor
  { id: 165, shape: 'slab', topSlot: 46, sideSlot: 46, botSlot: 46, rgb: [66, 43, 20] }, // dark_oak_slab
  { id: 166, shape: 'stair', topSlot: 46, sideSlot: 46, botSlot: 46, rgb: [66, 43, 20] }, // dark_oak_stairs
  { id: 167, shape: 'fence', topSlot: 46, sideSlot: 46, botSlot: 46, rgb: [66, 43, 20] }, // dark_oak_fence
  { id: 168, shape: 'fence', topSlot: 41, sideSlot: 41, botSlot: 41, rgb: [192, 175, 121] }, // birch_fence
  { id: 169, shape: 'wall', topSlot: 14, sideSlot: 14, botSlot: 14, rgb: [122, 122, 124] }, // stone_brick_wall
  { id: 170, shape: 'slab', topSlot: 15, sideSlot: 15, botSlot: 15, rgb: [76, 78, 84] }, // deepslate_slab
  { id: 171, shape: 'stair', topSlot: 15, sideSlot: 15, botSlot: 15, rgb: [76, 78, 84] }, // deepslate_stairs
  { id: 172, shape: 'slab', topSlot: 21, sideSlot: 21, botSlot: 21, rgb: [232, 228, 222] }, // quartz_slab
  { id: 173, shape: 'stair', topSlot: 21, sideSlot: 21, botSlot: 21, rgb: [232, 228, 222] }, // quartz_stairs
  { id: 174, shape: 'flower_cluster', topSlot: 169, sideSlot: 169, botSlot: 169, rgb: [244, 178, 212], variant: 'pink_petals' },

  // === MCV3 IDs 175..182: All 8 Deepslate Ores ===
  { id: 175, shape: 'cube', topSlot: 170, sideSlot: 170, botSlot: 170, rgb: [66, 68, 74] }, // deepslate_coal_ore
  { id: 176, shape: 'cube', topSlot: 171, sideSlot: 171, botSlot: 171, rgb: [112, 98, 92] }, // deepslate_iron_ore
  { id: 177, shape: 'cube', topSlot: 172, sideSlot: 172, botSlot: 172, rgb: [116, 102, 84] }, // deepslate_copper_ore
  { id: 178, shape: 'cube', topSlot: 173, sideSlot: 173, botSlot: 173, rgb: [148, 128, 66] }, // deepslate_gold_ore
  { id: 179, shape: 'cube', topSlot: 174, sideSlot: 174, botSlot: 174, rgb: [72, 148, 158] }, // deepslate_diamond_ore
  { id: 180, shape: 'cube', topSlot: 175, sideSlot: 175, botSlot: 175, rgb: [132, 62, 62] }, // deepslate_redstone_ore
  { id: 181, shape: 'cube', topSlot: 176, sideSlot: 176, botSlot: 176, rgb: [66, 84, 142] }, // deepslate_lapis_ore
  { id: 182, shape: 'cube', topSlot: 177, sideSlot: 177, botSlot: 177, rgb: [62, 138, 86] }, // deepslate_emerald_ore

  // === Workstations & Chest Variants (IDs 183..195) ===
  { id: 183, shape: 'cube', topSlot: 182, frontSlot: 180, sideSlot: 181, botSlot: 88, rgb: [98, 94, 88] }, // smoker
  { id: 184, shape: 'cube', topSlot: 185, frontSlot: 183, sideSlot: 184, botSlot: 185, rgb: [86, 88, 92] }, // blast_furnace
  { id: 185, shape: 'chest', topSlot: 186, frontSlot: 192, sideSlot: 187, botSlot: 186, altSlot: 277, rgb: [162, 118, 62], variant: 'trapped' }, // trapped_chest
  { id: 186, shape: 'chest', topSlot: 189, frontSlot: 191, sideSlot: 190, botSlot: 189, altSlot: 278, rgb: [34, 62, 66], emissive: false, variant: 'ender' }, // ender_chest
  { id: 187, shape: 'cube', topSlot: 38, frontSlot: 193, sideSlot: 38, botSlot: 38, rgb: [162, 130, 78] }, // chiseled_bookshelf
  { id: 188, shape: 'cube', topSlot: 194, frontSlot: 194, sideSlot: 38, botSlot: 38, rgb: [162, 124, 72] }, // lectern
  { id: 189, shape: 'cube', topSlot: 38, frontSlot: 195, sideSlot: 38, botSlot: 38, rgb: [152, 120, 78] }, // loom
  { id: 190, shape: 'cube', topSlot: 196, frontSlot: 197, sideSlot: 197, botSlot: 38, rgb: [68, 66, 78] }, // smithing_table
  { id: 191, shape: 'cube', topSlot: 198, frontSlot: 46, sideSlot: 46, botSlot: 46, rgb: [108, 86, 62] }, // cartography_table
  { id: 192, shape: 'cube', topSlot: 199, frontSlot: 41, sideSlot: 41, botSlot: 41, rgb: [196, 178, 126] }, // fletching_table
  { id: 193, shape: 'slab', topSlot: 270, frontSlot: 271, sideSlot: 271, botSlot: 153, rgb: [134, 132, 130] }, // stonecutter
  { id: 194, shape: 'cube', topSlot: 273, frontSlot: 272, sideSlot: 272, botSlot: 44, rgb: [122, 92, 54] }, // composter
  { id: 195, shape: 'cube', topSlot: 274, sideSlot: 274, botSlot: 274, rgb: [136, 136, 138] }, // grindstone

  // === Torches, Lanterns, Lever, Leaf Litter & Rails (IDs 196..208) ===
  { id: 196, shape: 'wall_torch', topSlot: 92, sideSlot: 92, botSlot: 92, rgb: [254, 212, 108], emissive: true, variant: 'normal' }, // wall_torch
  { id: 197, shape: 'torch', topSlot: 265, sideSlot: 265, botSlot: 265, rgb: [96, 232, 240], emissive: true, variant: 'soul' }, // soul_torch
  { id: 198, shape: 'wall_torch', topSlot: 265, sideSlot: 265, botSlot: 265, rgb: [96, 232, 240], emissive: true, variant: 'soul' }, // soul_wall_torch
  { id: 199, shape: 'torch', topSlot: 266, sideSlot: 266, botSlot: 266, rgb: [255, 72, 54], emissive: true, variant: 'redstone' }, // redstone_torch
  { id: 200, shape: 'wall_torch', topSlot: 266, sideSlot: 266, botSlot: 266, rgb: [255, 72, 54], emissive: true, variant: 'redstone' }, // redstone_wall_torch
  { id: 201, shape: 'lantern', topSlot: 268, sideSlot: 268, botSlot: 268, rgb: [98, 224, 238], emissive: true, variant: 'soul' }, // soul_lantern
  { id: 202, shape: 'lever', topSlot: 279, sideSlot: 280, botSlot: 279, rgb: [122, 118, 112] }, // lever
  { id: 203, shape: 'leaf_litter', topSlot: 252, sideSlot: 252, botSlot: 252, rgb: [148, 102, 58] }, // leaf_litter (1-2px height variation!)
  { id: 204, shape: 'rail', topSlot: 248, sideSlot: 248, botSlot: 248, rgb: [138, 128, 112], variant: 'normal' }, // rail
  { id: 205, shape: 'rail', topSlot: 249, sideSlot: 249, botSlot: 249, rgb: [212, 174, 72], variant: 'powered' }, // powered_rail
  { id: 206, shape: 'rail', topSlot: 250, sideSlot: 250, botSlot: 250, rgb: [176, 86, 72], variant: 'detector' }, // detector_rail
  { id: 207, shape: 'rail', topSlot: 251, sideSlot: 251, botSlot: 251, rgb: [168, 72, 62], variant: 'activator' }, // activator_rail
  { id: 208, shape: 'crop', topSlot: 78, sideSlot: 78, botSlot: 78, rgb: [142, 62, 68], variant: 'beetroots' }, // beetroots

  // === Extra Flowers & Saplings (IDs 209..220) ===
  { id: 209, shape: 'plant', topSlot: 256, sideSlot: 256, botSlot: 256, rgb: [242, 240, 224] }, // oxeye_daisy
  { id: 210, shape: 'plant', topSlot: 257, sideSlot: 257, botSlot: 257, rgb: [72, 112, 224] }, // cornflower
  { id: 211, shape: 'plant', topSlot: 258, sideSlot: 258, botSlot: 258, rgb: [238, 242, 240] }, // lily_of_the_valley
  { id: 212, shape: 'plant', topSlot: 259, sideSlot: 259, botSlot: 259, rgb: [188, 122, 226] }, // allium
  { id: 213, shape: 'plant', topSlot: 260, sideSlot: 260, botSlot: 260, rgb: [224, 58, 52] }, // red_tulip
  { id: 214, shape: 'plant', topSlot: 261, sideSlot: 261, botSlot: 261, rgb: [236, 124, 38] }, // orange_tulip
  { id: 215, shape: 'plant', topSlot: 262, sideSlot: 262, botSlot: 262, rgb: [242, 242, 244] }, // white_tulip
  { id: 216, shape: 'plant', topSlot: 263, sideSlot: 263, botSlot: 263, rgb: [238, 152, 186] }, // pink_tulip
  { id: 217, shape: 'plant', topSlot: 253, sideSlot: 253, botSlot: 253, rgb: [78, 118, 72] }, // spruce_sapling
  { id: 218, shape: 'plant', topSlot: 254, sideSlot: 254, botSlot: 254, rgb: [238, 168, 198] }, // cherry_sapling
  { id: 219, shape: 'plant', topSlot: 255, sideSlot: 255, botSlot: 255, rgb: [108, 134, 62] }, // dark_oak_sapling
  { id: 220, shape: 'campfire', topSlot: 94, sideSlot: 94, botSlot: 94, rgb: [98, 224, 238], emissive: true, variant: 'soul' }, // soul_campfire

  // === All Wood Trapdoors (IDs 221..228; oak=163, spruce=162, birch=164) ===
  { id: 221, shape: 'trapdoor', topSlot: 200, sideSlot: 200, botSlot: 200, rgb: [66, 43, 20] }, // dark_oak_trapdoor
  { id: 222, shape: 'trapdoor', topSlot: 201, sideSlot: 201, botSlot: 201, rgb: [160, 115, 80] }, // jungle_trapdoor
  { id: 223, shape: 'trapdoor', topSlot: 202, sideSlot: 202, botSlot: 202, rgb: [168, 90, 50] }, // acacia_trapdoor
  { id: 224, shape: 'trapdoor', topSlot: 203, sideSlot: 203, botSlot: 203, rgb: [226, 178, 172] }, // cherry_trapdoor
  { id: 225, shape: 'trapdoor', topSlot: 204, sideSlot: 204, botSlot: 204, rgb: [117, 54, 48] }, // mangrove_trapdoor
  { id: 226, shape: 'trapdoor', topSlot: 205, sideSlot: 205, botSlot: 205, rgb: [193, 173, 80] }, // bamboo_trapdoor
  { id: 227, shape: 'trapdoor', topSlot: 206, sideSlot: 206, botSlot: 206, rgb: [227, 217, 212] }, // pale_oak_trapdoor
  { id: 228, shape: 'trapdoor', topSlot: 207, sideSlot: 207, botSlot: 207, rgb: [212, 214, 218] }, // iron_trapdoor

  // === All Wood Doors (IDs 229..237; oak=104, spruce=105) ===
  { id: 229, shape: 'door', topSlot: 210, sideSlot: 210, botSlot: 210, altSlot: 211, rgb: [192, 175, 121] }, // birch_door
  { id: 230, shape: 'door', topSlot: 212, sideSlot: 212, botSlot: 212, altSlot: 213, rgb: [66, 43, 20] }, // dark_oak_door
  { id: 231, shape: 'door', topSlot: 214, sideSlot: 214, botSlot: 214, altSlot: 215, rgb: [160, 115, 80] }, // jungle_door
  { id: 232, shape: 'door', topSlot: 216, sideSlot: 216, botSlot: 216, altSlot: 217, rgb: [168, 90, 50] }, // acacia_door
  { id: 233, shape: 'door', topSlot: 218, sideSlot: 218, botSlot: 218, altSlot: 219, rgb: [226, 178, 172] }, // cherry_door
  { id: 234, shape: 'door', topSlot: 220, sideSlot: 220, botSlot: 220, altSlot: 221, rgb: [117, 54, 48] }, // mangrove_door
  { id: 235, shape: 'door', topSlot: 222, sideSlot: 222, botSlot: 222, altSlot: 223, rgb: [193, 173, 80] }, // bamboo_door
  { id: 236, shape: 'door', topSlot: 224, sideSlot: 224, botSlot: 224, altSlot: 225, rgb: [227, 217, 212] }, // pale_oak_door
  { id: 237, shape: 'door', topSlot: 226, sideSlot: 226, botSlot: 226, altSlot: 227, rgb: [216, 218, 222] }, // iron_door

  // === Additional Wood Fences (IDs 238..243; oak=101, spruce=102, birch=168, dark_oak=167) ===
  { id: 238, shape: 'fence', topSlot: 48, sideSlot: 48, botSlot: 48, rgb: [160, 115, 80] }, // jungle_fence
  { id: 239, shape: 'fence', topSlot: 50, sideSlot: 50, botSlot: 50, rgb: [168, 90, 50] }, // acacia_fence
  { id: 240, shape: 'fence', topSlot: 52, sideSlot: 52, botSlot: 52, rgb: [226, 178, 172] }, // cherry_fence
  { id: 241, shape: 'fence', topSlot: 54, sideSlot: 54, botSlot: 54, rgb: [117, 54, 48] }, // mangrove_fence
  { id: 242, shape: 'fence', topSlot: 55, sideSlot: 55, botSlot: 55, rgb: [193, 173, 80] }, // bamboo_fence
  { id: 243, shape: 'fence', topSlot: 57, sideSlot: 57, botSlot: 57, rgb: [227, 217, 212] }, // pale_oak_fence

  // === All Wood Fence Gates (IDs 244..253) ===
  { id: 244, shape: 'fence_gate', topSlot: 38, sideSlot: 38, botSlot: 38, rgb: [162, 130, 78] }, // oak_fence_gate
  { id: 245, shape: 'fence_gate', topSlot: 44, sideSlot: 44, botSlot: 44, rgb: [114, 84, 48] }, // spruce_fence_gate
  { id: 246, shape: 'fence_gate', topSlot: 41, sideSlot: 41, botSlot: 41, rgb: [192, 175, 121] }, // birch_fence_gate
  { id: 247, shape: 'fence_gate', topSlot: 46, sideSlot: 46, botSlot: 46, rgb: [66, 43, 20] }, // dark_oak_fence_gate
  { id: 248, shape: 'fence_gate', topSlot: 48, sideSlot: 48, botSlot: 48, rgb: [160, 115, 80] }, // jungle_fence_gate
  { id: 249, shape: 'fence_gate', topSlot: 50, sideSlot: 50, botSlot: 50, rgb: [168, 90, 50] }, // acacia_fence_gate
  { id: 250, shape: 'fence_gate', topSlot: 52, sideSlot: 52, botSlot: 52, rgb: [226, 178, 172] }, // cherry_fence_gate
  { id: 251, shape: 'fence_gate', topSlot: 54, sideSlot: 54, botSlot: 54, rgb: [117, 54, 48] }, // mangrove_fence_gate
  { id: 252, shape: 'fence_gate', topSlot: 55, sideSlot: 55, botSlot: 55, rgb: [193, 173, 80] }, // bamboo_fence_gate
  { id: 253, shape: 'fence_gate', topSlot: 57, sideSlot: 57, botSlot: 57, rgb: [227, 217, 212] }, // pale_oak_fence_gate

  // === Additional Wood Slabs (IDs 254..259; oak=91, spruce=92, birch=93, dark_oak=165) ===
  { id: 254, shape: 'slab', topSlot: 48, sideSlot: 48, botSlot: 48, rgb: [160, 115, 80] }, // jungle_slab
  { id: 255, shape: 'slab', topSlot: 50, sideSlot: 50, botSlot: 50, rgb: [168, 90, 50] }, // acacia_slab
  { id: 256, shape: 'slab', topSlot: 52, sideSlot: 52, botSlot: 52, rgb: [226, 178, 172] }, // cherry_slab
  { id: 257, shape: 'slab', topSlot: 54, sideSlot: 54, botSlot: 54, rgb: [117, 54, 48] }, // mangrove_slab
  { id: 258, shape: 'slab', topSlot: 55, sideSlot: 55, botSlot: 55, rgb: [193, 173, 80] }, // bamboo_slab
  { id: 259, shape: 'slab', topSlot: 57, sideSlot: 57, botSlot: 57, rgb: [227, 217, 212] }, // pale_oak_slab

  // === Additional Wood Stairs (IDs 260..265; oak=96, spruce=97, birch=98, dark_oak=166) ===
  { id: 260, shape: 'stair', topSlot: 48, sideSlot: 48, botSlot: 48, rgb: [160, 115, 80] }, // jungle_stairs
  { id: 261, shape: 'stair', topSlot: 50, sideSlot: 50, botSlot: 50, rgb: [168, 90, 50] }, // acacia_stairs
  { id: 262, shape: 'stair', topSlot: 52, sideSlot: 52, botSlot: 52, rgb: [226, 178, 172] }, // cherry_stairs
  { id: 263, shape: 'stair', topSlot: 54, sideSlot: 54, botSlot: 54, rgb: [117, 54, 48] }, // mangrove_stairs
  { id: 264, shape: 'stair', topSlot: 55, sideSlot: 55, botSlot: 55, rgb: [193, 173, 80] }, // bamboo_stairs
  { id: 265, shape: 'stair', topSlot: 57, sideSlot: 57, botSlot: 57, rgb: [227, 217, 212] }, // pale_oak_stairs

  // === Buttons (IDs 266..277) ===
  { id: 266, shape: 'button', topSlot: 38, sideSlot: 38, botSlot: 38, rgb: [162, 130, 78] }, // oak_button
  { id: 267, shape: 'button', topSlot: 44, sideSlot: 44, botSlot: 44, rgb: [114, 84, 48] }, // spruce_button
  { id: 268, shape: 'button', topSlot: 41, sideSlot: 41, botSlot: 41, rgb: [192, 175, 121] }, // birch_button
  { id: 269, shape: 'button', topSlot: 46, sideSlot: 46, botSlot: 46, rgb: [66, 43, 20] }, // dark_oak_button
  { id: 270, shape: 'button', topSlot: 48, sideSlot: 48, botSlot: 48, rgb: [160, 115, 80] }, // jungle_button
  { id: 271, shape: 'button', topSlot: 50, sideSlot: 50, botSlot: 50, rgb: [168, 90, 50] }, // acacia_button
  { id: 272, shape: 'button', topSlot: 52, sideSlot: 52, botSlot: 52, rgb: [226, 178, 172] }, // cherry_button
  { id: 273, shape: 'button', topSlot: 54, sideSlot: 54, botSlot: 54, rgb: [117, 54, 48] }, // mangrove_button
  { id: 274, shape: 'button', topSlot: 55, sideSlot: 55, botSlot: 55, rgb: [193, 173, 80] }, // bamboo_button
  { id: 275, shape: 'button', topSlot: 57, sideSlot: 57, botSlot: 57, rgb: [227, 217, 212] }, // pale_oak_button
  { id: 276, shape: 'button', topSlot: 11, sideSlot: 11, botSlot: 11, rgb: [126, 126, 128] }, // stone_button
  { id: 277, shape: 'button', topSlot: 125, sideSlot: 125, botSlot: 125, rgb: [48, 46, 54] }, // polished_blackstone_button

  // === Shelves (all 10 woods, IDs 278..287) ===
  { id: 278, shape: 'shelf', topSlot: 38, sideSlot: 38, botSlot: 38, rgb: [162, 130, 78] }, // oak_shelf
  { id: 279, shape: 'shelf', topSlot: 44, sideSlot: 44, botSlot: 44, rgb: [114, 84, 48] }, // spruce_shelf
  { id: 280, shape: 'shelf', topSlot: 41, sideSlot: 41, botSlot: 41, rgb: [192, 175, 121] }, // birch_shelf
  { id: 281, shape: 'shelf', topSlot: 46, sideSlot: 46, botSlot: 46, rgb: [66, 43, 20] }, // dark_oak_shelf
  { id: 282, shape: 'shelf', topSlot: 48, sideSlot: 48, botSlot: 48, rgb: [160, 115, 80] }, // jungle_shelf
  { id: 283, shape: 'shelf', topSlot: 50, sideSlot: 50, botSlot: 50, rgb: [168, 90, 50] }, // acacia_shelf
  { id: 284, shape: 'shelf', topSlot: 52, sideSlot: 52, botSlot: 52, rgb: [226, 178, 172] }, // cherry_shelf
  { id: 285, shape: 'shelf', topSlot: 54, sideSlot: 54, botSlot: 54, rgb: [117, 54, 48] }, // mangrove_shelf
  { id: 286, shape: 'shelf', topSlot: 55, sideSlot: 55, botSlot: 55, rgb: [193, 173, 80] }, // bamboo_shelf
  { id: 287, shape: 'shelf', topSlot: 57, sideSlot: 57, botSlot: 57, rgb: [227, 217, 212] }, // pale_oak_shelf

  // === All 16 Carpets (IDs 288..303 in canonical MC_DYE_COLORS order) ===
  ...MC_DYE_COLORS.map(
    (d): VoxelMaterialDef => ({
      id: 288 + d.idx,
      shape: 'carpet',
      topSlot: DYE_SLOT_BASE + d.idx,
      sideSlot: DYE_SLOT_BASE + d.idx,
      botSlot: DYE_SLOT_BASE + d.idx,
      rgb: d.rgb,
      dyeIdx: d.idx,
    }),
  ),

  // === All 16 Beds (IDs 304..319 in canonical MC_DYE_COLORS order) ===
  ...MC_DYE_COLORS.map(
    (d): VoxelMaterialDef => ({
      id: 304 + d.idx,
      shape: 'bed',
      topSlot: DYE_SLOT_BASE + d.idx,
      sideSlot: 38, // oak frame
      botSlot: 38,
      altSlot: 276, // white pillow
      rgb: d.rgb,
      dyeIdx: d.idx,
    }),
  ),

  // === All 16 Banners (IDs 320..335 in canonical MC_DYE_COLORS order) ===
  ...MC_DYE_COLORS.map(
    (d): VoxelMaterialDef => ({
      id: 320 + d.idx,
      shape: 'banner',
      topSlot: DYE_SLOT_BASE + d.idx,
      sideSlot: 38, // oak pole
      botSlot: 38,
      altSlot: 275, // pattern overlay base
      rgb: d.rgb,
      dyeIdx: d.idx,
    }),
  ),

  // === All 16 Wool Blocks (additional missing colors IDs 336..341) ===
  ...([1, 2, 3, 5, 6, 8, 10] as const).map(
    (dIdx, offset): VoxelMaterialDef => ({
      id: 336 + offset,
      shape: 'cube',
      topSlot: DYE_SLOT_BASE + dIdx,
      sideSlot: DYE_SLOT_BASE + dIdx,
      botSlot: DYE_SLOT_BASE + dIdx,
      rgb: MC_DYE_COLORS[dIdx].rgb,
      dyeIdx: dIdx,
    }),
  ),

  // === Extra Walls & Metal Blocks (IDs 343..350) ===
  { id: 343, shape: 'wall', topSlot: 16, sideSlot: 16, botSlot: 16, rgb: [72, 74, 80] }, // cobbled_deepslate_wall
  { id: 344, shape: 'cube', topSlot: 282, sideSlot: 282, botSlot: 282, rgb: [220, 222, 226] }, // iron_block
  { id: 345, shape: 'cube', topSlot: 283, sideSlot: 283, botSlot: 283, rgb: [246, 208, 62] }, // gold_block
  { id: 346, shape: 'cube', topSlot: 284, sideSlot: 284, botSlot: 284, rgb: [98, 236, 228] }, // diamond_block
  { id: 347, shape: 'cube', topSlot: 285, sideSlot: 285, botSlot: 285, rgb: [42, 204, 88] }, // emerald_block
  { id: 348, shape: 'cube', topSlot: 286, sideSlot: 286, botSlot: 286, rgb: [30, 68, 148] }, // lapis_block
  { id: 349, shape: 'slab', topSlot: 16, sideSlot: 16, botSlot: 16, rgb: [72, 74, 80] }, // cobbled_deepslate_slab
  { id: 350, shape: 'stair', topSlot: 16, sideSlot: 16, botSlot: 16, rgb: [72, 74, 80] }, // cobbled_deepslate_stairs
];

const VOXEL_MATERIAL_MAP: Record<number, VoxelMaterialDef> = Object.fromEntries(
  MAT_DEFS.map((m) => [m.id, m]),
);

const FALLBACK_MAT: VoxelMaterialDef = MAT_DEFS[8]; // stone

export function getVoxelMaterial(id: number): VoxelMaterialDef {
  return VOXEL_MATERIAL_MAP[id] ?? FALLBACK_MAT;
}

export function getAllVoxelMaterials(): readonly VoxelMaterialDef[] {
  return MAT_DEFS;
}

/**
 * Decode MCV1 (7B/voxel), MCV2 (8B/voxel), or MCV3 (11B/voxel with u16 mat + u16 state + u8 extra)
 * binary voxel patch returned by GET /api/map/mesh. Automatically handles raw gzip streams.
 */
export async function parseVoxelPatchBuffer(rawBuf: ArrayBuffer): Promise<DecodedVoxelPatch> {
  let buf = rawBuf;
  const head = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
  if (head.length >= 2 && head[0] === 0x1f && head[1] === 0x8b) {
    if (typeof DecompressionStream !== 'undefined') {
      const ds = new DecompressionStream('gzip');
      const decompressed = await new Response(new Blob([buf]).stream().pipeThrough(ds)).arrayBuffer();
      buf = decompressed;
    } else {
      throw new Error('Browser cannot decompress gzip voxel mesh stream.');
    }
  }
  if (buf.byteLength < 16) {
    throw new Error('Truncated 3D voxel mesh payload.');
  }
  const view = new DataView(buf);
  const magic = String.fromCharCode(
    view.getUint8(0),
    view.getUint8(1),
    view.getUint8(2),
    view.getUint8(3),
  );
  if (magic !== 'MCV1' && magic !== 'MCV2' && magic !== 'MCV3') {
    throw new Error(`Unexpected mesh payload header "${magic}".`);
  }
  const isV3 = magic === 'MCV3';
  const isV2 = magic === 'MCV2';
  const recSize = isV3 ? 11 : isV2 ? 8 : 7;
  const px = view.getInt32(4, true);
  const pz = view.getInt32(8, true);
  const count = view.getUint32(12, true);
  const bytes = new Uint8Array(buf);
  const maxRecs = Math.min(count, Math.floor((buf.byteLength - 16) / recSize));

  const lx = new Uint8Array(maxRecs);
  const lz = new Uint8Array(maxRecs);
  const y = new Int16Array(maxRecs);
  const mat = new Uint16Array(maxRecs);
  const mask = new Uint8Array(maxRecs);
  const light = new Uint8Array(maxRecs);
  const state = isV2 || isV3 ? new Uint16Array(maxRecs) : undefined;
  const extra = isV3 ? new Uint8Array(maxRecs) : undefined;

  let off = 16;
  if (isV3) {
    for (let i = 0; i < maxRecs; i += 1) {
      lx[i] = bytes[off];
      lz[i] = bytes[off + 1];
      y[i] = view.getInt16(off + 2, true);
      mat[i] = view.getUint16(off + 4, true);
      mask[i] = bytes[off + 6];
      light[i] = bytes[off + 7];
      state![i] = view.getUint16(off + 8, true);
      extra![i] = bytes[off + 10];
      off += 11;
    }
  } else {
    for (let i = 0; i < maxRecs; i += 1) {
      lx[i] = bytes[off];
      lz[i] = bytes[off + 1];
      y[i] = view.getInt16(off + 2, true);
      mat[i] = bytes[off + 4];
      mask[i] = bytes[off + 5];
      light[i] = bytes[off + 6];
      if (state) state[i] = bytes[off + 7];
      off += recSize;
    }
  }

  return {
    px,
    pz,
    count: maxRecs,
    lx,
    lz,
    y,
    mat,
    mask,
    light,
    ...(state ? { state } : {}),
    ...(extra ? { extra } : {}),
  };
}

// === High-Craft 16x16 Pixel-Art Procedural Texture Synthesis ===

const FOLIAGE_SLOTS = new Set([58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68]);

const PLANK_SLOTS: Record<number, [number, number, number]> = {
  38: [162, 130, 78],  // oak
  41: [192, 175, 121], // birch
  44: [114, 84, 48],   // spruce
  46: [66, 43, 20],    // dark_oak
  48: [160, 115, 80],  // jungle
  50: [168, 90, 50],   // acacia
  52: [226, 178, 172], // cherry
  54: [117, 54, 48],   // mangrove
  55: [193, 173, 80],  // bamboo
  57: [227, 217, 212], // pale_oak
};

const ORE_SLOTS: Record<number, { base: [number, number, number]; ore: [number, number, number]; hi: [number, number, number]; deep: boolean }> = {
  105: { base: [126, 126, 128], ore: [42, 42, 46], hi: [68, 68, 74], deep: false },
  106: { base: [126, 126, 128], ore: [216, 175, 147], hi: [238, 204, 178], deep: false },
  107: { base: [126, 126, 128], ore: [224, 115, 77], hi: [122, 174, 132], deep: false },
  108: { base: [126, 126, 128], ore: [250, 214, 74], hi: [255, 240, 142], deep: false },
  109: { base: [126, 126, 128], ore: [74, 237, 217], hi: [176, 252, 244], deep: false },
  110: { base: [126, 126, 128], ore: [212, 34, 24], hi: [255, 78, 64], deep: false },
  111: { base: [126, 126, 128], ore: [34, 78, 178], hi: [86, 132, 224], deep: false },
  112: { base: [126, 126, 128], ore: [23, 198, 78], hi: [124, 242, 152], deep: false },
  // Deepslate ores (authentic dark slate stone + crisp ore clusters)
  170: { base: [74, 76, 82], ore: [32, 32, 38], hi: [56, 56, 62], deep: true },
  171: { base: [74, 76, 82], ore: [216, 175, 147], hi: [240, 208, 182], deep: true },
  172: { base: [74, 76, 82], ore: [224, 115, 77], hi: [106, 172, 128], deep: true },
  173: { base: [74, 76, 82], ore: [250, 214, 74], hi: [255, 242, 152], deep: true },
  174: { base: [74, 76, 82], ore: [74, 237, 217], hi: [188, 255, 248], deep: true },
  175: { base: [74, 76, 82], ore: [212, 34, 24], hi: [255, 86, 68], deep: true },
  176: { base: [74, 76, 82], ore: [34, 78, 178], hi: [96, 142, 232], deep: true },
  177: { base: [74, 76, 82], ore: [23, 198, 78], hi: [134, 246, 162], deep: true },
};

const TRAPDOOR_STYLES: Record<number, { rgb: [number, number, number]; style: 'grid' | 'solid_slat' | 'birch' | 'shutter' | 'bamboo' | 'iron' | 'cherry' | 'mangrove' }> = {
  102: { rgb: [162, 130, 78], style: 'grid' },       // oak
  167: { rgb: [114, 84, 48], style: 'solid_slat' },  // spruce
  168: { rgb: [192, 175, 121], style: 'birch' },     // birch
  200: { rgb: [66, 43, 20], style: 'solid_slat' },   // dark_oak
  201: { rgb: [160, 115, 80], style: 'shutter' },    // jungle
  202: { rgb: [168, 90, 50], style: 'shutter' },     // acacia
  203: { rgb: [226, 178, 172], style: 'cherry' },    // cherry
  204: { rgb: [117, 54, 48], style: 'mangrove' },    // mangrove
  205: { rgb: [193, 173, 80], style: 'bamboo' },     // bamboo
  206: { rgb: [227, 217, 212], style: 'grid' },      // pale_oak
  207: { rgb: [212, 214, 218], style: 'iron' },      // iron
};

const DOOR_SLOTS: Record<number, { rgb: [number, number, number]; top: boolean; iron?: boolean; window?: boolean }> = {
  101: { rgb: [162, 130, 78], top: true, window: true },   // oak
  208: { rgb: [162, 130, 78], top: false },
  155: { rgb: [114, 84, 48], top: true, window: false },   // spruce
  209: { rgb: [114, 84, 48], top: false },
  210: { rgb: [192, 175, 121], top: true, window: true },  // birch
  211: { rgb: [192, 175, 121], top: false },
  212: { rgb: [66, 43, 20], top: true, window: false },    // dark_oak
  213: { rgb: [66, 43, 20], top: false },
  214: { rgb: [160, 115, 80], top: true, window: true },   // jungle
  215: { rgb: [160, 115, 80], top: false },
  216: { rgb: [168, 90, 50], top: true, window: true },    // acacia
  217: { rgb: [168, 90, 50], top: false },
  218: { rgb: [226, 178, 172], top: true, window: true },  // cherry
  219: { rgb: [226, 178, 172], top: false },
  220: { rgb: [117, 54, 48], top: true, window: true },    // mangrove
  221: { rgb: [117, 54, 48], top: false },
  222: { rgb: [193, 173, 80], top: true, window: true },   // bamboo
  223: { rgb: [193, 173, 80], top: false },
  224: { rgb: [227, 217, 212], top: true, window: true },  // pale_oak
  225: { rgb: [227, 217, 212], top: false },
  226: { rgb: [216, 218, 222], top: true, iron: true, window: true }, // iron
  227: { rgb: [216, 218, 222], top: false, iron: true },
};

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function setPx(data: Uint8ClampedArray, gx: number, gy: number, xx: number, yy: number, r: number, g: number, b: number, a = 255) {
  const idx = ((gy + yy) * ATLAS_WIDTH + (gx + xx)) * 4;
  data[idx] = clampByte(r);
  data[idx + 1] = clampByte(g);
  data[idx + 2] = clampByte(b);
  data[idx + 3] = clampByte(a);
}

function drawOreCluster(data: Uint8ClampedArray, gx: number, gy: number, spec: { base: [number, number, number]; ore: [number, number, number]; hi: [number, number, number]; deep: boolean }, seed: number) {
  // Authentic Minecraft 16x16 ore speckles (both regular stone and stratified deepslate)
  const pts: [number, number, number][] = [
    [3, 3, 0], [4, 3, 1], [3, 4, 0], [5, 4, 0],
    [10, 2, 0], [11, 2, 1], [11, 3, 0], [12, 3, 0], [10, 4, 0],
    [6, 7, 1], [7, 7, 0], [8, 7, 0], [7, 8, 0], [6, 8, 0],
    [2, 10, 0], [3, 10, 1], [3, 11, 0], [4, 11, 0],
    [11, 10, 0], [12, 10, 1], [11, 11, 0], [13, 11, 0], [12, 12, 0],
    [7, 13, 0], [8, 13, 1], [8, 14, 0],
  ];
  for (let yy = 0; yy < 16; yy += 1) {
    for (let xx = 0; xx < 16; xx += 1) {
      const h = ((xx * 37 + yy * 73 + seed * 19) ^ (xx * yy)) & 31;
      const strata = spec.deep ? Math.round(Math.sin(yy * 0.9 + (xx % 4) * 0.4) * 7) : 0;
      const delta = ((h - 15) >> 1) + strata;
      setPx(data, gx, gy, xx, yy, spec.base[0] + delta, spec.base[1] + delta, spec.base[2] + delta);
    }
  }
  for (const [px, py, isHi] of pts) {
    const col = isHi ? spec.hi : spec.ore;
    // Slight shadow pixel beneath ore vein for pop
    if (py + 1 < 16) setPx(data, gx, gy, px, py + 1, spec.base[0] - 18, spec.base[1] - 18, spec.base[2] - 18);
    setPx(data, gx, gy, px, py, col[0], col[1], col[2]);
  }
}

function drawPlanks(data: Uint8ClampedArray, gx: number, gy: number, rgb: [number, number, number], seed: number) {
  const seams = xxIsSeam((seed % 11) + 3);
  for (let yy = 0; yy < 16; yy += 1) {
    const seamY = yy === 0 || yy === 4 || yy === 8 || yy === 12;
    const band = yy >> 2;
    const seamX = seams[band];
    for (let xx = 0; xx < 16; xx += 1) {
      const isJoint = seamY || xx === seamX;
      const grain = Math.round(Math.sin((xx + band * 5) * 0.85) * 5) + (((xx * 17 + yy * 31 + seed) & 7) - 3) * 2;
      const shade = isJoint ? -30 : (band % 2 === 0 ? 4 : -4) + grain;
      setPx(data, gx, gy, xx, yy, rgb[0] + shade, rgb[1] + shade, rgb[2] + shade);
    }
  }
}

function xxIsSeam(x: number): [number, number, number, number] {
  return [x % 16, (x + 7) % 16, (x + 11) % 16, (x + 4) % 16];
}

function drawCropTexture(data: Uint8ClampedArray, gx: number, gy: number, slot: number) {
  // Wheat (77), Carrots (78), Potatoes (79)
  const isWheat = slot === 77;
  const isCarrot = slot === 78;
  for (let yy = 0; yy < 16; yy += 1) {
    for (let xx = 0; xx < 16; xx += 1) {
      const stalk = xx === 2 || xx === 5 || xx === 8 || xx === 11 || xx === 14;
      if (isWheat) {
        const sway = yy < 6 ? ((xx + yy) % 2 === 0 ? 0 : 1) : 0;
        const hit = ((xx - sway) === 2 || (xx - sway) === 5 || (xx - sway) === 8 || (xx - sway) === 11 || (xx - sway) === 14);
        if (hit && yy >= 2) {
          const ripe = yy < 9;
          const r = ripe ? 228 - yy * 4 : 158 - (yy - 9) * 8;
          const g = ripe ? 196 - yy * 4 : 148 - (yy - 9) * 6;
          const b = ripe ? 62 : 52;
          setPx(data, gx, gy, xx, yy, r + ((xx * 7) & 15) - 7, g + ((yy * 5) & 11) - 5, b);
        } else if (yy >= 4 && yy <= 8 && (xx === 3 || xx === 6 || xx === 9 || xx === 12)) {
          setPx(data, gx, gy, xx, yy, 238, 206, 78);
        } else {
          setPx(data, gx, gy, xx, yy, 0, 0, 0, 0);
        }
      } else if (isCarrot) {
        const leaf = yy >= 7 && yy <= 13 && ((xx + yy) % 2 === 0 || stalk);
        const root = yy >= 13 && (xx === 3 || xx === 4 || xx === 9 || xx === 10 || xx === 13);
        if (root) setPx(data, gx, gy, xx, yy, 232, 118, 24);
        else if (leaf) setPx(data, gx, gy, xx, yy, 68 + ((xx * 5) & 15), 146 + ((yy * 7) & 23), 38);
        else setPx(data, gx, gy, xx, yy, 0, 0, 0, 0);
      } else {
        const bush = yy >= 6 && yy <= 14 && ((xx * 3 + yy * 5) % 4 !== 0) && xx >= 1 && xx <= 14;
        const tuber = yy >= 13 && (xx === 4 || xx === 5 || xx === 10 || xx === 11);
        const blossom = yy >= 6 && yy <= 7 && (xx === 5 || xx === 11);
        if (blossom) setPx(data, gx, gy, xx, yy, 248, 236, 168);
        else if (tuber) setPx(data, gx, gy, xx, yy, 198, 154, 84);
        else if (bush) setPx(data, gx, gy, xx, yy, 78 + ((xx * 7) & 15), 152 + ((yy * 5) & 15), 44);
        else setPx(data, gx, gy, xx, yy, 0, 0, 0, 0);
      }
    }
  }
}

function drawFlowerSprite(data: Uint8ClampedArray, gx: number, gy: number, slot: number) {
  const stemCols: [number, number][] = [[7, 15], [8, 15], [7, 14], [8, 14], [7, 13], [7, 12], [8, 12], [7, 11], [7, 10], [8, 10], [7, 9]];
  const addStem = (topY = 8) => {
    for (const [sx, sy] of stemCols) if (sy >= topY) setPx(data, gx, gy, sx, sy, 68, 138, 46);
    setPx(data, gx, gy, 6, 13, 86, 162, 54);
    setPx(data, gx, gy, 9, 12, 58, 122, 40);
  };
  const drawHead = (petals: [number, number, number], center: [number, number, number], y0 = 5) => {
    for (let dy = 0; dy <= 3; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        if (Math.abs(dx) === 2 && (dy === 0 || dy === 3)) continue;
        const isC = Math.abs(dx) <= 0 && dy >= 1 && dy <= 2;
        const col = isC ? center : petals;
        setPx(data, gx, gy, 7 + dx, y0 + dy, col[0], col[1], col[2]);
      }
    }
  };
  if (slot === 72) { // dandelion
    addStem(9);
    drawHead([248, 224, 52], [255, 242, 138], 5);
  } else if (slot === 73) { // poppy
    addStem(9);
    drawHead([220, 42, 36], [36, 28, 32], 5);
  } else if (slot === 74) { // azure_bluet
    addStem(10);
    drawHead([236, 240, 246], [242, 206, 62], 6);
  } else if (slot === 256) { // oxeye_daisy
    addStem(9);
    drawHead([246, 246, 242], [238, 198, 42], 5);
  } else if (slot === 257) { // cornflower
    addStem(9);
    drawHead([72, 114, 232], [38, 62, 152], 5);
  } else if (slot === 258) { // lily_of_the_valley
    addStem(7);
    setPx(data, gx, gy, 8, 6, 242, 246, 242);
    setPx(data, gx, gy, 9, 7, 242, 246, 242);
    setPx(data, gx, gy, 9, 8, 226, 234, 226);
    setPx(data, gx, gy, 10, 9, 242, 246, 242);
    setPx(data, gx, gy, 10, 10, 226, 234, 226);
  } else if (slot === 259) { // allium
    addStem(8);
    drawHead([192, 122, 232], [232, 186, 250], 4);
  } else if (slot === 260 || slot === 261 || slot === 262 || slot === 263) { // tulips
    addStem(9);
    const col: [number, number, number] =
      slot === 260 ? [222, 52, 46] : slot === 261 ? [242, 128, 36] : slot === 262 ? [242, 242, 246] : [242, 156, 194];
    for (let yy = 5; yy <= 9; yy += 1) {
      for (let xx = 6; xx <= 9; xx += 1) {
        if (yy === 5 && (xx === 6 || xx === 9)) continue;
        setPx(data, gx, gy, xx, yy, col[0] + (yy === 5 ? 16 : -6), col[1] + (yy === 5 ? 14 : -8), col[2] + (yy === 5 ? 12 : -6));
      }
    }
  } else if (slot === 76) { // sugar_cane
    for (let yy = 0; yy < 16; yy += 1) {
      for (const xx of [3, 4, 7, 8, 12, 13]) {
        const node = yy % 5 === 0;
        setPx(data, gx, gy, xx, yy, node ? 148 : 118, node ? 202 : 178, node ? 96 : 74);
      }
    }
  } else if (slot === 69 || slot === 70 || slot === 71) { // short_grass / tall_grass / fern
    const base = slot === 71 ? [86, 146, 56] : [108, 174, 68];
    const startY = slot === 69 ? 7 : 2;
    for (let xx = 2; xx <= 13; xx += 2) {
      const h = startY + ((xx * 3 + slot) % 5);
      for (let yy = h; yy < 16; yy += 1) {
        const sway = yy < 8 ? (xx < 8 ? -1 : 1) : 0;
        setPx(data, gx, gy, Math.max(0, Math.min(15, xx + sway)), yy, base[0] + (15 - yy) * 2, base[1] + (15 - yy) * 2, base[2]);
      }
    }
  } else if (slot === 161 || slot === 162 || slot === 253 || slot === 254 || slot === 255) { // saplings
    for (let yy = 10; yy < 16; yy += 1) setPx(data, gx, gy, 7, yy, 108, 78, 48);
    for (let yy = 11; yy < 16; yy += 1) setPx(data, gx, gy, 8, yy, 92, 66, 40);
    const lc: [number, number, number] =
      slot === 254 ? [242, 174, 206] : slot === 253 ? [68, 108, 66] : slot === 162 ? [124, 170, 78] : slot === 255 ? [82, 118, 48] : [88, 154, 52];
    for (let yy = 3; yy <= 10; yy += 1) {
      for (let xx = 4; xx <= 11; xx += 1) {
        if ((xx + yy * 3) % 3 === 0) continue;
        if (Math.hypot(xx - 7.5, yy - 6.5) <= 4.1) {
          setPx(data, gx, gy, xx, yy, lc[0] + (7 - yy) * 4, lc[1] + (7 - yy) * 4, lc[2]);
        }
      }
    }
  } else {
    // Generic cutout plant/vine/seagrass/kelp
    for (let yy = 2; yy < 16; yy += 1) {
      for (let xx = 3; xx <= 12; xx += 1) {
        if ((xx * 5 + yy * 3 + slot) % 3 === 0) {
          setPx(data, gx, gy, xx, yy, 78, 148, 72);
        }
      }
    }
  }
}

/** Synthesize crisp 256x512 (16x32 grid, 512 slots) pixel-art fallback texture atlas for Demo Mode & instant paint. */
export function buildFallbackVoxelAtlasCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = ATLAS_WIDTH;
  c.height = ATLAS_HEIGHT;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const img = ctx.createImageData(ATLAS_WIDTH, ATLAS_HEIGHT);
  const data = img.data;

  const slotColor: Record<number, [number, number, number]> = {};
  for (const m of MAT_DEFS) {
    slotColor[m.topSlot] ??= m.rgb;
    slotColor[m.sideSlot] ??= m.rgb;
    slotColor[m.botSlot] ??= m.rgb;
    if (m.frontSlot !== undefined) slotColor[m.frontSlot] ??= m.rgb;
  }
  slotColor[0] = [240, 240, 240];
  slotColor[2] = [124, 108, 72];
  slotColor[3] = [134, 96, 67];
  slotColor[37] = [156, 126, 78];
  slotColor[40] = [208, 194, 146];
  slotColor[43] = [118, 86, 52];

  const flowerSlots = new Set([69, 70, 71, 72, 73, 74, 76, 82, 83, 156, 157, 161, 162, 253, 254, 255, 256, 257, 258, 259, 260, 261, 262, 263]);

  for (let slot = 0; slot < 292; slot += 1) {
    const gx = (slot & 15) * 16;
    const gy = (slot >> 4) * 16;

    // 1. Canonical 16 dye colors (232..247) — crisp woven wool texture
    if (slot >= DYE_SLOT_BASE && slot < DYE_SLOT_BASE + 16) {
      const rgb = MC_DYE_COLORS[slot - DYE_SLOT_BASE].rgb;
      for (let yy = 0; yy < 16; yy += 1) {
        for (let xx = 0; xx < 16; xx += 1) {
          const weave = ((xx + yy) % 2 === 0 ? 5 : -5) + (((xx * 13 + yy * 29) & 7) - 3);
          setPx(data, gx, gy, xx, yy, rgb[0] + weave, rgb[1] + weave, rgb[2] + weave);
        }
      }
      continue;
    }

    // 2. Ores & Deepslate Ores
    if (ORE_SLOTS[slot]) {
      drawOreCluster(data, gx, gy, ORE_SLOTS[slot], slot);
      continue;
    }

    // 3. Planks (all 10 authentic wood colors with crisp horizontal seams)
    if (PLANK_SLOTS[slot]) {
      drawPlanks(data, gx, gy, PLANK_SLOTS[slot], slot);
      continue;
    }

    // 4. Crops (# hash crops)
    if (slot === 77 || slot === 78 || slot === 79) {
      drawCropTexture(data, gx, gy, slot);
      continue;
    }

    // 5. Wildflowers / Pink petals / Leaf litter
    if (slot === 75 || slot === 169 || slot === 252) {
      for (let yy = 0; yy < 16; yy += 1) {
        for (let xx = 0; xx < 16; xx += 1) {
          const h = ((xx * 37 + yy * 73 + slot * 13) & 31);
          if (slot === 252) {
            // Autumn oak leaf litter
            const isLeaf = h > 16;
            if (isLeaf) setPx(data, gx, gy, xx, yy, 142 + (h & 7) * 5, 92 + (h & 3) * 8, 46 + (h & 3) * 4);
            else setPx(data, gx, gy, xx, yy, 0, 0, 0, 0);
          } else if (slot === 75) {
            const isPetal = (xx >= 2 && xx <= 5 && yy >= 2 && yy <= 5) || (xx >= 9 && xx <= 13 && yy >= 8 && yy <= 12);
            if (isPetal) setPx(data, gx, gy, xx, yy, 248, 224, 92);
            else setPx(data, gx, gy, xx, yy, 96, 152, 56, 255);
          } else {
            setPx(data, gx, gy, xx, yy, 248, 178, 212);
          }
        }
      }
      continue;
    }

    // 6. All wood & iron trapdoors
    if (TRAPDOOR_STYLES[slot]) {
      const { rgb: base, style } = TRAPDOOR_STYLES[slot];
      for (let yy = 0; yy < 16; yy += 1) {
        for (let xx = 0; xx < 16; xx += 1) {
          const frame = xx < 2 || xx > 13 || yy < 2 || yy > 13;
          const hinge = (xx === 1 || xx === 2) && (yy === 3 || yy === 4 || yy === 11 || yy === 12);
          const latch = (xx === 12 || xx === 13) && (yy === 7 || yy === 8);
          if (hinge || latch) {
            setPx(data, gx, gy, xx, yy, style === 'iron' ? 148 : 66, style === 'iron' ? 152 : 66, style === 'iron' ? 158 : 70);
            continue;
          }
          if (style === 'grid' || style === 'iron' || style === 'cherry') {
            const hole = ((xx >= 3 && xx <= 6) || (xx >= 9 && xx <= 12)) && ((yy >= 3 && yy <= 6) || (yy >= 9 && yy <= 12));
            if (hole) {
              setPx(data, gx, gy, xx, yy, 0, 0, 0, 0);
              continue;
            }
          } else if (style === 'shutter' || style === 'mangrove') {
            if (!frame && (yy === 4 || yy === 5 || yy === 10 || yy === 11)) {
              setPx(data, gx, gy, xx, yy, 0, 0, 0, 0);
              continue;
            }
          } else if (style === 'birch') {
            if (xx >= 4 && xx <= 11 && yy >= 4 && yy <= 11 && (yy % 3 === 1)) {
              setPx(data, gx, gy, xx, yy, base[0] - 28, base[1] - 26, base[2] - 22);
              continue;
            }
          } else if (style === 'bamboo') {
            if (!frame && (xx === 5 || xx === 10)) {
              setPx(data, gx, gy, xx, yy, 0, 0, 0, 0);
              continue;
            }
          }
          const slat = !frame && (yy === 5 || yy === 10);
          const grain = (((xx * 19 + yy * 29) & 15) - 7);
          const shade = frame ? -16 : slat ? -28 : 4;
          setPx(data, gx, gy, xx, yy, base[0] + shade + grain, base[1] + shade + grain, base[2] + shade + grain);
        }
      }
      continue;
    }

    // 7. All wood & iron doors (top & bottom halves)
    if (DOOR_SLOTS[slot]) {
      const { rgb: base, top, iron, window } = DOOR_SLOTS[slot];
      for (let yy = 0; yy < 16; yy += 1) {
        for (let xx = 0; xx < 16; xx += 1) {
          const border = xx < 2 || xx > 13 || (top ? yy < 2 : yy > 13) || (top ? yy > 14 : yy < 1);
          const handle = !top && xx >= 12 && xx <= 13 && yy >= 2 && yy <= 4;
          if (handle) {
            setPx(data, gx, gy, xx, yy, iron ? 120 : 210, iron ? 124 : 186, iron ? 130 : 84);
            continue;
          }
          if (top && window && ((xx >= 3 && xx <= 6) || (xx >= 9 && xx <= 12)) && yy >= 3 && yy <= 7) {
            // Cutout window pane with thin reflection bar
            const pane = xx === 4 && yy === 4;
            setPx(data, gx, gy, xx, yy, pane ? 235 : 0, pane ? 245 : 0, pane ? 255 : 0, pane ? 160 : 0);
            continue;
          }
          const plank = xx === 5 || xx === 10;
          const inset = !border && ((xx >= 3 && xx <= 6) || (xx >= 9 && xx <= 12)) && yy >= 3 && yy <= 12;
          const shade = border ? -16 : plank ? -26 : inset ? -8 : 4;
          const grain = ((yy * 11 + xx * 7) & 7) - 3;
          setPx(data, gx, gy, xx, yy, base[0] + shade + grain, base[1] + shade + grain, base[2] + shade + grain);
        }
      }
      continue;
    }

    // 8. Flowers & Saplings
    if (flowerSlots.has(slot)) {
      drawFlowerSprite(data, gx, gy, slot);
      continue;
    }

    // 9. Workstations: Furnace (ONLY front slot 89 has firebox!), Crafting Table, Smoker, Blast Furnace
    if (slot === 89) { // furnace_front
      for (let yy = 0; yy < 16; yy += 1) {
        for (let xx = 0; xx < 16; xx += 1) {
          const border = xx === 0 || xx === 15 || yy === 0 || yy === 15;
          const firebox = xx >= 4 && xx <= 11 && yy >= 9 && yy <= 13;
          const slotTop = xx >= 4 && xx <= 11 && yy >= 3 && yy <= 6;
          if (firebox) setPx(data, gx, gy, xx, yy, 24, 22, 24);
          else if (slotTop) setPx(data, gx, gy, xx, yy, 38, 36, 40);
          else {
            const n = (((xx * 31 + yy * 17) & 15) - 7) * 2;
            const s = border ? -18 : 0;
            setPx(data, gx, gy, xx, yy, 126 + n + s, 126 + n + s, 128 + n + s);
          }
        }
      }
      continue;
    }
    if (slot === 178 || slot === 88) { // furnace_side / furnace_top (NO firebox face!)
      for (let yy = 0; yy < 16; yy += 1) {
        for (let xx = 0; xx < 16; xx += 1) {
          const border = xx === 0 || xx === 15 || yy === 0 || yy === 15;
          const n = (((xx * 23 + yy * 41 + slot) & 15) - 7) * 2;
          const s = border ? -16 : slot === 178 && yy === 7 ? -12 : 0;
          setPx(data, gx, gy, xx, yy, 124 + n + s, 124 + n + s, 126 + n + s);
        }
      }
      continue;
    }
    if (slot === 86) { // crafting_table_top (3x3 crafting grid!)
      for (let yy = 0; yy < 16; yy += 1) {
        for (let xx = 0; xx < 16; xx += 1) {
          const border = xx < 2 || xx > 13 || yy < 2 || yy > 13;
          const grid = xx === 5 || xx === 10 || yy === 5 || yy === 10;
          if (border) setPx(data, gx, gy, xx, yy, 108, 72, 42);
          else if (grid) setPx(data, gx, gy, xx, yy, 84, 54, 30);
          else setPx(data, gx, gy, xx, yy, 174, 134, 82);
        }
      }
      continue;
    }
    if (slot === 87 || slot === 179) { // crafting_table_front / side
      drawPlanks(data, gx, gy, [162, 122, 74], slot);
      // Dark top band
      for (let yy = 0; yy < 3; yy += 1) for (let xx = 0; xx < 16; xx += 1) setPx(data, gx, gy, xx, yy, 104, 70, 40);
      // Simple saw / hammer silhouettes
      if (slot === 87) {
        for (let yy = 4; yy <= 11; yy += 1) setPx(data, gx, gy, 5, yy, 168, 172, 178);
        setPx(data, gx, gy, 4, 4, 104, 62, 34);
        setPx(data, gx, gy, 10, 5, 168, 172, 178);
        setPx(data, gx, gy, 11, 5, 168, 172, 178);
        for (let yy = 6; yy <= 11; yy += 1) setPx(data, gx, gy, 10, yy, 104, 62, 34);
      } else {
        for (let yy = 4; yy <= 10; yy += 1) setPx(data, gx, gy, 6, yy, 176, 180, 184);
        setPx(data, gx, gy, 7, 4, 176, 180, 184);
        setPx(data, gx, gy, 10, 6, 112, 72, 42);
      }
      continue;
    }

    // 10. Chests (distinct wooden box with dark iron frame, NOT barrel!)
    if (slot === 186 || slot === 187 || slot === 188 || slot === 192 || slot === 189 || slot === 190 || slot === 191) {
      const isEnder = slot === 189 || slot === 190 || slot === 191;
      const base: [number, number, number] = isEnder ? [28, 56, 60] : [168, 116, 48];
      const trim: [number, number, number] = isEnder ? [14, 24, 28] : [64, 44, 20];
      for (let yy = 0; yy < 16; yy += 1) {
        for (let xx = 0; xx < 16; xx += 1) {
          const border = xx === 0 || xx === 15 || yy === 0 || yy === 15;
          const seam = (slot === 187 || slot === 188 || slot === 192 || slot === 190 || slot === 191) && yy === 5;
          const plank = ((xx * 3 + yy * 7) & 7) - 3;
          const col = border || seam ? trim : base;
          setPx(data, gx, gy, xx, yy, col[0] + plank, col[1] + plank, col[2] + plank);
        }
      }
      if (slot === 192) { // trapped chest red rim accent around latch area
        for (let xx = 6; xx <= 9; xx += 1) setPx(data, gx, gy, xx, 5, 198, 48, 36);
      }
      continue;
    }
    if (slot === 277 || slot === 278) { // chest latch / ender latch
      const col: [number, number, number] = slot === 278 ? [116, 232, 224] : [192, 196, 204];
      for (let yy = 0; yy < 16; yy += 1) for (let xx = 0; xx < 16; xx += 1) setPx(data, gx, gy, xx, yy, col[0], col[1], col[2]);
      continue;
    }

    // 11. Rails (4 types)
    if (slot >= 248 && slot <= 251) {
      const railCol: [number, number, number] =
        slot === 249 ? [228, 186, 56] : [168, 172, 178];
      for (let yy = 0; yy < 16; yy += 1) {
        const tie = yy === 1 || yy === 5 || yy === 9 || yy === 13;
        for (let xx = 0; xx < 16; xx += 1) {
          const isRail = xx === 2 || xx === 3 || xx === 12 || xx === 13;
          const isRed = (slot === 249 || slot === 250 || slot === 251) && (xx === 7 || xx === 8) && yy >= 4 && yy <= 11;
          if (isRail) setPx(data, gx, gy, xx, yy, railCol[0], railCol[1], railCol[2]);
          else if (isRed) setPx(data, gx, gy, xx, yy, slot === 250 ? 210 : 230, 42, 34);
          else if (tie && xx >= 1 && xx <= 14) setPx(data, gx, gy, xx, yy, 118, 86, 52);
          else setPx(data, gx, gy, xx, yy, 0, 0, 0, 0);
        }
      }
      continue;
    }

    // 12. White pillow (276) & Banner cloth pattern base (275) & Lever (279, 280)
    if (slot === 276) {
      for (let yy = 0; yy < 16; yy += 1) {
        for (let xx = 0; xx < 16; xx += 1) {
          const edge = xx === 0 || xx === 15 || yy === 0 || yy === 15;
          setPx(data, gx, gy, xx, yy, edge ? 216 : 244, edge ? 218 : 246, edge ? 222 : 246);
        }
      }
      continue;
    }
    if (slot === 275) {
      for (let yy = 0; yy < 16; yy += 1) for (let xx = 0; xx < 16; xx += 1) setPx(data, gx, gy, xx, yy, 248, 248, 248);
      continue;
    }

    // 13. Glass cutout (85)
    if (slot === 85) {
      for (let yy = 0; yy < 16; yy += 1) {
        for (let xx = 0; xx < 16; xx += 1) {
          const border = xx === 0 || xx === 15 || yy === 0 || yy === 15 || (xx === yy && (xx === 3 || xx === 4 || xx === 11));
          setPx(data, gx, gy, xx, yy, 210, 238, 248, border ? 225 : 0);
        }
      }
      continue;
    }

    // 14. Grass block side (2)
    if (slot === 2) {
      for (let yy = 0; yy < 16; yy += 1) {
        for (let xx = 0; xx < 16; xx += 1) {
          const isTop = yy < 3 + ((xx * 5) % 3);
          const n = (((xx * 37 + yy * 73) ^ (xx * yy)) & 31) - 15;
          const [cr, cg, cb] = isTop ? [114, 178, 78] : [134, 96, 67];
          setPx(data, gx, gy, xx, yy, cr + n, cg + n, cb + n);
        }
      }
      continue;
    }

    // 15. Birch bark (39)
    if (slot === 39) {
      for (let yy = 0; yy < 16; yy += 1) {
        for (let xx = 0; xx < 16; xx += 1) {
          const spot = ((xx + yy * 2) % 9 === 0 && xx % 3 === 1) || (yy % 7 === 3 && xx >= 9 && xx <= 12);
          const v = spot ? 42 : 226 + (((xx * 17 + yy * 31) & 15) - 7);
          setPx(data, gx, gy, xx, yy, v, v - 2, v - 6);
        }
      }
      continue;
    }

    // 16. Default solid / foliage / water / decorative pixel texture
    const rgb = slotColor[slot] ?? [132, 134, 130];
    const isFoliage = FOLIAGE_SLOTS.has(slot);
    for (let yy = 0; yy < 16; yy += 1) {
      for (let xx = 0; xx < 16; xx += 1) {
        if (isFoliage && (xx * 13 + yy * 29 + slot) % 7 === 0) {
          setPx(data, gx, gy, xx, yy, 0, 0, 0, 0);
          continue;
        }
        const h = ((xx * 37 + yy * 73 + slot * 19) ^ (xx * yy)) & 31;
        const delta = (h - 15) * 2;
        setPx(data, gx, gy, xx, yy, rgb[0] + delta, rgb[1] + delta, rgb[2] + delta, slot === 32 ? 205 : 255);
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  return c;
}
