import React, { useState } from 'react';
import { History, RefreshCw, RotateCcw, ShieldAlert } from 'lucide-react';
import type { ActionName, LedgerResponse } from '../types/server';
import { LEDGER_WINDOW_MINUTES } from '../utils/authValidation';
import { formatIstDateTime } from '../utils/istTime';
import { ConfirmModal } from './ConfirmModal';
import {
  ExpandableSearchInput,
  ProgressActionButton,
  SkeletonHandoff,
  SkeletonRows,
} from './MotionPrimitives';
import { AdminOnlyCard } from './SettingsShared';

interface LedgerAuditSectionProps {
  ledger: LedgerResponse | null;
  loading: boolean;
  serverOnline: boolean;
  isViewer: boolean;
  onQuery: (player: string, action: string, playersOnly: boolean) => void;
  onAction: (action: ActionName, cmd?: string) => Promise<void> | void;
}

const LEDGER_ACTIONS = [
  { value: 'all', label: 'All Events' },
  { value: 'item-', label: 'Chest / Item Access' },
  { value: 'block-break', label: 'Block Breaks' },
  { value: 'block-place', label: 'Block Places' },
  { value: 'entity-kill', label: 'Entity Kills' },
] as const;

export const LedgerAuditSection: React.FC<LedgerAuditSectionProps> = ({
  ledger,
  loading,
  serverOnline,
  isViewer,
  onQuery,
  onAction,
}) => {
  const [playerFilter, setPlayerFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [playersOnly, setPlayersOnly] = useState(false);
  const [rollbackSpec, setRollbackSpec] = useState('');
  const [confirmRollback, setConfirmRollback] = useState(false);

  if (isViewer) {
    return (
      <AdminOnlyCard
        title="Ledger Grief &amp; Chest Audit Is Admin-Only"
        description="You are connected with a Read-Only Friend Link. Detailed block break/place logs, chest audits, and rollback tools are restricted to server admins."
      />
    );
  }

  return (
    <section className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <History className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400" />
          <div>
            <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0] flex flex-wrap items-center gap-2">
              <span>Ledger Chest &amp; Grief Audit</span>
              <span className="rounded-md bg-teal-50 dark:bg-teal-500/15 border border-teal-600/25 px-2 py-0.5 text-[10px] font-mono font-bold text-teal-800 dark:text-teal-300">
                {LEDGER_WINDOW_MINUTES}m Window
              </span>
            </h2>
            <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
              Captures every block, chest, item, and kill action across a rolling {LEDGER_WINDOW_MINUTES}-minute window.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              const next = !playersOnly;
              setPlayersOnly(next);
              onQuery(playerFilter.trim(), actionFilter, next);
            }}
            className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
              playersOnly
                ? 'border-teal-600/50 dark:border-teal-400/50 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300'
                : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c]'
            }`}
          >
            {playersOnly ? 'Players Only ✓' : 'Include Env'}
          </button>
          <ProgressActionButton
            type="button"
            busy={loading}
            idleIcon={<RefreshCw className="h-3.5 w-3.5" />}
            idleLabel="Query Log"
            busyLabel="Querying…"
            doneLabel="Updated"
            onClick={() => onQuery(playerFilter.trim(), actionFilter, playersOnly)}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3.5 py-1.5 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29]"
          />
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onQuery(playerFilter.trim(), actionFilter, playersOnly);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <ExpandableSearchInput
            value={playerFilter}
            onChange={setPlayerFilter}
            placeholder="Filter player name (optional)..."
            ariaLabel="Filter player name"
            mono
            collapsedWidthClass="flex-1"
            expandedWidthClass="flex-1 sm:flex-[1.35]"
            inputClassName="min-h-[40px] py-2"
          />

          <select
            value={actionFilter}
            onChange={(e) => {
              const next = e.target.value;
              setActionFilter(next);
              onQuery(playerFilter.trim(), next, playersOnly);
            }}
            aria-label="Filter action type"
            className="min-h-[40px] rounded-xl bg-[#f9faf8] dark:bg-[#111614] border border-[#d6dad2] dark:border-[#2a3530] px-3 py-2 text-xs text-[#141816] dark:text-[#eef2f0]"
          >
            {LEDGER_ACTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={loading}
            className="mc-btn-sheen min-h-[40px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 px-4 py-2 text-xs font-bold text-white"
          >
            Search
          </button>
        </form>

        <SkeletonHandoff
          loading={loading || !ledger}
          skeleton={<SkeletonRows count={4} heightClass="h-14" />}
        >
          {!ledger ? null : !ledger.available ? (
            <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300">
              {ledger.note || 'Ledger SQLite database is not initialized yet.'}
            </div>
          ) : ledger.events.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#7a847e]">
              No Ledger events match the current filter.
            </div>
          ) : (
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {ledger.events.map((ev) => {
              const isEnv = ev.is_player === false || ev.player.startsWith('@');
              return (
              <div
                key={ev.id}
                className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
                  ev.rolled_back
                    ? 'border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#111614] opacity-65'
                    : 'border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614]'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] text-[#7a847e]">
                      {formatIstDateTime(ev.time, { includeSeconds: false })}
                    </span>
                    <span
                      className={`font-bold font-mono ${
                        isEnv ? 'text-amber-700 dark:text-amber-300' : 'text-[#141816] dark:text-[#eef2f0]'
                      }`}
                    >
                      {ev.player}
                    </span>
                    {isEnv && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 font-mono text-[10px]">
                        Env
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300 font-mono text-[10px]">
                      {ev.action}
                    </span>
                    <span className="font-semibold text-teal-700 dark:text-teal-300">
                      {ev.object || ev.old_object}
                    </span>
                    {ev.rolled_back && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 text-[10px] font-semibold">
                        Rolled Back
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-[#7a847e]">
                    {ev.world} @ ({ev.x}, {ev.y}, {ev.z})
                  </div>
                </div>

                {!ev.rolled_back && !isEnv && (
                  <button
                    type="button"
                    disabled={!serverOnline}
                    onClick={() => {
                      setRollbackSpec(`player:${ev.player} time:${LEDGER_WINDOW_MINUTES}m`);
                      setConfirmRollback(true);
                    }}
                    className="min-h-[32px] inline-flex items-center gap-1 rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300 disabled:opacity-40"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Rollback {LEDGER_WINDOW_MINUTES}m</span>
                  </button>
                )}
              </div>
              );
            })}
            </div>
          )}
        </SkeletonHandoff>

        {/* Quick Custom Rollback Bar */}
        <div className="pt-3 border-t border-[#e2e5df] dark:border-[#232c28] flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 shrink-0">
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Custom Rollback:</span>
          </div>
          <input
            type="text"
            value={rollbackSpec}
            onChange={(e) => setRollbackSpec(e.target.value)}
            placeholder="e.g. player:Griefer99 time:1h range:25"
            className="flex-1 min-h-[38px] rounded-xl bg-[#f9faf8] dark:bg-[#111614] border border-[#d6dad2] dark:border-[#2a3530] px-3 py-1.5 text-xs font-mono text-[#141816] dark:text-[#eef2f0]"
          />
          <button
            type="button"
            disabled={!serverOnline || !rollbackSpec.trim()}
            onClick={() => setConfirmRollback(true)}
            className="min-h-[38px] rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 px-3.5 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 disabled:opacity-40"
          >
            Run Rollback
          </button>
        </div>
      </div>

      <ConfirmModal
        open={confirmRollback}
        title="Confirm Ledger Rollback?"
        description={`This will run "ledger rollback ${rollbackSpec}" on the live server and undo matching block/chest changes.`}
        confirmLabel="Rollback Actions"
        tone="warning"
        onCancel={() => setConfirmRollback(false)}
        onConfirm={async () => {
          const spec = rollbackSpec.trim();
          setConfirmRollback(false);
          if (spec) await onAction('ledger_rollback', spec);
        }}
      />
    </section>
  );
};
