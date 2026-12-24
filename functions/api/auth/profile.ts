import {
  matchKnownServerPlayer,
  normalizeMinecraftUsername,
  type MinecraftEdition,
} from '../../../src/utils/authValidation';
import { jsonResponse, verifySameOriginMutation } from '../../_lib/auth';
import {
  createAdminNotification,
  getSessionUser,
  isIgnLinked,
  listKnownPlayerNames,
  requireDb,
  sendAdminWebhookNotification,
  toPublicAccount,
} from '../../_lib/db';
import type { PagesHandler } from '../../_lib/types';

export const onRequestPost: PagesHandler = async ({ request, env, waitUntil }) => {
  if (!verifySameOriginMutation(request, env)) {
    return jsonResponse({ error: 'Cross-origin request rejected.' }, 403);
  }

  let body: { edition?: string; username?: string };
  try {
    body = (await request.json()) as { edition?: string; username?: string };
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const edition: MinecraftEdition = body.edition === 'bedrock' ? 'bedrock' : 'java';
  const norm = normalizeMinecraftUsername(String(body.username || ''), edition);
  if (!norm.ok) {
    return jsonResponse({ error: norm.error }, 400);
  }

  try {
    const db = requireDb(env);
    const user = await getSessionUser(request, db);
    if (!user) {
      return jsonResponse({ error: 'Please sign in first.' }, 401);
    }

    const [taken, knownPlayers] = await Promise.all([
      db
        .prepare('SELECT id FROM accounts WHERE lookup_key = ? AND id != ? LIMIT 1')
        .bind(norm.value.lookupKey, user.id)
        .first<{ id: string }>(),
      listKnownPlayerNames(db),
    ]);

    if (taken) {
      return jsonResponse(
        { error: `"${norm.value.inputName}" is already linked to another Discord account.` },
        409,
      );
    }

    const matchedServerName = knownPlayers.length
      ? matchKnownServerPlayer(norm.value, knownPlayers)
      : null;

    if (user.role !== 'admin' && knownPlayers.length > 0 && !matchedServerName) {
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

    const wasLinked = isIgnLinked(user);
    const oldName = wasLinked ? user.in_game_name : '';
    const newServerMatch = matchedServerName ?? norm.value.serverName;
    const isChanged =
      !wasLinked ||
      oldName !== norm.value.inputName ||
      user.edition !== edition;

    await db
      .prepare(
        'UPDATE accounts SET edition = ?, in_game_name = ?, server_match_name = ?, lookup_key = ? WHERE id = ?',
      )
      .bind(edition, norm.value.inputName, newServerMatch, norm.value.lookupKey, user.id)
      .run();

    const updatedRow = {
      ...user,
      edition,
      in_game_name: norm.value.inputName,
      server_match_name: newServerMatch,
      lookup_key: norm.value.lookupKey,
    };

    if (isChanged) {
      const actorName = user.discord_username || user.discord_id;
      const msg = wasLinked
        ? `${actorName} changed Minecraft username from "${oldName}" to "${norm.value.inputName}" (${edition.toUpperCase()}).`
        : `${actorName} linked Minecraft username "${norm.value.inputName}" (${edition.toUpperCase()}).`;

      await createAdminNotification(db, {
        kind: wasLinked ? 'username_change' : 'ign_linked',
        actorDiscordId: user.discord_id,
        actorDiscordName: actorName,
        oldValue: oldName,
        newValue: norm.value.inputName,
        source: 'web',
        message: msg,
      });

      const webhookPromise = sendAdminWebhookNotification(
        env,
        wasLinked ? 'Minecraft Username Changed' : 'Minecraft Account Linked',
        `**Discord:** ${actorName} (\`${user.discord_id}\`)\n${
          wasLinked
            ? `**From:** \`${oldName}\`\n**To:** \`${norm.value.inputName}\``
            : `**Username:** \`${norm.value.inputName}\``
        }\n**Edition:** ${edition === 'bedrock' ? 'Bedrock (Floodgate)' : 'Java'}\n**Source:** Website Profile`,
        wasLinked ? 0xf59e0b : 0x10b981,
      );
      waitUntil(webhookPromise);
    }

    return jsonResponse({ ok: true, user: toPublicAccount(updatedRow) });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to update Minecraft username.' },
      500,
    );
  }
};
