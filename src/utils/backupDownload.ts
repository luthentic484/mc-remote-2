import type { DemoStore } from './demoSimulation';
import { formatIstDateTime } from './istTime';

export interface TarEntryInput {
  path: string;
  content: Uint8Array<ArrayBuffer>;
  mtimeSec?: number;
}

const encoder = new TextEncoder();

function writeAscii(target: Uint8Array, offset: number, length: number, value: string): void {
  const encoded = encoder.encode(value);
  const count = Math.min(length, encoded.length);
  for (let i = 0; i < count; i++) {
    target[offset + i] = encoded[i];
  }
}

function writeOctal(target: Uint8Array, offset: number, width: number, value: number): void {
  const digitsWidth = width - 1;
  const oct = Math.max(0, Math.floor(value)).toString(8).padStart(digitsWidth, '0').slice(-digitsWidth);
  writeAscii(target, offset, digitsWidth, oct);
  target[offset + digitsWidth] = 0;
}

/**
 * Builds a standards-compliant POSIX USTAR archive from in-memory entries.
 */
export function buildUstarTar(entries: TarEntryInput[]): Uint8Array<ArrayBuffer> {
  const blocks: Uint8Array[] = [];
  const defaultMtime = Math.floor(Date.now() / 1000);

  for (const entry of entries) {
    const cleanPath = entry.path.replace(/^\/+/, '');
    if (!cleanPath) continue;

    const header = new Uint8Array(512);
    const pathBytes = encoder.encode(cleanPath);
    if (pathBytes.length <= 100) {
      writeAscii(header, 0, 100, cleanPath);
    } else {
      const splitIdx = cleanPath.lastIndexOf('/', 155);
      const prefix = splitIdx > 0 ? cleanPath.slice(0, splitIdx) : '';
      const name = splitIdx > 0 ? cleanPath.slice(splitIdx + 1) : cleanPath.slice(-100);
      writeAscii(header, 0, 100, name);
      writeAscii(header, 345, 155, prefix);
    }

    writeOctal(header, 100, 8, 0o644);
    writeOctal(header, 108, 8, 0);
    writeOctal(header, 116, 8, 0);
    writeOctal(header, 124, 12, entry.content.length);
    writeOctal(header, 136, 12, entry.mtimeSec ?? defaultMtime);

    // Checksum field (bytes 148..155) must be spaces while summing
    for (let i = 148; i < 156; i++) {
      header[i] = 0x20;
    }

    header[156] = 0x30; // '0' regular file
    writeAscii(header, 257, 6, 'ustar');
    header[262] = 0;
    writeAscii(header, 263, 2, '00');

    let checksum = 0;
    for (let i = 0; i < 512; i++) {
      checksum += header[i];
    }
    const chkStr = checksum.toString(8).padStart(6, '0').slice(-6);
    writeAscii(header, 148, 6, chkStr);
    header[154] = 0;
    header[155] = 0x20;

    blocks.push(header);

    if (entry.content.length > 0) {
      const paddedLen = Math.ceil(entry.content.length / 512) * 512;
      const body = new Uint8Array(paddedLen);
      body.set(entry.content, 0);
      blocks.push(body);
    }
  }

  // Two 512-byte zero blocks terminate the tar archive
  blocks.push(new Uint8Array(1024));

  const totalSize = blocks.reduce((sum, b) => sum + b.length, 0);
  const out = new Uint8Array(new ArrayBuffer(totalSize));
  let offset = 0;
  for (const blk of blocks) {
    out.set(blk, offset);
    offset += blk.length;
  }
  return out;
}

export async function gzipTarBytes(
  tarBytes: Uint8Array<ArrayBuffer>,
): Promise<{ bytes: Uint8Array<ArrayBuffer>; gzipped: boolean }> {
  if (typeof CompressionStream === 'undefined') {
    return { bytes: tarBytes, gzipped: false };
  }
  const stream = new Blob([tarBytes]).stream().pipeThrough(new CompressionStream('gzip'));
  const ab = await new Response(stream).arrayBuffer();
  return { bytes: new Uint8Array(ab), gzipped: true };
}

export async function buildDemoSnapshotArchive(
  store: DemoStore,
  snapshotName: string,
): Promise<{ blob: Blob; filename: string }> {
  const snap = store.snapshots.find((s) => s.name === snapshotName);
  const safeName = (snapshotName || 'world_backup.tar.gz').replace(/[^A-Za-z0-9._-]/g, '_');

  const meta = {
    mode: 'demo-sandbox',
    snapshot: safeName,
    recorded_at: formatIstDateTime(snap?.time ?? store.state.last_sync, { includeSeconds: true }),
    reported_size_mb: snap?.size_mb ?? store.state.world_mb,
    seed: '-3691007458655063350',
    players: store.playerProfiles.map((p) => ({
      name: p.name,
      uuid: p.uuid,
      bedrock: p.bedrock,
      dimension: p.dimension,
      pos: p.pos,
    })),
    waypoints: store.waypoints,
  };

  const readme = [
    'MC 26.3 Server Panel — Demo World Snapshot Archive',
    `Snapshot: ${safeName}`,
    `Timestamp: ${meta.recorded_at}`,
    '',
    'In a live Google Colab bridge session, clicking Download streams the full',
    'Minecraft world .tar.gz archive directly from Google Drive (world_snapshots/).',
    '',
    'This simulated archive was generated locally for UI Sandbox testing.',
  ].join('\n');

  const mtimeSec = snap?.time ? Math.floor((Date.parse(snap.time.replace(' ', 'T')) || Date.now()) / 1000) : undefined;
  const encodeCopy = (text: string): Uint8Array<ArrayBuffer> => {
    const raw = encoder.encode(text);
    const copy = new Uint8Array(new ArrayBuffer(raw.byteLength));
    copy.set(raw);
    return copy;
  };

  const tarBytes = buildUstarTar([
    { path: 'world/README.txt', content: encodeCopy(readme), mtimeSec },
    { path: 'world/snapshot_info.json', content: encodeCopy(`${JSON.stringify(meta, null, 2)}\n`), mtimeSec },
  ]);

  const { bytes, gzipped } = await gzipTarBytes(tarBytes);
  const filename = gzipped ? safeName : safeName.replace(/\.gz$/i, '');
  const blob = new Blob([bytes], { type: gzipped ? 'application/gzip' : 'application/x-tar' });
  return { blob, filename };
}

export function triggerBrowserDownload(url: string, filename: string): void {
  if (typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  if (typeof URL === 'undefined' || typeof document === 'undefined') return;
  const objectUrl = URL.createObjectURL(blob);
  triggerBrowserDownload(objectUrl, filename);
  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 30_000);
}
