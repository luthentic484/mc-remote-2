import React, { useEffect, useState } from 'react';
import { SERVER_ADDRESSES } from '../utils/serverAddresses';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Fingerprint,
  Github,
  Globe,
  HardDrive,
  History,
  KeyRound,
  Layers,
  Link2,
  Lock,
  Moon,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Terminal,
  Trash2,
  Users,
} from 'lucide-react';
import { MagneticButton, ProgressActionButton } from './MotionPrimitives';
import {
  decryptGistEnvelope,
  encryptGistEnvelope,
  fetchGistAndDecrypt,
  normalizeApiUrl,
  parseDirectHash,
  sanitizeGistId,
} from '../utils/cryptoBridge';
import {
  AuthEndpointUnavailableError,
  AuthPinRejectedError,
  checkBridgeAuth,
  fetchServerState,
  verifyBridgeMasterPin,
} from '../utils/apiClient';
import { extractHostLabel } from '../utils/bridgeStorage';
import type {
  ActiveConnection,
  PendingHashChallenge,
  SavedBridgeMeta,
  ServerState,
} from '../types/server';
import type { ThemeMode } from '../hooks/useTheme';
import { formatSnapshotAge, type CachedServerSnapshot } from '../utils/offlineSnapshotCache';
import { formatMetric, getTpsColorClass, isBedrockPlayer } from '../utils/consoleFormat';
import { formatIstDateTime, formatLogLineToIst } from '../utils/istTime';
import { PWAInstallButton } from './PWAInstallButton';

interface ConnectBridgeCardProps {
  savedMeta: SavedBridgeMeta | null;
  initialError?: string | null;
  verifyingHash?: boolean;
  pendingHashChallenge?: PendingHashChallenge | null;
  onDismissHashChallenge?: () => void;
  onForgetDevice?: () => void;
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
  const t = window.setTimeout(() => ctrl.abort(), 7000);
  try {
    return await fetchServerState(apiUrl, token, ctrl.signal, 250);
  } finally {
    window.clearTimeout(t);
  }
}

function maskGistId(gistId: string): string {
  const clean = gistId.trim();
  if (clean.length <= 10) return clean;
  return `${clean.slice(0, 6)}••••${clean.slice(-4)}`;
}

export const ConnectBridgeCard: React.FC<ConnectBridgeCardProps> = ({
  savedMeta,
  initialError = null,
  verifyingHash = false,
  pendingHashChallenge = null,
  onDismissHashChallenge,
  onForgetDevice,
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
  const [rememberGist, setRememberGist] = useState<boolean>(Boolean(savedMeta?.gistId ?? true));
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);

  // Security: direct tunnel inputs ALWAYS start empty (never restored from localStorage).
  const [directInput, setDirectInput] = useState('');
  const [directUrl, setDirectUrl] = useState('');
  const [directToken, setDirectToken] = useState('');
  const [showDirectToken, setShowDirectToken] = useState(false);
  const [directPin, setDirectPin] = useState('');
  const [showDirectPin, setShowDirectPin] = useState(false);

  // URL hash challenge state (for admin #api=...&k=... verification gate)
  const [challengePin, setChallengePin] = useState('');
  const [showChallengePin, setShowChallengePin] = useState(false);
  const [challengeGistInput, setChallengeGistInput] = useState(savedMeta?.gistId ?? '');
  const [lockoutRemainingSec, setLockoutRemainingSec] = useState(0);
  const [capsLockOn, setCapsLockOn] = useState(false);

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
  const [colabCopyState, setColabCopyState] = useState<'idle' | 'copying' | 'copied' | 'error'>('idle');

  const handleCopyColabScript = async () => {
    if (colabCopyState === 'copying') return;
    setColabCopyState('copying');
    try {
      const res = await fetch('./UI_Minecraft_Server_Launcher.py', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      await navigator.clipboard.writeText(text);
      setColabCopyState('copied');
      window.setTimeout(() => setColabCopyState('idle'), 2400);
    } catch {
      setColabCopyState('error');
      window.setTimeout(() => setColabCopyState('idle'), 3000);
    }
  };

  useEffect(() => {
    setError(initialError);
  }, [initialError]);

  useEffect(() => {
    if (savedMeta?.gistId && !gistInput) {
      setGistInput(savedMeta.gistId);
    }
    if (savedMeta?.gistId && !challengeGistInput) {
      setChallengeGistInput(savedMeta.gistId);
    }
  }, [savedMeta?.gistId]);

  useEffect(() => {
    if (pendingHashChallenge) {
      setError(null);
      setOfflineNotice(null);
      setChallengePin('');
    }
  }, [pendingHashChallenge]);

  useEffect(() => {
    if (lockoutRemainingSec <= 0) return;
    const id = window.setInterval(() => {
      setLockoutRemainingSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [lockoutRemainingSec]);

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

  const handleCapsCheck = (e: React.KeyboardEvent<HTMLInputElement>) => {
    try {
      setCapsLockOn(e.getModifierState('CapsLock'));
    } catch {
      // ignore unsupported browsers
    }
  };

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
      !savedMeta?.gistId ||
      !savedMeta?.wrappedPin
    ) {
      setError('No saved vault passkey found. Sign in once with Secret Gist + PIN to enable biometrics.');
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
      setError('Biometric verification canceled or blocked in this context. Enter Master PIN below.');
      setLoading(false);
      return;
    }

    try {
      const pinEnv = await decryptGistEnvelope(
        savedMeta.wrappedPin,
        `${savedMeta.webAuthnCredentialId}:${savedMeta.gistId}`,
      );
      const unlockedPin = pinEnv.k;
      const { endpoint, snapshot } = await fetchGistAndDecrypt(savedMeta.gistId, unlockedPin);
      const hostLabel =
        endpoint.url !== 'offline://cached'
          ? extractHostLabel(endpoint.url)
          : savedMeta.lastHostLabel;
      const safeMeta: Partial<SavedBridgeMeta> = {
        gistId: savedMeta.gistId,
        lastHostLabel: hostLabel,
      };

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
            safeMeta,
            unlockedPin,
            liveState,
            snapshot,
          );
          return;
        } catch {
          // Fall through cleanly to offline archive update
        }
      }

      onSyncOfflineSnapshot?.(snapshot, safeMeta, unlockedPin);
      setOfflineNotice(
        snapshot?.state
          ? 'Verified & synced encrypted Gist archive. Colab tunnel is currently offline—live controls unlock once Colab is running.'
          : 'Verified credentials cleanly, but Colab & Cloudflare Tunnel are currently offline.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Biometric bridge unlock failed.');
    } finally {
      setLoading(false);
    }
  };

  /** Verify admin/viewer challenge from #api=...&k=... WITHOUT auto-entering or storing raw tokens. */
  const handleChallengeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingHashChallenge) return;
    if (lockoutRemainingSec > 0) {
      setError(`Too many incorrect PIN attempts. Wait ${lockoutRemainingSec}s before trying again.`);
      return;
    }

    setError(null);
    setOfflineNotice(null);
    setLoading(true);
    try {
      let verifiedPin: string | undefined;

      if (pendingHashChallenge.role === 'admin' && pendingHashChallenge.pinRequired) {
        const cleanPin = challengePin.trim();
        if (!cleanPin) {
          setError('Enter your Master PIN to authorize this admin bridge link.');
          setLoading(false);
          return;
        }

        try {
          await verifyBridgeMasterPin(
            pendingHashChallenge.apiUrl,
            pendingHashChallenge.token,
            cleanPin,
          );
          verifiedPin = cleanPin;
        } catch (err) {
          if (err instanceof AuthEndpointUnavailableError) {
            const cleanGist = sanitizeGistId(challengeGistInput);
            if (!cleanGist) {
              throw new Error(
                'Colab tunnel is running an older launcher build without /api/auth/verify. Enter your Secret Gist ID + Master PIN or restart Colab to enable PIN verification.',
              );
            }
            await fetchGistAndDecrypt(cleanGist, cleanPin);
            verifiedPin = cleanPin;
          } else {
            if (err instanceof AuthPinRejectedError && err.retryAfter) {
              setLockoutRemainingSec(err.retryAfter);
            }
            throw err;
          }
        }
      }

      const liveState = await verifyLiveServerState(
        pendingHashChallenge.apiUrl,
        pendingHashChallenge.token,
      );
      const cleanGist = sanitizeGistId(challengeGistInput);
      const metaUpdate: Partial<SavedBridgeMeta> | undefined =
        pendingHashChallenge.role === 'admin' && cleanGist
          ? {
              gistId: cleanGist,
              lastHostLabel: pendingHashChallenge.hostLabel,
            }
          : undefined;

      onConnect(
        {
          mode: 'real',
          apiUrl: pendingHashChallenge.apiUrl,
          token: pendingHashChallenge.token,
          gistId: metaUpdate?.gistId,
        },
        metaUpdate,
        verifiedPin,
        liveState,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to verify bridge link credentials.',
      );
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

      let metaUpdate: Partial<SavedBridgeMeta>;
      if (rememberGist) {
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
        metaUpdate = {
          gistId,
          lastHostLabel:
            endpoint.url !== 'offline://cached'
              ? extractHostLabel(endpoint.url)
              : savedMeta?.lastHostLabel,
          webAuthnEnabled: nextWebAuthnEnabled,
          webAuthnCredentialId: nextWebAuthnEnabled ? credId : undefined,
          wrappedPin,
        };
      } else {
        metaUpdate = {
          gistId: '',
          lastHostLabel: undefined,
          webAuthnEnabled: false,
          webAuthnCredentialId: undefined,
          wrappedPin: undefined,
        };
      }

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
    if (lockoutRemainingSec > 0) {
      setError(`Too many incorrect PIN attempts. Wait ${lockoutRemainingSec}s before retrying.`);
      return;
    }

    setError(null);
    setOfflineNotice(null);
    const cleanUrl = normalizeApiUrl(directUrl);
    const cleanToken = directToken.trim();
    if (!cleanUrl || !cleanToken) {
      setError('Provide both the Colab tunnel URL and bridge token (or paste a #api=...&k=... link).');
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
      const authInfo = await checkBridgeAuth(cleanUrl, cleanToken);
      let sessionPin: string | undefined;

      if (authInfo.role === 'admin' && authInfo.pin_required) {
        const cleanPin = directPin.trim();
        if (!cleanPin) {
          throw new Error('Admin bridge tokens require your Master PIN.');
        }
        try {
          await verifyBridgeMasterPin(cleanUrl, cleanToken, cleanPin);
          sessionPin = cleanPin;
        } catch (err) {
          if (err instanceof AuthEndpointUnavailableError) {
            const cleanGist = sanitizedPreview;
            if (!cleanGist) {
              throw new Error(
                'Older Colab tunnel does not support direct PIN check. Sign in via Secret Gist + PIN instead.',
              );
            }
            await fetchGistAndDecrypt(cleanGist, cleanPin);
            sessionPin = cleanPin;
          } else {
            if (err instanceof AuthPinRejectedError && err.retryAfter) {
              setLockoutRemainingSec(err.retryAfter);
            }
            throw err;
          }
        }
      }

      const liveState = await verifyLiveServerState(cleanUrl, cleanToken);
      // Ephemeral tunnel connection: never persists raw token or apiUrl to localStorage.
      onConnect(
        {
          mode: 'real',
          apiUrl: cleanUrl,
          token: cleanToken,
          gistId: savedMeta?.gistId || undefined,
        },
        undefined,
        sessionPin,
        liveState,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to verify Colab tunnel credentials.',
      );
    } finally {
      setLoading(false);
    }
  };

  const snapState = cachedSnapshot?.state ?? null;
  const snapPlayers = cachedSnapshot?.playersOverview?.known ?? [];
  const snapLogs = snapState?.logs?.lines?.slice(-12) ?? [];
  const hasSavedDevice = Boolean(savedMeta?.gistId || savedMeta?.wrappedPin || snapState);
  const hasPasskey = Boolean(
    savedMeta?.webAuthnEnabled &&
      savedMeta?.webAuthnCredentialId &&
      savedMeta?.gistId &&
      savedMeta?.wrappedPin,
  );

  return (
    <div className="relative min-h-[100dvh] w-full bg-[#f4f5f2] dark:bg-[#090d0c] text-[#141816] dark:text-[#eef2f0] overflow-x-hidden flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Subtle Architectural Grid Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div
          className="absolute inset-0 opacity-[0.035] dark:opacity-[0.055]"
          style={{
            backgroundImage:
              'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_0%,#f4f5f2_78%)] dark:bg-[radial-gradient(ellipse_at_top,transparent_0%,#090d0c_78%)]" />
      </div>

      {/* Top Utility Header */}
      <header className="relative z-10 w-full max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 dark:bg-teal-500 text-white dark:text-[#090d0c]">
            <Terminal className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="text-base sm:text-lg font-extrabold tracking-tight leading-tight">
              MC 26.3 Remote
            </div>
            <p className="text-[11.5px] text-[#525c57] dark:text-[#8ea198]">
              Fabric 26.3 · Geyser &amp; Floodgate · Playit.gg · IST
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton compact />
          {hasSavedDevice && onForgetDevice && (
            <button
              type="button"
              onClick={onForgetDevice}
              title="Wipe remembered Gist ID, passkey, and cached snapshot from this browser"
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-rose-500/25 dark:border-rose-400/25 bg-white/80 dark:bg-[#151b19]/90 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Forget Device</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-[#dfe3dc] dark:border-[#24302b] bg-white/90 dark:bg-[#151b19]/90 text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white transition-colors"
          >
            {theme === 'light' ? (
              <Moon key="moon-l" className="h-4 w-4 mc-icon-swap" />
            ) : (
              <Sun key="sun-l" className="h-4 w-4 mc-icon-swap" />
            )}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#dfe3dc] dark:border-[#24302b] bg-white/90 dark:bg-[#151b19]/90 px-3 py-1.5 text-xs font-bold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#1d2622] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Resume Session</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Two-Column Portal */}
      <main className="relative z-10 w-full max-w-6xl mx-auto my-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Strictly Gated Console Sign-In Portal */}
        <section
          style={{ '--stagger-i': 0 } as React.CSSProperties}
          className="mc-stagger lg:col-span-6 rounded-2xl bg-white/95 dark:bg-[#131917]/95 backdrop-blur-sm border border-[#dfe3dc] dark:border-[#24302b] p-5 sm:p-7 shadow-lg shadow-black/[0.03] dark:shadow-black/30 flex flex-col justify-between transition-all duration-200"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#141816] dark:text-[#f2f6f4]">
                  {pendingHashChallenge
                    ? pendingHashChallenge.role === 'viewer'
                      ? 'Friend Read-Only Invitation'
                      : 'Admin Security Verification'
                    : 'Sign in to Server Console'}
                </h1>
                <p className="text-xs sm:text-sm text-[#525c57] dark:text-[#94a39c] mt-1 leading-relaxed">
                  {pendingHashChallenge
                    ? pendingHashChallenge.role === 'viewer'
                      ? 'Confirm below to enter the read-only player & map dashboard.'
                      : 'Direct link detected and cleared from your URL bar. Verify your Master PIN to unlock admin access.'
                    : 'Unlock with your encrypted GitHub Secret Vault or verify an active Colab tunnel with your Master PIN.'}
                </p>
              </div>
              <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-teal-700/20 dark:border-teal-400/25 bg-teal-50 dark:bg-teal-500/10 text-teal-700 dark:text-teal-300">
                <ShieldCheck className="h-5 w-5" />
              </div>
            </div>

            {verifyingHash && (
              <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-teal-600/30 bg-teal-50 dark:bg-teal-500/15 px-3.5 py-3 text-xs font-semibold text-teal-800 dark:text-teal-200">
                <RefreshCw className="h-4 w-4 animate-spin shrink-0" />
                <span>Inspecting bridge link challenge (hash stripped from URL)...</span>
              </div>
            )}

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
                <span className="leading-relaxed">
                  {error}
                  {lockoutRemainingSec > 0 && (
                    <strong className="ml-1 font-mono">({lockoutRemainingSec}s cooldown)</strong>
                  )}
                </span>
              </div>
            )}

            {/* GATED URL HASH CHALLENGE MODE */}
            {pendingHashChallenge ? (
              <form onSubmit={handleChallengeSubmit} className="mt-5 space-y-4">
                <div className="rounded-xl border border-teal-700/25 dark:border-teal-400/25 bg-[#f7faf9] dark:bg-[#0d1412] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 dark:text-teal-300">
                      <Globe className="h-3.5 w-3.5" />
                      <span className="font-mono">{pendingHashChallenge.hostLabel}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {pendingHashChallenge.serverStatus && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            pendingHashChallenge.serverStatus === 'ONLINE'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {pendingHashChallenge.serverStatus}
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          pendingHashChallenge.role === 'viewer'
                            ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                            : 'bg-teal-600/15 text-teal-800 dark:text-teal-300'
                        }`}
                      >
                        {pendingHashChallenge.role === 'viewer' ? 'Viewer Link' : 'Admin Challenge'}
                      </span>
                    </div>
                  </div>

                  {pendingHashChallenge.role === 'viewer' ? (
                    <div className="text-xs text-[#525c57] dark:text-[#9cb0a7] space-y-1 pt-1 border-t border-[#e2e5df] dark:border-[#1e2924]">
                      <p className="font-semibold text-[#141816] dark:text-[#eef2f0]">
                        Permitted in Friend View:
                      </p>
                      <p>
                        View Live 3D World Map, online players, and live server TPS · Commands,
                        settings, and backups remain strictly locked.
                      </p>
                    </div>
                  ) : (
                    <p className="text-[11.5px] text-[#525c57] dark:text-[#9cb0a7] pt-1 border-t border-[#e2e5df] dark:border-[#1e2924]">
                      Bearer credentials stay in volatile RAM only and never auto-connect without verification.
                    </p>
                  )}
                </div>

                {pendingHashChallenge.role === 'admin' && !pendingHashChallenge.pinRequired && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-50 dark:bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                    <span>
                      <code>APP_MASTER_PIN</code> is currently empty in Colab. Confirm below to
                      enter, and consider setting a strong Master PIN in Colab Secrets.
                    </span>
                  </div>
                )}

                {pendingHashChallenge.role === 'admin' && pendingHashChallenge.pinRequired && (
                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="challenge-master-pin"
                          className="text-xs sm:text-sm font-semibold text-[#141816] dark:text-[#eef2f0]"
                        >
                          Master PIN Verification
                        </label>
                        {capsLockOn && (
                          <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                            Caps Lock is ON
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          id="challenge-master-pin"
                          type={showChallengePin ? 'text' : 'password'}
                          value={challengePin}
                          onChange={(e) => setChallengePin(e.target.value)}
                          onKeyUp={handleCapsCheck}
                          placeholder="Enter Colab APP_MASTER_PIN"
                          autoComplete="current-password"
                          autoFocus
                          className="w-full min-h-[46px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] pl-3.5 pr-11 py-2 text-sm text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => setShowChallengePin((v) => !v)}
                          aria-label={showChallengePin ? 'Hide Master PIN' : 'Show Master PIN'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white"
                        >
                          {showChallengePin ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {pendingHashChallenge.legacyBackend && (
                      <div>
                        <label
                          htmlFor="challenge-legacy-gist"
                          className="block text-xs font-semibold text-[#141816] dark:text-[#eef2f0] mb-1.5"
                        >
                          Secret Gist ID (required to verify PIN against older Colab launcher)
                        </label>
                        <input
                          id="challenge-legacy-gist"
                          type="text"
                          value={challengeGistInput}
                          onChange={(e) => setChallengeGistInput(e.target.value)}
                          placeholder="e.g. a1b2c3d4e5f6..."
                          autoComplete="off"
                          className="w-full min-h-[42px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3.5 py-2 text-xs text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-mono"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={loading || lockoutRemainingSec > 0}
                    className="mc-btn-sheen flex-1 min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-500 px-4 py-2.5 text-sm font-bold text-white dark:text-[#090d0c] hover:bg-teal-800 dark:hover:bg-teal-400 disabled:opacity-60"
                  >
                    {loading ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="h-4 w-4" />
                    )}
                    <span>
                      {loading
                        ? 'Authorizing Session...'
                        : pendingHashChallenge.role === 'viewer'
                        ? 'Enter Read-Only Friend View'
                        : pendingHashChallenge.pinRequired
                        ? 'Verify PIN & Unlock Console'
                        : 'Confirm & Open Admin Console'}
                    </span>
                  </button>
                  {onDismissHashChallenge && (
                    <button
                      type="button"
                      onClick={onDismissHashChallenge}
                      disabled={loading}
                      className="min-h-[46px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1a221f] px-4 py-2.5 text-xs font-bold text-[#141816] dark:text-[#eef2f0] hover:bg-[#e8eae4] dark:hover:bg-[#232d29] transition-colors"
                    >
                      Other Sign-In
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <>
                {/* Biometric quick-unlock ONLY if encrypted wrappedPin + Gist Vault exists */}
                {hasPasskey && savedMeta && (
                  <div className="mt-5 rounded-xl border border-teal-700/25 dark:border-teal-400/30 bg-gradient-to-r from-teal-50/90 to-emerald-50/70 dark:from-teal-500/12 dark:to-emerald-500/10 p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-teal-700 dark:text-teal-300 shrink-0" />
                        <p className="text-xs font-bold text-[#141816] dark:text-[#eef2f0]">
                          Trusted Device Passkey Ready
                        </p>
                      </div>
                      <p className="text-[11px] font-mono text-[#525c57] dark:text-[#9cb0a7] truncate mt-0.5">
                        Vault {maskGistId(savedMeta.gistId)}
                        {savedMeta.lastHostLabel ? ` · ${savedMeta.lastHostLabel}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleBiometricUnlock}
                      disabled={loading}
                      className="mc-btn-sheen min-h-[40px] flex items-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-500 px-3.5 py-2 text-xs font-bold text-white dark:text-[#090d0c] hover:bg-teal-800 dark:hover:bg-teal-400 shrink-0 whitespace-nowrap shadow-xs"
                    >
                      <Fingerprint className="h-4 w-4" />
                      <span>Passkey Sign-In</span>
                    </button>
                  </div>
                )}

                {/* Auth Method Switcher with Gliding Thumb */}
                <div className="relative mt-5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#eceee9] dark:bg-[#0b0e0d] p-1 border border-[#dfe3dc] dark:border-[#24302b]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-7px)] rounded-lg bg-white dark:bg-[#1b2320] shadow-xs transition-transform duration-300 mc-spring-transition"
                    style={{
                      transform:
                        bridgeTab === 'direct'
                          ? 'translate3d(calc(100% + 6px), 0, 0)'
                          : 'translate3d(0, 0, 0)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setBridgeTab('gist');
                      setError(null);
                      setOfflineNotice(null);
                    }}
                    className={`relative z-10 min-h-[40px] flex items-center justify-center gap-2 rounded-lg py-2 px-3 text-xs sm:text-sm font-bold active:scale-[0.98] transition-colors whitespace-nowrap ${
                      bridgeTab === 'gist'
                        ? 'text-[#141816] dark:text-white'
                        : 'text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white'
                    }`}
                  >
                    <Github className="h-4 w-4" />
                    <span>Gist Vault + PIN</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBridgeTab('direct');
                      setError(null);
                      setOfflineNotice(null);
                    }}
                    className={`relative z-10 min-h-[40px] flex items-center justify-center gap-2 rounded-lg py-2 px-3 text-xs sm:text-sm font-bold active:scale-[0.98] transition-colors whitespace-nowrap ${
                      bridgeTab === 'direct'
                        ? 'text-[#141816] dark:text-white'
                        : 'text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white'
                    }`}
                  >
                    <Link2 className="h-4 w-4" />
                    <span>Tunnel + PIN</span>
                  </button>
                </div>

                {bridgeTab === 'gist' ? (
                  <form key="gist-form" onSubmit={handleGistSubmit} className="mc-anim-fade-up mt-4 space-y-3.5">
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
                        placeholder="Paste 32-char Gist ID or full gist.github.com URL"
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
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="bridge-master-pin"
                          className="text-xs sm:text-sm font-semibold text-[#141816] dark:text-[#eef2f0]"
                        >
                          Master PIN (AES-256-GCM Decrypt)
                        </label>
                        {capsLockOn && (
                          <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                            Caps Lock is ON
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          id="bridge-master-pin"
                          type={showPin ? 'text' : 'password'}
                          value={pin}
                          onChange={(e) => setPin(e.target.value)}
                          onKeyUp={handleCapsCheck}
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

                    <div className="space-y-2 pt-0.5">
                      <label className="flex items-center justify-between gap-3 rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f7f8f6] dark:bg-[#101614] px-3.5 py-2.5 cursor-pointer">
                        <div className="min-w-0">
                          <span className="block text-xs font-semibold text-[#141816] dark:text-[#eef2f0]">
                            Remember Gist ID on this device
                          </span>
                          <span className="block text-[11px] text-[#525c57] dark:text-[#8ea198]">
                            Stores encrypted vault ID only — Master PIN &amp; tokens stay in RAM
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={rememberGist}
                          onChange={(e) => setRememberGist(e.target.checked)}
                          className="h-4 w-4 accent-teal-700 dark:accent-teal-400 rounded cursor-pointer shrink-0"
                        />
                      </label>

                      {rememberGist && webAuthnSupport !== 'unavailable' && (
                        <label
                          htmlFor="webauthn-toggle"
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f7f8f6] dark:bg-[#101614] px-3.5 py-2.5 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Fingerprint className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                            <div className="min-w-0">
                              <span className="block text-xs font-semibold text-[#141816] dark:text-[#eef2f0]">
                                Enable Biometric Passkey Unlock
                              </span>
                              <span className="block text-[11px] text-[#525c57] dark:text-[#8ea198]">
                                {webAuthnSupport === 'checking'
                                  ? 'Checking biometric hardware...'
                                  : 'Hardware-gated quick sign-in via TouchID / Windows Hello'}
                              </span>
                            </div>
                          </div>
                          <input
                            id="webauthn-toggle"
                            type="checkbox"
                            checked={webAuthnEnabled}
                            onChange={(e) => setWebAuthnEnabled(e.target.checked)}
                            className="h-4 w-4 accent-teal-700 dark:accent-teal-400 rounded cursor-pointer shrink-0"
                          />
                        </label>
                      )}
                    </div>

                    {webAuthnNotice && (
                      <p className="text-xs text-amber-700 dark:text-amber-300">{webAuthnNotice}</p>
                    )}

                    <ProgressActionButton
                      type="submit"
                      magnetic
                      busy={loading}
                      idleIcon={<KeyRound className="h-4 w-4" />}
                      idleLabel="Unlock & Sign In"
                      busyLabel="Decrypting & Verifying…"
                      doneLabel="Unlocked"
                      className="mc-btn-sheen w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-500 px-4 py-2.5 text-sm font-bold text-white dark:text-[#090d0c] hover:bg-teal-800 dark:hover:bg-teal-400 disabled:opacity-60 shadow-sm shadow-teal-700/15"
                    />
                  </form>
                ) : (
                  <form key="direct-form" onSubmit={handleDirectSubmit} className="mc-anim-fade-up mt-4 space-y-3">
                    <div>
                      <label
                        htmlFor="direct-hash-paste"
                        className="block text-xs font-semibold text-[#141816] dark:text-[#eef2f0] mb-1"
                      >
                        Quick Paste Tunnel Hash (Optional)
                      </label>
                      <input
                        id="direct-hash-paste"
                        type="text"
                        value={directInput}
                        onChange={(e) => handleDirectPaste(e.target.value)}
                        placeholder="#api=https://...trycloudflare.com&k=..."
                        autoComplete="off"
                        className="w-full min-h-[40px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3.5 py-2 text-xs text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-mono"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="direct-api-url"
                          className="block text-xs font-semibold text-[#141816] dark:text-[#eef2f0] mb-1"
                        >
                          Cloudflare Tunnel URL
                        </label>
                        <input
                          id="direct-api-url"
                          type="url"
                          value={directUrl}
                          onChange={(e) => setDirectUrl(e.target.value)}
                          placeholder="https://...trycloudflare.com"
                          autoComplete="off"
                          className="w-full min-h-[42px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] px-3 py-2 text-xs text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-mono"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="direct-api-token"
                          className="block text-xs font-semibold text-[#141816] dark:text-[#eef2f0] mb-1"
                        >
                          Session Token (<code className="font-mono">k</code>)
                        </label>
                        <div className="relative">
                          <input
                            id="direct-api-token"
                            type={showDirectToken ? 'text' : 'password'}
                            value={directToken}
                            onChange={(e) => setDirectToken(e.target.value)}
                            placeholder="Never stored locally"
                            autoComplete="off"
                            className="w-full min-h-[42px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] pl-3 pr-9 py-2 text-xs text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => setShowDirectToken((v) => !v)}
                            aria-label={showDirectToken ? 'Hide token' : 'Show token'}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white"
                          >
                            {showDirectToken ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor="direct-master-pin"
                          className="text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
                        >
                          Master PIN (Required for Admin Token)
                        </label>
                        <span className="text-[10.5px] text-[#7a857f]">
                          Leave blank for Read-Only Friend Token
                        </span>
                      </div>
                      <div className="relative">
                        <input
                          id="direct-master-pin"
                          type={showDirectPin ? 'text' : 'password'}
                          value={directPin}
                          onChange={(e) => setDirectPin(e.target.value)}
                          onKeyUp={handleCapsCheck}
                          placeholder="Enter Colab APP_MASTER_PIN"
                          autoComplete="current-password"
                          className="w-full min-h-[42px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] pl-3.5 pr-11 py-2 text-xs sm:text-sm text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => setShowDirectPin((v) => !v)}
                          aria-label={showDirectPin ? 'Hide Master PIN' : 'Show Master PIN'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white"
                        >
                          {showDirectPin ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || lockoutRemainingSec > 0}
                      className="mc-btn-sheen w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-500 px-4 py-2.5 text-sm font-bold text-white dark:text-[#090d0c] hover:bg-teal-800 dark:hover:bg-teal-400 disabled:opacity-60 shadow-sm shadow-teal-700/15"
                    >
                      {loading ? (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      ) : (
                        <ShieldCheck className="h-4 w-4" />
                      )}
                      <span>
                        {loading ? 'Verifying Credentials...' : 'Verify PIN & Connect Live'}
                      </span>
                    </button>
                  </form>
                )}
              </>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-2 text-xs text-[#525c57] dark:text-[#8ea198]">
            <span className="inline-flex items-center gap-1.5 text-[11px]">
              <Lock className="h-3 w-3 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>Tokens reside in RAM only &amp; wipe on lock or reload</span>
            </span>
            <MagneticButton
              type="button"
              strength={4}
              onClick={onStartDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfe3dc] dark:border-[#24302b] bg-[#f7f8f6] dark:bg-[#0e1412] px-2.5 py-1.5 font-semibold text-[#141816] dark:text-[#eef2f0] hover:border-teal-600/40 dark:hover:border-teal-400/40 hover:text-teal-700 dark:hover:text-teal-300 transition-colors ml-auto"
            >
              <Play className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              <span>Interactive UI Sandbox</span>
            </MagneticButton>
          </div>
        </section>

        {/* Right: Active Offline Archive OR Security & Capabilities Overview */}
        <section
          style={{ '--stagger-i': 2 } as React.CSSProperties}
          className="mc-stagger lg:col-span-6 rounded-2xl bg-white/95 dark:bg-[#131917]/95 backdrop-blur-sm border border-[#dfe3dc] dark:border-[#24302b] p-5 sm:p-7 shadow-lg shadow-black/[0.03] dark:shadow-black/30 flex flex-col justify-between gap-4"
        >
          {snapState ? (
            <>
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
                    <h2 className="text-base font-extrabold text-[#141816] dark:text-[#eef2f0]">
                      Last Recorded Server State
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-50 dark:bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-amber-800 dark:text-amber-300">
                    <History className="h-3 w-3" />
                    <span>
                      {formatSnapshotAge(cachedSnapshot!.recordedAt)} (
                      {formatIstDateTime(cachedSnapshot!.recordedAt, { includeSeconds: false })})
                    </span>
                  </span>
                </div>

                {/* Live-style 4-metric offline summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#101614] p-2.5">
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

                  <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#101614] p-2.5">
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

                  <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#101614] p-2.5">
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

                  <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#101614] p-2.5">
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

                {/* Inline Offline Sub-Tabs */}
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#f4f5f2] dark:bg-[#0b0e0d] p-1 border border-[#e2e5df] dark:border-[#232c28]">
                  {(
                    [
                      { id: 'overview', label: 'Session Info' },
                      { id: 'logs', label: `Console (${snapLogs.length})` },
                      {
                        id: 'players',
                        label: `Players (${snapPlayers.length || snapState.players.length})`,
                      },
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
                  <div
                    key="arch-overview"
                    className="mc-anim-fade-up rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#0f1412] p-3.5 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#525c57] dark:text-[#94a39c]">Java Address</span>
                      <code className="font-mono font-semibold text-sky-700 dark:text-sky-300 truncate">
                        {SERVER_ADDRESSES.javaHost}
                      </code>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#525c57] dark:text-[#94a39c]">Bedrock Address</span>
                      <code className="font-mono font-semibold text-teal-700 dark:text-teal-300 truncate">
                        {SERVER_ADDRESSES.bedrockAddress}
                      </code>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#525c57] dark:text-[#94a39c]">Bedrock Direct IP</span>
                      <code className="font-mono font-semibold text-[#141816] dark:text-[#eef2f0] truncate">
                        {SERVER_ADDRESSES.bedrockFallbackAddress}
                      </code>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#525c57] dark:text-[#94a39c]">Playit / Bedrock Bridge</span>
                      <span className="font-mono font-semibold text-[#141816] dark:text-[#eef2f0]">
                        {snapState.playit_state} · {snapState.bedrock_state}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#525c57] dark:text-[#94a39c]">Last Colab RAM</span>
                      <span className="font-mono font-semibold text-[#141816] dark:text-[#eef2f0]">
                        {snapState.vm_used.toFixed(1)} / {snapState.vm_total.toFixed(1)} GB (
                        {snapState.vm_pct.toFixed(0)}%)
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
                  <div
                    key="arch-logs"
                    className="mc-anim-fade-up rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#0b0f0e] p-3 h-[175px] overflow-y-auto font-mono text-[11px] leading-relaxed text-[#cfd8d3] space-y-0.5"
                  >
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
                  <div
                    key="arch-players"
                    className="mc-anim-fade-up rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#0f1412] p-3 max-h-[175px] overflow-y-auto space-y-1.5"
                  >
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
            <div className="h-full flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center gap-2.5 pb-4 border-b border-[#e2e5df] dark:border-[#232c28]">
                  <Layers className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400 shrink-0" />
                  <div>
                    <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0] leading-tight">
                      End-to-End Encrypted Control Vault
                    </h2>
                    <p className="text-xs text-[#525c57] dark:text-[#8ea198] mt-0.5">
                      Zero-token architecture for Fabric 26.3 + Crossplay administration
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-[#e2e5df] dark:divide-[#232c28]">
                  <div className="py-4 flex items-start gap-3.5">
                    <ShieldCheck className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-[13px] font-bold text-[#141816] dark:text-[#eef2f0]">
                        PIN-Gated Direct &amp; Hash Links
                      </h3>
                      <p className="text-xs text-[#525c57] dark:text-[#94a39c] mt-1 leading-relaxed">
                        Opening a <code className="font-mono text-[11px]">#api=...&amp;k=...</code> tunnel link strips secrets from the
                        address bar and verifies your Master PIN via rate-limited HMAC before opening the console.
                      </p>
                    </div>
                  </div>

                  <div className="py-4 flex items-start gap-3.5">
                    <Github className="h-4.5 w-4.5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-[13px] font-bold text-[#141816] dark:text-[#eef2f0]">
                        AES-256-GCM Secret Gist + Offline Archive
                      </h3>
                      <p className="text-xs text-[#525c57] dark:text-[#94a39c] mt-1 leading-relaxed">
                        Decrypt your rotating Cloudflare bridge URL and offline TPS, chat, and player
                        snapshots directly in browser WebCrypto using PBKDF2-SHA256.
                      </p>
                    </div>
                  </div>

                  <div className="py-4 flex items-start gap-3.5">
                    <Activity className="h-4.5 w-4.5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-[13px] font-bold text-[#141816] dark:text-[#eef2f0]">
                        3D World Map, Ledger Audits &amp; Live Console
                      </h3>
                      <p className="text-xs text-[#525c57] dark:text-[#94a39c] mt-1 leading-relaxed">
                        Explore 3D surface chunks, player trails, grief rollbacks, Modrinth plugins, and
                        rolling Drive backups with friend read-only invitations.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#e2e5df] dark:border-[#232c28]">
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#7a847e] dark:text-[#8ea198] mb-3">
                  Quick Access Workflow
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 text-xs">
                  <div>
                    <span className="font-mono text-[11px] font-bold text-teal-700 dark:text-teal-400">01</span>
                    <div className="font-bold text-[#141816] dark:text-[#eef2f0] mt-0.5">Start Colab</div>
                    <p className="text-[11.5px] text-[#525c57] dark:text-[#8ea198] mt-0.5 leading-snug">
                      Run cell &amp; copy Secret Gist ID or tunnel link
                    </p>
                  </div>
                  <div>
                    <span className="font-mono text-[11px] font-bold text-teal-700 dark:text-teal-400">02</span>
                    <div className="font-bold text-[#141816] dark:text-[#eef2f0] mt-0.5">Verify PIN</div>
                    <p className="text-[11.5px] text-[#525c57] dark:text-[#8ea198] mt-0.5 leading-snug">
                      Decrypt vault or pass server PIN challenge
                    </p>
                  </div>
                  <div>
                    <span className="font-mono text-[11px] font-bold text-teal-700 dark:text-teal-400">03</span>
                    <div className="font-bold text-[#141816] dark:text-[#eef2f0] mt-0.5">Lock Anytime</div>
                    <p className="text-[11.5px] text-[#525c57] dark:text-[#8ea198] mt-0.5 leading-snug">
                      Lock wipes in-memory tokens instantly
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      <div className="relative z-10 w-full max-w-6xl mx-auto mt-3 rounded-2xl border border-[#dfe3dc] dark:border-[#24322e] bg-white/85 dark:bg-[#111917]/85 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="text-[12px] font-bold text-[#141816] dark:text-[#eef2f0] font-mono truncate">
            UI_Minecraft_Server_Launcher.py
          </div>
          <p className="text-[11px] text-[#525c57] dark:text-[#8ea198]">
            API v11 · 5m/1h rolling snapshots &amp; Discord <code className="font-mono">/chatarchive</code>
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopyColabScript()}
            disabled={colabCopyState === 'copying'}
            className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 px-3 py-1.5 text-xs font-bold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 transition-colors disabled:opacity-60"
          >
            {colabCopyState === 'copied' ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>
              {colabCopyState === 'copying'
                ? 'Copying…'
                : colabCopyState === 'copied'
                  ? 'Copied!'
                  : colabCopyState === 'error'
                    ? 'Retry Copy'
                    : 'Copy .py'}
            </span>
          </button>
          <a
            href="./UI_Minecraft_Server_Launcher.py"
            download="UI_Minecraft_Server_Launcher.py"
            className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#161e1b] px-3 py-1.5 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#f4f5f2] dark:hover:bg-[#1b2320] transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download</span>
          </a>
          <a
            href="./UI_Minecraft_Server_Launcher.py"
            target="_blank"
            rel="noreferrer"
            title="Open raw Python script"
            aria-label="Open raw UI_Minecraft_Server_Launcher.py"
            className="min-h-[34px] w-[34px] inline-flex items-center justify-center rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#161e1b] text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <footer className="relative z-10 w-full max-w-6xl mx-auto pt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7a857f] dark:text-[#6f8078]">
        <span>MC 26.3 Remote Control Panel · Client-side WebCrypto Vault</span>
        <span>
          {cachedSnapshot?.recordedAt
            ? `Last cached telemetry: ${formatIstDateTime(cachedSnapshot.recordedAt)}`
            : 'No unencrypted bearer tokens cached on this device'}
        </span>
      </footer>
    </div>
  );
};
