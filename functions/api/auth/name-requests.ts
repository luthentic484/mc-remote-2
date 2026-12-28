import { jsonResponse, verifySameOriginMutation } from '../../_lib/auth';
import {
  cancelPendingNameRequestForAccount,
  getLatestNameRequestForAccount,
  getSessionUser,
  listPendingNameRequests,
  requireDb,
} from '../../_lib/db';
import type { PagesHandler } from '../../_lib/types';

export const onRequestGet: PagesHandler = async ({ request, env }) => {
  try {
    const db = requireDb(env);
    const user = await getSessionUser(request, db, env);
    if (!user) {
      return jsonResponse({ error: 'Authentication required.' }, 401);
    }

    const mine = await getLatestNameRequestForAccount(db, user.id);
    const pendingRequests = user.role === 'admin' ? await listPendingNameRequests(db, 25) : [];

    return jsonResponse({
      ok: true,
      myPendingRequest: mine.pending,
      myLatestRequest: mine.latest,
      pendingRequests,
    });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to load name change requests.' },
      500,
    );
  }
};

export const onRequestPost: PagesHandler = async ({ request, env }) => {
  if (!verifySameOriginMutation(request, env)) {
    return jsonResponse({ error: 'Cross-origin request rejected.' }, 403);
  }

  let body: { action?: string; id?: string } = {};
  try {
    body = (await request.json()) as { action?: string; id?: string };
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  if (body.action !== 'cancel') {
    return jsonResponse({ error: 'Unsupported action.' }, 400);
  }

  try {
    const db = requireDb(env);
    const user = await getSessionUser(request, db, env);
    if (!user) {
      return jsonResponse({ error: 'Authentication required.' }, 401);
    }

    const cancelled = await cancelPendingNameRequestForAccount(
      db,
      user.id,
      typeof body.id === 'string' ? body.id.trim() : undefined,
    );
    if (!cancelled) {
      return jsonResponse({ error: 'No pending request found to cancel.' }, 404);
    }
    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to cancel request.' },
      500,
    );
  }
};
