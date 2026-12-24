import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DISCORD_ONLY_HASH,
  DISCORD_ONLY_SALT,
  buildCookie,
  clearCookie,
  constantTimeEqual,
  getDiscordCallbackUrl,
  hashPassword,
  isDiscordOAuthConfigured,
  isDiscordOnlyAccount,
  isValidBridgeTunnelUrl,
  isValidDiscordWebhookUrl,
  oauthPopupHtmlResponse,
  parseCookies,
  resolveNameChangePolicy,
  verifyPassword,
  verifySameOriginMutation,
} from '../../functions/_lib/auth.ts';
import { classifyAuthBackendResponse } from './cloudAuthClient.ts';
import { getVisibleNavItems } from './navConfig.ts';
import { getAdjacentTab } from './swipeGestures.ts';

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

test('handles Discord-only sentinel accounts safely without allowing password login', async () => {
  assert.equal(isDiscordOnlyAccount(DISCORD_ONLY_SALT, DISCORD_ONLY_HASH), true);
  assert.equal(isDiscordOnlyAccount('normal-salt', 'normal-hash'), false);
  assert.equal(await verifyPassword('anything123', DISCORD_ONLY_SALT, DISCORD_ONLY_HASH), false);
});

test('validates Discord webhook URLs strictly against official Discord hosts', () => {
  assert.equal(
    isValidDiscordWebhookUrl('https://discord.com/api/webhooks/123456/abcdef'),
    true,
  );
  assert.equal(
    isValidDiscordWebhookUrl('https://ptb.discord.com/api/webhooks/123456/abcdef'),
    true,
  );
  assert.equal(
    isValidDiscordWebhookUrl('http://discord.com/api/webhooks/123456/abcdef'),
    false,
  );
  assert.equal(
    isValidDiscordWebhookUrl('https://evil.example.com/api/webhooks/123456/abcdef'),
    false,
  );
  assert.equal(isValidDiscordWebhookUrl('https://discord.com/channels/123/456'), false);
});

test('hides admin-only tabs from viewers in navigation and swipe order', () => {
  const viewerIds = getVisibleNavItems('viewer').map((t) => t.id);
  const adminIds = getVisibleNavItems('admin').map((t) => t.id);
  assert.equal(viewerIds.includes('backups'), false);
  assert.equal(adminIds.includes('backups'), true);
  assert.equal(getAdjacentTab('server', 'next', viewerIds), null);
  assert.equal(getAdjacentTab('server', 'next', adminIds), 'backups');
});

test('validates Colab Cloudflare temporary tunnel URLs strictly', () => {
  assert.equal(isValidBridgeTunnelUrl('https://cool-breeze-123.trycloudflare.com'), true);
  assert.equal(isValidBridgeTunnelUrl('https://panel.example.org/'), true);
  assert.equal(isValidBridgeTunnelUrl('http://cool-breeze-123.trycloudflare.com'), false);
  assert.equal(isValidBridgeTunnelUrl('https://proxy.colab.dev'), false);
  assert.equal(isValidBridgeTunnelUrl('https://localhost:3000'), false);
  assert.equal(isValidBridgeTunnelUrl('https://127.0.0.1:8080'), false);
  assert.equal(isValidBridgeTunnelUrl('https://169.254.169.254/latest'), false);
  assert.equal(isValidBridgeTunnelUrl('https://192.168.1.10'), false);
  assert.equal(isValidBridgeTunnelUrl('https://10.0.0.5'), false);
  assert.equal(isValidBridgeTunnelUrl('https://user:pass@example.com'), false);
  assert.equal(isValidBridgeTunnelUrl('https://[::1]:8080'), false);
});

test('enforces admin approval policy for already-linked members', () => {
  assert.equal(resolveNameChangePolicy({ isAdmin: false, isLinked: false }), 'direct_link');
  assert.equal(resolveNameChangePolicy({ isAdmin: true, isLinked: false }), 'direct_link');
  assert.equal(resolveNameChangePolicy({ isAdmin: true, isLinked: true }), 'direct_admin');
  assert.equal(resolveNameChangePolicy({ isAdmin: false, isLinked: true }), 'require_approval');
});

test('classifies /api/auth/status HTTP 429 and 5xx separately from static hosting', () => {
  assert.deepEqual(
    classifyAuthBackendResponse({
      status: 429,
      contentType: 'text/html; charset=utf-8',
      retryAfter: '30',
    }),
    { kind: 'rate_limited', httpStatus: 429, retryAfter: '30' },
  );
  assert.deepEqual(
    classifyAuthBackendResponse({
      status: 429,
      contentType: 'text/html',
    }),
    { kind: 'rate_limited', httpStatus: 429 },
  );
  assert.deepEqual(
    classifyAuthBackendResponse({
      status: 502,
      contentType: 'text/html',
    }),
    { kind: 'server_error', httpStatus: 502, contentType: 'text/html' },
  );
  assert.deepEqual(
    classifyAuthBackendResponse({
      status: 200,
      contentType: 'text/html',
    }),
    { kind: 'static_no_api', httpStatus: 200, contentType: 'text/html' },
  );
  const cloudSample = {
    backend: 'cloudflare',
    d1Configured: true,
    discordConfigured: true,
    bridgeConfigured: false,
    authenticated: false,
    user: null,
    pendingDiscord: null,
    accountsCount: 0,
  };
  assert.deepEqual(
    classifyAuthBackendResponse({
      status: 200,
      contentType: 'application/json',
      data: cloudSample,
    }),
    { kind: 'cloudflare', status: cloudSample },
  );
  assert.deepEqual(
    classifyAuthBackendResponse({
      status: 200,
      contentType: 'application/json',
      data: { connected: false, configured: true, user: null },
    }),
    { kind: 'express', connected: false, configured: true, user: null },
  );
});


