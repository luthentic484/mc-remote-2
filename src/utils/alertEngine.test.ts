import test from 'node:test';
import assert from 'node:assert/strict';
import type { ServerState } from '../types/server';
import {
  createAlertBaseline,
  detectNewAlertEvents,
  parsePresenceLogLine,
} from './alertEngine';

function makeState(overrides: Partial<ServerState> = {}): ServerState {
  return {
    status: 'ONLINE',
    online: 2,
    max: 20,
    players: ['Luth', '.Nav_desu'],
    ping_ms: 28,
    auth: 'Cracked',
    port: 25565,
    bedrock_port: 19132,
    tps: 20.0,
    mspt: 12.5,
    cpu: 35,
    load1: 0.5,
    load5: 0.4,
    cpus: 2,
    vm_used: 6.2,
    vm_total: 12.7,
    vm_pct: 48.8,
    java_rss: '4.5 GB',
    heap: '4G / 7G',
    uptime: '01:00:00',
    ssd_free: 45,
    world_mb: 120,
    snap_cnt: 2,
    snap_mb: 88,
    max_snaps: 2,
    snap_latest: '02:30',
    last_sync: '2026-12-27 02:30:00',
    next_bk: '4m',
    rem_stop: '9.5h',
    idle_label: 'Pause (60s)',
    playit_state: 'Connected',
    tunnels: '2 tunnels',
    bedrock_state: 'NetherNet Online',
    transport: 'NetherNet',
    mods_cnt: 10,
    mods: [],
    hist: { tps: [20], cpu: [35], ram: [48.8] },
    auto_backup: true,
    newest_top: false,
    status_msg: 'OK',
    status_col: '#2dd4bf',
    logs: {
      lines: [
        '[02:30:00] [Server thread/INFO]: [CHAT] <Luth> old message',
      ],
      total: 1,
      err: 0,
      warn: 0,
      info: 1,
    },
    ...overrides,
  };
}

test('parsePresenceLogLine extracts Java & Bedrock joins/leaves and ignores PlayitProbe', () => {
  const j = parsePresenceLogLine('[02:31:00] [Server thread/INFO]: .Nav_desu joined the game', 1);
  assert.equal(j?.kind, 'join');
  assert.equal(j?.player, '.Nav_desu');

  const l = parsePresenceLogLine('[02:32:00] [Server thread/INFO]: Luth left the game', 2);
  assert.equal(l?.kind, 'leave');
  assert.equal(l?.player, 'Luth');

  assert.equal(
    parsePresenceLogLine('[02:33:00] [Server thread/INFO]: PlayitProbe joined the game', 3),
    null,
  );
});

test('detectNewAlertEvents establishes quiet baseline on first poll, then emits only new events', () => {
  const b0 = createAlertBaseline();
  const s1 = makeState();
  const r1 = detectNewAlertEvents(b0, s1, 1000);
  assert.equal(r1.events.length, 0);
  assert.equal(r1.nextBaseline.initialized, true);

  const s2 = makeState({
    tps: 15.8,
    logs: {
      lines: [
        '[02:30:00] [Server thread/INFO]: [CHAT] <Luth> old message',
        '[02:31:05] [Server thread/INFO]: [CHAT] <Luth> new ping!',
        '[02:31:10] [Server thread/INFO]: Steve joined the game',
      ],
      total: 3,
      err: 0,
      warn: 0,
      info: 3,
    },
  });
  const r2 = detectNewAlertEvents(r1.nextBaseline, s2, 60_000);
  assert.equal(r2.events.some((e) => e.category === 'chat' && e.detail === 'new ping!'), true);
  assert.equal(r2.events.some((e) => e.category === 'presence' && e.title === 'Steve joined'), true);
  assert.equal(r2.events.some((e) => e.category === 'health' && e.title.includes('TPS Drop')), true);

  // Repeating immediately should respect cooldown and NOT duplicate TPS or chat alert
  const r3 = detectNewAlertEvents(r2.nextBaseline, s2, 65_000);
  assert.equal(r3.events.length, 0);
});

test('detectNewAlertEvents ignores vanilla save-all flushes and alerts only on real Drive snapshots', () => {
  const b0 = createAlertBaseline();
  const base = makeState();
  const r1 = detectNewAlertEvents(b0, base, 1_000);

  const flushState = makeState({
    logs: {
      lines: [
        ...base.logs.lines,
        '[23:55:36] [Server thread/INFO]: System chat: Saved the game',
        '[23:56:06] [Server thread/INFO]: Saved the game',
      ],
      total: 3,
      err: 0,
      warn: 0,
      info: 3,
    },
  });
  const rFlush = detectNewAlertEvents(r1.nextBaseline, flushState, 30_000);
  assert.equal(rFlush.events.some((e) => e.category === 'backups'), false);

  const realSnapState = makeState({
    logs: {
      lines: [
        ...flushState.logs.lines,
        '[23:57:00] [AutoBackup/INFO]: Saved the game (fast_world_2026-12-27.tar.gz synced to Google Drive)',
      ],
      total: 4,
      err: 0,
      warn: 0,
      info: 4,
    },
  });
  const rSnap = detectNewAlertEvents(rFlush.nextBaseline, realSnapState, 60_000);
  assert.equal(rSnap.events.filter((e) => e.category === 'backups').length, 1);

  // Within 2-minute cooldown, another snapshot line should be suppressed
  const secondSnap = makeState({
    logs: {
      lines: [
        ...realSnapState.logs.lines,
        '[23:57:30] [AutoBackup/INFO]: Saved the game (hourly_world_2026-12-27.tar.gz synced to Google Drive)',
      ],
      total: 5,
      err: 0,
      warn: 0,
      info: 5,
    },
  });
  const rCooldown = detectNewAlertEvents(rSnap.nextBaseline, secondSnap, 90_000);
  assert.equal(rCooldown.events.some((e) => e.category === 'backups'), false);
});

