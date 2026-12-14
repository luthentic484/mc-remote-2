import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeGistId,
  parseDirectHash,
  encryptGistEnvelope,
  decryptGistEnvelope,
  fetchGistAndDecrypt,
  normalizeApiUrl,
} from './cryptoBridge';
import { createInitialDemoStore } from './demoSimulation';
import type { CachedServerSnapshot } from './offlineSnapshotCache';

test('sanitizeGistId strips full URLs, #file fragments, query strings, and trailing slashes', () => {
  assert.equal(sanitizeGistId('a1b2c3d4e5f6'), 'a1b2c3d4e5f6');
  assert.equal(
    sanitizeGistId('https://gist.github.com/luthentic484/a1b2c3d4e5f6/'),
    'a1b2c3d4e5f6',
  );
  assert.equal(
    sanitizeGistId('https://gist.github.com/luthentic484/a1b2c3d4e5f6#file-mc_endpoint-json'),
    'a1b2c3d4e5f6',
  );
  assert.equal(sanitizeGistId('  a1b2c3d4e5f6?foo=bar  '), 'a1b2c3d4e5f6');
  assert.equal(sanitizeGistId('   '), '');
});

test('normalizeApiUrl strips trailing slashes', () => {
  assert.equal(normalizeApiUrl('https://demo.trycloudflare.com/// '), 'https://demo.trycloudflare.com');
});

test('parseDirectHash extracts apiUrl and token cleanly', () => {
  const parsed = parseDirectHash('#api=https%3A%2F%2Ffoo.trycloudflare.com%2F&k=secret_123');
  assert.deepEqual(parsed, {
    apiUrl: 'https://foo.trycloudflare.com',
    token: 'secret_123',
  });
  assert.equal(parseDirectHash('#other=123'), null);
  assert.equal(parseDirectHash('#api=javascript:alert(1)&k=abc'), null);
});

test('PBKDF2 + AES-GCM roundtrip encrypts and decrypts endpoint payload', async () => {
  const payload = {
    url: 'https://tunnel-demo.trycloudflare.com/',
    k: 'tok_987654321',
    ts: 1765650000,
  };
  const envelope = await encryptGistEnvelope(payload, '2630-pin');
  const decrypted = await decryptGistEnvelope(envelope, '2630-pin');
  assert.equal(decrypted.url, 'https://tunnel-demo.trycloudflare.com');
  assert.equal(decrypted.k, 'tok_987654321');
  assert.equal(decrypted.ts, 1765650000);

  await assert.rejects(
    () => decryptGistEnvelope(envelope, 'wrong-pin'),
    /Incorrect Master PIN/,
  );
});

test('fetchGistAndDecrypt decodes mc_endpoint.json + mc_snapshot.json and supports snapshot-only fallback', async () => {
  const demo = createInitialDemoStore();
  const snapPayload: CachedServerSnapshot = {
    recordedAt: '2026-12-15T00:00:00.000Z',
    apiUrl: 'https://saved-tunnel.trycloudflare.com',
    state: demo.state,
  };
  const epEnv = await encryptGistEnvelope(
    { url: 'https://saved-tunnel.trycloudflare.com', k: 'tok_abc', ts: 1765700000 },
    'pin-99',
  );
  const snapEnv = await encryptGistEnvelope(snapPayload as unknown as { url: string; k: string; ts: number }, 'pin-99');

  const origFetch = globalThis.fetch;
  try {
    let mode: 'both' | 'snapshotOnly' = 'both';
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          files:
            mode === 'both'
              ? {
                  'mc_endpoint.json': { content: epEnv },
                  'mc_snapshot.json': { content: snapEnv },
                }
              : {
                  'mc_snapshot.json': { content: snapEnv },
                },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    const both = await fetchGistAndDecrypt('abc123def456', 'pin-99');
    assert.equal(both.endpoint.url, 'https://saved-tunnel.trycloudflare.com');
    assert.equal(both.snapshot?.recordedAt, '2026-12-15T00:00:00.000Z');
    assert.equal(both.snapshot?.state.status, 'ONLINE');

    mode = 'snapshotOnly';
    const snapOnly = await fetchGistAndDecrypt('abc123def456', 'pin-99');
    assert.equal(snapOnly.endpoint.url, 'offline://cached');
    assert.equal(snapOnly.snapshot?.state.players.length, demo.state.players.length);
  } finally {
    globalThis.fetch = origFetch;
  }
});
