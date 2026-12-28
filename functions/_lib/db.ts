import type {
  AdminNotification,
  AuthUserProfile,
  PublicServerSummary,
  UsernameChangeRequest,
} from '../../src/types/server';
import {
  DISCORD_PROOF_COOKIE,
  DISCORD_PROOF_TTL_SEC,
  OAUTH_STATE_TTL_SEC,
  SESSION_COOKIE,
  SESSION_TTL_SEC,
  constantTimeEqual,
  isAdminDiscordId,
  isValidBridgeTunnelUrl,
  isValidDiscordWebhookUrl,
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

export interface PendingSignupProfile {
  edition: 'java' | 'bedrock';
  username: string;
}

export function isIgnLinked(row: Pick<AccountRow, 'lookup_key' | 'in_game_name'>): boolean {
  return Boolean(row.in_game_name.trim() && !row.lookup_key.startsWith('unlinked:'));
}

export function toPublicAccount(row: AccountRow): AuthUserProfile {
  const linked = isIgnLinked(row);
  return {
    id: row.id,
    edition: row.edition,
    inGameName: linked ? row.in_game_name : row.discord_username || 'Player',
    serverMatchName: linked ? row.server_match_name : '',
    discordId: row.discord_id,
    role: row.role,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
    ignLinked: linked,
    authProvider: 'discord',
    discordUsername: row.discord_username ?? undefined,
    discordAvatarUrl: row.discord_avatar ?? null,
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

export async function getSessionUser(
  request: Request,
  db: D1Database,
  env?: Pick<
    CloudflareEnv,
    'ADMIN_DISCORD_ID' | 'ADMIN_DISCORD_IDS' | 'DISCORD_ALLOWED_USER_IDS'
  >,
): Promise<AccountRow | null> {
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
  if (!row) return null;
  if (env && row.role !== 'admin' && isAdminDiscordId(row.discord_id, env)) {
    await db
      .prepare('UPDATE accounts SET role = ? WHERE id = ?')
      .bind('admin', row.id)
      .run();
    return { ...row, role: 'admin' };
  }
  return row;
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
  pendingProfile?: PendingSignupProfile | null,
): Promise<{ state: string; nonce: string }> {
  const state = randomToken(24);
  const nonce = randomToken(24);
  const nonceHash = await sha256Hex(nonce);
  const nowSec = Math.floor(Date.now() / 1000);
  // Store optional pending Minecraft username in discord_username column during kind='pending'
  // so no ALTER TABLE migration is needed on existing D1 databases.
  const pendingPayload = pendingProfile ? JSON.stringify(pendingProfile) : null;
  await db
    .prepare(
      'INSERT INTO oauth_states (state, nonce_hash, kind, discord_username, expires_at) VALUES (?, ?, ?, ?, ?)',
    )
    .bind(state, nonceHash, 'pending', pendingPayload, nowSec + OAUTH_STATE_TTL_SEC)
    .run();
  return { state, nonce };
}

export async function consumeOAuthPendingState(
  db: D1Database,
  state: string,
  nonceCookie: string | undefined,
): Promise<{ ok: boolean; pendingProfile: PendingSignupProfile | null }> {
  if (!state || !nonceCookie) return { ok: false, pendingProfile: null };
  const nowSec = Math.floor(Date.now() / 1000);
  const row = await db
    .prepare(
      'SELECT nonce_hash, discord_username, expires_at FROM oauth_states WHERE state = ? AND kind = ? LIMIT 1',
    )
    .bind(state, 'pending')
    .first<{ nonce_hash: string; discord_username: string | null; expires_at: number }>();
  await db.prepare('DELETE FROM oauth_states WHERE state = ?').bind(state).run();
  if (!row || row.expires_at <= nowSec) return { ok: false, pendingProfile: null };
  const providedHash = await sha256Hex(nonceCookie);
  if (!constantTimeEqual(providedHash, row.nonce_hash)) {
    return { ok: false, pendingProfile: null };
  }
  let pendingProfile: PendingSignupProfile | null = null;
  if (row.discord_username) {
    try {
      const parsed = JSON.parse(row.discord_username) as Partial<PendingSignupProfile>;
      if (
        (parsed.edition === 'java' || parsed.edition === 'bedrock') &&
        typeof parsed.username === 'string' &&
        parsed.username.trim().length >= 2
      ) {
        pendingProfile = { edition: parsed.edition, username: parsed.username.trim() };
      }
    } catch {
      pendingProfile = null;
    }
  }
  return { ok: true, pendingProfile };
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

export async function ensureNotificationsTable(db: D1Database): Promise<void> {
  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS admin_notifications (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL DEFAULT 'username_change',
        actor_discord_id TEXT NOT NULL,
        actor_discord_name TEXT NOT NULL,
        old_value TEXT NOT NULL DEFAULT '',
        new_value TEXT NOT NULL DEFAULT '',
        source TEXT NOT NULL DEFAULT 'web',
        message TEXT NOT NULL,
        created_at TEXT NOT NULL,
        is_read INTEGER NOT NULL DEFAULT 0
      )`,
    ),
    db.prepare(
      `CREATE INDEX IF NOT EXISTS idx_admin_notifications_created_at
       ON admin_notifications(created_at DESC)`,
    ),
  ]);
}

export async function createAdminNotification(
  db: D1Database,
  input: {
    kind:
      | 'username_change'
      | 'ign_linked'
      | 'change_requested'
      | 'change_approved'
      | 'change_rejected';
    actorDiscordId: string;
    actorDiscordName: string;
    oldValue: string;
    newValue: string;
    source: 'web' | 'discord_bot';
    message: string;
  },
): Promise<AdminNotification> {
  await ensureNotificationsTable(db);
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO admin_notifications
       (id, kind, actor_discord_id, actor_discord_name, old_value, new_value, source, message, created_at, is_read)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    )
    .bind(
      id,
      input.kind,
      input.actorDiscordId,
      input.actorDiscordName.slice(0, 80),
      input.oldValue.slice(0, 64),
      input.newValue.slice(0, 64),
      input.source,
      input.message.slice(0, 320),
      createdAt,
    )
    .run();
  return {
    id,
    kind: input.kind,
    actorDiscordId: input.actorDiscordId,
    actorDiscordName: input.actorDiscordName,
    oldValue: input.oldValue,
    newValue: input.newValue,
    source: input.source,
    message: input.message,
    createdAt,
    read: false,
  };
}

export async function listAdminNotifications(
  db: D1Database,
  limit = 25,
): Promise<{ notifications: AdminNotification[]; unreadCount: number }> {
  await ensureNotificationsTable(db);
  const safeLimit = Math.max(1, Math.min(50, Math.trunc(limit)));
  const [rowsRes, unreadRow] = await Promise.all([
    db
      .prepare(
        `SELECT id, kind, actor_discord_id, actor_discord_name, old_value, new_value, source, message, created_at, is_read
         FROM admin_notifications
         ORDER BY created_at DESC
         LIMIT ?`,
      )
      .bind(safeLimit)
      .all<{
        id: string;
        kind: string;
        actor_discord_id: string;
        actor_discord_name: string;
        old_value: string;
        new_value: string;
        source: string;
        message: string;
        created_at: string;
        is_read: number;
      }>(),
    db
      .prepare('SELECT COUNT(*) AS cnt FROM admin_notifications WHERE is_read = 0')
      .first<{ cnt: number }>(),
  ]);
  const notifications: AdminNotification[] = (rowsRes.results ?? []).map((r) => ({
    id: r.id,
    kind: r.kind,
    actorDiscordId: r.actor_discord_id,
    actorDiscordName: r.actor_discord_name,
    oldValue: r.old_value,
    newValue: r.new_value,
    source: r.source,
    message: r.message,
    createdAt: r.created_at,
    read: Boolean(r.is_read),
  }));
  return { notifications, unreadCount: Number(unreadRow?.cnt ?? 0) };
}

export async function markAdminNotificationsRead(db: D1Database, ids?: string[]): Promise<void> {
  await ensureNotificationsTable(db);
  if (Array.isArray(ids) && ids.length > 0) {
    const cleanIds = ids.filter((id) => typeof id === 'string' && id.length > 0).slice(0, 50);
    if (cleanIds.length === 0) return;
    await db.batch(
      cleanIds.map((id) =>
        db.prepare('UPDATE admin_notifications SET is_read = 1 WHERE id = ?').bind(id),
      ),
    );
    return;
  }
  await db.prepare('UPDATE admin_notifications SET is_read = 1 WHERE is_read = 0').run();
}

export async function sendAdminWebhookNotification(
  env: CloudflareEnv,
  title: string,
  description: string,
  color = 0x0f766e,
): Promise<boolean> {
  const webhookUrl = (env.DISCORD_WEBHOOK_URL || '').trim();
  if (!webhookUrl || !isValidDiscordWebhookUrl(webhookUrl)) return false;
  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'MC 26.3 Server Panel',
        embeds: [
          {
            title: title.slice(0, 200),
            description: description.slice(0, 2000),
            color,
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export interface StoredBridgeConnection {
  apiUrl: string;
  adminToken: string;
  viewerToken: string;
  updatedAt: string;
}

export async function saveBridgeConnection(
  db: D1Database,
  input: { apiUrl: string; adminToken: string; viewerToken: string },
): Promise<StoredBridgeConnection> {
  const cleanUrl = input.apiUrl.trim().replace(/\/+$/, '');
  if (!isValidBridgeTunnelUrl(cleanUrl)) {
    throw new Error('Bridge URL must be a valid public HTTPS tunnel URL.');
  }
  const cleanAdmin = input.adminToken.trim();
  const cleanViewer = input.viewerToken.trim();
  if (!cleanAdmin) {
    throw new Error('Bridge admin token is required.');
  }
  const record: StoredBridgeConnection = {
    apiUrl: cleanUrl,
    adminToken: cleanAdmin,
    viewerToken: cleanViewer,
    updatedAt: new Date().toISOString(),
  };
  await db
    .prepare(
      `INSERT INTO server_meta (key, value, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .bind('bridge_connection', JSON.stringify(record), record.updatedAt)
    .run();
  return record;
}

export async function readBridgeConnection(db: D1Database): Promise<StoredBridgeConnection | null> {
  const row = await db
    .prepare('SELECT value, updated_at FROM server_meta WHERE key = ? LIMIT 1')
    .bind('bridge_connection')
    .first<{ value: string; updated_at: string }>();
  if (!row?.value) return null;
  try {
    const parsed = JSON.parse(row.value) as Partial<StoredBridgeConnection>;
    if (!parsed.apiUrl || !parsed.adminToken || !isValidBridgeTunnelUrl(parsed.apiUrl)) {
      return null;
    }
    return {
      apiUrl: parsed.apiUrl.replace(/\/+$/, ''),
      adminToken: parsed.adminToken,
      viewerToken: typeof parsed.viewerToken === 'string' ? parsed.viewerToken : '',
      updatedAt: parsed.updatedAt || row.updated_at || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export interface NameChangeRequestRow {
  id: string;
  account_id: string;
  discord_id: string;
  discord_name: string;
  old_edition: 'java' | 'bedrock';
  old_name: string;
  new_edition: 'java' | 'bedrock';
  new_name: string;
  lookup_key: string;
  server_match_name: string;
  source: string;
  status: string;
  reason: string;
  reviewer_note: string;
  reviewed_by: string;
  created_at: string;
  reviewed_at: string | null;
}

function toPublicNameRequest(row: NameChangeRequestRow): UsernameChangeRequest {
  return {
    id: row.id,
    accountId: row.account_id,
    discordId: row.discord_id,
    discordName: row.discord_name,
    oldEdition: row.old_edition === 'bedrock' ? 'bedrock' : 'java',
    oldName: row.old_name,
    newEdition: row.new_edition === 'bedrock' ? 'bedrock' : 'java',
    newName: row.new_name,
    source: row.source,
    status: row.status,
    reason: row.reason || undefined,
    reviewerNote: row.reviewer_note || undefined,
    reviewedBy: row.reviewed_by || undefined,
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at,
  };
}

export async function ensureNameRequestsTable(db: D1Database): Promise<void> {
  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS username_change_requests (
        id TEXT PRIMARY KEY,
        account_id TEXT NOT NULL,
        discord_id TEXT NOT NULL,
        discord_name TEXT NOT NULL,
        old_edition TEXT NOT NULL DEFAULT 'java',
        old_name TEXT NOT NULL DEFAULT '',
        new_edition TEXT NOT NULL DEFAULT 'java',
        new_name TEXT NOT NULL,
        lookup_key TEXT NOT NULL,
        server_match_name TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT 'web',
        status TEXT NOT NULL DEFAULT 'pending',
        reason TEXT NOT NULL DEFAULT '',
        reviewer_note TEXT NOT NULL DEFAULT '',
        reviewed_by TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        reviewed_at TEXT
      )`,
    ),
    db.prepare(
      `CREATE INDEX IF NOT EXISTS idx_username_change_requests_status
       ON username_change_requests(status, created_at DESC)`,
    ),
  ]);
}

export async function upsertPendingNameRequest(
  db: D1Database,
  input: {
    account: AccountRow;
    newEdition: 'java' | 'bedrock';
    newName: string;
    lookupKey: string;
    serverMatchName: string;
    source: 'web' | 'discord_bot';
    reason?: string;
  },
): Promise<UsernameChangeRequest> {
  await ensureNameRequestsTable(db);
  const nowIso = new Date().toISOString();
  const discordName = (input.account.discord_username || input.account.discord_id).slice(0, 80);
  const cleanReason = (input.reason || '').trim().slice(0, 200);

  // Enforce a single active pending request per account to prevent spam.
  await db
    .prepare(
      `UPDATE username_change_requests
       SET status = 'cancelled', reviewed_at = ?
       WHERE account_id = ? AND status = 'pending'`,
    )
    .bind(nowIso, input.account.id)
    .run();

  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO username_change_requests
       (id, account_id, discord_id, discord_name, old_edition, old_name, new_edition, new_name, lookup_key, server_match_name, source, status, reason, reviewer_note, reviewed_by, created_at, reviewed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, '', '', ?, NULL)`,
    )
    .bind(
      id,
      input.account.id,
      input.account.discord_id,
      discordName,
      input.account.edition,
      input.account.in_game_name,
      input.newEdition,
      input.newName,
      input.lookupKey,
      input.serverMatchName,
      input.source,
      cleanReason,
      nowIso,
    )
    .run();

  return {
    id,
    accountId: input.account.id,
    discordId: input.account.discord_id,
    discordName,
    oldEdition: input.account.edition,
    oldName: input.account.in_game_name,
    newEdition: input.newEdition,
    newName: input.newName,
    source: input.source,
    status: 'pending',
    reason: cleanReason || undefined,
    createdAt: nowIso,
    reviewedAt: null,
  };
}

export async function listPendingNameRequests(
  db: D1Database,
  limit = 25,
): Promise<UsernameChangeRequest[]> {
  await ensureNameRequestsTable(db);
  const safeLimit = Math.max(1, Math.min(50, Math.trunc(limit)));
  const res = await db
    .prepare(
      `SELECT * FROM username_change_requests
       WHERE status = 'pending'
       ORDER BY created_at DESC
       LIMIT ?`,
    )
    .bind(safeLimit)
    .all<NameChangeRequestRow>();
  return (res.results ?? []).map(toPublicNameRequest);
}

export async function getLatestNameRequestForAccount(
  db: D1Database,
  accountId: string,
): Promise<{ pending: UsernameChangeRequest | null; latest: UsernameChangeRequest | null }> {
  await ensureNameRequestsTable(db);
  const [pendingRow, latestRow] = await Promise.all([
    db
      .prepare(
        `SELECT * FROM username_change_requests
         WHERE account_id = ? AND status = 'pending'
         ORDER BY created_at DESC
         LIMIT 1`,
      )
      .bind(accountId)
      .first<NameChangeRequestRow>(),
    db
      .prepare(
        `SELECT * FROM username_change_requests
         WHERE account_id = ? AND status != 'cancelled'
         ORDER BY created_at DESC
         LIMIT 1`,
      )
      .bind(accountId)
      .first<NameChangeRequestRow>(),
  ]);
  return {
    pending: pendingRow ? toPublicNameRequest(pendingRow) : null,
    latest: latestRow ? toPublicNameRequest(latestRow) : null,
  };
}

export async function cancelPendingNameRequestForAccount(
  db: D1Database,
  accountId: string,
  requestId?: string,
): Promise<boolean> {
  await ensureNameRequestsTable(db);
  const nowIso = new Date().toISOString();
  const res = requestId
    ? await db
        .prepare(
          `UPDATE username_change_requests
           SET status = 'cancelled', reviewed_at = ?
           WHERE id = ? AND account_id = ? AND status = 'pending'`,
        )
        .bind(nowIso, requestId, accountId)
        .run()
    : await db
        .prepare(
          `UPDATE username_change_requests
           SET status = 'cancelled', reviewed_at = ?
           WHERE account_id = ? AND status = 'pending'`,
        )
        .bind(nowIso, accountId)
        .run();
  return Number(res.meta?.changes ?? 0) > 0;
}

export async function decideNameChangeRequest(
  db: D1Database,
  input: {
    requestId: string;
    decision: 'approve' | 'reject';
    reviewerDiscordId: string;
    reviewerName: string;
    reviewerNote?: string;
  },
): Promise<
  | { ok: true; request: UsernameChangeRequest }
  | { ok: false; status: number; error: string }
> {
  await ensureNameRequestsTable(db);
  const row = await db
    .prepare('SELECT * FROM username_change_requests WHERE id = ? LIMIT 1')
    .bind(input.requestId)
    .first<NameChangeRequestRow>();
  if (!row) {
    return { ok: false, status: 404, error: 'Username change request not found.' };
  }
  if (row.status !== 'pending') {
    return { ok: false, status: 409, error: `Request is already ${row.status}.` };
  }

  const nowIso = new Date().toISOString();
  const cleanNote = (input.reviewerNote || '').trim().slice(0, 200);
  const reviewedBy = input.reviewerName.slice(0, 80);

  if (input.decision === 'approve') {
    const taken = await db
      .prepare('SELECT id FROM accounts WHERE lookup_key = ? AND id != ? LIMIT 1')
      .bind(row.lookup_key, row.account_id)
      .first<{ id: string }>();
    if (taken) {
      return {
        ok: false,
        status: 409,
        error: `"${row.new_name}" is now linked to another Discord account.`,
      };
    }

    await db.batch([
      db
        .prepare(
          `UPDATE accounts
           SET edition = ?, in_game_name = ?, server_match_name = ?, lookup_key = ?
           WHERE id = ?`,
        )
        .bind(row.new_edition, row.new_name, row.server_match_name, row.lookup_key, row.account_id),
      db
        .prepare(
          `UPDATE username_change_requests
           SET status = 'approved', reviewer_note = ?, reviewed_by = ?, reviewed_at = ?
           WHERE id = ? AND status = 'pending'`,
        )
        .bind(cleanNote, reviewedBy, nowIso, row.id),
    ]);

    await createAdminNotification(db, {
      kind: 'change_approved',
      actorDiscordId: row.discord_id,
      actorDiscordName: row.discord_name,
      oldValue: row.old_name,
      newValue: row.new_name,
      source: row.source === 'discord_bot' ? 'discord_bot' : 'web',
      message: `${reviewedBy} approved ${row.discord_name}'s name change: "${row.old_name}" → "${row.new_name}".`,
    });

    return {
      ok: true,
      request: toPublicNameRequest({
        ...row,
        status: 'approved',
        reviewer_note: cleanNote,
        reviewed_by: reviewedBy,
        reviewed_at: nowIso,
      }),
    };
  }

  await db
    .prepare(
      `UPDATE username_change_requests
       SET status = 'rejected', reviewer_note = ?, reviewed_by = ?, reviewed_at = ?
       WHERE id = ? AND status = 'pending'`,
    )
    .bind(cleanNote, reviewedBy, nowIso, row.id)
    .run();

  await createAdminNotification(db, {
    kind: 'change_rejected',
    actorDiscordId: row.discord_id,
    actorDiscordName: row.discord_name,
    oldValue: row.old_name,
    newValue: row.new_name,
    source: row.source === 'discord_bot' ? 'discord_bot' : 'web',
    message: `${reviewedBy} rejected ${row.discord_name}'s name change request: "${row.old_name}" → "${row.new_name}".`,
  });

  return {
    ok: true,
    request: toPublicNameRequest({
      ...row,
      status: 'rejected',
      reviewer_note: cleanNote,
      reviewed_by: reviewedBy,
      reviewed_at: nowIso,
    }),
  };
}

