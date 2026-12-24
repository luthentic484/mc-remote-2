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
  | { kind: 'static_no_api'; httpStatus: number; contentType: string }
  | { kind: 'network_error'; message: string };

/**
 * Single-request probe of /api/auth/status that distinguishes Cloudflare Worker,
 * Express preview server, static hosting (HTML/404), and network failures cleanly.
 */
export async function probeAuthBackend(): Promise<AuthBackendProbe> {
  try {
    const res = await fetch('/api/auth/status', {
      cache: 'no-store',
      credentials: 'include',
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { kind: 'static_no_api', httpStatus: res.status, contentType };
    }
    const data = (await res.json().catch(() => null)) as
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
    if (data && data.backend === 'cloudflare') {
      return { kind: 'cloudflare', status: data as CloudAuthStatus };
    }
    if (data && typeof data.configured === 'boolean' && typeof data.connected === 'boolean') {
      return {
        kind: 'express',
        connected: data.connected,
        configured: data.configured,
        user: data.user ?? null,
      };
    }
    return { kind: 'static_no_api', httpStatus: res.status, contentType };
  } catch (err) {
    return {
      kind: 'network_error',
      message: err instanceof Error ? err.message : 'Network request failed.',
    };
  }
}

/**
 * Probes whether the Cloudflare Pages Functions auth backend is live on this origin.
 * Returns null cleanly when running in static Vite preview or GitHub Pages mode.
 */
export async function fetchCloudAuthStatus(): Promise<CloudAuthStatus | null> {
  const probe = await probeAuthBackend();
  return probe.kind === 'cloudflare' ? probe.status : null;
}

export async function fetchCloudPublicServerInfo(): Promise<PublicServerInfoResponse | null> {
  try {
    const res = await fetch('/api/public/server-info', {
      cache: 'no-store',
      credentials: 'include',
    });
    if (!res.ok) return null;
    const data = await parseJsonSafe<PublicServerInfoResponse>(res);
    if (!data || !data.server) return null;
    return data;
  } catch {
    return null;
  }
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
  try {
    const res = await fetch('/api/admin/sync-server', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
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
  try {
    const res = await fetch('/api/auth/name-requests', {
      cache: 'no-store',
      credentials: 'include',
    });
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
  try {
    const res = await fetch('/api/admin/notifications', {
      cache: 'no-store',
      credentials: 'include',
    });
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


