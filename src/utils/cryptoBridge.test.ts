import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeGistId,
  parseDirectHash,
  encryptGistEnvelope,
  decryptGistEnvelope,
  normalizeApiUrl,
} from './cryptoBridge';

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
