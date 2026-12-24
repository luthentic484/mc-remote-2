import type { SavedBridgeMeta } from '../types/server';

const PASSKEY_META_KEY = 'mc263_passkey_v1';

export interface PasskeyDeviceRecord {
  discordId: string;
  credentialId: string;
  createdAt: string;
}

export type CloudBridgeResolution =
  | { configured: false }
  | {
      configured: true;
      mode: 'direct';
      source?: 'colab_auto' | 'env';
      apiUrl: string;
      token: string;
      role: 'admin' | 'viewer';
      updatedAt?: string;
    }
  | {
      configured: true;
      mode: 'gist';
      source?: 'env';
      gistId: string;
      requiresPin: true;
      role: 'admin';
    }
  | null;

export type ConsoleEntryRoute =
  | { action: 'enter_direct'; apiUrl: string; token: string; role: 'admin' | 'viewer' }
  | { action: 'prompt_passkey_direct'; apiUrl: string; token: string; role: 'admin' }
  | { action: 'prompt_gist_unlock'; gistId: string; hasPasskeyVault: boolean }
  | { action: 'prompt_bridge_setup' }
  | { action: 'enter_demo_viewer' };

/**
 * Determines where "Open Console" routes a remembered/authenticated user.
 * Guarantees an admin is NEVER silently dumped into Sandbox/Demo view when a
 * live bridge OR Gist Vault (from Cloudflare OR remembered browser storage) exists.
 */
export function resolveConsoleEntryRoute(input: {
  userRole: 'admin' | 'member';
  passkeyVerifiedThisSession: boolean;
  cloudBridge: CloudBridgeResolution;
  savedMeta: SavedBridgeMeta | null;
}): ConsoleEntryRoute {
  const { userRole, passkeyVerifiedThisSession, cloudBridge, savedMeta } = input;
  const isAdmin = userRole === 'admin';

  // 1. Live direct tunnel (from Colab auto-sync or Cloudflare env)
  if (cloudBridge && cloudBridge.configured && cloudBridge.mode === 'direct') {
    if (isAdmin && !passkeyVerifiedThisSession) {
      return {
        action: 'prompt_passkey_direct',
        apiUrl: cloudBridge.apiUrl,
        token: cloudBridge.token,
        role: 'admin',
      };
    }
    return {
      action: 'enter_direct',
      apiUrl: cloudBridge.apiUrl,
      token: cloudBridge.token,
      role: isAdmin ? 'admin' : 'viewer',
    };
  }

  // 2. Gist Vault (prefer Cloudflare BRIDGE_GIST_ID, otherwise remembered browser Gist ID)
  const gistId =
    cloudBridge && cloudBridge.configured && cloudBridge.mode === 'gist' && cloudBridge.gistId
      ? cloudBridge.gistId.trim()
      : savedMeta?.gistId?.trim() || '';

  if (isAdmin && gistId) {
    const matchesSavedVault =
      Boolean(savedMeta?.gistId) &&
      savedMeta?.gistId?.trim() === gistId &&
      Boolean(savedMeta?.webAuthnEnabled && savedMeta?.webAuthnCredentialId && savedMeta?.wrappedPin);

    return {
      action: 'prompt_gist_unlock',
      gistId,
      hasPasskeyVault: matchesSavedVault,
    };
  }

  // 3. No live bridge & no Gist Vault found:
  // Admin goes to Bridge Setup (never silently dropped into Sandbox View!)
  if (isAdmin) {
    return { action: 'prompt_bridge_setup' };
  }
  return { action: 'enter_demo_viewer' };
}

export function loadPasskeyRecord(discordId: string): PasskeyDeviceRecord | null {
  try {
    const raw = localStorage.getItem(PASSKEY_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PasskeyDeviceRecord>;
    if (
      parsed.discordId === discordId &&
      typeof parsed.credentialId === 'string' &&
      parsed.credentialId.length > 0
    ) {
      return {
        discordId: parsed.discordId,
        credentialId: parsed.credentialId,
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function savePasskeyRecord(record: PasskeyDeviceRecord): void {
  try {
    localStorage.setItem(PASSKEY_META_KEY, JSON.stringify(record));
  } catch {
    // ignore quota errors
  }
}

export function clearPasskeyRecord(): void {
  try {
    localStorage.removeItem(PASSKEY_META_KEY);
  } catch {
    // ignore storage errors
  }
}

export function isWebAuthnSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.credentials?.create) &&
    Boolean(navigator.credentials?.get)
  );
}

export async function isPlatformPasskeyAvailable(): Promise<boolean> {
  if (!isWebAuthnSupported()) return false;
  try {
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    return true;
  } catch {
    return false;
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    out[i] = raw.charCodeAt(i);
  }
  return out;
}

export async function registerDevicePasskey(user: {
  discordId: string;
  label: string;
}): Promise<string> {
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const userId = new TextEncoder().encode(user.discordId.slice(0, 32));
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: 'MC 26.3 Server Panel' },
      user: {
        id: userId,
        name: user.discordId,
        displayName: user.label || 'MC Server Admin',
      },
      pubKeyCredParams: [
        { alg: -7, type: 'public-key' },
        { alg: -257, type: 'public-key' },
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
      },
      timeout: 30000,
    },
  })) as PublicKeyCredential | null;

  if (!cred?.rawId) {
    throw new Error('Passkey registration was cancelled.');
  }
  const credentialId = bytesToBase64(new Uint8Array(cred.rawId));
  savePasskeyRecord({
    discordId: user.discordId,
    credentialId,
    createdAt: new Date().toISOString(),
  });
  return credentialId;
}

export async function verifyDevicePasskey(credentialId: string): Promise<void> {
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const idBytes = base64ToBytes(credentialId);
  await navigator.credentials.get({
    publicKey: {
      challenge,
      allowCredentials: [{ id: idBytes.buffer as ArrayBuffer, type: 'public-key' }],
      userVerification: 'required',
      timeout: 30000,
    },
  });
}
