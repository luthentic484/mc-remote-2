import type {
  LedgerResponse,
  PlayerDetailResponse,
  PlayersOverviewResponse,
  RadarResponse,
  ScheduleConfig,
  ServerSettings,
  ServerState,
  SnapshotInfo,
  SparkReport,
} from '../types/server';

const CACHED_SNAPSHOT_KEY = 'mc263_cached_snapshot_v1';
const MAX_CACHED_LINES = 350;
const MAX_CACHED_PLAYERS = 20;

export interface CachedServerSnapshot {
  recordedAt: string;
  apiUrl?: string;
  state: ServerState;
  playersOverview?: PlayersOverviewResponse | null;
  playerDetails?: Record<string, PlayerDetailResponse>;
  radar?: RadarResponse | null;
  spark?: SparkReport | null;
  settings?: ServerSettings | null;
  snapshots?: SnapshotInfo[];
  schedules?: ScheduleConfig | null;
  ledger?: LedgerResponse | null;
}

export function trimSnapshotForStorage(snap: CachedServerSnapshot): CachedServerSnapshot {
  const lines = snap.state?.logs?.lines ?? [];
  const trimmedLines =
    lines.length > MAX_CACHED_LINES ? lines.slice(-MAX_CACHED_LINES) : lines;

  let trimmedPlayers = snap.playerDetails;
  if (trimmedPlayers) {
    const entries = Object.entries(trimmedPlayers);
    if (entries.length > MAX_CACHED_PLAYERS) {
      trimmedPlayers = Object.fromEntries(entries.slice(-MAX_CACHED_PLAYERS));
    }
  }

  return {
    ...snap,
    state: {
      ...snap.state,
      viewer_url: undefined,
      logs: {
        ...snap.state.logs,
        lines: trimmedLines,
      },
    },
    playerDetails: trimmedPlayers,
  };
}

export function loadCachedSnapshot(): CachedServerSnapshot | null {
  try {
    const raw = localStorage.getItem(CACHED_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedServerSnapshot;
    if (!parsed || !parsed.state || !parsed.recordedAt) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveCachedSnapshot(snap: CachedServerSnapshot): void {
  try {
    const compact = trimSnapshotForStorage(snap);
    localStorage.setItem(CACHED_SNAPSHOT_KEY, JSON.stringify(compact));
  } catch {
    // Retry once without cached player details if storage quota is tight
    try {
      const bare = trimSnapshotForStorage({ ...snap, playerDetails: undefined });
      localStorage.setItem(CACHED_SNAPSHOT_KEY, JSON.stringify(bare));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function clearCachedSnapshot(): void {
  try {
    localStorage.removeItem(CACHED_SNAPSHOT_KEY);
  } catch {
    // ignore storage errors
  }
}

export function formatSnapshotAge(recordedAtIso: string, nowMs = Date.now()): string {
  const ts = Date.parse(recordedAtIso);
  if (Number.isNaN(ts)) return 'recently';
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 48) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

/** Return whichever cached server snapshot has the newer valid `recordedAt` timestamp. */
export function pickNewerSnapshot(
  a?: CachedServerSnapshot | null,
  b?: CachedServerSnapshot | null,
): CachedServerSnapshot | null {
  if (!a?.state && !b?.state) return null;
  if (!a?.state) return b ?? null;
  if (!b?.state) return a ?? null;
  const tsA = Date.parse(a.recordedAt || '');
  const tsB = Date.parse(b.recordedAt || '');
  if (!Number.isFinite(tsA) && !Number.isFinite(tsB)) return b;
  if (!Number.isFinite(tsA)) return b;
  if (!Number.isFinite(tsB)) return a;
  return tsB >= tsA ? b : a;
}
