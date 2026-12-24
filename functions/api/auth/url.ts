import {
  STATE_COOKIE_NAME,
  STATE_TTL_MS,
  createSignedStateCookie,
  getRedirectUri,
  isDiscordConfigured,
  isHttpsRequest,
  serializeCookie,
  type PagesContext,
} from '../../_utils/discordAuth';

const DISCORD_AUTHORIZE_URL = 'https://discord.com/oauth2/authorize';
const DISCORD_SCOPE = 'identify';

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { request, env } = context;

  if (!isDiscordConfigured(env)) {
    return Response.json(
      {
        error:
          'Discord OAuth is not configured yet. Add DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET in Cloudflare Pages Environment Variables.',
        notConfigured: true,
      },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const created = await createSignedStateCookie(env);
  if (!created) {
    return Response.json(
      { error: 'Unable to initialize Discord sign-in.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const params = new URLSearchParams({
    client_id: env.DISCORD_CLIENT_ID!.trim(),
    redirect_uri: getRedirectUri(request, env),
    response_type: 'code',
    scope: DISCORD_SCOPE,
    state: created.state,
    prompt: 'consent',
  });

  const secure = isHttpsRequest(request, env);
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  headers.append(
    'Set-Cookie',
    serializeCookie(STATE_COOKIE_NAME, created.cookieValue, {
      path: '/auth/callback',
      maxAge: Math.floor(STATE_TTL_MS / 1000),
      secure,
      sameSite: 'Lax',
    }),
  );

  return new Response(
    JSON.stringify({ url: `${DISCORD_AUTHORIZE_URL}?${params.toString()}` }),
    { status: 200, headers },
  );
}
