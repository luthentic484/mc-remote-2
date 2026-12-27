import React, { useState } from 'react';
import {
  ArchiveRestore,
  Clock,
  Cloud,
  Download,
  Eye,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import type { ServerState, SnapshotInfo } from '../types/server';
import { formatIstDateTime } from '../utils/istTime';
import { loadFavorites, saveFavorites, toggleFavoriteId } from '../utils/motionPhysics';
import { ConfirmModal } from './ConfirmModal';
import {
  LiquidHeartButton,
  ProgressActionButton,
  SkeletonHandoff,
  SkeletonRows,
  VelocityTiltCard,
} from './MotionPrimitives';

interface BackupsTabProps {
  state: ServerState;
  snapshots: SnapshotInfo[];
  loading: boolean;
  restoring: boolean;
  downloadingName?: string | null;
  onRefresh: () => void;
  onInspectSnapshot: (snap: SnapshotInfo) => void;
  onDownload: (name: string) => Promise<void>;
  onRestore: (name: string) => Promise<void>;
  onSaveFast?: () => void;
  onSaveHourly?: () => void;
  busySave?: boolean;
}

export const BackupsTab: React.FC<BackupsTabProps> = ({
  state,
  snapshots,
  loading,
  restoring,
  downloadingName = null,
  onRefresh,
  onInspectSnapshot,
  onDownload,
  onRestore,
  onSaveFast,
  onSaveHourly,
  busySave = false,
}) => {
  const [pendingRestore, setPendingRestore] = useState<SnapshotInfo | null>(null);
  const [favSnaps, setFavSnaps] = useState<string[]>(() => loadFavorites().backups);
  const isViewer = state.role === 'viewer';

  const toggleFavSnap = (name: string) => {
    setFavSnaps((prev) => {
      const next = toggleFavoriteId(prev, name);
      const all = loadFavorites();
      saveFavorites({ ...all, backups: next });
      return next;
    });
  };

  if (isViewer) {
    return (
      <div className="rounded-2xl border border-sky-700/25 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/10 p-6 text-center space-y-2">
        <div className="text-base font-bold text-sky-900 dark:text-sky-200">
          Snapshots &amp; World Restores Are Admin-Only
        </div>
        <p className="text-xs sm:text-sm text-sky-800/80 dark:text-sky-300/80 max-w-md mx-auto">
          You are connected with a Read-Only Friend Link. World backups and rollback snapshots stay hidden to prevent accidental data loss.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Snapshot Overview Strip */}
      <VelocityTiltCard
        maxDeg={1.6}
        className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-700/10 dark:bg-teal-400/15 border border-teal-700/20 dark:border-teal-400/25 text-teal-700 dark:text-teal-300">
            <Cloud className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
              Google Drive World Snapshots
            </h2>
            <p className="text-xs sm:text-sm text-[#525c57] dark:text-[#94a39c] font-mono tabular-nums mt-0.5 truncate">
              {snapshots.length} / {state.max_snaps} rolling · Last sync:{' '}
              {formatIstDateTime(state.last_sync, { includeSeconds: true })}
            </p>
          </div>
        </div>

        <ProgressActionButton
          type="button"
          magnetic
          busy={loading}
          disabled={restoring}
          idleIcon={<RefreshCw className="h-4 w-4" />}
          idleLabel="Refresh Snapshots"
          busyLabel="Refreshing…"
          doneLabel="Synced"
          onClick={onRefresh}
          className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-4 py-2 text-xs sm:text-sm font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] transition-colors"
        />
      </VelocityTiltCard>

      {/* Dual-Tier Rolling Snapshot Policy (5m Fast + 1h Hourly Anchor) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="h-9 w-9 shrink-0 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-700 dark:text-sky-300 flex items-center justify-center">
                <Clock className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#141816] dark:text-[#eef2f0]">
                  Fast Snapshot ({state.fast_backup_min ?? 5}m)
                </h3>
                <p className="text-xs text-[#525c57] dark:text-[#94a39c] mt-0.5">
                  Disconnect safety net — protects against sudden Colab drops.
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e2e5df] dark:border-[#232c28]">
            <div className="text-[11.5px] font-mono tabular-nums text-[#525c57] dark:text-[#94a39c]">
              Last: <strong className="text-[#141816] dark:text-[#eef2f0]">{state.fast_bk_latest || state.snap_latest || '—'}</strong> · Next: <strong className="text-sky-700 dark:text-sky-300">{state.next_fast_bk || state.next_bk}</strong>
            </div>
            {onSaveFast && (
              <button
                type="button"
                disabled={restoring || busySave}
                onClick={onSaveFast}
                className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-50 dark:bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-500/25 disabled:opacity-45 whitespace-nowrap"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Fast Now</span>
              </button>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="h-9 w-9 shrink-0 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                <ShieldCheck className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#141816] dark:text-[#eef2f0]">
                  Hourly Anchor ({state.hourly_backup_min ?? 60}m)
                </h3>
                <p className="text-xs text-[#525c57] dark:text-[#94a39c] mt-0.5">
                  1-hour grief catch window — untouched by 5m rolling saves.
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e2e5df] dark:border-[#232c28]">
            <div className="text-[11.5px] font-mono tabular-nums text-[#525c57] dark:text-[#94a39c]">
              Last: <strong className="text-[#141816] dark:text-[#eef2f0]">{state.hourly_bk_latest || '—'}</strong> · Next: <strong className="text-amber-700 dark:text-amber-300">{state.next_hourly_bk || '—'}</strong>
            </div>
            {onSaveHourly && (
              <button
                type="button"
                disabled={restoring || busySave}
                onClick={onSaveHourly}
                className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-50 dark:bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/25 disabled:opacity-45 whitespace-nowrap"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Save Hourly Now</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Snapshot List */}
      <section
        aria-label="Available Drive snapshots"
        className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 sm:p-5"
      >
        <SkeletonHandoff
          loading={loading && snapshots.length === 0}
          skeleton={<SkeletonRows count={4} heightClass="h-18" />}
        >
          {snapshots.length > 0 ? (
            <div className="divide-y divide-[#e2e5df] dark:divide-[#232c28]">
              {snapshots.map((snap, idx) => {
                const isDownloading = downloadingName === snap.name;
                const isFav = favSnaps.includes(snap.name);
                return (
                  <div
                    key={snap.name}
                    style={{ '--stagger-i': idx } as React.CSSProperties}
                    className="mc-stagger py-4 first:pt-1 last:pb-1 px-2 -mx-2 rounded-xl hover:bg-[#f7f8f6] dark:hover:bg-[#19221f]/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <ArchiveRestore className="h-5 w-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm sm:text-base font-mono font-bold text-[#141816] dark:text-white break-all">
                            {snap.name}
                          </span>
                          {(snap.tier === 'hourly' || snap.name.startsWith('hourly_')) ? (
                            <span className="rounded-md border border-amber-600/30 dark:border-amber-400/35 bg-amber-50 dark:bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                              Hourly (1h)
                            </span>
                          ) : (snap.tier === 'fast' || snap.name.startsWith('fast_')) ? (
                            <span className="rounded-md border border-sky-600/30 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-800 dark:text-sky-300">
                              Fast (5m)
                            </span>
                          ) : null}
                          {idx === 0 && (
                            <span className="rounded-md border border-emerald-700/25 dark:border-emerald-400/35 bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                              Latest
                            </span>
                          )}
                          <LiquidHeartButton
                            active={isFav}
                            onToggle={() => toggleFavSnap(snap.name)}
                            label={snap.name}
                          />
                        </div>
                        <div className="mt-1 text-xs sm:text-sm font-mono tabular-nums text-[#525c57] dark:text-[#94a39c]">
                          {formatIstDateTime(snap.time, { includeSeconds: false })} · {snap.size_mb.toFixed(1)} MB
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
                      <button
                        type="button"
                        onClick={() => onInspectSnapshot(snap)}
                        aria-label={`View data for ${snap.name}`}
                        title={`Inspect player inventories, location map & 15m ledger logs for ${snap.name}`}
                        className="w-full sm:w-auto min-h-[42px] sm:min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-700/30 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/15 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-bold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-500/25 active:scale-[0.98] transition-all whitespace-nowrap"
                      >
                        <Eye className="h-4 w-4 shrink-0" />
                        <span>View Data</span>
                      </button>

                      <ProgressActionButton
                        type="button"
                        busy={isDownloading}
                        disabled={restoring || (Boolean(downloadingName) && !isDownloading)}
                        idleIcon={<Download className="h-4 w-4 shrink-0" />}
                        idleLabel="Download"
                        busyLabel="Preparing…"
                        doneLabel="Ready"
                        aria-label={`Download ${snap.name}`}
                        title={`Download world archive (${snap.name})`}
                        onClick={() => void onDownload(snap.name)}
                        className="w-full sm:w-auto min-h-[42px] sm:min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-700/30 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-bold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 active:scale-[0.98] transition-all whitespace-nowrap disabled:opacity-50"
                      />

                      <button
                        type="button"
                        onClick={() => setPendingRestore(snap)}
                        disabled={restoring}
                        className="col-span-2 sm:col-span-1 w-full sm:w-auto min-h-[42px] sm:min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-700/30 dark:border-amber-400/35 bg-amber-50 dark:bg-amber-500/15 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/25 active:scale-[0.98] transition-all whitespace-nowrap disabled:opacity-50"
                      >
                        <RotateCcw className="h-4 w-4 shrink-0" />
                        <span>Restore Snapshot</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#111614] py-10 text-center text-sm text-[#525c57] dark:text-[#94a39c]">
              No rolling snapshots found on Google Drive yet. Use Save in the top bar to create one.
            </div>
          )}
        </SkeletonHandoff>
      </section>

      <ConfirmModal
        open={pendingRestore !== null}
        title="Restore World Snapshot?"
        description={
          pendingRestore
            ? `Restoring "${pendingRestore.name}" (${formatIstDateTime(pendingRestore.time, { includeSeconds: false })}) will: Stop server, save emergency pre-restore backup, extract snapshot, sync Drive, restart.`
            : ''
        }
        confirmLabel="Restore & Restart"
        tone="warning"
        busy={restoring}
        onCancel={() => setPendingRestore(null)}
        onConfirm={async () => {
          if (!pendingRestore) return;
          const target = pendingRestore.name;
          setPendingRestore(null);
          await onRestore(target);
        }}
      />
    </div>
  );
};
