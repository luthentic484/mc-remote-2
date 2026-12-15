import React, { useEffect, useState } from 'react';
import { CalendarClock, Save } from 'lucide-react';
import type { ScheduleConfig } from '../types/server';
import { AdminOnlyCard } from './SettingsShared';

interface AutomationTabProps {
  schedules: ScheduleConfig | null;
  saving: boolean;
  onSave: (next: ScheduleConfig) => Promise<void>;
  isViewer?: boolean;
}

export const AutomationTab: React.FC<AutomationTabProps> = ({
  schedules,
  saving,
  onSave,
  isViewer = false,
}) => {
  const [schedDraft, setSchedDraft] = useState<ScheduleConfig>({
    auto_restart_hours: 0,
    stop_warning_min: 10,
    weather_clear_min: 0,
    announce_min: 0,
    announce_text: 'Use /sethome or check your map! Backup syncs run automatically.',
  });

  useEffect(() => {
    if (schedules) {
      setSchedDraft({ ...schedules });
    }
  }, [schedules]);

  if (isViewer) {
    return (
      <AdminOnlyCard
        title="Scheduled Automation Is Admin-Only"
        description="You are connected with a Read-Only Friend Link. Scheduled restarts, weather clears, and broadcasts cannot be edited here."
      />
    );
  }

  return (
    <section
      aria-label="Scheduled Tasks and Broadcasts"
      className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden"
    >
      <div className="p-4 sm:p-5 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700/10 dark:bg-teal-400/15 border border-teal-700/20 dark:border-teal-400/25 text-teal-700 dark:text-teal-300">
            <CalendarClock className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
              Scheduled Tasks &amp; Broadcasts
            </h2>
            <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
              Executed automatically by the Colab watchdog with zero extra server mods or RAM
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              key: 'auto_restart_hours' as const,
              label: 'Auto-Restart (hours)',
              hint: '0 = disabled (recommended 4–8h)',
              max: 24,
            },
            {
              key: 'stop_warning_min' as const,
              label: 'Stop Warning (min)',
              hint: 'Warn players before Colab idle shutdown',
              max: 60,
            },
            {
              key: 'weather_clear_min' as const,
              label: 'Weather Clear (min)',
              hint: '0 = disabled · Clear rain every N min',
              max: 1440,
            },
            {
              key: 'announce_min' as const,
              label: 'Broadcast Interval (min)',
              hint: '0 = disabled · Repeat /say notice',
              max: 1440,
            },
          ].map((item) => (
            <label
              key={item.key}
              className="block rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] p-3"
            >
              <div className="text-xs font-bold text-[#141816] dark:text-[#eef2f0]">
                {item.label}
              </div>
              <input
                type="number"
                min={0}
                max={item.max}
                value={schedDraft[item.key]}
                onChange={(e) => {
                  const val = Math.max(0, Math.min(item.max, Number(e.target.value) || 0));
                  setSchedDraft((prev) => ({ ...prev, [item.key]: val }));
                }}
                className="mt-2 w-full rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-3 py-1.5 text-sm font-mono font-semibold text-[#141816] dark:text-white"
              />
              <div className="mt-1 text-[11px] text-[#525c57] dark:text-[#94a39c]">{item.hint}</div>
            </label>
          ))}
        </div>

        <label className="block rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] p-3">
          <div className="text-xs font-bold text-[#141816] dark:text-[#eef2f0]">
            Auto-Announcement Message
          </div>
          <input
            type="text"
            maxLength={200}
            value={schedDraft.announce_text}
            onChange={(e) =>
              setSchedDraft((prev) => ({ ...prev, announce_text: e.target.value }))
            }
            placeholder="Reminder shown via server /say..."
            className="mt-2 w-full rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-3 py-2 text-sm text-[#141816] dark:text-white"
          />
        </label>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onSave(schedDraft)}
            disabled={saving}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 px-4 py-2 text-xs sm:text-sm font-bold text-white dark:text-[#0b0e0d] transition-colors disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving Schedules...' : 'Save Schedules'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
