import {
  normalizeMinecraftUsername,
  validateDiscordId,
  type MinecraftEdition,
} from '../../../src/utils/authValidation';
import {
  DISCORD_PROOF_COOKIE,
  SESSION_COOKIE,
  SESSION_TTL_SEC,
  buildCookie,
  clearCookie,
  jsonResponse,
  verifyPassword,
  verifySameOriginMutation,
} from '../../_lib/auth';
import {
  cleanupExpired,
  createSession,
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

  let body: {
    mode?: 'password' | 'discord';
    edition?: string;
    username?: string;
    discordId?: string;
    password?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  try {
    const db = requireDb(env);
    await cleanupExpired(db);

    if (body.mode === 'discord') {
      const verified = await readDiscordProof(request, db, true);
      if (!verified) {
        return jsonResponse(
          { error: 'Discord verification expired. Click "Continue with Discord" again.' },
          401,
        );
      }
      const account = await db
        .prepare('SELECT * FROM accounts WHERE discord_id = ? LIMIT 1')
        .bind(verified.discordId)
        .first<AccountRow>();
      if (!account) {
        return jsonResponse(
          {
            error: `No player account is linked to Discord ${verified.discordUsername} yet. Switch to Create Account to link your Minecraft username.`,
            needsRegistration: true,
          },
          404,
          { 'Set-Cookie': clearCookie(DISCORD_PROOF_COOKIE, '/') },
        );
      }

      const nowIso = new Date().toISOString();
      const configuredAdminId = (env.ADMIN_DISCORD_ID || '').trim();
      const effectiveRole: 'admin' | 'member' =
        configuredAdminId && account.discord_id === configuredAdminId
          ? 'admin'
          : account.role;
      await db
        .prepare('UPDATE accounts SET last_login_at = ?, role = ? WHERE id = ?')
        .bind(nowIso, effectiveRole, account.id)
        .run();

      const sessionToken = await createSession(db, account.id);
      return jsonResponse(
        {
          ok: true,
          user: toPublicAccount({ ...account, role: effectiveRole, last_login_at: nowIso }),
        },
        200,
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
    }

    const edition: MinecraftEdition = body.edition === 'bedrock' ? 'bedrock' : 'java';
    const norm = normalizeMinecraftUsername(String(body.username || ''), edition);
    if (!norm.ok) return jsonResponse({ error: norm.error }, 400);

    const idCheck = validateDiscordId(String(body.discordId || ''));
    if (!idCheck.ok) return jsonResponse({ error: idCheck.error }, 400);

    const password = String(body.password || '');
    if (!password) return jsonResponse({ error: 'Enter your website password.' }, 400);

    const account = await db
      .prepare('SELECT * FROM accounts WHERE lookup_key = ? AND discord_id = ? LIMIT 1')
      .bind(norm.value.lookupKey, idCheck.id)
      .first<AccountRow>();
    if (!account) {
      return jsonResponse({ error: 'Invalid edition, username, Discord ID, or password.' }, 401);
    }

    const match = await verifyPassword(password, account.password_salt, account.password_hash);
    if (!match) {
      if (account.password_salt === 'discord_only') {
        return jsonResponse(
          { error: 'This account signs in with Discord. Click "Continue with Discord" instead.' },
          401,
        );
      }
      return jsonResponse({ error: 'Invalid edition, username, Discord ID, or password.' }, 401);
    }

    const nowIso = new Date().toISOString();
    const configuredAdminId = (env.ADMIN_DISCORD_ID || '').trim();
    const effectiveRole: 'admin' | 'member' =
      configuredAdminId && account.discord_id === configuredAdminId
        ? 'admin'
        : account.role;
    await db
      .prepare('UPDATE accounts SET last_login_at = ?, role = ? WHERE id = ?')
      .bind(nowIso, effectiveRole, account.id)
      .run();

    const sessionToken = await createSession(db, account.id);
    return jsonResponse(
      {
        ok: true,
        user: toPublicAccount({ ...account, role: effectiveRole, last_login_at: nowIso }),
      },
      200,
      {
        'Set-Cookie': buildCookie(SESSION_COOKIE, sessionToken, {
          maxAge: SESSION_TTL_SEC,
          path: '/',
          secure: true,
          sameSite: 'None',
        }),
      },
    );
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to sign in.' },
      500,
    );
  }
};
