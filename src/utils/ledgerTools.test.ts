import test from 'node:test';
import assert from 'node:assert/strict';
import type { LedgerEvent } from '../types/server';
import {
  buildRollbackSpec,
  clusterLedgerEvents,
  formatLedgerCsv,
  normalizeLedgerDimension,
} from './ledgerTools';

const sampleEvents: LedgerEvent[] = [
  {
    id: 1,
    time: '2026-12-27 10:00:00',
    player: 'Griefer99',
    action: 'block-break',
    object: 'minecraft:cobblestone',
    old_object: '',
    world: 'minecraft:overworld',
    x: 10,
    y: 64,
    z: 20,
    rolled_back: false,
  },
  {
    id: 2,
    time: '2026-12-27 10:01:00',
    player: 'Griefer99',
    action: 'block-break',
    object: 'minecraft:cobblestone',
    old_object: '',
    world: 'minecraft:overworld',
    x: 12,
    y: 64,
    z: 22,
    rolled_back: false,
  },
  {
    id: 3,
    time: '2026-12-27 10:02:00',
    player: 'Luth',
    action: 'item-remove',
    object: 'minecraft:diamond',
    old_object: '',
    world: 'minecraft:the_nether',
    x: -10,
    y: 70,
    z: 5,
    rolled_back: true,
  },
];

test('clusterLedgerEvents groups consecutive matching events and computes center coords', () => {
  const clusters = clusterLedgerEvents(sampleEvents, 10);
  assert.equal(clusters.length, 2);
  assert.equal(clusters[0].count, 2);
  assert.equal(clusters[0].centerX, 11);
  assert.equal(clusters[0].centerZ, 21);
  assert.equal(clusters[1].count, 1);
  assert.equal(clusters[1].rolledBackAll, true);
});

test('buildRollbackSpec builds clean validated syntax', () => {
  const spec = buildRollbackSpec({
    player: 'Griefer99',
    timeWindow: '1h',
    radius: '25',
    action: 'block-break',
  });
  assert.equal(spec, 'source:Griefer99 time:1h range:25 action:block-break');
});

test('formatLedgerCsv safely escapes quotes and formula injection', () => {
  const csv = formatLedgerCsv([
    {
      ...sampleEvents[0],
      object: '=CMD("bad")',
    },
  ]);
  const lines = csv.split('\r\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[1].includes(`"'=CMD(""bad"")"`));
});

test('normalizeLedgerDimension maps world strings cleanly', () => {
  assert.equal(normalizeLedgerDimension('minecraft:the_nether'), 'the_nether');
  assert.equal(normalizeLedgerDimension('world_the_end'), 'the_end');
  assert.equal(normalizeLedgerDimension('world'), 'overworld');
});
