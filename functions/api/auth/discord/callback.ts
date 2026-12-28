import {
  matchKnownServerPlayer,
  normalizeMinecraftUsername,
} from '../../../../src/utils/authValidation';
import {
  DISCORD_ONLY_HASH,
  DISCORD_ONLY_SALT,
  DISCORD_PROOF_COOKIE,
  OAUTH_NONCE_COOKIE,
  SESSION_COOKIE,
  SESSION_TTL_SEC,
  buildCookie,
  clearCookie,
  getConfiguredAdminDiscordIds,
  getDiscordCallbackUrl,
  isDiscordOAuthConfigured,
  oauthPopupHtmlResponse,
  parseCookies,
} from '../../../_lib/auth';
import {
  consumeOAuthPendingState,
  createSession,
  listKnownPlayerNames,
  requireDb,
  type AccountRow,
} from '../../../_lib/db';
import type { PagesHandler } from '../../../_lib/types';

export const onRequestGet: PagesHandler = async ({ request, env }) => {
  const clearNonce = clearCookie(OAUTH_NONCE_COOKIE, '/');
  const clearProof = clearCookie(DISCORD_PROOF_COOKIE, '/');
  if (!isDiscordOAuthConfigured(env)) {
    return oauthPopupHtmlResponse(
      { type: 'OAUTH_AUTH_ERROR', message: 'Discord OAuth secrets are not configured on Cloudflare.' },
      500,
      [clearNonce],
    );
  }

  const reqUrl = new URL(request.url);
  const oauthErr = reqUrl.searchParams.get('error');
  if (oauthErr) {
    return oauthPopupHtmlResponse(
      { type: 'OAUTH_AUTH_ERROR', message: 'Discord verification was cancelled or denied.' },
      400,
      [clearNonce],
    );
  }

  const code = reqUrl.searchParams.get('code') || '';
  const state = reqUrl.searchParams.get('state') || '';
  if (!code || !state) {
    return oauthPopupHtmlResponse(
      { type: 'OAUTH_AUTH_ERROR', message: 'Missing Discord authorization code or state.' },
      400,
      [clearNonce],
    );
  }

  try {
    const db = requireDb(env);
    const cookies = parseCookies(request.headers.get('Cookie'));
    const consumed = await consumeOAuthPendingState(db, state, cookies[OAUTH_NONCE_COOKIE]);
    if (!consumed.ok) {
      return oauthPopupHtmlResponse(
        { type: 'OAUTH_AUTH_ERROR', message: 'Verification session expired or mismatched. Please try again.' },
        400,
        [clearNonce],
      );
    }

    const redirectUri = getDiscordCallbackUrl(request, env);
    const form = new URLSearchParams({
      client_id: (env.DISCORD_CLIENT_ID || '').trim(),
      client_secret: (env.DISCORD_CLIENT_SECRET || '').trim(),
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
    });

    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
    if (!tokenRes.ok) {
      return oauthPopupHtmlResponse(
        {
          type: 'OAUTH_AUTH_ERROR',
          message: `Discord token exchange failed (HTTP ${tokenRes.status}). Check your redirect URI in Discord Developer Portal.`,
        },
        400,
        [clearNonce],
      );
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return oauthPopupHtmlResponse(
        { type: 'OAUTH_AUTH_ERROR', message: 'Discord did not return a valid access token.' },
        400,
        [clearNonce],
      );
    }

    const meRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!meRes.ok) {
      return oauthPopupHtmlResponse(
        { type: 'OAUTH_AUTH_ERROR', message: 'Could not read your Discord profile.' },
        400,
        [clearNonce],
      );
    }

    const me = (await meRes.json()) as {
      id?: string;
      username?: string;
      global_name?: string | null;
      avatar?: string | null;
    };
    if (!me.id || !/^\d{17,20}$/.test(me.id)) {
      return oauthPopupHtmlResponse(
        { type: 'OAUTH_AUTH_ERROR', message: 'Discord returned an invalid user ID.' },
        400,
        [clearNonce],
      );
    }

    const discordDisplayName = (me.global_name || me.username || me.id).trim().slice(0, 80);
    const discordAvatar = me.avatar
      ? `https://cdn.discordapp.com/avatars/${me.id}/${me.avatar}.png?size=128`
      : null;
    const nowIso = new Date().toISOString();
    const configuredAdminIds = getConfiguredAdminDiscordIds(env);

    // Check if this Discord user already has an account -> log them straight in!
    const existing = await db
      .prepare('SELECT * FROM accounts WHERE discord_id = ? LIMIT 1')
      .bind(me.id)
      .first<AccountRow>();

    let accountId: string;
    if (existing) {
      const effectiveRole: 'admin' | 'member' = configuredAdminIds.has(existing.discord_id)
        ? 'admin'
        : existing.role;
      await db
        .prepare(
          'UPDATE accounts SET discord_username = ?, discord_avatar = ?, role = ?, last_login_at = ? WHERE id = ?',
        )
        .bind(discordDisplayName, discordAvatar, effectiveRole, nowIso, existing.id)
        .run();
      accountId = existing.id;
    } else {
      const [countRow, knownPlayers] = await Promise.all([
        db.prepare('SELECT COUNT(*) AS cnt FROM accounts').first<{ cnt: number }>(),
        listKnownPlayerNames(db),
      ]);
      const isAdmin =
        configuredAdminIds.size > 0
          ? configuredAdminIds.has(me.id)
          : Number(countRow?.cnt ?? 0) === 0;

      // Try to link the Minecraft username they entered before clicking Authorize
      let edition: 'java' | 'bedrock' = 'java';
      let inGameName = '';
      let serverMatchName = '';
      let lookupKey = `unlinked:${me.id}`;

      if (consumed.pendingProfile) {
        const norm = normalizeMinecraftUsername(
          consumed.pendingProfile.username,
          consumed.pendingProfile.edition,
        );
        if (norm.ok) {
          const taken = await db
            .prepare('SELECT id FROM accounts WHERE lookup_key = ? LIMIT 1')
            .bind(norm.value.lookupKey)
            .first<{ id: string }>();
          const matchedServerName = knownPlayers.length
            ? matchKnownServerPlayer(norm.value, knownPlayers)
            : null;
          const allowedByRoster = isAdmin || knownPlayers.length === 0 || Boolean(matchedServerName);
          if (!taken && allowedByRoster) {
            edition = consumed.pendingProfile.edition;
            inGameName = norm.value.inputName;
            serverMatchName = matchedServerName ?? norm.value.serverName;
            lookupKey = norm.value.lookupKey;
          }
        }
      }

      accountId = crypto.randomUUID();
      await db
        .prepare(
          `INSERT INTO accounts
           (id, edition, in_game_name, server_match_name, lookup_key, discord_id, discord_username, discord_avatar, role, password_salt, password_hash, created_at, last_login_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          accountId,
          edition,
          inGameName,
          serverMatchName,
          lookupKey,
          me.id,
          discordDisplayName,
          discordAvatar,
          isAdmin ? 'admin' : 'member',
          DISCORD_ONLY_SALT,
          DISCORD_ONLY_HASH,
          nowIso,
          nowIso,
        )
        .run();
    }

    const sessionToken = await createSession(db, accountId);
    const sessionCookie = buildCookie(SESSION_COOKIE, sessionToken, {
      maxAge: SESSION_TTL_SEC,
      path: '/',
      secure: true,
      sameSite: 'None',
    });

    return oauthPopupHtmlResponse({ type: 'OAUTH_AUTH_SUCCESS' }, 200, [
      clearNonce,
      clearProof,
      sessionCookie,
    ]);
  } catch (err) {
    return oauthPopupHtmlResponse(
      {
        type: 'OAUTH_AUTH_ERROR',
        message: err instanceof Error ? err.message : 'Unexpected Discord verification error.',
      },
      500,
      [clearNonce],
    );
  }
};
