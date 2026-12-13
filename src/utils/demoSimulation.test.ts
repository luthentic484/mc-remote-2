import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialDemoStore,
  tickDemoStore,
  applyDemoAction,
  applyDemoSettings,
  restoreDemoSnapshot,
} from './demoSimulation';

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
  const nextSettings = { ...initial.settings, max_players: 30, max_ram: 9 };
  const updated = applyDemoSettings(initial, nextSettings, true);
  assert.equal(updated.store.state.max, 30);
  assert.equal(updated.store.state.heap, '-Xms4G -Xmx9G');

  const restored = restoreDemoSnapshot(updated.store, 'world_2026-12-13_20-45-00.tar.gz');
  assert.ok(restored.store.state.logs.lines.some((l) => l.includes('Extracted world_2026-12-13_20-45-00.tar.gz')));
});
