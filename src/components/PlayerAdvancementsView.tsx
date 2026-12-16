import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lock, Search } from 'lucide-react';
import type { PlayerAdvancementsData } from '../types/server';
import { formatIstDateTime } from '../utils/istTime';
import {
  ADVANCEMENT_CATEGORIES,
  ADVANCEMENTS_CATALOG,
  type AdvancementCategory,
  type AdvancementFrame,
} from '../utils/advancementsCatalog';
import { MinecraftItemSprite } from './MinecraftItemWidgets';

interface PlayerAdvancementsViewProps {
  advancements: PlayerAdvancementsData;
}

type CategoryFilter = 'all' | AdvancementCategory;
type StatusFilter = 'all' | 'done' | 'in_progress' | 'locked';

const FRAME_STYLES: Record<AdvancementFrame, { label: string; shape: string; doneBorder: string }> = {
  task: {
    label: 'Task',
    shape: 'rounded-lg',
    doneBorder: 'border-emerald-400/70 bg-emerald-500/15',
  },
  goal: {
    label: 'Goal',
    shape: 'rounded-2xl',
    doneBorder: 'border-amber-400/75 bg-amber-500/15',
  },
  challenge: {
    label: 'Challenge',
    shape: 'rounded-md ring-1 ring-purple-400/40',
    doneBorder: 'border-purple-400/80 bg-purple-500/20',
  },
};

export const PlayerAdvancementsView: React.FC<PlayerAdvancementsViewProps> = ({ advancements }) => {
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');

  const recentSet = useMemo(
    () => new Set((advancements.recent ?? []).map((r) => r.trim().toLowerCase())),
    [advancements.recent],
  );

  const mergedRows = useMemo(() => {
    const entries = advancements.entries ?? {};
    return ADVANCEMENTS_CATALOG.map((adv) => {
      const e = entries[adv.id];
      const done = Boolean(e?.done) || recentSet.has(adv.title.toLowerCase());
      const criteriaDone = done
        ? adv.criteriaCount
        : Math.min(adv.criteriaCount, e?.criteria_done ?? 0);
      const status: 'done' | 'in_progress' | 'locked' = done
        ? 'done'
        : criteriaDone > 0
          ? 'in_progress'
          : 'locked';
      return {
        ...adv,
        done,
        criteriaDone,
        status,
        completedAt: e?.completed_at,
      };
    });
  }, [advancements.entries, recentSet]);

  const categoryCounts = useMemo(() => {
    const map: Record<CategoryFilter, { total: number; done: number }> = {
      all: { total: mergedRows.length, done: 0 },
      story: { total: 0, done: 0 },
      nether: { total: 0, done: 0 },
      end: { total: 0, done: 0 },
      adventure: { total: 0, done: 0 },
      husbandry: { total: 0, done: 0 },
    };
    for (const row of mergedRows) {
      map[row.category].total += 1;
      if (row.done) {
        map.all.done += 1;
        map[row.category].done += 1;
      }
    }
    return map;
  }, [mergedRows]);

  const displayedTotal = advancements.total > 0 ? advancements.total : ADVANCEMENTS_CATALOG.length;
  const displayedDone = Math.max(advancements.completed, categoryCounts.all.done);
  const overallPct = displayedTotal > 0 ? Math.min(100, Math.round((displayedDone / displayedTotal) * 100)) : 0;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mergedRows.filter((row) => {
      if (category !== 'all' && row.category !== category) return false;
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (q && !row.title.toLowerCase().includes(q) && !row.description.toLowerCase().includes(q) && !row.id.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [mergedRows, category, statusFilter, query]);

  return (
    <div className="space-y-4">
      {/* Overall Progress */}
      <div className="rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-[#141816] dark:text-[#eef2f0]">
          <span>Advancement Progress ({ADVANCEMENTS_CATALOG.length} Vanilla Advancements)</span>
          <span className="font-mono text-teal-700 dark:text-teal-400">
            {displayedDone} / {displayedTotal} ({overallPct}%)
          </span>
        </div>
        <div className="mt-2.5 h-2.5 rounded-full bg-[#e2e5df] dark:bg-[#232c28] overflow-hidden">
          <div
            className="h-full bg-teal-600 dark:bg-teal-400 rounded-full transition-all duration-500 mc-spring-transition"
            style={{ width: `${overallPct}%` }}
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setCategory('all')}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold active:scale-95 transition-all duration-150 mc-spring-transition ${
            category === 'all'
              ? 'border-teal-500 bg-teal-600 text-white'
              : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#111614] text-[#525c57] dark:text-[#94a39c] hover:border-teal-400'
          }`}
        >
          <span>All</span>
          <span className="font-mono text-[11px] opacity-85">
            {categoryCounts.all.done}/{categoryCounts.all.total}
          </span>
        </button>

        {ADVANCEMENT_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          const cnt = categoryCounts[cat.id];
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'border-teal-500 bg-teal-600 text-white'
                  : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#111614] text-[#525c57] dark:text-[#94a39c] hover:border-teal-400'
              }`}
            >
              <MinecraftItemSprite itemId={cat.icon} sizeClass="w-4 h-4" />
              <span>{cat.label}</span>
              <span className="font-mono text-[11px] opacity-85">
                {cnt.done}/{cnt.total}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search + Status Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="h-3.5 w-3.5 text-[#7a847e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 127 advancements..."
            aria-label="Search advancements"
            className="w-full min-h-[36px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#fafaf8] dark:bg-[#111614] pl-8 pr-3 py-1.5 text-xs text-[#141816] dark:text-[#eef2f0] focus:outline-none focus:ring-2 focus:ring-teal-500/35"
          />
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] p-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'done', label: 'Unlocked' },
              { id: 'in_progress', label: 'In Progress' },
              { id: 'locked', label: 'Locked' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                statusFilter === f.id
                  ? 'bg-teal-600 text-white'
                  : 'text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-[#eef2f0]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filtered Advancement Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#d6dad2] dark:border-[#2a3530] py-8 text-center text-xs text-[#7a847e]">
          No advancements match the selected filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 max-h-[540px] overflow-y-auto pr-1">
          {filtered.map((adv) => {
            const frame = FRAME_STYLES[adv.frame];
            const criteriaPct =
              adv.criteriaCount > 0 ? Math.min(100, Math.round((adv.criteriaDone / adv.criteriaCount) * 100)) : 0;

            return (
              <div
                key={adv.id}
                className={`rounded-xl border p-3 flex items-start gap-3 transition-colors ${
                  adv.done
                    ? 'border-emerald-300/70 dark:border-emerald-500/35 bg-emerald-50/60 dark:bg-emerald-500/10'
                    : adv.status === 'in_progress'
                      ? 'border-amber-300/70 dark:border-amber-500/35 bg-amber-50/40 dark:bg-amber-500/10'
                      : 'border-[#e2e5df] dark:border-[#232c28] bg-[#fafaf8] dark:bg-[#111614] opacity-80'
                }`}
              >
                <div
                  className={`h-11 w-11 shrink-0 border-2 flex items-center justify-center ${frame.shape} ${
                    adv.done
                      ? frame.doneBorder
                      : adv.status === 'in_progress'
                        ? 'border-amber-400/60 bg-amber-500/10'
                        : 'border-[#c5cbc3] dark:border-[#2c3531] bg-[#e9ece7] dark:bg-[#19201d]'
                  }`}
                >
                  <MinecraftItemSprite
                    itemId={adv.icon}
                    name={adv.title}
                    sizeClass="w-7 h-7"
                    muted={!adv.done && adv.status === 'locked'}
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-[#141816] dark:text-[#eef2f0] truncate">
                          {adv.title}
                        </span>
                        <span
                          className={`px-1.5 py-[1px] rounded text-[9px] font-bold uppercase tracking-wider ${
                            adv.frame === 'challenge'
                              ? 'bg-purple-500/20 text-purple-700 dark:text-purple-300'
                              : adv.frame === 'goal'
                                ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                : 'bg-black/5 dark:bg-white/10 text-[#525c57] dark:text-[#94a39c]'
                          }`}
                        >
                          {frame.label}
                        </span>
                      </div>
                    </div>

                    {adv.done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 shrink-0 text-[#8a948f]" />
                    )}
                  </div>

                  <p className="text-[11px] text-[#525c57] dark:text-[#94a39c] leading-snug">
                    {adv.description}
                  </p>

                  {adv.criteriaCount > 1 && (
                    <div className="pt-0.5 space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-mono text-[#7a847e]">
                        <span>Criteria</span>
                        <span>
                          {adv.criteriaDone} / {adv.criteriaCount}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#e2e5df] dark:bg-[#232c28] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            adv.done ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                          style={{ width: `${criteriaPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {adv.completedAt && (
                    <div className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400">
                      Unlocked: {formatIstDateTime(adv.completedAt, { includeSeconds: false })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
