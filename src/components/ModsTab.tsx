import React, { useMemo, useState } from 'react';
import { Boxes, Search } from 'lucide-react';
import type { ServerState } from '../types/server';
import { ConfirmModal } from './ConfirmModal';

interface ModsTabProps {
  state: ServerState;
  modResults?: import('../types/server').ModSearchHit[];
  searchingMods?: boolean;
  modBusy?: boolean;
  onSearchMods?: (query: string) => void;
  onModOp?: (op: 'install' | 'toggle' | 'remove', value: string) => Promise<void>;
}

export const ModsTab: React.FC<ModsTabProps> = ({
  state,
  modResults = [],
  searchingMods = false,
  modBusy = false,
  onSearchMods,
  onModOp,
}) => {
  const [modSearchQuery, setModSearchQuery] = React.useState('');
  const [pendingRemoveFile, setPendingRemoveFile] = React.useState<string | null>(null);
  const isViewer = state.role === 'viewer';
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

  const channelTextClass = (channel: string) => {
    const c = channel.toUpperCase();
    if (c === 'RELEASE') return 'text-emerald-700 dark:text-emerald-400';
    if (c === 'BETA') return 'text-amber-700 dark:text-amber-400';
    if (c === 'ALPHA') return 'text-rose-700 dark:text-rose-400';
    return 'text-[#525c57] dark:text-[#94a39c]';
  };

  return (
    <div className="space-y-4">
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
              className="w-full min-h-[42px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] pl-10 pr-3.5 py-2 text-sm text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>
        </div>

        {filteredMods.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredMods.map((mod, idx) => {
              const isCoreApi = mod.file.toLowerCase().includes('fabric-api');
              const isDisabled = mod.enabled === false;
              return (
                <div
                  key={mod.file}
                  style={{ '--stagger-i': idx } as React.CSSProperties}
                  className={`mc-stagger mc-card-hover rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                    isDisabled
                      ? 'bg-[#f4f5f2]/70 dark:bg-[#101513] border-[#e2e5df] dark:border-[#1e2622] opacity-80'
                      : 'bg-[#f9faf8] dark:bg-[#111614] border-[#e2e5df] dark:border-[#232c28] hover:border-[#c8cec4] dark:hover:border-[#303d37]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="text-sm font-bold text-[#141816] dark:text-white truncate">
                        {mod.name}
                      </div>
                      <span
                        className={`shrink-0 text-[10px] font-bold uppercase tracking-wider ${channelTextClass(
                          mod.channel,
                        )}`}
                      >
                        {mod.channel}
                      </span>
                    </div>
                    <div className="text-[11.5px] font-mono text-[#525c57] dark:text-[#8ea198] truncate mt-0.5">
                      {mod.file}
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-[#e2e5df]/80 dark:border-[#232c28] flex items-center justify-between gap-2">
                    <div className="text-[11.5px] font-mono tabular-nums text-[#525c57] dark:text-[#94a39c] truncate">
                      <span>{mod.mb.toFixed(2)} MB</span>
                      {isCoreApi && (
                        <span className="ml-1.5 font-sans font-semibold text-teal-700 dark:text-teal-400">
                          · Core
                        </span>
                      )}
                      {isDisabled && (
                        <span className="ml-1.5 font-sans font-semibold text-amber-700 dark:text-amber-400">
                          · Off
                        </span>
                      )}
                    </div>

                    {!isViewer && onModOp && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isCoreApi ? (
                          <span
                            title="fabric-api is required by all Fabric mods and cannot be disabled or removed"
                            className="text-[11px] font-semibold text-[#7a847e] dark:text-[#7f8f88] px-1"
                          >
                            Required
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={modBusy}
                              onClick={() => onModOp('toggle', mod.file)}
                              className="min-h-[30px] rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-2.5 py-1 text-[11px] font-semibold text-[#141816] dark:text-[#eef2f0] hover:border-teal-600/50 dark:hover:border-teal-400/50 disabled:opacity-45"
                            >
                              {isDisabled ? 'Enable' : 'Disable'}
                            </button>
                            <button
                              type="button"
                              disabled={modBusy}
                              onClick={() => setPendingRemoveFile(mod.file)}
                              className="min-h-[30px] rounded-lg border border-rose-200 dark:border-rose-500/25 bg-transparent hover:bg-rose-50 dark:hover:bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 disabled:opacity-45"
                            >
                              Remove
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#111614] py-8 text-center text-sm text-[#525c57] dark:text-[#94a39c]">
            No mods match &ldquo;{modQuery}&rdquo;.
          </div>
        )}
      </section>

      {/* Modrinth 1-Click Search & Install */}
      {!isViewer && onSearchMods && onModOp && (
        <section
          aria-label="Modrinth MC 26.3 Fabric Manager"
          className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                Search &amp; Install Fabric Mods (Modrinth)
              </h2>
              <p className="text-xs text-[#525c57] dark:text-[#94a39c]">
                Downloads SHA-512 verified MC 26.3 Fabric .jar files straight into SSD + Google Drive
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearchMods(modSearchQuery.trim());
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={modSearchQuery}
              onChange={(e) => setModSearchQuery(e.target.value)}
              placeholder="Search Modrinth (e.g. lithium, ferritcore, spark, ledger)..."
              className="flex-1 min-h-[42px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#111614] px-3.5 py-2 text-sm text-[#141816] dark:text-[#eef2f0]"
            />
            <button
              type="submit"
              disabled={searchingMods}
              className="min-h-[42px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 px-4 py-2 text-xs sm:text-sm font-bold text-white dark:text-[#0b0e0d] disabled:opacity-50 whitespace-nowrap"
            >
              {searchingMods ? 'Searching...' : 'Search Modrinth'}
            </button>
          </form>

          {modResults.length > 0 && (
            <div className="divide-y divide-[#e2e5df] dark:divide-[#232c28] rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#111614]">
              {modResults.map((hit) => (
                <div
                  key={hit.slug}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#141816] dark:text-white">
                        {hit.title}
                      </span>
                      <span className="text-[11px] font-mono text-[#7a847e]">
                        {hit.slug} · {(hit.downloads ?? 0).toLocaleString()} downloads
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#525c57] dark:text-[#94a39c] line-clamp-2">
                      {hit.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={modBusy}
                    onClick={() => onModOp('install', hit.slug)}
                    className="shrink-0 min-h-[38px] rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 px-3.5 py-1.5 text-xs font-bold text-white dark:text-[#0b0e0d] disabled:opacity-45 whitespace-nowrap"
                  >
                    1-Click Install
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <ConfirmModal
        open={pendingRemoveFile !== null}
        title="Remove Mod File?"
        description={
          pendingRemoveFile
            ? `This deletes ${pendingRemoveFile} from both the Colab SSD and Google Drive mods folder. Restart the server afterward for changes to take effect.`
            : ''
        }
        confirmLabel="Delete Mod"
        tone="danger"
        busy={modBusy}
        onCancel={() => setPendingRemoveFile(null)}
        onConfirm={async () => {
          const target = pendingRemoveFile;
          setPendingRemoveFile(null);
          if (onModOp && target) await onModOp('remove', target);
        }}
      />
    </div>
  );
};
