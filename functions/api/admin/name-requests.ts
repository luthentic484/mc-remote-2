import { jsonResponse, verifySameOriginMutation } from '../../_lib/auth';
import {
  decideNameChangeRequest,
  getSessionUser,
  requireDb,
  sendAdminWebhookNotification,
} from '../../_lib/db';
import type { PagesHandler } from '../../_lib/types';

export const onRequestPost: PagesHandler = async ({ request, env, waitUntil }) => {
  if (!verifySameOriginMutation(request, env)) {
    return jsonResponse({ error: 'Cross-origin request rejected.' }, 403);
  }

  let body: { id?: string; decision?: string; note?: string };
  try {
    body = (await request.json()) as { id?: string; decision?: string; note?: string };
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const requestId = String(body.id || '').trim();
  const decision = body.decision === 'approve' ? 'approve' : body.decision === 'reject' ? 'reject' : null;
  if (!requestId || !decision) {
    return jsonResponse({ error: 'Provide a request id and decision (approve or reject).' }, 400);
  }

  try {
    const db = requireDb(env);
    const user = await getSessionUser(request, db, env);
    if (!user) {
      return jsonResponse({ error: 'Authentication required.' }, 401);
    }
    if (user.role !== 'admin') {
      return jsonResponse({ error: 'Admin permission required to approve username changes.' }, 403);
    }

    const reviewerName = user.discord_username || user.in_game_name || user.discord_id;
    const result = await decideNameChangeRequest(db, {
      requestId,
      decision,
      reviewerDiscordId: user.discord_id,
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
        ? 'Username Change Approved'
        : 'Username Change Rejected',
      `**Player:** ${req.discordName} (\`${req.discordId}\`)\n**Change:** \`${req.oldName}\` → \`${req.newName}\` (${req.newEdition.toUpperCase()})\n**Reviewed by:** ${reviewerName}${
        req.reviewerNote ? `\n**Note:** ${req.reviewerNote}` : ''
      }`,
      decision === 'approve' ? 0x10b981 : 0xef4444,
    );
    waitUntil(webhookPromise);

    return jsonResponse({ ok: true, request: req });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to process approval request.' },
      500,
    );
  }
};
