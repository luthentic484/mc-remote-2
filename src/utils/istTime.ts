const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000; // +05:30 GMT

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatIstParts(msUtc: number, includeSeconds: boolean, includeYear: boolean): string {
  const ist = new Date(msUtc + IST_OFFSET_MS);
  const yyyy = ist.getUTCFullYear();
  const mm = pad2(ist.getUTCMonth() + 1);
  const dd = pad2(ist.getUTCDate());
  const hh = pad2(ist.getUTCHours());
  const mi = pad2(ist.getUTCMinutes());
  const ss = pad2(ist.getUTCSeconds());
  const datePart = includeYear ? `${yyyy}-${mm}-${dd}` : `${mm}-${dd}`;
  const timePart = includeSeconds ? `${hh}:${mi}:${ss}` : `${hh}:${mi}`;
  return `${datePart} ${timePart}`;
}

/** Shift a UTC `HH:MM:SS` or `[HH:MM:SS]` clock string into IST (+05:30). */
export function formatIstTimeFromUtcHms(raw: string, showTz = false): string {
  const trimmed = String(raw || '').trim();
  const m = /^(\[?)(\d{2}):(\d{2}):(\d{2})(\]?)$/.exec(trimmed);
  if (!m) return raw;
  const hh = Number(m[2]);
  const mm = Number(m[3]);
  const ss = Number(m[4]);
  if (hh > 23 || mm > 59 || ss > 59) return raw;
  const totalSec = (((hh * 3600 + mm * 60 + ss + 19800) % 86400) + 86400) % 86400;
  const outH = pad2(Math.floor(totalSec / 3600));
  const outM = pad2(Math.floor((totalSec % 3600) / 60));
  const outS = pad2(totalSec % 60);
  const core = `${m[1]}${outH}:${outM}:${outS}${m[5]}`;
  return showTz && !m[1] && !m[5] ? `${core} IST` : core;
}

/** Shift a UTC `HH:MM` clock string into IST (+05:30). */
export function formatIstTimeFromUtcHm(raw?: string | null, showTz = false): string {
  const trimmed = String(raw ?? '').trim();
  const m = /^(\d{2}):(\d{2})$/.exec(trimmed);
  if (!m) return trimmed || '—';
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh > 23 || mm > 59) return trimmed;
  const totalMin = (((hh * 60 + mm + 330) % 1440) + 1440) % 1440;
  const core = `${pad2(Math.floor(totalMin / 60))}:${pad2(totalMin % 60)}`;
  return showTz ? `${core} IST` : core;
}

const SENTINEL_VALUES = new Set(['', 'not yet', 'unknown', 'none', 'forever', 'online', '—', '--']);

/**
 * Convert backend/ISO UTC date-time strings into IST (+05:30 GMT).
 * Preserves sentinel labels (`Not yet`, `forever`, `Online`, etc.).
 */
export function formatIstDateTime(
  raw?: string | null,
  opts?: { includeSeconds?: boolean; showTz?: boolean },
): string {
  const trimmed = String(raw ?? '').trim();
  if (SENTINEL_VALUES.has(trimmed.toLowerCase())) {
    return trimmed;
  }
  const showTz = opts?.showTz ?? true;
  const suffix = showTz ? ' IST' : '';

  // 1. Time-only strings
  if (/^\[?\d{2}:\d{2}:\d{2}\]?$/.test(trimmed)) {
    return formatIstTimeFromUtcHms(trimmed, showTz);
  }
  if (/^\d{2}:\d{2}$/.test(trimmed)) {
    return formatIstTimeFromUtcHm(trimmed, showTz);
  }

  // 2. Explicit timezone offset or ISO UTC (`Z` / `+0000` / `+00:00`)
  const explicitTz = /^(\d{4}-\d{2}-\d{2})[T\s](\d{2}:\d{2})(?::(\d{2}))?(?:\.\d+)?\s*(Z|[+-]\d{2}:?\d{2})$/i.exec(
    trimmed,
  );
  if (explicitTz) {
    const tzNorm =
      explicitTz[4].toUpperCase() === 'Z'
        ? 'Z'
        : explicitTz[4].includes(':')
          ? explicitTz[4]
          : `${explicitTz[4].slice(0, 3)}:${explicitTz[4].slice(3)}`;
    const secStr = explicitTz[3] ?? '00';
    const parsed = Date.parse(`${explicitTz[1]}T${explicitTz[2]}:${secStr}${tzNorm}`);
    if (Number.isFinite(parsed)) {
      const incSec = opts?.includeSeconds ?? Boolean(explicitTz[3]);
      return `${formatIstParts(parsed, incSec, true)}${suffix}`;
    }
  }

  // 3. Naive UTC `YYYY-MM-DD HH:MM[:SS]` (Colab / stats / advancement / snapshot format)
  const fullUtc = /^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(trimmed);
  if (fullUtc) {
    const msUtc = Date.UTC(
      Number(fullUtc[1]),
      Number(fullUtc[2]) - 1,
      Number(fullUtc[3]),
      Number(fullUtc[4]),
      Number(fullUtc[5]),
      Number(fullUtc[6] ?? '0'),
    );
    const incSec = opts?.includeSeconds ?? Boolean(fullUtc[6]);
    return `${formatIstParts(msUtc, incSec, true)}${suffix}`;
  }

  // 4. Ledger `MM-DD HH:MM[:SS]` (UTC)
  const shortUtc = /^(\d{2})-(\d{2})\s+(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(trimmed);
  if (shortUtc) {
    const year = new Date().getUTCFullYear();
    const msUtc = Date.UTC(
      year,
      Number(shortUtc[1]) - 1,
      Number(shortUtc[2]),
      Number(shortUtc[3]),
      Number(shortUtc[4]),
      Number(shortUtc[5] ?? '0'),
    );
    const incSec = opts?.includeSeconds ?? Boolean(shortUtc[5]);
    return `${formatIstParts(msUtc, incSec, false)}${suffix}`;
  }

  // 5. Fallback general ISO parser
  const parsed = Date.parse(trimmed);
  if (Number.isFinite(parsed)) {
    return `${formatIstParts(parsed, opts?.includeSeconds ?? false, true)}${suffix}`;
  }

  return trimmed;
}

/** Format Unix epoch seconds or milliseconds into IST (+05:30). */
export function formatIstFromEpoch(
  epochSecOrMs: number,
  opts?: { includeDate?: boolean; includeSeconds?: boolean; showTz?: boolean },
): string {
  if (!Number.isFinite(epochSecOrMs) || epochSecOrMs <= 0) return '—';
  const msUtc = epochSecOrMs < 1e12 ? epochSecOrMs * 1000 : epochSecOrMs;
  const ist = new Date(msUtc + IST_OFFSET_MS);
  const hh = pad2(ist.getUTCHours());
  const mi = pad2(ist.getUTCMinutes());
  const ss = pad2(ist.getUTCSeconds());
  const timeStr = opts?.includeSeconds ? `${hh}:${mi}:${ss}` : `${hh}:${mi}`;
  const tz = opts?.showTz === false ? '' : ' IST';
  if (opts?.includeDate) {
    const mm = pad2(ist.getUTCMonth() + 1);
    const dd = pad2(ist.getUTCDate());
    return `${mm}-${dd} ${timeStr}${tz}`;
  }
  return `${timeStr}${tz}`;
}

/** Convert a raw log line's leading `[HH:MM:SS]` UTC timestamp to IST. */
export function formatLogLineToIst(line: string): string {
  return line.replace(/^(\[\d{2}:\d{2}:\d{2}\])/, (m) => formatIstTimeFromUtcHms(m));
}

/** Generate a filesystem-safe `YYYY-MM-DD_HH-MM-SS` timestamp in IST (+05:30). */
export function formatIstFilenameStamp(date = new Date()): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  return (
    `${ist.getUTCFullYear()}-${pad2(ist.getUTCMonth() + 1)}-${pad2(ist.getUTCDate())}_` +
    `${pad2(ist.getUTCHours())}-${pad2(ist.getUTCMinutes())}-${pad2(ist.getUTCSeconds())}`
  );
}
