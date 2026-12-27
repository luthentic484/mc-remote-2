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
  MessageCircle,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  RotateCw,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  WrapText,
  X,
  Zap,
} from 'lucide-react';
import type { ActionName, ServerState } from '../types/server';
import { ExpandableSearchInput } from './MotionPrimitives';
import {
  classifyLogLine,
  filterLogLines,
  formatMetric,
  getCommandSuggestions,
  getRamBarTone,
  getTpsColorClass,
  isBedrockPlayer,
  parseChatLogLine,
  parseLogLineParts,
  sanitizeCommand,
  type LogFilter,
} from '../utils/consoleFormat';
import { ConsoleChatFeed } from './ConsoleChatFeed';
import { parsePresenceLogLine } from '../utils/alertEngine';
import { detectSwipeAxisLock, evaluateSheetDismiss, type SwipeAxisLock } from '../utils/swipeGestures';
import {
  formatIstDateTime,
  formatIstFilenameStamp,
  formatIstTimeFromUtcHms,
  formatLogLineToIst,
} from '../utils/istTime';

interface ConsoleTabProps {
  state: ServerState;
  onAction: (action: ActionName, cmd?: string) => Promise<void> | void;
  onRefresh: () => void;
  refreshing: boolean;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  logLinesLimit?: number;
  onChangeLogLinesLimit?: (lines: number) => void;
  chatMuted?: boolean;
  onToggleChatMute?: () => void;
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
  chatMuted = false,
  onToggleChatMute,
}) => {
  const [cmdInput, setCmdInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [localExpanded, setLocalExpanded] = useState(false);
  const [chatMode, setChatMode] = useState(false);
  const [fsSearchOpen, setFsSearchOpen] = useState(false);
  const [fsQuickOpen, setFsQuickOpen] = useState(false);
  const [logSearch, setLogSearch] = useState('');
  const [logFilter, setLogFilter] = useState<LogFilter>('all');
  const [pinnedBottom, setPinnedBottom] = useState(true);
  const [pinnedTop, setPinnedTop] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const [wordWrap, setWordWrap] = useState(true);
  const [showLineNums, setShowLineNums] = useState(true);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [copiedLogs, setCopiedLogs] = useState(false);
  const [fsDragY, setFsDragY] = useState(0);
  const fsDragRef = useRef<{
    startX: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velY: number;
    lock: SwipeAxisLock;
  } | null>(null);

  const expanded = controlledExpanded ?? localExpanded;
  const setExpanded = (next: boolean) => {
    setFsDragY(0);
    fsDragRef.current = null;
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

  const chatMessages = useMemo(() => {
    const out = [];
    for (let i = 0; i < rawLines.length; i++) {
      const parsed = parseChatLogLine(rawLines[i], i);
      if (parsed) out.push(parsed);
    }
    return out;
  }, [rawLines]);

  const presenceEvents = useMemo(() => {
    const out = [];
    for (let i = 0; i < rawLines.length; i++) {
      const parsed = parsePresenceLogLine(rawLines[i], i);
      if (parsed) out.push(parsed);
    }
    return out;
  }, [rawLines]);

  const cmdSuggestions = useMemo(
    () => (chatMode ? [] : getCommandSuggestions(cmdInput, 6)),
    [chatMode, cmdInput],
  );
  const ramTone = getRamBarTone(state.vm_pct);

  useEffect(() => {
    const el = logScrollRef.current;
    if (!el || !autoScroll) return;
    if (chatMode) {
      if (pinnedBottom) el.scrollTop = el.scrollHeight;
      return;
    }
    if (state.newest_top) {
      if (pinnedTop) el.scrollTop = 0;
    } else if (pinnedBottom) {
      el.scrollTop = el.scrollHeight;
    }
  }, [filteredLines, chatMessages, chatMode, state.newest_top, autoScroll, pinnedBottom, pinnedTop, expanded]);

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
      const text = chatMode
        ? chatMessages
            .map((m) => `[${formatIstTimeFromUtcHms(m.timestamp)}] ${m.sender}: ${m.text}`)
            .join('\n')
        : filteredLines.map(formatLogLineToIst).join('\n');
      await navigator.clipboard.writeText(text);
      setCopiedLogs(true);
      setTimeout(() => setCopiedLogs(false), 1800);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleDownloadLogs = () => {
    const blob = new Blob([filteredLines.map(formatLogLineToIst).join('\n') + '\n'], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mc-console-${formatIstFilenameStamp()}-IST.log`;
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
    if (chatMode) {
      const strippedSay = cmdInput.trim().replace(/^\/?say\s+/i, '').trim();
      if (!strippedSay) return;
      const sayCmd = `say ${strippedSay}`;
      setCmdInput('');
      await onAction('cmd', sayCmd);
      setTimeout(jumpToBottom, 50);
      return;
    }

    const clean = sanitizeCommand(cmdInput);
    if (!clean) return;
    setCmdHistory((prev) => [clean, ...prev.filter((c) => c !== clean)].slice(0, 40));
    setHistoryIdx(-1);
    setCmdInput('');
    await onAction('cmd', clean);
  };

  const handleCmdKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (chatMode) return;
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

  const renderViewportContent = () => {
    if (chatMode) {
      return (
        <div key="chat-view" className="h-full mc-anim-fade-up">
          <ConsoleChatFeed
            themeAware
            messages={chatMessages}
            presenceEvents={presenceEvents}
            onlinePlayers={state.players}
            searchQuery={logSearch}
            scrollRef={logScrollRef}
            onScroll={handleScroll}
            chatMuted={chatMuted}
            onToggleChatMute={onToggleChatMute}
          />
        </div>
      );
    }

    return (
      <div
        key="terminal-view"
        ref={logScrollRef}
        onScroll={handleScroll}
        data-testid="console-log-viewport"
        className={`mc-anim-fade-up terminal-scroll h-full overflow-y-auto ${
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
                      <span className="text-[#6b7d75] mr-1.5" title="IST (+05:30 GMT)">
                        {formatIstTimeFromUtcHms(parts.timestamp)}
                      </span>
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
  };

  const renderJumpFloating = () => {
    if (!chatMode && state.newest_top) {
      if (!pinnedTop) {
        return (
          <button
            type="button"
            onClick={jumpToTop}
            className="mc-anim-pop absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-teal-400/40 bg-[#1a2220]/95 px-3.5 py-1.5 text-xs font-semibold text-teal-300 shadow-lg hover:bg-[#222d2a] active:scale-95 transition-transform"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            <span>Top (Newest)</span>
          </button>
        );
      }
      return null;
    }

    if (!pinnedBottom) {
      return (
        <button
          type="button"
          onClick={jumpToBottom}
          className="mc-anim-pop absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-teal-400/40 bg-[#1a2220]/95 px-3.5 py-1.5 text-xs font-semibold text-teal-300 shadow-lg hover:bg-[#222d2a] active:scale-95 transition-transform"
        >
          <ArrowDown className="h-3.5 w-3.5" />
          <span>{chatMode ? 'New Messages' : 'Latest'}</span>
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
            Read-Only Friend Mode — Console &amp; player chat are view-only.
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
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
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
          {/* Phone History Up/Down Stepper (hidden in Chat texting mode) */}
          {!chatMode && (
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
          )}

          <div className="relative flex-1 min-w-0">
            {chatMode ? (
              <MessageCircle
                aria-hidden="true"
                className="h-4 w-4 text-sky-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
            ) : (
              <span
                aria-hidden="true"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-mono font-bold text-teal-600 dark:text-teal-400 select-none"
              >
                &gt;
              </span>
            )}
            <input
              ref={cmdInputRef}
              type="text"
              aria-label={chatMode ? 'Message server players' : 'Server console command'}
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              onKeyDown={handleCmdKeyDown}
              placeholder={
                chatMode
                  ? 'Message players...'
                  : isFullscreen
                    ? 'Type command (no / needed)...'
                    : 'Type command (no /)...'
              }
              className={`w-full min-h-[40px] sm:min-h-[42px] border pl-9 pr-8 py-1.5 text-xs sm:text-sm focus:outline-none focus:ring-2 ${
                chatMode
                  ? `rounded-full font-sans ${
                      isFullscreen
                        ? 'border-sky-500/40 bg-[#0b1111] text-white placeholder:text-[#6b7d85] focus:border-sky-400 focus:ring-sky-500/20'
                        : 'border-sky-500/40 bg-[#f5f9fc] dark:bg-[#0b1111] text-[#141816] dark:text-white placeholder:text-[#6b7d85] focus:border-sky-500 focus:ring-sky-500/20'
                    }`
                  : `rounded-xl font-mono focus:border-teal-600 dark:focus:border-teal-400 focus:ring-teal-600/20 ${
                      isFullscreen
                        ? 'border-[#2a3530] bg-[#0b0e0d] text-white placeholder:text-[#6b7d75]'
                        : 'border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] text-[#141816] dark:text-white placeholder:text-[#7a857f]'
                    }`
              }`}
            />
            {cmdInput && (
              <button
                type="button"
                onClick={() => setCmdInput('')}
                aria-label="Clear input"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7a857f] hover:text-rose-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="submit"
            aria-label={chatMode ? 'Send chat message' : 'Send command'}
            className={`mc-btn-sheen min-h-[44px] sm:min-h-[42px] w-[44px] sm:w-auto shrink-0 inline-flex items-center justify-center gap-1.5 sm:px-4 py-1.5 text-xs sm:text-sm font-bold text-white whitespace-nowrap ${
              chatMode
                ? 'rounded-full bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-[#082032]'
                : 'rounded-xl bg-teal-700 dark:bg-teal-500 dark:text-[#0b0e0d] hover:bg-teal-800 dark:hover:bg-teal-400'
            }`}
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>

          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh console"
            title="Refresh"
            className={`hidden sm:inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-semibold active:scale-[0.97] transition-all whitespace-nowrap ${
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
        data-swipe-ignore="true"
        style={
          fsDragY > 0
            ? {
                transform: `translate3d(0, ${fsDragY}px, 0) scale(${Math.max(0.95, 1 - fsDragY / 1600).toFixed(4)})`,
                opacity: Math.max(0.5, 1 - fsDragY / 420),
              }
            : undefined
        }
        className={`fixed inset-0 z-[100] h-[100dvh] w-screen bg-[#0b0e0d] text-[#eef2f0] flex flex-col overflow-hidden ${
          fsDragY > 0
            ? 'transition-none rounded-t-3xl'
            : 'mc-anim-fullscreen transition-transform duration-200 mc-spring-transition'
        }`}
      >
        {/* Clean Full-Screen Top Bar (Swipe Down to Minimize on Phone) */}
        <div
          onTouchStart={(e) => {
            if (e.touches.length !== 1) return;
            const target = e.target as Element | null;
            if (target?.closest('[data-fs-carousel="true"]')) return;
            const t = e.touches[0];
            fsDragRef.current = {
              startX: t.clientX,
              startY: t.clientY,
              lastY: t.clientY,
              lastTime: performance.now(),
              velY: 0,
              lock: 'pending',
            };
          }}
          onTouchMove={(e) => {
            const st = fsDragRef.current;
            if (!st || e.touches.length !== 1) return;
            const t = e.touches[0];
            const dx = t.clientX - st.startX;
            const dy = t.clientY - st.startY;
            if (st.lock === 'pending') {
              if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return;
              st.lock = detectSwipeAxisLock(dy, dx, 8);
            }
            if (st.lock !== 'horizontal') return;
            const now = performance.now();
            const dt = Math.max(8, now - st.lastTime);
            st.velY = (t.clientY - st.lastY) / dt;
            st.lastY = t.clientY;
            st.lastTime = now;
            if (dy > 0) setFsDragY(Math.round(dy));
          }}
          onTouchEnd={() => {
            const st = fsDragRef.current;
            fsDragRef.current = null;
            if (!st) {
              setFsDragY(0);
              return;
            }
            const res = evaluateSheetDismiss(st.lastY - st.startY, st.velY, 85);
            setFsDragY(0);
            if (st.lock === 'horizontal' && res.dismiss) {
              setExpanded(false);
            }
          }}
          onTouchCancel={() => {
            fsDragRef.current = null;
            setFsDragY(0);
          }}
          className="shrink-0 bg-[#111615] border-b border-[#232c28] px-2.5 pt-1 pb-1.5 space-y-1.5 touch-pan-x"
        >
          <div
            aria-hidden="true"
            className="sm:hidden mx-auto h-1 w-9 rounded-full bg-[#2f3b36]"
          />
          <div className="flex items-center gap-2">
            {/* Compact Status Readout */}
            <div
              className="shrink-0 flex items-center gap-1.5 pr-1.5 border-r border-[#232c28]"
              title={`${state.status} · ${state.online}/${state.max} · ${formatMetric(state.tps, 1)} TPS`}
            >
              <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${statusDot}`} />
              <span className="text-[11px] font-mono font-bold text-[#dce3df]">
                {state.online}/{state.max}
              </span>
            </div>

            {/* Sideways Scrollable Color-Coded Icon-Only Carousel */}
            <div
              role="toolbar"
              data-fs-carousel="true"
              aria-label="Fullscreen console tools"
              className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
            >
              {/* Chat Mode Toggle (Sky Blue) */}
              <button
                type="button"
                onClick={() => setChatMode((v) => !v)}
                aria-pressed={chatMode}
                aria-label={chatMode ? 'Exit Chat Mode' : 'Enter Chat Mode (say)'}
                title={chatMode ? 'Chat Mode ON (showing player chat only)' : 'Chat Mode (text players via say)'}
                className={`h-8 w-8 shrink-0 rounded-lg border flex items-center justify-center transition-colors ${
                  chatMode
                    ? 'border-sky-400 bg-sky-500/25 text-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.28)]'
                    : 'border-sky-500/25 bg-sky-500/10 text-sky-400/80 hover:text-sky-300'
                }`}
              >
                <MessageCircle className="h-4 w-4" />
              </button>

              {/* Newest First / Chronological Toggle (Teal) */}
              {!chatMode && (
                <button
                  type="button"
                  onClick={() => onAction('toggle_rev')}
                  aria-pressed={state.newest_top}
                  aria-label={state.newest_top ? 'Sort order: Newest first' : 'Sort order: Oldest first'}
                  title={state.newest_top ? 'Newest First Order' : 'Oldest First Order'}
                  className={`h-8 w-8 shrink-0 rounded-lg border flex items-center justify-center transition-colors ${
                    state.newest_top
                      ? 'border-teal-400 bg-teal-500/25 text-teal-300'
                      : 'border-teal-500/25 bg-teal-500/10 text-teal-400/80 hover:text-teal-300'
                  }`}
                >
                  <ArrowUpDown
                    className={`h-4 w-4 transition-transform duration-300 mc-spring-snappy ${
                      state.newest_top ? 'rotate-180' : 'rotate-0'
                    }`}
                  />
                </button>
              )}

              {/* Jump Top (Indigo) */}
              <button
                type="button"
                onClick={jumpToTop}
                aria-label="Jump to Top"
                title="Jump to Top"
                className="h-8 w-8 shrink-0 rounded-lg border border-indigo-500/30 bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25 flex items-center justify-center"
              >
                <ArrowUp className="h-4 w-4" />
              </button>

              {/* Jump Bottom (Indigo) */}
              <button
                type="button"
                onClick={jumpToBottom}
                aria-label="Jump to Bottom"
                title="Jump to Bottom"
                className="h-8 w-8 shrink-0 rounded-lg border border-indigo-500/30 bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25 flex items-center justify-center"
              >
                <ArrowDown className="h-4 w-4" />
              </button>

              {/* Live Tail Play/Pause (Emerald / Amber) */}
              <button
                type="button"
                onClick={() => setAutoScroll((v) => !v)}
                aria-pressed={autoScroll}
                aria-label={autoScroll ? 'Pause live scroll' : 'Resume live scroll'}
                title={autoScroll ? 'Live Auto-Scroll ON' : 'Live Auto-Scroll Paused'}
                className={`h-8 w-8 shrink-0 rounded-lg border flex items-center justify-center transition-colors ${
                  autoScroll
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-300'
                    : 'border-amber-400/60 bg-amber-500/20 text-amber-300'
                }`}
              >
                {autoScroll ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              </button>

              {/* Filter / Search (Cyan) */}
              <button
                type="button"
                onClick={() => setFsSearchOpen((v) => !v)}
                aria-pressed={fsSearchOpen}
                aria-label="Filter & Search"
                title="Filter & Search"
                className={`h-8 w-8 shrink-0 rounded-lg border flex items-center justify-center transition-colors ${
                  fsSearchOpen || logSearch || (!chatMode && logFilter !== 'all')
                    ? 'border-cyan-400 bg-cyan-500/25 text-cyan-300'
                    : 'border-cyan-500/25 bg-cyan-500/10 text-cyan-400/80 hover:text-cyan-300'
                }`}
              >
                <Search className="h-3.5 w-3.5" />
              </button>

              {/* Word Wrap (Violet) */}
              {!chatMode && (
                <button
                  type="button"
                  onClick={() => setWordWrap((v) => !v)}
                  aria-pressed={wordWrap}
                  aria-label="Toggle Word Wrap"
                  title="Toggle Word Wrap"
                  className={`h-8 w-8 shrink-0 rounded-lg border flex items-center justify-center transition-colors ${
                    wordWrap
                      ? 'border-purple-400 bg-purple-500/25 text-purple-300'
                      : 'border-purple-500/25 bg-purple-500/10 text-purple-400/80'
                  }`}
                >
                  <WrapText className="h-3.5 w-3.5" />
                </button>
              )}

              {/* Quick Commands Drawer (Gold/Amber) */}
              {!chatMode && state.role !== 'viewer' && (
                <button
                  type="button"
                  onClick={() => setFsQuickOpen((v) => !v)}
                  aria-pressed={fsQuickOpen}
                  aria-label="Quick Commands"
                  title="Quick Commands"
                  className={`h-8 w-8 shrink-0 rounded-lg border flex items-center justify-center transition-colors ${
                    fsQuickOpen
                      ? 'border-amber-400 bg-amber-500/25 text-amber-300'
                      : 'border-amber-500/25 bg-amber-500/10 text-amber-400/80 hover:text-amber-300'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                </button>
              )}

              {/* Small Refresh (Blue) */}
              <button
                type="button"
                onClick={onRefresh}
                aria-label="Refresh logs"
                title="Refresh"
                className="h-8 w-8 shrink-0 rounded-lg border border-blue-500/35 bg-blue-500/15 text-blue-300 hover:bg-blue-500/25 flex items-center justify-center"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Pinned Exit Fullscreen (Rose/Crimson) */}
            <div className="shrink-0 pl-1.5 border-l border-[#232c28]">
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Exit full-screen console"
                title="Exit Fullscreen"
                className="h-8 w-8 rounded-lg border border-rose-500/45 bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 flex items-center justify-center"
              >
                <Minimize2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {fsSearchOpen && (
            <div className="mc-anim-pop flex flex-wrap items-center gap-1.5 pt-0.5">
              <div className="relative flex-1 min-w-[140px]">
                <Search className="h-3.5 w-3.5 text-[#7a857f] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder={chatMode ? 'Search chat messages...' : 'Search logs...'}
                  className="w-full h-8 rounded-lg border border-[#2a3530] bg-[#0b0e0d] pl-8 pr-3 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              {!chatMode && (
                <div className="flex items-center gap-0.5 rounded-lg bg-[#0b0e0d] p-0.5 border border-[#232c28]">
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
              )}
            </div>
          )}
        </div>

        {/* Full-Height Logs OR Texting Chat Feed */}
        <div className="relative flex-1 min-h-0 bg-[#0b0e0d]">
          {renderViewportContent()}
          {renderJumpFloating()}
        </div>

        {/* Pinned Bottom Dock */}
        <div className="shrink-0 bg-[#111615] border-t border-[#232c28] p-2.5 sm:p-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] space-y-2">
          {!chatMode && fsQuickOpen && state.role !== 'viewer' && (
            <div className="mc-anim-pop flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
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
        {/* Compact Phone Summary (<768px) */}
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
          {/* Zone 1 */}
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

          {/* Zone 2 */}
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
                  className={`h-full rounded-full transition-all duration-300 mc-anim-bar ${ramTone.barClass}`}
                  style={{ width: `${Math.min(100, Math.max(2, state.vm_pct))}%` }}
                />
              </div>
            </div>
          </div>

          {/* Zone 3 */}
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
                  5m: {state.next_fast_bk ?? state.next_bk} · 1h: {state.next_hourly_bk ?? '—'}
                </div>
                <div className="text-[#525c57] dark:text-[#94a39c]">Up: {state.uptime}</div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#525c57] dark:text-[#94a39c] font-mono tabular-nums">
              <span className="truncate">
                Sync: {formatIstDateTime(state.last_sync, { includeSeconds: true })}
              </span>
              <span className="shrink-0 ml-2 font-semibold text-[#141816] dark:text-[#eef2f0]">
                {state.world_mb.toFixed(1)} MB world
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Flexing Static-Container Live Console / Chat Card */}
      <section
        aria-label="Live server console"
        className="flex-1 min-h-0 flex flex-col rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] overflow-hidden"
      >
        {/* Clean Mobile Toolbar (<640px): Logs/Chat + Tools Drawer + Always-Visible Expand */}
        <div className="sm:hidden shrink-0 bg-[#f9faf8] dark:bg-[#111614] border-b border-[#e2e5df] dark:border-[#232c28] px-2.5 py-2 space-y-2">
          <div className="flex items-center justify-between gap-2">
            {/* Sliding Logs | Chat Switch */}
            <div className="relative inline-grid grid-cols-2 items-center rounded-xl bg-[#eceee9] dark:bg-[#0b0e0d] p-0.5 border border-[#dfe3dc] dark:border-[#232c28] shrink-0">
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-lg shadow-xs transition-[transform,background-color] duration-250 mc-spring-transition ${
                  chatMode ? 'bg-sky-600' : 'bg-white dark:bg-[#1b2320]'
                }`}
                style={{
                  transform: chatMode ? 'translate3d(100%, 0, 0)' : 'translate3d(0, 0, 0)',
                }}
              />
              <button
                type="button"
                onClick={() => setChatMode(false)}
                aria-pressed={!chatMode}
                className={`relative z-10 min-h-[34px] inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap ${
                  !chatMode ? 'text-[#141816] dark:text-white' : 'text-[#525c57] dark:text-[#8ea198]'
                }`}
              >
                <span>Logs</span>
              </button>
              <button
                type="button"
                onClick={() => setChatMode(true)}
                aria-pressed={chatMode}
                className={`relative z-10 min-h-[34px] inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap ${
                  chatMode ? 'text-white' : 'text-[#525c57] dark:text-[#8ea198]'
                }`}
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Chat</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onRefresh}
                aria-label="Refresh console"
                className="h-[36px] w-[36px] inline-flex items-center justify-center rounded-xl border border-[#dfe3dc] dark:border-[#25302c] bg-white dark:bg-[#161e1b] text-[#525c57] dark:text-[#94a39c] active:scale-95 transition-transform"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => setMobileToolsOpen((v) => !v)}
                aria-expanded={mobileToolsOpen}
                aria-label="Toggle console filters and tools"
                className={`relative h-[36px] inline-flex items-center gap-1 rounded-xl border px-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
                  mobileToolsOpen || logSearch || (!chatMode && logFilter !== 'all') || !autoScroll
                    ? 'border-teal-600/40 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300'
                    : 'border-[#dfe3dc] dark:border-[#25302c] bg-white dark:bg-[#161e1b] text-[#141816] dark:text-[#eef2f0]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Tools</span>
                {(logSearch || (!chatMode && logFilter !== 'all') || !autoScroll) && (
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setExpanded(true)}
                aria-expanded={expanded}
                aria-label="Expand console full-screen"
                title="Open full-screen console"
                className="h-[36px] w-[36px] inline-flex items-center justify-center rounded-xl border border-teal-700/25 dark:border-teal-400/35 bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 active:scale-95 transition-transform"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Animated Collapsible Mobile Tools & Filter Drawer */}
          {mobileToolsOpen && (
            <div className="mc-collapse-in space-y-2 pt-1.5 border-t border-[#e2e5df]/80 dark:border-[#232c28]">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-[#7a847e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder={chatMode ? 'Search chat messages...' : 'Filter log lines...'}
                  className="w-full min-h-[38px] rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#0b0e0d] pl-8.5 pr-8 text-xs text-[#141816] dark:text-white focus:outline-none focus:border-teal-500"
                />
                {logSearch && (
                  <button
                    type="button"
                    onClick={() => setLogSearch('')}
                    aria-label="Clear filter"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7a847e]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {!chatMode && (() => {
                const levels = ['all', 'error', 'warn', 'chat', 'info'] as const;
                const activeLevelIdx = Math.max(0, levels.indexOf(logFilter as typeof levels[number]));
                return (
                  <div className="relative grid grid-cols-5 items-center rounded-xl bg-[#eceee9] dark:bg-[#0b0e0d] p-0.5 border border-[#d6dad2] dark:border-[#232c28]">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/5)] rounded-lg bg-white dark:bg-[#1b2320] shadow-xs transition-transform duration-250 mc-spring-snappy"
                      style={{ transform: `translate3d(${activeLevelIdx * 100}%, 0, 0)` }}
                    />
                    {levels.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setLogFilter(lvl)}
                        className={`relative z-10 min-h-[32px] rounded-lg px-1 py-0.5 text-[11px] font-bold capitalize transition-colors ${
                          logFilter === lvl ? 'text-[#141816] dark:text-white' : 'text-[#525c57] dark:text-[#94a39c]'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                );
              })()}

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {!chatMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => onAction('toggle_ab')}
                      className={`shrink-0 min-h-[34px] inline-flex items-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold ${
                        state.auto_backup
                          ? 'border-emerald-500/35 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-[#dfe3dc] dark:border-[#25302c] bg-white dark:bg-[#161e1b] text-[#525c57] dark:text-[#8ea198]'
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>AutoBk {state.auto_backup ? 'ON' : 'OFF'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAction('toggle_rev')}
                      className={`shrink-0 min-h-[34px] inline-flex items-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold ${
                        state.newest_top
                          ? 'border-teal-500/35 bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300'
                          : 'border-[#dfe3dc] dark:border-[#25302c] bg-white dark:bg-[#161e1b] text-[#525c57] dark:text-[#8ea198]'
                      }`}
                    >
                      <ArrowUpDown className="h-3.5 w-3.5" />
                      <span>{state.newest_top ? 'Newest' : 'Oldest'}</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setAutoScroll((v) => !v)}
                  className={`shrink-0 min-h-[34px] inline-flex items-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold ${
                    autoScroll
                      ? 'border-emerald-500/35 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-amber-500/35 bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {autoScroll ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                  <span>{autoScroll ? 'Live' : 'Paused'}</span>
                </button>
                {!chatMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => setWordWrap((v) => !v)}
                      className={`shrink-0 min-h-[34px] inline-flex items-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold ${
                        wordWrap
                          ? 'border-teal-500/35 bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300'
                          : 'border-[#dfe3dc] dark:border-[#25302c] bg-white dark:bg-[#161e1b] text-[#525c57] dark:text-[#8ea198]'
                      }`}
                    >
                      <WrapText className="h-3.5 w-3.5" />
                      <span>Wrap</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowLineNums((v) => !v)}
                      className={`shrink-0 min-h-[34px] inline-flex items-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold ${
                        showLineNums
                          ? 'border-teal-500/35 bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300'
                          : 'border-[#dfe3dc] dark:border-[#25302c] bg-white dark:bg-[#161e1b] text-[#525c57] dark:text-[#8ea198]'
                      }`}
                    >
                      <Hash className="h-3.5 w-3.5" />
                      <span>Lines</span>
                    </button>
                    {onChangeLogLinesLimit && (
                      <select
                        aria-label="Console history lines"
                        value={logLinesLimit}
                        onChange={(e) => onChangeLogLinesLimit(Number(e.target.value))}
                        className="shrink-0 min-h-[34px] rounded-lg border border-[#dfe3dc] dark:border-[#25302c] bg-white dark:bg-[#161e1b] px-2 text-[11px] font-mono font-bold text-[#141816] dark:text-[#eef2f0]"
                      >
                        {LINE_LIMIT_OPTIONS.map((cnt) => (
                          <option key={cnt} value={cnt}>
                            {cnt}L
                          </option>
                        ))}
                      </select>
                    )}
                  </>
                )}
                <button
                  type="button"
                  onClick={handleCopyLogs}
                  className="shrink-0 min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-[#dfe3dc] dark:border-[#25302c] bg-white dark:bg-[#161e1b] px-2.5 text-[11px] font-bold text-[#141816] dark:text-[#eef2f0]"
                >
                  {copiedLogs ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedLogs ? 'Copied' : 'Copy'}</span>
                </button>
                {!chatMode && (
                  <button
                    type="button"
                    onClick={handleDownloadLogs}
                    className="shrink-0 min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-[#dfe3dc] dark:border-[#25302c] bg-white dark:bg-[#161e1b] px-2.5 text-[11px] font-bold text-[#141816] dark:text-[#eef2f0]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>.log</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Desktop Segmented Toolbar (>=640px) */}
        <div className="hidden sm:flex shrink-0 flex-wrap items-center justify-between gap-2 bg-[#f9faf8] dark:bg-[#111614] border-b border-[#e2e5df] dark:border-[#232c28] px-3 sm:px-4 py-2">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:overflow-visible sm:flex-wrap min-w-0">
            {/* Cluster 1: Mode (Chat | Log) with Sliding Thumb */}
            <div className="relative inline-grid grid-cols-2 items-center rounded-lg bg-[#eceee9] dark:bg-[#0b0e0d] p-0.5 border border-[#dfe3dc] dark:border-[#232c28] shrink-0">
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-md shadow-xs transition-[transform,background-color] duration-250 mc-spring-transition ${
                  chatMode ? 'bg-sky-600' : 'bg-white dark:bg-[#1b2320]'
                }`}
                style={{
                  transform: chatMode ? 'translate3d(100%, 0, 0)' : 'translate3d(0, 0, 0)',
                }}
              />
              <button
                type="button"
                onClick={() => setChatMode(false)}
                aria-pressed={!chatMode}
                className={`relative z-10 min-h-[28px] inline-flex items-center justify-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  !chatMode
                    ? 'text-[#141816] dark:text-white'
                    : 'text-[#525c57] dark:text-[#8ea198] hover:text-[#141816] dark:hover:text-white'
                }`}
              >
                <span>Logs</span>
              </button>
              <button
                type="button"
                onClick={() => setChatMode(true)}
                aria-pressed={chatMode}
                title="Toggle Server Chat Mode (shows player chat only & sends via say)"
                className={`relative z-10 min-h-[28px] inline-flex items-center justify-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  chatMode
                    ? 'text-white'
                    : 'text-[#525c57] dark:text-[#8ea198] hover:text-[#141816] dark:hover:text-white'
                }`}
              >
                <MessageCircle className="h-3 w-3" />
                <span>Chat</span>
              </button>
            </div>

            {/* Cluster 2: Runtime & Stream Controls */}
            <div className="inline-flex items-center divide-x divide-[#dfe3dc] dark:divide-[#232c28] rounded-lg border border-[#dfe3dc] dark:border-[#232c28] bg-white dark:bg-[#161e1b] overflow-hidden shrink-0">
              {!chatMode && (
                <>
                  <button
                    type="button"
                    onClick={() => onAction('toggle_ab')}
                    aria-pressed={state.auto_backup}
                    className={`min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                      state.auto_backup
                        ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50/70 dark:bg-emerald-500/10'
                        : 'text-[#525c57] dark:text-[#8ea198] hover:bg-[#f4f5f2] dark:hover:bg-[#1d2623]'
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
                    aria-label={state.newest_top ? 'Sort order: Newest first' : 'Sort order: Oldest first'}
                    title={
                      state.newest_top
                        ? 'Showing newest lines at top — click for oldest first'
                        : 'Showing oldest lines first — click for newest first'
                    }
                    className={`min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                      state.newest_top
                        ? 'text-teal-700 dark:text-teal-400 bg-teal-50/70 dark:bg-teal-500/10'
                        : 'text-[#525c57] dark:text-[#8ea198] hover:bg-[#f4f5f2] dark:hover:bg-[#1d2623]'
                    }`}
                  >
                    <ArrowUpDown
                      className={`h-3.5 w-3.5 transition-transform duration-300 mc-spring-snappy ${
                        state.newest_top ? 'rotate-180' : 'rotate-0'
                      }`}
                    />
                    <span>{state.newest_top ? 'Newest' : 'Oldest'}</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setAutoScroll((v) => !v)}
                aria-pressed={autoScroll}
                title="Toggle automatic scroll-to-latest"
                className={`min-h-[30px] inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  autoScroll
                    ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50/70 dark:bg-emerald-500/10'
                    : 'text-[#525c57] dark:text-[#8ea198] hover:bg-[#f4f5f2] dark:hover:bg-[#1d2623]'
                }`}
              >
                {autoScroll ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                <span>{autoScroll ? 'Live' : 'Paused'}</span>
              </button>
            </div>

            {/* Cluster 3: View Utilities */}
            <div className="hidden sm:inline-flex items-center divide-x divide-[#dfe3dc] dark:divide-[#232c28] rounded-lg border border-[#dfe3dc] dark:border-[#232c28] bg-white dark:bg-[#161e1b] overflow-hidden shrink-0">
              {!chatMode && (
                <>
                  <button
                    type="button"
                    onClick={() => setWordWrap((v) => !v)}
                    aria-pressed={wordWrap}
                    title="Toggle line wrapping"
                    className={`min-h-[30px] inline-flex items-center justify-center px-2 py-1 text-xs transition-colors ${
                      wordWrap
                        ? 'text-teal-700 dark:text-teal-400 bg-teal-50/70 dark:bg-teal-500/10'
                        : 'text-[#525c57] dark:text-[#8ea198] hover:bg-[#f4f5f2] dark:hover:bg-[#1d2623]'
                    }`}
                  >
                    <WrapText className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowLineNums((v) => !v)}
                    aria-pressed={showLineNums}
                    title="Toggle line numbers"
                    className={`min-h-[30px] inline-flex items-center justify-center px-2 py-1 text-xs transition-colors ${
                      showLineNums
                        ? 'text-teal-700 dark:text-teal-400 bg-teal-50/70 dark:bg-teal-500/10'
                        : 'text-[#525c57] dark:text-[#8ea198] hover:bg-[#f4f5f2] dark:hover:bg-[#1d2623]'
                    }`}
                  >
                    <Hash className="h-3.5 w-3.5" />
                  </button>

                  {onChangeLogLinesLimit && (
                    <select
                      aria-label="Console history lines"
                      value={logLinesLimit}
                      onChange={(e) => onChangeLogLinesLimit(Number(e.target.value))}
                      className="min-h-[30px] bg-transparent px-2 py-1 text-[11px] font-mono font-semibold text-[#141816] dark:text-[#eef2f0] cursor-pointer focus:outline-none"
                    >
                      {LINE_LIMIT_OPTIONS.map((cnt) => (
                        <option key={cnt} value={cnt} className="bg-white dark:bg-[#151b19]">
                          {cnt}L
                        </option>
                      ))}
                    </select>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={handleCopyLogs}
                title={chatMode ? 'Copy chat transcript' : 'Copy visible console lines'}
                className="min-h-[30px] hidden md:inline-flex items-center justify-center px-2 py-1 text-xs text-[#525c57] dark:text-[#94a39c] hover:bg-[#f4f5f2] dark:hover:bg-[#1d2623] hover:text-[#141816] dark:hover:text-white transition-colors"
              >
                {copiedLogs ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </button>

              {!chatMode && (
                <button
                  type="button"
                  onClick={handleDownloadLogs}
                  title="Download visible console as .log"
                  className="min-h-[30px] hidden md:inline-flex items-center justify-center px-2 py-1 text-xs text-[#525c57] dark:text-[#94a39c] hover:bg-[#f4f5f2] dark:hover:bg-[#1d2623] hover:text-[#141816] dark:hover:text-white transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-expanded={expanded}
              aria-label="Expand console full-screen"
              title="Open distraction-free full-screen view"
              className="shrink-0 min-h-[30px] inline-flex items-center gap-1.5 rounded-lg border border-teal-700/25 dark:border-teal-400/30 bg-teal-50 dark:bg-teal-500/12 px-2 sm:px-2.5 py-1 text-xs font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/20 transition-colors whitespace-nowrap"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Expand</span>
            </button>
          </div>

          {/* Search & Level Filter */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 w-full xl:w-auto xl:shrink-0 xl:justify-end">
            <ExpandableSearchInput
              value={logSearch}
              onChange={setLogSearch}
              placeholder={chatMode ? 'Search chat...' : 'Filter...'}
              ariaLabel={chatMode ? 'Search chat messages' : 'Filter console logs'}
              collapsedWidthClass="flex-1 sm:flex-none sm:w-36"
              expandedWidthClass="flex-1 sm:flex-none sm:w-52"
              inputClassName="min-h-[34px] py-1 text-xs rounded-xl bg-white dark:bg-[#0b0e0d]"
            />

            {!chatMode && (() => {
              const levels = ['all', 'error', 'warn', 'chat', 'info'] as const;
              const activeLevelIdx = Math.max(0, levels.indexOf(logFilter as typeof levels[number]));
              return (
                <div className="relative grid grid-cols-5 items-center rounded-xl bg-[#eceee9] dark:bg-[#0b0e0d] p-0.5 border border-[#d6dad2] dark:border-[#232c28] shrink-0">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/5)] rounded-lg bg-white dark:bg-[#1b2320] shadow-xs transition-transform duration-250 mc-spring-snappy"
                    style={{ transform: `translate3d(${activeLevelIdx * 100}%, 0, 0)` }}
                  />
                  {levels.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLogFilter(lvl)}
                      className={`relative z-10 min-h-[28px] rounded-lg px-2 py-0.5 text-[11px] font-semibold capitalize transition-colors ${
                        logFilter === lvl
                          ? 'text-[#141816] dark:text-white'
                          : 'text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Flexing Charcoal Terminal OR Messaging Chat Viewport */}
        <div className="relative flex-1 min-h-0 bg-[#111615]">
          {renderViewportContent()}
          {renderJumpFloating()}
        </div>

        {/* Log Stats Bar (compact) */}
        {!chatMode && (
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
        )}

        {/* Pinned Static Bottom Command / Chat Composer & Quick Actions */}
        <div className="shrink-0 p-2.5 sm:p-3 space-y-2 bg-white dark:bg-[#151b19] border-t border-[#e2e5df] dark:border-[#232c28]">
          {renderCommandBar(false)}

          {!chatMode && state.role !== 'viewer' && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-[#7a847e] dark:text-[#6f8078] pr-1">
                Quick
              </span>
              {SERVER_QUICK_CMDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => onAction('cmd', cmd)}
                  className="shrink-0 min-h-[28px] rounded-md border border-[#dfe3dc] dark:border-[#25302c] bg-[#f4f5f2] dark:bg-[#1a221f] px-2 py-0.5 text-[11px] font-mono font-medium text-[#141816] dark:text-[#d5e0db] hover:border-teal-600/40 dark:hover:border-teal-400/40 hover:text-teal-800 dark:hover:text-teal-300 transition-colors whitespace-nowrap"
                >
                  {cmd}
                </button>
              ))}

              <span className="shrink-0 h-3.5 w-px bg-[#dfe3dc] dark:bg-[#25302c] mx-0.5" aria-hidden="true" />

              {BEDROCK_QUICK_CMDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => onAction('cmd', cmd)}
                  className="shrink-0 min-h-[28px] rounded-md border border-teal-700/20 dark:border-teal-400/25 bg-teal-50/70 dark:bg-teal-500/10 px-2 py-0.5 text-[11px] font-mono font-medium text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/20 transition-colors whitespace-nowrap"
                >
                  {cmd}
                </button>
              ))}

              <button
                type="button"
                onClick={() => onAction('playit')}
                className="shrink-0 min-h-[28px] inline-flex items-center gap-1 rounded-md border border-[#dfe3dc] dark:border-[#25302c] bg-[#f4f5f2] dark:bg-[#1a221f] px-2 py-0.5 text-[11px] font-semibold text-[#141816] dark:text-[#d5e0db] hover:border-teal-600/40 dark:hover:border-teal-400/40 transition-colors whitespace-nowrap"
              >
                <RotateCw className="h-3 w-3 text-teal-700 dark:text-teal-400" />
                <span>Playit</span>
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
