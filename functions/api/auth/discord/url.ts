import { normalizeMinecraftUsername, type MinecraftEdition } from '../../../../src/utils/authValidation';
import {
  OAUTH_NONCE_COOKIE,
  OAUTH_STATE_TTL_SEC,
  buildCookie,
  getDiscordCallbackUrl,
  isDiscordOAuthConfigured,
  jsonResponse,
} from '../../../_lib/auth';
import {
  cleanupExpired,
  createOAuthPendingState,
  requireDb,
  type PendingSignupProfile,
} from '../../../_lib/db';
import type { PagesHandler } from '../../../_lib/types';

export const onRequestGet: PagesHandler = async ({ request, env }) => {
  if (!isDiscordOAuthConfigured(env)) {
    return jsonResponse(
      { error: 'Discord OAuth is not configured yet. Add DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET in Cloudflare Variables and Secrets.' },
      503,
    );
  }
  try {
    const db = requireDb(env);
    await cleanupExpired(db);

    // Optional edition + Minecraft username submitted on Create Account before clicking Authorize
    const reqUrl = new URL(request.url);
    const rawEdition = reqUrl.searchParams.get('edition');
    const rawUsername = (reqUrl.searchParams.get('username') || '').trim();
    let pendingProfile: PendingSignupProfile | null = null;
    if (rawUsername) {
      const edition: MinecraftEdition = rawEdition === 'bedrock' ? 'bedrock' : 'java';
      const norm = normalizeMinecraftUsername(rawUsername, edition);
      if (!norm.ok) {
        return jsonResponse({ error: norm.error }, 400);
      }
      pendingProfile = { edition, username: norm.value.inputName };
    }

    const { state, nonce } = await createOAuthPendingState(db, pendingProfile);
    const redirectUri = getDiscordCallbackUrl(request, env);

    const authorizeUrl = new URL('https://discord.com/oauth2/authorize');
    authorizeUrl.searchParams.set('client_id', (env.DISCORD_CLIENT_ID || '').trim());
    authorizeUrl.searchParams.set('redirect_uri', redirectUri);
    authorizeUrl.searchParams.set('response_type', 'code');
    authorizeUrl.searchParams.set('scope', 'identify');
    authorizeUrl.searchParams.set('state', state);
    authorizeUrl.searchParams.set('prompt', 'consent');

    const nonceCookie = buildCookie(OAUTH_NONCE_COOKIE, nonce, {
      maxAge: OAUTH_STATE_TTL_SEC,
      path: '/',
      secure: true,
      sameSite: 'None',
    });

    return jsonResponse(
      { url: authorizeUrl.toString(), redirectUri },
      200,
      { 'Set-Cookie': nonceCookie },
    );
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to start Discord verification.' },
      500,
    );
  }
};
