import type { CachedServerSnapshot } from './offlineSnapshotCache';

export interface EncryptedEnvelope {
  v: number;
  salt: string;
  iv: string;
  ct: string;
}

export interface DecryptedEndpoint {
  url: string;
  k: string;
  ts: number;
}

export function normalizeApiUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

/**
 * Strips full gist.github.com URLs, #file-... fragments, query params, and trailing slashes.
 */
export function sanitizeGistId(raw: string): string {
  let clean = raw.trim();
  if (!clean) return '';

  // Remove hash fragment like #file-mc_endpoint-json
  const hashIdx = clean.indexOf('#');
  if (hashIdx !== -1) {
    clean = clean.slice(0, hashIdx);
  }

  // Remove query string if present
  const queryIdx = clean.indexOf('?');
  if (queryIdx !== -1) {
    clean = clean.slice(0, queryIdx);
  }

  // Strip trailing slashes
  clean = clean.replace(/\/+$/, '');

  // If a full URL or path was pasted, take the final path segment
  if (clean.includes('/')) {
    const parts = clean.split('/').filter(Boolean);
    clean = parts[parts.length - 1] ?? '';
  }

  return clean.trim();
}

export function parseDirectHash(hash: string): { apiUrl: string; token: string } | null {
  if (!hash || !hash.includes('api=')) return null;
  const trimmed = hash.startsWith('#') ? hash.slice(1) : hash;
  const params = new URLSearchParams(trimmed);
  const rawApi = params.get('api');
  const rawToken = params.get('k');
  if (!rawApi || !rawToken) return null;

  const apiUrl = normalizeApiUrl(rawApi);
  const token = rawToken.trim();
  if (!apiUrl || !token) return null;

  try {
    const parsed = new URL(apiUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
  } catch {
    return null;
  }

  return { apiUrl, token };
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64.trim());
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function getSubtleCrypto(): SubtleCrypto {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    return globalThis.crypto.subtle;
  }
  throw new Error('Web Crypto API is unavailable in this environment.');
}

async function deriveAesKey(pin: string, salt: Uint8Array): Promise<CryptoKey> {
  const subtle = getSubtleCrypto();
  const enc = new TextEncoder();
  const baseKey = await subtle.importKey(
    'raw',
    enc.encode(pin),
    'PBKDF2',
    false,
    ['deriveKey'],
  );

  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function decryptGistEnvelopeJson<T>(
  envelopeText: string,
  pin: string,
  fileLabel = 'mc_endpoint.json',
): Promise<T> {
  if (!pin.trim()) {
    throw new Error('Master PIN is required to decrypt the Gist bridge.');
  }

  let env: EncryptedEnvelope;
  try {
    env = JSON.parse(envelopeText) as EncryptedEnvelope;
  } catch {
    throw new Error(`Invalid ${fileLabel} format in Gist.`);
  }

  if (env.v !== 1 || !env.salt || !env.iv || !env.ct) {
    throw new Error(`Unsupported or incomplete ${fileLabel} envelope.`);
  }

  const salt = base64ToBytes(env.salt);
  const iv = base64ToBytes(env.iv);
  const ct = base64ToBytes(env.ct);
  const key = await deriveAesKey(pin, salt);
  const subtle = getSubtleCrypto();

  let plainBuf: ArrayBuffer;
  try {
    plainBuf = await subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      ct as BufferSource,
    );
  } catch {
    throw new Error('Incorrect Master PIN or corrupted bridge payload.');
  }

  const plainText = new TextDecoder().decode(plainBuf);
  return JSON.parse(plainText) as T;
}

export async function decryptGistEnvelope(
  envelopeText: string,
  pin: string,
): Promise<DecryptedEndpoint> {
  const payload = await decryptGistEnvelopeJson<DecryptedEndpoint>(
    envelopeText,
    pin,
    'mc_endpoint.json',
  );
  if (!payload.url || !payload.k) {
    throw new Error('Decrypted payload is missing endpoint URL or API token.');
  }

  return {
    url: normalizeApiUrl(payload.url),
    k: payload.k,
    ts: Number(payload.ts) || Date.now(),
  };
}

export async function encryptGistEnvelope(
  payload: DecryptedEndpoint,
  pin: string,
): Promise<string> {
  const subtle = getSubtleCrypto();
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(pin, salt);
  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  const encrypted = await subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    encoded as BufferSource,
  );
  const envelope: EncryptedEnvelope = {
    v: 1,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(encrypted)),
  };
  return JSON.stringify(envelope);
}

interface GitHubGistFile {
  content?: string;
  truncated?: boolean;
  raw_url?: string;
}

interface GitHubGistResponse {
  files?: Record<string, GitHubGistFile>;
  message?: string;
}

async function readGistFileContent(file?: GitHubGistFile): Promise<string | null> {
  if (!file) return null;
  if (file.truncated && file.raw_url) {
    const rawRes = await fetch(file.raw_url, { cache: 'no-store' });
    if (rawRes.ok) return await rawRes.text();
  }
  return file.content ?? null;
}

export async function fetchGistAndDecrypt(
  rawGistId: string,
  pin: string,
): Promise<{
  gistId: string;
  endpoint: DecryptedEndpoint;
  snapshot: CachedServerSnapshot | null;
}> {
  const gistId = sanitizeGistId(rawGistId);
  if (!gistId || !/^[a-zA-Z0-9_-]{6,64}$/.test(gistId)) {
    throw new Error('Please enter a valid GitHub Gist ID or Gist URL.');
  }

  const url = `https://api.github.com/gists/${encodeURIComponent(gistId)}?t=${Date.now()}`;
  const res = await fetch(url, { cache: 'no-store' });

  if (res.status === 403) {
    throw new Error(
      'GitHub API rate limit exceeded (60 req/hr unauthenticated). Wait a few minutes or connect using Direct URL Hash.',
    );
  }
  if (res.status === 404) {
    throw new Error('Secret Gist not found. Verify the Gist ID and ensure it exists.');
  }
  if (!res.ok) {
    throw new Error(`GitHub Gist lookup failed (HTTP ${res.status}).`);
  }

  const data = (await res.json()) as GitHubGistResponse;
  const endpointContent = await readGistFileContent(data.files?.['mc_endpoint.json']);
  const snapshotContent = await readGistFileContent(data.files?.['mc_snapshot.json']);

  let snapshot: CachedServerSnapshot | null = null;
  if (snapshotContent) {
    try {
      const parsed = await decryptGistEnvelopeJson<CachedServerSnapshot>(
        snapshotContent,
        pin,
        'mc_snapshot.json',
      );
      if (parsed && typeof parsed === 'object' && parsed.state && typeof parsed.state === 'object') {
        snapshot = parsed;
      }
    } catch (err) {
      if (!endpointContent) throw err;
    }
  }

  if (endpointContent) {
    const endpoint = await decryptGistEnvelope(endpointContent, pin);
    return { gistId, endpoint, snapshot };
  }

  if (snapshot) {
    return {
      gistId,
      endpoint: {
        url: 'offline://cached',
        k: '',
        ts: Date.parse(snapshot.recordedAt || '') || Date.now(),
      },
      snapshot,
    };
  }

  throw new Error('Gist does not contain mc_endpoint.json or mc_snapshot.json.');
}
