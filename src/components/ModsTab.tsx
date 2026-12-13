import React, { useMemo, useState } from 'react';
import { Boxes, Globe, Network, RotateCw, Search } from 'lucide-react';
import type { ActionName, ServerState } from '../types/server';

interface ModsTabProps {
  state: ServerState;
  onAction: (action: ActionName, cmd?: string) => Promise<void> | void;
}

export const ModsTab: React.FC<ModsTabProps> = ({ state, onAction }) => {
  const [modQuery, setModQuery] = useState('');

  const filteredMods = useMemo(() => {
    const q = modQuery.trim().toLowerCase();
    const list = state.mods ?? [];
    if (!q) return list;
    return list.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.file.toLowerCase().includes(q) ||
        m.channel.toLowerCase().includes(q),
    );
  }, [state.mods, modQuery]);

  const channelStyle = (channel: string) => {
    const c = channel.toUpperCase();
    if (c === 'RELEASE') {
      return 'border-emerald-700/25 dark:border-emerald-400/35 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300';
    }
    if (c === 'BETA') {
      return 'border-amber-700/25 dark:border-amber-400/35 bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300';
    }
    if (c === 'ALPHA') {
      return 'border-rose-700/25 dark:border-rose-400/35 bg-rose-50 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300';
    }
    return 'border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c]';
  };

  return (
    <div className="space-y-4">
      {/* Playit & Geyser Summary Strip */}
      <section
        aria-label="Playit and Geyser network summary"
        className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#e2e5df] dark:border-[#232c28] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Network className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400" />
            <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
              Playit.gg &amp; Geyser Crossplay
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onAction('playit')}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-teal-700/30 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 px-3.5 py-2 text-xs font-bold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>Reconnect Playit</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 lg:divide-x divide-[#e2e5df] dark:divide-[#232c28]">
          <div className="p-4 border-r sm:border-r-0 border-[#e2e5df] dark:border-[#232c28]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              Playit State
            </div>
            <div
              className={`mt-1 text-sm sm:text-base font-bold ${
                state.playit_state === 'Connected'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-300'
              }`}
            >
              {state.playit_state}
            </div>
          </div>

          <div className="p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              Active Tunnels
            </div>
            <div className="mt-1 text-sm sm:text-base font-mono font-bold text-[#141816] dark:text-white tabular-nums">
              {state.tunnels}
            </div>
          </div>

          <div className="p-4 border-r sm:border-r-0 border-[#e2e5df] dark:border-[#232c28]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              Java Port
            </div>
            <div className="mt-1 text-sm sm:text-base font-mono font-bold text-blue-700 dark:text-sky-300 tabular-nums">
              {state.port}
            </div>
          </div>

          <div className="p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              Bedrock Port
            </div>
            <div className="mt-1 text-sm sm:text-base font-mono font-bold text-teal-700 dark:text-teal-300 tabular-nums">
              {state.bedrock_port}
            </div>
          </div>

          <div className="p-4 border-r sm:border-r-0 border-[#e2e5df] dark:border-[#232c28]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              NetherNet Status
            </div>
            <div
              className={`mt-1 text-sm sm:text-base font-bold truncate ${
                state.bedrock_state === 'NetherNet Online'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-300'
              }`}
            >
              {state.bedrock_state}
            </div>
          </div>

          <div className="p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525c57] dark:text-[#94a39c]">
              Transport
            </div>
            <div className="mt-1 text-sm font-mono font-bold text-[#141816] dark:text-[#eef2f0] flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
              <span className="truncate">{state.transport}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Searchable Fabric 26.3 Mods Grid */}
      <section
        aria-label="Installed Fabric 26.3 mods"
        className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <Boxes className="h-4.5 w-4.5 text-teal-700 dark:text-teal-400" />
            <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
              Fabric 26.3 Mods ({state.mods_cnt ?? state.mods?.length ?? 0})
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-[#7a857f] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search installed mods"
              value={modQuery}
              onChange={(e) => setModQuery(e.target.value)}
              placeholder="Search mods or .jar..."
              className="w-full min-h-[44px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] pl-10 pr-3.5 py-2 text-sm text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>
        </div>

        {filteredMods.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredMods.map((mod) => (
              <div
                key={mod.file}
                className="rounded-xl bg-[#f9faf8] dark:bg-[#111614] border border-[#e2e5df] dark:border-[#232c28] p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#141816] dark:text-white truncate">
                      {mod.name}
                    </div>
                    <div className="text-xs font-mono text-[#525c57] dark:text-[#94a39c] truncate mt-0.5">
                      {mod.file}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${channelStyle(
                      mod.channel,
                    )}`}
                  >
                    {mod.channel}
                  </span>
                </div>

                <div className="text-xs font-mono font-semibold tabular-nums text-[#525c57] dark:text-[#94a39c]">
                  {mod.mb.toFixed(2)} MB
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#111614] py-8 text-center text-sm text-[#525c57] dark:text-[#94a39c]">
            No mods match &ldquo;{modQuery}&rdquo;.
          </div>
        )}
      </section>
    </div>
  );
};
