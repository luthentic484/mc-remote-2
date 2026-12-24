import {
  matchKnownServerPlayer,
  normalizeMinecraftUsername,
  validateDiscordId,
  type MinecraftEdition,
} from '../../../src/utils/authValidation';
import {
  DISCORD_ONLY_HASH,
  DISCORD_ONLY_SALT,
  constantTimeEqual,
  jsonResponse,
  resolveNameChangePolicy,
} from '../../_lib/auth';
import {
  createAdminNotification,
  isIgnLinked,
  listKnownPlayerNames,
  requireDb,
  sendAdminWebhookNotification,
  upsertPendingNameRequest,
  type AccountRow,
} from '../../_lib/db';
import type { PagesHandler } from '../../_lib/types';

export const onRequestPost: PagesHandler = async ({ request, env, waitUntil }) => {
  const configuredSecret = (env.BOT_SYNC_SECRET || '').trim();
  if (!configuredSecret) {
    return jsonResponse(
      { error: 'BOT_SYNC_SECRET is not configured on Cloudflare Worker yet.' },
      503,
    );
  }

  const authHeader = request.headers.get('Authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!bearer || !constantTimeEqual(bearer, configuredSecret)) {
    return jsonResponse({ error: 'Unauthorized bot sync token.' }, 401);
  }

  let body: {
    discordId?: string;
    discordUsername?: string;
    username?: string;
    edition?: string;
    reason?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const idCheck = validateDiscordId(String(body.discordId || ''));
  if (!idCheck.ok) {
    return jsonResponse({ error: idCheck.error }, 400);
  }

  const edition: MinecraftEdition = body.edition === 'bedrock' ? 'bedrock' : 'java';
  const norm = normalizeMinecraftUsername(String(body.username || ''), edition);
  if (!norm.ok) {
    return jsonResponse({ error: norm.error }, 400);
  }

  try {
    const db = requireDb(env);
    const existing = await db
      .prepare('SELECT * FROM accounts WHERE discord_id = ? LIMIT 1')
      .bind(idCheck.id)
      .first<AccountRow>();

    const [taken, knownPlayers] = await Promise.all([
      db
        .prepare('SELECT id FROM accounts WHERE lookup_key = ? AND discord_id != ? LIMIT 1')
        .bind(norm.value.lookupKey, idCheck.id)
        .first<{ id: string }>(),
      listKnownPlayerNames(db),
    ]);

    if (taken) {
      return jsonResponse(
        { error: `"${norm.value.inputName}" is already linked to another Discord account.` },
        409,
      );
    }

    const configuredAdminId = (env.ADMIN_DISCORD_ID || '').trim();
    const isAdmin = existing
      ? existing.role === 'admin' || (Boolean(configuredAdminId) && idCheck.id === configuredAdminId)
      : Boolean(configuredAdminId && idCheck.id === configuredAdminId);

    const matchedServerName = knownPlayers.length
      ? matchKnownServerPlayer(norm.value, knownPlayers)
      : null;

    if (!isAdmin && knownPlayers.length > 0 && !matchedServerName) {
      return jsonResponse(
        {
          error:
            edition === 'bedrock'
              ? `No Bedrock player matching "${norm.value.serverName}" has joined the server yet.`
              : `No Java player matching "${norm.value.serverName}" has joined the server yet.`,
        },
        403,
      );
    }

    const nowIso = new Date().toISOString();
    const actorName = String(body.discordUsername || existing?.discord_username || idCheck.id)
      .trim()
      .slice(0, 80);
    const newServerMatch = matchedServerName ?? norm.value.serverName;

    const wasLinked = existing ? isIgnLinked(existing) : false;
    const oldName = existing && wasLinked ? existing.in_game_name : '';

    if (existing && wasLinked && oldName === norm.value.inputName && existing.edition === edition) {
      return jsonResponse({
        ok: true,
        pendingApproval: false,
        changed: false,
        oldUsername: oldName,
        newUsername: norm.value.inputName,
        edition,
        discordId: idCheck.id,
      });
    }

    const policy = resolveNameChangePolicy({
      isAdmin,
      isLinked: wasLinked,
    });

    if (existing && policy === 'require_approval') {
      const pendingReq = await upsertPendingNameRequest(db, {
        account: { ...existing, discord_username: actorName },
        newEdition: edition,
        newName: norm.value.inputName,
        lookupKey: norm.value.lookupKey,
        serverMatchName: newServerMatch,
        source: 'discord_bot',
        reason: typeof body.reason === 'string' ? body.reason : undefined,
      });

      await createAdminNotification(db, {
        kind: 'change_requested',
        actorDiscordId: idCheck.id,
        actorDiscordName: actorName,
        oldValue: oldName,
        newValue: norm.value.inputName,
        source: 'discord_bot',
        message: `${actorName} requested to change username from "${oldName}" to "${norm.value.inputName}" (${edition.toUpperCase()}) via Discord Bot. Approval required.`,
      });

      const webhookPromise = sendAdminWebhookNotification(
        env,
        'Approval Needed: Minecraft Username Change',
        `**Discord:** ${actorName} (\`${idCheck.id}\`)\n**From:** \`${oldName}\`\n**To:** \`${norm.value.inputName}\`\n**Edition:** ${edition === 'bedrock' ? 'Bedrock (Floodgate)' : 'Java'}\n**Source:** \`/mcname\` Discord Bot Command\n**Request ID:** \`${pendingReq.id.slice(0, 8)}\`${
          pendingReq.reason ? `\n**Reason:** ${pendingReq.reason}` : ''
        }\n\nApprove or reject in your **Profile Menu** on the website or via \`/mcapprove\` in Discord.`,
        0xf59e0b,
      );
      waitUntil(webhookPromise);

      return jsonResponse(
        {
          ok: true,
          pendingApproval: true,
          requestId: pendingReq.id,
          oldUsername: oldName,
          newUsername: norm.value.inputName,
          edition,
          discordId: idCheck.id,
        },
        202,
      );
    }

    if (existing) {
      await db
        .prepare(
          'UPDATE accounts SET edition = ?, in_game_name = ?, server_match_name = ?, lookup_key = ?, discord_username = ? WHERE id = ?',
        )
        .bind(edition, norm.value.inputName, newServerMatch, norm.value.lookupKey, actorName, existing.id)
        .run();
    } else {
      await db
        .prepare(
          `INSERT INTO accounts
           (id, edition, in_game_name, server_match_name, lookup_key, discord_id, discord_username, discord_avatar, role, password_salt, password_hash, created_at, last_login_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?)`,
        )
        .bind(
          crypto.randomUUID(),
          edition,
          norm.value.inputName,
          newServerMatch,
          norm.value.lookupKey,
          idCheck.id,
          actorName,
          isAdmin ? 'admin' : 'member',
          DISCORD_ONLY_SALT,
          DISCORD_ONLY_HASH,
          nowIso,
          nowIso,
        )
        .run();
    }

    const message = wasLinked
      ? `${actorName} changed Minecraft username from "${oldName}" to "${norm.value.inputName}" (${edition.toUpperCase()}) via Discord Bot.`
      : `${actorName} linked Minecraft username "${norm.value.inputName}" (${edition.toUpperCase()}) via Discord Bot.`;

    await createAdminNotification(db, {
      kind: wasLinked ? 'username_change' : 'ign_linked',
      actorDiscordId: idCheck.id,
      actorDiscordName: actorName,
      oldValue: oldName,
      newValue: norm.value.inputName,
      source: 'discord_bot',
      message,
    });

    const webhookPromise = sendAdminWebhookNotification(
      env,
      wasLinked ? 'Minecraft Username Changed (Admin)' : 'Minecraft Account Linked (Discord Bot)',
      `**Discord:** ${actorName} (\`${idCheck.id}\`)\n${
        wasLinked
          ? `**From:** \`${oldName}\`\n**To:** \`${norm.value.inputName}\``
          : `**Username:** \`${norm.value.inputName}\``
      }\n**Edition:** ${edition === 'bedrock' ? 'Bedrock (Floodgate)' : 'Java'}\n**Source:** \`/mcname\` Discord Bot Command`,
      wasLinked ? 0xf59e0b : 0x10b981,
    );
    waitUntil(webhookPromise);

    return jsonResponse({
      ok: true,
      pendingApproval: false,
      changed: wasLinked,
      oldUsername: oldName || null,
      newUsername: norm.value.inputName,
      edition,
      discordId: idCheck.id,
    });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to update linked username.' },
      500,
    );
  }
};

