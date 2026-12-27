import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  Bell,
  BellOff,
  Maximize2,
  MessageCircle,
  Search,
  Send,
  X,
} from 'lucide-react';
import type { ActionName, ServerState } from '../types/server';
import { isBedrockPlayer, parseChatLogLine } from '../utils/consoleFormat';
import { parsePresenceLogLine } from '../utils/alertEngine';
import { getPlayerHeadUrl } from '../utils/playerFormat';
import {
  detectSwipeAxisLock,
  evaluateSheetDismiss,
  type SwipeAxisLock,
} from '../utils/swipeGestures';
import { ConsoleChatFeed } from './ConsoleChatFeed';

interface MobileChatSheetProps {
  open: boolean;
  onClose: () => void;
  state: ServerState;
  onAction: (action: ActionName, cmd?: string) => Promise<void> | void;
  onOpenFullConsole: () => void;
  onInspectPlayer?: (name: string) => void;
  chatMuted?: boolean;
  onToggleChatMute?: () => void;
}

const QUICK_REPLIES = [
  'GG!',
  'Restarting in 5m',
  'Backup done',
  'Be right back',
  'Save complete',
] as const;

export const MobileChatSheet: React.FC<MobileChatSheetProps> = ({
  open,
  onClose,
  state,
  onAction,
  onOpenFullConsole,
  onInspectPlayer,
  chatMuted = false,
  onToggleChatMute,
}) => {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pinnedBottom, setPinnedBottom] = useState(true);
  const [dragY, setDragY] = useState(0);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velY: number;
    lock: SwipeAxisLock;
  } | null>(null);

  const isViewer = state.role === 'viewer';
  const rawLines = state.logs?.lines ?? [];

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

  useEffect(() => {
    if (!open) {
      setDragY(0);
      dragRef.current = null;
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    // Scroll straight to latest message on open
    window.requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el) {
        el.scrollTop = el.scrollHeight;
        setPinnedBottom(true);
      }
    });
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !pinnedBottom) return;
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [open, chatMessages.length, pinnedBottom]);

  if (!open) return null;

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
    setPinnedBottom(dist <= 36);
  };

  const jumpToBottom = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    setPinnedBottom(true);
  };

  const sendMessage = async (text: string) => {
    const clean = text.trim().replace(/^\/?say\s+/i, '').trim();
    if (!clean || sending || isViewer) return;
    setSending(true);
    setDraft('');
    try {
      await onAction('cmd', `say ${clean}`);
      window.setTimeout(jumpToBottom, 60);
    } finally {
      setSending(false);
    }
  };

  const handleMentionPlayer = (name: string) => {
    if (isViewer) {
      onInspectPlayer?.(name);
      return;
    }
    setDraft((prev) => {
      const prefix = prev && !prev.endsWith(' ') ? `${prev} ` : prev;
      return `${prefix}@${name} `;
    });
    inputRef.current?.focus();
  };

  const handleHeaderTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    dragRef.current = {
      startX: t.clientX,
      startY: t.clientY,
      lastY: t.clientY,
      lastTime: performance.now(),
      velY: 0,
      lock: 'pending',
    };
  };

  const handleHeaderTouchMove = (e: React.TouchEvent) => {
    const st = dragRef.current;
    if (!st || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - st.startX;
    const dy = t.clientY - st.startY;
    if (st.lock === 'pending') {
      if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
      st.lock = detectSwipeAxisLock(dy, dx, 6);
    }
    if (st.lock !== 'horizontal') return;
    const now = performance.now();
    const dt = Math.max(8, now - st.lastTime);
    st.velY = (t.clientY - st.lastY) / dt;
    st.lastY = t.clientY;
    st.lastTime = now;
    if (dy > 0) setDragY(Math.round(dy));
  };

  const handleHeaderTouchEnd = () => {
    const st = dragRef.current;
    dragRef.current = null;
    if (!st) {
      setDragY(0);
      return;
    }
    const res = evaluateSheetDismiss(st.lastY - st.startY, st.velY, 88);
    setDragY(0);
    if (st.lock === 'horizontal' && res.dismiss) {
      onClose();
    }
  };

  const backdropOpacity = Math.max(0.15, 0.56 - dragY / 560);

  const sheetNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Live server chat"
      data-swipe-ignore="true"
      onClick={onClose}
      style={{ backgroundColor: `rgba(0, 0, 0, ${backdropOpacity.toFixed(3)})` }}
      className="min-[841px]:hidden fixed inset-0 z-[90] flex flex-col justify-end backdrop-blur-[3px] mc-anim-backdrop"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={
          dragY > 0
            ? { transform: `translate3d(0, ${dragY}px, 0)` }
            : undefined
        }
        className={`relative w-full h-[86dvh] max-h-[86dvh] rounded-t-3xl bg-white dark:bg-[#0e1513] border-t border-[#dfe3dc] dark:border-[#23302c] shadow-[0_-18px_48px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden ${
          dragY > 0 ? 'transition-none' : 'mc-sheet-spring-in'
        }`}
      >
        {/* Drag Handle + Sheet Header */}
        <div
          onTouchStart={handleHeaderTouchStart}
          onTouchMove={handleHeaderTouchMove}
          onTouchEnd={handleHeaderTouchEnd}
          onTouchCancel={handleHeaderTouchEnd}
          className="shrink-0 bg-white dark:bg-[#111917] border-b border-[#e2e5df] dark:border-[#1f2d2a] px-3 pt-2 pb-2.5 space-y-2 touch-none"
        >
          <div
            aria-hidden="true"
            className="mx-auto h-1 w-10 rounded-full bg-[#cfd4cc] dark:bg-[#2e3e39]"
          />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-teal-600 text-white shadow-sm">
                <MessageCircle className="h-4.5 w-4.5" />
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-[#111917] ${
                    state.status === 'ONLINE'
                      ? 'bg-emerald-400'
                      : state.status === 'BOOTING'
                        ? 'bg-amber-400'
                        : 'bg-rose-400'
                  }`}
                />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-[#141816] dark:text-[#eef2f0] leading-tight truncate">
                  Server Chat
                </div>
                <div className="text-[11px] font-mono text-[#525c57] dark:text-[#8ea198] leading-tight truncate">
                  {state.online} online · {chatMessages.length} msg{chatMessages.length === 1 ? '' : 's'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onToggleChatMute && (
                <button
                  type="button"
                  onClick={onToggleChatMute}
                  aria-label={chatMuted ? 'Unmute chat alerts' : 'Mute chat alerts'}
                  aria-pressed={chatMuted}
                  title={chatMuted ? 'Chat alerts muted' : 'Mute chat alerts'}
                  className={`h-9 w-9 flex items-center justify-center rounded-xl border transition-colors ${
                    chatMuted
                      ? 'border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'border-[#e2e5df] dark:border-[#24322e] bg-[#f4f5f2] dark:bg-[#17221f] text-[#525c57] dark:text-[#94a39c]'
                  }`}
                >
                  {chatMuted ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setSearchOpen((v) => !v);
                  if (searchOpen) setSearchQuery('');
                }}
                aria-label="Search chat messages"
                aria-pressed={searchOpen}
                className={`h-9 w-9 flex items-center justify-center rounded-xl border transition-colors ${
                  searchOpen || searchQuery
                    ? 'border-sky-500/50 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                    : 'border-[#e2e5df] dark:border-[#24322e] bg-[#f4f5f2] dark:bg-[#17221f] text-[#525c57] dark:text-[#94a39c]'
                }`}
              >
                <Search className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullConsole();
                }}
                aria-label="Open full console"
                title="Open full console logs"
                className="h-9 px-2.5 inline-flex items-center gap-1 rounded-xl border border-[#e2e5df] dark:border-[#24322e] bg-[#f4f5f2] dark:bg-[#17221f] text-[11px] font-bold text-[#141816] dark:text-[#eef2f0]"
              >
                <Maximize2 className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                <span>Logs</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close server chat"
                className="h-9 w-9 flex items-center justify-center rounded-xl border border-[#e2e5df] dark:border-[#24322e] bg-[#f4f5f2] dark:bg-[#17221f] text-[#525c57] dark:text-[#94a39c]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Collapsible Search Bar */}
          {searchOpen && (
            <div className="mc-collapse-in relative">
              <Search className="h-3.5 w-3.5 text-[#7a847e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search players or messages..."
                className="w-full min-h-[38px] rounded-xl border border-sky-500/40 bg-[#f7f9f7] dark:bg-[#0b1110] pl-8.5 pr-8 text-xs text-[#141816] dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear chat search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7a847e]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Interactive Online Players Strip (tap to @mention) */}
          {state.players.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
              {state.players.map((pl) => {
                const bedrock = isBedrockPlayer(pl);
                const head = getPlayerHeadUrl(pl, bedrock);
                return (
                  <button
                    key={pl}
                    type="button"
                    onClick={() => handleMentionPlayer(pl)}
                    className="shrink-0 min-h-[30px] inline-flex items-center gap-1.5 rounded-full border border-[#dfe3dc] dark:border-[#24332f] bg-[#f4f6f4] dark:bg-[#16211e] pl-1 pr-2.5 py-0.5 text-[11px] font-mono font-semibold text-[#141816] dark:text-[#d7e2dd] active:scale-95 transition-transform"
                  >
                    {head ? (
                      <img
                        src={head}
                        alt={pl}
                        style={{ imageRendering: 'pixelated' }}
                        className="h-5 w-5 rounded-full object-cover"
                      />
                    ) : (
                      <span className="h-5 w-5 rounded-full bg-teal-600/25 text-teal-800 dark:text-teal-200 flex items-center justify-center text-[9px] font-bold">
                        {pl.replace(/^\./, '').slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className="max-w-[96px] truncate">{pl}</span>
                    {bedrock && (
                      <span className="text-[9px] font-bold text-teal-600 dark:text-teal-300">PE</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Message Feed */}
        <div className="relative flex-1 min-h-0">
          <ConsoleChatFeed
            themeAware
            hideHeader
            messages={chatMessages}
            presenceEvents={presenceEvents}
            onlinePlayers={state.players}
            searchQuery={searchQuery}
            scrollRef={scrollRef}
            onScroll={handleScroll}
          />

          {!pinnedBottom && (
            <button
              type="button"
              onClick={jumpToBottom}
              className="mc-anim-pop absolute bottom-3 right-3 h-10 px-3.5 rounded-full bg-teal-700 dark:bg-teal-500 text-white dark:text-[#081512] shadow-lg inline-flex items-center gap-1.5 text-xs font-bold active:scale-95 transition-transform"
            >
              <ArrowDown className="h-3.5 w-3.5" />
              <span>Latest</span>
            </button>
          )}
        </div>

        {/* Bottom Dock: Quick Replies + Spacious Composer */}
        <div className="shrink-0 bg-white dark:bg-[#111917] border-t border-[#e2e5df] dark:border-[#1f2d2a] px-3 pt-2 pb-[max(0.7rem,env(safe-area-inset-bottom))] space-y-2">
          {isViewer ? (
            <div className="rounded-xl bg-sky-50 dark:bg-sky-500/12 border border-sky-200 dark:border-sky-500/25 px-3 py-2.5 text-center text-xs font-semibold text-sky-800 dark:text-sky-200">
              Read-Only Friend Mode — you can view server chat live.
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {QUICK_REPLIES.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={sending}
                    onClick={() => void sendMessage(chip)}
                    className="shrink-0 min-h-[30px] rounded-full border border-[#d6dad2] dark:border-[#273632] bg-[#f4f6f4] dark:bg-[#182320] px-3 py-1 text-[11px] font-semibold text-[#141816] dark:text-[#dce5e0] active:scale-95 transition-transform whitespace-nowrap disabled:opacity-45"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(draft);
                }}
                className="flex items-center gap-2"
              >
                <div className="relative flex-1 min-w-0">
                  <input
                    ref={inputRef}
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Message players (sends say)..."
                    aria-label="Send message to server chat"
                    className="w-full min-h-[44px] rounded-full border border-[#cfd5ca] dark:border-[#2b3c37] bg-[#f7f9f7] dark:bg-[#0b1110] pl-4 pr-9 text-sm text-[#141816] dark:text-white placeholder:text-[#7a847e] focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                  />
                  {draft && (
                    <button
                      type="button"
                      onClick={() => setDraft('')}
                      aria-label="Clear message"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7a847e]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  aria-label="Send chat message"
                  className="h-[44px] w-[44px] shrink-0 rounded-full bg-gradient-to-br from-sky-600 to-teal-600 dark:from-sky-500 dark:to-teal-500 text-white dark:text-[#061816] flex items-center justify-center shadow-md active:scale-90 transition-all disabled:opacity-40"
                >
                  <Send className="h-4.5 w-4.5 -translate-x-[1px] translate-y-[0.5px]" />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(sheetNode, document.body) : sheetNode;
};
