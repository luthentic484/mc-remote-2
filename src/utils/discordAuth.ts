import type { AuthUserProfile } from '../types/server';

export interface DiscordUserDto {
  id: string;
  username: string;
  globalName: string | null;
  avatarUrl: string | null;
}

export interface DiscordAuthStatusResponse {
  connected: boolean;
  configured: boolean;
  user: DiscordUserDto | null;
}

export function isTrustedOAuthOrigin(origin: string): boolean {
  return origin === window.location.origin;
}

export function isSafeAvatarUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname === 'cdn.discordapp.com';
  } catch {
    return false;
  }
}

export async function fetchDiscordAuthStatus(): Promise<DiscordAuthStatusResponse> {
  try {
    const res = await fetch('/api/auth/status', {
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) {
      return { connected: false, configured: false, user: null };
    }
    const data = (await res.json()) as Partial<DiscordAuthStatusResponse>;
    return {
      connected: Boolean(data.connected),
      configured: Boolean(data.configured),
      user: data.user ?? null,
    };
  } catch {
    return { connected: false, configured: false, user: null };
  }
}

export async function fetchDiscordAuthUrl(): Promise<
  { ok: true; url: string } | { ok: false; error: string; notConfigured?: boolean }
> {
  try {
    const res = await fetch('/api/auth/url', {
      credentials: 'include',
      cache: 'no-store',
    });
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
      ? ((await res.json().catch(() => ({}))) as {
          url?: string;
          error?: string;
          notConfigured?: boolean;
        })
      : {};
    if (!res.ok || !data.url) {
      if (res.status === 429) {
        return {
          ok: false,
          error:
            data.error ||
            'Cloudflare temporarily rate-limited this site (HTTP 429 — Too Many Requests or daily free-tier Worker/D1 quota reached). Wait a bit and try again, or check Cloudflare Dashboard → Workers & Pages → mc-remote-2 → Metrics/Logs.',
          notConfigured: false,
        };
      }
      const detail = contentType.includes('application/json')
        ? `HTTP ${res.status}`
        : `HTTP ${res.status} (${contentType.split(';')[0] || 'empty response'})`;
      return {
        ok: false,
        error:
          data.error ||
          `Discord auth endpoint did not respond with JSON (${detail}). Open your deployed Cloudflare Worker URL (mc-remote-2) rather than a static host.`,
        notConfigured: Boolean(data.notConfigured),
      };
    }
    return { ok: true, url: data.url };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Unable to reach the sign-in server: ${err.message}`
          : 'Unable to reach the sign-in server. Please try again.',
    };
  }
}

export async function logoutDiscordSession(): Promise<void> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
  } catch {
    // Ignore transient logout network errors
  }
}

export function buildDiscordAuthProfile(
  discordUser: DiscordUserDto,
  options?: {
    edition?: 'java' | 'bedrock';
    inGameName?: string;
    serverMatchName?: string;
    role?: 'admin' | 'member';
  },
): AuthUserProfile {
  const displayName =
    options?.inGameName?.trim() ||
    discordUser.globalName?.trim() ||
    discordUser.username;
  const nowIso = new Date().toISOString();
  return {
    id: `discord:${discordUser.id}`,
    edition: options?.edition ?? 'java',
    inGameName: displayName,
    serverMatchName: options?.serverMatchName ?? displayName,
    discordId: discordUser.id,
    role: options?.role ?? 'member',
    createdAt: nowIso,
    lastLoginAt: nowIso,
    authProvider: 'discord',
    discordUsername: discordUser.username,
    discordAvatarUrl: isSafeAvatarUrl(discordUser.avatarUrl)
      ? discordUser.avatarUrl
      : null,
  };
}
