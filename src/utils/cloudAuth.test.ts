import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCookie,
  clearCookie,
  constantTimeEqual,
  getDiscordCallbackUrl,
  hashPassword,
  isDiscordOAuthConfigured,
  oauthPopupHtmlResponse,
  parseCookies,
  verifyPassword,
  verifySameOriginMutation,
} from '../../functions/_lib/auth.ts';

test('hashes and verifies passwords with unique random salts', async () => {
  const first = await hashPassword('StrongPass!2026');
  const second = await hashPassword('StrongPass!2026');
  assert.notEqual(first.salt, second.salt);
  assert.notEqual(first.hash, second.hash);
  assert.equal(await verifyPassword('StrongPass!2026', first.salt, first.hash), true);
  assert.equal(await verifyPassword('WrongPass!2026', first.salt, first.hash), false);
});

test('constantTimeEqual compares strings accurately', () => {
  assert.equal(constantTimeEqual('abcdef', 'abcdef'), true);
  assert.equal(constantTimeEqual('abcdef', 'abcdeg'), false);
  assert.equal(constantTimeEqual('abc', 'abcd'), false);
});

test('parses, builds, and clears HttpOnly Secure SameSite=None cookies', () => {
  const built = buildCookie('mc_session', 'abc123', { maxAge: 600, path: '/' });
  assert.match(built, /mc_session=abc123/);
  assert.match(built, /HttpOnly/);
  assert.match(built, /Secure/);
  assert.match(built, /SameSite=None/);
  assert.equal(built.includes('Partitioned'), false);

  const cleared = clearCookie('mc_session', '/');
  assert.match(cleared, /Max-Age=0/);

  const parsed = parseCookies('foo=bar; mc_session=tok%201; empty=');
  assert.equal(parsed.foo, 'bar');
  assert.equal(parsed.mc_session, 'tok 1');
});

test('builds Discord redirect URI from APP_URL or request origin', () => {
  const req = new Request('https://mcremote2.aminecraftserver.pages.dev/api/auth/discord/url');
  assert.equal(
    getDiscordCallbackUrl(req, {}),
    'https://mcremote2.aminecraftserver.pages.dev/api/auth/discord/callback',
  );
  assert.equal(
    getDiscordCallbackUrl(req, { APP_URL: 'https://custom.example.com/' }),
    'https://custom.example.com/api/auth/discord/callback',
  );
  assert.equal(isDiscordOAuthConfigured({ DISCORD_CLIENT_ID: '123' }), false);
  assert.equal(
    isDiscordOAuthConfigured({ DISCORD_CLIENT_ID: '123', DISCORD_CLIENT_SECRET: 'sec' }),
    true,
  );
});

test('verifySameOriginMutation rejects missing or foreign origins', () => {
  const okReq = new Request('https://mcremote2.aminecraftserver.pages.dev/api/auth/logout', {
    method: 'POST',
    headers: { Origin: 'https://mcremote2.aminecraftserver.pages.dev' },
  });
  const badReq = new Request('https://mcremote2.aminecraftserver.pages.dev/api/auth/logout', {
    method: 'POST',
    headers: { Origin: 'https://evil.example.com' },
  });
  const missingReq = new Request('https://mcremote2.aminecraftserver.pages.dev/api/auth/logout', {
    method: 'POST',
  });
  assert.equal(verifySameOriginMutation(okReq, {}), true);
  assert.equal(verifySameOriginMutation(badReq, {}), false);
  assert.equal(verifySameOriginMutation(missingReq, {}), false);
});

test('oauthPopupHtmlResponse escapes HTML safely and posts same-origin message', async () => {
  const res = oauthPopupHtmlResponse(
    { type: 'OAUTH_AUTH_ERROR', message: '<script>alert(1)</script>' },
    400,
  );
  assert.equal(res.status, 400);
  const html = await res.text();
  assert.equal(html.includes('<script>alert(1)</script>'), false);
  assert.equal(html.includes('window.opener.postMessage'), true);
  assert.equal(html.includes('window.location.origin'), true);
});
