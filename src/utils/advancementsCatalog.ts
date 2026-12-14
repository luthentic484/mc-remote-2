export type AdvancementCategory = 'story' | 'nether' | 'end' | 'adventure' | 'husbandry';
export type AdvancementFrame = 'task' | 'goal' | 'challenge';

export interface AdvancementCatalogEntry {
  id: string;
  category: AdvancementCategory;
  title: string;
  description: string;
  icon: string;
  frame: AdvancementFrame;
  criteriaCount: number;
}

export const ADVANCEMENT_CATEGORIES: { id: AdvancementCategory; label: string; icon: string }[] = [
  { id: 'story', label: 'Minecraft', icon: 'minecraft:grass_block' },
  { id: 'nether', label: 'Nether', icon: 'minecraft:red_nether_bricks' },
  { id: 'end', label: 'The End', icon: 'minecraft:end_stone' },
  { id: 'adventure', label: 'Adventure', icon: 'minecraft:map' },
  { id: 'husbandry', label: 'Husbandry', icon: 'minecraft:hay_block' },
];

export const ADVANCEMENTS_CATALOG: AdvancementCatalogEntry[] = [
  {
    "id": "minecraft:adventure/adventuring_time",
    "category": "adventure",
    "title": "Adventuring Time",
    "description": "Discover every biome",
    "icon": "minecraft:diamond_boots",
    "frame": "challenge",
    "criteriaCount": 57
  },
  {
    "id": "minecraft:adventure/arbalistic",
    "category": "adventure",
    "title": "Arbalistic",
    "description": "Kill five unique mobs with one crossbow shot",
    "icon": "minecraft:crossbow",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/avoid_vibration",
    "category": "adventure",
    "title": "Sneak 100",
    "description": "Sneak near a Sculk Sensor or Warden to prevent it from detecting you",
    "icon": "minecraft:sculk_sensor",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/blowback",
    "category": "adventure",
    "title": "Blowback",
    "description": "Kill a Breeze with a deflected Breeze-shot Wind Charge",
    "icon": "minecraft:wind_charge",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/brush_armadillo",
    "category": "adventure",
    "title": "Isn't It Scute?",
    "description": "Get Armadillo Scutes from an Armadillo using a Brush",
    "icon": "minecraft:armadillo_scute",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/bullseye",
    "category": "adventure",
    "title": "Bullseye",
    "description": "Hit the bullseye of a Target block from at least 30 meters away",
    "icon": "minecraft:target",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/craft_decorated_pot_using_only_sherds",
    "category": "adventure",
    "title": "Careful Restoration",
    "description": "Make a Decorated Pot out of 4 Pottery Sherds",
    "icon": "minecraft:decorated_pot",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/crafters_crafting_crafters",
    "category": "adventure",
    "title": "Crafters Crafting Crafters",
    "description": "Be near a Crafter when it crafts a Crafter",
    "icon": "minecraft:crafter",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/fall_from_world_height",
    "category": "adventure",
    "title": "Caves & Cliffs",
    "description": "Free fall from the top of the world (build limit) to the bottom of the world and survive",
    "icon": "minecraft:water_bucket",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/heart_transplanter",
    "category": "adventure",
    "title": "Heart Transplanter",
    "description": "Place a Creaking Heart with the correct alignment between two Pale Oak Log blocks",
    "icon": "minecraft:creaking_heart",
    "frame": "task",
    "criteriaCount": 3
  },
  {
    "id": "minecraft:adventure/hero_of_the_village",
    "category": "adventure",
    "title": "Hero of the Village",
    "description": "Successfully defend a village from a raid",
    "icon": "minecraft:white_banner",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/honey_block_slide",
    "category": "adventure",
    "title": "Sticky Situation",
    "description": "Jump into a Honey Block to break your fall",
    "icon": "minecraft:honey_block",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/kill_a_mob",
    "category": "adventure",
    "title": "Monster Hunter",
    "description": "Kill any hostile monster",
    "icon": "minecraft:iron_sword",
    "frame": "task",
    "criteriaCount": 42
  },
  {
    "id": "minecraft:adventure/kill_all_mobs",
    "category": "adventure",
    "title": "Monsters Hunted",
    "description": "Kill one of every hostile monster",
    "icon": "minecraft:diamond_sword",
    "frame": "challenge",
    "criteriaCount": 42
  },
  {
    "id": "minecraft:adventure/kill_mob_near_sculk_catalyst",
    "category": "adventure",
    "title": "It Spreads",
    "description": "Kill a mob near a Sculk Catalyst",
    "icon": "minecraft:sculk_catalyst",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/lighten_up",
    "category": "adventure",
    "title": "Lighten Up",
    "description": "Scrape a Copper Bulb with an Axe to make it brighter",
    "icon": "minecraft:copper_bulb",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/lightning_rod_with_villager_no_fire",
    "category": "adventure",
    "title": "Surge Protector",
    "description": "Protect a Villager from an undesired shock without starting a fire",
    "icon": "minecraft:lightning_rod",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/minecraft_trials_edition",
    "category": "adventure",
    "title": "Minecraft: Trial(s) Edition",
    "description": "Step foot in a Trial Chamber",
    "icon": "minecraft:chiseled_tuff",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/ol_betsy",
    "category": "adventure",
    "title": "Ol' Betsy",
    "description": "Shoot a Crossbow",
    "icon": "minecraft:crossbow",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/overoverkill",
    "category": "adventure",
    "title": "Over-Overkill",
    "description": "Deal 50 hearts of damage in a single hit using the Mace",
    "icon": "minecraft:mace",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/play_jukebox_in_meadows",
    "category": "adventure",
    "title": "Sound of Music",
    "description": "Make the Meadows come alive with the sound of music from a Jukebox",
    "icon": "minecraft:jukebox",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/read_power_of_chiseled_bookshelf",
    "category": "adventure",
    "title": "The Power of Books",
    "description": "Read the power signal of a Chiseled Bookshelf using a Comparator",
    "icon": "minecraft:chiseled_bookshelf",
    "frame": "task",
    "criteriaCount": 2
  },
  {
    "id": "minecraft:adventure/revaulting",
    "category": "adventure",
    "title": "Revaulting",
    "description": "Unlock an Ominous Vault with an Ominous Trial Key",
    "icon": "minecraft:ominous_trial_key",
    "frame": "goal",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/root",
    "category": "adventure",
    "title": "Adventure",
    "description": "Adventure, exploration and combat",
    "icon": "minecraft:buried_treasure_map",
    "frame": "task",
    "criteriaCount": 2
  },
  {
    "id": "minecraft:adventure/salvage_sherd",
    "category": "adventure",
    "title": "Respecting the Remnants",
    "description": "Brush a Suspicious block to obtain a Pottery Sherd",
    "icon": "minecraft:brush",
    "frame": "task",
    "criteriaCount": 7
  },
  {
    "id": "minecraft:adventure/shoot_arrow",
    "category": "adventure",
    "title": "Take Aim",
    "description": "Shoot something with an Arrow",
    "icon": "minecraft:bow",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/sleep_in_bed",
    "category": "adventure",
    "title": "Sweet Dreams",
    "description": "Sleep in a Bed to change your respawn point",
    "icon": "minecraft:red_bed",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/sniper_duel",
    "category": "adventure",
    "title": "Sniper Duel",
    "description": "Kill a Skeleton from at least 50 meters away",
    "icon": "minecraft:arrow",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/spear_many_mobs",
    "category": "adventure",
    "title": "Mob Kabob",
    "description": "Hit five mobs in the same Charge attack using the Spear",
    "icon": "minecraft:iron_spear",
    "frame": "goal",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/spyglass_at_dragon",
    "category": "adventure",
    "title": "Is It a Plane?",
    "description": "Look at the Ender Dragon through a Spyglass",
    "icon": "minecraft:spyglass",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/spyglass_at_ghast",
    "category": "adventure",
    "title": "Is It a Balloon?",
    "description": "Look at a Ghast through a Spyglass",
    "icon": "minecraft:spyglass",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/spyglass_at_parrot",
    "category": "adventure",
    "title": "Is It a Bird?",
    "description": "Look at a Parrot through a Spyglass",
    "icon": "minecraft:spyglass",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/summon_iron_golem",
    "category": "adventure",
    "title": "Hired Help",
    "description": "Summon an Iron Golem to help defend a village",
    "icon": "minecraft:carved_pumpkin",
    "frame": "goal",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/throw_trident",
    "category": "adventure",
    "title": "A Throwaway Joke",
    "description": "Throw a Trident at something.\nNote: Throwing away your only weapon is not a good idea.",
    "icon": "minecraft:trident",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/totem_of_undying",
    "category": "adventure",
    "title": "Postmortal",
    "description": "Use a Totem of Undying to cheat death",
    "icon": "minecraft:totem_of_undying",
    "frame": "goal",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/trade",
    "category": "adventure",
    "title": "What a Deal!",
    "description": "Successfully trade with a Villager",
    "icon": "minecraft:emerald",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/trade_at_world_height",
    "category": "adventure",
    "title": "Star Trader",
    "description": "Trade with a Villager at the build height limit",
    "icon": "minecraft:emerald",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/trim_with_all_exclusive_armor_patterns",
    "category": "adventure",
    "title": "Smithing with Style",
    "description": "Apply these smithing templates at least once: Spire, Snout, Rib, Ward, Silence, Vex, Tide, Wayfinder",
    "icon": "minecraft:silence_armor_trim_smithing_template",
    "frame": "challenge",
    "criteriaCount": 8
  },
  {
    "id": "minecraft:adventure/trim_with_any_armor_pattern",
    "category": "adventure",
    "title": "Crafting a New Look",
    "description": "Craft trimmed armor at a Smithing Table",
    "icon": "minecraft:dune_armor_trim_smithing_template",
    "frame": "task",
    "criteriaCount": 18
  },
  {
    "id": "minecraft:adventure/two_birds_one_arrow",
    "category": "adventure",
    "title": "Two Birds, One Arrow",
    "description": "Kill two Phantoms with a piercing Arrow",
    "icon": "minecraft:crossbow",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/under_lock_and_key",
    "category": "adventure",
    "title": "Under Lock and Key",
    "description": "Unlock a Vault with a Trial Key",
    "icon": "minecraft:trial_key",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/use_lodestone",
    "category": "adventure",
    "title": "Country Lode, Take Me Home",
    "description": "Use a Compass on a Lodestone",
    "icon": "minecraft:lodestone",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/very_very_frightening",
    "category": "adventure",
    "title": "Very Very Frightening",
    "description": "Strike a Villager with lightning",
    "icon": "minecraft:trident",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/voluntary_exile",
    "category": "adventure",
    "title": "Voluntary Exile",
    "description": "Kill a raid captain.\nMaybe consider staying away from villages for the time being...",
    "icon": "minecraft:white_banner",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/walk_on_powder_snow_with_leather_boots",
    "category": "adventure",
    "title": "Light as a Rabbit",
    "description": "Walk on Powder Snow... without sinking in it",
    "icon": "minecraft:leather_boots",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/what_goes_around_comes_around",
    "category": "adventure",
    "title": "what_goes_around_comes_around",
    "description": "",
    "icon": "minecraft:ice_ball",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/who_needs_rockets",
    "category": "adventure",
    "title": "Who Needs Rockets?",
    "description": "Use a Wind Charge to launch yourself upward 8 blocks",
    "icon": "minecraft:wind_charge",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:adventure/whos_the_pillager_now",
    "category": "adventure",
    "title": "Who's the Pillager Now?",
    "description": "Give a Pillager a taste of their own medicine",
    "icon": "minecraft:crossbow",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:end/dragon_breath",
    "category": "end",
    "title": "You Need a Mint",
    "description": "Collect Dragon's Breath in a Glass Bottle",
    "icon": "minecraft:dragon_breath",
    "frame": "goal",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:end/dragon_egg",
    "category": "end",
    "title": "The Next Generation",
    "description": "Hold the Dragon Egg",
    "icon": "minecraft:dragon_egg",
    "frame": "goal",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:end/elytra",
    "category": "end",
    "title": "Sky's the Limit",
    "description": "Find Elytra",
    "icon": "minecraft:elytra",
    "frame": "goal",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:end/enter_end_gateway",
    "category": "end",
    "title": "Remote Getaway",
    "description": "Escape the island",
    "icon": "minecraft:ender_pearl",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:end/find_end_city",
    "category": "end",
    "title": "The City at the End of the Game",
    "description": "Go on in, what could happen?",
    "icon": "minecraft:purpur_block",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:end/kill_dragon",
    "category": "end",
    "title": "Free the End",
    "description": "Good luck",
    "icon": "minecraft:dragon_head",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:end/levitate",
    "category": "end",
    "title": "Great View From Up Here",
    "description": "Levitate up 50 blocks from the attacks of a Shulker",
    "icon": "minecraft:shulker_shell",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:end/respawn_dragon",
    "category": "end",
    "title": "The End... Again...",
    "description": "Respawn the Ender Dragon",
    "icon": "minecraft:end_crystal",
    "frame": "goal",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:end/root",
    "category": "end",
    "title": "The End",
    "description": "Or the beginning?",
    "icon": "minecraft:end_stone",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/allay_deliver_cake_to_note_block",
    "category": "husbandry",
    "title": "Birthday Song",
    "description": "Have an Allay drop a Cake at a Note Block",
    "icon": "minecraft:note_block",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/allay_deliver_item_to_player",
    "category": "husbandry",
    "title": "You've Got a Friend in Me",
    "description": "Have an Allay deliver items to you",
    "icon": "minecraft:cookie",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/axolotl_in_a_bucket",
    "category": "husbandry",
    "title": "The Cutest Predator",
    "description": "Catch an Axolotl in a Bucket",
    "icon": "minecraft:axolotl_bucket",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/balanced_diet",
    "category": "husbandry",
    "title": "A Balanced Diet",
    "description": "Eat everything that is edible, even if it's not good for you",
    "icon": "minecraft:apple",
    "frame": "challenge",
    "criteriaCount": 40
  },
  {
    "id": "minecraft:husbandry/bred_all_animals",
    "category": "husbandry",
    "title": "Two by Two",
    "description": "Breed all the animals!",
    "icon": "minecraft:golden_carrot",
    "frame": "challenge",
    "criteriaCount": 26
  },
  {
    "id": "minecraft:husbandry/breed_an_animal",
    "category": "husbandry",
    "title": "The Parrots and the Bats",
    "description": "Breed two animals together",
    "icon": "minecraft:wheat",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/complete_catalogue",
    "category": "husbandry",
    "title": "A Complete Catalogue",
    "description": "Tame all Cat variants!",
    "icon": "minecraft:cod",
    "frame": "challenge",
    "criteriaCount": 11
  },
  {
    "id": "minecraft:husbandry/feed_snifflet",
    "category": "husbandry",
    "title": "Little Sniffs",
    "description": "Feed a Snifflet",
    "icon": "minecraft:torchflower_seeds",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/fishy_business",
    "category": "husbandry",
    "title": "Fishy Business",
    "description": "Catch a fish",
    "icon": "minecraft:fishing_rod",
    "frame": "task",
    "criteriaCount": 4
  },
  {
    "id": "minecraft:husbandry/froglights",
    "category": "husbandry",
    "title": "With Our Powers Combined!",
    "description": "Have all Froglights in your inventory",
    "icon": "minecraft:verdant_froglight",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/kill_axolotl_target",
    "category": "husbandry",
    "title": "The Healing Power of Friendship!",
    "description": "Team up with an Axolotl and win a fight",
    "icon": "minecraft:tropical_fish_bucket",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/leash_all_frog_variants",
    "category": "husbandry",
    "title": "When the Squad Hops into Town",
    "description": "Get each Frog variant on a Lead",
    "icon": "minecraft:lead",
    "frame": "task",
    "criteriaCount": 3
  },
  {
    "id": "minecraft:husbandry/make_a_sign_glow",
    "category": "husbandry",
    "title": "Glow and Behold!",
    "description": "Make the text of any kind of sign glow",
    "icon": "minecraft:glow_ink_sac",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/obtain_netherite_hoe",
    "category": "husbandry",
    "title": "Serious Dedication",
    "description": "Use a Netherite Ingot to upgrade a Hoe, and then reevaluate your life choices",
    "icon": "minecraft:netherite_hoe",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/obtain_sniffer_egg",
    "category": "husbandry",
    "title": "Smells Interesting",
    "description": "Obtain a Sniffer Egg",
    "icon": "minecraft:sniffer_egg",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/place_dried_ghast_in_water",
    "category": "husbandry",
    "title": "Stay Hydrated!",
    "description": "Place a Dried Ghast block into water",
    "icon": "minecraft:dried_ghast",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/plant_any_sniffer_seed",
    "category": "husbandry",
    "title": "Planting the Past",
    "description": "Plant any Sniffer seed",
    "icon": "minecraft:pitcher_pod",
    "frame": "task",
    "criteriaCount": 2
  },
  {
    "id": "minecraft:husbandry/plant_seed",
    "category": "husbandry",
    "title": "A Seedy Place",
    "description": "Plant a seed and watch it grow",
    "icon": "minecraft:wheat",
    "frame": "task",
    "criteriaCount": 7
  },
  {
    "id": "minecraft:husbandry/remove_wolf_armor",
    "category": "husbandry",
    "title": "Shear Brilliance",
    "description": "Remove Wolf Armor from a Wolf using Shears",
    "icon": "minecraft:shears",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/repair_wolf_armor",
    "category": "husbandry",
    "title": "Good as New",
    "description": "Fully repair damaged Wolf Armor using Armadillo Scutes",
    "icon": "minecraft:wolf_armor",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/ride_a_boat_with_a_goat",
    "category": "husbandry",
    "title": "Whatever Floats Your Goat!",
    "description": "Get in a Boat and float with a Goat",
    "icon": "minecraft:oak_boat",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/root",
    "category": "husbandry",
    "title": "Husbandry",
    "description": "The world is full of friends and food",
    "icon": "minecraft:hay_block",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/safely_harvest_honey",
    "category": "husbandry",
    "title": "Bee Our Guest",
    "description": "Use a Campfire to collect Honey from a Beehive using a Glass Bottle without aggravating the Bees",
    "icon": "minecraft:honey_bottle",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/silk_touch_nest",
    "category": "husbandry",
    "title": "Total Beelocation",
    "description": "Move a Bee Nest or Beehive, with 3 Bees inside, using Silk Touch",
    "icon": "minecraft:bee_nest",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/tactical_fishing",
    "category": "husbandry",
    "title": "Tactical Fishing",
    "description": "Catch a Fish... without a Fishing Rod!",
    "icon": "minecraft:pufferfish_bucket",
    "frame": "task",
    "criteriaCount": 4
  },
  {
    "id": "minecraft:husbandry/tadpole_in_a_bucket",
    "category": "husbandry",
    "title": "Bukkit Bukkit",
    "description": "Catch a Tadpole in a Bucket",
    "icon": "minecraft:tadpole_bucket",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/tame_an_animal",
    "category": "husbandry",
    "title": "Best Friends Forever",
    "description": "Tame an animal",
    "icon": "minecraft:lead",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/uh_oh",
    "category": "husbandry",
    "title": "Uh Oh",
    "description": "Have a Sulfur Cube absorb a TNT block",
    "icon": "minecraft:tnt",
    "frame": "task",
    "criteriaCount": 2
  },
  {
    "id": "minecraft:husbandry/wax_off",
    "category": "husbandry",
    "title": "Wax Off",
    "description": "Scrape Wax off of a Copper block!",
    "icon": "minecraft:stone_axe",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/wax_on",
    "category": "husbandry",
    "title": "Wax On",
    "description": "Apply Honeycomb to a Copper block!",
    "icon": "minecraft:honeycomb",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:husbandry/whole_pack",
    "category": "husbandry",
    "title": "The Whole Pack",
    "description": "Tame one of each Wolf variant",
    "icon": "minecraft:bone",
    "frame": "challenge",
    "criteriaCount": 9
  },
  {
    "id": "minecraft:nether/all_effects",
    "category": "nether",
    "title": "How Did We Get Here?",
    "description": "Have every effect applied at the same time",
    "icon": "minecraft:bucket",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/all_potions",
    "category": "nether",
    "title": "A Furious Cocktail",
    "description": "Have every potion effect applied at the same time",
    "icon": "minecraft:milk_bucket",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/brew_potion",
    "category": "nether",
    "title": "Local Brewery",
    "description": "Brew a Potion",
    "icon": "minecraft:potion",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/charge_respawn_anchor",
    "category": "nether",
    "title": "Not Quite \"Nine\" Lives",
    "description": "Charge a Respawn Anchor to the maximum",
    "icon": "minecraft:respawn_anchor",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/create_beacon",
    "category": "nether",
    "title": "Bring Home the Beacon",
    "description": "Construct and place a Beacon",
    "icon": "minecraft:beacon",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/create_full_beacon",
    "category": "nether",
    "title": "Beaconator",
    "description": "Bring a Beacon to full power",
    "icon": "minecraft:beacon",
    "frame": "goal",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/distract_piglin",
    "category": "nether",
    "title": "Oh Shiny",
    "description": "Distract Piglins with gold",
    "icon": "minecraft:gold_ingot",
    "frame": "task",
    "criteriaCount": 2
  },
  {
    "id": "minecraft:nether/explore_nether",
    "category": "nether",
    "title": "Hot Tourist Destinations",
    "description": "Explore all Nether biomes",
    "icon": "minecraft:netherite_boots",
    "frame": "challenge",
    "criteriaCount": 5
  },
  {
    "id": "minecraft:nether/fast_travel",
    "category": "nether",
    "title": "Subspace Bubble",
    "description": "Use the Nether to travel 7 km in the Overworld",
    "icon": "minecraft:map",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/find_bastion",
    "category": "nether",
    "title": "Those Were the Days",
    "description": "Enter a Bastion Remnant",
    "icon": "minecraft:polished_blackstone_bricks",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/find_fortress",
    "category": "nether",
    "title": "A Terrible Fortress",
    "description": "Break your way into a Nether Fortress",
    "icon": "minecraft:nether_bricks",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/get_wither_skull",
    "category": "nether",
    "title": "Spooky Scary Skeleton",
    "description": "Obtain a Wither Skeleton's skull",
    "icon": "minecraft:wither_skeleton_skull",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/loot_bastion",
    "category": "nether",
    "title": "War Pigs",
    "description": "Loot a Chest in a Bastion Remnant",
    "icon": "minecraft:chest",
    "frame": "task",
    "criteriaCount": 4
  },
  {
    "id": "minecraft:nether/netherite_armor",
    "category": "nether",
    "title": "Cover Me in Debris",
    "description": "Get a full suit of Netherite armor",
    "icon": "minecraft:netherite_chestplate",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/obtain_ancient_debris",
    "category": "nether",
    "title": "Hidden in the Depths",
    "description": "Obtain Ancient Debris",
    "icon": "minecraft:ancient_debris",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/obtain_blaze_rod",
    "category": "nether",
    "title": "Into Fire",
    "description": "Relieve a Blaze of its rod",
    "icon": "minecraft:blaze_rod",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/obtain_crying_obsidian",
    "category": "nether",
    "title": "Who is Cutting Onions?",
    "description": "Obtain Crying Obsidian",
    "icon": "minecraft:crying_obsidian",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/return_to_sender",
    "category": "nether",
    "title": "Return to Sender",
    "description": "Destroy a Ghast with a fireball",
    "icon": "minecraft:fire_charge",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/ride_strider",
    "category": "nether",
    "title": "This Boat Has Legs",
    "description": "Ride a Strider with a Warped Fungus on a Stick",
    "icon": "minecraft:warped_fungus_on_a_stick",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/ride_strider_in_overworld_lava",
    "category": "nether",
    "title": "Feels Like Home",
    "description": "Take a Strider for a loooong ride on a lava lake in the Overworld",
    "icon": "minecraft:warped_fungus_on_a_stick",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/root",
    "category": "nether",
    "title": "Nether",
    "description": "Bring summer clothes",
    "icon": "minecraft:red_nether_bricks",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/summon_wither",
    "category": "nether",
    "title": "Withering Heights",
    "description": "Summon the Wither",
    "icon": "minecraft:nether_star",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:nether/uneasy_alliance",
    "category": "nether",
    "title": "Uneasy Alliance",
    "description": "Rescue a Ghast from the Nether, bring it safely home to the Overworld... and then kill it",
    "icon": "minecraft:ghast_tear",
    "frame": "challenge",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:story/cure_zombie_villager",
    "category": "story",
    "title": "Zombie Doctor",
    "description": "Weaken and then cure a Zombie Villager",
    "icon": "minecraft:golden_apple",
    "frame": "goal",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:story/deflect_arrow",
    "category": "story",
    "title": "Not Today, Thank You",
    "description": "Deflect a projectile with a Shield",
    "icon": "minecraft:shield",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:story/enchant_item",
    "category": "story",
    "title": "Enchanter",
    "description": "Enchant an item at an Enchanting Table",
    "icon": "minecraft:enchanted_book",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:story/enter_the_end",
    "category": "story",
    "title": "The End?",
    "description": "Enter the End Portal",
    "icon": "minecraft:end_stone",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:story/enter_the_nether",
    "category": "story",
    "title": "We Need to Go Deeper",
    "description": "Build, light, and enter a Nether Portal",
    "icon": "minecraft:flint_and_steel",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:story/follow_ender_eye",
    "category": "story",
    "title": "Eye Spy",
    "description": "Follow an Eye of Ender",
    "icon": "minecraft:ender_eye",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:story/form_obsidian",
    "category": "story",
    "title": "Ice Bucket Challenge",
    "description": "Obtain a block of Obsidian",
    "icon": "minecraft:obsidian",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:story/iron_tools",
    "category": "story",
    "title": "Isn't It Iron Pick?",
    "description": "Upgrade your Pickaxe",
    "icon": "minecraft:iron_pickaxe",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:story/lava_bucket",
    "category": "story",
    "title": "Hot Stuff",
    "description": "Fill a Bucket with lava",
    "icon": "minecraft:lava_bucket",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:story/mine_diamond",
    "category": "story",
    "title": "Diamonds!",
    "description": "Acquire diamonds",
    "icon": "minecraft:diamond",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:story/mine_stone",
    "category": "story",
    "title": "Stone Age",
    "description": "Mine Stone with your new Pickaxe",
    "icon": "minecraft:wooden_pickaxe",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:story/obtain_armor",
    "category": "story",
    "title": "Suit Up",
    "description": "Protect yourself with a piece of iron armor",
    "icon": "minecraft:iron_chestplate",
    "frame": "task",
    "criteriaCount": 4
  },
  {
    "id": "minecraft:story/root",
    "category": "story",
    "title": "Minecraft",
    "description": "The heart and story of the game",
    "icon": "minecraft:grass_block",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:story/shiny_gear",
    "category": "story",
    "title": "Cover Me with Diamonds",
    "description": "Diamond armor saves lives",
    "icon": "minecraft:diamond_chestplate",
    "frame": "task",
    "criteriaCount": 4
  },
  {
    "id": "minecraft:story/smelt_iron",
    "category": "story",
    "title": "Acquire Hardware",
    "description": "Smelt an Iron Ingot",
    "icon": "minecraft:iron_ingot",
    "frame": "task",
    "criteriaCount": 1
  },
  {
    "id": "minecraft:story/upgrade_tools",
    "category": "story",
    "title": "Getting an Upgrade",
    "description": "Construct a better Pickaxe",
    "icon": "minecraft:stone_pickaxe",
    "frame": "task",
    "criteriaCount": 1
  }
];
