export type MinecraftEdition = 'java' | 'bedrock';

/** Rolling capture & inspection window for Ledger grief/activity logs (15 minutes). */
export const LEDGER_WINDOW_MINUTES = 15;
export const LEDGER_WINDOW_SECONDS = LEDGER_WINDOW_MINUTES * 60;
export const LEDGER_WINDOW_MS = LEDGER_WINDOW_SECONDS * 1000;

export interface NormalizedPlayerIdentity {
  edition: MinecraftEdition;
  /** Username as entered/displayed without Floodgate dot prefix. */
  inputName: string;
  /** Exact name matched on the Minecraft server (Bedrock prefixed with '.'). */
  serverName: string;
  /** Lowercase canonical key for case-insensitive lookups. */
  lookupKey: string;
  /** True when user typed a leading dot in Bedrock mode so UI can inform them. */
  strippedLeadingDot: boolean;
}

const JAVA_NAME_RE = /^[A-Za-z0-9_]{3,16}$/;
const BEDROCK_NAME_RE = /^[A-Za-z0-9_ ]{3,16}$/;
const DISCORD_ID_RE = /^\d{17,20}$/;

/**
 * Normalizes a player's Java or Bedrock in-game username.
 * For Bedrock (Floodgate), players enter their gamertag WITHOUT the leading '.';
 * if they accidentally include '.', it is stripped cleanly and re-applied internally as serverName.
 */
export function normalizeMinecraftUsername(
  raw: string,
  edition: MinecraftEdition,
): { ok: true; value: NormalizedPlayerIdentity } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter your in-game Minecraft username.' };
  }

  if (edition === 'bedrock') {
    const strippedLeadingDot = trimmed.startsWith('.');
    const withoutDot = trimmed.replace(/^\.+/, '').trim();
    if (!withoutDot) {
      return { ok: false, error: 'Enter your Bedrock gamertag without the leading dot.' };
    }
    if (!BEDROCK_NAME_RE.test(withoutDot)) {
      return {
        ok: false,
        error: 'Bedrock gamertags must be 3–16 characters (letters, numbers, spaces, or _).',
      };
    }
    const serverName = `.${withoutDot}`;
    return {
      ok: true,
      value: {
        edition: 'bedrock',
        inputName: withoutDot,
        serverName,
        lookupKey: serverName.toLowerCase(),
        strippedLeadingDot,
      },
    };
  }

  if (trimmed.startsWith('.')) {
    return {
      ok: false,
      error: 'Usernames starting with "." are Bedrock accounts. Switch edition to Bedrock.',
    };
  }
  if (!JAVA_NAME_RE.test(trimmed)) {
    return {
      ok: false,
      error: 'Java usernames must be 3–16 characters (letters, numbers, or _).',
    };
  }
  return {
    ok: true,
    value: {
      edition: 'java',
      inputName: trimmed,
      serverName: trimmed,
      lookupKey: trimmed.toLowerCase(),
      strippedLeadingDot: false,
    },
  };
}

export function validateDiscordId(raw: string): { ok: true; id: string } | { ok: false; error: string } {
  const clean = raw.trim();
  if (!DISCORD_ID_RE.test(clean)) {
    return {
      ok: false,
      error: 'Enter a valid 17–20 digit Discord user ID.',
    };
  }
  return { ok: true, id: clean };
}

export function validateWebsitePassword(
  password: string,
): { ok: true } | { ok: false; error: string } {
  if (!password || password.length < 8) {
    return { ok: false, error: 'Website password must be at least 8 characters long.' };
  }
  if (password.length > 128) {
    return { ok: false, error: 'Website password must be 128 characters or fewer.' };
  }
  return { ok: true };
}

/**
 * Checks whether a normalized Minecraft player identity exists in the list of
 * players who have joined the server at least once.
 * Handles Floodgate Bedrock '.' prefixes safely and case-insensitively.
 */
export function matchKnownServerPlayer(
  identity: NormalizedPlayerIdentity,
  knownServerNames: readonly string[],
): string | null {
  const target = identity.lookupKey;
  for (const name of knownServerNames) {
    const clean = name.trim();
    if (!clean) continue;
    if (clean.toLowerCase() === target) {
      return clean;
    }
    // Floodgate may store spaces as underscores on some versions.
    if (
      identity.edition === 'bedrock' &&
      clean.toLowerCase().replace(/\s+/g, '_') === target.replace(/\s+/g, '_')
    ) {
      return clean;
    }
  }
  return null;
}

/**
 * Parses a timestamp string (`YYYY-MM-DD HH:mm:ss`, `YYYY-MM-DD HH:mm`, or ISO) into epoch ms.
 */
export function parseEventTimestampMs(raw: string | undefined | null): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const normalized = trimmed.includes('T') ? trimmed : trimmed.replace(' ', 'T');
  const parsed = Date.parse(normalized);
  if (Number.isFinite(parsed)) return parsed;
  const withZ = Date.parse(`${normalized}Z`);
  return Number.isFinite(withZ) ? withZ : null;
}

/**
 * Filters ledger events to those occurring within the specified rolling window
 * ending at `anchorTime` (defaults to 15 minutes).
 */
export function filterEventsInWindow<T extends { time: string }>(
  events: readonly T[],
  anchorTime: string | number | null | undefined,
  windowMinutes: number = LEDGER_WINDOW_MINUTES,
): T[] {
  const anchorMs =
    typeof anchorTime === 'number'
      ? anchorTime
      : parseEventTimestampMs(anchorTime);
  if (anchorMs === null) return [...events];
  const windowMs = Math.max(1, windowMinutes) * 60 * 1000;
  const minMs = anchorMs - windowMs;
  const maxMs = anchorMs + 60 * 1000; // allow 1m clock skew on snapshot write
  return events.filter((ev) => {
    const evMs = parseEventTimestampMs(ev.time);
    if (evMs === null) return false;
    return evMs >= minMs && evMs <= maxMs;
  });
}
