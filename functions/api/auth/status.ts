import {
  SESSION_COOKIE_NAME,
  isDiscordConfigured,
  parseCookies,
  readSignedSessionCookie,
  type PagesContext,
} from '../../_utils/discordAuth';

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  const cookies = parseCookies(request.headers.get('Cookie'));
  const user = await readSignedSessionCookie(env, cookies[SESSION_COOKIE_NAME]);

  return Response.json(
    {
      connected: Boolean(user),
      configured: isDiscordConfigured(env),
      user,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
