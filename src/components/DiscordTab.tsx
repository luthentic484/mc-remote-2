import React, { useEffect, useState } from 'react';
import { Bell, Check, Hash, MessageSquareText, RefreshCw, Send } from 'lucide-react';
import type { ServerSettings } from '../types/server';
import { AdminOnlyCard, SettingsLoadGate, SwitchCard } from './SettingsShared';
import { ProgressActionButton } from './MotionPrimitives';

interface DiscordTabProps {
  settings: ServerSettings | null;
  loading: boolean;
  saving: boolean;
  onReload: () => void;
  onSave: (next: ServerSettings, restart: boolean) => Promise<void>;
  onTestDiscord: () => void;
  onTestChatArchive?: () => void;
  isViewer?: boolean;
}

const DISCORD_TOGGLES: {
  key: 'discord_notify_lifecycle' | 'discord_notify_join_leave' | 'discord_notify_backups';
  defaultVal: boolean;
  label: string;
  hint: string;
}[] = [
  {
    key: 'discord_notify_lifecycle',
    defaultVal: true,
    label: 'Online / Stop / Crash',
    hint: 'Post embeds when the server comes online, syncs stop, or crashes',
  },
  {
    key: 'discord_notify_join_leave',
    defaultVal: true,
    label: 'Player Join & Leave',
    hint: 'Announce Java & Bedrock player sessions (ignores PlayitProbe)',
  },
  {
    key: 'discord_notify_backups',
    defaultVal: false,
    label: 'Backup Synced Alerts',
    hint: 'Post an embed whenever 5m fast or 1h hourly snapshots finish uploading',
  },
];

export const DiscordTab: React.FC<DiscordTabProps> = ({
  settings,
  loading,
  saving,
  onReload,
  onSave,
  onTestDiscord,
  onTestChatArchive,
  isViewer = false,
}) => {
  const [draft, setDraft] = useState<ServerSettings | null>(settings);
  const [webhookInput, setWebhookInput] = useState('');

  useEffect(() => {
    if (settings) {
      setDraft(settings);
      setWebhookInput('');
    }
  }, [settings]);

  if (isViewer) {
    return (
      <AdminOnlyCard
        title="Discord Alerts Are Admin-Only"
        description="You are connected with a Read-Only Friend Link. Webhook preferences and alert triggers cannot be viewed or edited here."
      />
    );
  }

  if (!draft) {
    return <SettingsLoadGate loading={loading} onReload={onReload} label="Discord alert settings" />;
  }

  return (
    <section
      aria-label="Discord webhook alerts"
      className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden"
    >
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-300">
            <Bell className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                Discord Webhook Alerts
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                  draft.discord_configured
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                    : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
                }`}
              >
                {draft.discord_configured
                  ? `Connected (${draft.discord_source === 'secret' ? 'Colab Secret' : 'Colab Form'})`
                  : 'Not Configured in Colab'}
              </span>
            </div>
            <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
              Toggle real-time Discord event embeds without restarting Minecraft
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ProgressActionButton
            type="button"
            magnetic
            onClick={onTestDiscord}
            disabled={loading || saving}
            idleIcon={<Bell className="h-3.5 w-3.5" />}
            idleLabel="Send Test Alert"
            busyLabel="Sending…"
            doneLabel="Alert Sent"
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/15 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors disabled:opacity-50"
          />

          <button
            type="button"
            onClick={onReload}
            disabled={loading || saving}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3 py-1.5 text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Reload</span>
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {!draft.discord_configured && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200 space-y-1">
            <div className="font-bold">How to connect Discord in 60 seconds (Free):</div>
            <div>1. In Discord: Channel Settings → Integrations → Webhooks → New Webhook → Copy URL.</div>
            <div>
              2. In Google Colab: open <strong>Secrets (key icon)</strong> → add{' '}
              <code>DISCORD_WEBHOOK_URL</code> (or paste in Colab form Section 10).
            </div>
            <div>3. Re-run the Colab cell once, then click <strong>Send Test Alert</strong> above.</div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {DISCORD_TOGGLES.map((item) => {
            const checked = draft[item.key] ?? item.defaultVal;
            return (
              <SwitchCard
                key={item.key}
                label={item.label}
                hint={item.hint}
                checked={Boolean(checked)}
                onToggle={() =>
                  setDraft((prev) => (prev ? { ...prev, [item.key]: !checked } : prev))
                }
              />
            );
          })}
        </div>
        {/* Permanent In-Game Chat Archive Channel */}
        <div className="pt-4 border-t border-[#e2e5df] dark:border-[#232c28] space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 flex-1 min-w-0">
              <div className="h-9 w-9 shrink-0 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-700 dark:text-sky-300 flex items-center justify-center">
                <MessageSquareText className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                    Permanent Chat Archive Channel
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                      draft.chat_archive_webhook_configured || draft.chat_archive_channel_id
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                        : 'bg-[#f4f5f2] text-[#525c57] border-[#d6dad2] dark:bg-[#1b2320] dark:text-[#94a39c] dark:border-[#2a3530]'
                    }`}
                  >
                    {draft.chat_archive_webhook_configured
                      ? 'Dedicated Webhook'
                      : draft.chat_archive_channel_id
                        ? `Channel #${draft.chat_archive_channel_id}`
                        : 'Not Assigned'}
                  </span>
                </div>
                <p className="text-xs text-[#525c57] dark:text-[#94a39c] mt-0.5">
                  Permanently records every single in-game chat message (player chat + /say) into one Discord channel for security &amp; memories. Switch channels anytime here or with <code className="font-mono font-semibold">/chatarchive</code> in Discord.
                </p>
              </div>
            </div>

            {onTestChatArchive && (
              <ProgressActionButton
                type="button"
                onClick={onTestChatArchive}
                disabled={loading || saving}
                idleIcon={<Send className="h-3.5 w-3.5" />}
                idleLabel="Test Archive"
                busyLabel="Sending…"
                doneLabel="Archived"
                className="shrink-0 self-start min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-sky-200 dark:border-sky-500/30 bg-sky-50 dark:bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-500/25 disabled:opacity-50 whitespace-nowrap"
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SwitchCard
              label="Archive Every Chat Message"
              hint="Log all Java, Bedrock & /say messages permanently (independent of join/leave alerts)"
              checked={Boolean(draft.chat_archive_enabled ?? true)}
              onToggle={() =>
                setDraft((prev) =>
                  prev ? { ...prev, chat_archive_enabled: !(prev.chat_archive_enabled ?? true) } : prev,
                )
              }
            />
            <SwitchCard
              label="Include Joins & Leaves"
              hint="Also write compact join/leave timestamps into the chat archive channel"
              checked={Boolean(draft.chat_archive_include_presence ?? true)}
              onToggle={() =>
                setDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        chat_archive_include_presence: !(prev.chat_archive_include_presence ?? true),
                      }
                    : prev,
                )
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#141816] dark:text-[#eef2f0] flex items-center gap-1.5">
                <Hash className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                <span>Discord Channel ID (for Bot Archive)</span>
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={draft.chat_archive_channel_id ?? ''}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev
                      ? { ...prev, chat_archive_channel_id: e.target.value.replace(/[^0-9]/g, '') }
                      : prev,
                  )
                }
                placeholder="e.g. 1234567890123456789"
                className="w-full min-h-[40px] rounded-xl bg-[#f9faf8] dark:bg-[#111614] border border-[#d6dad2] dark:border-[#2a3530] px-3 py-2 text-xs font-mono text-[#141816] dark:text-[#eef2f0] focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              />
              <span className="block text-[10.5px] text-[#7a847e]">
                Enable Developer Mode in Discord → right-click channel → Copy Channel ID (or use <code>/chatarchive</code>).
              </span>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#141816] dark:text-[#eef2f0]">
                Dedicated Webhook URL (Optional)
              </span>
              <input
                type="password"
                value={webhookInput}
                onChange={(e) => setWebhookInput(e.target.value)}
                placeholder={
                  draft.chat_archive_webhook_configured
                    ? `Saved (${draft.chat_archive_webhook_masked || 'configured'}) — paste to replace`
                    : 'https://discord.com/api/webhooks/...'
                }
                autoComplete="off"
                className="w-full min-h-[40px] rounded-xl bg-[#f9faf8] dark:bg-[#111614] border border-[#d6dad2] dark:border-[#2a3530] px-3 py-2 text-xs font-mono text-[#141816] dark:text-[#eef2f0] focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              />
              <span className="block text-[10.5px] text-[#7a847e]">
                If set, webhooks show each player&apos;s Minecraft avatar &amp; name natively. Leave blank to keep current URL.
              </span>
            </label>
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-5 border-t border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] flex justify-end">
        <button
          type="button"
          onClick={() => {
            const payload: ServerSettings = {
              ...(settings ?? draft),
              discord_notify_lifecycle: draft.discord_notify_lifecycle,
              discord_notify_join_leave: draft.discord_notify_join_leave,
              discord_notify_backups: draft.discord_notify_backups,
              chat_archive_enabled: draft.chat_archive_enabled ?? true,
              chat_archive_include_presence: draft.chat_archive_include_presence ?? true,
              chat_archive_channel_id: draft.chat_archive_channel_id ?? '',
            };
            if (webhookInput.trim()) {
              payload.chat_archive_webhook_url = webhookInput.trim();
            }
            void onSave(payload, false);
          }}
          disabled={saving}
          className="mc-btn-sheen w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
        >
          <Check className="h-4 w-4" />
          <span>Save Alert &amp; Archive Settings</span>
        </button>
      </div>
    </section>
  );
};
