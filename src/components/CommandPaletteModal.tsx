import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArchiveRestore,
  Boxes,
  CornerDownLeft,
  Link2,
  Lock,
  Moon,
  Play,
  PowerOff,
  RefreshCw,
  RotateCw,
  Save,
  Search,
  Square,
  Sun,
  Terminal,
  User,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  filterPaletteCommands,
  stepSelectionIndex,
  type CommandCategory,
  type PaletteCommand,
} from '../utils/commandPalette';
import type { ThemeMode } from '../hooks/useTheme';

import { computeTransformOrigin, type RectLike } from '../utils/motionPhysics';

interface CommandPaletteModalProps {
  open: boolean;
  commands: PaletteCommand[];
  theme: ThemeMode;
  originRect?: RectLike | null;
  onClose: () => void;
  onExecute: (cmd: PaletteCommand) => void;
}

const CATEGORY_ORDER: CommandCategory[] = [
  'navigation',
  'action',
  'command',
  'player',
  'appearance',
];

function getCommandIcon(cmd: PaletteCommand, theme: ThemeMode): React.ReactNode {
  const { payload } = cmd;
  if (payload.kind === 'tab') {
    if (payload.tab === 'console') return <Terminal className="h-4 w-4" />;
    if (payload.tab === 'health') return <Activity className="h-4 w-4" />;
    if (payload.tab === 'backups') return <ArchiveRestore className="h-4 w-4" />;
    if (payload.tab === 'players') return <User className="h-4 w-4" />;
    if (payload.tab === 'server') return <Boxes className="h-4 w-4" />;
    return <Search className="h-4 w-4" />;
  }
  if (payload.kind === 'action') {
    if (payload.action === 'start') return <Play className="h-4 w-4 fill-current" />;
    if (payload.action === 'restart') return <RotateCw className="h-4 w-4" />;
    if (payload.action === 'stop') return <Square className="h-4 w-4" />;
    if (payload.action === 'backup') return <Save className="h-4 w-4" />;
    if (payload.action === 'stop_sync') return <PowerOff className="h-4 w-4" />;
    return <Terminal className="h-4 w-4" />;
  }
  if (payload.kind === 'console') return <Terminal className="h-4 w-4" />;
  if (payload.kind === 'player') return <User className="h-4 w-4" />;
  if (payload.kind === 'theme') {
    return theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />;
  }
  if (payload.kind === 'bridge') return <Link2 className="h-4 w-4" />;
  if (payload.kind === 'relink') return <RefreshCw className="h-4 w-4" />;
  return <Lock className="h-4 w-4" />;
}

function getToneClasses(tone: PaletteCommand['tone']): string {
  switch (tone) {
    case 'emerald':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'sky':
      return 'text-sky-700 dark:text-sky-400';
    case 'amber':
      return 'text-amber-700 dark:text-amber-400';
    case 'rose':
      return 'text-rose-700 dark:text-rose-400';
    case 'teal':
      return 'text-teal-700 dark:text-teal-400';
    default:
      return 'text-[#525c57] dark:text-[#94a39c]';
  }
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  commands,
  theme,
  originRect = null,
  onClose,
  onExecute,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [originStyle, setOriginStyle] = useState<string>('50% 18%');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(
    () => filterPaletteCommands(commands, query),
    [commands, query],
  );

  // Group filtered commands while keeping deterministic flat order for keyboard navigation.
  const grouped = useMemo(() => {
    const isSearching = query.trim().length > 0;
    if (isSearching) {
      return [{ category: null as CommandCategory | null, items: filtered.map((cmd, idx) => ({ cmd, flatIndex: idx })) }];
    }
    const flat: { cmd: PaletteCommand; flatIndex: number }[] = [];
    const buckets: { category: CommandCategory; items: { cmd: PaletteCommand; flatIndex: number }[] }[] = [];
    for (const cat of CATEGORY_ORDER) {
      const matches = filtered.filter((c) => c.category === cat);
      if (matches.length === 0) continue;
      const items = matches.map((cmd) => {
        const entry = { cmd, flatIndex: flat.length };
        flat.push(entry);
        return entry;
      });
      buckets.push({ category: cat, items });
    }
    return buckets;
  }, [filtered, query]);

  const flatOrder = useMemo(
    () => grouped.flatMap((g) => g.items.map((i) => i.cmd)),
    [grouped],
  );

  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setClosing(false);
      setQuery('');
      setActiveIndex(0);
      const id = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    }
    if (rendered) {
      setClosing(true);
      const id = window.setTimeout(() => {
        setRendered(false);
        setClosing(false);
      }, 150);
      return () => window.clearTimeout(id);
    }
  }, [open, rendered]);

  React.useLayoutEffect(() => {
    if (!rendered || !open || !panelRef.current) return;
    setOriginStyle(computeTransformOrigin(originRect, panelRef.current.getBoundingClientRect()));
  }, [rendered, open, originRect]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!rendered || closing) return;
    const el = listRef.current?.querySelector(`[data-palette-idx="${activeIndex}"]`);
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, rendered, closing]);

  if (!rendered) return null;

  const triggerSelected = (cmd: PaletteCommand | undefined) => {
    if (!cmd || cmd.disabled) return;
    onClose();
    onExecute(cmd);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick command palette"
      className={`fixed inset-0 z-[120] flex items-start justify-center bg-black/45 dark:bg-black/65 backdrop-blur-[3px] p-3 pt-[10vh] sm:pt-[13vh] ${
        closing ? 'mc-anim-backdrop-exit pointer-events-none' : 'mc-anim-backdrop'
      }`}
      onClick={onClose}
    >
      <div
        ref={panelRef}
        style={{ transformOrigin: originStyle }}
        className={`w-full max-w-xl rounded-2xl bg-white dark:bg-[#131917] border border-[#d6dad2] dark:border-[#26312d] shadow-2xl shadow-black/20 dark:shadow-black/60 overflow-hidden ${
          closing ? 'mc-origin-pop-exit' : 'mc-origin-pop'
        }`}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            onClose();
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIndex((prev) => stepSelectionIndex(prev, 1, flatOrder.length));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex((prev) => stepSelectionIndex(prev, -1, flatOrder.length));
          } else if (e.key === 'Enter') {
            e.preventDefault();
            triggerSelected(flatOrder[activeIndex]);
          }
        }}
      >
        {/* Search Input Row */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#e2e5df] dark:border-[#232c28]">
          <Search className="h-4.5 w-4.5 text-[#7a847e] dark:text-[#7f8f88] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to view, run command, or inspect player..."
            aria-label="Search commands"
            className="flex-1 bg-transparent text-sm font-medium text-[#141816] dark:text-[#eef2f0] placeholder:text-[#7a847e] dark:placeholder:text-[#6f8078] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#7a847e] hover:bg-[#f4f5f2] dark:hover:bg-[#1b2320] hover:text-[#141816] dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center rounded-md border border-[#e2e5df] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[#525c57] dark:text-[#94a39c]">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div ref={listRef} className="max-h-[min(56vh,420px)] overflow-y-auto py-2 px-2 space-y-2">
          {flatOrder.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#7a847e] dark:text-[#7f8f88]">
              No matching commands for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            grouped.map((group) => (
              <div key={group.category ?? 'search'}>
                {group.category && (
                  <div className="px-2.5 pb-1 pt-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#7a847e] dark:text-[#7f8f88]">
                    {CATEGORY_LABELS[group.category]}
                  </div>
                )}
                <div className="space-y-0.5">
                  {group.items.map(({ cmd, flatIndex }) => {
                    const isSelected = flatIndex === activeIndex;
                    return (
                      <button
                        key={cmd.id}
                        type="button"
                        data-palette-idx={flatIndex}
                        disabled={cmd.disabled}
                        onMouseEnter={() => setActiveIndex(flatIndex)}
                        onClick={() => triggerSelected(cmd)}
                        className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                          cmd.disabled
                            ? 'opacity-45 cursor-not-allowed'
                            : isSelected
                              ? 'bg-[#eef2ee] dark:bg-[#1d2623] text-[#141816] dark:text-white'
                              : 'text-[#141816] dark:text-[#eef2f0] hover:bg-[#f4f5f2] dark:hover:bg-[#19211e]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className={`shrink-0 ${getToneClasses(cmd.tone)}`}>
                            {getCommandIcon(cmd, theme)}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold leading-tight truncate">
                              {cmd.title}
                            </div>
                            {cmd.subtitle && (
                              <div className="text-[11px] text-[#525c57] dark:text-[#8ea198] leading-tight mt-0.5 truncate">
                                {cmd.subtitle}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {cmd.disabled && <Lock className="h-3.5 w-3.5 text-[#7a847e]" />}
                          {cmd.shortcut && !cmd.disabled && (
                            <kbd className="rounded border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#111614] px-1.5 py-0.5 text-[10px] font-mono text-[#525c57] dark:text-[#94a39c]">
                              {cmd.shortcut}
                            </kbd>
                          )}
                          {isSelected && !cmd.disabled && (
                            <CornerDownLeft className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Minimal Footer Hints */}
        <div className="flex items-center justify-between gap-2 px-4 py-2 border-t border-[#e2e5df] dark:border-[#232c28] bg-[#f9faf8] dark:bg-[#0f1412] text-[10.5px] font-mono text-[#525c57] dark:text-[#8ea198]">
          <span>↑↓ navigate · ↵ run · esc close</span>
          <span className="hidden sm:inline">⌘K / Ctrl+K anytime</span>
        </div>
      </div>
    </div>
  );
};
