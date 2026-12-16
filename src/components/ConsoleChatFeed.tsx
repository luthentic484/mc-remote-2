import React, { useMemo } from 'react';
import { CheckCheck, MessageCircle } from 'lucide-react';
import { isBedrockPlayer, type ParsedChatMessage } from '../utils/consoleFormat';
import { formatIstTimeFromUtcHms } from '../utils/istTime';
import { getPlayerHeadUrl } from '../utils/playerFormat';

interface ConsoleChatFeedProps {
  messages: ParsedChatMessage[];
  onlinePlayers: string[];
  searchQuery?: string;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  onScroll: () => void;
}

const SENDER_COLORS = [
  'text-sky-300',
  'text-amber-300',
  'text-emerald-300',
  'text-violet-300',
  'text-rose-300',
  'text-cyan-300',
];

function pickSenderColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return SENDER_COLORS[Math.abs(hash) % SENDER_COLORS.length];
}

export const ConsoleChatFeed: React.FC<ConsoleChatFeedProps> = ({
  messages,
  onlinePlayers,
  searchQuery = '',
  scrollRef,
  onScroll,
}) => {
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) => m.text.toLowerCase().includes(q) || m.sender.toLowerCase().includes(q),
    );
  }, [messages, searchQuery]);

  return (
    <div
      ref={scrollRef}
      onScroll={onScroll}
      data-testid="console-chat-viewport"
      className="terminal-scroll h-full overflow-y-auto bg-[#0c1211] flex flex-col"
    >
      {/* Texting-App Chat Header Presence Strip */}
      <div className="sticky top-0 z-10 shrink-0 bg-[#101917]/95 backdrop-blur-md border-b border-[#1f2d2a] px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
          <span className="text-xs font-bold text-[#eef2f0] truncate">Server Chat</span>
          <span className="text-[10px] font-mono text-[#7a8d85] shrink-0">
            {filtered.length} msg{filtered.length === 1 ? '' : 's'} · IST
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-[60%]">
          {onlinePlayers.length > 0 ? (
            onlinePlayers.map((pl) => {
              const bedrock = isBedrockPlayer(pl);
              const head = getPlayerHeadUrl(pl, bedrock);
              return (
                <div
                  key={pl}
                  title={`${pl} (${bedrock ? 'Bedrock' : 'Java'})`}
                  className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#172320] border border-[#263632] pl-1 pr-2 py-0.5 text-[10px] font-mono text-[#d7e2dd]"
                >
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
                </div>
              );
            })
          ) : (
            <span className="text-[10px] text-[#6d7e77]">No players online</span>
          )}
        </div>
      </div>

      {/* Chat Bubbles Thread */}
      <div className="flex-1 p-3 sm:p-4 space-y-2">
        {filtered.length === 0 ? (
          <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center px-4 gap-2 text-[#7f9189]">
            <div className="h-11 w-11 rounded-2xl bg-[#15201e] border border-[#243430] flex items-center justify-center text-sky-400">
              <MessageCircle className="h-5 w-5" />
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#cbd5d0]">
              {searchQuery ? 'No chat messages match your search.' : 'No player chat messages yet.'}
            </p>
            <p className="text-[11px] max-w-xs text-[#6d7e77]">
              Only in-game player messages and your replies appear here. Type below to text via <code className="font-mono text-sky-300">say</code>.
            </p>
          </div>
        ) : (
          filtered.map((msg, idx) => {
            const prev = idx > 0 ? filtered[idx - 1] : null;
            const grouped = Boolean(prev && prev.sender === msg.sender && prev.isSelf === msg.isSelf);

            if (msg.isSelf) {
              return (
                <div
                  key={msg.id}
                  className={`mc-anim-pop flex flex-col items-end ${grouped ? 'mt-0.5' : 'mt-2'}`}
                >
                  {!grouped && (
                    <span className="text-[10px] font-semibold text-teal-300/90 mb-0.5 px-1">
                      You (Server)
                    </span>
                  )}
                  <div className="max-w-[84%] sm:max-w-[70%] rounded-2xl rounded-br-sm bg-gradient-to-br from-teal-600 to-emerald-700 px-3.5 py-2 text-[#f8faf9] shadow-sm">
                    <p className="text-[13px] sm:text-sm leading-snug break-words whitespace-pre-wrap">
                      {msg.text}
                    </p>
                    <div className="mt-1 flex items-center justify-end gap-1 text-[9.5px] font-mono text-emerald-100/75">
                      <span>{msg.timestamp ? formatIstTimeFromUtcHms(msg.timestamp) : 'now'}</span>
                      <CheckCheck className="h-3 w-3" />
                    </div>
                  </div>
                </div>
              );
            }

            const head = getPlayerHeadUrl(msg.sender, msg.bedrock);
            return (
              <div
                key={msg.id}
                className={`mc-anim-pop flex items-end gap-2 max-w-[88%] sm:max-w-[74%] ${
                  grouped ? 'mt-0.5' : 'mt-2'
                }`}
              >
                {!grouped ? (
                  <div className="h-7 w-7 shrink-0 rounded-lg overflow-hidden border border-[#2a3b36] bg-[#16221f] flex items-center justify-center">
                    {head ? (
                      <img
                        src={head}
                        alt={msg.sender}
                        style={{ imageRendering: 'pixelated' }}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] font-mono font-bold text-teal-300">
                        {msg.sender.replace(/^\./, '').slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="w-7 shrink-0" aria-hidden="true" />
                )}

                <div className="min-w-0 rounded-2xl rounded-bl-sm bg-[#182220] border border-[#253531] px-3.5 py-2 text-[#eef2f0] shadow-xs">
                  {!grouped && (
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className={`text-[11px] font-bold font-mono ${pickSenderColor(msg.sender)}`}>
                        {msg.sender}
                      </span>
                      {msg.bedrock && (
                        <span className="rounded bg-teal-500/20 px-1 py-[0.5px] text-[9px] font-mono font-bold text-teal-300">
                          Bedrock
                        </span>
                      )}
                    </div>
                  )}
                  <p className="text-[13px] sm:text-sm leading-snug break-words whitespace-pre-wrap">
                    {msg.text}
                  </p>
                  {msg.timestamp && (
                    <div className="mt-1 text-right text-[9.5px] font-mono text-[#788a82]">
                      {formatIstTimeFromUtcHms(msg.timestamp)} IST
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
