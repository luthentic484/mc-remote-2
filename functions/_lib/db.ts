import type { AuthUserProfile, PublicServerSummary } from '../../src/types/server';
import {
  DISCORD_PROOF_COOKIE,
  OAUTH_STATE_TTL_SEC,
  SESSION_COOKIE,
  SESSION_TTL_SEC,
  DISCORD_PROOF_TTL_SEC,
  constantTimeEqual,
  parseCookies,
  randomToken,
  sha256Hex,
  type VerifiedDiscordIdentity,
} from './auth';
import type { CloudflareEnv, D1Database } from './types';

export interface AccountRow {
  id: string;
  edition: 'java' | 'bedrock';
  in_game_name: string;
  server_match_name: string;
  lookup_key: string;
  discord_id: string;
  discord_username: string | null;
  discord_avatar: string | null;
  role: 'admin' | 'member';
  password_salt: string;
  password_hash: string;
  created_at: string;
  last_login_at: string;
}

export function toPublicAccount(row: AccountRow): AuthUserProfile {
  return {
    id: row.id,
    edition: row.edition,
    inGameName: row.in_game_name,
    serverMatchName: row.server_match_name,
    discordId: row.discord_id,
    role: row.role,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

export const DEFAULT_SERVER_SUMMARY: PublicServerSummary = {
  status: 'OFFLINE',
  online: 0,
  max: 20,
  players: [],
  tps: null,
  version: '26.3 Fabric · Crossplay',
  motd: 'Crossplay Survival SMP for Java & Bedrock friends.',
  updatedAt: new Date(0).toISOString(),
};

export function requireDb(env: CloudflareEnv): D1Database {
  if (!env.DB) {
    throw new Error('Cloudflare D1 database binding "DB" is not configured yet.');
  }
  return env.DB;
}

export async function cleanupExpired(db: D1Database): Promise<void> {
  const nowSec = Math.floor(Date.now() / 1000);
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(nowSec),
    db.prepare('DELETE FROM oauth_states WHERE expires_at <= ?').bind(nowSec),
  ]);
}

export async function createSession(db: D1Database, accountId: string): Promise<string> {
  const rawToken = randomToken(32);
  const tokenHash = await sha256Hex(rawToken);
  const nowSec = Math.floor(Date.now() / 1000);
  await db
    .prepare('INSERT INTO sessions (token_hash, account_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .bind(tokenHash, accountId, nowSec, nowSec + SESSION_TTL_SEC)
    .run();
  return rawToken;
}

export async function getSessionUser(request: Request, db: D1Database): Promise<AccountRow | null> {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const rawToken = cookies[SESSION_COOKIE];
  if (!rawToken || rawToken.length < 32) return null;
  const tokenHash = await sha256Hex(rawToken);
  const nowSec = Math.floor(Date.now() / 1000);
  const row = await db
    .prepare(
      `SELECT a.*
       FROM sessions s
       JOIN accounts a ON a.id = s.account_id
       WHERE s.token_hash = ? AND s.expires_at > ?
       LIMIT 1`,
    )
    .bind(tokenHash, nowSec)
    .first<AccountRow>();
  return row ?? null;
}

export async function deleteSessionFromRequest(request: Request, db: D1Database): Promise<void> {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const rawToken = cookies[SESSION_COOKIE];
  if (!rawToken) return;
  const tokenHash = await sha256Hex(rawToken);
  await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
}

export async function createOAuthPendingState(
  db: D1Database,
): Promise<{ state: string; nonce: string }> {
  const state = randomToken(24);
  const nonce = randomToken(24);
  const nonceHash = await sha256Hex(nonce);
  const nowSec = Math.floor(Date.now() / 1000);
  await db
    .prepare(
      'INSERT INTO oauth_states (state, nonce_hash, kind, expires_at) VALUES (?, ?, ?, ?)',
    )
    .bind(state, nonceHash, 'pending', nowSec + OAUTH_STATE_TTL_SEC)
    .run();
  return { state, nonce };
}

export async function consumeOAuthPendingState(
  db: D1Database,
  state: string,
  nonceCookie: string | undefined,
): Promise<boolean> {
  if (!state || !nonceCookie) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  const row = await db
    .prepare('SELECT nonce_hash, expires_at FROM oauth_states WHERE state = ? AND kind = ? LIMIT 1')
    .bind(state, 'pending')
    .first<{ nonce_hash: string; expires_at: number }>();
  await db.prepare('DELETE FROM oauth_states WHERE state = ?').bind(state).run();
  if (!row || row.expires_at <= nowSec) return false;
  const providedHash = await sha256Hex(nonceCookie);
  return constantTimeEqual(providedHash, row.nonce_hash);
}

export async function createDiscordProof(
  db: D1Database,
  identity: VerifiedDiscordIdentity,
): Promise<string> {
  const proofToken = randomToken(32);
  const tokenHash = await sha256Hex(proofToken);
  const nowSec = Math.floor(Date.now() / 1000);
  await db
    .prepare(
      `INSERT INTO oauth_states (state, nonce_hash, kind, discord_id, discord_username, discord_avatar, expires_at)
       VALUES (?, ?, 'verified', ?, ?, ?, ?)`,
    )
    .bind(
      tokenHash,
      tokenHash,
      identity.discordId,
      identity.discordUsername,
      identity.discordAvatar,
      nowSec + DISCORD_PROOF_TTL_SEC,
    )
    .run();
  return proofToken;
}

export async function readDiscordProof(
  request: Request,
  db: D1Database,
  consume = false,
): Promise<VerifiedDiscordIdentity | null> {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const rawToken = cookies[DISCORD_PROOF_COOKIE];
  if (!rawToken || rawToken.length < 32) return null;
  const tokenHash = await sha256Hex(rawToken);
  const nowSec = Math.floor(Date.now() / 1000);
  const row = await db
    .prepare(
      `SELECT discord_id, discord_username, discord_avatar, expires_at
       FROM oauth_states
       WHERE state = ? AND kind = 'verified'
       LIMIT 1`,
    )
    .bind(tokenHash)
    .first<{
      discord_id: string | null;
      discord_username: string | null;
      discord_avatar: string | null;
      expires_at: number;
    }>();
  if (consume) {
    await db.prepare('DELETE FROM oauth_states WHERE state = ?').bind(tokenHash).run();
  }
  if (!row || row.expires_at <= nowSec || !row.discord_id) return null;
  return {
    discordId: row.discord_id,
    discordUsername: row.discord_username || row.discord_id,
    discordAvatar: row.discord_avatar,
  };
}

export async function listKnownPlayerNames(db: D1Database): Promise<string[]> {
  const res = await db.prepare('SELECT name FROM known_players ORDER BY name ASC').all<{ name: string }>();
  return (res.results ?? []).map((r) => r.name);
}

export async function readServerSummary(db: D1Database): Promise<PublicServerSummary> {
  const row = await db
    .prepare('SELECT value, updated_at FROM server_meta WHERE key = ? LIMIT 1')
    .bind('summary')
    .first<{ value: string; updated_at: string }>();
  if (!row?.value) {
    return { ...DEFAULT_SERVER_SUMMARY, updatedAt: new Date().toISOString() };
  }
  try {
    const parsed = JSON.parse(row.value) as Partial<PublicServerSummary>;
    return {
      ...DEFAULT_SERVER_SUMMARY,
      ...parsed,
      updatedAt: parsed.updatedAt || row.updated_at || new Date().toISOString(),
    };
  } catch {
    return { ...DEFAULT_SERVER_SUMMARY, updatedAt: row.updated_at || new Date().toISOString() };
  }
}
