import type {
  ActionName,
  ActionResponse,
  ServerSettings,
  ServerState,
  SnapshotsResponse,
} from '../types/server';
import { normalizeApiUrl } from './cryptoBridge';

function buildUrl(apiUrl: string, path: string, token: string): string {
  const base = normalizeApiUrl(apiUrl);
  return `${base}${path}?k=${encodeURIComponent(token)}`;
}

async function parseJsonOrThrow<T>(res: Response, fallbackMsg: string): Promise<T> {
  if (res.status === 401 || res.status === 403) {
    throw new Error('Unauthorized: invalid API token or expired bridge link.');
  }
  if (!res.ok) {
    throw new Error(`${fallbackMsg} (HTTP ${res.status})`);
  }
  return (await res.json()) as T;
}

export async function fetchServerState(
  apiUrl: string,
  token: string,
  signal?: AbortSignal,
): Promise<ServerState> {
  const res = await fetch(buildUrl(apiUrl, '/api/state', token), {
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
