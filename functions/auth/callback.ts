import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  STATE_COOKIE_NAME,
  buildDiscordAvatarUrl,
  createSignedSessionCookie,
  getRedirectUri,
  isDiscordConfigured,
  isHttpsRequest,
  parseCookies,
  renderOAuthCallbackHtml,
  serializeCookie,
  verifySignedStateCookie,
  type PagesContext,
} from '../_utils/discordAuth';

const DISCORD_TOKEN_URL = 'https://discord.com/api/oauth2/token';
const DISCORD_ME_URL = 'https://discord.com/api/users/@me';

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  const url = new URL(request.url);
  const error = url.searchParams.get('error');
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookies = parseCookies(request.headers.get('Cookie'));
  const secure = isHttpsRequest(request, env);

  const clearStateCookie = serializeCookie(STATE_COOKIE_NAME, '', {
    path: '/auth/callback',
    maxAge: 0,
    secure,
    sameSite: 'Lax',
  });

  const baseHeaders = () => {
    const h = new Headers({
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    h.append('Set-Cookie', clearStateCookie);
    return h;
  };

  if (error || !code || !(await verifySignedStateCookie(env, state, cookies[STATE_COOKIE_NAME]))) {
    const msg =
      error === 'access_denied'
        ? 'Discord sign-in was cancelled.'
        : error || 'Invalid or expired sign-in state. Please try again.';
    return new Response(renderOAuthCallbackHtml(false, msg), {
      status: 400,
      headers: baseHeaders(),
    });
  }

  if (!isDiscordConfigured(env)) {
    return new Response(
      renderOAuthCallbackHtml(false, 'Discord OAuth is not configured on the server.'),
      { status: 500, headers: baseHeaders() },
    );
  }

  try {
    const tokenResp = await fetch(DISCORD_TOKEN_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: env.DISCORD_CLIENT_ID!.trim(),
        client_secret: env.DISCORD_CLIENT_SECRET!.trim(),
        code,
        redirect_uri: getRedirectUri(request, env),
      }),
      signal: AbortSignal.timeout(10_000),
    });

    const tokenData = (await tokenResp.json().catch(() => null)) as {
      access_token?: string;
      error?: string;
      error_description?: string;
    } | null;

    if (!tokenResp.ok || !tokenData?.access_token) {
      throw new Error(tokenData?.error_description || tokenData?.error || 'Token exchange failed');
    }

    const meResp = await fetch(DISCORD_ME_URL, {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(10_000),
    });

    const meData = (await meResp.json().catch(() => null)) as {
      id?: string;
      username?: string;
      global_name?: string | null;
      avatar?: string | null;
    } | null;

    if (!meResp.ok || !meData?.id || !meData?.username || !/^\d{17,20}$/.test(meData.id)) {
      throw new Error('Could not retrieve Discord profile');
    }

    const user = {
      id: meData.id,
      username: meData.username,
      globalName: typeof meData.global_name === 'string' ? meData.global_name : null,
      avatarUrl: buildDiscordAvatarUrl(meData.id, meData.avatar),
    };

    const sessionCookieVal = await createSignedSessionCookie(env, user);
    if (!sessionCookieVal) {
      throw new Error('Could not create session cookie');
    }

    const headers = baseHeaders();
    headers.append(
      'Set-Cookie',
      serializeCookie(SESSION_COOKIE_NAME, sessionCookieVal, {
        path: '/',
        maxAge: Math.floor(SESSION_TTL_MS / 1000),
        secure,
        sameSite: 'Lax',
      }),
    );

    return new Response(renderOAuthCallbackHtml(true), {
      status: 200,
      headers,
    });
  } catch (err) {
    console.error('Discord OAuth callback error:', err);
    return new Response(
      renderOAuthCallbackHtml(false, 'Unable to complete Discord sign-in.'),
      { status: 500, headers: baseHeaders() },
    );
  }
}
