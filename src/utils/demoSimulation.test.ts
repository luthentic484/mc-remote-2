import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialDemoStore,
  tickDemoStore,
  applyDemoAction,
  applyDemoSettings,
  restoreDemoSnapshot,
  getDemoPlayersOverview,
  getDemoPlayerDetail,
  getDemoRadar,
  applyDemoClearTrails,
  applyDemoWaypoint,
  getDemoLedger,
  searchDemoMods,
  applyDemoModOp,
  getDemoSparkReport,
  applyDemoSchedules,
} from './demoSimulation';
import { getDemoMapBlock } from './demoWorldMap';
import {
  MC_GLINT_TEXTURE_URL,
  blockToChunk,
  blockToRegion,
  calcBundleFullness,
  calculateTrailDistanceBlocks,
  collectNestedContainerPaths,
  formatBiomeId,
  formatDimension,
  formatEnchantmentRoman,
  formatMcId,
  formatPlaytime,
  getDefaultMaxDamage,
  getItemBadge,
  getItemRarityColor,
  getItemTextureCandidates,
  getPlayerHeadUrl,
  getSpecialItemSvgKey,
  isContainerItem,
  isCorsAssetUrl,
  isCurseEnchantment,
  itemMatchesSearch,
  normalizeMapDimension,
  pickPlayerTrailColor,
} from './playerFormat';
import { ADVANCEMENT_CATEGORIES, ADVANCEMENTS_CATALOG } from './advancementsCatalog';

test('demoSimulation starts ONLINE with Java and Bedrock players and ticks metrics', () => {
  const initial = createInitialDemoStore();
  assert.equal(initial.state.status, 'ONLINE');
  assert.deepEqual(initial.state.players, ['Luth', '.Nav_desu']);
  const ticked = tickDemoStore(initial);
  assert.equal(ticked.uptimeSeconds, initial.uptimeSeconds + 3);
  assert.equal(ticked.state.hist.tps.length, initial.state.hist.tps.length + 1);
});

test('applyDemoAction handles commands, kick/ban, toggles, backup, and stop_sync', () => {
  let store = createInitialDemoStore();

  // Command stripping leading slash + /say chat echo
  const cmdRes = applyDemoAction(store, 'cmd', '/tps');
  store = cmdRes.store;
  const sayRes = applyDemoAction(store, 'cmd', 'say meet at spawn');
  store = sayRes.store;
  assert.equal(sayRes.store.state.logs.lines.at(-1)?.includes('[Server] meet at spawn'), true);
  assert.match(cmdRes.response.msg, /tps/);
  assert.ok(store.state.logs.lines.some((l) => l.includes('TPS from last')));

  // Kick removes player
  const kickRes = applyDemoAction(store, 'cmd', 'kick Luth');
  store = kickRes.store;
  assert.equal(store.state.players.includes('Luth'), false);
  assert.equal(store.state.online, 1);

  // Toggle auto-backup and newest_top
  store = applyDemoAction(store, 'toggle_ab').store;
  assert.equal(store.state.auto_backup, false);
  store = applyDemoAction(store, 'toggle_rev').store;
  assert.equal(store.state.newest_top, true);

  // Stop & Sync marks stoppedCleanly and sets OFFLINE
  const stopSync = applyDemoAction(store, 'stop_sync');
  assert.equal(stopSync.store.stoppedCleanly, true);
  assert.equal(stopSync.store.state.status, 'OFFLINE');
});

test('applyDemoSettings and restoreDemoSnapshot update state properly', () => {
  const initial = createInitialDemoStore();
  assert.equal(initial.settings.discord_configured, true);
  assert.equal(initial.settings.discord_source, 'secret');
  const nextSettings = {
    ...initial.settings,
    max_players: 30,
    max_ram: 9,
    discord_notify_backups: true,
    discord_notify_join_leave: false,
  };
  const updated = applyDemoSettings(initial, nextSettings, true);
  assert.equal(updated.store.state.max, 30);
  assert.equal(updated.store.state.heap, '-Xms4G -Xmx9G');
  assert.equal(updated.store.settings.discord_notify_backups, true);
  assert.equal(updated.store.settings.discord_notify_join_leave, false);

  const restored = restoreDemoSnapshot(updated.store, 'world_2026-12-13_20-45-00.tar.gz');
  assert.ok(restored.store.state.logs.lines.some((l) => l.includes('Extracted world_2026-12-13_20-45-00.tar.gz')));
});

test('getDemoPlayersOverview, getDemoPlayerDetail, op/deop/pardon, and discord_test work cleanly', () => {
  let store = createInitialDemoStore();
  const ov1 = getDemoPlayersOverview(store);
  assert.equal(ov1.known.length, 4);
  assert.equal(ov1.known[0].name, 'Luth');
  assert.equal(ov1.known[0].online, true);
  assert.equal(ov1.ops.length, 1);
  assert.equal(ov1.banned.length, 1);

  // Offline player inspection works for Arnav
  const arnav = getDemoPlayerDetail(store, { name: 'Arnav' });
  assert.equal(arnav.online, false);
  assert.equal(arnav.has_nbt, true);
  assert.ok(arnav.inventory.length > 0);
  assert.ok(arnav.ender_chest.length > 0);

  // OP / De-OP / Pardon mutations sync back to overview & detail
  store = applyDemoAction(store, 'cmd', 'op Arnav').store;
  store = applyDemoAction(store, 'cmd', 'pardon Griefer99').store;
  const ov2 = getDemoPlayersOverview(store);
  assert.equal(ov2.ops.some((o) => o.name === 'Arnav'), true);
  assert.equal(ov2.banned.length, 0);
  assert.equal(getDemoPlayerDetail(store, { name: 'Arnav' }).op_level, 4);

  store = applyDemoAction(store, 'cmd', 'deop Arnav').store;
  assert.equal(getDemoPlayersOverview(store).ops.some((o) => o.name === 'Arnav'), false);

  // Discord webhook test action
  const disc = applyDemoAction(store, 'discord_test');
  assert.match(disc.response.msg, /Discord/i);
});

test('playerFormat helpers format IDs, dimensions, playtime, and item badges', () => {
  assert.equal(formatPlaytime(152400), '42h 20m');
  assert.equal(formatPlaytime(125), '2m');
  assert.equal(formatMcId('minecraft:netherite_sword'), 'Netherite Sword');
  assert.equal(formatDimension('minecraft:the_nether'), 'The Nether');
  assert.equal(getItemBadge('minecraft:elytra').short, 'ELY');
  assert.equal(getSpecialItemSvgKey('minecraft:ender_chest'), 'ender_chest');
  const crossbowCands = getItemTextureCandidates('minecraft:crossbow');
  assert.ok(crossbowCands[0].includes('/26.3/') && crossbowCands[0].includes('crossbow_standby.png'));
  assert.equal(isCorsAssetUrl(MC_GLINT_TEXTURE_URL), true);
  assert.ok(getItemTextureCandidates('minecraft:red_shulker_box').some((u) => u.includes('mc.nerothe.com')));
  assert.ok(getItemTextureCandidates('minecraft:red_shulker_box').some((u) => u.includes('/block/red_shulker_box.png')));
  assert.equal(getPlayerHeadUrl('Luth', false)?.includes('mc-heads.net/avatar/Luth'), true);
  assert.equal(getPlayerHeadUrl('.Nav_desu', true), null);

  // Roman numeral enchantments, rarity colors, durability, and bundle fullness
  assert.equal(formatEnchantmentRoman('Unbreaking 3'), 'Unbreaking III');
  assert.equal(formatEnchantmentRoman('Protection 4'), 'Protection IV');
  assert.equal(formatEnchantmentRoman('Silk Touch 1'), 'Silk Touch');
  assert.equal(formatEnchantmentRoman('Mending 1'), 'Mending');
  assert.equal(formatEnchantmentRoman('Curse of Vanishing 1'), 'Curse of Vanishing');
  assert.equal(isCurseEnchantment('Curse of Binding 1'), true);
  assert.equal(isCurseEnchantment('Efficiency 5'), false);
  assert.equal(getDefaultMaxDamage('minecraft:diamond_pickaxe'), 1561);
  assert.equal(getDefaultMaxDamage('minecraft:netherite_sword'), 2031);
  assert.equal(getDefaultMaxDamage('minecraft:elytra'), 432);
  assert.equal(
    getItemRarityColor({ id: 'minecraft:diamond_pickaxe', enchantments: ['Silk Touch 1'] }),
    '#55FFFF',
  );
  assert.equal(getItemRarityColor({ id: 'minecraft:enchanted_golden_apple' }), '#FF55FF');
  assert.deepEqual(
    calcBundleFullness([
      { id: 'minecraft:diamond', count: 32 },
      { id: 'minecraft:ender_pearl', count: 4 },
    ]),
    { usedWeight: 48, ratio: 0.75 },
  );

  const luth = getDemoPlayerDetail(createInitialDemoStore(), { name: 'Luth' });
  const shulker = luth.inventory.find((it) => it.id.includes('shulker_box'));
  const bundle = luth.inventory.find((it) => it.id.includes('bundle'));
  assert.ok(shulker && isContainerItem(shulker) && (shulker.contents?.length ?? 0) >= 5);
  assert.ok(bundle && isContainerItem(bundle) && (bundle.contents?.length ?? 0) >= 3);
  assert.equal(itemMatchesSearch(shulker!, 'Tunnel Silk'), true);
  assert.equal(itemMatchesSearch(bundle!, 'Amethyst'), true);
  assert.equal(itemMatchesSearch(bundle!, 'Bedrock'), false);

  // Deep recursive path discovery: Ender Chest -> Shulker Box -> Bundle
  const tree = collectNestedContainerPaths([
    { rootLabel: 'Inventory', items: luth.inventory },
    { rootLabel: 'Ender Chest', items: luth.ender_chest },
  ]);
  const deepBundle = tree.find(
    (n) =>
      n.rootLabel === 'Ender Chest' &&
      n.depth === 1 &&
      n.item.name === 'Trim Templates',
  );
  assert.ok(deepBundle, 'Expected nested Bundle inside Shulker Box inside Ender Chest');
  assert.deepEqual(deepBundle!.breadcrumbLabels, ['Ender Chest', 'Beacon & Valuables', 'Trim Templates']);

  // Advancements catalog coverage (127 advancements across 5 Vanilla tabs + per-player entries)
  assert.equal(ADVANCEMENT_CATEGORIES.length, 5);
  assert.equal(ADVANCEMENTS_CATALOG.length, 127);
  assert.ok((luth.advancements.entries?.['minecraft:adventure/adventuring_time']?.criteria_done ?? 0) > 0);
  assert.equal(luth.advancements.entries?.['minecraft:story/root']?.done, true);

  // World Map coordinates, trails, and block-by-block sampler
  assert.equal(blockToChunk(16), 1);
  assert.equal(blockToChunk(-1), -1);
  assert.equal(blockToRegion(511), 0);
  assert.equal(blockToRegion(-1), -1);
  assert.equal(formatBiomeId('minecraft:cherry_grove'), 'Cherry Grove');
  assert.equal(pickPlayerTrailColor('Luth'), pickPlayerTrailColor('Luth'));
  assert.equal(
    calculateTrailDistanceBlocks(
      [
        { dim: 'overworld', x: 0, z: 0 },
        { dim: 'overworld', x: 3, z: 4 },
        { dim: 'the_nether', x: 100, z: 100 },
      ],
      'overworld',
    ),
    5,
  );
  const demoBlk = getDemoMapBlock('overworld', 120, -290, 'live');
  assert.equal(demoBlk.found, true);
  assert.equal(demoBlk.block_id, 'minecraft:spruce_planks');
  assert.equal(normalizeMapDimension('minecraft:the_nether'), 'the_nether');
  assert.equal(normalizeMapDimension(-1), 'the_nether');
  assert.equal(normalizeMapDimension('end'), 'the_end');
});

test('Tier 2 demo helpers support world map regions, trails, backup source, waypoints, ledger, mod manager, spark, and schedules', () => {
  let store = createInitialDemoStore();
  const rad1 = getDemoRadar(store, 'live');
  assert.ok(rad1.players.length >= 3);
  assert.ok((rad1.regions?.overworld?.length ?? 0) >= 1);
  assert.equal(rad1.active_source, 'live');
  assert.ok((rad1.trails?.Luth?.length ?? 0) >= 3);
  const radBk = getDemoRadar(store, 'backup');
  assert.equal(radBk.active_source, 'backup');
  const ticked = tickDemoStore(store);
  assert.ok((ticked.trails.Luth?.length ?? 0) >= (store.trails.Luth?.length ?? 0));
  store = applyDemoClearTrails(store, 'Arnav').store;
  assert.equal(store.trails.Arnav, undefined);
  store = applyDemoWaypoint(store, { action: 'add', name: 'Nether Hub', dimension: 'the_nether', x: 10, y: 120, z: -15 }).store;
  assert.equal(getDemoRadar(store).waypoints.some((w) => w.name === 'Nether Hub'), true);

  const led = getDemoLedger(store, 'Arnav', 'item');
  assert.equal(led.available, true);
  assert.ok(led.events.length >= 1);
  const ledAll = getDemoLedger(store, '', 'entity-kill', false);
  assert.ok(ledAll.events.some((e) => e.player === '@Lava' && e.is_player === false));
  const ledPlayersOnly = getDemoLedger(store, '', 'entity-kill', true);
  assert.equal(ledPlayersOnly.events.some((e) => e.player === '@Lava'), false);

  store = applyDemoAction(store, 'cmd', 'fwhitelist add .XboxBuddy').store;
  assert.equal(store.whitelistBedrock.includes('.XboxBuddy'), true);

  const modSearch = searchDemoMods(store, 'sodium');
  assert.equal(modSearch.results[0].slug, 'sodium');
  store = applyDemoModOp(store, 'install', 'sodium').store;
  assert.equal(store.state.mods.some((m) => m.name === 'sodium'), true);
  const sodiumFile = store.state.mods.find((m) => m.name === 'sodium')!.file;
  store = applyDemoModOp(store, 'toggle', sodiumFile).store;
  assert.equal(store.state.mods.find((m) => m.name === 'sodium')!.enabled, false);

  const sp = getDemoSparkReport(store);
  assert.equal(sp.spark_installed, true);
  assert.ok(sp.mspt_med !== null);

  store = applyDemoSchedules(store, { ...store.schedules, weather_clear_min: 15 }).store;
  assert.equal(store.schedules.weather_clear_min, 15);
});
