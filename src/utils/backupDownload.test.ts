import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { buildSnapshotDownloadUrl, checkSnapshotDownload } from './apiClient';
import { buildDemoSnapshotArchive, buildUstarTar } from './backupDownload';
import { createInitialDemoStore } from './demoSimulation';

function readAscii(buf: Uint8Array, start: number, len: number): string {
  const slice = buf.subarray(start, start + len);
  const zeroIdx = slice.indexOf(0);
  const end = zeroIdx === -1 ? slice.length : zeroIdx;
  return new TextDecoder().decode(slice.subarray(0, end));
}

test('buildSnapshotDownloadUrl encodes token and snapshot name cleanly', () => {
  const url = buildSnapshotDownloadUrl(
    'https://bridge-test.trycloudflare.com/',
    'tok+123=',
    'world_2026-12-13_21-15-00.tar.gz',
  );
  const parsed = new URL(url);
  assert.equal(parsed.origin, 'https://bridge-test.trycloudflare.com');
  assert.equal(parsed.pathname, '/api/snapshots/download');
  assert.equal(parsed.searchParams.get('k'), 'tok+123=');
  assert.equal(parsed.searchParams.get('name'), 'world_2026-12-13_21-15-00.tar.gz');
});

test('checkSnapshotDownload handles success, missing snapshot JSON, legacy 404 text, and 403', async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ ok: true, name: 'world_1.tar.gz', size_bytes: 12345 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const okRes = await checkSnapshotDownload('https://x.test', 'admin', 'world_1.tar.gz');
    assert.deepEqual(okRes, { ok: true, name: 'world_1.tar.gz', size_bytes: 12345 });

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ msg: 'Snapshot not found.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    await assert.rejects(
      () => checkSnapshotDownload('https://x.test', 'admin', 'missing.tar.gz'),
      /Snapshot not found\./,
    );

    globalThis.fetch = (async () =>
      new Response('Not found', {
        status: 404,
        headers: { 'Content-Type': 'text/plain' },
      })) as typeof fetch;

    await assert.rejects(
      () => checkSnapshotDownload('https://x.test', 'admin', 'world_1.tar.gz'),
      /UI_Minecraft_Server_Launcher\.ipynb/,
    );

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ msg: 'Read-only viewer token cannot access admin endpoints.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    await assert.rejects(
      () => checkSnapshotDownload('https://x.test', 'viewer', 'world_1.tar.gz'),
      /Unauthorized/,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('buildUstarTar and buildDemoSnapshotArchive produce valid extractable USTAR .tar.gz bytes', async () => {
  const payload = new TextEncoder().encode('hello world');
  const copy = new Uint8Array(new ArrayBuffer(payload.byteLength));
  copy.set(payload);

  const tar = buildUstarTar([{ path: 'world/hello.txt', content: copy, mtimeSec: 1700000000 }]);
  assert.equal(tar.length % 512, 0);
  assert.equal(readAscii(tar, 0, 100), 'world/hello.txt');
  assert.equal(readAscii(tar, 257, 6), 'ustar');
  assert.equal(parseInt(readAscii(tar, 124, 12), 8), payload.length);
  assert.equal(new TextDecoder().decode(tar.subarray(512, 512 + payload.length)), 'hello world');

  const store = createInitialDemoStore();
  const snapName = store.snapshots[0].name;
  const archive = await buildDemoSnapshotArchive(store, snapName);
  assert.equal(archive.filename, snapName);

  const rawBytes = new Uint8Array(await archive.blob.arrayBuffer());
  const decompressed = gunzipSync(rawBytes);
  assert.equal(readAscii(decompressed, 0, 100), 'world/README.txt');
  const readmeSize = parseInt(readAscii(decompressed, 124, 12), 8);
  const readmeText = new TextDecoder().decode(decompressed.subarray(512, 512 + readmeSize));
  assert.match(readmeText, new RegExp(snapName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));

  const secondHeaderOffset = 512 + Math.ceil(readmeSize / 512) * 512;
  assert.equal(readAscii(decompressed, secondHeaderOffset, 100), 'world/snapshot_info.json');
});
