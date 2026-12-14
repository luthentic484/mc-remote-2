import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronUp,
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
  X,
  Zap,
} from 'lucide-react';
import type { ActionName, ServerState } from '../types/server';
import {
  classifyLogLine,
  filterLogLines,
  formatMetric,
  getCommandSuggestions,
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
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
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
  expanded: controlledExpanded,
  onExpandedChange,
  logLinesLimit = 300,
  onChangeLogLinesLimit,
}) => {
  const [cmdInput, setCmdInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [localExpanded, setLocalExpanded] = useState(false);
  const [fsSearchOpen, setFsSearchOpen] = useState(false);
  const [fsQuickOpen, setFsQuickOpen] = useState(false);
  const [logSearch, setLogSearch] = useState('');
  const [logFilter, setLogFilter] = useState<LogFilter>('all');
  const [pinnedBottom, setPinnedBottom] = useState(true);
  const [pinnedTop, setPinnedTop] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const [wordWrap, setWordWrap] = useState(true);
  const [showLineNums, setShowLineNums] = useState(true);
  const [copiedLogs, setCopiedLogs] = useState(false);

  const expanded = controlledExpanded ?? localExpanded;
  const setExpanded = (next: boolean) => {
    setLocalExpanded(next);
    onExpandedChange?.(next);
  };

  const logScrollRef = useRef<HTMLDivElement | null>(null);
  const cmdInputRef = useRef<HTMLInputElement | null>(null);

  const rawLines = state.logs?.lines ?? [];
  const filteredLines = useMemo(() => {
    const matched = filterLogLines(rawLines, logSearch, logFilter);
    return state.newest_top ? [...matched].reverse() : matched;
  }, [rawLines, logSearch, logFilter, state.newest_top]);

  const cmdSuggestions = useMemo(() => getCommandSuggestions(cmdInput, 6), [cmdInput]);
  const ramTone = getRamBarTone(state.vm_pct);

  useEffect(() => {
    const el = logScrollRef.current;
    if (!el || !autoScroll) return;
    if (state.newest_top) {
      if (pinnedTop) el.scrollTop = 0;
    } else if (pinnedBottom) {
      el.scrollTop = el.scrollHeight;
    }
  }, [filteredLines, state.newest_top, autoScroll, pinnedBottom, pinnedTop, expanded]);

  useEffect(() => {
    if (!expanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [expanded]);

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
    if (!el) return;
    setPinnedTop(el.scrollTop <= 28);
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setPinnedBottom(distanceFromBottom <= 28);
  };

  const jumpToTop = () => {
    const el = logScrollRef.current;
    if (!el) return;
    el.scrollTop = 0;
    setPinnedTop(true);
  };

  const jumpToBottom = () => {
    const el = logScrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    setPinnedBottom(true);
  };

  const stepHistory = (direction: 'older' | 'newer') => {
    if (cmdHistory.length === 0) return;
    if (direction === 'older') {
      const nextIdx = Math.min(historyIdx + 1, cmdHistory.length - 1);
      setHistoryIdx(nextIdx);
      setCmdInput(cmdHistory[nextIdx]);
      return;
    }
    if (historyIdx <= 0) {
      setHistoryIdx(-1);
      setCmdInput('');
      return;
    }
    const nextIdx = historyIdx - 1;
    setHistoryIdx(nextIdx);
    setCmdInput(cmdHistory[nextIdx]);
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
      stepHistory('older');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      stepHistory('newer');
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

  const applySuggestion = (sug: string) => {
    setCmdInput(sug);
    cmdInputRef.current?.focus();
  };

  const renderLogLines = () => (
    <div
      ref={logScrollRef}
      onScroll={handleScroll}
      data-testid="console-log-viewport"
      className={`terminal-scroll h-full overflow-y-auto ${
        wordWrap ? '' : 'overflow-x-auto'
      } px-2.5 sm:px-3.5 py-2 font-mono text-[11.5px] sm:text-[13px] leading-relaxed space-y-0.5`}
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
                <span className="w-7 sm:w-8 shrink-0 text-right text-[10px] sm:text-[11px] text-[#526059] select-none tabular-nums">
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
  );

  const renderJumpFloating = () => {
    if (state.newest_top && !pinnedTop) {
      return (
        <button
          type="button"
          onClick={jumpToTop}
          className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-teal-400/40 bg-[#1a2220]/95 px-3.5 py-1.5 text-xs font-semibold text-teal-300 shadow-lg hover:bg-[#222d2a]"
        >
          <ArrowUp className="h-3.5 w-3.5" />
          <span>Top (Newest)</span>
        </button>
      );
    }
    if (!state.newest_top && !pinnedBottom) {
      return (
        <button
          type="button"
          onClick={jumpToBottom}
          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-teal-400/40 bg-[#1a2220]/95 px-3.5 py-1.5 text-xs font-semibold text-teal-300 shadow-lg hover:bg-[#222d2a]"
        >
          <ArrowDown className="h-3.5 w-3.5" />
          <span>Latest</span>
        </button>
      );
    }
    return null;
  };

  const renderCommandBar = (isFullscreen: boolean) => {
    if (state.role === 'viewer') {
      return (
        <div
          className={`flex flex-wrap items-center justify-between gap-2.5 p-2.5 ${
            isFullscreen ? 'bg-[#111615] text-[#94a39c]' : 'bg-white dark:bg-[#151b19]'
          }`}
        >
          <span className="text-xs font-semibold text-sky-600 dark:text-sky-300">
            Read-Only Friend Mode — Console logs are visible, but commands are admin-only.
          </span>
          <button
            type="button"
            onClick={onRefresh}
            className="min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#2a3530] bg-[#1b2320] px-3 py-1.5 text-xs font-semibold text-[#eef2f0]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      );
    }

    return (
      <div className={isFullscreen ? 'space-y-1.5' : 'space-y-1'}>
        {/* Live Slash-Command Suggestions */}
        {cmdSuggestions.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="text-[10px] font-mono uppercase text-[#7a857f] shrink-0">Hint:</span>
            {cmdSuggestions.map((sug) => (
              <button
                key={sug}
                type="button"
                onClick={() => applySuggestion(sug)}
                className="shrink-0 rounded-lg border border-teal-500/35 bg-teal-500/15 px-2.5 py-1 text-xs font-mono font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-500/25"
              >
                {sug}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={submitCommand} className="flex items-center gap-1.5 sm:gap-2">
          {/* Phone History Up/Down Stepper */}
          <div
            className={`flex items-center rounded-xl border p-0.5 shrink-0 ${
              isFullscreen
                ? 'border-[#2a3530] bg-[#0b0e0d]'
                : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#0b0e0d]'
            }`}
          >
            <button
              type="button"
              onClick={() => stepHistory('older')}
              disabled={cmdHistory.length === 0}
              aria-label="Previous command"
              title="Previous command"
              className="flex h-8 w-6 sm:w-7 items-center justify-center rounded-lg text-[#7a857f] hover:text-teal-500 disabled:opacity-35"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => stepHistory('newer')}
              disabled={historyIdx < 0}
              aria-label="Next command"
              title="Next command"
              className="flex h-8 w-6 sm:w-7 items-center justify-center rounded-lg text-[#7a857f] hover:text-teal-500 disabled:opacity-35"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>

          <div className="relative flex-1 min-w-0">
            <span
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-mono font-bold text-teal-600 dark:text-teal-400 select-none"
            >
              &gt;
            </span>
            <input
              ref={cmdInputRef}
              type="text"
              aria-label="Server console command"
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              onKeyDown={handleCmdKeyDown}
              placeholder={isFullscreen ? 'Type command (no / needed)...' : 'Send server command (↑↓ history)...'}
              className={`w-full min-h-[40px] sm:min-h-[42px] rounded-xl border pl-7 pr-8 py-1.5 text-xs sm:text-sm font-mono focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 ${
                isFullscreen
                  ? 'border-[#2a3530] bg-[#0b0e0d] text-white placeholder:text-[#6b7d75]'
                  : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] text-[#141816] dark:text-white placeholder:text-[#7a857f]'
              }`}
            />
            {cmdInput && (
              <button
                type="button"
                onClick={() => setCmdInput('')}
                aria-label="Clear command input"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#7a857f] hover:text-rose-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="submit"
            aria-label="Send command"
            className="min-h-[40px] sm:min-h-[42px] shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 dark:bg-teal-500 px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-bold text-white dark:text-[#0b0e0d] hover:bg-teal-800 dark:hover:bg-teal-400 active:scale-[0.97] transition-all whitespace-nowrap"
          >
            <Send className="h-4 w-4" />
            <span className={isFullscreen ? 'hidden sm:inline' : ''}>Send</span>
          </button>

          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh console"
            title="Refresh console"
            className={`min-h-[40px] sm:min-h-[42px] shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-semibold active:scale-[0.97] transition-all whitespace-nowrap ${
              isFullscreen
                ? 'border-[#2a3530] bg-[#1b2320] text-[#eef2f0] hover:bg-[#232d29]'
                : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29]'
            }`}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {!isFullscreen && <span className="hidden sm:inline">Refresh</span>}
          </button>
        </form>
      </div>
    );
  };

  if (expanded) {
    const statusDot =
      state.status === 'ONLINE'
        ? 'bg-emerald-400'
        : state.status === 'BOOTING'
          ? 'bg-amber-400'
          : 'bg-rose-400';

    const fullscreenNode = (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Full-screen console"
        className="fixed inset-0 z-[100] h-[100dvh] w-screen bg-[#0b0e0d] text-[#eef2f0] flex flex-col overflow-hidden"
      >
        {/* Minimal Full-Screen Console Header with Newest First + Top/Bottom + Small Refresh + Exit */}
        <div className="shrink-0 bg-[#111615] border-b border-[#232c28] px-2.5 sm:px-3.5 py-2 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${statusDot}`} />
              <span className="text-xs sm:text-sm font-bold tracking-wide truncate">
                {state.online}/{state.max}
              </span>
              <span className="text-[11px] font-mono text-[#8da096] hidden sm:inline">
                {state.status} · {formatMetric(state.tps, 1)} TPS · {filteredLines.length}L
              </span>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {/* Newest First / Chronological Toggle */}
              <button
                type="button"
                onClick={() => onAction('toggle_rev')}
                aria-pressed={state.newest_top}
                title={state.newest_top ? 'Sorted Newest First (tap for Chronological)' : 'Sorted Old->New (tap for Newest First)'}
                className={`h-8 px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 ${
                  state.newest_top
                    ? 'border-teal-500/40 bg-teal-500/15 text-teal-300'
                    : 'border-[#2a3530] bg-[#1b2320] text-[#d0d7d3]'
                }`}
              >
                <ArrowUpDown className="h-3 w-3" />
                <span>{state.newest_top ? 'Newest' : 'Old->New'}</span>
              </button>

              {/* Jump Top / Bottom Controls */}
              <button
                type="button"
                onClick={jumpToTop}
                aria-label="Jump to top of console"
                title="Jump to Top"
                className="h-8 w-8 rounded-lg border border-[#2a3530] bg-[#1b2320] text-[#eef2f0] hover:border-teal-400/50 inline-flex items-center justify-center"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={jumpToBottom}
                aria-label="Jump to bottom of console"
                title="Jump to Bottom"
                className="h-8 w-8 rounded-lg border border-[#2a3530] bg-[#1b2320] text-[#eef2f0] hover:border-teal-400/50 inline-flex items-center justify-center"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setAutoScroll((v) => !v)}
                aria-pressed={autoScroll}
                title={autoScroll ? 'Pause live tail' : 'Resume live tail'}
                className={`h-8 w-8 sm:w-auto sm:px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1 ${
                  autoScroll
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-[#2a3530] bg-[#1b2320] text-[#94a39c]'
                }`}
              >
                {autoScroll ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                <span className="hidden md:inline">{autoScroll ? 'Live' : 'Paused'}</span>
              </button>

              <button
                type="button"
                onClick={() => setFsSearchOpen((v) => !v)}
                aria-pressed={fsSearchOpen}
                title="Filter & wrap tools"
                className={`h-8 w-8 rounded-lg border inline-flex items-center justify-center ${
                  fsSearchOpen || logSearch || logFilter !== 'all'
                    ? 'border-teal-500/40 bg-teal-500/15 text-teal-300'
                    : 'border-[#2a3530] bg-[#1b2320] text-[#94a39c]'
                }`}
              >
                <Search className="h-3.5 w-3.5" />
              </button>

              {state.role !== 'viewer' && (
                <button
                  type="button"
                  onClick={() => setFsQuickOpen((v) => !v)}
                  aria-pressed={fsQuickOpen}
                  title="Toggle quick commands"
                  className={`h-8 w-8 rounded-lg border inline-flex items-center justify-center ${
                    fsQuickOpen
                      ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                      : 'border-[#2a3530] bg-[#1b2320] text-[#94a39c]'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={onRefresh}
                title="Refresh logs"
                aria-label="Refresh logs"
                className="h-8 w-8 rounded-lg border border-[#2a3530] bg-[#1b2320] text-[#eef2f0] hover:border-teal-400/50 inline-flex items-center justify-center"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Exit full-screen console"
                className="h-8 px-2.5 rounded-lg border border-rose-500/40 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 text-xs font-bold inline-flex items-center gap-1"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Exit</span>
              </button>
            </div>
          </div>

          {fsSearchOpen && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="relative flex-1 min-w-[140px]">
                <Search className="h-3.5 w-3.5 text-[#7a857f] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Search full-screen logs..."
                  className="w-full h-8 rounded-lg border border-[#2a3530] bg-[#0b0e0d] pl-8 pr-3 text-xs text-white focus:outline-none focus:border-teal-400"
                />
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-[#0b0e0d] p-0.5 border border-[#232c28]">
                {(['all', 'error', 'warn', 'chat', 'info'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLogFilter(lvl)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold capitalize ${
                      logFilter === lvl ? 'bg-[#1b2320] text-white' : 'text-[#8da096]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setWordWrap((v) => !v)}
                aria-pressed={wordWrap}
                className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 ${
                  wordWrap
                    ? 'border-teal-500/40 bg-teal-500/15 text-teal-300'
                    : 'border-[#2a3530] bg-[#1b2320] text-[#94a39c]'
                }`}
              >
                <WrapText className="h-3.5 w-3.5" />
                <span>Wrap</span>
              </button>
            </div>
          )}
        </div>

        {/* Full-Height Terminal Logs */}
        <div className="relative flex-1 min-h-0 bg-[#0b0e0d]">
          {renderLogLines()}
          {renderJumpFloating()}
        </div>

        {/* Pinned Bottom Command Dock */}
        <div className="shrink-0 bg-[#111615] border-t border-[#232c28] p-2.5 sm:p-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] space-y-2">
          {fsQuickOpen && state.role !== 'viewer' && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {[...SERVER_QUICK_CMDS, ...BEDROCK_QUICK_CMDS].map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => onAction('cmd', cmd)}
                  className="shrink-0 rounded-lg border border-sky-400/30 bg-sky-500/15 px-2.5 py-1.5 text-xs font-mono font-semibold text-sky-300"
                >
                  {cmd}
                </button>
              ))}
            </div>
          )}
          {renderCommandBar(true)}
        </div>
      </div>
    );

    return typeof document !== 'undefined' ? createPortal(fullscreenNode, document.body) : fullscreenNode;
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2 sm:gap-3 overflow-hidden">
      {/* Compact Static Server Overview Strip */}
      <section
        aria-label="Server overview"
        className="shrink-0 rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28]"
      >
        {/* Compact Phone Summary (<768px) to maximize static console room */}
        <div className="md:hidden px-3 py-2 grid grid-cols-3 gap-2 text-xs">
          <div className="min-w-0">
            <div className="text-[10px] font-semibold text-[#525c57] dark:text-[#94a39c]">Players</div>
            <div className="font-mono font-bold text-[#141816] dark:text-white truncate">
              {state.online}/{state.max} · {state.idle_label.split(' ')[0]}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold text-[#525c57] dark:text-[#94a39c]">TPS / RAM</div>
            <div className="font-mono font-bold truncate">
              <span className={getTpsColorClass(state.tps)}>{formatMetric(state.tps, 1)}</span>
              <span className="text-[#525c57] dark:text-[#94a39c]"> · </span>
              <span className={ramTone.textClass}>{state.vm_pct.toFixed(0)}%</span>
            </div>
          </div>
          <div className="min-w-0 text-right">
            <div className="text-[10px] font-semibold text-[#525c57] dark:text-[#94a39c]">Backups</div>
            <div className="font-mono font-bold text-[#141816] dark:text-white truncate">
              {state.snap_cnt}/{state.max_snaps} · {state.next_bk}
            </div>
          </div>
        </div>

        {/* Desktop 3-Zone Overview Strip (>=768px) */}
        <div className="hidden md:grid md:grid-cols-3 divide-x divide-[#e2e5df] dark:divide-[#232c28]">
          {/* Zone 1: Players & Idle Mode */}
          <div className="p-3.5 flex flex-col justify-between gap-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-[#525c57] dark:text-[#94a39c]">
                  Players &amp; Idle Mode
                </p>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="text-xl font-bold text-[#141816] dark:text-white font-mono tabular-nums">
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
                <div className="text-[11px] text-[#525c57] dark:text-[#94a39c] font-mono tabular-nums">
                  Stop: {state.rem_stop}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1 min-h-[22px]">
              {state.players.length > 0 ? (
                state.players.map((name) => {
                  const bedrock = isBedrockPlayer(name);
                  return (
                    <span
                      key={name}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-mono font-medium ${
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
                <span className="text-[11px] text-[#525c57] dark:text-[#94a39c]">
                  No players currently online
                </span>
              )}
            </div>
          </div>

          {/* Zone 2: Performance & VM RAM */}
          <div className="p-3.5 flex flex-col justify-between gap-2">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-[#525c57] dark:text-[#94a39c]">
                  Performance &amp; VM RAM
                </p>
                <div className="mt-0.5 flex items-baseline gap-3">
                  <span
                    className={`text-xl font-bold font-mono tabular-nums ${getTpsColorClass(
                      state.tps,
                    )}`}
                  >
                    {formatMetric(state.tps, 1)}{' '}
                    <span className="text-xs font-sans font-semibold">TPS</span>
                  </span>
                  <span className="text-xs font-mono font-semibold tabular-nums text-[#141816] dark:text-[#eef2f0]">
                    CPU {formatMetric(state.cpu, 1, '%')}
                  </span>
                </div>
              </div>
              <div className="text-right font-mono tabular-nums text-[11px] text-[#525c57] dark:text-[#94a39c]">
                <div>{formatMetric(state.mspt, 1, ' mspt')}</div>
                <div>{formatMetric(state.ping_ms, 1, ' ms')}</div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums mb-1">
                <span className="text-[#525c57] dark:text-[#94a39c]">
                  VM {state.vm_used.toFixed(1)} / {state.vm_total.toFixed(1)} GB
                </span>
                <span className={`font-semibold ${ramTone.textClass}`}>
                  {state.vm_pct.toFixed(1)}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#eceee9] dark:bg-[#0b0e0d] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${ramTone.barClass}`}
                  style={{ width: `${Math.min(100, Math.max(2, state.vm_pct))}%` }}
                />
              </div>
            </div>
          </div>

          {/* Zone 3: Backups & Drive Sync */}
          <div className="p-3.5 flex flex-col justify-between gap-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-[#525c57] dark:text-[#94a39c]">
                  Backups &amp; Drive Sync
                </p>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="text-xl font-bold text-[#141816] dark:text-white font-mono tabular-nums">
                    {state.snap_cnt}/{state.max_snaps}
                  </span>
                  <span className="text-xs font-mono text-[#525c57] dark:text-[#94a39c] tabular-nums">
                    ({state.snap_mb.toFixed(1)} MB)
                  </span>
                </div>
              </div>
              <div className="text-right text-[11px] font-mono tabular-nums">
                <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                  Next: {state.next_bk}
                </div>
                <div className="text-[#525c57] dark:text-[#94a39c]">Up: {state.uptime}</div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#525c57] dark:text-[#94a39c] font-mono tabular-nums">
              <span className="truncate">Sync: {state.last_sync}</span>
              <span className="shrink-0 ml-2 font-semibold text-[#141816] dark:text-[#eef2f0]">
                {state.world_mb.toFixed(1)} MB world
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Flexing Static-Container Live Console Card */}
      <section
        aria-label="Live server console"
        className="flex-1 min-h-0 flex flex-col rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden"
      >
        {/* Clean Toolbar */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 bg-[#f9faf8] dark:bg-[#111614] border-b border-[#e2e5df] dark:border-[#232c28] px-3 sm:px-4 py-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onAction('toggle_ab')}
              aria-pressed={state.auto_backup}
              className={`min-h-[34px] inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                state.auto_backup
                  ? 'border-emerald-700/25 dark:border-emerald-400/35 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                  : 'border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Auto-Backup</span>
              <span>{state.auto_backup ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => onAction('toggle_rev')}
              aria-pressed={state.newest_top}
              className={`min-h-[34px] inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                state.newest_top
                  ? 'border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300'
                  : 'border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] text-[#141816] dark:text-[#eef2f0]'
              }`}
            >
              <ArrowUpDown className="h-3 w-3" />
              <span>{state.newest_top ? 'Newest' : 'Old->New'}</span>
            </button>

            <button
              type="button"
              onClick={() => setAutoScroll((v) => !v)}
              aria-pressed={autoScroll}
              title="Toggle automatic scroll-to-latest"
              className={`min-h-[34px] inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                autoScroll
                  ? 'border-emerald-700/25 dark:border-emerald-400/35 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                  : 'border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              {autoScroll ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              <span>{autoScroll ? 'Live' : 'Paused'}</span>
            </button>

            <button
              type="button"
              onClick={() => setWordWrap((v) => !v)}
              aria-pressed={wordWrap}
              title="Toggle line wrapping"
              className={`min-h-[34px] hidden sm:inline-flex items-center gap-1 rounded-xl border px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                wordWrap
                  ? 'border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300'
                  : 'border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] text-[#525c57] dark:text-[#94a39c]'
              }`}
            >
              <WrapText className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setShowLineNums((v) => !v)}
              aria-pressed={showLineNums}
              title="Toggle line numbers"
              className={`min-h-[34px] hidden sm:inline-flex items-center gap-1 rounded-xl border px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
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
                className="min-h-[34px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] px-2 py-1 text-xs font-mono font-semibold text-[#141816] dark:text-[#eef2f0] cursor-pointer"
              >
                {LINE_LIMIT_OPTIONS.map((cnt) => (
                  <option key={cnt} value={cnt}>
                    {cnt}L
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handleCopyLogs}
              title="Copy visible console lines"
              className="min-h-[34px] hidden md:inline-flex items-center gap-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] px-2 py-1 text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
            >
              {copiedLogs ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={handleDownloadLogs}
              title="Download visible console as .log"
              className="min-h-[34px] hidden md:inline-flex items-center gap-1 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#1b2320] px-2 py-1 text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
            >
              <Download className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-expanded={expanded}
              title="Open distraction-free full-screen console"
              className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border border-teal-600/35 bg-teal-50 dark:bg-teal-500/15 px-2.5 sm:px-3 py-1 text-xs font-bold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 transition-colors whitespace-nowrap"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Expand</span>
            </button>
          </div>

          {/* Search & Level Filter */}
          <div className="flex items-center gap-1.5 w-full xl:w-auto xl:flex-1 xl:justify-end">
            <div className="relative flex-1 sm:max-w-[220px]">
              <Search className="h-3.5 w-3.5 text-[#7a857f] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Filter console logs"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Filter..."
                className="w-full min-h-[34px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#0b0e0d] pl-8 pr-2.5 py-1 text-xs text-[#141816] dark:text-white placeholder:text-[#7a857f] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-0.5 rounded-xl bg-[#eceee9] dark:bg-[#0b0e0d] p-0.5 border border-[#d6dad2] dark:border-[#232c28] shrink-0">
              {(['all', 'error', 'warn', 'chat', 'info'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLogFilter(lvl)}
                  className={`min-h-[28px] rounded-lg px-2 py-0.5 text-[11px] font-semibold capitalize transition-colors ${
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

        {/* Flexing Charcoal Terminal Viewport (scrolls internally, never pushes page) */}
        <div className="relative flex-1 min-h-0 bg-[#111615]">
          {renderLogLines()}
          {renderJumpFloating()}
        </div>

        {/* Log Stats Bar */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 bg-[#f9faf8] dark:bg-[#111614] border-t border-b border-[#e2e5df] dark:border-[#232c28] px-3 sm:px-4 py-1.5 text-[11px] font-mono tabular-nums text-[#525c57] dark:text-[#94a39c]">
          <div>
            Showing {filteredLines.length}/{rawLines.length} ({state.logs?.total ?? rawLines.length} total) ·{' '}
            <span className="font-semibold text-rose-700 dark:text-rose-400">Err:{state.logs?.err ?? 0}</span> ·{' '}
            <span className="font-semibold text-amber-700 dark:text-amber-300">Warn:{state.logs?.warn ?? 0}</span> ·{' '}
            <span className="text-[#141816] dark:text-[#eef2f0]">Info:{state.logs?.info ?? 0}</span>
          </div>
          {(logSearch || logFilter !== 'all') && (
            <span className="font-semibold text-teal-700 dark:text-teal-400">Filtered: {filteredLines.length}</span>
          )}
        </div>

        {/* Pinned Static Bottom Command & Quick Action Dock */}
        <div className="shrink-0 p-2.5 sm:p-3 space-y-2 bg-white dark:bg-[#151b19]">
          {renderCommandBar(false)}

          {state.role !== 'viewer' && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {SERVER_QUICK_CMDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => onAction('cmd', cmd)}
                  className="shrink-0 min-h-[34px] rounded-xl border border-sky-700/25 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/15 px-2.5 py-1 text-xs font-mono font-semibold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-500/25 active:scale-[0.97] transition-all whitespace-nowrap"
                >
                  {cmd}
                </button>
              ))}

              {BEDROCK_QUICK_CMDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => onAction('cmd', cmd)}
                  className="shrink-0 min-h-[34px] rounded-xl border border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 px-2.5 py-1 text-xs font-mono font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 active:scale-[0.97] transition-all whitespace-nowrap"
                >
                  {cmd}
                </button>
              ))}

              <button
                type="button"
                onClick={() => onAction('playit')}
                className="shrink-0 min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-2.5 py-1 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] active:scale-[0.97] transition-all whitespace-nowrap"
              >
                <RotateCw className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                <span>Playit</span>
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
