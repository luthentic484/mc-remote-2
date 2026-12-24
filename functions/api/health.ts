import { isDiscordOAuthConfigured, jsonResponse } from '../_lib/auth';
import { readBridgeConnection } from '../_lib/db';
import type { PagesHandler } from '../_lib/types';

export const onRequestGet: PagesHandler = async ({ env }) => {
  let dynamicBridge = false;
  if (env.DB) {
    try {
      dynamicBridge = Boolean(await readBridgeConnection(env.DB));
    } catch {
      dynamicBridge = false;
    }
  }
  return jsonResponse({
    ok: true,
    backend: 'cloudflare',
    d1Configured: Boolean(env.DB),
    discordConfigured: isDiscordOAuthConfigured(env),
    bridgeConfigured: Boolean(
      dynamicBridge || (env.BRIDGE_API_URL && env.BRIDGE_API_TOKEN) || env.BRIDGE_GIST_ID,
    ),
  });
};

