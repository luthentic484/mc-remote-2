import { jsonResponse } from '../../_lib/auth';
import { getSessionUser, requireDb } from '../../_lib/db';
import type { PagesHandler } from '../../_lib/types';

/**
 * Returns non-master-secret bridge connection metadata for authenticated users so
 * Gist IDs, tunnel URLs, and tokens stay configured server-side in Cloudflare.
 */
export const onRequestGet: PagesHandler = async ({ request, env }) => {
  try {
    const db = requireDb(env);
    const user = await getSessionUser(request, db);
    if (!user) {
      return jsonResponse({ error: 'Authentication required.' }, 401);
    }

    const apiUrl = (env.BRIDGE_API_URL || '').trim().replace(/\/+$/, '');
    const adminToken = (env.BRIDGE_API_TOKEN || '').trim();
    const viewerToken = (env.BRIDGE_VIEWER_TOKEN || '').trim();
    const gistId = (env.BRIDGE_GIST_ID || '').trim();

    if (apiUrl && user.role === 'admin' && adminToken) {
      return jsonResponse({
        configured: true,
        mode: 'direct',
        apiUrl,
        token: adminToken,
        role: 'admin',
      });
    }

    if (apiUrl && viewerToken) {
      return jsonResponse({
        configured: true,
        mode: 'direct',
        apiUrl,
        token: viewerToken,
        role: 'viewer',
      });
    }

    if (gistId && user.role === 'admin') {
      return jsonResponse({
        configured: true,
        mode: 'gist',
        gistId,
        requiresPin: true,
        role: 'admin',
      });
    }

    return jsonResponse({ configured: false });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to load bridge connection.' },
      500,
    );
  }
};
