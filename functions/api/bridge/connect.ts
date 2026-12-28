import { jsonResponse } from '../../_lib/auth';
import { getSessionUser, readBridgeConnection, requireDb } from '../../_lib/db';
import type { PagesHandler } from '../../_lib/types';

/**
 * Returns role-scoped live bridge metadata for authenticated users so Gist IDs,
 * temporary trycloudflare.com tunnel URLs, and tokens stay configured server-side.
 * Viewers NEVER receive the admin token.
 */
export const onRequestGet: PagesHandler = async ({ request, env }) => {
  try {
    const db = requireDb(env);
    const user = await getSessionUser(request, db, env);
    if (!user) {
      return jsonResponse({ error: 'Authentication required.' }, 401);
    }

    // 1. Prefer live auto-synced Colab Cloudflare tunnel pushed to /api/bot/sync-bridge
    const dynamicBridge = await readBridgeConnection(db);
    if (dynamicBridge) {
      if (user.role === 'admin' && dynamicBridge.adminToken) {
        return jsonResponse({
          configured: true,
          mode: 'direct',
          source: 'colab_auto',
          apiUrl: dynamicBridge.apiUrl,
          token: dynamicBridge.adminToken,
          role: 'admin',
          updatedAt: dynamicBridge.updatedAt,
        });
      }
      if (dynamicBridge.viewerToken) {
        return jsonResponse({
          configured: true,
          mode: 'direct',
          source: 'colab_auto',
          apiUrl: dynamicBridge.apiUrl,
          token: dynamicBridge.viewerToken,
          role: 'viewer',
          updatedAt: dynamicBridge.updatedAt,
        });
      }
    }

    // 2. Fallback to static Cloudflare environment variables
    const apiUrl = (env.BRIDGE_API_URL || '').trim().replace(/\/+$/, '');
    const adminToken = (env.BRIDGE_API_TOKEN || '').trim();
    const viewerToken = (env.BRIDGE_VIEWER_TOKEN || '').trim();
    const gistId = (env.BRIDGE_GIST_ID || '').trim();

    if (apiUrl && user.role === 'admin' && adminToken) {
      return jsonResponse({
        configured: true,
        mode: 'direct',
        source: 'env',
        apiUrl,
        token: adminToken,
        role: 'admin',
      });
    }

    if (apiUrl && viewerToken) {
      return jsonResponse({
        configured: true,
        mode: 'direct',
        source: 'env',
        apiUrl,
        token: viewerToken,
        role: 'viewer',
      });
    }

    if (gistId && user.role === 'admin') {
      return jsonResponse({
        configured: true,
        mode: 'gist',
        source: 'env',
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

