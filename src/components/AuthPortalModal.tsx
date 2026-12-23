import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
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
  checkLocalPlayerEligibility,
  loginLocalAccount,
  registerLocalAccount,
} from '../utils/localAuthStore';

interface AuthPortalModalProps {
  open: boolean;
  initialMode: 'login' | 'register';
  onClose: () => void;
  onAuthenticated: (user: AuthUserProfile) => void;
  onOpenOwnerBridge?: () => void;
}

export const AuthPortalModal: React.FC<AuthPortalModalProps> = ({
  open,
  initialMode,
  onClose,
  onAuthenticated,
  onOpenOwnerBridge,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [edition, setEdition] = useState<MinecraftEdition>('java');
  const [username, setUsername] = useState('');
  const [discordId, setDiscordId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [playerCheck, setPlayerCheck] = useState<{
    rosterLoaded?: boolean;
    joinedServer?: boolean;
    matchedName?: string | null;
    alreadyRegistered?: boolean;
    error?: string;
  }>({});

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
  }, [initialMode, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || mode !== 'register' || username.trim().length < 3) {
      setPlayerCheck({});
      return;
    }
    const result = checkLocalPlayerEligibility(edition, username);
    setPlayerCheck(result);
  }, [open, mode, edition, username]);

  if (!open) return null;

  const normalizedPreview = username.trim()
    ? normalizeMinecraftUsername(username, edition)
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const norm = normalizeMinecraftUsername(username, edition);
    if (!norm.ok) {
      setError(norm.error);
      return;
    }

    const idCheck = validateDiscordId(discordId);
    if (!idCheck.ok) {
      setError(idCheck.error);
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

    if (!password) {
      setError('Enter your website password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await loginLocalAccount({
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
                {mode === 'login' ? 'Player Sign In' : 'Create Player Account'}
              </h2>
              <p className="text-[11px] text-[#525c57] dark:text-[#94a39c] truncate">
                Minecraft username + Discord ID + password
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

          <form onSubmit={handleSubmit} className="space-y-3.5">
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
              {edition === 'bedrock' && (
                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#525c57] dark:text-[#94a39c]">
                  <span>Enter without Floodgate&rsquo;s automatic dot prefix.</span>
                  {normalizedPreview?.ok && (
                    <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">
                      Matched as {normalizedPreview.value.serverName}
                    </span>
                  )}
                </div>
              )}

              {mode === 'register' && username.trim().length >= 3 && (
                <div className="text-[11px] flex items-center gap-1.5 min-h-[16px]">
                  {playerCheck.alreadyRegistered ? (
                    <>
                      <AlertCircle className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                      <span className="text-amber-700 dark:text-amber-300">
                        Already registered on this browser — switch to Sign In.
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
            </div>

            {/* Discord User ID */}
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
              {mode === 'register' && (
                <p className="text-[10.5px] leading-snug text-[#525c57] dark:text-[#94a39c]">
                  In Discord, enable Developer Mode, right-click your profile, and choose <strong>Copy User ID</strong>. Accounts are stored in this browser for static GitHub Pages hosting.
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
