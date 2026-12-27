import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Download,
  History,
  MapPin,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import type { ActionName, LedgerResponse } from '../types/server';
import { LEDGER_WINDOW_MINUTES } from '../utils/authValidation';
import { formatIstDateTime } from '../utils/istTime';
import {
  buildRollbackSpec,
  clusterLedgerEvents,
  formatLedgerCsv,
  normalizeLedgerDimension,
  type MapFocusTarget,
} from '../utils/ledgerTools';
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
  onFocusMapCoords?: (target: Omit<MapFocusTarget, 'nonce'>) => void;
}

const LEDGER_ACTIONS = [
  { value: 'all', label: 'All Events' },
  { value: 'item-', label: 'Chest / Item' },
  { value: 'block-break', label: 'Breaks' },
  { value: 'block-place', label: 'Places' },
  { value: 'entity-kill', label: 'Kills' },
] as const;

const TIME_PRESETS = ['15m', '1h', '6h', '24h'] as const;
const RADIUS_PRESETS = [
  { value: '10', label: '10b' },
  { value: '25', label: '25b' },
  { value: '50', label: '50b' },
  { value: '100', label: '100b' },
  { value: '', label: 'Global' },
] as const;

export const LedgerAuditSection: React.FC<LedgerAuditSectionProps> = ({
  ledger,
  loading,
  serverOnline,
  isViewer,
  onQuery,
  onAction,
  onFocusMapCoords,
}) => {
  const [playerFilter, setPlayerFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [playersOnly, setPlayersOnly] = useState(false);
  const [groupedMode, setGroupedMode] = useState(true);
  const [expandedClusters, setExpandedClusters] = useState<Record<string, boolean>>({});

  // Guided Rollback Builder state
  const [builderOpen, setBuilderOpen] = useState(false);
  const [rbPlayer, setRbPlayer] = useState('');
  const [rbTime, setRbTime] = useState<string>('1h');
  const [rbRadius, setRbRadius] = useState<string>('25');
  const [rbAction, setRbAction] = useState<string>('all');
  const [rollbackSpec, setRollbackSpec] = useState('');
  const [confirmRollback, setConfirmRollback] = useState(false);

  const clusters = useMemo(
    () => clusterLedgerEvents(ledger?.events ?? [], 10),
    [ledger?.events],
  );

  const syncBuilderPreview = (
    nextPlayer: string,
    nextTime: string,
    nextRadius: string,
    nextAction: string,
  ) => {
    setRollbackSpec(
      buildRollbackSpec({
        player: nextPlayer,
        timeWindow: nextTime,
        radius: nextRadius,
        action: nextAction,
      }),
    );
  };

  const handleExportCsv = () => {
    const events = ledger?.events ?? [];
    if (!events.length) return;
    const csv = formatLedgerCsv(events);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    a.href = url;
    a.download = `ledger-audit-${stamp}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleCluster = (key: string) => {
    setExpandedClusters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const jumpToMap = (world: string, x: number, y: number, z: number, label: string) => {
    onFocusMapCoords?.({
      dimension: normalizeLedgerDimension(world),
      x: Math.round(x),
      y: Math.round(y),
      z: Math.round(z),
      label,
    });
  };

  const openBuilderForEvent = (player: string, action: string) => {
    setRbPlayer(player);
    setRbTime('1h');
    setRbRadius('25');
    setRbAction(action);
    syncBuilderPreview(player, '1h', '25', action);
    setBuilderOpen(true);
  };

  if (isViewer) {
    return (
      <AdminOnlyCard
        title="Ledger Grief &amp; Chest Audit Is Admin-Only"
        description="You are connected with a Read-Only Friend Link. Detailed block break/place logs, chest audits, and rollback tools are restricted to server admins."
      />
    );
  }

  const hasEvents = Boolean(ledger?.available && ledger.events.length > 0);

  return (
    <section className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <History className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0] flex flex-wrap items-center gap-2">
              <span>Ledger Chest &amp; Grief Audit</span>
              <span className="rounded-md bg-teal-50 dark:bg-teal-500/15 border border-teal-600/25 px-2 py-0.5 text-[10px] font-mono font-bold text-teal-800 dark:text-teal-300 tabular-nums">
                {LEDGER_WINDOW_MINUTES}m Window
              </span>
            </h2>
            <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
              Grouped block, chest, and kill activity · jump straight to map coordinates or build a safe rollback.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!hasEvents}
            onClick={handleExportCsv}
            title="Export filtered Ledger events to CSV"
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3 py-1.5 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setGroupedMode((v) => !v)}
            aria-pressed={groupedMode}
            className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
              groupedMode
                ? 'border-sky-600/40 bg-sky-50 dark:bg-sky-500/15 text-sky-800 dark:text-sky-300'
                : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c]'
            }`}
          >
            {groupedMode ? 'Grouped' : 'Raw'}
          </button>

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
            {playersOnly ? 'Players Only' : 'Include Env'}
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
        {/* Player Search + Segmented Action Chips */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onQuery(playerFilter.trim(), actionFilter, playersOnly);
          }}
          className="space-y-2.5"
        >
          <div className="flex flex-col sm:flex-row gap-2">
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
            <button
              type="submit"
              disabled={loading}
              className="mc-btn-sheen min-h-[40px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 px-4 py-2 text-xs font-bold text-white"
            >
              Search
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {LEDGER_ACTIONS.map((opt) => {
              const active = actionFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setActionFilter(opt.value);
                    onQuery(playerFilter.trim(), opt.value, playersOnly);
                  }}
                  className={`shrink-0 min-h-[32px] rounded-lg border px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'border-teal-600/45 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300'
                      : 'border-[#dfe3dc] dark:border-[#24322e] bg-[#f4f5f2] dark:bg-[#111614] text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </form>

        {/* Timeline Rows (Clustered Expandable OR Raw) */}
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
          ) : groupedMode ? (
            <div className="max-h-[420px] overflow-y-auto pr-1 divide-y divide-[#e2e5df] dark:divide-[#232c28] rounded-xl border border-[#e2e5df] dark:border-[#232c28]">
              {clusters.map((cl) => {
                const isMulti = cl.count > 1;
                const isOpen = Boolean(expandedClusters[cl.key]);
                return (
                  <div
                    key={cl.key}
                    className={cl.rolledBackAll ? 'opacity-60 bg-[#f4f5f2]/60 dark:bg-[#111614]/60' : 'bg-[#fafaf8] dark:bg-[#111614]'}
                  >
                    <div className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          {isMulti ? (
                            <button
                              type="button"
                              onClick={() => toggleCluster(cl.key)}
                              aria-expanded={isOpen}
                              aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${cl.count} events`}
                              className="inline-flex items-center gap-0.5 text-teal-700 dark:text-teal-300 font-mono font-bold"
                            >
                              {isOpen ? (
                                <ChevronDown className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5" />
                              )}
                              <span>×{cl.count}</span>
                            </button>
                          ) : null}
                          <span className="font-mono text-[11px] tabular-nums text-[#7a847e]">
                            {formatIstDateTime(cl.lastTime, { includeSeconds: false })}
                          </span>
                          <span
                            className={`font-bold font-mono ${
                              cl.isEnv ? 'text-amber-700 dark:text-amber-300' : 'text-[#141816] dark:text-[#eef2f0]'
                            }`}
                          >
                            {cl.player}
                          </span>
                          <span className="text-[#525c57] dark:text-[#94a39c] font-mono text-[11px]">
                            {cl.action}
                          </span>
                          <span className="font-semibold text-teal-700 dark:text-teal-300">
                            {cl.objectSummary}
                          </span>
                          {cl.rolledBackAll && (
                            <span className="text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
                              · Rolled Back
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-[#7a847e]">
                          <span>
                            {cl.world} @ ({cl.centerX}, {cl.centerY}, {cl.centerZ})
                          </span>
                          {onFocusMapCoords && (
                            <button
                              type="button"
                              onClick={() =>
                                jumpToMap(
                                  cl.world,
                                  cl.centerX,
                                  cl.centerY,
                                  cl.centerZ,
                                  `${cl.player}: ${cl.action} ${cl.objectSummary}`,
                                )
                              }
                              className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-300 hover:underline font-sans font-semibold"
                            >
                              <MapPin className="h-3 w-3" />
                              <span>View on Map</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {!cl.rolledBackAll && !cl.isEnv && (
                        <button
                          type="button"
                          disabled={!serverOnline}
                          onClick={() => openBuilderForEvent(cl.player, cl.action)}
                          className="min-h-[32px] inline-flex items-center gap-1 rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300 disabled:opacity-40 whitespace-nowrap"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Rollback</span>
                        </button>
                      )}
                    </div>

                    {isMulti && isOpen && (
                      <div className="pl-7 pr-3 pb-2.5 space-y-1 border-t border-[#e2e5df]/70 dark:border-[#232c28]/70 pt-2">
                        {cl.events.map((ev) => (
                          <div
                            key={ev.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#525c57] dark:text-[#94a39c]"
                          >
                            <span>
                              #{ev.id} · {formatIstDateTime(ev.time, { includeSeconds: false })} · ({ev.x}, {ev.y}, {ev.z})
                              {ev.rolled_back ? ' · rolled back' : ''}
                            </span>
                            {onFocusMapCoords && (
                              <button
                                type="button"
                                onClick={() =>
                                  jumpToMap(ev.world, ev.x, ev.y, ev.z, `${ev.player} #${ev.id}`)
                                }
                                className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-300 hover:underline font-sans font-semibold"
                              >
                                <MapPin className="h-2.5 w-2.5" />
                                <span>Pin</span>
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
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
                        <span className="font-mono text-[11px] tabular-nums text-[#7a847e]">
                          {formatIstDateTime(ev.time, { includeSeconds: false })}
                        </span>
                        <span
                          className={`font-bold font-mono ${
                            isEnv ? 'text-amber-700 dark:text-amber-300' : 'text-[#141816] dark:text-[#eef2f0]'
                          }`}
                        >
                          {ev.player}
                        </span>
                        <span className="font-mono text-[10.5px] text-sky-700 dark:text-sky-300">
                          {ev.action}
                        </span>
                        <span className="font-semibold text-teal-700 dark:text-teal-300">
                          {ev.object || ev.old_object}
                        </span>
                        {ev.rolled_back && (
                          <span className="text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
                            · Rolled Back
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-[#7a847e]">
                        <span>
                          {ev.world} @ ({ev.x}, {ev.y}, {ev.z})
                        </span>
                        {onFocusMapCoords && (
                          <button
                            type="button"
                            onClick={() =>
                              jumpToMap(ev.world, ev.x, ev.y, ev.z, `${ev.player}: ${ev.action}`)
                            }
                            className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-300 hover:underline font-sans font-semibold"
                          >
                            <MapPin className="h-3 w-3" />
                            <span>View on Map</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {!ev.rolled_back && !isEnv && (
                      <button
                        type="button"
                        disabled={!serverOnline}
                        onClick={() => openBuilderForEvent(ev.player, ev.action)}
                        className="min-h-[32px] inline-flex items-center gap-1 rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300 disabled:opacity-40"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Rollback</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </SkeletonHandoff>

        {/* Guided Rollback Builder + Live Editable Command Preview */}
        <div className="pt-3 border-t border-[#e2e5df] dark:border-[#232c28] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400">
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Rollback Console &amp; Builder</span>
            </div>
            <button
              type="button"
              onClick={() => setBuilderOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-2.5 py-1 text-[11px] font-semibold text-[#141816] dark:text-[#eef2f0]"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>{builderOpen ? 'Hide Builder' : 'Guided Builder'}</span>
            </button>
          </div>

          {builderOpen && (
            <div className="mc-collapse-in rounded-xl border border-amber-500/25 bg-amber-50/40 dark:bg-amber-500/[0.06] p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-[#525c57] dark:text-[#94a39c]">Player</span>
                <input
                  type="text"
                  value={rbPlayer}
                  onChange={(e) => {
                    const v = e.target.value;
                    setRbPlayer(v);
                    syncBuilderPreview(v, rbTime, rbRadius, rbAction);
                  }}
                  placeholder="e.g. Griefer99"
                  className="w-full min-h-[36px] rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#111614] px-2.5 font-mono text-[#141816] dark:text-[#eef2f0]"
                />
              </label>

              <div className="space-y-1">
                <span className="block font-semibold text-[#525c57] dark:text-[#94a39c]">Time Window</span>
                <div className="grid grid-cols-4 gap-1">
                  {TIME_PRESETS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setRbTime(t);
                        syncBuilderPreview(rbPlayer, t, rbRadius, rbAction);
                      }}
                      className={`min-h-[36px] rounded-lg border font-mono text-[11px] font-bold ${
                        rbTime === t
                          ? 'border-amber-500 bg-amber-500/20 text-amber-800 dark:text-amber-200'
                          : 'border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#111614] text-[#525c57] dark:text-[#94a39c]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span className="block font-semibold text-[#525c57] dark:text-[#94a39c]">Radius</span>
                <div className="grid grid-cols-5 gap-1">
                  {RADIUS_PRESETS.map((r) => (
                    <button
                      key={r.label}
                      type="button"
                      onClick={() => {
                        setRbRadius(r.value);
                        syncBuilderPreview(rbPlayer, rbTime, r.value, rbAction);
                      }}
                      className={`min-h-[36px] rounded-lg border font-mono text-[10.5px] font-bold ${
                        rbRadius === r.value
                          ? 'border-amber-500 bg-amber-500/20 text-amber-800 dark:text-amber-200'
                          : 'border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#111614] text-[#525c57] dark:text-[#94a39c]'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="space-y-1">
                <span className="font-semibold text-[#525c57] dark:text-[#94a39c]">Action</span>
                <select
                  value={rbAction}
                  onChange={(e) => {
                    const v = e.target.value;
                    setRbAction(v);
                    syncBuilderPreview(rbPlayer, rbTime, rbRadius, v);
                  }}
                  className="w-full min-h-[36px] rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#111614] px-2.5 text-[#141816] dark:text-[#eef2f0]"
                >
                  {LEDGER_ACTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
            <input
              type="text"
              value={rollbackSpec}
              onChange={(e) => setRollbackSpec(e.target.value)}
              placeholder="e.g. source:Griefer99 time:1h range:25"
              aria-label="Ledger rollback command arguments"
              className="flex-1 min-h-[38px] rounded-xl bg-[#f9faf8] dark:bg-[#111614] border border-[#d6dad2] dark:border-[#2a3530] px-3 py-1.5 text-xs font-mono text-[#141816] dark:text-[#eef2f0]"
            />
            <button
              type="button"
              disabled={!serverOnline || !rollbackSpec.trim()}
              onClick={() => setConfirmRollback(true)}
              className="min-h-[38px] rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 px-4 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 disabled:opacity-40 whitespace-nowrap"
            >
              Preview &amp; Rollback
            </button>
          </div>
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
