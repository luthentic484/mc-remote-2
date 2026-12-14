type LogLevel = 'error' | 'warn' | 'success' | 'chat' | 'info';
export type LogFilter = 'all' | 'error' | 'warn' | 'chat' | 'info';

export interface ParsedLogLine {
  timestamp: string;
  source: string;
  message: string;
}

export function parseLogLineParts(line: string): ParsedLogLine {
  const m = /^(\[\d{2}:\d{2}:\d{2}\])\s+(\[[^\]]+\]):?\s*(.*)$/.exec(line);
  if (m) {
    return { timestamp: m[1], source: m[2], message: m[3] };
  }
  return { timestamp: '', source: '', message: line };
}

export function classifyLogLine(line: string): LogLevel {
  if (/ERROR\]|Exception|FATAL/.test(line)) {
    return 'error';
  }
  if (/WARN\]/.test(line)) {
    return 'warn';
  }
  if (
    /joined the game|left the game|Done \(|Saved the game|Registered with the external signaling/.test(
      line,
    )
  ) {
    return 'success';
  }
  if (/\[CHAT\]|System chat:|<\S+>/.test(line)) {
    return 'chat';
  }
  return 'info';
}

export function sanitizeCommand(raw: string): string {
  return raw.trim().replace(/^\/+/, '').trim();
}

export function isBedrockPlayer(name: string): boolean {
  return name.startsWith('.');
}

export function filterLogLines(
  lines: string[],
  search: string,
  filter: LogFilter,
): string[] {
  const q = search.trim().toLowerCase();
  return lines.filter((line) => {
    if (filter !== 'all') {
      const level = classifyLogLine(line);
      if (filter === 'error' && level !== 'error') return false;
      if (filter === 'warn' && level !== 'warn') return false;
      if (filter === 'chat' && level !== 'chat' && !/joined the game|left the game/.test(line)) {
        return false;
      }
      if (filter === 'info' && (level === 'error' || level === 'warn')) return false;
    }
    if (q && !line.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });
}

export function formatMetric(
  value: number | null | undefined,
  decimals = 1,
  suffix = '',
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  return `${value.toFixed(decimals)}${suffix}`;
}

export function getTpsColorClass(tps: number | null | undefined): string {
  if (tps === null || tps === undefined || Number.isNaN(tps)) {
    return 'text-[#525c57] dark:text-[#94a39c]';
  }
  if (tps >= 19.0) return 'text-emerald-700 dark:text-emerald-400';
  if (tps >= 17.0) return 'text-amber-700 dark:text-amber-400';
  return 'text-rose-700 dark:text-rose-400';
}

export function getMsptColorClass(mspt: number | null | undefined): string {
  if (mspt === null || mspt === undefined || Number.isNaN(mspt)) {
    return 'text-[#525c57] dark:text-[#94a39c]';
  }
  if (mspt < 35) return 'text-emerald-700 dark:text-emerald-400';
  if (mspt <= 48) return 'text-amber-700 dark:text-amber-400';
  return 'text-rose-700 dark:text-rose-400';
}

export function getRamBarTone(vmPct: number): {
  barClass: string;
  textClass: string;
  label: string;
} {
  if (vmPct >= 85) {
    return {
      barClass: 'bg-rose-600 dark:bg-rose-500',
      textClass: 'text-rose-700 dark:text-rose-400',
      label: 'Critical OOM Risk',
    };
  }
  if (vmPct >= 70) {
    return {
      barClass: 'bg-amber-500 dark:bg-amber-400',
      textClass: 'text-amber-700 dark:text-amber-400',
      label: 'Elevated Memory',
    };
  }
  return {
    barClass: 'bg-teal-600 dark:bg-teal-400',
    textClass: 'text-teal-700 dark:text-teal-400',
    label: 'Healthy Headroom',
  };
}

export const COMMON_CONSOLE_COMMANDS = [
  'list',
  'tps',
  'seed',
  'say ',
  'tp ',
  'gamemode survival ',
  'gamemode creative ',
  'time set day',
  'weather clear',
  'save-all flush',
  'whitelist add ',
  'whitelist list',
  'fwhitelist add ',
  'op ',
  'kick ',
  'spark tps',
  'geyser version',
  'geyser reload',
] as const;

/** Return prefix/substring matches when typing a console command (handles optional leading `/`). */
export function getCommandSuggestions(input: string, maxResults = 6): string[] {
  const cleaned = sanitizeCommand(input).toLowerCase();
  if (!cleaned) return [];
  const starts: string[] = [];
  const contains: string[] = [];
  for (const cmd of COMMON_CONSOLE_COMMANDS) {
    const low = cmd.toLowerCase();
    if (low === cleaned) continue;
    if (low.startsWith(cleaned)) starts.push(cmd);
    else if (low.includes(cleaned)) contains.push(cmd);
  }
  return [...starts, ...contains].slice(0, maxResults);
}

export interface ParsedChatMessage {
  id: string;
  timestamp: string;
  sender: string;
  text: string;
  isSelf: boolean;
  bedrock: boolean;
  raw: string;
}

/**
 * Extract only genuine in-game player chat (`<Player> text`) and `[Server]` `/say` messages,
 * ignoring server lifecycle, spark, save, and console echo noise.
 */
export function parseChatLogLine(line: string, indexHint = 0): ParsedChatMessage | null {
  const cleanLine = String(line || '').replace(/§[0-9a-fk-or]/gi, '').trim();
  if (!cleanLine) return null;

  const { timestamp, source, message } = parseLogLineParts(cleanLine);
  if (source.includes('Panel/INFO') || message.startsWith('>')) {
    return null;
  }

  const tsClean = timestamp ? timestamp.replace(/^\[|\]$/g, '') : '';
  const body = message.replace(/^\[CHAT\]\s*/i, '').replace(/^\[Not Secure\]\s*/i, '').trim();

  // Incoming player chat: `<PlayerName> hello`
  const playerMatch = /^<([A-Za-z0-9_.]{1,32})>\s+([\s\S]+)$/.exec(body);
  if (playerMatch) {
    const sender = playerMatch[1];
    const text = playerMatch[2].trim();
    if (!text) return null;
    return {
      id: `p-${indexHint}-${sender}-${tsClean}`,
      timestamp: tsClean,
      sender,
      text,
      isSelf: false,
      bedrock: isBedrockPlayer(sender),
      raw: line,
    };
  }

  // Outgoing `/say` server message: `[Server] hello` or `[Rcon] hello`
  const serverMatch = /^\[(?:Server|Rcon)\]\s+([\s\S]+)$/i.exec(body);
  if (serverMatch) {
    const text = serverMatch[1].trim();
    if (!text) return null;
    return {
      id: `s-${indexHint}-${tsClean}`,
      timestamp: tsClean,
      sender: 'You (Server)',
      text,
      isSelf: true,
      bedrock: false,
      raw: line,
    };
  }

  return null;
}
