import React, { useState } from 'react';
import { AlertCircle, Check, Gamepad2, Loader2, Smartphone, X } from 'lucide-react';
import type { AuthUserProfile } from '../types/server';
import { normalizeMinecraftUsername, type MinecraftEdition } from '../utils/authValidation';
import type { UpdateProfileResult } from '../utils/cloudAuthClient';

interface LinkIgnBannerProps {
  user: AuthUserProfile;
  onSave: (input: {
    edition: MinecraftEdition;
    username: string;
    reason?: string;
  }) => Promise<UpdateProfileResult>;
  onDismiss: () => void;
}

export const LinkIgnBanner: React.FC<LinkIgnBannerProps> = ({ user, onSave, onDismiss }) => {
  const [edition, setEdition] = useState<MinecraftEdition>(user.edition || 'java');
  const [username, setUsername] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const norm = normalizeMinecraftUsername(username, edition);
    if (!norm.ok) {
      setError(norm.error);
      return;
    }
    setSaving(true);
    try {
      const res = await onSave({ edition, username: norm.value.inputName });
      if (!res.ok) setError(res.error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-2.5 sm:mx-4 mt-2.5 rounded-2xl border border-teal-700/25 dark:border-teal-400/35 bg-teal-50/90 dark:bg-teal-500/12 px-4 py-3 flex flex-col lg:flex-row lg:items-center gap-3"
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs sm:text-sm font-bold text-teal-950 dark:text-teal-100">
          Sync your Minecraft in-game name with Discord
        </p>
        <p className="text-[11px] text-teal-900/80 dark:text-teal-200/80">
          Enter your Java username or Bedrock gamertag (without the leading dot). Once linked, later changes require admin approval via your profile or <code className="font-mono font-semibold">/mcname</code>.
        </p>
        {error && (
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <div className="inline-flex rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] p-0.5">
          <button
            type="button"
            onClick={() => setEdition('java')}
            className={`h-8 inline-flex items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold ${
              edition === 'java'
                ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-[#07110e]'
                : 'text-[#525c57] dark:text-[#94a39c]'
            }`}
          >
            <Gamepad2 className="h-3 w-3" />
            Java
          </button>
          <button
            type="button"
            onClick={() => {
              setEdition('bedrock');
              setUsername((prev) => prev.replace(/^\.+/, ''));
            }}
            className={`h-8 inline-flex items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold ${
              edition === 'bedrock'
                ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-[#06121b]'
                : 'text-[#525c57] dark:text-[#94a39c]'
            }`}
          >
            <Smartphone className="h-3 w-3" />
            Bedrock
          </button>
        </div>

        <input
          type="text"
          value={username}
          onChange={(e) =>
            setUsername(edition === 'bedrock' ? e.target.value.replace(/^\.+/, '') : e.target.value)
          }
          placeholder={edition === 'bedrock' ? 'Gamertag (no dot)' : 'YourJavaName'}
          className="h-9 w-44 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#0e1312] px-3 text-xs font-mono text-[#141816] dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600/40"
        />

        <button
          type="submit"
          disabled={saving}
          className="h-9 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 px-3.5 text-xs font-bold text-white dark:text-[#07110e] disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
          <span>Save &amp; Sync</span>
        </button>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Remind me later"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-teal-900/70 dark:text-teal-200/70 hover:bg-black/5 dark:hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
};
