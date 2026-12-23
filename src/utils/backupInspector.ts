import type {
  BackupInspectionBundle,
  LedgerEvent,
  PlayerDetailResponse,
  SnapshotInfo,
} from '../types/server';
import {
  LEDGER_WINDOW_MINUTES,
  filterEventsInWindow,
  parseEventTimestampMs,
} from './authValidation';
import { getDemoPlayersOverview, getDemoRadar, type DemoStore } from './demoSimulation';

/**
 * Deterministic shift so each simulated backup snapshot displays distinct
 * player positions, health/XP, and 15-minute ledger activity logs when inspecting
 * individual archives in Demo Mode.
 */
function hashSnapshotName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i += 1) {
    h = (h * 31 + name.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function buildDemoBackupInspection(
  store: DemoStore,
  snapshot: SnapshotInfo,
): BackupInspectionBundle {
  const seed = hashSnapshotName(snapshot.name);
  const dx = ((seed % 41) - 20) * 1.5;
  const dz = (((seed >> 4) % 41) - 20) * 1.5;

  const baseOverview = getDemoPlayersOverview(store);
  const baseRadar = getDemoRadar(store, 'backup');

  const anchorMs = parseEventTimestampMs(snapshot.time) ?? Date.now();
  const makeIso = (minsAgo: number) =>
    new Date(anchorMs - minsAgo * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ');

  const playerDetails: Record<string, PlayerDetailResponse> = {};
  for (const profile of store.playerProfiles) {
    const pos: [number, number, number] | null = profile.pos
      ? [
          Math.round((profile.pos[0] + dx) * 10) / 10,
          profile.pos[1],
          Math.round((profile.pos[2] + dz) * 10) / 10,
        ]
      : null;
    playerDetails[profile.uuid] = {
      ...profile,
      pos,
      last_seen: makeIso((seed % 9) + 1),
      xp_level:
        profile.xp_level !== null && profile.xp_level !== undefined
          ? Math.max(1, profile.xp_level - (seed % 4))
          : null,
    };
  }

  const adjustedPlayers = baseRadar.players.map((pl) => ({
    ...pl,
    x: Math.round((pl.x + dx) * 10) / 10,
    z: Math.round((pl.z + dz) * 10) / 10,
  }));

  const baseEvents: LedgerEvent[] = store.ledgerEvents.map((ev, idx) => ({
    ...ev,
    id: 90000 + (seed % 1000) * 20 + idx,
    time: makeIso(Math.min(LEDGER_WINDOW_MINUTES - 1, idx * 2 + (seed % 3))),
    x: Math.round(ev.x + dx * 0.6),
    z: Math.round(ev.z + dz * 0.6),
  }));

  // Ensure a crisp snapshot-specific marker event sits at the top of the 15-minute window
  const snapshotEvents: LedgerEvent[] = [
    {
      id: 99000 + (seed % 500),
      time: makeIso(1),
      action: seed % 2 === 0 ? 'item-remove' : 'block-place',
      player: store.playerProfiles[seed % store.playerProfiles.length]?.name || 'Luth',
      is_player: true,
      world: 'overworld',
      x: Math.round(128 + dx),
      y: 67,
      z: Math.round(-290 + dz),
      object: seed % 2 === 0 ? 'diamond' : 'spruce_planks',
      old_object: seed % 2 === 0 ? 'chest' : 'air',
      rolled_back: false,
    },
    ...baseEvents,
  ];

  const windowed = filterEventsInWindow(snapshotEvents, snapshot.time, LEDGER_WINDOW_MINUTES);

  return {
    snapshot,
    players: baseOverview,
    playerDetails,
    radar: {
      ...baseRadar,
      players: adjustedPlayers,
      active_source: 'backup',
      source_label: `Snapshot · ${snapshot.name}`,
      latest_backup: snapshot,
    },
    ledger: {
      available: true,
      db_path: `world_snapshots/${snapshot.name}/ledger.sqlite`,
      events: windowed,
    },
    perBackupSupported: true,
  };
}
