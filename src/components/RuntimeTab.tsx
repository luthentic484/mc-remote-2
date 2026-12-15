import React, { useEffect, useState } from 'react';
import { AlertTriangle, Cpu, MemoryStick, RefreshCw, Save } from 'lucide-react';
import type { IdleMode, ServerSettings, ServerState } from '../types/server';
import { ConfirmModal } from './ConfirmModal';
import {
  AdminOnlyCard,
  FIELD_CLASS,
  LABEL_CLASS,
  SettingsLoadGate,
} from './SettingsShared';

interface RuntimeTabProps {
  state: ServerState;
  settings: ServerSettings | null;
  loading: boolean;
  saving: boolean;
  onReload: () => void;
  onSave: (next: ServerSettings, restart: boolean) => Promise<void>;
  isViewer?: boolean;
}

type RamField = 'min_ram' | 'max_ram';

export const RuntimeTab: React.FC<RuntimeTabProps> = ({
  state,
  settings,
  loading,
  saving,
  onReload,
  onSave,
  isViewer = false,
}) => {
  const [draft, setDraft] = useState<ServerSettings | null>(settings);
  const [numInputs, setNumInputs] = useState<Partial<Record<RamField, string>>>({});
  const [confirmRestart, setConfirmRestart] = useState(false);

  useEffect(() => {
    if (settings) {
      setDraft(settings);
      setNumInputs({});
    }
  }, [settings]);

  if (isViewer) {
    return (
      <AdminOnlyCard
        title="JVM &amp; Colab Idle Settings Are Admin-Only"
        description="You are connected with a Read-Only Friend Link. RAM allocation and Colab auto-sleep policies cannot be modified here."
      />
    );
  }

  if (!draft) {
    return <SettingsLoadGate loading={loading} onReload={onReload} label="JVM & runtime settings" />;
  }

  const getNumInput = (key: RamField) => numInputs[key] ?? String(draft[key]);

  const commitNumField = (key: RamField, min: number, max: number) => {
    const raw = numInputs[key];
    if (raw === undefined) return;
    const parsed = Number(raw.trim());
    const valid = Number.isFinite(parsed) && raw.trim() !== '';
    const clamped = valid ? Math.min(max, Math.max(min, Math.trunc(parsed))) : draft[key];
    setDraft((prev) => (prev ? { ...prev, [key]: clamped } : prev));
    setNumInputs((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const buildNormalizedDraft = (): ServerSettings => {
    const clamp = (key: RamField, min: number, max: number) => {
      const raw = numInputs[key];
      if (raw !== undefined && raw.trim() !== '') {
        const parsed = Number(raw.trim());
        if (Number.isFinite(parsed)) return Math.min(max, Math.max(min, Math.trunc(parsed)));
      }
      return Math.min(max, Math.max(min, Math.trunc(draft[key])));
    };
    const maxRam = clamp('max_ram', 2, 11);
    const minRam = Math.min(maxRam, clamp('min_ram', 1, 11));
    return {
      ...(settings ?? draft),
      idle_mode: draft.idle_mode,
      min_ram: minRam,
      max_ram: maxRam,
    };
  };

  const liveMaxRam =
    numInputs.max_ram !== undefined ? Number(numInputs.max_ram) || draft.max_ram : draft.max_ram;
  const ramWarning = liveMaxRam >= 9;

  const handleSaveClick = () => {
    const next = buildNormalizedDraft();
    setDraft(next);
    setNumInputs({});
    if (state.status !== 'OFFLINE') {
      setConfirmRestart(true);
    } else {
      void onSave(next, true);
    }
  };

  return (
    <div className="space-y-4">
      <section
        aria-label="JVM memory and Colab idle policy"
        className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700/10 dark:bg-teal-400/15 border border-teal-700/20 dark:border-teal-400/25 text-teal-700 dark:text-teal-300">
              <MemoryStick className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                JVM Memory &amp; Colab Idle Policy
              </h2>
              <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
                Manage 12.7 GB Colab VM heap boundaries and empty-server sleep behavior
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onReload}
            disabled={loading || saving}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3.5 py-2 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Reload</span>
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          {/* Live Runtime Footprint Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
                Colab VM RAM
              </div>
              <div className="mt-1 text-base font-mono font-bold text-[#141816] dark:text-white">
                {state.vm_used.toFixed(1)} / {state.vm_total.toFixed(1)} GB ({state.vm_pct.toFixed(0)}%)
              </div>
            </div>
            <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
                Active Java RSS &amp; Heap
              </div>
              <div className="mt-1 text-base font-mono font-bold text-[#141816] dark:text-white truncate">
                {state.java_rss} · {state.heap}
              </div>
            </div>
            <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c] flex items-center gap-1">
                <Cpu className="h-3 w-3" />
                <span>Idle Status &amp; Cutoff</span>
              </div>
              <div className="mt-1 text-base font-mono font-bold text-[#141816] dark:text-white truncate">
                {state.idle_label} · {state.rem_stop}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="cfg-idle" className={LABEL_CLASS}>
                Colab Idle Mode
              </label>
              <select
                id="cfg-idle"
                value={draft.idle_mode}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev ? { ...prev, idle_mode: e.target.value as IdleMode } : prev,
                  )
                }
                className={FIELD_CLASS}
              >
                <option value="pause">Pause 60s (Empty Sleep)</option>
                <option value="always">Always Run (AFK / Farms)</option>
                <option value="40m">40m Empty Auto-Stop</option>
              </select>
            </div>

            <div>
              <label htmlFor="cfg-min-ram" className={LABEL_CLASS}>
                Min RAM GB (1–11)
              </label>
              <input
                id="cfg-min-ram"
                type="number"
                min={1}
                max={11}
                value={getNumInput('min_ram')}
                onChange={(e) => setNumInputs((p) => ({ ...p, min_ram: e.target.value }))}
                onBlur={() => commitNumField('min_ram', 1, 11)}
                className={`${FIELD_CLASS} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="cfg-max-ram" className={LABEL_CLASS}>
                Max RAM GB (2–11)
              </label>
              <input
                id="cfg-max-ram"
                type="number"
                min={2}
                max={11}
                value={getNumInput('max_ram')}
                onChange={(e) => setNumInputs((p) => ({ ...p, max_ram: e.target.value }))}
                onBlur={() => commitNumField('max_ram', 2, 11)}
                className={`${FIELD_CLASS} font-mono tabular-nums`}
              />
            </div>
          </div>

          {ramWarning && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-amber-700/30 dark:border-amber-400/40 bg-amber-50 dark:bg-amber-500/15 px-3.5 py-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200"
            >
              <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
              <span>
                <strong>OOM Warning:</strong> Setting Max RAM to {liveMaxRam} GB leaves minimal
                headroom for Linux, Playit, and Geyser on a 12.7 GB Colab VM (7–8 GB recommended).
              </span>
            </div>
          )}
        </div>

        <div className="p-4 sm:p-5 border-t border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614] flex justify-end">
          <button
            type="button"
            onClick={handleSaveClick}
            disabled={saving}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-5 py-2.5 text-sm font-bold text-white transition-colors disabled:opacity-50 whitespace-nowrap shadow-sm"
          >
            <Save className="h-4 w-4" />
            <span>Save &amp; Apply Runtime</span>
          </button>
        </div>
      </section>

      <ConfirmModal
        open={confirmRestart}
        title="Save Runtime Settings & Restart?"
        description="JVM heap size and idle policy require restarting Minecraft and syncing configuration to Google Drive."
        confirmLabel="Save, Sync & Restart"
        tone="warning"
        busy={saving}
        onCancel={() => setConfirmRestart(false)}
        onConfirm={async () => {
          setConfirmRestart(false);
          const next = buildNormalizedDraft();
          setDraft(next);
          setNumInputs({});
          await onSave(next, true);
        }}
      />
    </div>
  );
};
