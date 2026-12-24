import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  Gamepad2,
  Home,
  Loader2,
  LogOut,
  Pencil,
  Shield,
  Smartphone,
  User,
} from 'lucide-react';
import type { AdminNotification, AuthUserProfile } from '../types/server';
import { normalizeMinecraftUsername, type MinecraftEdition } from '../utils/authValidation';
import { formatIstDateTime } from '../utils/istTime';

interface UserProfileMenuProps {
  user: AuthUserProfile;
  isCloud: boolean;
  notifications?: AdminNotification[];
  unreadCount?: number;
  onRefreshNotifications?: () => void;
  onMarkNotificationsRead?: () => void;
  onUpdateProfile: (input: {
    edition: MinecraftEdition;
    username: string;
  }) => Promise<{ ok: true; user: AuthUserProfile } | { ok: false; error: string }>;
  onOpenHome?: () => void;
  onSignOut: () => void;
  compact?: boolean;
}

export const UserProfileMenu: React.FC<UserProfileMenuProps> = ({
  user,
  isCloud,
  notifications = [],
  unreadCount = 0,
  onRefreshNotifications,
  onMarkNotificationsRead,
  onUpdateProfile,
  onOpenHome,
  onSignOut,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [editingIgn, setEditingIgn] = useState(false);
  const [edition, setEdition] = useState<MinecraftEdition>(user.edition);
  const [ignInput, setIgnInput] = useState(user.ignLinked === false ? '' : user.inGameName);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const isAdmin = user.role === 'admin';
  const displayName =
    user.ignLinked === false
      ? user.discordUsername || user.inGameName || 'Player'
      : user.inGameName || user.discordUsername || 'Player';
  const initial = (displayName[0] || 'P').toUpperCase();

  useEffect(() => {
    setEdition(user.edition);
    setIgnInput(user.ignLinked === false ? '' : user.inGameName);
  }, [user.edition, user.inGameName, user.ignLinked]);

  useEffect(() => {
    if (!open) return;
    onRefreshNotifications?.();
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onRefreshNotifications]);

  const handleSaveIgn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMsg(null);
    const norm = normalizeMinecraftUsername(ignInput, edition);
    if (!norm.ok) {
      setSaveMsg({ kind: 'err', text: norm.error });
      return;
    }
    setSaving(true);
    try {
      const res = await onUpdateProfile({ edition, username: norm.value.inputName });
      if (!res.ok) {
        setSaveMsg({ kind: 'err', text: res.error });
        return;
      }
      setEditingIgn(false);
      setSaveMsg({ kind: 'ok', text: `Synced as ${res.user.inGameName}.` });
      window.setTimeout(() => setSaveMsg(null), 2600);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Profile menu for ${displayName}`}
        className={`relative inline-flex items-center gap-2 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] hover:bg-[#f4f5f2] dark:hover:bg-[#1c2521] transition-colors shadow-xs ${
          compact ? 'h-9 px-1.5 pr-2' : 'h-9 px-2 pr-2.5'
        }`}
      >
        <span className="relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full overflow-hidden bg-teal-700/15 dark:bg-teal-400/20 text-teal-800 dark:text-teal-200 text-xs font-bold border border-black/10 dark:border-white/10">
          {user.discordAvatarUrl ? (
            <img src={user.discordAvatarUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            initial
          )}
        </span>
        {!compact && (
          <span className="max-w-[110px] truncate text-xs font-bold text-[#141816] dark:text-[#eef2f0]">
            {displayName}
          </span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#7a847e] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
        {isAdmin && unreadCount > 0 && (
          <span
            aria-label={`${unreadCount} unread notifications`}
            className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-extrabold text-[#111614] shadow-xs"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
        {user.ignLinked === false && !(isAdmin && unreadCount > 0) && (
          <span
            aria-label="Link Minecraft username"
            className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-sky-500 ring-2 ring-white dark:ring-[#151b19]"
          />
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-[300px] sm:w-[320px] max-w-[calc(100vw-24px)] rounded-2xl border border-[#dfe4dc] dark:border-[#242e2a] bg-white dark:bg-[#121816] shadow-2xl overflow-hidden z-[120] mc-anim-pop"
        >
          {/* Profile Header */}
          <div className="p-3.5 border-b border-[#e2e5df] dark:border-[#232c28] flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full overflow-hidden bg-teal-700/15 dark:bg-teal-400/20 text-teal-800 dark:text-teal-200 text-sm font-extrabold border border-black/10 dark:border-white/10">
              {user.discordAvatarUrl ? (
                <img src={user.discordAvatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                initial
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-sm font-extrabold text-[#141816] dark:text-white truncate">
                  {user.discordUsername || displayName}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                    isAdmin
                      ? 'bg-teal-700/12 dark:bg-teal-400/20 text-teal-800 dark:text-teal-300'
                      : 'bg-sky-700/10 dark:bg-sky-400/15 text-sky-800 dark:text-sky-300'
                  }`}
                >
                  {isAdmin ? <Shield className="h-2.5 w-2.5" /> : <User className="h-2.5 w-2.5" />}
                  {isAdmin ? 'Admin' : 'Member'}
                </span>
              </div>
              <div className="text-[11px] font-mono text-[#7a847e] dark:text-[#8ea198] truncate">
                Discord ID: {user.discordId}
              </div>
            </div>
          </div>

          {/* Linked Minecraft IGN Section */}
          <div className="p-3.5 border-b border-[#e2e5df] dark:border-[#232c28] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
                Minecraft Account
              </span>
              {!editingIgn && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingIgn(true);
                    setSaveMsg(null);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 dark:text-teal-300 hover:underline"
                >
                  <Pencil className="h-3 w-3" />
                  <span>{user.ignLinked === false ? 'Link Name' : 'Edit'}</span>
                </button>
              )}
            </div>

            {editingIgn ? (
              <form onSubmit={handleSaveIgn} className="space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEdition('java')}
                    className={`h-8 inline-flex items-center justify-center gap-1 rounded-lg border text-[11px] font-bold ${
                      edition === 'java'
                        ? 'border-teal-600/50 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-200'
                        : 'border-[#d6dad2] dark:border-[#2a3530] text-[#525c57] dark:text-[#94a39c]'
                    }`}
                  >
                    <Gamepad2 className="h-3 w-3" />
                    Java
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEdition('bedrock');
                      setIgnInput((prev) => prev.replace(/^\.+/, ''));
                    }}
                    className={`h-8 inline-flex items-center justify-center gap-1 rounded-lg border text-[11px] font-bold ${
                      edition === 'bedrock'
                        ? 'border-sky-600/50 bg-sky-50 dark:bg-sky-500/15 text-sky-800 dark:text-sky-200'
                        : 'border-[#d6dad2] dark:border-[#2a3530] text-[#525c57] dark:text-[#94a39c]'
                    }`}
                  >
                    <Smartphone className="h-3 w-3" />
                    Bedrock
                  </button>
                </div>
                <input
                  type="text"
                  value={ignInput}
                  onChange={(e) =>
                    setIgnInput(
                      edition === 'bedrock' ? e.target.value.replace(/^\.+/, '') : e.target.value,
                    )
                  }
                  placeholder={edition === 'bedrock' ? 'Gamertag (no dot)' : 'Java Username'}
                  className="w-full h-9 rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#0e1312] px-2.5 text-xs font-mono text-[#141816] dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                />
                <div className="flex items-center gap-1.5">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 h-8 inline-flex items-center justify-center gap-1 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-[#07110e] text-xs font-bold disabled:opacity-60"
                  >
                    {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                    <span>Save</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingIgn(false);
                      setIgnInput(user.ignLinked === false ? '' : user.inGameName);
                      setSaveMsg(null);
                    }}
                    className="h-8 px-3 rounded-lg border border-[#d6dad2] dark:border-[#2a3530] text-xs font-semibold text-[#525c57] dark:text-[#94a39c]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#0e1312] px-3 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-mono font-bold text-[#141816] dark:text-white truncate">
                    {user.ignLinked === false ? 'Not linked yet' : user.inGameName}
                  </div>
                  <div className="text-[10.5px] text-[#7a847e] dark:text-[#8ea198]">
                    {user.edition === 'bedrock' ? 'Bedrock Edition' : 'Java Edition'}
                    {isCloud ? ' · Also changeable via /mcname' : ''}
                  </div>
                </div>
                {user.edition === 'bedrock' ? (
                  <Smartphone className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
                ) : (
                  <Gamepad2 className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                )}
              </div>
            )}

            {saveMsg && (
              <p
                className={`text-[11px] font-medium ${
                  saveMsg.kind === 'ok'
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-rose-700 dark:text-rose-300'
                }`}
              >
                {saveMsg.text}
              </p>
            )}
          </div>

          {/* Admin Notifications (Username Changes from Web or Discord Bot) */}
          {isAdmin && isCloud && (
            <div className="p-3.5 border-b border-[#e2e5df] dark:border-[#232c28] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
                  <Bell className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Username Changes</span>
                </span>
                {unreadCount > 0 && onMarkNotificationsRead && (
                  <button
                    type="button"
                    onClick={onMarkNotificationsRead}
                    className="inline-flex items-center gap-1 text-[10.5px] font-bold text-teal-700 dark:text-teal-300 hover:underline"
                  >
                    <CheckCheck className="h-3 w-3" />
                    <span>Mark read</span>
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <p className="text-[11px] text-[#7a847e] dark:text-[#8ea198] py-1">
                  No username changes recorded yet.
                </p>
              ) : (
                <div className="max-h-[180px] overflow-y-auto space-y-1.5 pr-0.5">
                  {notifications.slice(0, 8).map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-lg border px-2.5 py-2 text-[11px] leading-snug ${
                        n.read
                          ? 'border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#0e1312] text-[#525c57] dark:text-[#94a39c]'
                          : 'border-amber-500/35 bg-amber-50 dark:bg-amber-500/12 text-amber-950 dark:text-amber-100'
                      }`}
                    >
                      <p className="font-medium">{n.message}</p>
                      <div className="mt-1 flex items-center justify-between text-[10px] opacity-75">
                        <span>{n.source === 'discord_bot' ? 'Discord /mcname' : 'Website'}</span>
                        <span className="font-mono">
                          {formatIstDateTime(n.createdAt, { includeSeconds: false })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="p-2 space-y-1">
            {onOpenHome && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onOpenHome();
                }}
                className="w-full h-9 flex items-center gap-2 rounded-xl px-3 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#f4f5f2] dark:hover:bg-[#1c2521] transition-colors"
              >
                <Home className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                <span>Server Overview</span>
              </button>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
              className="w-full h-9 flex items-center gap-2 rounded-xl px-3 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
