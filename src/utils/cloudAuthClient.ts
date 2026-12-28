import type {
  AdminNotification,
  AuthUserProfile,
  PublicServerInfoResponse,
  PublicServerSummary,
  UsernameChangeRequest,
} from '../types/server';
import type { MinecraftEdition } from './authValidation';

export interface PendingDiscordProfile {
  discordId: string;
  discordUsername: string;
  discordAvatar: string | null;
}

export interface CloudAuthStatus {
  backend: 'cloudflare';
  d1Configured: boolean;
  discordConfigured: boolean;
  bridgeConfigured: boolean;
  botSyncConfigured?: boolean;
  adminIdsCount?: number;
  authenticated: boolean;
  user: AuthUserProfile | null;
  pendingDiscord: PendingDiscordProfile | null;
  accountsCount: number;
}

export interface PlayerEligibilityResult {
  rosterLoaded: boolean;
  joinedServer: boolean;
  matchedName: string | null;
  alreadyRegistered: boolean;
  error?: string;
}

export type UpdateProfileResult =
  | {
      ok: true;
      user: AuthUserProfile;
      pendingApproval?: false;
    }
  | {
      ok: true;
      user: AuthUserProfile;
      pendingApproval: true;
      request: UsernameChangeRequest;
    }
  | { ok: false; error: string };

async function parseJsonSafe<T>(res: Response): Promise<T | null> {
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) return null;
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export type AuthBackendProbe =
  | { kind: 'cloudflare'; status: CloudAuthStatus }
  | {
      kind: 'express';
      connected: boolean;
      configured: boolean;
      user: {
        id: string;
        username: string;
        globalName: string | null;
        avatarUrl: string | null;
      } | null;
    }
  | { kind: 'rate_limited'; httpStatus: 429; retryAfter?: string }
  | { kind: 'server_error'; httpStatus: number; contentType: string }
  | { kind: 'static_no_api'; httpStatus: number; contentType: string }
  | { kind: 'network_error'; message: string };

/**
 * Classifies an /api/auth/status response cleanly so Cloudflare rate limits (429)
 * and upstream errors (5xx) are not misreported as missing static backends.
 */
export function classifyAuthBackendResponse(input: {
  status: number;
  contentType: string;
  retryAfter?: string | null;
  data?: unknown;
}): AuthBackendProbe {
  const { status, contentType, retryAfter, data } = input;
  if (status === 429) {
    const trimmed = retryAfter?.trim();
    return {
      kind: 'rate_limited',
      httpStatus: 429,
      ...(trimmed ? { retryAfter: trimmed } : {}),
    };
  }
  if (!contentType.includes('application/json')) {
    if (status >= 500) {
      return { kind: 'server_error', httpStatus: status, contentType };
    }
    return { kind: 'static_no_api', httpStatus: status, contentType };
  }
  const parsed = data as
    | (Partial<CloudAuthStatus> & {
        connected?: boolean;
        configured?: boolean;
        user?: {
          id: string;
          username: string;
          globalName: string | null;
          avatarUrl: string | null;
        } | null;
      })
    | null;
  if (parsed && parsed.backend === 'cloudflare') {
    return { kind: 'cloudflare', status: parsed as CloudAuthStatus };
  }
  if (parsed && typeof parsed.configured === 'boolean' && typeof parsed.connected === 'boolean') {
    return {
      kind: 'express',
      connected: parsed.connected,
      configured: parsed.configured,
      user: parsed.user ?? null,
    };
  }
  if (status >= 500) {
    return { kind: 'server_error', httpStatus: status, contentType };
  }
  return { kind: 'static_no_api', httpStatus: status, contentType };
}

let rateLimitUntilMs = 0;
let inflightProbe: Promise<AuthBackendProbe> | null = null;
let cachedProbe: { value: AuthBackendProbe; expiresAt: number } | null = null;
let inflightPublicInfo: Promise<PublicServerInfoResponse | null> | null = null;
let cachedPublicInfo: { value: PublicServerInfoResponse; expiresAt: number } | null = null;

function recordRateLimit(retryAfterHeader?: string | null): void {
  const parsed = retryAfterHeader ? Number.parseInt(retryAfterHeader, 10) : NaN;
  const seconds = Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 300) : 60;
  rateLimitUntilMs = Math.max(rateLimitUntilMs, Date.now() + seconds * 1000);
}

export function isCloudRateLimited(): boolean {
  return Date.now() < rateLimitUntilMs;
}

export function getCloudRateLimitRemainingSec(): number {
  return Math.max(0, Math.ceil((rateLimitUntilMs - Date.now()) / 1000));
}

export function invalidateCloudClientCache(): void {
  cachedProbe = null;
  cachedPublicInfo = null;
}

/**
 * Prevents redundant POST /api/admin/sync-server writes when nothing changed.
 */
export function buildServerSummarySignature(
  summary: Partial<PublicServerSummary> | undefined,
  knownPlayers?: string[],
): string {
  const players = [...(summary?.players ?? [])].sort().join(',');
  const tps = typeof summary?.tps === 'number' ? summary.tps.toFixed(1) : 'null';
  const knownCount = knownPlayers?.length ?? 0;
  return `${summary?.status ?? ''}|${summary?.online ?? 0}/${summary?.max ?? 0}|${tps}|${players}|k=${knownCount}`;
}

/**
 * Single-request probe of /api/auth/status that distinguishes Cloudflare Worker,
 * Express preview server, rate limiting (429), server errors (5xx), static hosting
 * (HTML/404), and network failures cleanly, with in-flight deduplication and short TTL.
 */
export async function probeAuthBackend(options?: { force?: boolean }): Promise<AuthBackendProbe> {
  const force = Boolean(options?.force);
  if (!force && isCloudRateLimited()) {
    return {
      kind: 'rate_limited',
      httpStatus: 429,
      retryAfter: String(getCloudRateLimitRemainingSec()),
    };
  }
  if (!force && cachedProbe && Date.now() < cachedProbe.expiresAt) {
    return cachedProbe.value;
  }
  if (!force && inflightProbe) {
    return inflightProbe;
  }

  const run = (async (): Promise<AuthBackendProbe> => {
    try {
      const res = await fetch('/api/auth/status', {
        cache: 'no-store',
        credentials: 'include',
      });
      const contentType = res.headers.get('content-type') || '';
      const retryAfter = res.headers.get('retry-after');
      if (res.status === 429) {
        recordRateLimit(retryAfter);
        return classifyAuthBackendResponse({ status: res.status, contentType, retryAfter });
      }
      if (!contentType.includes('application/json')) {
        return classifyAuthBackendResponse({ status: res.status, contentType, retryAfter });
      }
      const data = await res.json().catch(() => null);
      const probe = classifyAuthBackendResponse({ status: res.status, contentType, retryAfter, data });
      if (probe.kind === 'cloudflare' || probe.kind === 'express') {
        cachedProbe = { value: probe, expiresAt: Date.now() + 8_000 };
      }
      return probe;
    } catch (err) {
      return {
        kind: 'network_error',
        message: err instanceof Error ? err.message : 'Network request failed.',
      };
    } finally {
      inflightProbe = null;
    }
  })();

  inflightProbe = run;
  return run;
}

/**
 * Probes whether the Cloudflare Pages Functions auth backend is live on this origin.
 * Returns null cleanly when running in static Vite preview or GitHub Pages mode.
 */
export async function fetchCloudAuthStatus(options?: {
  force?: boolean;
}): Promise<CloudAuthStatus | null> {
  const probe = await probeAuthBackend(options);
  return probe.kind === 'cloudflare' ? probe.status : null;
}

export async function fetchCloudPublicServerInfo(options?: {
  force?: boolean;
}): Promise<PublicServerInfoResponse | null> {
  const force = Boolean(options?.force);
  if (!force && isCloudRateLimited()) {
    return cachedPublicInfo?.value ?? null;
  }
  if (!force && cachedPublicInfo && Date.now() < cachedPublicInfo.expiresAt) {
    return cachedPublicInfo.value;
  }
  if (!force && inflightPublicInfo) {
    return inflightPublicInfo;
  }

  const run = (async (): Promise<PublicServerInfoResponse | null> => {
    try {
      const res = await fetch('/api/public/server-info', {
        credentials: 'include',
      });
      if (res.status === 429) {
        recordRateLimit(res.headers.get('retry-after'));
        return cachedPublicInfo?.value ?? null;
      }
      if (!res.ok) return null;
      const data = await parseJsonSafe<PublicServerInfoResponse>(res);
      if (!data || !data.server) return null;
      cachedPublicInfo = { value: data, expiresAt: Date.now() + 30_000 };
      return data;
    } catch {
      return null;
    } finally {
      inflightPublicInfo = null;
    }
  })();

  inflightPublicInfo = run;
  return run;
}

export async function fetchDiscordAuthUrl(pendingProfile?: {
  edition: MinecraftEdition;
  username: string;
}): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const qs = new URLSearchParams();
  if (pendingProfile?.username.trim()) {
    qs.set('edition', pendingProfile.edition);
    qs.set('username', pendingProfile.username.trim());
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const res = await fetch(`/api/auth/discord/url${suffix}`, {
    cache: 'no-store',
    credentials: 'include',
  });
  const data = await parseJsonSafe<{ url?: string; error?: string }>(res);
  if (!res.ok || !data?.url) {
    return {
      ok: false,
      error: data?.error || `Could not start Discord verification (HTTP ${res.status}).`,
    };
  }
  return { ok: true, url: data.url };
}

export async function fetchPendingDiscord(): Promise<PendingDiscordProfile | null> {
  const res = await fetch('/api/auth/discord/pending', {
    cache: 'no-store',
    credentials: 'include',
  });
  if (!res.ok) return null;
  const data = await parseJsonSafe<{ pendingDiscord: PendingDiscordProfile | null }>(res);
  return data?.pendingDiscord ?? null;
}

export async function checkCloudPlayerEligibility(
  edition: MinecraftEdition,
  username: string,
): Promise<PlayerEligibilityResult> {
  const qs = new URLSearchParams({ edition, username });
  const res = await fetch(`/api/auth/player-check?${qs.toString()}`, {
    cache: 'no-store',
    credentials: 'include',
  });
  const data = await parseJsonSafe<PlayerEligibilityResult>(res);
  if (!data) {
    return {
      rosterLoaded: false,
      joinedServer: false,
      matchedName: null,
      alreadyRegistered: false,
    };
  }
  return data;
}

export async function registerCloudAccount(input: {
  edition: MinecraftEdition;
  username: string;
  password: string;
}): Promise<{ ok: true; user: AuthUserProfile } | { ok: false; error: string }> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await parseJsonSafe<{ ok?: boolean; user?: AuthUserProfile; error?: string }>(res);
  if (!res.ok || !data?.user) {
    return { ok: false, error: data?.error || `Account creation failed (HTTP ${res.status}).` };
  }
  return { ok: true, user: data.user };
}

export async function loginCloudAccount(
  input:
    | { mode: 'discord' }
    | {
        mode: 'password';
        edition: MinecraftEdition;
        username: string;
        discordId: string;
        password: string;
      },
): Promise<{ ok: true; user: AuthUserProfile } | { ok: false; error: string; needsRegistration?: boolean }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await parseJsonSafe<{
    ok?: boolean;
    user?: AuthUserProfile;
    error?: string;
    needsRegistration?: boolean;
  }>(res);
  if (!res.ok || !data?.user) {
    return {
      ok: false,
      error: data?.error || `Sign in failed (HTTP ${res.status}).`,
      needsRegistration: data?.needsRegistration,
    };
  }
  return { ok: true, user: data.user };
}

export async function logoutCloudSession(): Promise<void> {
  invalidateCloudClientCache();
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
  } catch {
    // ignore network failure during logout
  }
}

export async function syncCloudServerMetadata(payload: {
  summary?: Partial<PublicServerSummary>;
  knownPlayers?: string[];
}): Promise<boolean> {
  if (isCloudRateLimited()) return false;
  try {
    const res = await fetch('/api/admin/sync-server', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.status === 429) {
      recordRateLimit(res.headers.get('retry-after'));
      return false;
    }
    if (res.ok) {
      cachedPublicInfo = null;
    }
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchCloudBridgeConnection(): Promise<
  | { configured: false }
  | {
      configured: true;
      mode: 'direct';
      source?: 'colab_auto' | 'env';
      apiUrl: string;
      token: string;
      role: 'admin' | 'viewer';
      updatedAt?: string;
    }
  | {
      configured: true;
      mode: 'gist';
      source?: 'env';
      gistId: string;
      requiresPin: true;
      role: 'admin';
    }
  | null
> {
  try {
    const res = await fetch('/api/bridge/connect', {
      cache: 'no-store',
      credentials: 'include',
    });
    if (!res.ok) return null;
    return await parseJsonSafe(res);
  } catch {
    return null;
  }
}

export async function updateCloudProfile(input: {
  edition: MinecraftEdition;
  username: string;
  reason?: string;
}): Promise<UpdateProfileResult> {
  const res = await fetch('/api/auth/profile', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await parseJsonSafe<{
    ok?: boolean;
    pendingApproval?: boolean;
    request?: UsernameChangeRequest;
    user?: AuthUserProfile;
    error?: string;
  }>(res);
  if (!res.ok || !data?.user) {
    return { ok: false, error: data?.error || `Could not update username (HTTP ${res.status}).` };
  }
  if (data.pendingApproval && data.request) {
    return {
      ok: true,
      user: data.user,
      pendingApproval: true,
      request: data.request,
    };
  }
  return { ok: true, user: data.user, pendingApproval: false };
}

export async function fetchNameChangeRequests(): Promise<{
  myPendingRequest: UsernameChangeRequest | null;
  myLatestRequest: UsernameChangeRequest | null;
  pendingRequests: UsernameChangeRequest[];
} | null> {
  if (isCloudRateLimited()) return null;
  try {
    const res = await fetch('/api/auth/name-requests', {
      cache: 'no-store',
      credentials: 'include',
    });
    if (res.status === 429) {
      recordRateLimit(res.headers.get('retry-after'));
      return null;
    }
    if (!res.ok) return null;
    const data = await parseJsonSafe<{
      myPendingRequest: UsernameChangeRequest | null;
      myLatestRequest: UsernameChangeRequest | null;
      pendingRequests: UsernameChangeRequest[];
    }>(res);
    if (!data) return null;
    return {
      myPendingRequest: data.myPendingRequest ?? null,
      myLatestRequest: data.myLatestRequest ?? null,
      pendingRequests: Array.isArray(data.pendingRequests) ? data.pendingRequests : [],
    };
  } catch {
    return null;
  }
}

export async function cancelNameChangeRequest(id?: string): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/name-requests', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'cancel', id }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function decideAdminNameRequest(input: {
  id: string;
  decision: 'approve' | 'reject';
  note?: string;
}): Promise<{ ok: true; request: UsernameChangeRequest } | { ok: false; error: string }> {
  const res = await fetch('/api/admin/name-requests', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await parseJsonSafe<{
    ok?: boolean;
    request?: UsernameChangeRequest;
    error?: string;
  }>(res);
  if (!res.ok || !data?.request) {
    return { ok: false, error: data?.error || `Could not process request (HTTP ${res.status}).` };
  }
  return { ok: true, request: data.request };
}

export async function fetchAdminNotifications(): Promise<{
  notifications: AdminNotification[];
  unreadCount: number;
} | null> {
  if (isCloudRateLimited()) return null;
  try {
    const res = await fetch('/api/admin/notifications', {
      cache: 'no-store',
      credentials: 'include',
    });
    if (res.status === 429) {
      recordRateLimit(res.headers.get('retry-after'));
      return null;
    }
    if (!res.ok) return null;
    const data = await parseJsonSafe<{
      notifications: AdminNotification[];
      unreadCount: number;
    }>(res);
    if (!data || !Array.isArray(data.notifications)) return null;
    return data;
  } catch {
    return null;
  }
}

export async function markAdminNotificationsRead(ids?: string[]): Promise<boolean> {
  try {
    const res = await fetch('/api/admin/notifications', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ids?.length ? { ids } : {}),
    });
    return res.ok;
  } catch {
    return false;
  }
}


