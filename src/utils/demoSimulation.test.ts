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
  applyDemoWaypoint,
  getDemoLedger,
  searchDemoMods,
  applyDemoModOp,
  getDemoSparkReport,
  applyDemoSchedules,
} from './demoSimulation';
import {
  formatDimension,
  formatMcId,
  formatPlaytime,
  getItemBadge,
  getItemTextureCandidates,
  getPlayerHeadUrl,
  getSpecialItemSvgKey,
  isContainerItem,
  itemMatchesSearch,
} from './playerFormat';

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

  // Command stripping leading slash
  const cmdRes = applyDemoAction(store, 'cmd', '/tps');
  store = cmdRes.store;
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
  assert.ok(getItemTextureCandidates('minecraft:crossbow')[0].includes('crossbow_standby.png'));
  assert.ok(getItemTextureCandidates('minecraft:red_shulker_box').some((u) => u.includes('/block/red_shulker_box.png')));
  assert.equal(getPlayerHeadUrl('Luth', false)?.includes('mc-heads.net/avatar/Luth'), true);
  assert.equal(getPlayerHeadUrl('.Nav_desu', true), null);

  const luth = getDemoPlayerDetail(createInitialDemoStore(), { name: 'Luth' });
  const shulker = luth.inventory.find((it) => it.id.includes('shulker_box'));
  const bundle = luth.inventory.find((it) => it.id.includes('bundle'));
  assert.ok(shulker && isContainerItem(shulker) && (shulker.contents?.length ?? 0) >= 5);
  assert.ok(bundle && isContainerItem(bundle) && (bundle.contents?.length ?? 0) >= 3);
  assert.equal(itemMatchesSearch(shulker!, 'Tunnel Silk'), true);
  assert.equal(itemMatchesSearch(bundle!, 'Amethyst'), true);
  assert.equal(itemMatchesSearch(bundle!, 'Bedrock'), false);
});

test('Tier 2 demo helpers support radar waypoints, ledger, mod manager, spark, and schedules', () => {
  let store = createInitialDemoStore();
  const rad1 = getDemoRadar(store);
  assert.ok(rad1.players.length >= 3);
  store = applyDemoWaypoint(store, { action: 'add', name: 'Nether Hub', dimension: 'the_nether', x: 10, y: 120, z: -15 }).store;
  assert.equal(getDemoRadar(store).waypoints.some((w) => w.name === 'Nether Hub'), true);

  const led = getDemoLedger(store, 'Arnav', 'item');
  assert.equal(led.available, true);
  assert.ok(led.events.length >= 1);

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
