import type { SavedBridgeMeta } from '../types/server';

export const BRIDGE_STORAGE_KEY = 'mc263_bridge_meta_v1';

/** Extract a safe hostname label (never retains tokens or full query strings). */
export function extractHostLabel(rawUrl?: string): string | undefined {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed === 'offline://cached' || trimmed.startsWith('demo://')) {
    return undefined;
  }
  try {
    const u = new URL(trimmed);
    return u.hostname || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Normalize stored bridge metadata while stripping any legacy plaintext bearer
 * `token` or raw `apiUrl` fields so credentials are never persisted in localStorage.
 */
export function scrubBridgeMeta(raw: unknown): {
  meta: SavedBridgeMeta | null;
  hadLegacySecrets: boolean;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { meta: null, hadLegacySecrets: false };
  }
  const rec = raw as Record<string, unknown>;
  const hadLegacySecrets =
    (typeof rec.token === 'string' && rec.token.length > 0) ||
    (typeof rec.apiUrl === 'string' && rec.apiUrl.length > 0);

  const gistId = typeof rec.gistId === 'string' ? rec.gistId.trim() : '';
  const lastHostLabel =
    typeof rec.lastHostLabel === 'string' && rec.lastHostLabel.trim()
      ? rec.lastHostLabel.trim()
      : extractHostLabel(typeof rec.apiUrl === 'string' ? rec.apiUrl : undefined);

  const webAuthnEnabled = Boolean(rec.webAuthnEnabled);
  const webAuthnCredentialId =
    webAuthnEnabled &&
    typeof rec.webAuthnCredentialId === 'string' &&
    rec.webAuthnCredentialId.length > 0
      ? rec.webAuthnCredentialId
      : undefined;
  const wrappedPin =
    webAuthnEnabled &&
    webAuthnCredentialId &&
    typeof rec.wrappedPin === 'string' &&
    rec.wrappedPin.length > 0
      ? rec.wrappedPin
      : undefined;

  if (!gistId && !wrappedPin) {
    return { meta: null, hadLegacySecrets };
  }

  return {
    meta: {
      gistId,
      lastHostLabel,
      webAuthnEnabled: Boolean(webAuthnEnabled && webAuthnCredentialId && wrappedPin),
      webAuthnCredentialId,
      wrappedPin,
    },
    hadLegacySecrets,
  };
}

export function loadSavedBridgeMeta(): SavedBridgeMeta | null {
  try {
    const raw = localStorage.getItem(BRIDGE_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    const { meta, hadLegacySecrets } = scrubBridgeMeta(parsed);
    if (hadLegacySecrets) {
      if (meta) {
        localStorage.setItem(BRIDGE_STORAGE_KEY, JSON.stringify(meta));
      } else {
        localStorage.removeItem(BRIDGE_STORAGE_KEY);
      }
    }
    return meta;
  } catch {
    return null;
  }
}

export function saveBridgeMeta(meta: SavedBridgeMeta | null): void {
  try {
    if (!meta) {
      localStorage.removeItem(BRIDGE_STORAGE_KEY);
      return;
    }
    const { meta: clean } = scrubBridgeMeta(meta);
    if (!clean) {
      localStorage.removeItem(BRIDGE_STORAGE_KEY);
      return;
    }
    localStorage.setItem(BRIDGE_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSavedBridgeMeta(): void {
  try {
    localStorage.removeItem(BRIDGE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
