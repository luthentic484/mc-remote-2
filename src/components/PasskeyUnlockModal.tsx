import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Loader2,
  Lock,
  Settings2,
  X,
} from 'lucide-react';
import type {
  ActiveConnection,
  AuthUserProfile,
  SavedBridgeMeta,
  ServerState,
} from '../types/server';
import { fetchServerState } from '../utils/apiClient';
import { extractHostLabel } from '../utils/bridgeStorage';
import {
  decryptGistEnvelope,
  encryptGistEnvelope,
  fetchGistAndDecrypt,
} from '../utils/cryptoBridge';
import type { CachedServerSnapshot } from '../utils/offlineSnapshotCache';
import {
  isPlatformPasskeyAvailable,
  loadPasskeyRecord,
  registerDevicePasskey,
  savePasskeyRecord,
  verifyDevicePasskey,
} from '../utils/passkeyGate';

export type PasskeyPromptTarget =
  | { kind: 'direct'; apiUrl: string; token: string }
  | { kind: 'gist'; gistId: string; hasPasskeyVault: boolean };

async function verifyLiveServerState(apiUrl: string, token: string): Promise<ServerState> {
  const ctrl = new AbortController();
  const t = window.setTimeout(() => ctrl.abort(), 7000);
  try {
    return await fetchServerState(apiUrl, token, ctrl.signal, 250);
  } finally {
    window.clearTimeout(t);
  }
}

interface PasskeyUnlockModalProps {
  open: boolean;
  user: AuthUserProfile;
  target: PasskeyPromptTarget | null;
  savedMeta: SavedBridgeMeta | null;
  onClose: () => void;
  onOpenBridgeSettings: () => void;
  onUnlockedDirect: (conn: ActiveConnection, liveState?: ServerState) => void;
  onUnlockedGist: (
    conn: ActiveConnection,
    metaUpdate: Partial<SavedBridgeMeta>,
    sessionPin: string,
    liveState?: ServerState,
    snapshot?: CachedServerSnapshot | null,
  ) => void;
}

export const PasskeyUnlockModal: React.FC<PasskeyUnlockModalProps> = ({
  open,
  user,
  target,
  savedMeta,
  onClose,
  onOpenBridgeSettings,
  onUnlockedDirect,
  onUnlockedGist,
}) => {
  const [passkeyAvailable, setPasskeyAvailable] = useState<boolean>(true);
  const [existingCredId, setExistingCredId] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [rememberPasskey, setRememberPasskey] = useState(true);
  const [showPinFallback, setShowPinFallback] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !target) return;
    setError(null);
    setPin('');
    setShowPinFallback(false);

    const stored = loadPasskeyRecord(user.discordId);
    const credFromTarget =
      target.kind === 'gist' && target.hasPasskeyVault
        ? savedMeta?.webAuthnCredentialId ?? null
        : stored?.credentialId ?? null;
    setExistingCredId(credFromTarget);

    let active = true;
    void isPlatformPasskeyAvailable().then((ok) => {
      if (active) setPasskeyAvailable(ok);
    });
    return () => {
      active = false;
    };
  }, [open, target, user.discordId, savedMeta?.webAuthnCredentialId]);

  if (!open || !target) return null;

  const isGist = target.kind === 'gist';
  const hasSavedGistVault =
    isGist &&
    target.hasPasskeyVault &&
    Boolean(savedMeta?.webAuthnCredentialId && savedMeta?.wrappedPin);
  const needsPinForm = isGist && (!hasSavedGistVault || showPinFallback);

  const handleDirectPasskey = async () => {
    if (target.kind !== 'direct') return;
    setBusy(true);
    setError(null);
    try {
      const credId = existingCredId;
      if (credId) {
        await verifyDevicePasskey(credId);
      } else {
        const newId = await registerDevicePasskey({
          discordId: user.discordId,
          label: user.discordUsername || user.inGameName,
        });
        setExistingCredId(newId);
      }
      let liveState: ServerState | undefined;
      try {
        liveState = await verifyLiveServerState(target.apiUrl, target.token);
      } catch {
        // Proceed into real connection mode; polling will display live/retrying state
      }
      onUnlockedDirect({ mode: 'real', apiUrl: target.apiUrl, token: target.token }, liveState);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Passkey verification failed or was cancelled. Try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleGistPasskeyUnlock = async () => {
    if (
      target.kind !== 'gist' ||
      !savedMeta?.webAuthnCredentialId ||
      !savedMeta?.wrappedPin
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await verifyDevicePasskey(savedMeta.webAuthnCredentialId);
      const pinEnv = await decryptGistEnvelope(
        savedMeta.wrappedPin,
        `${savedMeta.webAuthnCredentialId}:${target.gistId}`,
      );
      const unlockedPin = pinEnv.k;
      const { endpoint, snapshot } = await fetchGistAndDecrypt(target.gistId, unlockedPin);
      const hostLabel =
        endpoint.url !== 'offline://cached'
          ? extractHostLabel(endpoint.url)
          : savedMeta.lastHostLabel;
      const safeMeta: Partial<SavedBridgeMeta> = {
        gistId: target.gistId,
        lastHostLabel: hostLabel,
      };
      if (endpoint.url !== 'offline://cached' && endpoint.k) {
        try {
          const liveState = await verifyLiveServerState(endpoint.url, endpoint.k);
          onUnlockedGist(
            { mode: 'real', apiUrl: endpoint.url, token: endpoint.k, gistId: target.gistId },
            safeMeta,
            unlockedPin,
            liveState,
            snapshot,
          );
          return;
        } catch {
          // fall through to offline cached snapshot if tunnel is sleeping
        }
      }
      onUnlockedGist(
        { mode: 'real', apiUrl: 'offline://cached', token: '', gistId: target.gistId },
        safeMeta,
        unlockedPin,
        snapshot?.state,
        snapshot,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Passkey cancelled or vault could not be unlocked. Use Master PIN below.',
      );
      setShowPinFallback(true);
    } finally {
      setBusy(false);
    }
  };

  const handleGistPinUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (target.kind !== 'gist') return;
    const cleanPin = pin.trim();
    if (!cleanPin) {
      setError('Enter your Master PIN to unlock the live server console.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { gistId, endpoint, snapshot } = await fetchGistAndDecrypt(target.gistId, cleanPin);

      let nextMeta: Partial<SavedBridgeMeta> = {
        gistId,
        lastHostLabel:
          endpoint.url !== 'offline://cached'
            ? extractHostLabel(endpoint.url)
            : savedMeta?.lastHostLabel,
      };

      if (rememberPasskey && passkeyAvailable) {
        try {
          const credId =
            existingCredId ||
            (await registerDevicePasskey({
              discordId: user.discordId,
              label: user.discordUsername || user.inGameName,
            }));
          savePasskeyRecord({
            discordId: user.discordId,
            credentialId: credId,
            createdAt: new Date().toISOString(),
          });
          const wrappedPin = await encryptGistEnvelope(
            { url: 'pin-vault', k: cleanPin, ts: Date.now() },
            `${credId}:${gistId}`,
          );
          nextMeta = {
            ...nextMeta,
            webAuthnEnabled: true,
            webAuthnCredentialId: credId,
            wrappedPin,
          };
        } catch {
          // Still let them enter the console even if browser blocked passkey prompt
        }
      }

      if (endpoint.url !== 'offline://cached' && endpoint.k) {
        try {
          const liveState = await verifyLiveServerState(endpoint.url, endpoint.k);
          onUnlockedGist(
            { mode: 'real', apiUrl: endpoint.url, token: endpoint.k, gistId },
            nextMeta,
            cleanPin,
            liveState,
            snapshot,
          );
          return;
        } catch {
          // proceed with cached snapshot if tunnel momentarily asleep
        }
      }
      onUnlockedGist(
        { mode: 'real', apiUrl: 'offline://cached', token: '', gistId },
        nextMeta,
        cleanPin,
        snapshot?.state,
        snapshot,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Wrong Master PIN or could not decrypt bridge vault.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="passkey-unlock-title"
      className="fixed inset-0 z-[140] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#dfe4dc] dark:border-[#242e2a] bg-white dark:bg-[#121816] shadow-2xl overflow-hidden mc-anim-pop">
        <div className="flex items-start justify-between gap-3 border-b border-[#e2e5df] dark:border-[#232c28] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-700/12 dark:bg-teal-400/15 text-teal-800 dark:text-teal-300 border border-teal-700/20 dark:border-teal-400/25">
              <Fingerprint className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2
                id="passkey-unlock-title"
                className="text-base font-extrabold text-[#141816] dark:text-white truncate"
              >
                {hasSavedGistVault || (target.kind === 'direct' && existingCredId)
                  ? 'Unlock Console with Passkey'
                  : target.kind === 'direct'
                    ? 'Set Up Console Passkey'
                    : 'Unlock Your Live Server'}
              </h2>
              <p className="text-xs text-[#525c57] dark:text-[#94a39c] truncate">
                Signed in as {user.discordUsername || user.inGameName} · Extra check required
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close unlock dialog"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#7a847e] hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-50 dark:bg-rose-500/12 px-3 py-2.5 text-xs text-rose-800 dark:text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Direct live tunnel mode: WebAuthn passkey required every reload */}
          {target.kind === 'direct' && (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-[#525c57] dark:text-[#a8b5af]">
                {existingCredId
                  ? 'Discord remembers your account, so confirm with your device passkey (Touch ID, Face ID, Windows Hello, or PIN) to open the live admin console.'
                  : 'Create a one-tap passkey on this device to protect your live admin console every time you reload or sign back in.'}
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDirectPasskey()}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-[#07110e] text-sm font-bold disabled:opacity-60 transition-colors"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Fingerprint className="h-4 w-4" />
                )}
                <span>
                  {existingCredId ? 'Verify Passkey & Open Console' : 'Create Passkey & Open Console'}
                </span>
              </button>
              {!passkeyAvailable && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300">
                  No platform passkey detected on this browser. Try opening the site in a full browser tab on a device with screen lock/biometrics.
                </p>
              )}
            </div>
          )}

          {/* Gist vault mode with saved passkey -> 1-tap unlock */}
          {hasSavedGistVault && !showPinFallback && (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-[#525c57] dark:text-[#a8b5af]">
                Your saved bridge vault is ready. Verify with your device passkey to jump straight into the live console—no Gist ID or PIN typing needed.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGistPasskeyUnlock()}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-[#07110e] text-sm font-bold disabled:opacity-60 transition-colors"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Fingerprint className="h-4 w-4" />
                )}
                <span>Unlock Console with Passkey</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setShowPinFallback(true);
                }}
                className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] text-xs font-semibold text-[#525c57] dark:text-[#a8b5af] hover:bg-[#f4f5f2] dark:hover:bg-[#1a221f]"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Use Master PIN instead</span>
              </button>
            </div>
          )}

          {/* Gist vault mode needing Master PIN (first time or fallback) */}
          {needsPinForm && (
            <form onSubmit={handleGistPinUnlock} className="space-y-3">
              <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#0e1312] px-3 py-2 flex items-center gap-2 text-[11px] text-[#525c57] dark:text-[#94a39c]">
                <Lock className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" />
                <span className="truncate">
                  Vault remembered (<span className="font-mono">{target.gistId.slice(0, 8)}…</span>) — enter Master PIN only.
                </span>
              </div>
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  aria-label="Master PIN"
                  autoFocus
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter Master PIN"
                  className="w-full h-11 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#0e1312] px-3.5 pr-10 text-sm font-mono text-[#141816] dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                />
                <button
                  type="button"
                  aria-label={showPin ? 'Hide Master PIN' : 'Show Master PIN'}
                  onClick={() => setShowPin((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7a847e] hover:text-[#141816] dark:hover:text-white"
                >
                  {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {passkeyAvailable && (
                <label className="flex items-center gap-2 text-xs text-[#525c57] dark:text-[#a8b5af] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberPasskey}
                    onChange={(e) => setRememberPasskey(e.target.checked)}
                    className="rounded border-[#d6dad2] accent-teal-600"
                  />
                  <span>Enable 1-tap device Passkey for next time</span>
                </label>
              )}
              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-[#07110e] text-sm font-bold disabled:opacity-60 transition-colors"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="h-4 w-4" />
                )}
                <span>Unlock Live Console</span>
              </button>
            </form>
          )}

          <div className="pt-2 border-t border-[#e2e5df] dark:border-[#232c28] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenBridgeSettings();
              }}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span>Full Bridge Settings</span>
            </button>
            <span className="text-[10.5px] text-[#7a847e] dark:text-[#7c8e86]">
              Device-locked verification
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
