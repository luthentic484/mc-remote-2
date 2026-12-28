import { jsonResponse, verifySameOriginMutation } from '../../_lib/auth';
import {
  getSessionUser,
  listAdminNotifications,
  markAdminNotificationsRead,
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
    if (user.role !== 'admin') {
      return jsonResponse({ error: 'Admin role required.' }, 403);
    }
    const { notifications, unreadCount } = await listAdminNotifications(db, 25);
    return jsonResponse({ ok: true, notifications, unreadCount });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to load notifications.' },
      500,
    );
  }
};

export const onRequestPost: PagesHandler = async ({ request, env }) => {
  if (!verifySameOriginMutation(request, env)) {
    return jsonResponse({ error: 'Cross-origin request rejected.' }, 403);
  }
  try {
    const db = requireDb(env);
    const user = await getSessionUser(request, db, env);
    if (!user) {
      return jsonResponse({ error: 'Authentication required.' }, 401);
    }
    if (user.role !== 'admin') {
      return jsonResponse({ error: 'Admin role required.' }, 403);
    }
    let body: { ids?: string[] } = {};
    try {
      body = (await request.json()) as { ids?: string[] };
    } catch {
      body = {};
    }
    await markAdminNotificationsRead(db, body.ids);
    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to update notifications.' },
      500,
    );
  }
};
