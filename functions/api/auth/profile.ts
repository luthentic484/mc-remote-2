import {
  matchKnownServerPlayer,
  normalizeMinecraftUsername,
  type MinecraftEdition,
} from '../../../src/utils/authValidation';
import {
  jsonResponse,
  resolveNameChangePolicy,
  verifySameOriginMutation,
} from '../../_lib/auth';
import {
  createAdminNotification,
  getSessionUser,
  isIgnLinked,
  listKnownPlayerNames,
  requireDb,
  sendAdminWebhookNotification,
  toPublicAccount,
  upsertPendingNameRequest,
} from '../../_lib/db';
import type { PagesHandler } from '../../_lib/types';

export const onRequestPost: PagesHandler = async ({ request, env, waitUntil }) => {
  if (!verifySameOriginMutation(request, env)) {
    return jsonResponse({ error: 'Cross-origin request rejected.' }, 403);
  }

  let body: { edition?: string; username?: string; reason?: string };
  try {
    body = (await request.json()) as { edition?: string; username?: string; reason?: string };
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
    const user = await getSessionUser(request, db, env);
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

    if (!isChanged) {
      return jsonResponse({ ok: true, pendingApproval: false, user: toPublicAccount(user) });
    }

    const policy = resolveNameChangePolicy({
      isAdmin: user.role === 'admin',
      isLinked: wasLinked,
    });
    const actorName = user.discord_username || user.discord_id;

    // Already-linked non-admin members MUST wait for admin approval before changing IGN.
    if (policy === 'require_approval') {
      const pendingReq = await upsertPendingNameRequest(db, {
        account: user,
        newEdition: edition,
        newName: norm.value.inputName,
        lookupKey: norm.value.lookupKey,
        serverMatchName: newServerMatch,
        source: 'web',
        reason: typeof body.reason === 'string' ? body.reason : undefined,
      });

      await createAdminNotification(db, {
        kind: 'change_requested',
        actorDiscordId: user.discord_id,
        actorDiscordName: actorName,
        oldValue: oldName,
        newValue: norm.value.inputName,
        source: 'web',
        message: `${actorName} requested to change username from "${oldName}" to "${norm.value.inputName}" (${edition.toUpperCase()}). Approval required.`,
      });

      const webhookPromise = sendAdminWebhookNotification(
        env,
        'Approval Needed: Minecraft Username Change',
        `**Discord:** ${actorName} (\`${user.discord_id}\`)\n**From:** \`${oldName}\`\n**To:** \`${norm.value.inputName}\`\n**Edition:** ${edition === 'bedrock' ? 'Bedrock (Floodgate)' : 'Java'}\n**Request ID:** \`${pendingReq.id.slice(0, 8)}\`${
          pendingReq.reason ? `\n**Reason:** ${pendingReq.reason}` : ''
        }\n\nApprove or reject in your **Profile Menu** on the website or via \`/mcapprove\` in Discord.`,
        0xf59e0b,
      );
      waitUntil(webhookPromise);

      return jsonResponse(
        {
          ok: true,
          pendingApproval: true,
          request: pendingReq,
          user: toPublicAccount(user),
        },
        202,
      );
    }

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
      wasLinked ? 'Minecraft Username Changed (Admin)' : 'Minecraft Account Linked',
      `**Discord:** ${actorName} (\`${user.discord_id}\`)\n${
        wasLinked
          ? `**From:** \`${oldName}\`\n**To:** \`${norm.value.inputName}\``
          : `**Username:** \`${norm.value.inputName}\``
      }\n**Edition:** ${edition === 'bedrock' ? 'Bedrock (Floodgate)' : 'Java'}\n**Source:** Website Profile`,
      wasLinked ? 0xf59e0b : 0x10b981,
    );
    waitUntil(webhookPromise);

    return jsonResponse({ ok: true, pendingApproval: false, user: toPublicAccount(updatedRow) });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to update Minecraft username.' },
      500,
    );
  }
};

