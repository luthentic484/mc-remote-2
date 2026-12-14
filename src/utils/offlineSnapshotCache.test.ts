import test from 'node:test';
import assert from 'node:assert/strict';
import type { PlayerDetailResponse } from '../types/server';
import {
  formatSnapshotAge,
  pickNewerSnapshot,
  trimSnapshotForStorage,
  type CachedServerSnapshot,
} from './offlineSnapshotCache';
import { createInitialDemoStore } from './demoSimulation';

test('offlineSnapshotCache trims oversized console history and player cache cleanly', () => {
  const demo = createInitialDemoStore();
  const manyLines = Array.from({ length: 500 }, (_, i) => `[12:00:00] [Server thread/INFO]: Line ${i}`);
  const manyPlayers: Record<string, PlayerDetailResponse> = {};
  for (let i = 0; i < 25; i++) {
    manyPlayers[`u-${i}`] = { uuid: `u-${i}`, name: `Player${i}` } as unknown as PlayerDetailResponse;
  }
  const snap: CachedServerSnapshot = {
    recordedAt: '2026-12-14T18:00:00.000Z',
    apiUrl: 'https://test.trycloudflare.com',
    state: {
      ...demo.state,
      logs: { ...demo.state.logs, lines: manyLines },
    },
    playerDetails: manyPlayers,
  };

  const trimmed = trimSnapshotForStorage(snap);
  assert.equal(trimmed.state.logs.lines.length, 350);
  assert.equal(trimmed.state.logs.lines[0], '[12:00:00] [Server thread/INFO]: Line 150');
  assert.equal(Object.keys(trimmed.playerDetails ?? {}).length, 20);
});

test('formatSnapshotAge formats seconds, minutes, hours, and days', () => {
  const base = Date.parse('2026-12-14T18:00:00.000Z');
  assert.equal(formatSnapshotAge('2026-12-14T17:59:35.000Z', base), '25s ago');
  assert.equal(formatSnapshotAge('2026-12-14T17:52:00.000Z', base), '8m ago');
  assert.equal(formatSnapshotAge('2026-12-14T15:00:00.000Z', base), '3h ago');
  assert.equal(formatSnapshotAge('2026-12-11T18:00:00.000Z', base), '3d ago');
});

test('pickNewerSnapshot returns newer recorded snapshot cleanly', () => {
  const demo = createInitialDemoStore();
  const older: CachedServerSnapshot = {
    recordedAt: '2026-12-14T18:00:00.000Z',
    apiUrl: 'https://old.trycloudflare.com',
    state: demo.state,
  };
  const newer: CachedServerSnapshot = {
    recordedAt: '2026-12-14T18:05:00.000Z',
    apiUrl: 'https://new.trycloudflare.com',
    state: demo.state,
  };
  assert.equal(pickNewerSnapshot(older, newer)?.apiUrl, 'https://new.trycloudflare.com');
  assert.equal(pickNewerSnapshot(newer, older)?.apiUrl, 'https://new.trycloudflare.com');
  assert.equal(pickNewerSnapshot(null, older)?.apiUrl, 'https://old.trycloudflare.com');
  assert.equal(pickNewerSnapshot(null, null), null);
});
