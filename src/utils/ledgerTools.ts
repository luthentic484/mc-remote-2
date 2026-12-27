import type { LedgerEvent } from '../types/server';

export interface LedgerCluster {
  key: string;
  player: string;
  isEnv: boolean;
  action: string;
  world: string;
  objectSummary: string;
  count: number;
  firstTime: string;
  lastTime: string;
  centerX: number;
  centerY: number;
  centerZ: number;
  rolledBackAll: boolean;
  rolledBackSome: boolean;
  events: LedgerEvent[];
}

export interface RollbackBuilderInput {
  player: string;
  timeWindow: string; // e.g. '15m', '1h', '6h', '24h'
  radius: string; // '' | '10' | '25' | '50' | '100'
  action: string; // '' | 'block-break' | 'block-place' | 'item-remove' | ...
  world?: string;
}

export interface MapFocusTarget {
  dimension: 'overworld' | 'the_nether' | 'the_end';
  x: number;
  y: number;
  z: number;
  label: string;
  nonce: number;
}

function parseTimestampMs(raw: string): number | null {
  if (!raw) return null;
  const iso = raw.includes('T') ? raw : raw.replace(' ', 'T');
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Collapse consecutive Ledger events sharing player + action + world + object within a
 * rolling gap window so repetitive mining/building never buries real grief signals.
 */
export function clusterLedgerEvents(
  events: LedgerEvent[],
  maxGapMinutes = 10,
): LedgerCluster[] {
  if (!events.length) return [];
  const clusters: LedgerCluster[] = [];
  const maxGapMs = Math.max(1, maxGapMinutes) * 60_000;

  for (const ev of events) {
    const obj = (ev.object || ev.old_object || 'unknown').trim();
    const isEnv = ev.is_player === false || ev.player.startsWith('@');
    const prev = clusters[clusters.length - 1];
    const evMs = parseTimestampMs(ev.time);
    const prevMs = prev ? parseTimestampMs(prev.lastTime) : null;
    const withinGap =
      evMs !== null && prevMs !== null ? Math.abs(evMs - prevMs) <= maxGapMs : true;

    if (
      prev &&
      prev.player === ev.player &&
      prev.action === ev.action &&
      prev.world === ev.world &&
      prev.objectSummary === obj &&
      withinGap
    ) {
      prev.events.push(ev);
      prev.count = prev.events.length;
      prev.lastTime = ev.time;
      const n = prev.events.length;
      let sx = 0;
      let sy = 0;
      let sz = 0;
      let rbCount = 0;
      for (const item of prev.events) {
        sx += Number(item.x) || 0;
        sy += Number(item.y) || 0;
        sz += Number(item.z) || 0;
        if (item.rolled_back) rbCount += 1;
      }
      prev.centerX = Math.round(sx / n);
      prev.centerY = Math.round(sy / n);
      prev.centerZ = Math.round(sz / n);
      prev.rolledBackAll = rbCount === n;
      prev.rolledBackSome = rbCount > 0 && rbCount < n;
    } else {
      clusters.push({
        key: `${ev.id}-${ev.player}-${ev.action}`,
        player: ev.player,
        isEnv,
        action: ev.action,
        world: ev.world,
        objectSummary: obj,
        count: 1,
        firstTime: ev.time,
        lastTime: ev.time,
        centerX: Math.round(Number(ev.x) || 0),
        centerY: Math.round(Number(ev.y) || 0),
        centerZ: Math.round(Number(ev.z) || 0),
        rolledBackAll: Boolean(ev.rolled_back),
        rolledBackSome: false,
        events: [ev],
      });
    }
  }

  return clusters;
}

/** Build a clean, safe `ledger rollback` argument string from guided builder inputs. */
export function buildRollbackSpec(input: RollbackBuilderInput): string {
  const parts: string[] = [];
  const cleanPlayer = input.player.trim().replace(/[^A-Za-z0-9_.*-]/g, '');
  if (cleanPlayer) {
    parts.push(`source:${cleanPlayer}`);
  }
  const cleanTime = input.timeWindow.trim().replace(/[^0-9smhdw]/gi, '');
  if (cleanTime) {
    parts.push(`time:${cleanTime}`);
  }
  const cleanRadius = input.radius.trim().replace(/[^0-9]/g, '');
  if (cleanRadius && Number(cleanRadius) > 0) {
    parts.push(`range:${cleanRadius}`);
  }
  const cleanAction = input.action.trim().replace(/[^A-Za-z0-9_-]/g, '');
  if (cleanAction && cleanAction !== 'all') {
    parts.push(`action:${cleanAction}`);
  }
  if (input.world) {
    const cleanWorld = input.world.trim().replace(/[^A-Za-z0-9:_-]/g, '');
    if (cleanWorld) parts.push(`world:${cleanWorld}`);
  }
  return parts.join(' ');
}

function escapeCsvCell(value: unknown): string {
  let s = String(value ?? '');
  // Neutralize spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** Format filtered Ledger events as RFC-4180 CSV safe for Excel/Sheets export. */
export function formatLedgerCsv(events: LedgerEvent[]): string {
  const header = ['id', 'time', 'player', 'action', 'object', 'old_object', 'world', 'x', 'y', 'z', 'rolled_back'];
  const rows = events.map((ev) =>
    [
      ev.id,
      ev.time,
      ev.player,
      ev.action,
      ev.object || '',
      ev.old_object || '',
      ev.world,
      ev.x,
      ev.y,
      ev.z,
      ev.rolled_back ? 'yes' : 'no',
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [header.join(','), ...rows].join('\r\n');
}

export function normalizeLedgerDimension(world: string): 'overworld' | 'the_nether' | 'the_end' {
  const low = String(world || '').toLowerCase();
  if (low.includes('nether')) return 'the_nether';
  if (low.includes('end')) return 'the_end';
  return 'overworld';
}
