import { validateDiscordId } from '../../../src/utils/authValidation';
import { constantTimeEqual, jsonResponse } from '../../_lib/auth';
import {
  decideNameChangeRequest,
  listPendingNameRequests,
  requireDb,
  sendAdminWebhookNotification,
  type AccountRow,
} from '../../_lib/db';
import type { PagesHandler } from '../../_lib/types';

/**
 * Allows an admin to list, approve, or reject pending Minecraft username change requests
 * straight from the Discord bot (/mcapprove) using the shared BOT_SYNC_SECRET.
 */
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
    adminDiscordId?: string;
    adminDiscordName?: string;
    action?: 'list' | 'approve' | 'reject';
    requestId?: string;
    note?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const idCheck = validateDiscordId(String(body.adminDiscordId || ''));
  if (!idCheck.ok) {
    return jsonResponse({ error: idCheck.error }, 400);
  }

  try {
    const db = requireDb(env);
    const configuredAdminId = (env.ADMIN_DISCORD_ID || '').trim();
    const caller = await db
      .prepare('SELECT id, role, discord_username FROM accounts WHERE discord_id = ? LIMIT 1')
      .bind(idCheck.id)
      .first<Pick<AccountRow, 'id' | 'role' | 'discord_username'>>();

    const isAdmin =
      (Boolean(configuredAdminId) && idCheck.id === configuredAdminId) ||
      caller?.role === 'admin';
    if (!isAdmin) {
      return jsonResponse({ error: 'Only an admin can review username change requests.' }, 403);
    }

    if (body.action === 'list') {
      const pending = await listPendingNameRequests(db, 10);
      return jsonResponse({ ok: true, pendingRequests: pending });
    }

    const decision =
      body.action === 'approve' ? 'approve' : body.action === 'reject' ? 'reject' : null;
    if (!decision) {
      return jsonResponse({ error: 'Action must be list, approve, or reject.' }, 400);
    }

    let requestId = String(body.requestId || '').trim();
    if (!requestId) {
      return jsonResponse({ error: 'Provide the request ID to approve or reject.' }, 400);
    }

    // Allow short 8-char prefix matching so Discord slash commands stay easy to type.
    if (requestId.length < 36) {
      const pending = await listPendingNameRequests(db, 50);
      const matches = pending.filter((r) => r.id.toLowerCase().startsWith(requestId.toLowerCase()));
      if (matches.length === 0) {
        return jsonResponse({ error: `No pending request starts with "${requestId}".` }, 404);
      }
      if (matches.length > 1) {
        return jsonResponse({ error: `Multiple requests match "${requestId}". Use more characters.` }, 409);
      }
      requestId = matches[0].id;
    }

    const reviewerName = String(body.adminDiscordName || caller?.discord_username || idCheck.id)
      .trim()
      .slice(0, 80);

    const result = await decideNameChangeRequest(db, {
      requestId,
      decision,
      reviewerDiscordId: idCheck.id,
      reviewerName,
      reviewerNote: typeof body.note === 'string' ? body.note : undefined,
    });
    if (!result.ok) {
      return jsonResponse({ error: result.error }, result.status);
    }

    const req = result.request;
    const webhookPromise = sendAdminWebhookNotification(
      env,
      decision === 'approve'
        ? 'Username Change Approved (Discord)'
        : 'Username Change Rejected (Discord)',
      `**Player:** ${req.discordName} (\`${req.discordId}\`)\n**Change:** \`${req.oldName}\` → \`${req.newName}\` (${req.newEdition.toUpperCase()})\n**Reviewed by:** ${reviewerName}${
        req.reviewerNote ? `\n**Note:** ${req.reviewerNote}` : ''
      }`,
      decision === 'approve' ? 0x10b981 : 0xef4444,
    );
    waitUntil(webhookPromise);

    return jsonResponse({ ok: true, request: req });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to review username request.' },
      500,
    );
  }
};
