import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Check,
  Copy,
  Download,
  Hash,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  RotateCw,
  Search,
  Send,
  ShieldCheck,
  WrapText,
} from 'lucide-react';
import type { ActionName, ServerState } from '../types/server';
import {
  classifyLogLine,
  filterLogLines,
  formatMetric,
  getRamBarTone,
  getTpsColorClass,
  isBedrockPlayer,
  parseLogLineParts,
  sanitizeCommand,
  type LogFilter,
} from '../utils/consoleFormat';

interface ConsoleTabProps {
  state: ServerState;
  onAction: (action: ActionName, cmd?: string) => Promise<void> | void;
  onRefresh: () => void;
  refreshing: boolean;
  logLinesLimit?: number;
  onChangeLogLinesLimit?: (lines: number) => void;
}

const LINE_LIMIT_OPTIONS = [150, 300, 600, 1000] as const;
const SERVER_QUICK_CMDS = ['list', 'tps', 'seed', 'spark tps', 'save-all flush', 'whitelist list'] as const;
const BEDROCK_QUICK_CMDS = ['geyser version', 'geyser reload', 'floodgate firewall'] as const;

export const ConsoleTab: React.FC<ConsoleTabProps> = ({
  state,
  onAction,
  onRefresh,
  refreshing,
  logLinesLimit = 300,
  onChangeLogLinesLimit,
}) => {
  const [cmdInput, setCmdInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [expanded, setExpanded] = useState(false);
  const [logSearch, setLogSearch] = useState('');
  const [logFilter, setLogFilter] = useState<LogFilter>('all');
  const [pinnedBottom, setPinnedBottom] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const [wordWrap, setWordWrap] = useState(true);
  const [showLineNums, setShowLineNums] = useState(true);
  const [copiedLogs, setCopiedLogs] = useState(false);

  const logScrollRef = useRef<HTMLDivElement | null>(null);

  const rawLines = state.logs?.lines ?? [];
  const filteredLines = useMemo(() => {
    const matched = filterLogLines(rawLines, logSearch, logFilter);
    return state.newest_top ? [...matched].reverse() : matched;
  }, [rawLines, logSearch, logFilter, state.newest_top]);

  const ramTone = getRamBarTone(state.vm_pct);

  useEffect(() => {
    const el = logScrollRef.current;
    if (!el || state.newest_top || !autoScroll || !pinnedBottom) return;
    el.scrollTop = el.scrollHeight;
  }, [filteredLines, state.newest_top, autoScroll, pinnedBottom, expanded]);

  const handleCopyLogs = async () => {
    try {
      await navigator.clipboard.writeText(filteredLines.join('\n'));
      setCopiedLogs(true);
      setTimeout(() => setCopiedLogs(false), 1800);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleDownloadLogs = () => {
    const blob = new Blob([filteredLines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mc-console-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.log`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleScroll = () => {
    const el = logScrollRef.current;
    if (!el || state.newest_top) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setPinnedBottom(distanceFromBottom <= 28);
  };

  const jumpToBottom = () => {
    const el = logScrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    setPinnedBottom(true);
  };

  const submitCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeCommand(cmdInput);
    if (!clean) return;
    setCmdHistory((prev) => [clean, ...prev.filter((c) => c !== clean)].slice(0, 40));
    setHistoryIdx(-1);
    setCmdInput('');
    await onAction('cmd', clean);
  };

  const handleCmdKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      if (cmdHistory.length === 0) return;
      e.preventDefault();
      const nextIdx = Math.min(historyIdx + 1, cmdHistory.length - 1);
      setHistoryIdx(nextIdx);
      setCmdInput(cmdHistory[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setCmdInput('');
        return;
      }
      e.preventDefault();
      const nextIdx = historyIdx - 1;
      setHistoryIdx(nextIdx);
      setCmdInput(cmdHistory[nextIdx]);
    }
  };

  const getLineColor = (line: string): string => {
    const level = classifyLogLine(line);
    if (level === 'error') return 'text-rose-400';
    if (level === 'warn') return 'text-amber-300';
    if (level === 'success') return 'text-emerald-400';
    if (level === 'chat') return 'text-sky-300';
    return 'text-[#dce3df]';
  };

  return (
    <div className="space-y-4">
      {/* Unified Clean 3-Zone Overview Strip */}
      <section
        aria-label="Server overview"
        className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#e2e5df] dark:divide-[#232c28]"
      >
        {/* Zone 1: Players & Idle Mode */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#525c57] dark:text-[#94a39c]">
                Players &amp; Idle Mode
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#141816] dark:text-white font-mono tabular-nums">
                  {state.online}/{state.max}
                </span>
                <span className="text-xs font-medium text-[#525c57] dark:text-[#94a39c]">
                  {state.auth}
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-bold text-teal-700 dark:text-teal-400">
                {state.idle_label}
              </div>
              <div className="text-xs text-[#525c57] dark:text-[#94a39c] font-mono tabular-nums mt-0.5">
                Stop: {state.rem_stop}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 min-h-[28px]">
            {state.players.length > 0 ? (
              state.players.map((name) => {
                const bedrock = isBedrockPlayer(name);
                return (
                  <span
                    key={name}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-mono font-medium ${
                      bedrock
                        ? 'border-teal-700/25 dark:border-teal-400/30 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300'
                        : 'border-blue-700/25 dark:border-sky-400/30 bg-blue-50 dark:bg-sky-500/15 text-blue-800 dark:text-sky-300'
                    }`}
                  >
                    <span className="font-bold">{bedrock ? '[B]' : '[J]'}</span>
                    <span>{name}</span>
                  </span>
                );
              })
            ) : (
              <span className="text-xs text-[#525c57] dark:text-[#94a39c]">
                No players currently online
              </span>
            )}
          </div>
        </div>

        {/* Zone 2: Performance & VM RAM */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#525c57] dark:text-[#94a39c]">
                Performance &amp; VM RAM
              </p>
              <div className="mt-1 flex items-baseline gap-3">
                <span
                  className={`text-2xl font-bold font-mono tabular-nums ${getTpsColorClass(
                    state.tps,
                  )}`}
                >
                  {formatMetric(state.tps, 1)}{' '}
                  <span className="text-xs font-sans font-semibold">TPS</span>
                </span>
                <span className="text-xs sm:text-sm font-mono font-semibold tabular-nums text-[#141816] dark:text-[#eef2f0]">
                  CPU {formatMetric(state.cpu, 1, '%')}
                </span>
              </div>
            </div>
            <div className="text-right font-mono tabular-nums text-xs text-[#525c57] dark:text-[#94a39c]">
              <div>{formatMetric(state.mspt, 1, ' mspt')}</div>
              <div>{formatMetric(state.ping_ms, 1, ' ms')}</div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5">
              <span className="text-[#525c57] dark:text-[#94a39c]">
                VM {state.vm_used.toFixed(1)} / {state.vm_total.toFixed(1)} GB
              </span>
              <span className={`font-semibold ${ramTone.textClass}`}>
                {state.vm_pct.toFixed(1)}%
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#eceee9] dark:bg-[#0b0e0d] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${ramTone.barClass}`}
                style={{ width: `${Math.min(100, Math.max(2, state.vm_pct))}%` }}
              />
            </div>
          </div>
        </div>

        {/* Zone 3: Backups & Drive Sync */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#525c57] dark:text-[#94a39c]">
                Backups &amp; Drive Sync
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#141816] dark:text-white font-mono tabular-nums">
                  {state.snap_cnt}/{state.max_snaps}
                </span>
                <span className="text-xs font-mono text-[#525c57] dark:text-[#94a39c] tabular-nums">
                  ({state.snap_mb.toFixed(1)} MB)
                </span>
              </div>
            </div>
            <div className="text-right text-xs font-mono tabular-nums">
              <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                Next: {state.next_bk}
              </div>
              <div className="text-[#525c57] dark:text-[#94a39c] mt-0.5">
                Up: {state.uptime}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[#525c57] dark:text-[#94a39c] font-mono tabular-nums">
            <span className="truncate">Sync: {state.last_sync}</span>
            <span className="shrink-0 ml-2 font-semibold text-[#141816] dark:text-[#eef2f0]">
              {state.world_mb.toFixed(1)} MB world
            </span>
          </div>
        </div>
      </section>

      {/* Live Console Card */}
      <section
        aria-label="Live server console"
        className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden"
      >
        {/* Clean Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 bg-[#f9faf8] dark:bg-[#111614] border-b border-[#e2e5df] dark:border-[#232c28] px-3.5 sm:px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onAction('toggle_ab')}
              aria-pressed={state.auto_backup}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                state.auto_backup
                  ? 'border-emerald-700/25 dark:border-emerald-400/35 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                  : 'border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Auto-Backup {state.auto_backup ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => onAction('toggle_rev')}
              aria-pressed={state.newest_top}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                state.newest_top
                  ? 'border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300'
                  : 'border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] text-[#141816] dark:text-[#eef2f0]'
              }`}
            >
              <span>{state.newest_top ? 'Newest Top' : 'Chronological'}</span>
            </button>

            <button
              type="button"
              onClick={() => setAutoScroll((v) => !v)}
              aria-pressed={autoScroll}
              title="Toggle automatic scroll-to-latest"
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                autoScroll
                  ? 'border-emerald-700/25 dark:border-emerald-400/35 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                  : 'border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              {autoScroll ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              <span>{autoScroll ? 'Live Tail' : 'Paused'}</span>
            </button>

            <button
              type="button"
              onClick={() => setWordWrap((v) => !v)}
              aria-pressed={wordWrap}
              title="Toggle line wrapping"
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                wordWrap
                  ? 'border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300'
                  : 'border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              <WrapText className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Wrap</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLineNums((v) => !v)}
              aria-pressed={showLineNums}
              title="Toggle line numbers"
              className={`min-h-[38px] inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                showLineNums
                  ? 'border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300'
                  : 'border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              <Hash className="h-3.5 w-3.5" />
            </button>

            {onChangeLogLinesLimit && (
              <select
                aria-label="Console history lines"
                value={logLinesLimit}
                onChange={(e) => onChangeLogLinesLimit(Number(e.target.value))}
                className="min-h-[38px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] px-2.5 py-1.5 text-xs font-mono font-semibold text-[#141816] dark:text-[#eef2f0] cursor-pointer"
              >
                {LINE_LIMIT_OPTIONS.map((cnt) => (
                  <option key={cnt} value={cnt}>
                    {cnt} lines
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handleCopyLogs}
              title="Copy visible console lines"
              className="min-h-[38px] inline-flex items-center gap-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] px-2.5 py-1.5 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:border-teal-600/50 transition-colors whitespace-nowrap"
            >
              {copiedLogs ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{copiedLogs ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadLogs}
              title="Download visible console as .log"
              className="min-h-[38px] inline-flex items-center gap-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] px-2.5 py-1.5 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:border-teal-600/50 transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">.log</span>
            </button>

            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] px-3 py-1.5 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:border-teal-600/50 transition-colors whitespace-nowrap"
            >
              {expanded ? (
                <Minimize2 className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
              )}
              <span>{expanded ? 'Collapse' : 'Expand'}</span>
            </button>
          </div>

          {/* Search & Level Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full xl:w-auto xl:flex-1 xl:justify-end">
            <div className="relative w-full sm:flex-1 sm:max-w-[260px] sm:min-w-[160px]">
              <Search className="h-3.5 w-3.5 text-[#7a857f] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Filter console logs"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Filter logs..."
                className="w-full min-h-[40px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#0b0e0d] pl-8 pr-3 py-1.5 text-xs text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-5 sm:flex items-center gap-0.5 rounded-xl bg-[#eceee9] dark:bg-[#0b0e0d] p-1 border border-[#d6dad2] dark:border-[#232c28]">
              {(['all', 'error', 'warn', 'chat', 'info'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLogFilter(lvl)}
                  className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition-colors ${
                    logFilter === lvl
                      ? 'bg-white dark:bg-[#1b2320] text-[#141816] dark:text-white shadow-xs'
                      : 'text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* High-Contrast Charcoal Terminal Viewport */}
        <div className="relative bg-[#111615]">
          <div
            ref={logScrollRef}
            onScroll={handleScroll}
            data-testid="console-log-viewport"
            style={{
              height: expanded ? 'calc(100vh - 220px)' : '440px',
              minHeight: '300px',
            }}
            className={`terminal-scroll overflow-y-auto ${wordWrap ? '' : 'overflow-x-auto'} px-3 py-2.5 font-mono text-xs sm:text-[13px] leading-relaxed space-y-0.5 transition-[height] duration-200`}
          >
            {filteredLines.length > 0 ? (
              filteredLines.map((line, i) => {
                const parts = parseLogLineParts(line);
                return (
                  <div
                    key={`${i}-${line.slice(0, 24)}`}
                    className={`flex items-start gap-2 rounded px-1.5 py-0.5 hover:bg-white/[0.04] ${
                      wordWrap ? 'break-words whitespace-pre-wrap' : 'whitespace-pre'
                    } ${getLineColor(line)}`}
                  >
                    {showLineNums && (
                      <span className="w-8 shrink-0 text-right text-[11px] text-[#526059] select-none tabular-nums">
                        {i + 1}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      {parts.timestamp ? (
                        <>
                          <span className="text-[#6b7d75] mr-1.5">{parts.timestamp}</span>
                          <span className="text-[#8da096] mr-1.5">{parts.source}</span>
                          <span>{parts.message}</span>
                        </>
                      ) : (
                        line
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center text-[#94a39c] font-sans text-sm">
                No log lines match the current filter.
              </div>
            )}
          </div>

          {!state.newest_top && !pinnedBottom && (
            <button
              type="button"
              onClick={jumpToBottom}
              className="absolute bottom-3 right-4 inline-flex items-center gap-1.5 rounded-full border border-teal-400/40 bg-[#1a2220]/95 px-3.5 py-1.5 text-xs font-semibold text-teal-300 shadow-lg hover:bg-[#222d2a]"
            >
              <ArrowDown className="h-3.5 w-3.5" />
              <span>Jump to latest</span>
            </button>
          )}
        </div>

        {/* Log Stats Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f9faf8] dark:bg-[#111614] border-t border-b border-[#e2e5df] dark:border-[#232c28] px-4 py-2 text-xs font-mono tabular-nums text-[#525c57] dark:text-[#94a39c]">
          <div>
            Showing {filteredLines.length} of {rawLines.length} fetched ({state.logs?.total ?? rawLines.length} total in latest.log) |{' '}
            <span className="font-semibold text-rose-700 dark:text-rose-400">
              Errors: {state.logs?.err ?? 0}
            </span>{' '}
            |{' '}
            <span className="font-semibold text-amber-700 dark:text-amber-300">
              Warnings: {state.logs?.warn ?? 0}
            </span>{' '}
            |{' '}
            <span className="text-[#141816] dark:text-[#eef2f0]">
              Info: {state.logs?.info ?? 0}
            </span>
          </div>
          {(logSearch || logFilter !== 'all') && (
            <span className="font-semibold text-teal-700 dark:text-teal-400">
              Showing {filteredLines.length} filtered
            </span>
          )}
        </div>

        {/* Command Input & Quick Commands */}
        {state.role === 'viewer' ? (
          <div className="flex flex-wrap items-center justify-between gap-2.5 p-3.5 bg-white dark:bg-[#151b19]">
            <span className="text-xs font-semibold text-sky-800 dark:text-sky-300">
              Read-Only Friend Mode — Console logs are visible, but command execution is admin-only.
            </span>
            <button
              type="button"
              onClick={onRefresh}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-4 py-2 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh Logs</span>
            </button>
          </div>
        ) : (
          <>
            <form
              onSubmit={submitCommand}
              className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 p-3.5 bg-white dark:bg-[#151b19]"
            >
              <div className="relative flex-1 min-w-[200px]">
                <span
                  aria-hidden="true"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono font-bold text-teal-700 dark:text-teal-400 select-none"
                >
                  &gt;
                </span>
                <input
                  type="text"
                  aria-label="Server console command"
                  value={cmdInput}
                  onChange={(e) => setCmdInput(e.target.value)}
                  onKeyDown={handleCmdKeyDown}
                  placeholder="Send server command (leading / stripped, ↑↓ history)..."
                  className="w-full min-h-[46px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] pl-8 pr-3.5 py-2.5 text-sm font-mono text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="submit"
                  className="min-h-[46px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-500 px-5 py-2.5 text-sm font-bold text-white dark:text-[#0b0e0d] hover:bg-teal-800 dark:hover:bg-teal-400 active:scale-[0.98] transition-all whitespace-nowrap"
                >
                  <Send className="h-4 w-4" />
                  <span>Send</span>
                </button>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-4 py-2.5 text-sm font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] transition-colors whitespace-nowrap"
                >
                  <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </form>

            {/* Quick Command Row (40px tap targets for phone comfort) */}
            <div className="flex flex-wrap items-center gap-2 px-3.5 pb-4 pt-1 bg-white dark:bg-[#151b19]">
              {SERVER_QUICK_CMDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => onAction('cmd', cmd)}
                  className="min-h-[38px] rounded-xl border border-sky-700/25 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/15 px-3 py-1.5 text-xs font-mono font-semibold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-500/25 active:scale-[0.97] transition-all whitespace-nowrap"
                >
                  {cmd}
                </button>
              ))}

              {BEDROCK_QUICK_CMDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => onAction('cmd', cmd)}
                  className="min-h-[38px] rounded-xl border border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 px-3 py-1.5 text-xs font-mono font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 active:scale-[0.97] transition-all whitespace-nowrap"
                >
                  {cmd}
                </button>
              ))}

              <button
                type="button"
                onClick={() => onAction('playit')}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-3 py-1.5 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] active:scale-[0.97] transition-all whitespace-nowrap"
              >
                <RotateCw className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                <span>Playit</span>
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
};
