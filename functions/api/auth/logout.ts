import {
  SESSION_COOKIE_NAME,
  isAllowedOrigin,
  isHttpsRequest,
  serializeCookie,
  type PagesContext,
} from '../../_utils/discordAuth';

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env } = context;

  if (!isAllowedOrigin(request, env)) {
    return Response.json(
      { error: 'Forbidden origin' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const secure = isHttpsRequest(request, env);
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  headers.append(
    'Set-Cookie',
    serializeCookie(SESSION_COOKIE_NAME, '', {
      path: '/',
      maxAge: 0,
      secure,
      sameSite: 'Lax',
    }),
  );

  return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
}
