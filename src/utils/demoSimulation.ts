import type {
  ActionName,
  ActionResponse,
  BanEntry,
  LedgerEvent,
  LedgerResponse,
  MapSource,
  ModSearchResponse,
  OpEntry,
  PlayerDetailResponse,
  PlayerSummary,
  PlayersOverviewResponse,
  RadarPlayer,
  RadarResponse,
  ScheduleConfig,
  ServerSettings,
  ServerState,
  SnapshotInfo,
  SparkReport,
  TrailPoint,
  Waypoint,
  WhitelistEntry,
} from '../types/server';
import { sanitizeCommand } from './consoleFormat';

export interface DemoStore {
  state: ServerState;
  settings: ServerSettings;
  snapshots: SnapshotInfo[];
  whitelistJava: string[];
  whitelistBedrock: string[];
  ops: OpEntry[];
  banned: BanEntry[];
  playerProfiles: PlayerDetailResponse[];
  waypoints: Waypoint[];
  trails: Record<string, TrailPoint[]>;
  ledgerEvents: LedgerEvent[];
  schedules: ScheduleConfig;
  uptimeSeconds: number;
  stoppedCleanly: boolean;
}

const DEMO_UUIDS: Record<string, string> = {
  Luth: '11111111-1111-1111-1111-111111111111',
  '.Nav_desu': '00000000-0000-0000-0009-01f123456789',
  Arnav: '22222222-2222-2222-2222-222222222222',
  Griefer99: '33333333-3333-3333-3333-333333333333',
};

function createDemoProfiles(): PlayerDetailResponse[] {
  return [
    {
      uuid: DEMO_UUIDS.Luth,
      name: 'Luth',
      bedrock: false,
      online: true,
      whitelisted: true,
      op_level: 4,
      banned: false,
      ban_reason: null,
      last_seen: '2026-12-14 14:55',
      has_nbt: true,
      gamemode: 'survival',
      health: 20,
      food: 19,
      xp_level: 38,
      xp_progress: 0.68,
      dimension: 'overworld',
      pos: [142.5, 68.0, -312.8],
      armor: {
        helmet: {
          slot: 103,
          id: 'minecraft:netherite_helmet',
          name: 'Netherite Helmet',
          count: 1,
          enchantments: ['Protection 4', 'Respiration 3', 'Mending 1'],
          damage: 14,
        },
        chestplate: {
          slot: 102,
          id: 'minecraft:elytra',
          name: 'Skyrunner Elytra',
          custom_name: true,
          count: 1,
          enchantments: ['Unbreaking 3', 'Mending 1'],
          damage: 32,
        },
        leggings: {
          slot: 101,
          id: 'minecraft:netherite_leggings',
          name: 'Netherite Leggings',
          count: 1,
          enchantments: ['Protection 4', 'Swift Sneak 3', 'Mending 1'],
        },
        boots: {
          slot: 100,
          id: 'minecraft:netherite_boots',
          name: 'Netherite Boots',
          count: 1,
          enchantments: ['Protection 4', 'Feather Falling 4', 'Mending 1'],
        },
        offhand: {
          slot: -106,
          id: 'minecraft:totem_of_undying',
          name: 'Totem of Undying',
          count: 1,
        },
      },
      inventory: [
        {
          slot: 0,
          id: 'minecraft:netherite_sword',
          name: 'Soulbinder',
          custom_name: true,
          count: 1,
          enchantments: ['Sharpness 5', 'Looting 3', 'Unbreaking 3', 'Mending 1'],
          damage: 28,
        },
        {
          slot: 1,
          id: 'minecraft:netherite_pickaxe',
          name: 'Fortune Breaker',
          custom_name: true,
          count: 1,
          enchantments: ['Efficiency 5', 'Fortune 3', 'Unbreaking 3', 'Mending 1'],
        },
        { slot: 2, id: 'minecraft:bow', name: 'Flame Bow', custom_name: true, count: 1, enchantments: ['Power 5', 'Infinity 1'] },
        { slot: 3, id: 'minecraft:firework_rocket', name: 'Firework Rocket', count: 64 },
        { slot: 4, id: 'minecraft:golden_carrot', name: 'Golden Carrot', count: 52 },
        { slot: 8, id: 'minecraft:ender_pearl', name: 'Ender Pearl', count: 16 },
        { slot: 9, id: 'minecraft:diamond', name: 'Diamond', count: 34 },
        { slot: 10, id: 'minecraft:netherite_ingot', name: 'Netherite Ingot', count: 6 },
        { slot: 11, id: 'minecraft:torch', name: 'Torch', count: 64 },
        {
          slot: 12,
          id: 'minecraft:cyan_bundle',
          name: 'Explorer Bundle',
          custom_name: true,
          count: 1,
          contents: [
            { slot: 0, id: 'minecraft:ender_pearl', name: 'Ender Pearl', count: 8 },
            { slot: 1, id: 'minecraft:golden_carrot', name: 'Golden Carrot', count: 12 },
            { slot: 2, id: 'minecraft:redstone', name: 'Redstone', count: 12 },
            { slot: 3, id: 'minecraft:amethyst_shard', name: 'Amethyst Shard', count: 6 },
          ],
        },
        {
          slot: 18,
          id: 'minecraft:red_shulker_box',
          name: 'Redstone Kit',
          custom_name: true,
          count: 1,
          contents: [
            { slot: 0, id: 'minecraft:redstone_block', name: 'Redstone Block', count: 64 },
            { slot: 1, id: 'minecraft:observer', name: 'Observer', count: 32 },
            { slot: 2, id: 'minecraft:sticky_piston', name: 'Sticky Piston', count: 48 },
            { slot: 3, id: 'minecraft:repeater', name: 'Repeater', count: 32 },
            { slot: 4, id: 'minecraft:comparator', name: 'Comparator', count: 24 },
            { slot: 5, id: 'minecraft:hopper', name: 'Hopper', count: 40 },
            {
              slot: 13,
              id: 'minecraft:netherite_pickaxe',
              name: 'Tunnel Silk',
              custom_name: true,
              count: 1,
              enchantments: ['Efficiency 5', 'Silk Touch 1', 'Unbreaking 3', 'Mending 1'],
              damage: 18,
            },
          ],
        },
        { slot: 27, id: 'minecraft:arrow', name: 'Arrow', count: 1 },
      ],
      ender_chest: [
        { slot: 0, id: 'minecraft:netherite_chestplate', name: 'Netherite Chestplate', count: 1, enchantments: ['Protection 4', 'Mending 1'] },
        {
          slot: 1,
          id: 'minecraft:purple_shulker_box',
          name: 'Beacon & Valuables',
          custom_name: true,
          count: 1,
          contents: [
            { slot: 0, id: 'minecraft:beacon', name: 'Beacon', count: 2 },
            { slot: 1, id: 'minecraft:netherite_ingot', name: 'Netherite Ingot', count: 14 },
            { slot: 2, id: 'minecraft:diamond', name: 'Diamond', count: 64 },
            { slot: 3, id: 'minecraft:enchanted_golden_apple', name: 'Enchanted Golden Apple', count: 6 },
            { slot: 4, id: 'minecraft:totem_of_undying', name: 'Totem of Undying', count: 3 },
            {
              slot: 9,
              id: 'minecraft:bundle',
              name: 'Trim Templates',
              custom_name: true,
              count: 1,
              contents: [
                { slot: 0, id: 'minecraft:netherite_upgrade_smithing_template', name: 'Netherite Upgrade', count: 4 },
                { slot: 1, id: 'minecraft:silence_armor_trim_smithing_template', name: 'Silence Armor Trim', count: 2 },
                { slot: 2, id: 'minecraft:heart_of_the_sea', name: 'Heart of the Sea', count: 2 },
                { slot: 3, id: 'minecraft:wind_charge', name: 'Wind Charge', count: 16 },
              ],
            },
          ],
        },
        { slot: 2, id: 'minecraft:enchanted_golden_apple', name: 'Enchanted Golden Apple', count: 4 },
        { slot: 9, id: 'minecraft:diamond_block', name: 'Diamond Block', count: 12 },
      ],
      stats: {
        playtime_sec: 152400,
        deaths: 4,
        mob_kills: 612,
        player_kills: 1,
        blocks_mined: 28410,
        walk_blocks: 94210,
        elytra_blocks: 185400,
        jumps: 8420,
        damage_dealt: 18420,
        damage_taken: 2140,
        time_since_death_sec: 46200,
        top_mined: [
          { id: 'minecraft:deepslate', count: 9420 },
          { id: 'minecraft:stone', count: 6810 },
          { id: 'minecraft:netherrack', count: 4120 },
          { id: 'minecraft:diamond_ore', count: 146 },
        ],
        top_killed: [
          { id: 'minecraft:enderman', count: 184 },
          { id: 'minecraft:zombie', count: 132 },
          { id: 'minecraft:skeleton', count: 98 },
        ],
      },
      advancements: {
        completed: 32,
        total: 127,
        recent: ['Free the End', 'Hidden in the Depths', 'Sky\'s the Limit', 'Hero of the Village'],
        entries: {
          'minecraft:story/root': { done: true, criteria_done: 1, completed_at: '2026-11-28 18:10:02' },
          'minecraft:story/mine_stone': { done: true, criteria_done: 1, completed_at: '2026-11-28 18:12:41' },
          'minecraft:story/upgrade_tools': { done: true, criteria_done: 1, completed_at: '2026-11-28 18:14:09' },
          'minecraft:story/smelt_iron': { done: true, criteria_done: 1, completed_at: '2026-11-28 18:19:55' },
          'minecraft:story/obtain_armor': { done: true, criteria_done: 1, completed_at: '2026-11-28 18:22:18' },
          'minecraft:story/iron_tools': { done: true, criteria_done: 1, completed_at: '2026-11-28 18:23:05' },
          'minecraft:story/mine_diamond': { done: true, criteria_done: 1, completed_at: '2026-11-29 14:04:12' },
          'minecraft:story/shiny_gear': { done: true, criteria_done: 1, completed_at: '2026-11-30 16:40:10' },
          'minecraft:story/enchant_item': { done: true, criteria_done: 1, completed_at: '2026-11-30 19:15:33' },
          'minecraft:story/enter_the_nether': { done: true, criteria_done: 1, completed_at: '2026-12-01 20:05:19' },
          'minecraft:story/follow_ender_eye': { done: true, criteria_done: 1, completed_at: '2026-12-05 17:42:08' },
          'minecraft:story/enter_the_end': { done: true, criteria_done: 1, completed_at: '2026-12-05 18:11:27' },
          'minecraft:nether/root': { done: true, criteria_done: 1, completed_at: '2026-12-01 20:05:22' },
          'minecraft:nether/find_fortress': { done: true, criteria_done: 1, completed_at: '2026-12-01 20:41:14' },
          'minecraft:nether/obtain_blaze_rod': { done: true, criteria_done: 1, completed_at: '2026-12-01 20:54:03' },
          'minecraft:nether/obtain_ancient_debris': { done: true, criteria_done: 1, completed_at: '2026-12-10 21:19:44' },
          'minecraft:nether/netherite_armor': { done: true, criteria_done: 4, completed_at: '2026-12-11 22:08:51' },
          'minecraft:nether/create_beacon': { done: true, criteria_done: 1, completed_at: '2026-12-12 15:33:12' },
          'minecraft:nether/explore_nether': { done: false, criteria_done: 4 },
          'minecraft:end/root': { done: true, criteria_done: 1, completed_at: '2026-12-05 18:11:30' },
          'minecraft:end/kill_dragon': { done: true, criteria_done: 1, completed_at: '2026-12-05 18:29:47' },
          'minecraft:end/enter_end_gateway': { done: true, criteria_done: 1, completed_at: '2026-12-05 18:36:12' },
          'minecraft:end/find_end_city': { done: true, criteria_done: 1, completed_at: '2026-12-05 18:54:09' },
          'minecraft:end/elytra': { done: true, criteria_done: 1, completed_at: '2026-12-09 19:22:38' },
          'minecraft:adventure/root': { done: true, criteria_done: 1, completed_at: '2026-11-28 18:16:40' },
          'minecraft:adventure/kill_a_mob': { done: true, criteria_done: 1, completed_at: '2026-11-28 18:35:19' },
          'minecraft:adventure/sleep_in_bed': { done: true, criteria_done: 1, completed_at: '2026-11-28 18:40:01' },
          'minecraft:adventure/trade': { done: true, criteria_done: 1, completed_at: '2026-12-02 12:18:45' },
          'minecraft:adventure/totem_of_undying': { done: true, criteria_done: 1, completed_at: '2026-12-07 16:50:11' },
          'minecraft:adventure/hero_of_the_village': { done: true, criteria_done: 1, completed_at: '2026-12-07 17:14:29' },
          'minecraft:adventure/adventuring_time': { done: false, criteria_done: 28 },
          'minecraft:adventure/kill_all_mobs': { done: false, criteria_done: 24 },
          'minecraft:husbandry/root': { done: true, criteria_done: 1, completed_at: '2026-11-29 10:05:11' },
          'minecraft:husbandry/plant_seed': { done: true, criteria_done: 1, completed_at: '2026-11-29 10:12:44' },
          'minecraft:husbandry/breed_an_animal': { done: true, criteria_done: 1, completed_at: '2026-11-29 10:25:19' },
          'minecraft:husbandry/tame_an_animal': { done: true, criteria_done: 1, completed_at: '2026-12-03 14:18:03' },
          'minecraft:husbandry/balanced_diet': { done: false, criteria_done: 19 },
          'minecraft:husbandry/bred_all_animals': { done: false, criteria_done: 14 },
        },
      },
    },
    {
      uuid: DEMO_UUIDS['.Nav_desu'],
      name: '.Nav_desu',
      bedrock: true,
      online: true,
      whitelisted: true,
      op_level: 0,
      banned: false,
      ban_reason: null,
      last_seen: '2026-12-14 14:55',
      has_nbt: true,
      gamemode: 'survival',
      health: 17.5,
      food: 16,
      xp_level: 22,
      xp_progress: 0.35,
      dimension: 'the_nether',
      pos: [-88.2, 54.0, 219.6],
      armor: {
        helmet: { slot: 103, id: 'minecraft:diamond_helmet', name: 'Diamond Helmet', count: 1, enchantments: ['Protection 3'] },
        chestplate: { slot: 102, id: 'minecraft:diamond_chestplate', name: 'Diamond Chestplate', count: 1, enchantments: ['Fire Protection 4'] },
        leggings: { slot: 101, id: 'minecraft:diamond_leggings', name: 'Diamond Leggings', count: 1, enchantments: ['Protection 3'] },
        boots: { slot: 100, id: 'minecraft:diamond_boots', name: 'Diamond Boots', count: 1, enchantments: ['Feather Falling 4'] },
        offhand: { slot: -106, id: 'minecraft:shield', name: 'Shield', count: 1, damage: 45 },
      },
      inventory: [
        { slot: 0, id: 'minecraft:diamond_sword', name: 'Diamond Sword', count: 1, enchantments: ['Sharpness 4', 'Fire Aspect 2'] },
        { slot: 1, id: 'minecraft:diamond_pickaxe', name: 'Diamond Pickaxe', count: 1, enchantments: ['Efficiency 4', 'Unbreaking 3'] },
        { slot: 2, id: 'minecraft:trident', name: 'Trident', count: 1, enchantments: ['Loyalty 3'] },
        { slot: 3, id: 'minecraft:cooked_beef', name: 'Cooked Beef', count: 38 },
        { slot: 4, id: 'minecraft:potion', name: 'Fire Resistance Potion', count: 2 },
        { slot: 9, id: 'minecraft:redstone', name: 'Redstone Dust', count: 64 },
        { slot: 10, id: 'minecraft:quartz', name: 'Nether Quartz', count: 49 },
      ],
      ender_chest: [
        { slot: 0, id: 'minecraft:diamond', name: 'Diamond', count: 19 },
        { slot: 1, id: 'minecraft:enchanted_book', name: 'Enchanted Book', count: 2, enchantments: ['Mending 1'] },
      ],
      stats: {
        playtime_sec: 66900,
        deaths: 9,
        mob_kills: 248,
        player_kills: 0,
        blocks_mined: 14320,
        walk_blocks: 61200,
        elytra_blocks: 0,
        jumps: 5190,
        damage_dealt: 8450,
        damage_taken: 3920,
        time_since_death_sec: 9800,
        top_mined: [
          { id: 'minecraft:netherrack', count: 5210 },
          { id: 'minecraft:cobbled_deepslate', count: 3120 },
          { id: 'minecraft:ancient_debris', count: 11 },
        ],
        top_killed: [
          { id: 'minecraft:blaze', count: 67 },
          { id: 'minecraft:piglin', count: 44 },
        ],
      },
      advancements: {
        completed: 14,
        total: 127,
        recent: ['Into Fire', 'Not Today, Thank You', 'Diamonds!'],
        entries: {
          'minecraft:story/root': { done: true, criteria_done: 1, completed_at: '2026-12-02 19:01:12' },
          'minecraft:story/mine_stone': { done: true, criteria_done: 1, completed_at: '2026-12-02 19:03:20' },
          'minecraft:story/upgrade_tools': { done: true, criteria_done: 1, completed_at: '2026-12-02 19:05:11' },
          'minecraft:story/smelt_iron': { done: true, criteria_done: 1, completed_at: '2026-12-02 19:14:40' },
          'minecraft:story/mine_diamond': { done: true, criteria_done: 1, completed_at: '2026-12-03 16:22:09' },
          'minecraft:story/deflect_arrow': { done: true, criteria_done: 1, completed_at: '2026-12-06 20:11:02' },
          'minecraft:story/enter_the_nether': { done: true, criteria_done: 1, completed_at: '2026-12-08 21:18:30' },
          'minecraft:nether/root': { done: true, criteria_done: 1, completed_at: '2026-12-08 21:18:34' },
          'minecraft:nether/obtain_blaze_rod': { done: true, criteria_done: 1, completed_at: '2026-12-10 17:44:50' },
          'minecraft:nether/explore_nether': { done: false, criteria_done: 2 },
          'minecraft:adventure/root': { done: true, criteria_done: 1, completed_at: '2026-12-02 19:08:00' },
          'minecraft:adventure/kill_a_mob': { done: true, criteria_done: 1, completed_at: '2026-12-02 19:21:17' },
          'minecraft:adventure/throw_trident': { done: true, criteria_done: 1, completed_at: '2026-12-11 15:09:42' },
          'minecraft:adventure/adventuring_time': { done: false, criteria_done: 11 },
          'minecraft:husbandry/root': { done: true, criteria_done: 1, completed_at: '2026-12-03 11:02:18' },
          'minecraft:husbandry/plant_seed': { done: true, criteria_done: 1, completed_at: '2026-12-03 11:07:55' },
        },
      },
    },
    {
      uuid: DEMO_UUIDS.Arnav,
      name: 'Arnav',
      bedrock: false,
      online: false,
      whitelisted: true,
      op_level: 0,
      banned: false,
      ban_reason: null,
      last_seen: '2026-12-13 22:14',
      has_nbt: true,
      gamemode: 'survival',
      health: 14,
      food: 18,
      xp_level: 15,
      xp_progress: 0.2,
      dimension: 'overworld',
      pos: [512.0, 71.0, 96.4],
      armor: {
        helmet: { slot: 103, id: 'minecraft:iron_helmet', name: 'Iron Helmet', count: 1 },
        chestplate: { slot: 102, id: 'minecraft:diamond_chestplate', name: 'Diamond Chestplate', count: 1, enchantments: ['Protection 2'] },
        leggings: { slot: 101, id: 'minecraft:iron_leggings', name: 'Iron Leggings', count: 1 },
        boots: { slot: 100, id: 'minecraft:iron_boots', name: 'Iron Boots', count: 1 },
        offhand: { slot: -106, id: 'minecraft:torch', name: 'Torch', count: 29 },
      },
      inventory: [
        { slot: 0, id: 'minecraft:diamond_sword', name: 'Diamond Sword', count: 1, enchantments: ['Smite 3'] },
        { slot: 1, id: 'minecraft:iron_pickaxe', name: 'Iron Pickaxe', count: 1 },
        { slot: 2, id: 'minecraft:bread', name: 'Bread', count: 24 },
        { slot: 9, id: 'minecraft:emerald', name: 'Emerald', count: 18 },
        { slot: 10, id: 'minecraft:oak_log', name: 'Oak Log', count: 42 },
      ],
      ender_chest: [
        { slot: 0, id: 'minecraft:golden_apple', name: 'Golden Apple', count: 5 },
      ],
      stats: {
        playtime_sec: 32400,
        deaths: 6,
        mob_kills: 112,
        player_kills: 0,
        blocks_mined: 7820,
        walk_blocks: 38400,
        elytra_blocks: 0,
        jumps: 2910,
        damage_dealt: 3640,
        damage_taken: 1820,
        time_since_death_sec: 4200,
        top_mined: [
          { id: 'minecraft:stone', count: 2910 },
          { id: 'minecraft:oak_log', count: 640 },
        ],
        top_killed: [
          { id: 'minecraft:creeper', count: 29 },
          { id: 'minecraft:spider', count: 24 },
        ],
      },
      advancements: {
        completed: 26,
        total: 122,
        recent: ['Local Brewery', 'What a Deal!', 'Monster Hunter'],
      },
    },
    {
      uuid: DEMO_UUIDS.Griefer99,
      name: 'Griefer99',
      bedrock: false,
      online: false,
      whitelisted: false,
      op_level: 0,
      banned: true,
      ban_reason: 'Spawn griefing',
      last_seen: '2026-12-10 18:40',
      has_nbt: true,
      gamemode: 'survival',
      health: 6,
      food: 11,
      xp_level: 1,
      xp_progress: 0.1,
      dimension: 'overworld',
      pos: [4.2, 63.0, -11.9],
      armor: { helmet: null, chestplate: null, leggings: null, boots: null, offhand: null },
      inventory: [
        { slot: 0, id: 'minecraft:wooden_sword', name: 'Wooden Sword', count: 1 },
        { slot: 1, id: 'minecraft:flint_and_steel', name: 'Flint and Steel', count: 1 },
      ],
      ender_chest: [],
      stats: {
        playtime_sec: 480,
        deaths: 2,
        mob_kills: 0,
        player_kills: 0,
        blocks_mined: 19,
        walk_blocks: 620,
        elytra_blocks: 0,
        jumps: 84,
        damage_dealt: 45,
        damage_taken: 340,
        time_since_death_sec: 90,
        top_mined: [{ id: 'minecraft:oak_planks', count: 19 }],
        top_killed: [],
      },
      advancements: { completed: 2, total: 122, recent: ['Stone Age'] },
    },
  ];
}

const INITIAL_LOGS: string[] = [
  '[21:02:11] [main/INFO]: Loading Minecraft 26.3 with Fabric Loader 0.20.1',
  '[21:02:12] [main/INFO]: Mixing net.minecraft.server from lithium, ferritecore, c2me-fabric',
  '[21:02:13] [main/INFO]: Loading 10 mods: fabric-api, lithium, ferritecore, krypton, c2me, geyser-fabric, floodgate-fabric, spark, ledger, skinrestorer',
  '[21:02:15] [Server thread/INFO]: Starting minecraft server version 26.3',
  '[21:02:16] [Server thread/INFO]: Loading properties (online-mode=false, view-distance=10, simulation-distance=8)',
  '[21:02:17] [Server thread/INFO]: Seed: [-3691007458655063350]',
  '[21:02:18] [Server thread/INFO]: Preparing level "world"',
  '[21:02:20] [Server thread/INFO]: Preparing start region for dimension minecraft:overworld',
  '[21:02:23] [Server thread/INFO]: Done (4.821s)! For help, type "help"',
  '[21:02:24] [Geyser-Fabric/INFO]: Registered with the external signaling service (NetherNet Online)',
  '[21:02:25] [Playit/INFO]: Tunnel active: 2 endpoints bound (Java 25565, Bedrock 19132)',
  '[21:02:27] [Ledger/INFO]: Ledger SQLite database initialized at world/ledger.sqlite',
  '[21:03:02] [Server thread/INFO]: Gamerule keepInventory set to false',
  '[21:03:02] [Server thread/INFO]: Gamerule playersSleepingPercentage set to 25',
  '[21:04:09] [User Authenticator/INFO]: UUID of player Luth is 11111111-1111-1111-1111-111111111111',
  '[21:04:09] [Server thread/INFO]: Luth joined the game',
  '[21:05:18] [Server thread/INFO]: [CHAT] <Luth> logging in near spawn base (-312z)',
  '[21:06:41] [Geyser-Fabric/INFO]: Floodgate player logged in as .Nav_desu (00000000-0000-0000-0009-01f123456789)',
  '[21:06:41] [Server thread/INFO]: .Nav_desu joined the game',
  '[21:07:22] [Server thread/INFO]: [CHAT] <.Nav_desu> heading to the nether blaze farm!',
  '[21:09:12] [Server thread/INFO]: [CHAT] <Luth> base chunk loader looks super smooth at 20 tps',
  '[21:11:30] [Server thread/WARN]: Can\'t keep up! Is the server overloaded? Running 2041ms or 40 ticks behind',
  '[21:12:45] [Server thread/INFO]: [spark] TPS from last 5s, 10s, 1m, 5m, 15m: *20.0, 20.0, 19.98, 19.95, 19.92',
  '[21:12:45] [Server thread/INFO]: [spark] Tick durations (min/med/95%ile/max ms): min: 3.8, median: 5.9, 95%ile: 11.4, max: 19.2',
  '[21:15:00] [AutoBackup/INFO]: Saved the game (world_2026-12-13_21-15-00.tar.gz synced to Google Drive)',
];

function computeLogCounts(lines: string[]) {
  let err = 0;
  let warn = 0;
  let info = 0;
  for (const l of lines) {
    if (/ERROR\]|Exception|FATAL/.test(l)) err++;
    else if (/WARN\]/.test(l)) warn++;
    else info++;
  }
  return { lines, total: lines.length, err, warn, info };
}

function formatUptime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

function nowTimeStr(): string {
  return new Date().toISOString().slice(11, 19);
}

export function createInitialDemoStore(): DemoStore {
  const settings: ServerSettings = {
    online_mode: false,
    idle_mode: 'pause',
    gamemode: 'survival',
    difficulty: 'hard',
    max_players: 20,
    view_distance: 10,
    sim_distance: 8,
    sleep_pct: 50,
    min_ram: 4,
    max_ram: 7,
    motd: 'MC 26.3 Fabric Crossplay • Java + Bedrock',
    allow_flight: true,
    whitelist: true,
    pvp: true,
    keep_inventory: false,
    nether: true,
    monsters: true,
    cmd_blocks: false,
    mob_griefing: true,
    discord_configured: true,
    discord_source: 'secret',
    discord_notify_join_leave: true,
    discord_notify_backups: false,
    discord_notify_lifecycle: true,
    chat_archive_enabled: true,
    chat_archive_channel_id: '134900112233445566',
    chat_archive_webhook_configured: true,
    chat_archive_webhook_masked: 'https://discord.com/api/webhooks/1349…9z2a',
    chat_archive_include_presence: true,
    fast_backup_min: 5,
    hourly_backup_min: 60,
  };

  const snapshots: SnapshotInfo[] = [
    {
      name: 'fast_world_2026-12-13_21-15-00.tar.gz',
      time: '2026-12-13 21:15',
      size_mb: 36.4,
      tier: 'fast',
      tier_label: 'Fast (5m)',
    },
    {
      name: 'hourly_world_2026-12-13_21-00-00.tar.gz',
      time: '2026-12-13 21:00',
      size_mb: 36.2,
      tier: 'hourly',
      tier_label: 'Hourly (1h)',
    },
  ];

  const uptimeSeconds = 2 * 3600 + 14 * 60 + 9;

  const state: ServerState = {
    status: 'ONLINE',
    online: 2,
    max: 20,
    players: ['Luth', '.Nav_desu'],
    ping_ms: 2.4,
    auth: 'Cracked',
    port: 25565,
    bedrock_port: 19132,
    tps: 20.0,
    mspt: 4.2,
    cpu: 42.5,
    load1: 0.65,
    load5: 0.58,
    cpus: 2,
    vm_used: 6.4,
    vm_total: 12.7,
    vm_pct: 50.4,
    java_rss: '4.85 GB',
    heap: '-Xms4G -Xmx7G',
    uptime: formatUptime(uptimeSeconds),
    ssd_free: 106.2,
    world_mb: 98.4,
    snap_cnt: 2,
    snap_mb: 72.6,
    max_snaps: 2,
    snap_latest: '21:15',
    last_sync: '2026-12-13 21:15:02',
    next_bk: '3m',
    fast_backup_min: 5,
    hourly_backup_min: 60,
    next_fast_bk: '3m',
    next_hourly_bk: '42m',
    fast_bk_latest: '21:15',
    hourly_bk_latest: '21:00',
    rem_stop: '8.7h',
    idle_label: 'Pause (60s)',
    playit_state: 'Connected',
    tunnels: '2',
    bedrock_state: 'NetherNet Online',
    transport: 'nethernet',
    mods_cnt: 10,
    mods: [
      { name: 'fabric-api', file: 'fabric-api-0.118.0+26.3.jar', channel: 'RELEASE', mb: 2.14, enabled: true },
      { name: 'lithium', file: 'lithium-fabric-mc26.3-0.14.2.jar', channel: 'RELEASE', mb: 0.85, enabled: true },
      { name: 'ferritecore', file: 'ferritecore-7.1.1-fabric.jar', channel: 'RELEASE', mb: 0.14, enabled: true },
      { name: 'krypton', file: 'krypton-0.2.9.jar', channel: 'RELEASE', mb: 0.42, enabled: true },
      { name: 'c2me-fabric', file: 'c2me-fabric-mc26.3-0.3.1.jar', channel: 'BETA', mb: 3.68, enabled: true },
      { name: 'geyser-fabric', file: 'Geyser-Fabric-26.3.jar', channel: 'RELEASE', mb: 14.2, enabled: true },
      { name: 'floodgate-fabric', file: 'floodgate-fabric-2.2.4.jar', channel: 'RELEASE', mb: 4.15, enabled: true },
      { name: 'spark', file: 'spark-1.10.119-fabric.jar', channel: 'RELEASE', mb: 1.92, enabled: true },
      { name: 'ledger', file: 'ledger-1.3.12-26.3.jar', channel: 'RELEASE', mb: 1.48, enabled: true },
      { name: 'luckperms', file: 'LuckPerms-Fabric-5.4.145.jar', channel: 'RELEASE', mb: 1.76, enabled: true },
    ],
    hist: {
      tps: [19.8, 19.9, 20.0, 20.0, 19.9, 19.7, 20.0, 20.0, 19.9, 20.0, 20.0, 20.0],
      cpu: [34.0, 36.5, 41.2, 39.8, 44.1, 48.0, 37.5, 35.2, 39.0, 41.8, 40.2, 42.5],
      ram: [49.2, 49.4, 49.8, 50.0, 50.1, 50.5, 50.2, 49.9, 50.1, 50.3, 50.2, 50.4],
    },
    auto_backup: true,
    newest_top: false,
    status_msg: 'Server online! (Demo Mode)',
    status_col: '#34d399',
    role: 'admin',
    viewer_url: `${typeof window !== 'undefined' ? window.location.origin + window.location.pathname : 'https://luthentic484.github.io/mc-remote-2/'}?autostart=1&demoRole=viewer`,
    logs: computeLogCounts(INITIAL_LOGS),
  };

  return {
    state,
    settings,
    snapshots,
    whitelistJava: ['Luth', 'Arnav'],
    whitelistBedrock: ['.Nav_desu'],
    ops: [
      {
        uuid: DEMO_UUIDS.Luth,
        name: 'Luth',
        level: 4,
        bypassesPlayerLimit: true,
      },
    ],
    banned: [
      {
        uuid: DEMO_UUIDS.Griefer99,
        name: 'Griefer99',
        created: '2026-12-10 18:42:00 +0000',
        source: 'Panel',
        expires: 'forever',
        reason: 'Spawn griefing',
      },
    ],
    playerProfiles: createDemoProfiles(),
    waypoints: [
      { name: 'Spawn Base', dimension: 'overworld', x: 120, y: 68, z: -290, color: '#10b981' },
      { name: 'Blaze Farm', dimension: 'the_nether', x: -92, y: 54, z: 215, color: '#f59e0b' },
      { name: 'End Stronghold', dimension: 'overworld', x: -840, y: 38, z: 610, color: '#a855f7' },
    ],
    trails: {
      Luth: [
        { t: 1765658000, dim: 'overworld', x: 4, y: 64, z: -8 },
        { t: 1765658060, dim: 'overworld', x: 28, y: 66, z: -64 },
        { t: 1765658120, dim: 'overworld', x: 56, y: 67, z: -135 },
        { t: 1765658180, dim: 'overworld', x: 88, y: 68, z: -212 },
        { t: 1765658240, dim: 'overworld', x: 118, y: 68, z: -286 },
        { t: 1765658300, dim: 'overworld', x: 142.5, y: 68, z: -312.8 },
      ],
      '.Nav_desu': [
        { t: 1765657800, dim: 'the_nether', x: -92, y: 54, z: 162 },
        { t: 1765657890, dim: 'the_nether', x: -92, y: 54, z: 188 },
        { t: 1765657980, dim: 'the_nether', x: -92, y: 54, z: 204 },
        { t: 1765658070, dim: 'the_nether', x: -90, y: 54, z: 214.2 },
      ],
      Arnav: [
        { t: 1765657100, dim: 'overworld', x: -45, y: 64, z: 22 },
        { t: 1765657220, dim: 'overworld', x: 120, y: 68, z: -280 },
        { t: 1765657340, dim: 'overworld', x: 210, y: 66, z: -240 },
        { t: 1765657460, dim: 'overworld', x: 262, y: 65, z: -185 },
      ],
    },
    ledgerEvents: [
      { id: 106, time: '12-14 14:55', action: 'entity-kill', player: '@Lava', is_player: false, world: 'overworld', x: 257, y: -55, z: 265, object: 'Sulfur Cube', old_object: '', rolled_back: false },
      { id: 105, time: '12-14 14:52', action: 'item-remove', player: 'Arnav', is_player: true, world: 'overworld', x: 142, y: 68, z: -310, object: 'Diamond', old_object: '', rolled_back: false },
      { id: 104, time: '12-14 14:49', action: 'block-place', player: 'Luth', is_player: true, world: 'overworld', x: 144, y: 69, z: -314, object: 'Hopper', old_object: 'Air', rolled_back: false },
      { id: 103, time: '12-14 14:41', action: 'block-break', player: '.Nav_desu', is_player: true, world: 'the_nether', x: -88, y: 54, z: 219, object: 'Ancient Debris', old_object: 'Ancient Debris', rolled_back: false },
      { id: 102, time: '12-14 14:35', action: 'entity-kill', player: '.Nav_desu', is_player: true, world: 'the_nether', x: -91, y: 54, z: 216, object: 'Blaze', old_object: '', rolled_back: false },
      { id: 101, time: '12-10 18:39', action: 'block-break', player: 'Griefer99', is_player: true, world: 'overworld', x: 4, y: 64, z: -12, object: 'Chest', old_object: 'Chest', rolled_back: true },
    ],
    schedules: {
      auto_restart_hours: 6,
      stop_warning_min: 5,
      weather_clear_min: 30,
      announce_min: 60,
      announce_text: 'Welcome to MC 26.3! Backups run every 15m.',
    },
    uptimeSeconds,
    stoppedCleanly: false,
  };
}

export function tickDemoStore(store: DemoStore): DemoStore {
  if (store.state.status !== 'ONLINE') {
    return store;
  }

  const nextSec = store.uptimeSeconds + 3;
  const wave = Math.sin(nextSec / 9);
  const tps = Number((19.88 + wave * 0.12).toFixed(1));
  const mspt = Number((4.6 - wave * 1.1).toFixed(1));
  const cpu = Number(Math.max(18, Math.min(82, (store.state.cpu ?? 42.5) + wave * 2.4)).toFixed(1));
  const vmPct = Number(
    Math.max(46, Math.min(62, store.state.vm_pct + Math.cos(nextSec / 14) * 0.3)).toFixed(1),
  );
  const vmUsed = Number(((vmPct / 100) * store.state.vm_total).toFixed(2));

  const nextState: ServerState = {
    ...store.state,
    tps,
    mspt,
    cpu,
    load1: Number((cpu / 62).toFixed(2)),
    load5: Number(((cpu * 0.9) / 62).toFixed(2)),
    vm_pct: vmPct,
    vm_used: vmUsed,
    ping_ms: Number((2.2 + Math.abs(wave) * 0.6).toFixed(1)),
    uptime: formatUptime(nextSec),
    hist: {
      tps: [...store.state.hist.tps.slice(-19), tps],
      cpu: [...store.state.hist.cpu.slice(-19), cpu],
      ram: [...store.state.hist.ram.slice(-19), vmPct],
    },
  };

  const nextProfiles = store.playerProfiles.map((prof) => {
    const isOnline = store.state.players.some((p) => p.toLowerCase() === prof.name.toLowerCase());
    if (!isOnline || !prof.pos) return prof;
    const stepAngle = nextSec * 0.11 + prof.name.length;
    const dx = Math.cos(stepAngle) * 3.8;
    const dz = Math.sin(stepAngle) * 3.8;
    return {
      ...prof,
      pos: [
        Number((prof.pos[0] + dx).toFixed(1)),
        prof.pos[1],
        Number((prof.pos[2] + dz).toFixed(1)),
      ] as [number, number, number],
    };
  });

  const nextTrails: Record<string, TrailPoint[]> = { ...store.trails };
  const nowSec = Math.floor(Date.now() / 1000);
  for (const prof of nextProfiles) {
    const isOnline = store.state.players.some((p) => p.toLowerCase() === prof.name.toLowerCase());
    if (!isOnline || !prof.pos) continue;
    const prevPts = nextTrails[prof.name] ?? [];
    const lastPt = prevPts[prevPts.length - 1];
    const dim = prof.dimension ?? 'overworld';
    const moved =
      !lastPt ||
      lastPt.dim !== dim ||
      Math.hypot(prof.pos[0] - lastPt.x, prof.pos[2] - lastPt.z) >= 3.0;
    if (moved) {
      nextTrails[prof.name] = [
        ...prevPts.slice(-299),
        { t: nowSec, dim, x: prof.pos[0], y: prof.pos[1], z: prof.pos[2] },
      ];
    }
  }

  return {
    ...store,
    uptimeSeconds: nextSec,
    state: nextState,
    playerProfiles: nextProfiles,
    trails: nextTrails,
  };
}

export function applyDemoAction(
  store: DemoStore,
  action: ActionName,
  rawCmd?: string,
): { store: DemoStore; response: ActionResponse } {
  const ts = nowTimeStr();
  let lines = [...store.state.logs.lines];
  let nextState = { ...store.state };
  let nextSnapshots = [...store.snapshots];
  let wlJava = [...store.whitelistJava];
  let wlBedrock = [...store.whitelistBedrock];
  let ops = [...store.ops];
  let banned = [...store.banned];
  let stoppedCleanly = store.stoppedCleanly;
  let response: ActionResponse = { msg: 'Action executed', col: '#34d399' };

  const appendLog = (msg: string) => {
    lines = [...lines.slice(-399), msg];
  };

  switch (action) {
    case 'start': {
      stoppedCleanly = false;
      nextState.status = 'ONLINE';
      nextState.playit_state = 'Connected';
      nextState.tunnels = '2';
      nextState.bedrock_state = 'NetherNet Online';
      nextState.players = ['Luth', '.Nav_desu'];
      nextState.online = 2;
      nextState.tps = 20.0;
      nextState.status_msg = 'Server started';
      nextState.status_col = '#34d399';
      appendLog(`[${ts}] [Server thread/INFO]: Done (4.104s)! For help, type "help"`);
      appendLog(
        `[${ts}] [Geyser-Fabric/INFO]: Registered with the external signaling service (NetherNet Online)`,
      );
      response = { msg: 'Server started and online', col: '#34d399' };
      break;
    }
    case 'restart': {
      stoppedCleanly = false;
      nextState.status = 'ONLINE';
      nextState.tps = 20.0;
      nextState.status_msg = 'Server restarted cleanly';
      nextState.status_col = '#60a5fa';
      appendLog(`[${ts}] [Server thread/INFO]: Stopping server for restart...`);
      appendLog(`[${ts}] [Server thread/INFO]: Saved the game`);
      appendLog(`[${ts}] [Server thread/INFO]: Done (3.942s)! For help, type "help"`);
      response = { msg: 'Server restarted', col: '#60a5fa' };
      break;
    }
    case 'stop': {
      nextState.status = 'OFFLINE';
      nextState.online = 0;
      nextState.players = [];
      nextState.tps = 0;
      nextState.mspt = 0;
      nextState.cpu = 4.2;
      nextState.bedrock_state = 'Offline';
      nextState.status_msg = 'Server stopped (Colab idle)';
      nextState.status_col = '#fbbf24';
      appendLog(`[${ts}] [Server thread/INFO]: Stopping server`);
      appendLog(`[${ts}] [Server thread/INFO]: Saved the game`);
      response = { msg: 'Server stopped', col: '#fbbf24' };
      break;
    }
    case 'backup':
    case 'backup_hourly': {
      const isHourly = action === 'backup_hourly';
      const prefix = isHourly ? 'hourly' : 'fast';
      const tierLabel = isHourly ? 'Hourly (1h)' : 'Fast (5m)';
      const snapName = `${prefix}_world_${new Date().toISOString().slice(0, 10)}_${ts.replace(/:/g, '-')}.tar.gz`;
      const size = Number((36.1 + (nextSnapshots.length % 5) * 0.2).toFixed(1));
      const keptOther = nextSnapshots.filter((s) => (isHourly ? s.tier !== 'hourly' && !s.name.startsWith('hourly_') : s.tier !== 'fast' && !s.name.startsWith('fast_')));
      nextSnapshots = [
        {
          name: snapName,
          time: `${new Date().toISOString().slice(0, 10)} ${ts.slice(0, 5)}`,
          size_mb: size,
          tier: isHourly ? 'hourly' : 'fast',
          tier_label: tierLabel,
        },
        ...keptOther.slice(0, 1),
      ];
      nextState.snap_cnt = nextSnapshots.length;
      nextState.snap_mb = Number(nextSnapshots.reduce((s, x) => s + x.size_mb, 0).toFixed(1));
      nextState.snap_latest = ts.slice(0, 5);
      if (isHourly) {
        nextState.hourly_bk_latest = ts.slice(0, 5);
        nextState.next_hourly_bk = '60m';
      } else {
        nextState.fast_bk_latest = ts.slice(0, 5);
        nextState.next_fast_bk = '5m';
        nextState.next_bk = '5m';
      }
      nextState.last_sync = `${new Date().toISOString().slice(0, 10)} ${ts}`;
      nextState.status_msg = `${tierLabel} snapshot synced to Google Drive`;
      nextState.status_col = '#34d399';
      appendLog(`[${ts}] [Server thread/INFO]: Saved the game`);
      appendLog(`[${ts}] [DriveSync/INFO]: Snapshot ${snapName} (${size} MB · ${tierLabel}) synced to Google Drive`);
      response = { msg: `${tierLabel} snapshot synced (${snapName})`, col: '#34d399' };
      break;
    }
    case 'stop_sync': {
      stoppedCleanly = true;
      nextState.status = 'OFFLINE';
      nextState.online = 0;
      nextState.players = [];
      nextState.playit_state = 'Offline';
      nextState.tunnels = '0';
      nextState.bedrock_state = 'Offline';
      nextState.status_msg = 'Server stopped & synced to Drive. Tunnel closed.';
      nextState.status_col = '#f87171';
      appendLog(`[${ts}] [Server thread/INFO]: Saved the game`);
      appendLog(`[${ts}] [ColabBridge/INFO]: Final Drive sync complete. Shutting down tunnel.`);
      response = {
        msg: 'Stop & Sync triggered — Drive synced & Colab tunnel disconnected cleanly.',
        col: '#f87171',
      };
      break;
    }
    case 'playit': {
      nextState.playit_state = 'Connected';
      nextState.tunnels = '2';
      nextState.bedrock_state = 'NetherNet Online';
      appendLog(`[${ts}] [Playit/INFO]: Tunnel re-established: 2 active tunnels (25565, 19132)`);
      appendLog(
        `[${ts}] [Geyser-Fabric/INFO]: Registered with the external signaling service (NetherNet Online)`,
      );
      response = { msg: 'Playit tunnel reconnected', col: '#8b7eff' };
      break;
    }
    case 'toggle_ab': {
      nextState.auto_backup = !nextState.auto_backup;
      appendLog(
        `[${ts}] [AutoBackup/INFO]: Auto-backup ${nextState.auto_backup ? 'ENABLED' : 'PAUSED'}`,
      );
      response = {
        msg: `Auto-Backup ${nextState.auto_backup ? 'ON' : 'OFF'}`,
        col: '#34d399',
      };
      break;
    }
    case 'toggle_rev': {
      nextState.newest_top = !nextState.newest_top;
      response = {
        msg: nextState.newest_top ? 'Console order: Newest first' : 'Console order: Chronological',
        col: '#60a5fa',
      };
      break;
    }
    case 'discord_test': {
      appendLog(`[${ts}] [DiscordWebhook/INFO]: Test webhook embed delivered (Demo Mode)`);
      response = { msg: 'Discord test webhook sent (Demo)!', col: '#34d399' };
      break;
    }
    case 'chat_archive_test': {
      appendLog(`[${ts}] [ChatArchive/INFO]: Test archive message posted to Discord #${store.settings.chat_archive_channel_id || 'archive'} (Demo Mode)`);
      response = { msg: 'Chat archive test message sent (Demo)!', col: '#34d399' };
      break;
    }
    case 'save_flush': {
      appendLog(`[${ts}] [Server thread/INFO]: Saved the game`);
      response = { msg: 'World flushed to SSD (save-all flush complete).', col: '#34d399' };
      break;
    }
    case 'spark_report': {
      appendLog(`[${ts}] [spark/INFO]: TPS from last 5s, 10s, 1m, 5m, 15m: ${nextState.tps}, ${nextState.tps}, 20.0, 20.0, 19.95`);
      appendLog(`[${ts}] [spark/INFO]: MSPT: min: 1.4, med: ${nextState.mspt}, 95%ile: 8.6, max: 14.2`);
      response = { msg: `Spark check: TPS ${nextState.tps} | MSPT med ${nextState.mspt}ms`, col: '#34d399' };
      break;
    }
    case 'ledger_rollback': {
      const rbTarget = sanitizeCommand(rawCmd ?? '') || 'player:Griefer99 time:1h';
      appendLog(`[${ts}] [Ledger/INFO]: Rolled back ${rbTarget}`);
      response = { msg: `Sent: ledger rollback ${rbTarget}`, col: '#fbbf24' };
      break;
    }
    case 'cmd': {
      const clean = sanitizeCommand(rawCmd ?? '');
      if (!clean) {
        return { store, response: { msg: 'Empty command ignored', col: '#fbbf24' } };
      }
      appendLog(`[${ts}] [Panel/INFO]: > ${clean}`);
      const parts = clean.split(/\s+/);
      const root = parts[0].toLowerCase();

      if (root === 'list') {
        appendLog(
          `[${ts}] [Server thread/INFO]: There are ${nextState.players.length} of a max of ${nextState.max} players online: ${nextState.players.join(', ')}`,
        );
      } else if (root === 'tps') {
        appendLog(
          `[${ts}] [Server thread/INFO]: TPS from last 1m, 5m, 15m: ${nextState.tps}, 20.0, 19.9 (MSPT: ${nextState.mspt}ms)`,
        );
      } else if (root === 'save-all') {
        appendLog(`[${ts}] [Server thread/INFO]: Saved the game`);
      } else if (root === 'whitelist') {
        const sub = (parts[1] ?? '').toLowerCase();
        const target = parts[2];
        if (sub === 'list') {
          appendLog(
            `[${ts}] [Server thread/INFO]: There are ${wlJava.length} whitelisted Java player(s): ${wlJava.join(', ')}`,
          );
        } else if (sub === 'add' && target) {
          if (!wlJava.includes(target)) wlJava.push(target);
          appendLog(`[${ts}] [Server thread/INFO]: Added ${target} to the whitelist`);
        } else if (sub === 'remove' && target) {
          wlJava = wlJava.filter((p) => p !== target);
          appendLog(`[${ts}] [Server thread/INFO]: Removed ${target} from the whitelist`);
        } else if (sub === 'on') {
          appendLog(`[${ts}] [Server thread/INFO]: Whitelist is now turned on`);
        } else if (sub === 'off') {
          appendLog(`[${ts}] [Server thread/INFO]: Whitelist is now turned off`);
        }
      } else if (root === 'fwhitelist') {
        const sub = (parts[1] ?? '').toLowerCase();
        const rawT = parts.slice(2).join(' ').replace(/^["']|["']$/g, '').trim();
        const dotted = rawT ? `.${rawT.replace(/^\.+/, '')}` : '';
        if (sub === 'add' && dotted) {
          if (!wlBedrock.includes(dotted)) wlBedrock.push(dotted);
          appendLog(`[${ts}] [Floodgate/INFO]: Added Bedrock player ${dotted} to Floodgate whitelist`);
        } else if (sub === 'remove' && dotted) {
          wlBedrock = wlBedrock.filter((p) => p.toLowerCase() !== dotted.toLowerCase());
          appendLog(`[${ts}] [Floodgate/INFO]: Removed Bedrock player ${dotted} from Floodgate whitelist`);
        }
      } else if (root === 'kick' && parts[1]) {
        const target = parts[1];
        nextState.players = nextState.players.filter((p) => p !== target);
        nextState.online = nextState.players.length;
        appendLog(`[${ts}] [Server thread/INFO]: ${target} left the game`);
        appendLog(`[${ts}] [Server thread/INFO]: Kicked ${target}: Kicked by an operator`);
      } else if (root === 'ban' && parts[1]) {
        const target = parts[1];
        const reason = parts.slice(2).join(' ') || 'Banned by an operator.';
        nextState.players = nextState.players.filter((p) => p !== target);
        nextState.online = nextState.players.length;
        if (!banned.some((b) => b.name.toLowerCase() === target.toLowerCase())) {
          banned.push({
            uuid: DEMO_UUIDS[target] ?? `99999999-0000-0000-0000-${target.slice(0, 12).padEnd(12, '0')}`,
            name: target,
            created: new Date().toISOString().slice(0, 19).replace('T', ' '),
            source: 'Panel',
            expires: 'forever',
            reason,
          });
        }
        appendLog(`[${ts}] [Server thread/INFO]: Banned ${target}: ${reason}`);
      } else if (root === 'pardon' && parts[1]) {
        const target = parts[1];
        banned = banned.filter((b) => b.name.toLowerCase() !== target.toLowerCase());
        appendLog(`[${ts}] [Server thread/INFO]: Unbanned ${target}`);
      } else if (root === 'op' && parts[1]) {
        const target = parts[1];
        if (!ops.some((o) => o.name.toLowerCase() === target.toLowerCase())) {
          ops.push({
            uuid: DEMO_UUIDS[target] ?? `88888888-0000-0000-0000-${target.slice(0, 12).padEnd(12, '0')}`,
            name: target,
            level: 4,
            bypassesPlayerLimit: false,
          });
        }
        appendLog(`[${ts}] [Server thread/INFO]: Made ${target} a server operator`);
      } else if (root === 'deop' && parts[1]) {
        const target = parts[1];
        ops = ops.filter((o) => o.name.toLowerCase() !== target.toLowerCase());
        appendLog(`[${ts}] [Server thread/INFO]: Made ${target} no longer a server operator`);
      } else if (root === 'gamemode' && parts[1] && parts[2]) {
        appendLog(`[${ts}] [Server thread/INFO]: Set ${parts[2]}'s game mode to ${parts[1]} Mode`);
      } else if (root === 'geyser') {
        const sub = (parts[1] ?? '').toLowerCase();
        if (sub === 'version') {
          appendLog(`[${ts}] [Geyser-Fabric/INFO]: GeyserMC v2.6.3-b742 (Java 26.3, Bedrock 1.21.80+)`);
        } else if (sub === 'reload') {
          appendLog(`[${ts}] [Geyser-Fabric/INFO]: Reloaded Geyser configuration and NetherNet link`);
        }
      } else if (root === 'floodgate' && (parts[1] ?? '').toLowerCase() === 'firewall') {
        appendLog(`[${ts}] [Floodgate/INFO]: Floodgate firewall active — Playit proxy verified`);
      } else if (root === 'say') {
        const sayMsg = clean.slice(3).trim();
        if (sayMsg) {
          appendLog(`[${ts}] [Server thread/INFO]: [Server] ${sayMsg}`);
        }
      } else {
        appendLog(`[${ts}] [Server thread/INFO]: Executed "${clean}"`);
      }

      response = { msg: `Sent: ${clean}`, col: '#60a5fa' };
      break;
    }
  }

  nextState.logs = computeLogCounts(lines);

  return {
    store: {
      ...store,
      state: nextState,
      snapshots: nextSnapshots,
      whitelistJava: wlJava,
      whitelistBedrock: wlBedrock,
      ops,
      banned,
      stoppedCleanly,
    },
    response,
  };
}

export function applyDemoSettings(
  store: DemoStore,
  nextSettings: ServerSettings,
  restart: boolean,
): { store: DemoStore; response: ActionResponse } {
  const ts = nowTimeStr();
  const idleLabelMap = {
    pause: 'Pause (60s)',
    always: 'Always Run',
    '40m': 'Empty Stop: 35m',
  };

  const nextLines = [
    ...store.state.logs.lines.slice(-398),
    restart
      ? `[${ts}] [ColabBridge/INFO]: Settings saved & synced to Google Drive; server restarted.`
      : `[${ts}] [Server thread/INFO]: Applied live game rules without restart.`,
  ];

  const nextState: ServerState = {
    ...store.state,
    auth: nextSettings.online_mode ? 'Official' : 'Cracked',
    max: nextSettings.max_players,
    idle_label: idleLabelMap[nextSettings.idle_mode],
    heap: `-Xms${nextSettings.min_ram}G -Xmx${nextSettings.max_ram}G`,
    last_sync: restart ? `${new Date().toISOString().slice(0, 10)} ${ts}` : store.state.last_sync,
    logs: computeLogCounts(nextLines),
  };

  const masked =
    nextSettings.chat_archive_webhook_url && !nextSettings.chat_archive_webhook_url.includes('…')
      ? `${nextSettings.chat_archive_webhook_url.slice(0, 36)}…${nextSettings.chat_archive_webhook_url.slice(-4)}`
      : store.settings.chat_archive_webhook_masked;

  return {
    store: {
      ...store,
      settings: {
        ...nextSettings,
        chat_archive_webhook_configured: Boolean(
          nextSettings.chat_archive_webhook_url || store.settings.chat_archive_webhook_configured,
        ),
        chat_archive_webhook_masked: masked,
        chat_archive_webhook_url: undefined,
      },
      state: nextState,
    },
    response: {
      msg: restart ? 'Settings saved & synced to Drive (server restarted)' : 'Alert & archive preferences saved live',
      col: '#34d399',
    },
  };
}

export function restoreDemoSnapshot(
  store: DemoStore,
  snapshotName: string,
): { store: DemoStore; response: ActionResponse } {
  const ts = nowTimeStr();
  const nextLines = [
    ...store.state.logs.lines.slice(-396),
    `[${ts}] [DriveSync/INFO]: Stopping server for snapshot restore...`,
    `[${ts}] [DriveSync/INFO]: Saved emergency pre-restore backup`,
    `[${ts}] [DriveSync/INFO]: Extracted ${snapshotName} and synced Drive`,
    `[${ts}] [Server thread/INFO]: Done (4.210s)! Restored world online`,
  ];
  return {
    store: {
      ...store,
      state: {
        ...store.state,
        status: 'ONLINE',
        last_sync: `${new Date().toISOString().slice(0, 10)} ${ts}`,
        logs: computeLogCounts(nextLines),
      },
    },
    response: {
      msg: `Restored ${snapshotName} cleanly`,
      col: '#34d399',
    },
  };
}

export function getDemoPlayersOverview(store: DemoStore): PlayersOverviewResponse {
  const onlineSet = new Set(store.state.players.map((p) => p.toLowerCase()));
  const wlNames = [...store.whitelistJava, ...store.whitelistBedrock];
  const wlSet = new Set(wlNames.map((n) => n.toLowerCase()));
  const opMap = new Map(store.ops.map((o) => [o.name.toLowerCase(), o.level]));
  const banSet = new Set(store.banned.map((b) => b.name.toLowerCase()));

  const known: PlayerSummary[] = store.playerProfiles
    .map((p) => ({
      uuid: p.uuid,
      name: p.name,
      bedrock: p.bedrock,
      online: onlineSet.has(p.name.toLowerCase()),
      op_level: opMap.get(p.name.toLowerCase()) ?? null,
      whitelisted: wlSet.has(p.name.toLowerCase()),
      banned: banSet.has(p.name.toLowerCase()),
      last_seen: p.last_seen,
      playtime_sec: p.stats.playtime_sec,
      deaths: p.stats.deaths,
      mob_kills: p.stats.mob_kills,
      blocks_mined: p.stats.blocks_mined,
      has_data: p.has_nbt,
    }))
    .sort((a, b) => Number(b.online) - Number(a.online) || b.playtime_sec - a.playtime_sec);

  const whitelist: WhitelistEntry[] = wlNames.map((name) => ({
    uuid: DEMO_UUIDS[name] ?? `00000000-1111-2222-3333-${name.slice(0, 12).padEnd(12, '0')}`,
    name,
  }));

  return {
    known,
    whitelist,
    ops: [...store.ops],
    banned: [...store.banned],
    whitelist_enabled: store.settings.whitelist,
  };
}

export function getDemoPlayerDetail(
  store: DemoStore,
  query: { uuid?: string; name?: string },
): PlayerDetailResponse {
  const uq = (query.uuid ?? '').toLowerCase();
  const nq = (query.name ?? '').toLowerCase();
  const match = store.playerProfiles.find(
    (p) => (uq && p.uuid.toLowerCase() === uq) || (nq && p.name.toLowerCase() === nq),
  );
  if (!match) {
    throw new Error('Player data not found in demo world.');
  }
  const nl = match.name.toLowerCase();
  const op = store.ops.find((o) => o.name.toLowerCase() === nl);
  const ban = store.banned.find((b) => b.name.toLowerCase() === nl);
  const wl = [...store.whitelistJava, ...store.whitelistBedrock].some((w) => w.toLowerCase() === nl);
  const isOnline = store.state.players.some((p) => p.toLowerCase() === nl);
  return {
    ...match,
    online: isOnline,
    op_level: op?.level ?? 0,
    whitelisted: wl,
    banned: Boolean(ban),
    ban_reason: ban?.reason ?? null,
  };
}

export function getDemoRadar(store: DemoStore, source: MapSource = 'live'): RadarResponse {
  const onlineSet = new Set(store.state.players.map((p) => p.toLowerCase()));
  const latestSnap = store.snapshots[0] ?? null;
  const players: RadarPlayer[] = store.playerProfiles
    .filter((p) => Array.isArray(p.pos) && p.pos.length >= 3)
    .map((p, idx) => {
      const px = source === 'backup' ? Number((p.pos![0] - 18).toFixed(1)) : p.pos![0];
      const pz = source === 'backup' ? Number((p.pos![2] + 14).toFixed(1)) : p.pos![2];
      return {
        uuid: p.uuid,
        name: p.name,
        bedrock: p.bedrock,
        online: source === 'live' && onlineSet.has(p.name.toLowerCase()),
        dimension: p.dimension ?? 'overworld',
        x: px,
        y: p.pos![1],
        z: pz,
        health: p.health,
        last_seen: p.last_seen,
        spawn_pos: idx === 0 ? { dimension: 'overworld', x: 120, y: 72, z: -290 } : null,
        death_pos: idx === 2 ? { dimension: 'overworld', x: 257, y: -55, z: 265 } : null,
      };
    });
  return {
    seed: '-3691007458655063350',
    players,
    waypoints: [...store.waypoints],
    regions: {
      overworld: [
        [-1, -1],
        [0, -1],
        [-1, 0],
        [0, 0],
      ],
      the_nether: [[0, 0], [-1, 0]],
      the_end: [
        [-1, -1],
        [0, -1],
        [-1, 0],
        [0, 0],
      ],
    },
    region_revs: {
      overworld: { '-1,-1': 1, '0,-1': 1, '-1,0': 1, '0,0': 1 },
      the_nether: { '0,0': 1, '-1,0': 1 },
      the_end: { '-1,-1': 1, '0,-1': 1, '-1,0': 1, '0,0': 1 },
    },
    trails: store.trails,
    active_source: source,
    source_label: source === 'backup' && latestSnap ? `Backup: ${latestSnap.name}` : 'Live SSD World',
    latest_backup: latestSnap,
    has_live_world: true,
    last_sync: store.state.last_sync,
  };
}

export function applyDemoClearTrails(
  store: DemoStore,
  player?: string,
): { store: DemoStore; response: ActionResponse } {
  const clean = (player ?? '').trim();
  if (!clean || clean.toLowerCase() === 'all') {
    return {
      store: { ...store, trails: {} },
      response: { msg: 'Cleared all saved player trails (Demo).', col: '#fbbf24' },
    };
  }
  const trails = Object.fromEntries(
    Object.entries(store.trails).filter(([k]) => k.toLowerCase() !== clean.toLowerCase()),
  );
  return {
    store: { ...store, trails },
    response: { msg: `Cleared trail for '${clean}' (Demo).`, col: '#fbbf24' },
  };
}

export function applyDemoWaypoint(
  store: DemoStore,
  req: { action: 'add' | 'delete'; name: string; dimension?: string; x?: number; y?: number; z?: number; color?: string },
): { store: DemoStore; response: ActionResponse } {
  const name = req.name.trim();
  if (!name) throw new Error('Waypoint name is required.');
  if (req.action === 'delete') {
    const waypoints = store.waypoints.filter((w) => w.name.toLowerCase() !== name.toLowerCase());
    return { store: { ...store, waypoints }, response: { msg: `Removed waypoint '${name}'.`, col: '#fbbf24' } };
  }
  const wp: Waypoint = {
    name,
    dimension: (req.dimension ?? 'overworld').replace(/^minecraft:/, ''),
    x: Number((req.x ?? 0).toFixed(1)),
    y: Number((req.y ?? 64).toFixed(1)),
    z: Number((req.z ?? 0).toFixed(1)),
    color: req.color ?? '#f59e0b',
  };
  const waypoints = [...store.waypoints.filter((w) => w.name.toLowerCase() !== name.toLowerCase()), wp];
  return { store: { ...store, waypoints }, response: { msg: `Saved waypoint '${name}'.`, col: '#34d399' } };
}

export function getDemoLedger(
  store: DemoStore,
  playerQ = '',
  actionQ = 'all',
  playersOnly = false,
): LedgerResponse {
  const pq = playerQ.trim().toLowerCase();
  const aq = actionQ.trim().toLowerCase();
  const events = store.ledgerEvents.filter(
    (e) =>
      (!playersOnly || (e.is_player !== false && !e.player.startsWith('@'))) &&
      (!pq || e.player.toLowerCase().includes(pq)) &&
      (!aq || aq === 'all' || e.action.toLowerCase().includes(aq)),
  );
  return { available: true, db_path: 'world/ledger.sqlite (Demo)', events };
}

const DEMO_MODRINTH_CATALOG = [
  { project_id: 'AANobbMI', slug: 'sodium', title: 'Sodium', description: 'Modern rendering engine and client optimization for Fabric.', downloads: 92400000, icon_url: '' },
  { project_id: 'gvQqBUqZ', slug: 'lithium', title: 'Lithium', description: 'General-purpose server and game logic optimization mod.', downloads: 48200000, icon_url: '' },
  { project_id: 'PtjYWJkn', slug: 'simple-voice-chat', title: 'Simple Voice Chat', description: 'Proximity voice chat for Fabric Minecraft servers.', downloads: 36100000, icon_url: '' },
  { project_id: 'fRiHVvU7', slug: 'ledger', title: 'Ledger', description: 'Block, chest, and entity logging + rollback for Fabric.', downloads: 1240000, icon_url: '' },
  { project_id: 'l6YH9Als', slug: 'spark', title: 'spark', description: 'Performance profiler, TPS/MSPT monitor & memory inspector.', downloads: 19400000, icon_url: '' },
  { project_id: 'u6dRKJwZ', slug: 'roughly-enough-items', title: 'Roughly Enough Items (REI)', description: 'Clean recipe and item usage viewer.', downloads: 41000000, icon_url: '' },
];

export function searchDemoMods(store: DemoStore, query = ''): ModSearchResponse {
  const q = query.trim().toLowerCase();
  const installed = new Set(store.state.mods.map((m) => m.name.toLowerCase()));
  const hits = DEMO_MODRINTH_CATALOG.filter(
    (m) => !q || m.title.toLowerCase().includes(q) || m.slug.toLowerCase().includes(q) || m.description.toLowerCase().includes(q),
  ).map((m) => ({ ...m, installed: installed.has(m.slug.toLowerCase()) }));
  return { results: hits };
}

export function applyDemoModOp(
  store: DemoStore,
  op: 'install' | 'toggle' | 'remove',
  val: string,
): { store: DemoStore; response: ActionResponse } {
  let mods = [...store.state.mods];
  let response: ActionResponse = { msg: 'Mod updated (Demo)', col: '#34d399' };
  if (op === 'install') {
    const clean = val.trim().toLowerCase();
    const fn = `${clean}-mc26.3-1.0.0.jar`;
    if (!mods.some((m) => m.name.toLowerCase() === clean)) {
      mods.push({ name: clean, file: fn, channel: 'RELEASE', mb: 1.45, enabled: true });
    }
    response = { msg: `Installed ${fn} (26.3 Fabric). Restart server to load.`, col: '#34d399' };
  } else if (op === 'toggle') {
    if (val.toLowerCase().startsWith('fabric-api')) throw new Error('fabric-api cannot be disabled.');
    mods = mods.map((m) => {
      if (m.file !== val) return m;
      const nowEnabled = m.enabled === false;
      const file = nowEnabled ? val.replace(/\.disabled$/, '') : `${val}.disabled`;
      response = { msg: `${nowEnabled ? 'Enabled' : 'Disabled'} ${file}.`, col: nowEnabled ? '#34d399' : '#fbbf24' };
      return { ...m, file, enabled: nowEnabled };
    });
  } else if (op === 'remove') {
    if (val.toLowerCase().startsWith('fabric-api')) throw new Error('fabric-api cannot be removed.');
    mods = mods.filter((m) => m.file !== val);
    response = { msg: `Removed ${val}.`, col: '#fbbf24' };
  }
  return {
    store: { ...store, state: { ...store.state, mods, mods_cnt: mods.length } },
    response,
  };
}

export function getDemoSparkReport(store: DemoStore): SparkReport {
  return {
    tps_5s: store.state.tps ?? 20.0,
    tps_10s: store.state.tps ?? 20.0,
    tps_1m: 20.0,
    tps_5m: 19.98,
    tps_15m: 19.95,
    mspt_min: 1.4,
    mspt_med: store.state.mspt ?? 4.2,
    mspt_p95: 8.6,
    mspt_max: 14.2,
    cpu_process: store.state.cpu ?? 38.4,
    cpu_system: 54.2,
    memory_summary: `Heap ${store.state.java_rss} (${store.state.vm_pct}% of ${store.state.vm_total} GB VM)`,
    lines: [
      `[spark] TPS from last 5s, 10s, 1m, 5m, 15m: ${store.state.tps ?? 20.0}, 20.0, 20.0, 19.98, 19.95`,
      `[spark] MSPT: min: 1.4, med: ${store.state.mspt ?? 4.2}, 95%ile: 8.6, max: 14.2`,
      `[spark] CPU usage: ${store.state.cpu ?? 38.4}% (process), 54.2% (system)`,
    ],
    spark_installed: true,
    server_online: store.state.status !== 'OFFLINE',
  };
}

export function applyDemoSchedules(
  store: DemoStore,
  next: ScheduleConfig,
): { store: DemoStore; response: ActionResponse } {
  return {
    store: { ...store, schedules: next },
    response: { msg: 'Scheduled automation saved (Demo)!', col: '#34d399' },
  };
}
