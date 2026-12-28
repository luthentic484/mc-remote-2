import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DISCORD_ONLY_HASH,
  DISCORD_ONLY_SALT,
  buildCookie,
  clearCookie,
  constantTimeEqual,
  getConfiguredAdminDiscordIds,
  getDiscordCallbackUrl,
  hashPassword,
  isAdminDiscordId,
  isDiscordOAuthConfigured,
  isDiscordOnlyAccount,
  isValidBridgeTunnelUrl,
  isValidDiscordWebhookUrl,
  oauthPopupHtmlResponse,
  parseAdminDiscordIds,
  parseCookies,
  resolveNameChangePolicy,
  verifyPassword,
  verifySameOriginMutation,
} from '../../functions/_lib/auth.ts';
import {
  createFixedWindowLimiter,
  getPublicCacheTtlSeconds,
  getRateLimitPolicy,
} from '../../functions/_lib/rateLimit.ts';
import {
  buildServerSummarySignature,
  classifyAuthBackendResponse,
} from './cloudAuthClient.ts';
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

test('assigns Cloudflare rate-limit policies and excludes OPTIONS preflight', () => {
  assert.equal(getRateLimitPolicy('/api/public/server-info', 'OPTIONS'), null);
  assert.deepEqual(getRateLimitPolicy('/api/public/server-info', 'GET'), {
    bucket: 'public',
    maxRequests: 60,
    windowMs: 60_000,
  });
  assert.equal(getRateLimitPolicy('/api/auth/status', 'GET')?.bucket, 'auth_status');
  assert.equal(getRateLimitPolicy('/api/bot/bridge', 'POST')?.bucket, 'bot');
  assert.equal(getRateLimitPolicy('/api/admin/sync-server', 'POST')?.bucket, 'admin');
  assert.equal(getRateLimitPolicy('/api/auth/discord/url', 'GET')?.bucket, 'auth_flow');
  assert.equal(getRateLimitPolicy('/api/bridge/status', 'GET')?.bucket, 'bridge');
  assert.equal(getRateLimitPolicy('/assets/app.js', 'GET'), null);
});

test('enforces public edge-cache TTL only for safe GET endpoints', () => {
  assert.equal(getPublicCacheTtlSeconds('/api/public/server-info', 'GET'), 30);
  assert.equal(getPublicCacheTtlSeconds('/api/health', 'GET'), 15);
  assert.equal(getPublicCacheTtlSeconds('/api/public/server-info', 'POST'), null);
  assert.equal(getPublicCacheTtlSeconds('/api/auth/status', 'GET'), null);
  assert.equal(getPublicCacheTtlSeconds('/api/admin/sync-server', 'GET'), null);
});

test('fixed-window rate limiter blocks bursts, returns Retry-After, and resets cleanly', () => {
  const limiter = createFixedWindowLimiter(5);
  const t0 = 1_000_000;
  assert.deepEqual(limiter.check('1.2.3.4:bot', 2, 60_000, t0), {
    allowed: true,
    remaining: 1,
    retryAfterSec: 0,
  });
  assert.deepEqual(limiter.check('1.2.3.4:bot', 2, 60_000, t0 + 1_000), {
    allowed: true,
    remaining: 0,
    retryAfterSec: 0,
  });
  const blocked = limiter.check('1.2.3.4:bot', 2, 60_000, t0 + 5_000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.equal(blocked.retryAfterSec, 55);

  const afterReset = limiter.check('1.2.3.4:bot', 2, 60_000, t0 + 60_001);
  assert.equal(afterReset.allowed, true);
  assert.equal(afterReset.remaining, 1);

  // Stale pruning keeps map bounded when entries exceed maxEntries
  for (let i = 0; i < 8; i += 1) {
    limiter.check(`ip-${i}:public`, 10, 60_000, t0 + 120_000);
  }
  assert.ok(limiter.size() <= 5);
});

test('buildServerSummarySignature ignores player order and detects meaningful changes', () => {
  const sigA = buildServerSummarySignature(
    { status: 'ONLINE', online: 2, max: 10, tps: 19.96, players: ['Luth', '.Nav_desu'] },
    ['Luth', '.Nav_desu', 'Alex'],
  );
  const sigB = buildServerSummarySignature(
    { status: 'ONLINE', online: 2, max: 10, tps: 19.98, players: ['.Nav_desu', 'Luth'] },
    ['Alex', 'Luth', '.Nav_desu'],
  );
  const sigC = buildServerSummarySignature(
    { status: 'ONLINE', online: 3, max: 10, tps: 19.98, players: ['.Nav_desu', 'Luth', 'Alex'] },
    ['Alex', 'Luth', '.Nav_desu'],
  );
  assert.equal(sigA, sigB);
  assert.notEqual(sigA, sigC);
});

test('supports multiple full-permission admin Discord IDs with strict snowflake validation', () => {
  const idA = '111111111111111111';
  const idB = '222222222222222222';
  const idC = '333333333333333333';
  const idD = '555555555555555555';
  const outsider = '444444444444444444';

  const parsed = parseAdminDiscordIds(` ${idA},  ${idB};not-a-snowflake  12345  `, idC);
  assert.deepEqual([...parsed].sort(), [idA, idB, idC]);

  const messyParsed = parseAdminDiscordIds(
    `"\u200B${idA}, ${idB}"`,
    `['${idC}']`,
    `<@${idD}>|abc${idA}def`,
  );
  assert.deepEqual([...messyParsed].sort(), [idA, idB, idC, idD]);

  const env = {
    ADMIN_DISCORD_ID: `"${idA}, ${idB}"`,
    ADMIN_DISCORD_IDS: idC,
    DISCORD_ALLOWED_USER_IDS: `<@${idD}>`,
  };
  assert.equal(getConfiguredAdminDiscordIds(env).size, 4);
  assert.equal(isAdminDiscordId(idA, env), true);
  assert.equal(isAdminDiscordId(idB, env), true);
  assert.equal(isAdminDiscordId(` ${idC} `, env), true);
  assert.equal(isAdminDiscordId(idD, env), true);
  assert.equal(isAdminDiscordId(outsider, env), false);
  assert.equal(isAdminDiscordId('', env), false);
  assert.equal(isAdminDiscordId(undefined, {}), false);
  assert.equal(isAdminDiscordId('12345', { ADMIN_DISCORD_ID: '12345' }), false);
});




