import assert from 'node:assert/strict';
import test from 'node:test';
import {
  handleDiscordInteraction,
  onRequestPost,
  verifyDiscordSignature,
} from '../../functions/api/discord/interactions';
import { getRateLimitPolicy } from '../../functions/_lib/rateLimit';
import type { CloudflareEnv } from '../../functions/_lib/types';

function bufToHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function generateEd25519Pair() {
  const kp = (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, [
    'sign',
    'verify',
  ])) as CryptoKeyPair;
  const pubRaw = await crypto.subtle.exportKey('raw', kp.publicKey);
  return {
    publicKeyHex: bufToHex(pubRaw),
    privateKey: kp.privateKey,
  };
}

async function signBody(privateKey: CryptoKey, timestamp: string, rawBody: string) {
  const data = new TextEncoder().encode(`${timestamp}${rawBody}`);
  const sig = await crypto.subtle.sign({ name: 'Ed25519' }, privateKey, data);
  return bufToHex(sig);
}

const baseEnv: CloudflareEnv = {
  APP_URL: 'https://panel.example.com',
  ADMIN_DISCORD_ID: '123456789012345678',
};

test('verifyDiscordSignature accepts valid Ed25519 signatures and rejects tampering/stale timestamps', async () => {
  const { publicKeyHex, privateKey } = await generateEd25519Pair();
  const body = JSON.stringify({ type: 1 });
  const nowSec = Math.floor(Date.now() / 1000);
  const ts = String(nowSec);
  const sig = await signBody(privateKey, ts, body);

  assert.equal(
    await verifyDiscordSignature({
      publicKeyHex,
      signatureHex: sig,
      timestamp: ts,
      rawBody: body,
      nowMs: nowSec * 1000,
    }),
    true,
  );

  // Tampered body fails
  assert.equal(
    await verifyDiscordSignature({
      publicKeyHex,
      signatureHex: sig,
      timestamp: ts,
      rawBody: JSON.stringify({ type: 2 }),
      nowMs: nowSec * 1000,
    }),
    false,
  );

  // Stale timestamp (> 5 min skew) fails
  assert.equal(
    await verifyDiscordSignature({
      publicKeyHex,
      signatureHex: sig,
      timestamp: ts,
      rawBody: body,
      nowMs: (nowSec + 400) * 1000,
    }),
    false,
  );

  // Malformed hex fails
  assert.equal(
    await verifyDiscordSignature({
      publicKeyHex: 'not-hex',
      signatureHex: sig,
      timestamp: ts,
      rawBody: body,
    }),
    false,
  );
});

test('onRequestPost returns 503 without DISCORD_PUBLIC_KEY, 401 on bad sig, and PONG on signed PING', async () => {
  const unconfigured = await onRequestPost({
    request: new Request('https://panel.example.com/api/discord/interactions', {
      method: 'POST',
      body: JSON.stringify({ type: 1 }),
    }),
    env: {},
    params: {},
    next: async () => new Response('ok'),
    waitUntil: () => {},
  });
  assert.equal(unconfigured.status, 503);

  const { publicKeyHex, privateKey } = await generateEd25519Pair();
  const body = JSON.stringify({ type: 1 });
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = await signBody(privateKey, ts, body);

  const badSig = await onRequestPost({
    request: new Request('https://panel.example.com/api/discord/interactions', {
      method: 'POST',
      headers: {
        'X-Signature-Ed25519': '00'.repeat(64),
        'X-Signature-Timestamp': ts,
      },
      body,
    }),
    env: { DISCORD_PUBLIC_KEY: publicKeyHex },
    params: {},
    next: async () => new Response('ok'),
    waitUntil: () => {},
  });
  assert.equal(badSig.status, 401);

  const okPing = await onRequestPost({
    request: new Request('https://panel.example.com/api/discord/interactions', {
      method: 'POST',
      headers: {
        'X-Signature-Ed25519': sig,
        'X-Signature-Timestamp': ts,
      },
      body,
    }),
    env: { DISCORD_PUBLIC_KEY: publicKeyHex },
    params: {},
    next: async () => new Response('ok'),
    waitUntil: () => {},
  });
  assert.equal(okPing.status, 200);
  assert.deepEqual(await okPing.json(), { type: 1 });
});

test('24/7 commands (/links, /help, /status, /players) respond cleanly with embeds', async () => {
  for (const name of ['links', 'help', 'status', 'players']) {
    const res = (await handleDiscordInteraction(
      { type: 2, data: { name }, user: { id: '999999999999999999', username: 'Friend' } },
      baseEnv,
      'https://fallback.example.com',
    )) as { type: number; data: { embeds: Array<{ title: string; fields?: Array<{ value: string }> }> } };
    assert.equal(res.type, 4);
    assert.equal(res.data.embeds.length, 1);
    assert.ok(res.data.embeds[0].title.length > 0);
  }
});

test('all live-server commands return friendly offline fail-safe messages and enforce admin gating', async () => {
  const adminCommands = ['server', 'console', 'cmd', 'say', 'moderate', 'ledger', 'backups', 'config', 'mods', 'chatarchive'];
  for (const name of adminCommands) {
    // Non-admin gets Admin Only ephemeral message
    const denied = (await handleDiscordInteraction(
      { type: 2, data: { name }, user: { id: '999999999999999999', username: 'Friend' } },
      baseEnv,
      'https://panel.example.com',
    )) as { type: number; data: { flags?: number; embeds: Array<{ title: string }> } };
    assert.equal(denied.type, 4);
    assert.equal(denied.data.flags, 64);
    assert.equal(denied.data.embeds[0].title, 'Admin Only');

    // Admin gets Server Instance Offline fail-safe message (never timeout)
    const offline = (await handleDiscordInteraction(
      { type: 2, data: { name }, user: { id: '123456789012345678', username: 'Owner' } },
      baseEnv,
      'https://panel.example.com',
    )) as { type: number; data: { flags?: number; embeds: Array<{ title: string; description?: string }> } };
    assert.equal(offline.type, 4);
    assert.equal(offline.data.flags, 64);
    assert.equal(offline.data.embeds[0].title, 'Server Instance Offline');
    assert.ok(offline.data.embeds[0].description?.includes(`/${name}`));
  }

  for (const name of ['player', 'map', 'panel', 'futurecmd']) {
    const res = (await handleDiscordInteraction(
      { type: 2, data: { name }, user: { id: '999999999999999999', username: 'Friend' } },
      baseEnv,
      'https://panel.example.com',
    )) as { type: number; data: { embeds: Array<{ title: string }> } };
    assert.equal(res.type, 4);
    assert.equal(res.data.embeds[0].title, 'Server Instance Offline');
  }
});

test('stale buttons, modals, and autocomplete respond immediately', async () => {
  const btn = (await handleDiscordInteraction(
    { type: 3, data: { custom_id: 'old_refresh_btn' } },
    baseEnv,
    'https://panel.example.com',
  )) as { type: number; data: { flags?: number; embeds: Array<{ title: string }> } };
  assert.equal(btn.type, 4);
  assert.equal(btn.data.flags, 64);
  assert.equal(btn.data.embeds[0].title, 'Server Instance Offline');

  const ac = (await handleDiscordInteraction(
    { type: 4, data: { name: 'player', options: [{ name: 'player', focused: true, value: 'lu' }] } },
    baseEnv,
    'https://panel.example.com',
  )) as { type: number; data: { choices: unknown[] } };
  assert.equal(ac.type, 8);
  assert.deepEqual(ac.data.choices, []);
});

test('rate-limit policy grants headroom for Discord shared IPs', () => {
  const discordPolicy = getRateLimitPolicy('/api/discord/interactions', 'POST');
  assert.ok(discordPolicy && discordPolicy.maxRequests >= 100);
  const botPolicy = getRateLimitPolicy('/api/bot/sync-bridge', 'POST');
  assert.ok(botPolicy && botPolicy.maxRequests >= 60);
});
