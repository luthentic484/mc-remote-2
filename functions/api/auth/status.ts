import {
  getConfiguredAdminDiscordIds,
  isDiscordOAuthConfigured,
  jsonResponse,
} from '../../_lib/auth';
import {
  getSessionUser,
  readBridgeConnection,
  readDiscordProof,
  requireDb,
  toPublicAccount,
} from '../../_lib/db';
import type { PagesHandler } from '../../_lib/types';

export const onRequestGet: PagesHandler = async ({ request, env }) => {
  const discordConfigured = isDiscordOAuthConfigured(env);
  const d1Configured = Boolean(env.DB);
  const staticBridgeConfigured = Boolean(
    (env.BRIDGE_API_URL && env.BRIDGE_API_TOKEN) || env.BRIDGE_GIST_ID,
  );

  if (!d1Configured) {
    return jsonResponse({
      backend: 'cloudflare',
      d1Configured: false,
      discordConfigured,
      bridgeConfigured: staticBridgeConfigured,
      authenticated: false,
      user: null,
      pendingDiscord: null,
      accountsCount: 0,
    });
  }

  try {
    const db = requireDb(env);
    const [userRow, pendingDiscord, accRow, dynamicBridge] = await Promise.all([
      getSessionUser(request, db, env),
      readDiscordProof(request, db, false),
      db.prepare('SELECT COUNT(*) AS cnt FROM accounts').first<{ cnt: number }>(),
      readBridgeConnection(db),
    ]);

    return jsonResponse({
      backend: 'cloudflare',
      d1Configured: true,
      discordConfigured,
      bridgeConfigured: staticBridgeConfigured || Boolean(dynamicBridge),
      botSyncConfigured:
        userRow?.role === 'admin' ? Boolean((env.BOT_SYNC_SECRET || '').trim()) : undefined,
      adminIdsCount:
        userRow?.role === 'admin' ? getConfiguredAdminDiscordIds(env).size : undefined,
      authenticated: Boolean(userRow),
      user: userRow ? toPublicAccount(userRow) : null,
      pendingDiscord,
      accountsCount: Number(accRow?.cnt ?? 0),
    });
  } catch (err) {
    return jsonResponse(
      {
        backend: 'cloudflare',
        d1Configured,
        discordConfigured,
        bridgeConfigured: staticBridgeConfigured,
        authenticated: false,
        user: null,
        pendingDiscord: null,
        accountsCount: 0,
        error: err instanceof Error ? err.message : 'Auth status error.',
      },
      500,
    );
  }
};
