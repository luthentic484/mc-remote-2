import type {
  AuthUserProfile,
  PublicServerInfoResponse,
  PublicServerSummary,
} from '../types/server';
import {
  LEDGER_WINDOW_MINUTES,
  matchKnownServerPlayer,
  normalizeMinecraftUsername,
  validateDiscordId,
  validateWebsitePassword,
  type MinecraftEdition,
} from './authValidation';

const ACCOUNTS_KEY = 'mc263_static_accounts_v1';
const SESSION_KEY = 'mc263_static_session_v1';
const ROSTER_KEY = 'mc263_static_known_players_v1';
const SUMMARY_KEY = 'mc263_static_server_summary_v1';

interface StoredLocalAccount extends AuthUserProfile {
  lookupKey: string;
  passwordSalt: string;
  passwordHash: string;
}

const DEFAULT_SUMMARY: PublicServerSummary = {
  status: 'OFFLINE',
  online: 0,
  max: 20,
  players: [],
  tps: null,
  version: '26.3 Fabric · Crossplay',
  motd: 'Crossplay Survival SMP for Java & Bedrock friends.',
  updatedAt: new Date().toISOString(),
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

function toPublicProfile(account: StoredLocalAccount): AuthUserProfile {
  return {
    id: account.id,
    edition: account.edition,
    inGameName: account.inGameName,
    serverMatchName: account.serverMatchName,
    discordId: account.discordId,
    role: account.role,
    createdAt: account.createdAt,
    lastLoginAt: account.lastLoginAt,
  };
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const len = Math.floor(hex.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function derivePasswordHash(password: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const saltBytes = hexToBytes(saltHex);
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
  return bytesToHex(new Uint8Array(bits));
}

function readAccounts(): StoredLocalAccount[] {
  const data = readJson<StoredLocalAccount[]>(ACCOUNTS_KEY, []);
  return Array.isArray(data) ? data : [];
}

function readKnownPlayers(): string[] {
  const data = readJson<string[]>(ROSTER_KEY, []);
  return Array.isArray(data) ? data : [];
}

export function getLocalPublicServerInfo(bridgeLinked: boolean): PublicServerInfoResponse {
  const storedSummary = readJson<PublicServerSummary | null>(SUMMARY_KEY, null);
  const accounts = readAccounts();
  const knownPlayers = readKnownPlayers();
  return {
    server: storedSummary ?? { ...DEFAULT_SUMMARY, updatedAt: new Date().toISOString() },
    knownPlayersCount: knownPlayers.length,
    accountsCount: accounts.length,
    bridgeLinked,
    ledgerWindowMinutes: LEDGER_WINDOW_MINUTES,
  };
}

export function saveLocalServerSummary(partial: Partial<PublicServerSummary>): void {
  const prev = readJson<PublicServerSummary>(SUMMARY_KEY, DEFAULT_SUMMARY);
  writeJson(SUMMARY_KEY, {
    ...prev,
    ...partial,
    updatedAt: new Date().toISOString(),
  });
}

export function saveLocalKnownPlayers(players: string[]): void {
  const cleaned = Array.from(
    new Set(players.map((p) => p.trim()).filter(Boolean)),
  );
  writeJson(ROSTER_KEY, cleaned);
}

export function getCurrentLocalSession(): AuthUserProfile | null {
  const sessionId = localStorage.getItem(SESSION_KEY);
  if (!sessionId) return null;
  const account = readAccounts().find((a) => a.id === sessionId);
  return account ? toPublicProfile(account) : null;
}

export function clearLocalSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function findLocalAccountByDiscordId(discordId: string): AuthUserProfile | null {
  const cleaned = discordId.trim();
  if (!/^\d{17,20}$/.test(cleaned)) return null;
  const accounts = readAccounts();
  const match = accounts.find((a) => a.discordId === cleaned);
  if (!match) return null;
  match.lastLoginAt = new Date().toISOString();
  writeJson(ACCOUNTS_KEY, accounts);
  try {
    localStorage.setItem(SESSION_KEY, match.id);
  } catch {
    // ignore
  }
  return toPublicProfile(match);
}

export function checkLocalPlayerEligibility(
  edition: MinecraftEdition,
  rawUsername: string,
): {
  rosterLoaded: boolean;
  joinedServer: boolean;
  matchedName: string | null;
  alreadyRegistered: boolean;
  error?: string;
} {
  const norm = normalizeMinecraftUsername(rawUsername, edition);
  if (!norm.ok) {
    return {
      rosterLoaded: false,
      joinedServer: false,
      matchedName: null,
      alreadyRegistered: false,
      error: norm.error,
    };
  }
  const accounts = readAccounts();
  const alreadyRegistered = accounts.some((a) => a.lookupKey === norm.value.lookupKey);
  const knownPlayers = readKnownPlayers();
  const rosterLoaded = knownPlayers.length > 0;
  const matchedName = rosterLoaded ? matchKnownServerPlayer(norm.value, knownPlayers) : null;
  return {
    rosterLoaded,
    joinedServer: Boolean(matchedName),
    matchedName,
    alreadyRegistered,
  };
}

export async function registerLocalAccount(input: {
  edition: MinecraftEdition;
  username: string;
  discordId: string;
  password: string;
}): Promise<{ ok: true; user: AuthUserProfile } | { ok: false; error: string }> {
  const norm = normalizeMinecraftUsername(input.username, input.edition);
  if (!norm.ok) return { ok: false, error: norm.error };

  const idCheck = validateDiscordId(input.discordId);
  if (!idCheck.ok) return { ok: false, error: idCheck.error };

  const pwCheck = validateWebsitePassword(input.password);
  if (!pwCheck.ok) return { ok: false, error: pwCheck.error };

  const accounts = readAccounts();
  if (accounts.some((a) => a.lookupKey === norm.value.lookupKey)) {
    return {
      ok: false,
      error: `An account for "${norm.value.inputName}" already exists on this browser. Switch to Sign In.`,
    };
  }

  const isFirstAccount = accounts.length === 0;
  const knownPlayers = readKnownPlayers();
  const matchedServerName = knownPlayers.length
    ? matchKnownServerPlayer(norm.value, knownPlayers)
    : null;

  // Enforce joined-players-only check whenever the owner has synced the server roster.
  if (!isFirstAccount && knownPlayers.length > 0 && !matchedServerName) {
    return {
      ok: false,
      error:
        input.edition === 'bedrock'
          ? `No Bedrock player matching "${norm.value.serverName}" was found on the synced server roster. Join the world once first.`
          : `No Java player matching "${norm.value.serverName}" was found on the synced server roster. Join the world once first.`,
    };
  }

  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const passwordSalt = bytesToHex(saltBytes);
  const passwordHash = await derivePasswordHash(input.password, passwordSalt);
  const nowIso = new Date().toISOString();

  const account: StoredLocalAccount = {
    id: crypto.randomUUID(),
    edition: input.edition,
    inGameName: norm.value.inputName,
    serverMatchName: matchedServerName ?? norm.value.serverName,
    lookupKey: norm.value.lookupKey,
    discordId: idCheck.id,
    role: isFirstAccount ? 'admin' : 'member',
    createdAt: nowIso,
    lastLoginAt: nowIso,
    passwordSalt,
    passwordHash,
  };

  accounts.push(account);
  writeJson(ACCOUNTS_KEY, accounts);
  try {
    localStorage.setItem(SESSION_KEY, account.id);
  } catch {
    // ignore
  }

  return { ok: true, user: toPublicProfile(account) };
}

export async function loginLocalAccount(input: {
  edition: MinecraftEdition;
  username: string;
  discordId: string;
  password: string;
}): Promise<{ ok: true; user: AuthUserProfile } | { ok: false; error: string }> {
  const norm = normalizeMinecraftUsername(input.username, input.edition);
  if (!norm.ok) return { ok: false, error: norm.error };

  const idCheck = validateDiscordId(input.discordId);
  if (!idCheck.ok) return { ok: false, error: idCheck.error };

  if (!input.password) {
    return { ok: false, error: 'Enter your website password.' };
  }

  const accounts = readAccounts();
  const account = accounts.find(
    (a) => a.lookupKey === norm.value.lookupKey && a.discordId === idCheck.id,
  );
  if (!account) {
    return { ok: false, error: 'Invalid edition, username, Discord ID, or password.' };
  }

  const candidateHash = await derivePasswordHash(input.password, account.passwordSalt);
  if (!safeEqualHex(candidateHash, account.passwordHash)) {
    return { ok: false, error: 'Invalid edition, username, Discord ID, or password.' };
  }

  account.lastLoginAt = new Date().toISOString();
  writeJson(ACCOUNTS_KEY, accounts);
  try {
    localStorage.setItem(SESSION_KEY, account.id);
  } catch {
    // ignore
  }

  return { ok: true, user: toPublicProfile(account) };
}
