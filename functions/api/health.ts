import { isDiscordOAuthConfigured, jsonResponse } from '../_lib/auth';
import type { PagesHandler } from '../_lib/types';

export const onRequestGet: PagesHandler = async ({ env }) => {
  return jsonResponse({
    ok: true,
    backend: 'cloudflare',
    d1Configured: Boolean(env.DB),
    discordConfigured: isDiscordOAuthConfigured(env),
    bridgeConfigured: Boolean(
      (env.BRIDGE_API_URL && env.BRIDGE_API_TOKEN) || env.BRIDGE_GIST_ID,
    ),
  });
};
