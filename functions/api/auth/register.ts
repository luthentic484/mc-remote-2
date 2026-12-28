import {
  matchKnownServerPlayer,
  normalizeMinecraftUsername,
  validateWebsitePassword,
  type MinecraftEdition,
} from '../../../src/utils/authValidation';
import {
  DISCORD_PROOF_COOKIE,
  SESSION_COOKIE,
  SESSION_TTL_SEC,
  buildCookie,
  clearCookie,
  getConfiguredAdminDiscordIds,
  hashPassword,
  isDiscordOAuthConfigured,
  jsonResponse,
  verifySameOriginMutation,
} from '../../_lib/auth';
import {
  cleanupExpired,
  createSession,
  listKnownPlayerNames,
  readDiscordProof,
  requireDb,
  toPublicAccount,
  type AccountRow,
} from '../../_lib/db';
import type { PagesHandler } from '../../_lib/types';

export const onRequestPost: PagesHandler = async ({ request, env }) => {
  if (!verifySameOriginMutation(request, env)) {
    return jsonResponse({ error: 'Cross-origin request rejected.' }, 403);
  }
  if (!isDiscordOAuthConfigured(env)) {
    return jsonResponse(
      { error: 'Discord OAuth is not configured on Cloudflare yet. Add DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET.' },
      503,
    );
  }

  let body: { edition?: string; username?: string; password?: string };
  try {
    body = (await request.json()) as { edition?: string; username?: string; password?: string };
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const edition: MinecraftEdition = body.edition === 'bedrock' ? 'bedrock' : 'java';
  const norm = normalizeMinecraftUsername(String(body.username || ''), edition);
  if (!norm.ok) {
    return jsonResponse({ error: norm.error }, 400);
  }
  const pwCheck = validateWebsitePassword(String(body.password || ''));
  if (!pwCheck.ok) {
    return jsonResponse({ error: pwCheck.error }, 400);
  }

  try {
    const db = requireDb(env);
    await cleanupExpired(db);

    // Trust ONLY the server-side Discord proof cookie from OAuth callback — never client-supplied discordId
    const verified = await readDiscordProof(request, db, false);
    if (!verified) {
      return jsonResponse(
        { error: 'Please click "Verify with Discord" first to prove ownership of your Discord account.' },
        401,
      );
    }

    const [existingName, existingDiscord, countRow, knownPlayers] = await Promise.all([
      db
        .prepare('SELECT id FROM accounts WHERE lookup_key = ? LIMIT 1')
        .bind(norm.value.lookupKey)
        .first<{ id: string }>(),
      db
        .prepare('SELECT id FROM accounts WHERE discord_id = ? LIMIT 1')
        .bind(verified.discordId)
        .first<{ id: string }>(),
      db.prepare('SELECT COUNT(*) AS cnt FROM accounts').first<{ cnt: number }>(),
      listKnownPlayerNames(db),
    ]);

    if (existingName) {
      return jsonResponse(
        { error: `An account for "${norm.value.inputName}" already exists. Switch to Sign In.` },
        409,
      );
    }
    if (existingDiscord) {
      return jsonResponse(
        { error: 'This Discord account is already linked to a player profile. Switch to Sign In.' },
        409,
      );
    }

    const configuredAdminIds = getConfiguredAdminDiscordIds(env);
    const isAdmin =
      configuredAdminIds.size > 0
        ? configuredAdminIds.has(verified.discordId)
        : Number(countRow?.cnt ?? 0) === 0;

    const matchedServerName = knownPlayers.length
      ? matchKnownServerPlayer(norm.value, knownPlayers)
      : null;

    // Enforce joined-players-only rule whenever roster is populated (except explicit admin account)
    if (!isAdmin && knownPlayers.length > 0 && !matchedServerName) {
      return jsonResponse(
        {
          error:
            edition === 'bedrock'
              ? `No Bedrock player matching "${norm.value.serverName}" has joined the server yet. Join the world once first.`
              : `No Java player matching "${norm.value.serverName}" has joined the server yet. Join the world once first.`,
        },
        403,
      );
    }

    const { salt, hash } = await hashPassword(String(body.password));
    const nowIso = new Date().toISOString();
    const accountId = crypto.randomUUID();
    const row: AccountRow = {
      id: accountId,
      edition,
      in_game_name: norm.value.inputName,
      server_match_name: matchedServerName ?? norm.value.serverName,
      lookup_key: norm.value.lookupKey,
      discord_id: verified.discordId,
      discord_username: verified.discordUsername,
      discord_avatar: verified.discordAvatar,
      role: isAdmin ? 'admin' : 'member',
      password_salt: salt,
      password_hash: hash,
      created_at: nowIso,
      last_login_at: nowIso,
    };

    await db
      .prepare(
        `INSERT INTO accounts
         (id, edition, in_game_name, server_match_name, lookup_key, discord_id, discord_username, discord_avatar, role, password_salt, password_hash, created_at, last_login_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        row.id,
        row.edition,
        row.in_game_name,
        row.server_match_name,
        row.lookup_key,
        row.discord_id,
        row.discord_username,
        row.discord_avatar,
        row.role,
        row.password_salt,
        row.password_hash,
        row.created_at,
        row.last_login_at,
      )
      .run();

    // Consume single-use Discord verification proof now that account is created
    await readDiscordProof(request, db, true);
    const sessionToken = await createSession(db, accountId);

    return jsonResponse(
      { ok: true, user: toPublicAccount(row) },
      201,
      {
        'Set-Cookie': [
          buildCookie(SESSION_COOKIE, sessionToken, {
            maxAge: SESSION_TTL_SEC,
            path: '/',
            secure: true,
            sameSite: 'None',
          }),
          clearCookie(DISCORD_PROOF_COOKIE, '/'),
        ],
      },
    );
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to create account.' },
      500,
    );
  }
};
