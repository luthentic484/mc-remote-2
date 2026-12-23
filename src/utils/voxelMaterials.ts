export type VoxelShape =
  | 'cube'
  | 'cutout_cube'
  | 'water'
  | 'slab'
  | 'plant'
  | 'floor_mat'
  | 'fence'
  | 'wall'
  | 'door'
  | 'trapdoor'
  | 'stair'
  | 'carpet'
  | 'farmland';

export interface VoxelMaterialDef {
  id: number;
  shape: VoxelShape;
  topSlot: number;
  sideSlot: number;
  botSlot: number;
  rgb: [number, number, number];
  emissive?: boolean;
}

export interface DecodedVoxelPatch {
  px: number;
  pz: number;
  count: number;
  lx: Uint8Array;
  lz: Uint8Array;
  y: Int16Array;
  mat: Uint8Array;
  mask: Uint8Array;
  light: Uint8Array;
  /** Optional MCV2 / demo per-voxel state byte (facing, topHalf, isOpen, axis). */
  state?: Uint8Array;
}

const MAT_DEFS: VoxelMaterialDef[] = [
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
  { id: 27, shape: 'carpet', topSlot: 29, sideSlot: 29, botSlot: 29, rgb: [242, 248, 254] }, // snow_layer
  { id: 28, shape: 'cutout_cube', topSlot: 30, sideSlot: 30, botSlot: 30, rgb: [154, 194, 252] }, // ice
  { id: 29, shape: 'cube', topSlot: 31, sideSlot: 31, botSlot: 31, rgb: [142, 182, 246] }, // packed_ice
  { id: 30, shape: 'water', topSlot: 32, sideSlot: 32, botSlot: 32, rgb: [54, 126, 218] }, // water
  { id: 31, shape: 'cube', topSlot: 33, sideSlot: 33, botSlot: 33, rgb: [238, 102, 28], emissive: true }, // lava
  { id: 32, shape: 'cube', topSlot: 34, sideSlot: 34, botSlot: 34, rgb: [24, 18, 36] }, // obsidian
  { id: 33, shape: 'cube', topSlot: 35, sideSlot: 35, botSlot: 35, rgb: [66, 66, 68] }, // bedrock
  { id: 34, shape: 'cube', topSlot: 37, sideSlot: 36, botSlot: 37, rgb: [108, 84, 52] }, // oak_log
  { id: 35, shape: 'cube', topSlot: 38, sideSlot: 38, botSlot: 38, rgb: [162, 130, 78] }, // oak_planks
  { id: 36, shape: 'cube', topSlot: 40, sideSlot: 39, botSlot: 40, rgb: [224, 222, 216] }, // birch_log
  { id: 37, shape: 'cube', topSlot: 41, sideSlot: 41, botSlot: 41, rgb: [212, 200, 152] }, // birch_planks
  { id: 38, shape: 'cube', topSlot: 43, sideSlot: 42, botSlot: 43, rgb: [68, 48, 28] }, // spruce_log
  { id: 39, shape: 'cube', topSlot: 44, sideSlot: 44, botSlot: 44, rgb: [106, 78, 46] }, // spruce_planks
  { id: 40, shape: 'cube', topSlot: 45, sideSlot: 45, botSlot: 45, rgb: [54, 42, 26] }, // dark_oak_log
  { id: 41, shape: 'cube', topSlot: 46, sideSlot: 46, botSlot: 46, rgb: [66, 44, 22] }, // dark_oak_planks
  { id: 42, shape: 'cube', topSlot: 47, sideSlot: 47, botSlot: 47, rgb: [94, 74, 38] }, // jungle_log
  { id: 43, shape: 'cube', topSlot: 48, sideSlot: 48, botSlot: 48, rgb: [162, 116, 82] }, // jungle_planks
  { id: 44, shape: 'cube', topSlot: 49, sideSlot: 49, botSlot: 49, rgb: [104, 98, 92] }, // acacia_log
  { id: 45, shape: 'cube', topSlot: 50, sideSlot: 50, botSlot: 50, rgb: [168, 92, 50] }, // acacia_planks
  { id: 46, shape: 'cube', topSlot: 51, sideSlot: 51, botSlot: 51, rgb: [54, 36, 42] }, // cherry_log
  { id: 47, shape: 'cube', topSlot: 52, sideSlot: 52, botSlot: 52, rgb: [226, 178, 172] }, // cherry_planks
  { id: 48, shape: 'cube', topSlot: 53, sideSlot: 53, botSlot: 53, rgb: [86, 66, 52] }, // mangrove_log
  { id: 49, shape: 'cube', topSlot: 54, sideSlot: 54, botSlot: 54, rgb: [118, 54, 48] }, // mangrove_planks
  { id: 50, shape: 'cube', topSlot: 55, sideSlot: 55, botSlot: 55, rgb: [196, 174, 74] }, // bamboo_planks
  { id: 51, shape: 'cube', topSlot: 56, sideSlot: 56, botSlot: 56, rgb: [86, 84, 82] }, // pale_oak_log
  { id: 52, shape: 'cube', topSlot: 57, sideSlot: 57, botSlot: 57, rgb: [226, 218, 212] }, // pale_oak_planks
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
  { id: 70, shape: 'floor_mat', topSlot: 75, sideSlot: 75, botSlot: 75, rgb: [236, 208, 114] }, // wildflowers (flat 2D mat)
  { id: 71, shape: 'plant', topSlot: 76, sideSlot: 76, botSlot: 76, rgb: [126, 182, 82] }, // sugar_cane
  { id: 72, shape: 'plant', topSlot: 77, sideSlot: 77, botSlot: 77, rgb: [218, 186, 64] }, // wheat
  { id: 73, shape: 'plant', topSlot: 78, sideSlot: 78, botSlot: 78, rgb: [96, 154, 48] }, // carrots
  { id: 74, shape: 'plant', topSlot: 79, sideSlot: 79, botSlot: 79, rgb: [98, 158, 52] }, // potatoes
  { id: 75, shape: 'cube', topSlot: 80, sideSlot: 80, botSlot: 80, rgb: [90, 118, 46] }, // moss_block
  { id: 76, shape: 'carpet', topSlot: 104, sideSlot: 104, botSlot: 104, rgb: [90, 118, 46] }, // moss_carpet
  { id: 77, shape: 'carpet', topSlot: 81, sideSlot: 81, botSlot: 81, rgb: [66, 146, 54] }, // lily_pad
  { id: 78, shape: 'plant', topSlot: 82, sideSlot: 82, botSlot: 82, rgb: [64, 154, 88] }, // seagrass
  { id: 79, shape: 'plant', topSlot: 83, sideSlot: 83, botSlot: 83, rgb: [62, 128, 64] }, // kelp
  { id: 80, shape: 'cube', topSlot: 84, sideSlot: 84, botSlot: 84, rgb: [150, 82, 68] }, // bricks
  { id: 81, shape: 'cutout_cube', topSlot: 85, sideSlot: 85, botSlot: 85, rgb: [194, 228, 238] }, // glass
  { id: 82, shape: 'cube', topSlot: 86, sideSlot: 87, botSlot: 38, rgb: [168, 122, 78] }, // crafting_table
  { id: 83, shape: 'cube', topSlot: 88, sideSlot: 89, botSlot: 88, rgb: [118, 118, 120] }, // furnace
  { id: 84, shape: 'cube', topSlot: 90, sideSlot: 91, botSlot: 90, rgb: [138, 108, 72] }, // barrel
  { id: 85, shape: 'plant', topSlot: 92, sideSlot: 92, botSlot: 92, rgb: [254, 212, 108], emissive: true }, // torch
  { id: 86, shape: 'plant', topSlot: 93, sideSlot: 93, botSlot: 93, rgb: [248, 196, 98], emissive: true }, // lantern
  { id: 87, shape: 'slab', topSlot: 94, sideSlot: 94, botSlot: 94, rgb: [238, 142, 48], emissive: true }, // campfire
  { id: 88, shape: 'cube', topSlot: 95, sideSlot: 96, botSlot: 95, rgb: [208, 176, 48] }, // hay_block
  { id: 89, shape: 'cube', topSlot: 97, sideSlot: 98, botSlot: 97, rgb: [216, 126, 24] }, // pumpkin
  { id: 90, shape: 'cube', topSlot: 99, sideSlot: 99, botSlot: 99, rgb: [132, 174, 44] }, // melon
  { id: 91, shape: 'slab', topSlot: 38, sideSlot: 38, botSlot: 38, rgb: [162, 130, 78] }, // oak_slab
  { id: 92, shape: 'slab', topSlot: 44, sideSlot: 44, botSlot: 44, rgb: [106, 78, 46] }, // spruce_slab
  { id: 93, shape: 'slab', topSlot: 41, sideSlot: 41, botSlot: 41, rgb: [212, 200, 152] }, // birch_slab
  { id: 94, shape: 'slab', topSlot: 12, sideSlot: 12, botSlot: 12, rgb: [112, 112, 114] }, // cobble_slab
  { id: 95, shape: 'slab', topSlot: 14, sideSlot: 14, botSlot: 14, rgb: [122, 122, 124] }, // stone_brick_slab
  { id: 96, shape: 'stair', topSlot: 38, sideSlot: 38, botSlot: 38, rgb: [162, 130, 78] }, // oak_stairs
  { id: 97, shape: 'stair', topSlot: 44, sideSlot: 44, botSlot: 44, rgb: [106, 78, 46] }, // spruce_stairs
  { id: 98, shape: 'stair', topSlot: 41, sideSlot: 41, botSlot: 41, rgb: [212, 200, 152] }, // birch_stairs
  { id: 99, shape: 'stair', topSlot: 12, sideSlot: 12, botSlot: 12, rgb: [112, 112, 114] }, // cobble_stairs
  { id: 100, shape: 'stair', topSlot: 14, sideSlot: 14, botSlot: 14, rgb: [122, 122, 124] }, // stone_brick_stairs
  { id: 101, shape: 'fence', topSlot: 38, sideSlot: 38, botSlot: 38, rgb: [162, 130, 78] }, // oak_fence
  { id: 102, shape: 'fence', topSlot: 44, sideSlot: 44, botSlot: 44, rgb: [106, 78, 46] }, // spruce_fence
  { id: 103, shape: 'wall', topSlot: 12, sideSlot: 12, botSlot: 12, rgb: [112, 112, 114] }, // cobble_wall
  { id: 104, shape: 'door', topSlot: 101, sideSlot: 101, botSlot: 101, rgb: [158, 124, 72] }, // oak_door
  { id: 105, shape: 'door', topSlot: 155, sideSlot: 155, botSlot: 155, rgb: [106, 78, 46] }, // spruce_door
  { id: 106, shape: 'trapdoor', topSlot: 102, sideSlot: 102, botSlot: 102, rgb: [148, 116, 68] }, // trapdoor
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
  { id: 136, shape: 'cube', topSlot: 132, sideSlot: 132, botSlot: 132, rgb: [242, 244, 246] }, // white_wool
  { id: 137, shape: 'cube', topSlot: 133, sideSlot: 133, botSlot: 133, rgb: [164, 46, 42] }, // red_wool
  { id: 138, shape: 'cube', topSlot: 134, sideSlot: 134, botSlot: 134, rgb: [56, 76, 168] }, // blue_wool
  { id: 139, shape: 'cube', topSlot: 135, sideSlot: 135, botSlot: 135, rgb: [234, 206, 48] }, // yellow_wool
  { id: 140, shape: 'cube', topSlot: 136, sideSlot: 136, botSlot: 136, rgb: [114, 74, 44] }, // brown_wool
  { id: 141, shape: 'cube', topSlot: 137, sideSlot: 137, botSlot: 137, rgb: [78, 82, 86] }, // gray_wool
  { id: 142, shape: 'cube', topSlot: 138, sideSlot: 138, botSlot: 138, rgb: [34, 34, 40] }, // black_wool
  { id: 143, shape: 'cube', topSlot: 139, sideSlot: 139, botSlot: 139, rgb: [82, 118, 42] }, // green_wool
  { id: 144, shape: 'cube', topSlot: 140, sideSlot: 140, botSlot: 140, rgb: [42, 138, 154] }, // cyan_wool
  { id: 145, shape: 'cube', topSlot: 141, sideSlot: 141, botSlot: 141, rgb: [224, 122, 34] }, // orange_wool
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
  { id: 159, shape: 'slab', topSlot: 90, sideSlot: 166, botSlot: 90, rgb: [162, 118, 62] }, // chest
  { id: 160, shape: 'plant', topSlot: 156, sideSlot: 156, botSlot: 156, rgb: [108, 168, 76] }, // bush
  { id: 161, shape: 'plant', topSlot: 157, sideSlot: 157, botSlot: 157, rgb: [94, 154, 62] }, // vine
  // Extended rotated/variant blocks (IDs 162+) — preserves MCV1 IDs 1..161
  { id: 162, shape: 'trapdoor', topSlot: 167, sideSlot: 167, botSlot: 167, rgb: [106, 78, 46] }, // spruce_trapdoor
  { id: 163, shape: 'trapdoor', topSlot: 102, sideSlot: 102, botSlot: 102, rgb: [158, 124, 72] }, // oak_trapdoor
  { id: 164, shape: 'trapdoor', topSlot: 168, sideSlot: 168, botSlot: 168, rgb: [212, 200, 152] }, // birch_trapdoor
  { id: 165, shape: 'slab', topSlot: 46, sideSlot: 46, botSlot: 46, rgb: [66, 44, 22] }, // dark_oak_slab
  { id: 166, shape: 'stair', topSlot: 46, sideSlot: 46, botSlot: 46, rgb: [66, 44, 22] }, // dark_oak_stairs
  { id: 167, shape: 'fence', topSlot: 46, sideSlot: 46, botSlot: 46, rgb: [66, 44, 22] }, // dark_oak_fence
  { id: 168, shape: 'fence', topSlot: 41, sideSlot: 41, botSlot: 41, rgb: [212, 200, 152] }, // birch_fence
  { id: 169, shape: 'wall', topSlot: 14, sideSlot: 14, botSlot: 14, rgb: [122, 122, 124] }, // stone_brick_wall
  { id: 170, shape: 'slab', topSlot: 15, sideSlot: 15, botSlot: 15, rgb: [76, 78, 84] }, // deepslate_slab
  { id: 171, shape: 'stair', topSlot: 15, sideSlot: 15, botSlot: 15, rgb: [76, 78, 84] }, // deepslate_stairs
  { id: 172, shape: 'slab', topSlot: 21, sideSlot: 21, botSlot: 21, rgb: [232, 228, 222] }, // quartz_slab
  { id: 173, shape: 'stair', topSlot: 21, sideSlot: 21, botSlot: 21, rgb: [232, 228, 222] }, // quartz_stairs
  { id: 174, shape: 'floor_mat', topSlot: 169, sideSlot: 169, botSlot: 169, rgb: [244, 178, 212] }, // pink_petals (flat 2D mat)
];

const VOXEL_MATERIAL_MAP: Record<number, VoxelMaterialDef> = Object.fromEntries(
  MAT_DEFS.map((m) => [m.id, m]),
);

const FALLBACK_MAT: VoxelMaterialDef = MAT_DEFS[8]; // stone

export function getVoxelMaterial(id: number): VoxelMaterialDef {
  return VOXEL_MATERIAL_MAP[id] ?? FALLBACK_MAT;
}

const FOLIAGE_SLOTS = new Set([58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 85]);
const PLANT_SLOTS = new Set([
  69, 70, 71, 72, 73, 74, 76, 77, 78, 79, 82, 83, 92, 93, 156, 157, 161, 162,
]);
const FLOOR_MAT_SLOTS = new Set([75, 169]);

/**
 * Decode MCV1 (7B/voxel) or MCV2 (8B/voxel with explicit state byte) binary voxel patch
 * returned by GET /api/map/mesh. Automatically handles raw gzip streams (0x1f 0x8b).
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
  const magic =
    String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
  if (magic !== 'MCV1' && magic !== 'MCV2') {
    throw new Error(`Unexpected mesh payload header "${magic}".`);
  }
  const isV2 = magic === 'MCV2';
  const recSize = isV2 ? 8 : 7;
  const px = view.getInt32(4, true);
  const pz = view.getInt32(8, true);
  const count = view.getUint32(12, true);
  const bytes = new Uint8Array(buf);
  const maxRecs = Math.min(count, Math.floor((buf.byteLength - 16) / recSize));

  const lx = new Uint8Array(maxRecs);
  const lz = new Uint8Array(maxRecs);
  const y = new Int16Array(maxRecs);
  const mat = new Uint8Array(maxRecs);
  const mask = new Uint8Array(maxRecs);
  const light = new Uint8Array(maxRecs);
  const state = isV2 ? new Uint8Array(maxRecs) : undefined;

  let off = 16;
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

  return { px, pz, count: maxRecs, lx, lz, y, mat, mask, light, ...(state ? { state } : {}) };
}

/** Synthesize crisp 256x256 (16x16 grid) pixel-art fallback texture atlas for Demo Mode & instant paint. */
export function buildFallbackVoxelAtlasCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const img = ctx.createImageData(256, 256);
  const data = img.data;

  const slotColor: Record<number, [number, number, number]> = {};
  for (const m of MAT_DEFS) {
    slotColor[m.topSlot] ??= m.rgb;
    slotColor[m.sideSlot] ??= m.rgb;
    slotColor[m.botSlot] ??= m.rgb;
  }
  slotColor[0] = [240, 240, 240];
  slotColor[2] = [124, 108, 72];
  slotColor[3] = [134, 96, 67];
  slotColor[37] = [156, 126, 78];
  slotColor[40] = [208, 194, 146];
  slotColor[43] = [118, 86, 52];
  slotColor[92] = [254, 212, 108];
  slotColor[93] = [248, 196, 98];

  for (let slot = 0; slot < 180; slot += 1) {
    const rgb = slotColor[slot] ?? [132, 134, 130];
    const gx = (slot & 15) * 16;
    const gy = (slot >> 4) * 16;
    const isFoliage = FOLIAGE_SLOTS.has(slot);
    const isPlant = PLANT_SLOTS.has(slot);
    const isFloorMat = FLOOR_MAT_SLOTS.has(slot);

    for (let yy = 0; yy < 16; yy += 1) {
      for (let xx = 0; xx < 16; xx += 1) {
        const idx = ((gy + yy) * 256 + (gx + xx)) * 4;
        const h = ((xx * 37 + yy * 73 + slot * 19) ^ (xx * yy)) & 31;
        const delta = (h - 15) * 2;

        if (isFloorMat) {
          // Flat 2D flower cluster / petal mat laid on the ground with transparent gaps
          const isWild = slot === 75;
          const petals: [number, number, number, number, number][] = isWild
            ? [
                [3, 4, 248, 224, 92],
                [4, 4, 255, 248, 200],
                [3, 5, 242, 204, 62],
                [10, 3, 252, 248, 232],
                [11, 3, 250, 212, 68],
                [11, 4, 248, 244, 226],
                [6, 10, 246, 206, 62],
                [7, 10, 255, 242, 132],
                [6, 11, 252, 248, 232],
                [12, 11, 244, 198, 56],
                [13, 12, 254, 248, 214],
                [2, 12, 252, 246, 220],
              ]
            : [
                [3, 3, 252, 196, 224],
                [4, 4, 238, 152, 196],
                [10, 4, 254, 208, 232],
                [11, 5, 236, 148, 194],
                [6, 10, 252, 192, 222],
                [7, 11, 240, 158, 202],
                [12, 12, 254, 202, 228],
                [3, 12, 242, 162, 206],
              ];
          let matched: [number, number, number] | null = null;
          for (const [px, py, r, g, b] of petals) {
            if (xx === px && yy === py) {
              matched = [r, g, b];
              break;
            }
          }
          if (matched) {
            data[idx] = matched[0];
            data[idx + 1] = matched[1];
            data[idx + 2] = matched[2];
            data[idx + 3] = 255;
            continue;
          }
          // Subtle green leaf stems anchoring the scattered petals
          const stem =
            ((xx === 4 && yy === 5) ||
              (xx === 10 && yy === 5) ||
              (xx === 7 && yy === 11) ||
              (xx === 12 && yy === 12) ||
              (xx === 3 && yy === 11) ||
              (xx === 5 && yy === 9) ||
              (xx === 11 && yy === 10)) &&
            (isWild || xx % 2 === 0);
          if (stem) {
            data[idx] = isWild ? 98 : 88;
            data[idx + 1] = isWild ? 148 : 138;
            data[idx + 2] = 60;
            data[idx + 3] = 255;
            continue;
          }
          data[idx + 3] = 0;
          continue;
        }
        if (slot === 167 || slot === 102 || slot === 168) {
          // Spruce / Oak / Birch trapdoor: crisp framed wood plank slats with iron hinges
          const isSpruce = slot === 167;
          const isBirch = slot === 168;
          const base: [number, number, number] = isSpruce
            ? [106, 78, 46]
            : isBirch
              ? [212, 200, 152]
              : [158, 124, 72];
          const frame = xx < 2 || xx > 13 || yy < 2 || yy > 13;
          const plankBand = isSpruce
            ? yy === 5 || yy === 10
            : isBirch
              ? (xx >= 5 && xx <= 10 && yy >= 5 && yy <= 10)
              : ((xx >= 3 && xx <= 6) || (xx >= 9 && xx <= 12)) &&
                ((yy >= 3 && yy <= 6) || (yy >= 9 && yy <= 12));
          const hinge = (xx === 1 || xx === 2) && (yy === 3 || yy === 4 || yy === 11 || yy === 12);
          const latch = (xx === 12 || xx === 13) && (yy === 7 || yy === 8);
          if (!isSpruce && !frame && plankBand && !isBirch) {
            data[idx + 3] = 0; // open window cutout on oak trapdoor
            continue;
          }
          if (hinge || latch) {
            data[idx] = 64;
            data[idx + 1] = 64;
            data[idx + 2] = 68;
            data[idx + 3] = 255;
            continue;
          }
          const shade = frame ? -14 : plankBand ? -22 : 4;
          data[idx] = Math.max(0, Math.min(255, base[0] + shade + (delta >> 1)));
          data[idx + 1] = Math.max(0, Math.min(255, base[1] + shade + (delta >> 1)));
          data[idx + 2] = Math.max(0, Math.min(255, base[2] + shade + (delta >> 1)));
          data[idx + 3] = 255;
          continue;
        }
        if (isPlant) {
          const dx = Math.abs(xx - 7.5);
          if (yy < 3 || dx > 2.2 + (15 - yy) * 0.25 || (xx + yy * 3 + slot) % 5 === 0) {
            data[idx + 3] = 0;
            continue;
          }
        }
        if (isFoliage && slot !== 85 && (xx * 13 + yy * 29 + slot) % 7 === 0) {
          data[idx + 3] = 0;
          continue;
        }
        if (slot === 85) {
          const border = xx === 0 || xx === 15 || yy === 0 || yy === 15 || (xx === yy && (xx === 3 || xx === 4 || xx === 11));
          data[idx] = 210;
          data[idx + 1] = 238;
          data[idx + 2] = 248;
          data[idx + 3] = border ? 225 : 0;
          continue;
        }
        if (slot === 2) {
          const isTop = yy < 3 + ((xx * 5) % 3);
          const [cr, cg, cb] = isTop ? [114, 178, 78] : [134, 96, 67];
          data[idx] = Math.max(0, Math.min(255, cr + delta));
          data[idx + 1] = Math.max(0, Math.min(255, cg + delta));
          data[idx + 2] = Math.max(0, Math.min(255, cb + delta));
          data[idx + 3] = 255;
          continue;
        }
        if (slot === 39) {
          // Birch bark markings
          const spot = ((xx + yy * 2) % 9 === 0 && (xx % 3 === 1)) || (yy % 7 === 3 && xx >= 9 && xx <= 12);
          const v = spot ? 42 : 226 + (delta >> 1);
          data[idx] = v;
          data[idx + 1] = v - 2;
          data[idx + 2] = v - 6;
          data[idx + 3] = 255;
          continue;
        }
        data[idx] = Math.max(0, Math.min(255, rgb[0] + delta));
        data[idx + 1] = Math.max(0, Math.min(255, rgb[1] + delta));
        data[idx + 2] = Math.max(0, Math.min(255, rgb[2] + delta));
        data[idx + 3] = slot === 32 ? 205 : 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}
