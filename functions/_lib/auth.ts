import type { CloudflareEnv } from './types';

export const SESSION_COOKIE = 'mc_session';
export const OAUTH_NONCE_COOKIE = 'mc_oauth_nonce';
export const DISCORD_PROOF_COOKIE = 'mc_discord_proof';

export const SESSION_TTL_SEC = 60 * 60 * 24 * 14; // 14 days
export const OAUTH_STATE_TTL_SEC = 60 * 10; // 10 minutes
export const DISCORD_PROOF_TTL_SEC = 60 * 15; // 15 minutes

const enc = new TextEncoder();

export interface VerifiedDiscordIdentity {
  discordId: string;
  discordUsername: string;
  discordAvatar: string | null;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.length % 2 === 0 ? hex : `0${hex}`;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function randomToken(byteLen = 32): string {
  const buf = new Uint8Array(byteLen);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

export function constantTimeEqual(a: string, b: string): boolean {
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i += 1) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(value));
  return bytesToHex(new Uint8Array(digest));
}

export async function hashPassword(password: string, saltHex?: string): Promise<{ salt: string; hash: string }> {
  const salt = saltHex ?? randomToken(16);
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const saltBytes = hexToBytes(salt);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return { salt, hash: bytesToHex(new Uint8Array(bits)) };
}

export const DISCORD_ONLY_SALT = 'discord_only';
export const DISCORD_ONLY_HASH = '!discord_oauth_only!';

export function isDiscordOnlyAccount(saltHex: string, expectedHash: string): boolean {
  return saltHex === DISCORD_ONLY_SALT || expectedHash === DISCORD_ONLY_HASH;
}

export async function verifyPassword(password: string, saltHex: string, expectedHash: string): Promise<boolean> {
  if (isDiscordOnlyAccount(saltHex, expectedHash)) return false;
  const { hash } = await hashPassword(password, saltHex);
  return constantTimeEqual(hash, expectedHash);
}

/** Allow only official Discord webhook HTTPS endpoints to prevent SSRF. */
export function isValidDiscordWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    const allowedHosts = new Set([
      'discord.com',
      'discordapp.com',
      'canary.discord.com',
      'ptb.discord.com',
    ]);
    return allowedHosts.has(host) && parsed.pathname.startsWith('/api/webhooks/');
  } catch {
    return false;
  }
}

/**
 * Validates that a Colab-synced Cloudflare tunnel URL is a clean public HTTPS origin.
 * Blocks HTTP, embedded credentials, loopback, private RFC1918, link-local metadata, and .colab.dev proxy URLs.
 */
export function isValidBridgeTunnelUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (!host || !host.includes('.')) return false;
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.colab.dev')
    ) {
      return false;
    }
    // Reject IPv6 literals (loopback/unique-local/link-local)
    if (host.includes(':')) return false;
    // Reject raw IPv4 loopback, private, link-local, or unspecified addresses
    const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
    if (ipv4) {
      const octets = ipv4.slice(1).map((n) => Number(n));
      if (octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
      const [a, b] = octets;
      if (a === 0 || a === 10 || a === 127) return false;
      if (a === 169 && b === 254) return false;
      if (a === 172 && b >= 16 && b <= 31) return false;
      if (a === 192 && b === 168) return false;
      if (a === 100 && b >= 64 && b <= 127) return false;
    }
    return true;
  } catch {
    return false;
  }
}

const DISCORD_SNOWFLAKE_RE = /^\d{15,22}$/;
const INVISIBLE_FORMAT_RE = /[\u200B-\u200F\u202A-\u202E\uFEFF]/g;

type AdminEnv = Pick<
  CloudflareEnv,
  'ADMIN_DISCORD_ID' | 'ADMIN_DISCORD_IDS' | 'DISCORD_ALLOWED_USER_IDS'
>;

/**
 * Parse one or more numeric Discord user IDs separated by commas, semicolons,
 * whitespace, pipes, or wrapped in quotes/brackets/mentions (e.g. `"id1, id2"`).
 */
export function parseAdminDiscordIds(...rawValues: Array<string | null | undefined>): Set<string> {
  const out = new Set<string>();
  for (const raw of rawValues) {
    if (typeof raw !== 'string') continue;
    const cleaned = raw.replace(INVISIBLE_FORMAT_RE, '').trim();
    if (!cleaned) continue;
    for (const part of cleaned.split(/[\s,;|/\\"'\[\]()<>@]+/)) {
      if (DISCORD_SNOWFLAKE_RE.test(part)) {
        out.add(part);
      }
    }
  }
  return out;
}

export function getConfiguredAdminDiscordIds(env: AdminEnv): Set<string> {
  return parseAdminDiscordIds(
    env.ADMIN_DISCORD_ID,
    env.ADMIN_DISCORD_IDS,
    env.DISCORD_ALLOWED_USER_IDS,
  );
}

export function isAdminDiscordId(
  discordId: string | null | undefined,
  env: AdminEnv,
): boolean {
  const clean = typeof discordId === 'string' ? discordId.replace(INVISIBLE_FORMAT_RE, '').trim() : '';
  if (!DISCORD_SNOWFLAKE_RE.test(clean)) return false;
  return getConfiguredAdminDiscordIds(env).has(clean);
}

export type NameChangePolicy = 'direct_link' | 'direct_admin' | 'require_approval';

/**
 * First-time Minecraft name linking is allowed directly (subject to roster/uniqueness checks).
 * Admins can update directly; already-linked members must go through admin approval.
 */
export function resolveNameChangePolicy(input: {
  isAdmin: boolean;
  isLinked: boolean;
}): NameChangePolicy {
  if (!input.isLinked) return 'direct_link';
  if (input.isAdmin) return 'direct_admin';
  return 'require_approval';
}

export function parseCookies(headerValue: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!headerValue) return out;
  for (const part of headerValue.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(rawVal);
    } catch {
      out[key] = rawVal;
    }
  }
  return out;
}

export function buildCookie(
  name: string,
  value: string,
  opts: { maxAge: number; path?: string; secure?: boolean; sameSite?: 'None' | 'Lax' },
): string {
  const path = opts.path ?? '/';
  const sameSite = opts.sameSite ?? 'None';
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${path}`,
    `Max-Age=${Math.max(0, Math.floor(opts.maxAge))}`,
    'HttpOnly',
    `SameSite=${sameSite}`,
  ];
  if (opts.secure !== false) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function clearCookie(name: string, path = '/'): string {
  return buildCookie(name, '', { maxAge: 0, path, secure: true, sameSite: 'None' });
}

export function getAppOrigin(request: Request, env: CloudflareEnv): string {
  const configured = (env.APP_URL || '').trim().replace(/\/+$/, '');
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      // fall through to request origin if APP_URL is malformed
    }
  }
  return new URL(request.url).origin;
}

export function getDiscordCallbackUrl(request: Request, env: CloudflareEnv): string {
  const origin = getAppOrigin(request, env);
  return `${origin}/api/auth/discord/callback`;
}

export function isDiscordOAuthConfigured(env: CloudflareEnv): boolean {
  return Boolean((env.DISCORD_CLIENT_ID || '').trim() && (env.DISCORD_CLIENT_SECRET || '').trim());
}

/** Reject cookie-authenticated mutations whose Origin header does not match the app origin. */
export function verifySameOriginMutation(request: Request, env: CloudflareEnv): boolean {
  const originHeader = request.headers.get('Origin');
  if (!originHeader) return false;
  let reqOrigin: string;
  try {
    reqOrigin = new URL(originHeader).origin;
  } catch {
    return false;
  }
  const appOrigin = getAppOrigin(request, env);
  const urlOrigin = new URL(request.url).origin;
  return reqOrigin === appOrigin || reqOrigin === urlOrigin;
}

export function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string | string[]>,
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      if (Array.isArray(v)) {
        for (const item of v) headers.append(k, item);
      } else {
        headers.set(k, v);
      }
    }
  }
  return new Response(JSON.stringify(body), { status, headers });
}

export function escapeHtmlForJs(value: string): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

export function oauthPopupHtmlResponse(
  payload:
    | { type: 'OAUTH_AUTH_SUCCESS' }
    | { type: 'OAUTH_AUTH_ERROR'; message: string },
  status = 200,
  setCookies?: string[],
): Response {
  const safeJson = escapeHtmlForJs(JSON.stringify(payload));
  const heading =
    payload.type === 'OAUTH_AUTH_SUCCESS'
      ? 'Discord verification complete. This window will close automatically.'
      : payload.message;

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Discord Verification</title>
    <style>
      body { font-family: system-ui, sans-serif; background: #0b0f0e; color: #e5ebe8; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 24px; text-align: center; }
      .card { max-width: 360px; background: #141c19; border: 1px solid #26332e; border-radius: 16px; padding: 20px 24px; }
    </style>
  </head>
  <body>
    <div class="card"><p>${heading.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p></div>
    <script>
      try {
        var msg = JSON.parse(${safeJson});
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/';
        }
      } catch (e) {
        window.location.href = '/';
      }
    </script>
  </body>
</html>`;

  const headers = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  if (setCookies) {
    for (const c of setCookies) headers.append('Set-Cookie', c);
  }
  return new Response(html, { status, headers });
}
