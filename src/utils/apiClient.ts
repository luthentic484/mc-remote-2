import type {
  ActionName,
  ActionResponse,
  AuthCheckResponse,
  AuthVerifyResponse,
  LedgerResponse,
  MapBlockInfo,
  MapSource,
  ModSearchResponse,
  PlayerDetailResponse,
  PlayersOverviewResponse,
  RadarResponse,
  ScheduleConfig,
  ServerSettings,
  ServerState,
  SnapshotDownloadCheck,
  SnapshotsResponse,
  SparkReport,
} from '../types/server';
import { normalizeApiUrl } from './cryptoBridge';
import { LEDGER_WINDOW_MINUTES } from './authValidation';

function buildUrl(
  apiUrl: string,
  path: string,
  token: string,
  params?: Record<string, string>,
): string {
  const base = normalizeApiUrl(apiUrl);
  const qs = new URLSearchParams({ k: token, ...(params ?? {}) });
  return `${base}${path}?${qs.toString()}`;
}

async function parseJsonOrThrow<T>(res: Response, fallbackMsg: string): Promise<T> {
  if (res.status === 401 || res.status === 403) {
    throw new Error('Unauthorized: invalid API token or expired bridge link.');
  }
  if (!res.ok) {
    let serverMsg = '';
    try {
      const errBody = (await res.json()) as { msg?: string };
      if (errBody?.msg) serverMsg = errBody.msg;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(serverMsg || `${fallbackMsg} (HTTP ${res.status})`);
  }
  return (await res.json()) as T;
}

export async function fetchServerState(
  apiUrl: string,
  token: string,
  signal?: AbortSignal,
  lines?: number,
): Promise<ServerState> {
  const params = lines ? { lines: String(lines) } : undefined;
  const res = await fetch(buildUrl(apiUrl, '/api/state', token, params), {
    cache: 'no-store',
    signal,
  });
  const data = await parseJsonOrThrow<ServerState & { cards_html?: string }>(
    res,
    'Failed to poll server state',
  );
  if (!data || typeof data.status !== 'string' || !data.logs || !Array.isArray(data.logs.lines)) {
    throw new Error(
      data?.cards_html
        ? 'Colab is running the legacy HTML cell. Run the finalized single-cell launcher instead.'
        : 'Incompatible /api/state response from Colab bridge.',
    );
  }
  return data;
}

export async function postServerAction(
  apiUrl: string,
  token: string,
  action: ActionName,
  cmd?: string,
): Promise<ActionResponse> {
  const res = await fetch(buildUrl(apiUrl, '/api/action', token), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd !== undefined ? { action, cmd } : { action }),
  });
  return parseJsonOrThrow<ActionResponse>(res, `Action "${action}" failed`);
}

export async function fetchServerSettings(
  apiUrl: string,
  token: string,
): Promise<ServerSettings> {
  const res = await fetch(buildUrl(apiUrl, '/api/settings', token), {
    cache: 'no-store',
  });
  return parseJsonOrThrow<ServerSettings>(res, 'Failed to load server settings');
}

export async function postServerSettings(
  apiUrl: string,
  token: string,
  settings: ServerSettings,
  restart: boolean,
): Promise<ActionResponse> {
  const res = await fetch(buildUrl(apiUrl, '/api/settings', token), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...settings, restart }),
  });
  return parseJsonOrThrow<ActionResponse>(res, 'Failed to save server settings');
}

export async function fetchSnapshots(
  apiUrl: string,
  token: string,
): Promise<SnapshotsResponse> {
  const res = await fetch(buildUrl(apiUrl, '/api/snapshots', token), {
    cache: 'no-store',
  });
  return parseJsonOrThrow<SnapshotsResponse>(res, 'Failed to fetch Drive snapshots');
}

export async function postRestoreSnapshot(
  apiUrl: string,
  token: string,
  name: string,
): Promise<ActionResponse> {
  const res = await fetch(buildUrl(apiUrl, '/api/restore_snapshot', token), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  return parseJsonOrThrow<ActionResponse>(res, 'Failed to restore snapshot');
}

export function buildSnapshotDownloadUrl(
  apiUrl: string,
  token: string,
  name: string,
): string {
  return buildUrl(apiUrl, '/api/snapshots/download', token, { name });
}

export async function checkSnapshotDownload(
  apiUrl: string,
  token: string,
  name: string,
): Promise<SnapshotDownloadCheck> {
  const res = await fetch(
    buildUrl(apiUrl, '/api/snapshots/download', token, { name, check: '1' }),
    { cache: 'no-store' },
  );
  if (res.status === 404) {
    let serverMsg = '';
    try {
      const errBody = (await res.json()) as { msg?: string };
      if (errBody?.msg) serverMsg = errBody.msg;
    } catch {
      // Legacy Colab launcher returns plain text "Not found" for missing routes
    }
    throw new Error(
      serverMsg ||
        'Backup download endpoint unavailable — update & re-run UI_Minecraft_Server_Launcher.ipynb in Colab.',
    );
  }
  return parseJsonOrThrow<SnapshotDownloadCheck>(
    res,
    'Failed to prepare backup download',
  );
}

export async function fetchPlayersOverview(
  apiUrl: string,
  token: string,
  opts?: { backup?: string },
): Promise<PlayersOverviewResponse> {
  const query: Record<string, string> = {};
  if (opts?.backup) query.backup = opts.backup;
  const res = await fetch(buildUrl(apiUrl, '/api/players/overview', token, query), {
    cache: 'no-store',
  });
  return parseJsonOrThrow<PlayersOverviewResponse>(res, 'Failed to fetch player lists');
}

export async function fetchPlayerDetail(
  apiUrl: string,
  token: string,
  params: { uuid?: string; name?: string; sync?: boolean; backup?: string },
): Promise<PlayerDetailResponse> {
  const query: Record<string, string> = {};
  if (params.uuid) query.uuid = params.uuid;
  if (params.name) query.name = params.name;
  if (params.sync) query.sync = '1';
  if (params.backup) query.backup = params.backup;
  const res = await fetch(buildUrl(apiUrl, '/api/player', token, query), {
    cache: 'no-store',
  });
  return parseJsonOrThrow<PlayerDetailResponse>(res, 'Failed to fetch player data');
}

async function getJson<T>(
  apiUrl: string,
  token: string,
  path: string,
  fallbackMsg: string,
  params?: Record<string, string>,
): Promise<T> {
  const res = await fetch(buildUrl(apiUrl, path, token, params), { cache: 'no-store' });
  return parseJsonOrThrow<T>(res, fallbackMsg);
}

async function postJson<T>(
  apiUrl: string,
  token: string,
  path: string,
  body: unknown,
  fallbackMsg: string,
): Promise<T> {
  const res = await fetch(buildUrl(apiUrl, path, token), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return parseJsonOrThrow<T>(res, fallbackMsg);
}

export async function fetchWorldMap(
  apiUrl: string,
  token: string,
  opts?: { sync?: boolean; flush?: boolean; source?: MapSource; backup?: string },
): Promise<RadarResponse> {
  const q: Record<string, string> = {};
  if (opts?.sync) q.sync = '1';
  if (opts?.flush) q.flush = '1';
  if (opts?.source) q.source = opts.source;
  if (opts?.backup) q.backup = opts.backup;
  const res = await fetch(buildUrl(apiUrl, '/api/map', token, q), { cache: 'no-store' });
  if (res.status === 404) {
    // Fallback for older Colab notebooks exposing /api/radar only
    return getJson<RadarResponse>(apiUrl, token, '/api/radar', 'Failed to fetch world map data', q);
  }
  return parseJsonOrThrow<RadarResponse>(res, 'Failed to fetch world map data');
}

export function buildMapTileUrl(
  apiUrl: string,
  token: string,
  opts: { dim: string; rx: number; rz: number; source?: MapSource; rev?: number; backup?: string },
): string {
  const q: Record<string, string> = {
    dim: opts.dim,
    rx: String(opts.rx),
    rz: String(opts.rz),
  };
  if (opts.source) q.source = opts.source;
  if (opts.rev !== undefined) q.rev = String(opts.rev);
  if (opts.backup) q.backup = opts.backup;
  return buildUrl(apiUrl, '/api/map/tile', token, q);
}

export function buildMapHeightUrl(
  apiUrl: string,
  token: string,
  opts: { dim: string; rx: number; rz: number; source?: MapSource; rev?: number; backup?: string },
): string {
  const q: Record<string, string> = {
    dim: opts.dim,
    rx: String(opts.rx),
    rz: String(opts.rz),
  };
  if (opts.source) q.source = opts.source;
  if (opts.rev !== undefined) q.rev = String(opts.rev);
  if (opts.backup) q.backup = opts.backup;
  return buildUrl(apiUrl, '/api/map/height', token, q);
}

export function buildMapAtlasUrl(apiUrl: string, token: string): string {
  return buildUrl(apiUrl, '/api/map/atlas', token, { v: '1' });
}

export function buildMapMeshUrl(
  apiUrl: string,
  token: string,
  opts: { dim: string; px: number; pz: number; source?: MapSource; rev?: number; backup?: string },
): string {
  const q: Record<string, string> = {
    dim: opts.dim,
    px: String(opts.px),
    pz: String(opts.pz),
  };
  if (opts.source) q.source = opts.source;
  if (opts.rev !== undefined) q.rev = String(opts.rev);
  if (opts.backup) q.backup = opts.backup;
  return buildUrl(apiUrl, '/api/map/mesh', token, q);
}

export const fetchMapBlock = (
  apiUrl: string,
  token: string,
  opts: { dim: string; x: number; y?: number; z: number; source?: MapSource; backup?: string },
) => {
  const q: Record<string, string> = {
    dim: opts.dim,
    x: String(Math.trunc(opts.x)),
    z: String(Math.trunc(opts.z)),
  };
  if (opts.y !== undefined && Number.isFinite(opts.y)) q.y = String(Math.trunc(opts.y));
  if (opts.source) q.source = opts.source;
  if (opts.backup) q.backup = opts.backup;
  return getJson<MapBlockInfo>(apiUrl, token, '/api/map/block', 'Failed to inspect block', q);
};

export const postTrailAction = (
  apiUrl: string,
  token: string,
  payload: { action: 'clear'; player?: string },
) => postJson<ActionResponse>(apiUrl, token, '/api/map/trails', payload, 'Failed to update trails');

export const postWaypoint = (
  apiUrl: string,
  token: string,
  payload: { action: 'add' | 'delete'; name: string; dimension?: string; x?: number; y?: number; z?: number; color?: string },
) => postJson<ActionResponse>(apiUrl, token, '/api/waypoints', payload, 'Failed to save waypoint');

export const fetchLedger = (
  apiUrl: string,
  token: string,
  params?: {
    player?: string;
    action?: string;
    limit?: number;
    playersOnly?: boolean;
    windowMin?: number;
    backup?: string;
  },
) => {
  const q: Record<string, string> = {
    window_min: String(params?.windowMin ?? LEDGER_WINDOW_MINUTES),
  };
  if (params?.player) q.player = params.player;
  if (params?.action) q.action = params.action;
  if (params?.limit) q.limit = String(params.limit);
  if (params?.playersOnly) q.only_players = '1';
  if (params?.backup) q.backup = params.backup;
  return getJson<LedgerResponse>(apiUrl, token, '/api/ledger', 'Failed to fetch Ledger audit log', q);
};

export const fetchSparkReport = (apiUrl: string, token: string, live = false) =>
  getJson<SparkReport>(apiUrl, token, '/api/spark', 'Failed to fetch Spark metrics', live ? { live: '1' } : undefined);

export const searchModrinthMods = (apiUrl: string, token: string, query: string) =>
  getJson<ModSearchResponse>(apiUrl, token, '/api/mods/search', 'Failed to search Modrinth', query ? { q: query } : undefined);

export const postModAction = (
  apiUrl: string,
  token: string,
  op: 'install' | 'toggle' | 'remove',
  payload: { slug?: string; file?: string },
) => postJson<ActionResponse>(apiUrl, token, `/api/mods/${op}`, payload, `Failed to ${op} mod`);

export const fetchSchedules = (apiUrl: string, token: string) =>
  getJson<ScheduleConfig>(apiUrl, token, '/api/schedules', 'Failed to load schedules');

export const postSchedules = (apiUrl: string, token: string, cfg: ScheduleConfig) =>
  postJson<ActionResponse>(apiUrl, token, '/api/schedules', cfg, 'Failed to save schedules');

export class AuthEndpointUnavailableError extends Error {
  constructor(message = 'Backend does not support PIN verification endpoint yet.') {
    super(message);
    this.name = 'AuthEndpointUnavailableError';
  }
}

export class AuthPinRejectedError extends Error {
  status: number;
  attemptsLeft?: number;
  retryAfter?: number;

  constructor(message: string, status: number, attemptsLeft?: number, retryAfter?: number) {
    super(message);
    this.name = 'AuthPinRejectedError';
    this.status = status;
    this.attemptsLeft = attemptsLeft;
    this.retryAfter = retryAfter;
  }
}

/** Probe token role and PIN challenge policy without auto-entering the session. */
export async function checkBridgeAuth(
  apiUrl: string,
  token: string,
  signal?: AbortSignal,
): Promise<AuthCheckResponse> {
  const res = await fetch(buildUrl(apiUrl, '/api/auth/check', token), {
    cache: 'no-store',
    signal,
  });
  if (res.status === 401 || res.status === 403) {
    throw new Error('Unauthorized: invalid or expired bridge token.');
  }
  if (res.status === 404 || res.status === 405) {
    const liveState = await fetchServerState(apiUrl, token, signal, 50);
    const role = liveState.role === 'viewer' ? 'viewer' : 'admin';
    return {
      ok: true,
      role,
      pin_required: role === 'admin',
      status: liveState.status,
      legacyFallback: true,
    };
  }
  return parseJsonOrThrow<AuthCheckResponse>(res, 'Failed to check bridge authentication');
}

/** Verify APP_MASTER_PIN server-side via HMAC + rate-limited lockout. */
export async function verifyBridgeMasterPin(
  apiUrl: string,
  token: string,
  pin: string,
  signal?: AbortSignal,
): Promise<AuthVerifyResponse> {
  const res = await fetch(buildUrl(apiUrl, '/api/auth/verify', token), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin }),
    signal,
  });
  if (res.status === 404 || res.status === 405) {
    throw new AuthEndpointUnavailableError();
  }
  let body: AuthVerifyResponse | null = null;
  try {
    body = (await res.json()) as AuthVerifyResponse;
  } catch {
    body = null;
  }
  if (res.status === 403 || res.status === 429) {
    throw new AuthPinRejectedError(
      body?.msg || (res.status === 429 ? 'Too many failed attempts. Please wait before trying again.' : 'Incorrect Master PIN.'),
      res.status,
      body?.attempts_left,
      body?.retry_after,
    );
  }
  if (res.status === 401) {
    throw new Error('Unauthorized: invalid or expired bridge token.');
  }
  if (!res.ok) {
    throw new Error(body?.msg || `PIN verification failed (HTTP ${res.status})`);
  }
  return body ?? { ok: true };
}
