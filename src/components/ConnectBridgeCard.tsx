import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Eye,
  EyeOff,
  Fingerprint,
  Github,
  HardDrive,
  History,
  KeyRound,
  Link2,
  Moon,
  Play,
  RefreshCw,
  ShieldCheck,
  Sun,
  Terminal,
  Users,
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
import type { ActiveConnection, SavedBridgeMeta, ServerState } from '../types/server';
import type { ThemeMode } from '../hooks/useTheme';
import { formatSnapshotAge, type CachedServerSnapshot } from '../utils/offlineSnapshotCache';
import { formatMetric, getTpsColorClass, isBedrockPlayer } from '../utils/consoleFormat';
import { formatIstDateTime, formatLogLineToIst } from '../utils/istTime';
import { PWAInstallButton } from './PWAInstallButton';

interface ConnectBridgeCardProps {
  savedMeta: SavedBridgeMeta | null;
  initialError?: string | null;
  verifyingHash?: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onConnect: (
    conn: ActiveConnection,
    metaUpdate?: Partial<SavedBridgeMeta>,
    sessionPin?: string,
    verifiedState?: ServerState,
    gistSnapshot?: CachedServerSnapshot | null,
  ) => void;
  onSyncOfflineSnapshot?: (
    snapshot: CachedServerSnapshot | null | undefined,
    metaUpdate?: Partial<SavedBridgeMeta>,
    sessionPin?: string,
  ) => void;
  onStartDemo: () => void;
  cachedSnapshot?: CachedServerSnapshot | null;
  onViewCached?: () => void;
  onCancel?: () => void;
}

type BridgeTab = 'gist' | 'direct';
type ArchiveSubTab = 'overview' | 'logs' | 'players';

async function verifyLiveServerState(apiUrl: string, token: string): Promise<ServerState> {
  const ctrl = new AbortController();
  const t = window.setTimeout(() => ctrl.abort(), 6500);
  try {
    return await fetchServerState(apiUrl, token, ctrl.signal, 250);
  } finally {
    window.clearTimeout(t);
  }
}

export const ConnectBridgeCard: React.FC<ConnectBridgeCardProps> = ({
  savedMeta,
  initialError = null,
  verifyingHash = false,
  theme,
  onToggleTheme,
  onConnect,
  onSyncOfflineSnapshot,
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

  const [archiveTab, setArchiveTab] = useState<ArchiveSubTab>('overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);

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
    setOfflineNotice(null);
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
      setError('Biometric verification canceled or blocked in this context. Use Master PIN below.');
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
        const { endpoint, snapshot } = await fetchGistAndDecrypt(savedMeta.gistId, unlockedPin);
        const epMeta =
          endpoint.url !== 'offline://cached' && endpoint.k
            ? { apiUrl: endpoint.url, token: endpoint.k }
            : undefined;

        if (endpoint.url !== 'offline://cached' && endpoint.k) {
          try {
            const liveState = await verifyLiveServerState(endpoint.url, endpoint.k);
            onConnect(
              {
                mode: 'real',
                apiUrl: endpoint.url,
                token: endpoint.k,
                gistId: savedMeta.gistId,
              },
              epMeta,
              unlockedPin,
              liveState,
              snapshot,
            );
            return;
          } catch {
            // Fall through cleanly to offline archive update
          }
        }

        if (savedMeta.apiUrl && savedMeta.token && savedMeta.apiUrl !== endpoint.url) {
          try {
            const liveState = await verifyLiveServerState(savedMeta.apiUrl, savedMeta.token);
            onConnect(
              {
                mode: 'real',
                apiUrl: savedMeta.apiUrl,
                token: savedMeta.token,
                gistId: savedMeta.gistId,
              },
              undefined,
              unlockedPin,
              liveState,
              snapshot,
            );
            return;
          } catch {
            // Fall through cleanly to offline status
          }
        }

        onSyncOfflineSnapshot?.(snapshot, epMeta, unlockedPin);
        setOfflineNotice(
          snapshot?.state
            ? 'Verified & synced encrypted Gist archive. Colab tunnel is currently offline—live dashboard opens automatically once Colab is online.'
            : 'Verified credentials, but Colab & Cloudflare Tunnel are currently offline.',
        );
        return;
      }

      if (savedMeta.apiUrl && savedMeta.token) {
        try {
          const liveState = await verifyLiveServerState(savedMeta.apiUrl, savedMeta.token);
          onConnect(
            {
              mode: 'real',
              apiUrl: savedMeta.apiUrl,
              token: savedMeta.token,
              gistId: savedMeta.gistId,
            },
            undefined,
            undefined,
            liveState,
          );
          return;
        } catch {
          throw new Error(
            'Saved Colab tunnel is offline or expired. Connect once with Gist + PIN to refresh.',
          );
        }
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
    setOfflineNotice(null);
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

      const metaUpdate: Partial<SavedBridgeMeta> = {
        gistId,
        apiUrl: endpoint.url !== 'offline://cached' ? endpoint.url : savedMeta?.apiUrl,
        token: endpoint.k || savedMeta?.token,
        webAuthnEnabled: nextWebAuthnEnabled,
        webAuthnCredentialId: nextWebAuthnEnabled ? credId : undefined,
        wrappedPin,
      };

      if (endpoint.url !== 'offline://cached' && endpoint.k) {
        try {
          const liveState = await verifyLiveServerState(endpoint.url, endpoint.k);
          onConnect(
            {
              mode: 'real',
              apiUrl: endpoint.url,
              token: endpoint.k,
              gistId,
            },
            metaUpdate,
            cleanPin,
            liveState,
            snapshot,
          );
          return;
        } catch {
          // Colab is currently offline — stay on portal & update encrypted snapshot archive
        }
      }

      onSyncOfflineSnapshot?.(snapshot, metaUpdate, cleanPin);
      setOfflineNotice(
        snapshot?.state
          ? 'Admin authenticated & latest Gist snapshot synced! Live controls remain locked because Colab & Cloudflare Tunnel are currently offline.'
          : 'Authenticated cleanly, but Colab & Cloudflare Tunnel are currently offline.',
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

  const handleDirectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOfflineNotice(null);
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

    setLoading(true);
    try {
      const liveState = await verifyLiveServerState(cleanUrl, cleanToken);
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
        undefined,
        liveState,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? `Server bridge is offline or token invalid (${err.message}).`
          : 'Unable to reach Colab tunnel.',
      );
    } finally {
      setLoading(false);
    }
  };

  const snapState = cachedSnapshot?.state ?? null;
  const snapPlayers = cachedSnapshot?.playersOverview?.known ?? [];
  const snapLogs = snapState?.logs?.lines?.slice(-12) ?? [];

  return (
    <div className="min-h-[100dvh] w-full bg-[#f4f5f2] dark:bg-[#0b0e0d] flex items-center justify-center p-4 sm:p-6 overflow-x-hidden">
      <div className="mc-anim-fade-up w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Strictly Gated Admin Login Card */}
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-5 sm:p-7 shadow-sm flex flex-col justify-between transition-all duration-200">
          <div>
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

            {verifyingHash && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-teal-600/30 bg-teal-50 dark:bg-teal-500/15 px-3.5 py-2.5 text-xs font-semibold text-teal-800 dark:text-teal-300">
                <RefreshCw className="h-4 w-4 animate-spin shrink-0" />
                <span>Verifying live Colab tunnel connection...</span>
              </div>
            )}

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

            {/* Auth Method Switcher */}
            <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-[#eceee9] dark:bg-[#0b0e0d] p-1 border border-[#e2e5df] dark:border-[#232c28]">
              <button
                type="button"
                onClick={() => {
                  setBridgeTab('gist');
                  setError(null);
                  setOfflineNotice(null);
                }}
                className={`min-h-[40px] flex items-center justify-center gap-2 rounded-lg py-2 px-3 text-xs sm:text-sm font-semibold active:scale-95 transition-all duration-150 mc-spring-transition whitespace-nowrap ${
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
                  setOfflineNotice(null);
                }}
                className={`min-h-[40px] flex items-center justify-center gap-2 rounded-lg py-2 px-3 text-xs sm:text-sm font-semibold active:scale-95 transition-all duration-150 mc-spring-transition whitespace-nowrap ${
                  bridgeTab === 'direct'
                    ? 'bg-white dark:bg-[#1b2320] text-[#141816] dark:text-white shadow-xs'
                    : 'text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white'
                }`}
              >
                <Link2 className="h-4 w-4" />
                <span>Direct URL Hash</span>
              </button>
            </div>

            {offlineNotice && (
              <div
                role="status"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-50 dark:bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
              >
                <History className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
                <span className="leading-relaxed">{offlineNotice}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}

            {bridgeTab === 'gist' ? (
              <form onSubmit={handleGistSubmit} className="mt-4 space-y-3.5">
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
                    className="w-full min-h-[44px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3.5 py-2 text-sm text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-mono"
                  />
                  {gistInput.trim() && sanitizedPreview !== gistInput.trim() && (
                    <p className="mt-1 text-xs text-[#525c57] dark:text-[#94a39c] font-mono truncate">
                      Sanitized ID:{' '}
                      <span className="text-teal-700 dark:text-teal-400 font-semibold">
                        {sanitizedPreview}
                      </span>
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
                      className="w-full min-h-[44px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] pl-3.5 pr-11 py-2 text-sm text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-mono"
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
                </div>

                {webAuthnSupport !== 'unavailable' && (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#111614] px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Fingerprint className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                      <div className="min-w-0">
                        <label
                          htmlFor="webauthn-toggle"
                          className="block text-xs font-semibold text-[#141816] dark:text-[#eef2f0] cursor-pointer"
                        >
                          Device Fingerprint Lock (WebAuthn)
                        </label>
                        <p className="text-[11px] text-[#525c57] dark:text-[#94a39c]">
                          {webAuthnSupport === 'checking'
                            ? 'Checking biometric support...'
                            : 'Verify live bridge & unlock via biometrics'}
                        </p>
                      </div>
                    </div>
                    <input
                      id="webauthn-toggle"
                      type="checkbox"
                      checked={webAuthnEnabled}
                      onChange={(e) => setWebAuthnEnabled(e.target.checked)}
                      className="h-4.5 w-4.5 accent-teal-700 dark:accent-teal-400 rounded cursor-pointer shrink-0"
                    />
                  </div>
                )}

                {webAuthnNotice && (
                  <p className="text-xs text-amber-700 dark:text-amber-300">{webAuthnNotice}</p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-500 px-4 py-2.5 text-sm font-bold text-white dark:text-[#0b0e0d] hover:bg-teal-800 dark:hover:bg-teal-400 active:scale-[0.99] transition-all disabled:opacity-60"
                >
                  {loading ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="h-4 w-4" />
                  )}
                  <span>{loading ? 'Verifying Live Bridge...' : 'Verify & Open Live Panel'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleDirectSubmit} className="mt-4 space-y-3.5">
                <div>
                  <label
                    htmlFor="direct-hash-paste"
                    className="block text-xs sm:text-sm font-semibold text-[#141816] dark:text-[#eef2f0] mb-1.5"
                  >
                    Paste Direct Hash Fragment
                  </label>
                  <input
                    id="direct-hash-paste"
                    type="text"
                    value={directInput}
                    onChange={(e) => handleDirectPaste(e.target.value)}
                    placeholder="#api=https://...trycloudflare.com&k=..."
                    className="w-full min-h-[44px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3.5 py-2 text-xs text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-mono"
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
                    className="w-full min-h-[44px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3.5 py-2 text-sm text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-mono"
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
                    className="w-full min-h-[44px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3.5 py-2 text-sm text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-mono"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-500 px-4 py-2.5 text-sm font-bold text-white dark:text-[#0b0e0d] hover:bg-teal-800 dark:hover:bg-teal-400 active:scale-[0.99] transition-all disabled:opacity-60"
                >
                  {loading ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  <span>{loading ? 'Verifying Live Tunnel...' : 'Verify & Connect Directly'}</span>
                </button>
              </form>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-2 text-xs text-[#525c57] dark:text-[#94a39c]">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={onStartDemo}
              className="inline-flex items-center gap-1.5 font-semibold text-[#525c57] dark:text-[#94a39c] hover:text-teal-700 dark:hover:text-teal-300 transition-colors ml-auto"
            >
              <Play className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              <span>Open UI Sandbox</span>
            </button>
          </div>
        </div>

        {/* Right: Active Offline Server Archive & Telemetry Portal (Read-Only When Server Is Down) */}
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-5 sm:p-7 shadow-sm flex flex-col justify-between gap-4">
          {snapState ? (
            <>
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
                    <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                      Last Recorded Server State
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-50 dark:bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-amber-800 dark:text-amber-300">
                    <History className="h-3 w-3" />
                    <span>
                      Recorded {formatSnapshotAge(cachedSnapshot!.recordedAt)} (
                      {formatIstDateTime(cachedSnapshot!.recordedAt, { includeSeconds: false })})
                    </span>
                  </span>
                </div>

                {/* Live-style 4-metric offline summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] p-2.5">
                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#525c57] dark:text-[#94a39c]">
                      <Activity className="h-3 w-3 text-teal-600" />
                      <span>Last Status</span>
                    </div>
                    <div className="mt-1 text-xs font-bold font-mono text-[#141816] dark:text-[#eef2f0]">
                      {snapState.status}
                    </div>
                    <div className="text-[10.5px] font-mono text-[#7a847e]">
                      TPS{' '}
                      <span className={getTpsColorClass(snapState.tps)}>
                        {formatMetric(snapState.tps, 1)}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] p-2.5">
                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#525c57] dark:text-[#94a39c]">
                      <Users className="h-3 w-3 text-sky-500" />
                      <span>Active</span>
                    </div>
                    <div className="mt-1 text-xs font-bold font-mono text-[#141816] dark:text-[#eef2f0]">
                      {snapState.online} / {snapState.max}
                    </div>
                    <div className="text-[10.5px] font-mono text-[#7a847e]">
                      {snapPlayers.length} tracked total
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] p-2.5">
                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#525c57] dark:text-[#94a39c]">
                      <HardDrive className="h-3 w-3 text-amber-500" />
                      <span>World</span>
                    </div>
                    <div className="mt-1 text-xs font-bold font-mono text-[#141816] dark:text-[#eef2f0]">
                      {snapState.world_mb.toFixed(1)} MB
                    </div>
                    <div className="text-[10.5px] font-mono text-[#7a847e] truncate">
                      Sync: {formatIstDateTime(snapState.last_sync, { includeSeconds: false }) || 'Unknown'}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] p-2.5">
                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#525c57] dark:text-[#94a39c]">
                      <Terminal className="h-3 w-3 text-emerald-500" />
                      <span>Ports</span>
                    </div>
                    <div className="mt-1 text-xs font-bold font-mono text-[#141816] dark:text-[#eef2f0]">
                      J:{snapState.port}
                    </div>
                    <div className="text-[10.5px] font-mono text-[#7a847e]">
                      PE:{snapState.bedrock_port}
                    </div>
                  </div>
                </div>

                {/* Inline Offline Sub-Tabs: Inspect directly without entering live admin panel */}
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#f4f5f2] dark:bg-[#0b0e0d] p-1 border border-[#e2e5df] dark:border-[#232c28]">
                  {(
                    [
                      { id: 'overview', label: 'Session Info' },
                      { id: 'logs', label: `Console (${snapLogs.length})` },
                      { id: 'players', label: `Players (${snapPlayers.length || snapState.players.length})` },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setArchiveTab(t.id)}
                      className={`rounded-lg py-1.5 text-[11px] font-bold active:scale-95 transition-all duration-150 mc-spring-transition ${
                        archiveTab === t.id
                          ? 'bg-white dark:bg-[#1b2320] text-[#141816] dark:text-white shadow-xs'
                          : 'text-[#525c57] dark:text-[#94a39c]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {archiveTab === 'overview' && (
                  <div key="arch-overview" className="mc-anim-fade-up rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#0f1412] p-3.5 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[#525c57] dark:text-[#94a39c]">Playit / Bedrock Bridge</span>
                      <span className="font-mono font-semibold text-[#141816] dark:text-[#eef2f0]">
                        {snapState.playit_state} · {snapState.bedrock_state}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#525c57] dark:text-[#94a39c]">Last Colab RAM</span>
                      <span className="font-mono font-semibold text-[#141816] dark:text-[#eef2f0]">
                        {snapState.vm_used.toFixed(1)} / {snapState.vm_total.toFixed(1)} GB ({snapState.vm_pct.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#525c57] dark:text-[#94a39c]">Recorded Players Online</span>
                      <span className="font-mono font-semibold text-[#141816] dark:text-[#eef2f0] truncate max-w-[55%]">
                        {snapState.players.length > 0 ? snapState.players.join(', ') : 'None'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#525c57] dark:text-[#94a39c]">Drive Snapshots</span>
                      <span className="font-mono font-semibold text-[#141816] dark:text-[#eef2f0]">
                        {cachedSnapshot?.snapshots?.length ?? snapState.snap_cnt} saved ({snapState.snap_mb} MB)
                      </span>
                    </div>
                  </div>
                )}

                {archiveTab === 'logs' && (
                  <div key="arch-logs" className="mc-anim-fade-up rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#0b0f0e] p-3 h-[160px] overflow-y-auto font-mono text-[11px] leading-relaxed text-[#cfd8d3] space-y-0.5">
                    {snapLogs.length === 0 ? (
                      <div className="text-[#7a847e]">No recorded console lines in this snapshot.</div>
                    ) : (
                      snapLogs.map((ln, idx) => (
                        <div key={idx} className="break-words">
                          {formatLogLineToIst(ln)}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {archiveTab === 'players' && (
                  <div key="arch-players" className="mc-anim-fade-up rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#0f1412] p-3 max-h-[160px] overflow-y-auto space-y-1.5">
                    {snapPlayers.length > 0 ? (
                      snapPlayers.map((kp) => (
                        <div
                          key={kp.uuid}
                          className="flex items-center justify-between gap-2 text-xs font-mono border-b last:border-b-0 border-[#e2e5df] dark:border-[#232c28] pb-1 last:pb-0"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`h-2 w-2 rounded-full shrink-0 ${
                                kp.online ? 'bg-emerald-500' : 'bg-[#94a39c]'
                              }`}
                            />
                            <span className="font-bold text-[#141816] dark:text-[#eef2f0] truncate">
                              {kp.name}
                            </span>
                            {kp.bedrock && (
                              <span className="text-[9.5px] px-1 rounded bg-violet-500/15 text-violet-600 dark:text-violet-300">
                                Bedrock
                              </span>
                            )}
                          </div>
                          <span className="text-[10.5px] text-[#7a847e] shrink-0">
                            {kp.last_seen
                              ? formatIstDateTime(kp.last_seen, { includeSeconds: false })
                              : `${Math.round(kp.playtime_sec / 60)}m`}
                          </span>
                        </div>
                      ))
                    ) : snapState.players.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {snapState.players.map((nm) => (
                          <span
                            key={nm}
                            className={`rounded-lg px-2 py-1 text-xs font-mono font-semibold border ${
                              isBedrockPlayer(nm)
                                ? 'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300'
                                : 'border-teal-500/30 bg-teal-500/10 text-teal-800 dark:text-teal-300'
                            }`}
                          >
                            {nm}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs text-[#7a847e]">No recorded player list in snapshot.</div>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[#525c57] dark:text-[#94a39c]">
                  Live controls stay locked until Colab starts.
                </span>
                {onViewCached && (
                  <button
                    type="button"
                    onClick={onViewCached}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/25 transition-colors"
                  >
                    <History className="h-3.5 w-3.5" />
                    <span>Explore Full Read-Only Archive →</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-6 px-4 space-y-3">
              <div className="h-12 w-12 rounded-2xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#111614] flex items-center justify-center text-amber-600 dark:text-amber-400">
                <History className="h-6 w-6" />
              </div>
              <div className="space-y-1 max-w-sm">
                <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                  Offline Server Status Archive
                </h2>
                <p className="text-xs text-[#525c57] dark:text-[#94a39c] leading-relaxed">
                  Your last recorded world status, player coordinates, TPS, and console logs are stored encrypted inside your GitHub Secret Gist.
                </p>
                <p className="text-xs text-[#525c57] dark:text-[#94a39c] leading-relaxed">
                  Unlock once with <strong>Secret Gist + PIN</strong> on the left to sync the archive to this device—even when Colab is turned off.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
