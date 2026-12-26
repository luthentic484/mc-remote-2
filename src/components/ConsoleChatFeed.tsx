import React, { useMemo, useState } from 'react';
import { Check, CheckCheck, MessageCircle } from 'lucide-react';
import { isBedrockPlayer, type ParsedChatMessage } from '../utils/consoleFormat';
import { formatIstTimeFromUtcHms } from '../utils/istTime';
import { getPlayerHeadUrl } from '../utils/playerFormat';

interface ConsoleChatFeedProps {
  messages: ParsedChatMessage[];
  onlinePlayers: string[];
  searchQuery?: string;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  onScroll: () => void;
  /** Adapt background & bubbles to light/dark theme (true for MobileChatSheet) */
  themeAware?: boolean;
  /** Optional tap handler on an online player chip (e.g. insert @name mention) */
  onMentionPlayer?: (name: string) => void;
  /** Hide the sticky presence header if the parent sheet already renders one */
  hideHeader?: boolean;
}

const SENDER_COLORS_DARK = [
  'text-sky-300',
  'text-amber-300',
  'text-emerald-300',
  'text-violet-300',
  'text-rose-300',
  'text-cyan-300',
];

const SENDER_COLORS_LIGHT = [
  'text-sky-700 dark:text-sky-300',
  'text-amber-700 dark:text-amber-300',
  'text-emerald-700 dark:text-emerald-300',
  'text-violet-700 dark:text-violet-300',
  'text-rose-700 dark:text-rose-300',
  'text-cyan-700 dark:text-cyan-300',
];

function pickSenderColor(name: string, themeAware: boolean): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  const palette = themeAware ? SENDER_COLORS_LIGHT : SENDER_COLORS_DARK;
  return palette[Math.abs(hash) % palette.length];
}

export const ConsoleChatFeed: React.FC<ConsoleChatFeedProps> = ({
  messages,
  onlinePlayers,
  searchQuery = '',
  scrollRef,
  onScroll,
  themeAware = false,
  onMentionPlayer,
  hideHeader = false,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) => m.text.toLowerCase().includes(q) || m.sender.toLowerCase().includes(q),
    );
  }, [messages, searchQuery]);

  const copyMessage = async (msg: ParsedChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedId(msg.id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === msg.id ? null : cur));
      }, 1200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      ref={scrollRef}
      onScroll={onScroll}
      data-testid="console-chat-viewport"
      className={`terminal-scroll h-full overflow-y-auto flex flex-col ${
        themeAware ? 'bg-[#f4f6f4] dark:bg-[#0b1110]' : 'bg-[#0c1211]'
      }`}
    >
      {/* Texting-App Chat Header Presence Strip */}
      {!hideHeader && (
        <div
          className={`sticky top-0 z-10 shrink-0 backdrop-blur-md border-b px-3 py-2 flex items-center justify-between gap-2 ${
            themeAware
              ? 'bg-white/95 dark:bg-[#101917]/95 border-[#e2e5df] dark:border-[#1f2d2a]'
              : 'bg-[#101917]/95 border-[#1f2d2a]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
            <span
              className={`text-xs font-bold truncate ${
                themeAware ? 'text-[#141816] dark:text-[#eef2f0]' : 'text-[#eef2f0]'
              }`}
            >
              Server Chat
            </span>
            <span
              className={`text-[10px] font-mono shrink-0 ${
                themeAware ? 'text-[#525c57] dark:text-[#7a8d85]' : 'text-[#7a8d85]'
              }`}
            >
              {filtered.length} msg{filtered.length === 1 ? '' : 's'} · IST
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-[60%]">
            {onlinePlayers.length > 0 ? (
              onlinePlayers.map((pl) => {
                const bedrock = isBedrockPlayer(pl);
                const head = getPlayerHeadUrl(pl, bedrock);
                const inner = (
                  <>
                    {head ? (
                      <img
                        src={head}
                        alt={pl}
                        style={{ imageRendering: 'pixelated' }}
                        className="h-4 w-4 rounded-full object-cover"
                      />
                    ) : (
                      <span className="h-4 w-4 rounded-full bg-teal-600/40 text-teal-200 flex items-center justify-center text-[9px] font-bold">
                        {pl.replace(/^\./, '').slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className="truncate max-w-[80px]">{pl}</span>
                  </>
                );
                const chipClass = themeAware
                  ? 'shrink-0 inline-flex items-center gap-1 rounded-full bg-[#f1f3f0] dark:bg-[#172320] border border-[#d6dad2] dark:border-[#263632] pl-1 pr-2 py-0.5 text-[10px] font-mono text-[#141816] dark:text-[#d7e2dd]'
                  : 'shrink-0 inline-flex items-center gap-1 rounded-full bg-[#172320] border border-[#263632] pl-1 pr-2 py-0.5 text-[10px] font-mono text-[#d7e2dd]';

                return onMentionPlayer ? (
                  <button
                    key={pl}
                    type="button"
                    onClick={() => onMentionPlayer(pl)}
                    title={`Mention ${pl} in chat`}
                    className={`${chipClass} active:scale-95 transition-transform`}
                  >
                    {inner}
                  </button>
                ) : (
                  <div
                    key={pl}
                    title={`${pl} (${bedrock ? 'Bedrock' : 'Java'})`}
                    className={chipClass}
                  >
                    {inner}
                  </div>
                );
              })
            ) : (
              <span
                className={`text-[10px] ${
                  themeAware ? 'text-[#7a847e] dark:text-[#6d7e77]' : 'text-[#6d7e77]'
                }`}
              >
                No players online
              </span>
            )}
          </div>
        </div>
      )}

      {/* Chat Bubbles Thread */}
      <div className="flex-1 p-3 sm:p-4 space-y-1.5">
        {filtered.length === 0 ? (
          <div
            className={`h-full min-h-[180px] flex flex-col items-center justify-center text-center px-4 gap-2 ${
              themeAware ? 'text-[#525c57] dark:text-[#7f9189]' : 'text-[#7f9189]'
            }`}
          >
            <div
              className={`h-12 w-12 rounded-2xl border flex items-center justify-center ${
                themeAware
                  ? 'bg-white dark:bg-[#15201e] border-[#d6dad2] dark:border-[#243430] text-sky-600 dark:text-sky-400 shadow-xs'
                  : 'bg-[#15201e] border-[#243430] text-sky-400'
              }`}
            >
              <MessageCircle className="h-5 w-5" />
            </div>
            <p
              className={`text-sm font-bold ${
                themeAware ? 'text-[#141816] dark:text-[#cbd5d0]' : 'text-[#cbd5d0]'
              }`}
            >
              {searchQuery ? 'No messages match your search' : 'Quiet on the server'}
            </p>
            <p
              className={`text-xs max-w-xs leading-relaxed ${
                themeAware ? 'text-[#7a847e] dark:text-[#6d7e77]' : 'text-[#6d7e77]'
              }`}
            >
              In-game player chat and your replies appear here in real time. Send a message below via{' '}
              <code className="font-mono text-sky-600 dark:text-sky-300 font-semibold">say</code>.
            </p>
          </div>
        ) : (
          filtered.map((msg, idx) => {
            const prev = idx > 0 ? filtered[idx - 1] : null;
            const grouped = Boolean(prev && prev.sender === msg.sender && prev.isSelf === msg.isSelf);
            const isCopied = copiedId === msg.id;

            if (msg.isSelf) {
              return (
                <div
                  key={msg.id}
                  className={`mc-chat-bubble-self flex flex-col items-end ${
                    grouped ? 'mt-0.5' : 'mt-2.5'
                  }`}
                >
                  {!grouped && (
                    <span
                      className={`text-[10px] font-semibold mb-0.5 px-1 ${
                        themeAware ? 'text-teal-700 dark:text-teal-300/90' : 'text-teal-300/90'
                      }`}
                    >
                      You (Server)
                    </span>
                  )}
                  <button
                    type="button"
                    data-hover-static="true"
                    onClick={() => void copyMessage(msg)}
                    title="Tap to copy message"
                    className="text-left max-w-[85%] sm:max-w-[70%] rounded-2xl rounded-br-sm bg-gradient-to-br from-teal-600 to-emerald-700 px-3.5 py-2 text-[#f8faf9] shadow-sm active:scale-[0.98] transition-transform"
                  >
                    <p className="text-[13.5px] sm:text-sm leading-snug break-words whitespace-pre-wrap">
                      {msg.text}
                    </p>
                    <div className="mt-1 flex items-center justify-end gap-1 text-[9.5px] font-mono text-emerald-100/80">
                      {isCopied ? (
                        <span className="inline-flex items-center gap-0.5 text-white font-bold">
                          <Check className="h-2.5 w-2.5" />
                          Copied
                        </span>
                      ) : (
                        <>
                          <span>{msg.timestamp ? formatIstTimeFromUtcHms(msg.timestamp) : 'now'}</span>
                          <CheckCheck className="h-3 w-3" />
                        </>
                      )}
                    </div>
                  </button>
                </div>
              );
            }

            const head = getPlayerHeadUrl(msg.sender, msg.bedrock);
            return (
              <div
                key={msg.id}
                className={`mc-chat-bubble-other flex items-end gap-2 max-w-[89%] sm:max-w-[74%] ${
                  grouped ? 'mt-0.5' : 'mt-2.5'
                }`}
              >
                {!grouped ? (
                  <div
                    className={`h-7 w-7 shrink-0 rounded-lg overflow-hidden border flex items-center justify-center ${
                      themeAware
                        ? 'border-[#d6dad2] dark:border-[#2a3b36] bg-white dark:bg-[#16221f]'
                        : 'border-[#2a3b36] bg-[#16221f]'
                    }`}
                  >
                    {head ? (
                      <img
                        src={head}
                        alt={msg.sender}
                        style={{ imageRendering: 'pixelated' }}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span
                        className={`text-[11px] font-mono font-bold ${
                          themeAware ? 'text-teal-700 dark:text-teal-300' : 'text-teal-300'
                        }`}
                      >
                        {msg.sender.replace(/^\./, '').slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="w-7 shrink-0" aria-hidden="true" />
                )}

                <button
                  type="button"
                  data-hover-static="true"
                  onClick={() => void copyMessage(msg)}
                  title="Tap to copy message"
                  className={`text-left min-w-0 rounded-2xl rounded-bl-sm border px-3.5 py-2 shadow-xs active:scale-[0.98] transition-transform ${
                    themeAware
                      ? 'bg-white dark:bg-[#182220] border-[#dfe3dc] dark:border-[#253531] text-[#141816] dark:text-[#eef2f0]'
                      : 'bg-[#182220] border-[#253531] text-[#eef2f0]'
                  }`}
                >
                  {!grouped && (
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span
                        className={`text-[11px] font-bold font-mono ${pickSenderColor(
                          msg.sender,
                          themeAware,
                        )}`}
                      >
                        {msg.sender}
                      </span>
                      {msg.bedrock && (
                        <span
                          className={`rounded px-1 py-[0.5px] text-[9px] font-mono font-bold ${
                            themeAware
                              ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300'
                              : 'bg-teal-500/20 text-teal-300'
                          }`}
                        >
                          PE
                        </span>
                      )}
                    </div>
                  )}
                  <p className="text-[13.5px] sm:text-sm leading-snug break-words whitespace-pre-wrap">
                    {msg.text}
                  </p>
                  <div
                    className={`mt-1 text-right text-[9.5px] font-mono ${
                      themeAware ? 'text-[#7a847e] dark:text-[#788a82]' : 'text-[#788a82]'
                    }`}
                  >
                    {isCopied ? (
                      <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-bold">
                        <Check className="h-2.5 w-2.5" />
                        Copied
                      </span>
                    ) : msg.timestamp ? (
                      `${formatIstTimeFromUtcHms(msg.timestamp)} IST`
                    ) : (
                      ''
                    )}
                  </div>
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
