import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Gamepad2,
  Loader2,
  LogIn,
  Smartphone,
  UserPlus,
  X,
} from 'lucide-react';
import type { AuthUserProfile } from '../types/server';
import {
  normalizeMinecraftUsername,
  validateDiscordId,
  validateWebsitePassword,
  type MinecraftEdition,
} from '../utils/authValidation';
import {
  checkCloudPlayerEligibility,
  fetchCloudAuthStatus,
  fetchDiscordAuthUrl,
  loginCloudAccount,
  probeAuthBackend,
  type AuthBackendProbe,
  type CloudAuthStatus,
} from '../utils/cloudAuthClient';
import {
  buildDiscordAuthProfile,
  fetchDiscordAuthStatus,
  fetchDiscordAuthUrl as fetchExpressDiscordAuthUrl,
} from '../utils/discordAuth';
import {
  checkLocalPlayerEligibility,
  loginLocalAccount,
  registerLocalAccount,
} from '../utils/localAuthStore';

interface AuthPortalModalProps {
  open: boolean;
  initialMode: 'login' | 'register';
  cloudStatus: CloudAuthStatus | null;
  onCloudStatusRecovered?: (status: CloudAuthStatus) => void;
  onClose: () => void;
  onAuthenticated: (user: AuthUserProfile) => void;
  onOpenOwnerBridge?: () => void;
}

const DiscordIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
  </svg>
);

export const AuthPortalModal: React.FC<AuthPortalModalProps> = ({
  open,
  initialMode,
  cloudStatus,
  onCloudStatusRecovered,
  onClose,
  onAuthenticated,
  onOpenOwnerBridge,
}) => {
  const [probeResult, setProbeResult] = useState<AuthBackendProbe | null>(null);
  const [probingAuth, setProbingAuth] = useState(false);

  const effectiveCloudStatus =
    cloudStatus ?? (probeResult?.kind === 'cloudflare' ? probeResult.status : null);
  const isCloud = Boolean(effectiveCloudStatus?.backend === 'cloudflare');
  const expressDiscordReady = Boolean(
    !isCloud && probeResult?.kind === 'express' && probeResult.configured,
  );

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [edition, setEdition] = useState<MinecraftEdition>('java');
  const [username, setUsername] = useState('');
  const [discordId, setDiscordId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordLogin, setShowPasswordLogin] = useState(false);

  const [discordLoading, setDiscordLoading] = useState(false);
  const popupRef = useRef<Window | null>(null);
  const popupPollRef = useRef<number | null>(null);
  const finishingRef = useRef(false);

  const [playerCheck, setPlayerCheck] = useState<{
    rosterLoaded?: boolean;
    joinedServer?: boolean;
    matchedName?: string | null;
    alreadyRegistered?: boolean;
    error?: string;
  }>({});

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopPopupPoll = useCallback(() => {
    if (popupPollRef.current !== null) {
      window.clearInterval(popupPollRef.current);
      popupPollRef.current = null;
    }
    popupRef.current = null;
  }, []);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
    setShowPasswordLogin(false);
  }, [initialMode, open]);

  useEffect(() => {
    if (!open) {
      stopPopupPoll();
      setDiscordLoading(false);
      finishingRef.current = false;
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, stopPopupPoll]);

  useEffect(() => {
    if (!open || cloudStatus) return;
    let cancelled = false;
    setProbingAuth(true);
    void probeAuthBackend()
      .then((probe) => {
        if (cancelled) return;
        setProbeResult(probe);
        if (probe.kind === 'cloudflare') {
          onCloudStatusRecovered?.(probe.status);
        }
      })
      .finally(() => {
        if (!cancelled) setProbingAuth(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, cloudStatus, onCloudStatusRecovered]);

  const finishDiscordVerification = useCallback(async () => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    stopPopupPoll();
    try {
      if (isCloud) {
        const status = await fetchCloudAuthStatus({ force: true });
        if (status?.authenticated && status.user) {
          setDiscordLoading(false);
          setError(null);
          onAuthenticated(status.user);
          return;
        }
        // Fallback for legacy pending cookie flow
        const loginRes = await loginCloudAccount({ mode: 'discord' });
        setDiscordLoading(false);
        if (loginRes.ok) {
          setError(null);
          onAuthenticated(loginRes.user);
          return;
        }
        setError(loginRes.error || 'Discord sign-in was cancelled or did not complete.');
        return;
      }

      const exp = await fetchDiscordAuthStatus();
      setProbeResult({
        kind: 'express',
        connected: exp.connected,
        configured: exp.configured,
        user: exp.user,
      });
      setDiscordLoading(false);
      if (exp.connected && exp.user) {
        setError(null);
        const norm = username.trim() ? normalizeMinecraftUsername(username, edition) : null;
        onAuthenticated(
          buildDiscordAuthProfile(exp.user, {
            edition,
            inGameName: norm?.ok ? norm.value.inputName : undefined,
            serverMatchName: norm?.ok ? norm.value.serverName : undefined,
          }),
        );
        return;
      }
      setError('Discord sign-in was cancelled or did not complete.');
    } finally {
      finishingRef.current = false;
    }
  }, [edition, isCloud, onAuthenticated, stopPopupPoll, username]);

  useEffect(() => {
    if (!open) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (popupRef.current && event.source !== popupRef.current) return;
      const data = event.data as { type?: string; message?: string; error?: string } | null;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'OAUTH_AUTH_SUCCESS') {
        void finishDiscordVerification();
      } else if (data.type === 'OAUTH_AUTH_ERROR') {
        stopPopupPoll();
        setDiscordLoading(false);
        setError(data.message || data.error || 'Discord verification failed.');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [open, finishDiscordVerification, stopPopupPoll]);

  useEffect(() => {
    if (!open || mode !== 'register' || username.trim().length < 3) {
      setPlayerCheck({});
      return;
    }
    if (!isCloud) {
      setPlayerCheck(checkLocalPlayerEligibility(edition, username));
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void checkCloudPlayerEligibility(edition, username).then((res) => {
        if (!cancelled) setPlayerCheck(res);
      });
    }, 260);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, mode, edition, username, isCloud]);

  if (!open) return null;

  const normalizedPreview = username.trim()
    ? normalizeMinecraftUsername(username, edition)
    : null;

  const startDiscordPopup = async (pendingProfile?: {
    edition: MinecraftEdition;
    username: string;
  }) => {
    setError(null);
    finishingRef.current = false;
    setDiscordLoading(true);

    let activeCloud = effectiveCloudStatus;
    let latestProbe = probeResult;
    if (!activeCloud) {
      latestProbe = await probeAuthBackend();
      setProbeResult(latestProbe);
      if (latestProbe.kind === 'cloudflare') {
        activeCloud = latestProbe.status;
        onCloudStatusRecovered?.(latestProbe.status);
      }
    }

    if (activeCloud?.backend === 'cloudflare') {
      if (!activeCloud.d1Configured) {
        setDiscordLoading(false);
        setError(
          'Cloudflare Worker is running, but the D1 database binding "DB" is missing. Check your Cloudflare Worker bindings.',
        );
        return;
      }
      if (!activeCloud.discordConfigured) {
        setDiscordLoading(false);
        setError(
          'Cloudflare Worker is running, but DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET are missing in Worker Variables & Secrets.',
        );
        return;
      }
      const res = await fetchDiscordAuthUrl(pendingProfile);
      if (!res.ok) {
        setDiscordLoading(false);
        setError(res.error);
        return;
      }
      const popup = window.open(res.url, 'mc_discord_oauth', 'width=520,height=700,noopener=no');
      if (!popup) {
        setDiscordLoading(false);
        setError('Popup blocked by browser. Allow popups for this site and try again.');
        return;
      }
      popupRef.current = popup;
      popupPollRef.current = window.setInterval(() => {
        if (!popupRef.current || popupRef.current.closed) {
          stopPopupPoll();
          void finishDiscordVerification();
        }
      }, 500);
      return;
    }

    if (latestProbe?.kind === 'rate_limited') {
      setDiscordLoading(false);
      const waitNote = latestProbe.retryAfter
        ? ` Retry after ${latestProbe.retryAfter}s.`
        : ' Wait a bit and try again.';
      setError(
        `Cloudflare temporarily rate-limited this site (HTTP 429 — Too Many Requests or daily free-tier Worker/D1 quota reached).${waitNote} You can check Cloudflare Dashboard → Workers & Pages → mc-remote-2 → Metrics/Logs.`,
      );
      return;
    }

    if (latestProbe?.kind === 'server_error') {
      setDiscordLoading(false);
      const ct = latestProbe.contentType.split(';')[0] || 'non-JSON';
      setError(
        `The auth server returned a temporary error (HTTP ${latestProbe.httpStatus}, ${ct}). Try again shortly or check Cloudflare Dashboard → Workers & Pages → mc-remote-2 → Logs.`,
      );
      return;
    }

    if (latestProbe?.kind === 'static_no_api') {
      setDiscordLoading(false);
      const ct = latestProbe.contentType.split(';')[0] || 'non-JSON';
      setError(
        `No auth backend found at ${window.location.origin} (/api/auth/status returned HTTP ${latestProbe.httpStatus}, ${ct}). Open your deployed Cloudflare Worker URL (mc-remote-2), not GitHub Pages or a static site.`,
      );
      return;
    }

    if (latestProbe?.kind === 'network_error') {
      setDiscordLoading(false);
      setError(`Could not reach /api/auth/status (${latestProbe.message}). Check your connection or redeploy mc-remote-2.`);
      return;
    }

    // Express preview Discord OAuth endpoint
    const expRes = await fetchExpressDiscordAuthUrl();
    if (!expRes.ok) {
      setDiscordLoading(false);
      setError(
        expRes.notConfigured
          ? 'Discord OAuth is not configured on this preview server yet. Use your deployed Cloudflare Worker URL (mc-remote-2), or add DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET in Settings > Secrets.'
          : expRes.error,
      );
      return;
    }
    const popup = window.open(expRes.url, 'mc_discord_oauth', 'width=520,height=700,noopener=no');
    if (!popup) {
      setDiscordLoading(false);
      setError('Popup blocked by browser. Allow popups for this site and try again.');
      return;
    }
    popupRef.current = popup;
    popupPollRef.current = window.setInterval(() => {
      if (!popupRef.current || popupRef.current.closed) {
        stopPopupPoll();
        void finishDiscordVerification();
      }
    }, 500);
  };

  const handleCloudRegisterWithDiscord = () => {
    setError(null);
    const norm = normalizeMinecraftUsername(username, edition);
    if (!norm.ok) {
      setError(norm.error);
      return;
    }
    if (playerCheck.alreadyRegistered) {
      setError('That Minecraft username is already synced. Switch to Sign In and press Continue with Discord.');
      return;
    }
    if (playerCheck.rosterLoaded && !playerCheck.joinedServer) {
      setError('That username was not found in the synced server roster. Join the world once first.');
      return;
    }
    void startDiscordPopup({ edition, username: norm.value.inputName });
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const norm = normalizeMinecraftUsername(username, edition);
    if (!norm.ok) {
      setError(norm.error);
      return;
    }

    if (mode === 'register') {
      const pwCheck = validateWebsitePassword(password);
      if (!pwCheck.ok) {
        setError(pwCheck.error);
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      const idCheck = validateDiscordId(discordId);
      if (!idCheck.ok) {
        setError(idCheck.error);
        return;
      }

      setSubmitting(true);
      try {
        const result = await registerLocalAccount({
          edition,
          username: norm.value.inputName,
          discordId: idCheck.id,
          password,
        });
        if (!result.ok) {
          setError(result.error);
          return;
        }
        onAuthenticated(result.user);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const idCheck = validateDiscordId(discordId);
    if (!idCheck.ok) {
      setError(idCheck.error);
      return;
    }
    if (!password) {
      setError('Enter your website password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = isCloud
        ? await loginCloudAccount({
            mode: 'password',
            edition,
            username: norm.value.inputName,
            discordId: idCheck.id,
            password,
          })
        : await loginLocalAccount({
            edition,
            username: norm.value.inputName,
            discordId: idCheck.id,
            password,
          });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onAuthenticated(result.user);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'login' ? 'Sign in to MC 26.3 SMP' : 'Create player account'}
      className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm overflow-y-auto"
    >
      <div className="relative w-full max-w-md rounded-3xl border border-[#dfe4dc] dark:border-[#242e2a] bg-white dark:bg-[#121816] shadow-2xl overflow-hidden my-auto mc-anim-pop">
        {/* Header */}
        <div className="px-5 pt-5 pb-4 border-b border-[#e2e5df] dark:border-[#232c28] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="./pwa-192x192.png"
              onError={(e) => {
                e.currentTarget.src = './icon.svg';
              }}
              alt=""
              className="h-10 w-10 rounded-xl shadow-sm shrink-0 object-cover border border-black/5 dark:border-white/10"
            />
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[#141816] dark:text-white truncate">
                {mode === 'login' ? 'Player Sign In' : 'Sync Player Account'}
              </h2>
              <p className="text-[11px] text-[#525c57] dark:text-[#94a39c] truncate">
                One-click Discord login synced to your Minecraft IGN
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#525c57] dark:text-[#94a39c] hover:bg-[#f4f5f2] dark:hover:bg-[#1c2521]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#eef0eb] dark:bg-[#0b0f0e] p-1 border border-[#dfe4dc] dark:border-[#232c28]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-all ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#18211e] text-teal-800 dark:text-teal-300 shadow-xs'
                  : 'text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-all ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#18211e] text-teal-800 dark:text-teal-300 shadow-xs'
                  : 'text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Create Account</span>
            </button>
          </div>

          {/* Instant Discord Sign In (always visible on Cloudflare, preview, and while loading) */}
          {mode === 'login' && (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-[#525c57] dark:text-[#94a39c]">
                Press Authorize in Discord and you&rsquo;ll be signed straight in. First-time players can switch to <span className="font-semibold text-[#141816] dark:text-white">Create Account</span> to link their Minecraft name first, or link it right after signing in.
              </p>

              <button
                type="button"
                disabled={discordLoading || probingAuth}
                onClick={() => void startDiscordPopup()}
                className="mc-btn-sheen w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#5865F2] hover:bg-[#4752c4] text-white text-sm font-bold shadow-sm disabled:opacity-60"
              >
                {discordLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Waiting for Discord…</span>
                  </>
                ) : probingAuth ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Checking Discord Sign-In…</span>
                  </>
                ) : (
                  <>
                    <DiscordIcon className="h-4 w-4" />
                    <span>Continue with Discord</span>
                  </>
                )}
              </button>

              {!isCloud && !probingAuth && !expressDiscordReady && probeResult?.kind === 'express' && (
                <p className="text-[11px] leading-snug text-[#525c57] dark:text-[#94a39c] text-center">
                  Preview server detected: add Discord OAuth secrets in Settings, or open your deployed Cloudflare Worker URL (mc-remote-2) for live login.
                </p>
              )}

              {!isCloud && !probingAuth && probeResult?.kind === 'rate_limited' && (
                <p className="text-[11px] leading-snug text-amber-700 dark:text-amber-300 text-center">
                  Cloudflare temporarily rate-limited this site (HTTP 429 — Too Many Requests or daily free-tier Worker/D1 quota reached). Wait a bit and try again, or check Metrics/Logs in Cloudflare.
                </p>
              )}

              {!isCloud && !probingAuth && probeResult?.kind === 'server_error' && (
                <p className="text-[11px] leading-snug text-amber-700 dark:text-amber-300 text-center">
                  Auth server returned HTTP {probeResult.httpStatus}. Try again shortly or check Worker Logs in Cloudflare.
                </p>
              )}

              {!isCloud && !probingAuth && probeResult?.kind === 'static_no_api' && (
                <p className="text-[11px] leading-snug text-amber-700 dark:text-amber-300 text-center">
                  No auth backend responded at this URL (HTTP {probeResult.httpStatus}). Make sure you are on your Cloudflare Worker URL (mc-remote-2).
                </p>
              )}

              {error && !showPasswordLogin && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-50 dark:bg-rose-500/12 px-3 py-2 text-xs text-rose-800 dark:text-rose-200"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowPasswordLogin((v) => !v);
                  setError(null);
                }}
                className="w-full flex items-center justify-center gap-1 pt-1 text-[11px] font-semibold text-[#7a847e] hover:text-[#141816] dark:hover:text-white transition-colors"
              >
                <span>{showPasswordLogin ? 'Hide password login' : 'Legacy password login'}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    showPasswordLogin ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>
          )}

          {/* Create Account = Edition + IGN + Sync with Discord (always visible) */}
          {mode === 'register' && (
            <div className="space-y-3.5">
              {/* Edition Toggle */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
                  Minecraft Edition
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEdition('java');
                      setError(null);
                    }}
                    className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-all ${
                      edition === 'java'
                        ? 'border-teal-600/50 dark:border-teal-400/50 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-200'
                        : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#0e1312] text-[#525c57] dark:text-[#94a39c]'
                    }`}
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>Java Edition</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEdition('bedrock');
                      setUsername((prev) => prev.replace(/^\.+/, ''));
                      setError(null);
                    }}
                    className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-all ${
                      edition === 'bedrock'
                        ? 'border-sky-600/50 dark:border-sky-400/50 bg-sky-50 dark:bg-sky-500/15 text-sky-800 dark:text-sky-200'
                        : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#0e1312] text-[#525c57] dark:text-[#94a39c]'
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>Bedrock Edition</span>
                  </button>
                </div>
              </div>

              {/* In-Game Username */}
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-mc-username"
                  className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]"
                >
                  <span>In-Game Username</span>
                  {edition === 'bedrock' && (
                    <span className="text-[10.5px] normal-case font-semibold text-sky-700 dark:text-sky-300">
                      Without the leading &ldquo;.&rdquo;
                    </span>
                  )}
                </label>
                <input
                  id="auth-mc-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => {
                    const next = e.target.value;
                    setUsername(edition === 'bedrock' ? next.replace(/^\.+/, '') : next);
                  }}
                  placeholder={edition === 'bedrock' ? 'YourGamertag (no dot)' : 'YourJavaName'}
                  className="w-full min-h-[42px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#0e1312] px-3.5 py-2 text-sm font-mono text-[#141816] dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                />
                {edition === 'bedrock' && normalizedPreview?.ok && (
                  <p className="text-[11px] font-mono font-semibold text-sky-700 dark:text-sky-300">
                    Matched on server as {normalizedPreview.value.serverName}
                  </p>
                )}

                {username.trim().length >= 3 && (
                  <div className="text-[11px] flex items-center gap-1.5 min-h-[16px]">
                    {playerCheck.alreadyRegistered ? (
                      <>
                        <AlertCircle className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                        <span className="text-amber-700 dark:text-amber-300">
                          Already registered — switch to Sign In.
                        </span>
                      </>
                    ) : playerCheck.joinedServer ? (
                      <>
                        <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-emerald-700 dark:text-emerald-300">
                          Found on server as <span className="font-mono font-semibold">{playerCheck.matchedName}</span>
                        </span>
                      </>
                    ) : playerCheck.rosterLoaded ? (
                      <>
                        <AlertCircle className="h-3 w-3 text-rose-600 dark:text-rose-400" />
                        <span className="text-rose-700 dark:text-rose-300">
                          Not found in synced server roster — join the world once first.
                        </span>
                      </>
                    ) : null}
                  </div>
                )}

                <p className="text-[11px] text-[#525c57] dark:text-[#94a39c] leading-snug">
                  You can update your Minecraft name anytime from your profile menu or using{' '}
                  <code className="font-mono font-semibold whitespace-nowrap">/mcname</code> in Discord.
                </p>
              </div>

              {error && !showPasswordLogin && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-50 dark:bg-rose-500/12 px-3 py-2 text-xs text-rose-800 dark:text-rose-200"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="button"
                disabled={discordLoading || probingAuth}
                onClick={handleCloudRegisterWithDiscord}
                className="mc-btn-sheen w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#5865F2] hover:bg-[#4752c4] text-white text-sm font-bold shadow-sm disabled:opacity-60"
              >
                {discordLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Syncing with Discord…</span>
                  </>
                ) : (
                  <>
                    <DiscordIcon className="h-4 w-4" />
                    <span>Sync &amp; Continue with Discord</span>
                  </>
                )}
              </button>

              {!isCloud &&
                probeResult?.kind !== 'rate_limited' &&
                probeResult?.kind !== 'server_error' && (
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordLogin((v) => !v);
                    setError(null);
                  }}
                  className="w-full flex items-center justify-center gap-1 pt-1 text-[11px] font-semibold text-[#7a847e] hover:text-[#141816] dark:hover:text-white transition-colors"
                >
                  <span>
                    {showPasswordLogin
                      ? 'Hide local password signup'
                      : 'Use local preview password signup'}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-150 ${
                      showPasswordLogin ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              )}
            </div>
          )}

          {/* Optional collapsible password form (legacy login or local preview signup) */}
          {showPasswordLogin && (
            <form
              onSubmit={handlePasswordSubmit}
              className="space-y-3 pt-3 border-t border-[#e2e5df] dark:border-[#232c28]"
            >
              {/* Edition & IGN are already shown above in Create Account mode — never duplicate them */}
              {mode === 'login' && (
                <>
                  {/* Edition Toggle */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
                      Minecraft Edition
                    </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEdition('java');
                      setError(null);
                    }}
                    className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-all ${
                      edition === 'java'
                        ? 'border-teal-600/50 dark:border-teal-400/50 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-200'
                        : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#0e1312] text-[#525c57] dark:text-[#94a39c]'
                    }`}
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>Java Edition</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEdition('bedrock');
                      setUsername((prev) => prev.replace(/^\.+/, ''));
                      setError(null);
                    }}
                    className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-all ${
                      edition === 'bedrock'
                        ? 'border-sky-600/50 dark:border-sky-400/50 bg-sky-50 dark:bg-sky-500/15 text-sky-800 dark:text-sky-200'
                        : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#0e1312] text-[#525c57] dark:text-[#94a39c]'
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>Bedrock Edition</span>
                  </button>
                </div>
              </div>

              {/* In-Game Username */}
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-mc-username-pw"
                  className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]"
                >
                  <span>In-Game Username</span>
                  {edition === 'bedrock' && (
                    <span className="text-[10.5px] normal-case font-semibold text-sky-700 dark:text-sky-300">
                      Without the leading &ldquo;.&rdquo;
                    </span>
                  )}
                </label>
                <input
                  id="auth-mc-username-pw"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => {
                    const next = e.target.value;
                    setUsername(edition === 'bedrock' ? next.replace(/^\.+/, '') : next);
                  }}
                  placeholder={edition === 'bedrock' ? 'YourGamertag (no dot)' : 'YourJavaName'}
                  className="w-full min-h-[42px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#0e1312] px-3.5 py-2 text-sm font-mono text-[#141816] dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                />
              </div>
                </>
              )}

              {/* Manual Discord ID */}
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-discord-id"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]"
                >
                  Discord User ID
                </label>
                <input
                  id="auth-discord-id"
                  type="text"
                  inputMode="numeric"
                  value={discordId}
                  onChange={(e) => setDiscordId(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="17–20 digit Discord ID"
                  className="w-full min-h-[42px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#0e1312] px-3.5 py-2 text-sm font-mono text-[#141816] dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                />
                {mode === 'register' && !isCloud && (
                  <p className="text-[10.5px] leading-snug text-[#525c57] dark:text-[#94a39c]">
                    Preview mode uses local browser storage. Deploy to Cloudflare to enable live Discord OAuth sync.
                  </p>
                )}
              </div>

              {/* Website Password */}
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-password"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]"
                >
                  Website Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                    className="w-full min-h-[42px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#0e1312] pl-3.5 pr-10 py-2 text-sm text-[#141816] dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7a847e] hover:text-[#141816] dark:hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-password-confirm"
                    className="block text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="auth-password-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full min-h-[42px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#0e1312] px-3.5 py-2 text-sm text-[#141816] dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                  />
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-50 dark:bg-rose-500/12 px-3 py-2 text-xs text-rose-800 dark:text-rose-200"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mc-btn-sheen w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-[#07110e] text-sm font-bold shadow-sm disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{mode === 'login' ? 'Signing In…' : 'Creating Account…'}</span>
                  </>
                ) : (
                  <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                )}
              </button>
            </form>
          )}

          {/* Subtle owner-only link keeping Gist/tunnel plumbing completely out of normal player flow */}
          {onOpenOwnerBridge && (
            <div className="pt-2 border-t border-[#e2e5df] dark:border-[#232c28] text-center">
              <button
                type="button"
                onClick={onOpenOwnerBridge}
                className="text-[11px] font-medium text-[#7a847e] hover:text-teal-700 dark:hover:text-teal-300 transition-colors"
              >
                Server Owner Bridge Connection
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
