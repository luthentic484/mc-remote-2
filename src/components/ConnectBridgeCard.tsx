import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Fingerprint,
  Github,
  History,
  KeyRound,
  Link2,
  Moon,
  Play,
  RefreshCw,
  ShieldCheck,
  Sun,
  Terminal,
} from 'lucide-react';
import {
  decryptGistEnvelope,
  encryptGistEnvelope,
  fetchGistAndDecrypt,
  normalizeApiUrl,
  parseDirectHash,
  sanitizeGistId,
} from '../utils/cryptoBridge';
import { fetchServerState } from '../utils/apiClient';
import type { ActiveConnection, SavedBridgeMeta } from '../types/server';
import type { ThemeMode } from '../hooks/useTheme';
import { formatSnapshotAge, type CachedServerSnapshot } from '../utils/offlineSnapshotCache';
import { PWAInstallButton } from './PWAInstallButton';

interface ConnectBridgeCardProps {
  savedMeta: SavedBridgeMeta | null;
  initialError?: string | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onConnect: (
    conn: ActiveConnection,
    metaUpdate?: Partial<SavedBridgeMeta>,
    sessionPin?: string,
    gistSnapshot?: CachedServerSnapshot | null,
  ) => void;
  onStartDemo: () => void;
  cachedSnapshot?: CachedServerSnapshot | null;
  onViewCached?: () => void;
  onCancel?: () => void;
}

type BridgeTab = 'gist' | 'direct';

export const ConnectBridgeCard: React.FC<ConnectBridgeCardProps> = ({
  savedMeta,
  initialError = null,
  theme,
  onToggleTheme,
  onConnect,
  onStartDemo,
  cachedSnapshot = null,
  onViewCached,
  onCancel,
}) => {
  const [bridgeTab, setBridgeTab] = useState<BridgeTab>('gist');
  const [gistInput, setGistInput] = useState(savedMeta?.gistId ?? '');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);

  const [directInput, setDirectInput] = useState('');
  const [directUrl, setDirectUrl] = useState(savedMeta?.apiUrl ?? '');
  const [directToken, setDirectToken] = useState(savedMeta?.token ?? '');

  const [webAuthnEnabled, setWebAuthnEnabled] = useState<boolean>(
    savedMeta?.webAuthnEnabled ?? false,
  );
  const [webAuthnSupport, setWebAuthnSupport] = useState<
    'checking' | 'available' | 'unavailable'
  >('checking');
  const [webAuthnNotice, setWebAuthnNotice] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  useEffect(() => {
    setError(initialError);
  }, [initialError]);

  useEffect(() => {
    let active = true;
    async function checkWebAuthn() {
      if (
        typeof window === 'undefined' ||
        !window.PublicKeyCredential ||
        !navigator.credentials
      ) {
        if (active) setWebAuthnSupport('unavailable');
        return;
      }
      try {
        const ok = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        if (active) setWebAuthnSupport(ok ? 'available' : 'unavailable');
      } catch {
        if (active) setWebAuthnSupport('unavailable');
      }
    }
    checkWebAuthn();
    return () => {
      active = false;
    };
  }, []);

  const sanitizedPreview = sanitizeGistId(gistInput);

  const registerWebAuthnCredential = async (): Promise<string | undefined> => {
    if (webAuthnSupport !== 'available') return savedMeta?.webAuthnCredentialId;
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const userId = crypto.getRandomValues(new Uint8Array(16));
      const cred = (await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: 'MC 26.3 Server Panel' },
          user: {
            id: userId,
            name: 'mc-admin',
            displayName: 'MC 26.3 Admin',
          },
          pubKeyCredParams: [{ alg: -7, type: 'public-key' }],
          authenticatorSelection: {
            authenticatorAttachment: 'platform',
            userVerification: 'required',
          },
          timeout: 30000,
        },
      })) as PublicKeyCredential | null;
      if (cred?.rawId) {
        const bytes = new Uint8Array(cred.rawId);
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return btoa(bin);
      }
    } catch {
      setWebAuthnNotice(
        'Device biometric registration was blocked or canceled by this browser context.',
      );
    }
    return undefined;
  };

  const handleBiometricUnlock = async () => {
    if (
      !savedMeta?.webAuthnCredentialId ||
      (!savedMeta?.gistId && (!savedMeta?.apiUrl || !savedMeta?.token))
    ) {
      setError('No saved endpoint found for biometric unlock. Connect once with Gist + PIN first.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const raw = atob(savedMeta.webAuthnCredentialId);
      const idBytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) idBytes[i] = raw.charCodeAt(i);
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      await navigator.credentials.get({
        publicKey: {
          challenge,
          allowCredentials: [{ id: idBytes, type: 'public-key' }],
          userVerification: 'required',
          timeout: 30000,
        },
      });
    } catch {
      setError('Biometric verification canceled or blocked in this preview context. Use Master PIN below.');
      setLoading(false);
      return;
    }

    try {
      if (savedMeta.gistId && savedMeta.wrappedPin) {
        const pinEnv = await decryptGistEnvelope(
          savedMeta.wrappedPin,
          `${savedMeta.webAuthnCredentialId}:${savedMeta.gistId}`,
        );
        const unlockedPin = pinEnv.k;
        try {
          const { endpoint, snapshot } = await fetchGistAndDecrypt(savedMeta.gistId, unlockedPin);
          onConnect(
            {
              mode: 'real',
              apiUrl: endpoint.url,
              token: endpoint.k,
              gistId: savedMeta.gistId,
            },
            endpoint.url !== 'offline://cached' && endpoint.k
              ? {
                  apiUrl: endpoint.url,
                  token: endpoint.k,
                }
              : undefined,
            unlockedPin,
            snapshot,
          );
          return;
        } catch (gistErr) {
          if (savedMeta.apiUrl && savedMeta.token) {
            try {
              await fetchServerState(savedMeta.apiUrl, savedMeta.token);
              onConnect(
                {
                  mode: 'real',
                  apiUrl: savedMeta.apiUrl,
                  token: savedMeta.token,
                  gistId: savedMeta.gistId,
                },
                undefined,
                unlockedPin,
              );
              return;
            } catch {
              // Fall through to surface the original Gist error
            }
          }
          throw gistErr;
        }
      }

      if (savedMeta.apiUrl && savedMeta.token) {
        try {
          await fetchServerState(savedMeta.apiUrl, savedMeta.token);
        } catch {
          throw new Error(
            'Saved Colab tunnel expired. Connect once with Gist + PIN to refresh and store encrypted unlock.',
          );
        }
        onConnect({
          mode: 'real',
          apiUrl: savedMeta.apiUrl,
          token: savedMeta.token,
          gistId: savedMeta.gistId,
        });
        return;
      }

      throw new Error('Connect once with Gist + PIN to refresh biometric credentials.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Biometric bridge unlock failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setWebAuthnNotice(null);

    if (!sanitizedPreview) {
      setError('Enter your GitHub Secret Gist ID or full Gist URL.');
      return;
    }
    if (!pin.trim()) {
      setError('Enter your Master PIN to decrypt mc_endpoint.json.');
      return;
    }

    setLoading(true);
    try {
      const cleanPin = pin.trim();
      const { gistId, endpoint, snapshot } = await fetchGistAndDecrypt(sanitizedPreview, cleanPin);
      let credId = savedMeta?.webAuthnCredentialId;
      if (webAuthnEnabled && !credId) {
        credId = await registerWebAuthnCredential();
      }
      const nextWebAuthnEnabled = webAuthnEnabled && !!credId;
      const wrappedPin =
        nextWebAuthnEnabled && credId
          ? await encryptGistEnvelope(
              { url: 'https://pin.local', k: cleanPin, ts: Date.now() },
              `${credId}:${gistId}`,
            )
          : undefined;

      onConnect(
        {
          mode: 'real',
          apiUrl: endpoint.url,
          token: endpoint.k,
          gistId,
        },
        {
          gistId,
          apiUrl: endpoint.url !== 'offline://cached' ? endpoint.url : savedMeta?.apiUrl,
          token: endpoint.k || savedMeta?.token,
          webAuthnEnabled: nextWebAuthnEnabled,
          webAuthnCredentialId: nextWebAuthnEnabled ? credId : undefined,
          wrappedPin,
        },
        cleanPin,
        snapshot,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect via Gist.');
    } finally {
      setLoading(false);
    }
  };

  const handleDirectPaste = (val: string) => {
    setDirectInput(val);
    const hashParsed = parseDirectHash(val.includes('#') ? val.slice(val.indexOf('#')) : `#${val}`);
    if (hashParsed) {
      setDirectUrl(hashParsed.apiUrl);
      setDirectToken(hashParsed.token);
    }
  };

  const handleDirectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanUrl = normalizeApiUrl(directUrl);
    const cleanToken = directToken.trim();
    if (!cleanUrl || !cleanToken) {
      setError('Provide both the Colab tunnel URL and API token (or paste a #api=...&k=... link).');
      return;
    }
    try {
      const u = new URL(cleanUrl);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') {
        throw new Error('Invalid protocol');
      }
    } catch {
      setError('Endpoint URL must start with https:// or http://');
      return;
    }

    onConnect(
      {
        mode: 'real',
        apiUrl: cleanUrl,
        token: cleanToken,
        gistId: sanitizedPreview || savedMeta?.gistId,
      },
      {
        gistId: sanitizedPreview || savedMeta?.gistId || '',
        apiUrl: cleanUrl,
        token: cleanToken,
      },
    );
  };

  return (
    <div className="min-h-screen w-full bg-[#f4f5f2] dark:bg-[#0b0e0d] flex items-center justify-center p-4 sm:p-6 overflow-x-hidden">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-5 sm:p-8 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-700 dark:bg-teal-500 text-white dark:text-[#0b0e0d]">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#141816] dark:text-[#eef2f0]">
                MC 26.3 Server Panel
              </h1>
              <p className="text-xs sm:text-sm text-[#525c57] dark:text-[#94a39c] mt-0.5">
                Fabric 26.3 · Geyser &amp; Floodgate · Playit.gg
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white transition-colors"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[40px] rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#1b2320] px-3 py-1.5 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] transition-colors whitespace-nowrap"
              >
                Back
              </button>
            )}
          </div>
        </div>

        {/* Biometric quick-unlock if already configured */}
        {savedMeta?.webAuthnEnabled &&
          savedMeta?.webAuthnCredentialId &&
          (savedMeta?.wrappedPin || savedMeta?.apiUrl) && (
          <div className="mt-5 rounded-xl border border-teal-700/25 dark:border-teal-400/30 bg-teal-50/70 dark:bg-teal-500/10 p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#141816] dark:text-[#eef2f0]">
                Quick Fingerprint Unlock
              </p>
              <p className="text-xs text-[#525c57] dark:text-[#94a39c] truncate mt-0.5">
                {savedMeta.gistId || savedMeta.apiUrl}
              </p>
            </div>
            <button
              type="button"
              onClick={handleBiometricUnlock}
              disabled={loading}
              className="min-h-[40px] flex items-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-500 px-3.5 py-2 text-xs font-semibold text-white dark:text-[#0b0e0d] hover:bg-teal-800 dark:hover:bg-teal-400 transition-colors shrink-0 whitespace-nowrap"
            >
              <Fingerprint className="h-4 w-4" />
              <span>Unlock</span>
            </button>
          </div>
        )}

        {/* Mode selector tabs */}
        <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-[#eceee9] dark:bg-[#0b0e0d] p-1 border border-[#e2e5df] dark:border-[#232c28]">
          <button
            type="button"
            onClick={() => {
              setBridgeTab('gist');
              setError(null);
            }}
            className={`min-h-[40px] flex items-center justify-center gap-2 rounded-lg py-2 px-3 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              bridgeTab === 'gist'
                ? 'bg-white dark:bg-[#1b2320] text-[#141816] dark:text-white shadow-xs'
                : 'text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white'
            }`}
          >
            <Github className="h-4 w-4" />
            <span>Secret Gist + PIN</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setBridgeTab('direct');
              setError(null);
            }}
            className={`min-h-[40px] flex items-center justify-center gap-2 rounded-lg py-2 px-3 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              bridgeTab === 'direct'
                ? 'bg-white dark:bg-[#1b2320] text-[#141816] dark:text-white shadow-xs'
                : 'text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white'
            }`}
          >
            <Link2 className="h-4 w-4" />
            <span>Direct URL Hash</span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-3 text-xs sm:text-sm text-rose-800 dark:text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        {bridgeTab === 'gist' ? (
          <form onSubmit={handleGistSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="bridge-gist-id"
                className="block text-xs sm:text-sm font-semibold text-[#141816] dark:text-[#eef2f0] mb-1.5"
              >
                GitHub Secret Gist ID or URL
              </label>
              <input
                id="bridge-gist-id"
                type="text"
                value={gistInput}
                onChange={(e) => setGistInput(e.target.value)}
                placeholder="e.g. a1b2c3d4e5f6... or full gist URL"
                autoComplete="off"
                className="w-full min-h-[46px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3.5 py-2.5 text-sm text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-mono"
              />
              {gistInput.trim() && sanitizedPreview !== gistInput.trim() && (
                <p className="mt-1.5 text-xs text-[#525c57] dark:text-[#94a39c] font-mono truncate">
                  Sanitized ID: <span className="text-teal-700 dark:text-teal-400 font-semibold">{sanitizedPreview}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="bridge-master-pin"
                className="block text-xs sm:text-sm font-semibold text-[#141816] dark:text-[#eef2f0] mb-1.5"
              >
                Master PIN (AES-256-GCM Decrypt)
              </label>
              <div className="relative">
                <input
                  id="bridge-master-pin"
                  type={showPin ? 'text' : 'password'}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter your Master PIN"
                  autoComplete="current-password"
                  className="w-full min-h-[46px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] pl-3.5 pr-11 py-2.5 text-sm text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  aria-label={showPin ? 'Hide Master PIN' : 'Show Master PIN'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white"
                >
                  {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-[#525c57] dark:text-[#94a39c]">
                Fetched once on connect via <code className="font-semibold text-[#141816] dark:text-[#eef2f0]">mc_endpoint.json</code>.
              </p>
            </div>

            {/* Optional WebAuthn toggle */}
            {webAuthnSupport !== 'unavailable' ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#111614] px-3.5 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Fingerprint className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                  <div className="min-w-0">
                    <label
                      htmlFor="webauthn-toggle"
                      className="block text-xs sm:text-sm font-semibold text-[#141816] dark:text-[#eef2f0] cursor-pointer"
                    >
                      Device Fingerprint Lock (WebAuthn)
                    </label>
                    <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
                      {webAuthnSupport === 'checking'
                        ? 'Checking biometric support...'
                        : 'Re-fetch latest Gist & unlock with biometrics'}
                    </p>
                  </div>
                </div>
                <input
                  id="webauthn-toggle"
                  type="checkbox"
                  checked={webAuthnEnabled}
                  onChange={(e) => setWebAuthnEnabled(e.target.checked)}
                  className="h-5 w-5 accent-teal-700 dark:accent-teal-400 rounded cursor-pointer shrink-0"
                />
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#111614] px-3.5 py-2.5 text-xs text-[#525c57] dark:text-[#94a39c]">
                <Fingerprint className="h-4 w-4 shrink-0 opacity-70" />
                <span>Device Fingerprint Lock unavailable in this preview context.</span>
              </div>
            )}

            {webAuthnNotice && (
              <p className="text-xs text-amber-700 dark:text-amber-300">{webAuthnNotice}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-500 px-4 py-3 text-sm font-bold text-white dark:text-[#0b0e0d] hover:bg-teal-800 dark:hover:bg-teal-400 active:scale-[0.99] transition-all disabled:opacity-60"
            >
              {loading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              <span>{loading ? 'Decrypting Bridge...' : 'Connect & Unlock'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleDirectSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="direct-hash-paste"
                className="block text-xs sm:text-sm font-semibold text-[#141816] dark:text-[#eef2f0] mb-1.5"
              >
                Paste Direct Hash Fragment (optional shortcut)
              </label>
              <input
                id="direct-hash-paste"
                type="text"
                value={directInput}
                onChange={(e) => handleDirectPaste(e.target.value)}
                placeholder="#api=https://...trycloudflare.com&k=..."
                className="w-full min-h-[46px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3.5 py-2.5 text-xs sm:text-sm text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="direct-api-url"
                className="block text-xs sm:text-sm font-semibold text-[#141816] dark:text-[#eef2f0] mb-1.5"
              >
                Colab Cloudflare Tunnel URL
              </label>
              <input
                id="direct-api-url"
                type="url"
                value={directUrl}
                onChange={(e) => setDirectUrl(e.target.value)}
                placeholder="https://example.trycloudflare.com"
                className="w-full min-h-[46px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3.5 py-2.5 text-sm text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="direct-api-token"
                className="block text-xs sm:text-sm font-semibold text-[#141816] dark:text-[#eef2f0] mb-1.5"
              >
                Bridge API Token (<code className="font-mono">k</code>)
              </label>
              <input
                id="direct-api-token"
                type="password"
                value={directToken}
                onChange={(e) => setDirectToken(e.target.value)}
                placeholder="Paste your Colab API token"
                className="w-full min-h-[46px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3.5 py-2.5 text-sm text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-mono"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-500 px-4 py-3 text-sm font-bold text-white dark:text-[#0b0e0d] hover:bg-teal-800 dark:hover:bg-teal-400 active:scale-[0.99] transition-all"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Connect Directly</span>
            </button>
          </form>
        )}

        <div className="mt-5 pt-5 border-t border-[#e2e5df] dark:border-[#232c28] space-y-3">
          {cachedSnapshot?.state && onViewCached && (
            <button
              type="button"
              onClick={onViewCached}
              className="w-full min-h-[48px] flex items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-50/75 dark:bg-amber-500/10 px-4 py-2.5 text-left hover:bg-amber-100/70 dark:hover:bg-amber-500/15 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <History className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-[#141816] dark:text-[#eef2f0] truncate">
                    View Last Recorded Snapshot
                  </div>
                  <div className="text-[11px] font-mono text-[#525c57] dark:text-[#94a39c] truncate">
                    Recorded {formatSnapshotAge(cachedSnapshot.recordedAt)} · {cachedSnapshot.state.status} ({cachedSnapshot.state.online}/{cachedSnapshot.state.max})
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 shrink-0">
                Open
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onStartDemo}
            className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-4 py-3 text-sm font-bold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] active:scale-[0.99] transition-all"
          >
            <Play className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>Try Demo Mode</span>
          </button>
          <p className="text-center text-xs text-[#525c57] dark:text-[#94a39c]">
            Preview Fabric 26.3, NetherNet Bedrock, and Playit.gg controls offline.
          </p>
          <div className="flex justify-center">
            <PWAInstallButton />
          </div>
        </div>
      </div>
    </div>
  );
};
