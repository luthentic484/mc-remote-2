export interface Env {
  DISCORD_CLIENT_ID?: string;
  DISCORD_CLIENT_SECRET?: string;
  SESSION_SECRET?: string;
  APP_URL?: string;
}

export interface PagesContext {
  request: Request;
  env: Env;
}

export interface DiscordEdgeUser {
  id: string;
  username: string;
  globalName: string | null;
  avatarUrl: string | null;
}

interface SessionPayload {
  user: DiscordEdgeUser;
  exp: number;
}

export const STATE_COOKIE_NAME = 'oauth_state_nonce';
export const SESSION_COOKIE_NAME = 'oauth_session';
export const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function isDiscordConfigured(env: Env): boolean {
  return Boolean(env.DISCORD_CLIENT_ID?.trim() && env.DISCORD_CLIENT_SECRET?.trim());
}

export function getAppOrigin(request: Request, env: Env): string {
  const configured = env.APP_URL?.trim();
  if (configured) {
    return new URL(configured.replace(/\/+$/, '')).origin;
  }
  return new URL(request.url).origin;
}

export function getRedirectUri(request: Request, env: Env): string {
  return `${getAppOrigin(request, env)}/auth/callback`;
}

export function isAllowedOrigin(request: Request, env: Env): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) return false;
  try {
    return origin === getAppOrigin(request, env);
  } catch {
    return false;
  }
}

export function isHttpsRequest(request: Request, env: Env): boolean {
  const origin = getAppOrigin(request, env);
  return origin.startsWith('https://');
}

export function parseCookies(cookieHeader: string | null): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const rawVal = part.slice(eqIdx + 1).trim();
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }
  return cookies;
}

export function serializeCookie(
  name: string,
  value: string,
  options: {
    path: string;
    maxAge: number;
    secure: boolean;
    sameSite?: 'Lax' | 'None';
  },
): string {
  const sameSite = options.sameSite ?? 'Lax';
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${options.path}`,
    `Max-Age=${options.maxAge}`,
    'HttpOnly',
    `SameSite=${sameSite}`,
  ];
  if (options.secure || sameSite === 'None') {
    parts.push('Secure');
  }
  return parts.join('; ');
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9\-_]+$/.test(input)) return null;
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  try {
    const binary = atob(padded + '='.repeat(padLen));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function getSigningKey(env: Env): Promise<CryptoKey | null> {
  const explicitSecret = env.SESSION_SECRET?.trim();
  const fallbackSecret = env.DISCORD_CLIENT_SECRET?.trim();
  if (!explicitSecret && !fallbackSecret) return null;

  if (explicitSecret) {
    return crypto.subtle.importKey(
      'raw',
      encoder.encode(explicitSecret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign', 'verify'],
    );
  }

  // Domain-separate key derived from DISCORD_CLIENT_SECRET when SESSION_SECRET isn't set
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(fallbackSecret!),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const derived = await crypto.subtle.sign(
    'HMAC',
    baseKey,
    encoder.encode('mc-remote-2-edge-session-key-v1'),
  );
  return crypto.subtle.importKey(
    'raw',
    derived,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

export async function createSignedStateCookie(env: Env): Promise<{
  state: string;
  cookieValue: string;
} | null> {
  const key = await getSigningKey(env);
  if (!key) return null;

  const stateBytes = new Uint8Array(32);
  crypto.getRandomValues(stateBytes);
  const state = bytesToBase64Url(stateBytes);
  const exp = Date.now() + STATE_TTL_MS;
  const sig = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, encoder.encode(`state:${state}:${exp}`)),
  );
  return {
    state,
    cookieValue: `${state}.${exp}.${bytesToBase64Url(sig)}`,
  };
}

export async function verifySignedStateCookie(
  env: Env,
  incomingState: string | null,
  cookieValue: string | undefined,
): Promise<boolean> {
  if (!incomingState || !cookieValue) return false;
  const parts = cookieValue.split('.');
  if (parts.length !== 3) return false;
  const [cookieState, expRaw, sigRaw] = parts;
  if (!cookieState || !expRaw || !sigRaw) return false;
  if (cookieState !== incomingState) return false;

  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp <= Date.now()) return false;

  const sigBytes = base64UrlToBytes(sigRaw);
  const key = await getSigningKey(env);
  if (!sigBytes || !key) return false;

  return crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes.buffer as ArrayBuffer,
    encoder.encode(`state:${cookieState}:${exp}`),
  );
}

export async function createSignedSessionCookie(
  env: Env,
  user: DiscordEdgeUser,
): Promise<string | null> {
  const key = await getSigningKey(env);
  if (!key) return null;

  const payload: SessionPayload = {
    user,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const payloadB64 = bytesToBase64Url(encoder.encode(JSON.stringify(payload)));
  const sig = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, encoder.encode(`session:${payloadB64}`)),
  );
  return `${payloadB64}.${bytesToBase64Url(sig)}`;
}

export async function readSignedSessionCookie(
  env: Env,
  cookieValue: string | undefined,
): Promise<DiscordEdgeUser | null> {
  if (!cookieValue) return null;
  const parts = cookieValue.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigRaw] = parts;
  if (!payloadB64 || !sigRaw) return null;

  const sigBytes = base64UrlToBytes(sigRaw);
  const key = await getSigningKey(env);
  if (!sigBytes || !key) return null;

  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes.buffer as ArrayBuffer,
    encoder.encode(`session:${payloadB64}`),
  );
  if (!valid) return null;

  const payloadBytes = base64UrlToBytes(payloadB64);
  if (!payloadBytes) return null;

  try {
    const parsed = JSON.parse(decoder.decode(payloadBytes)) as Partial<SessionPayload>;
    if (!parsed.exp || parsed.exp <= Date.now() || !parsed.user) return null;
    if (!/^\d{17,20}$/.test(parsed.user.id) || typeof parsed.user.username !== 'string') {
      return null;
    }
    return {
      id: parsed.user.id,
      username: parsed.user.username,
      globalName: typeof parsed.user.globalName === 'string' ? parsed.user.globalName : null,
      avatarUrl: buildDiscordAvatarUrl(parsed.user.id, extractAvatarHash(parsed.user.avatarUrl)),
    };
  } catch {
    return null;
  }
}

function extractAvatarHash(avatarUrl: string | null | undefined): string | null {
  if (!avatarUrl) return null;
  const match = avatarUrl.match(/^https:\/\/cdn\.discordapp\.com\/avatars\/\d{17,20}\/([a-zA-Z0-9_]{1,64})\.(png|gif)/);
  return match ? match[1] : null;
}

export function buildDiscordAvatarUrl(
  userId: string,
  avatarHash: string | null | undefined,
): string | null {
  if (!/^\d{17,20}$/.test(userId)) return null;
  if (!avatarHash || !/^[a-zA-Z0-9_]{1,64}$/.test(avatarHash)) return null;
  const ext = avatarHash.startsWith('a_') ? 'gif' : 'png';
  return `https://cdn.discordapp.com/avatars/${userId}/${avatarHash}.${ext}?size=128`;
}

export function renderOAuthCallbackHtml(
  success: boolean,
  errorMessage?: string,
): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : { type: 'OAUTH_AUTH_ERROR', error: errorMessage || 'Authentication failed' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusText = success
    ? 'Discord sign-in successful. This window will close automatically.'
    : 'Discord sign-in could not be completed. You can close this window and try again.';

  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>Discord Sign-In</title></head>
  <body style="font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#111615;color:#eef2f0;text-align:center;padding:24px;">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/';
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}
