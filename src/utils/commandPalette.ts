import type { ActionName, ServerSubTabId, TabId } from '../types/server';
import type { ThemeMode } from '../hooks/useTheme';

export type CommandCategory = 'navigation' | 'action' | 'command' | 'player' | 'appearance';

export interface PaletteCommand {
  id: string;
  title: string;
  subtitle?: string;
  category: CommandCategory;
  keywords: string[];
  shortcut?: string;
  disabled?: boolean;
  tone?: 'default' | 'emerald' | 'sky' | 'amber' | 'rose' | 'teal';
  payload:
    | { kind: 'tab'; tab: TabId; serverSubTab?: ServerSubTabId }
    | { kind: 'action'; action: ActionName }
    | { kind: 'console'; cmd: string }
    | { kind: 'player'; name: string; uuid?: string }
    | { kind: 'theme' }
    | { kind: 'bridge' }
    | { kind: 'lock' }
    | { kind: 'relink' };
}

export interface PaletteContext {
  role: 'admin' | 'viewer' | undefined;
  status: 'ONLINE' | 'OFFLINE' | 'BOOTING';
  theme: ThemeMode;
  hasGist: boolean;
  players: { name: string; uuid?: string; online?: boolean; bedrock?: boolean }[];
}

export const CATEGORY_LABELS: Record<CommandCategory, string> = {
  navigation: 'Navigate',
  action: 'Server Controls',
  command: 'Quick Commands',
  player: 'Players',
  appearance: 'Workspace',
};

export function buildPaletteCommands(ctx: PaletteContext): PaletteCommand[] {
  const isViewer = ctx.role === 'viewer';
  const isOffline = ctx.status === 'OFFLINE';

  const items: PaletteCommand[] = [
    // Navigation
    {
      id: 'nav-console',
      title: 'Console & Chat',
      subtitle: 'Live terminal logs and player chat',
      category: 'navigation',
      keywords: ['console', 'terminal', 'logs', 'chat', 'home'],
      shortcut: '1',
      payload: { kind: 'tab', tab: 'console' },
    },
    {
      id: 'nav-health',
      title: 'Performance & Health',
      subtitle: 'TPS, MSPT, CPU, RAM and Spark diagnostics',
      category: 'navigation',
      keywords: ['health', 'tps', 'mspt', 'cpu', 'ram', 'spark', 'lag', 'metrics'],
      shortcut: '2',
      payload: { kind: 'tab', tab: 'health' },
    },
    {
      id: 'nav-map',
      title: 'World Map',
      subtitle: '3D terrain chunks, player trails and waypoints',
      category: 'navigation',
      keywords: ['map', 'world', '3d', 'radar', 'waypoints', 'trails'],
      shortcut: '3',
      payload: { kind: 'tab', tab: 'map' },
    },
    {
      id: 'nav-players',
      title: isViewer ? 'Players' : 'Players & Audit',
      subtitle: isViewer
        ? 'Roster and inventory viewer'
        : 'Roster, inventory viewer, whitelist and grief audit',
      category: 'navigation',
      keywords: isViewer
        ? ['players', 'inventory', 'ender', 'roster', 'stats']
        : ['players', 'inventory', 'ender', 'whitelist', 'ops', 'bans', 'audit', 'ledger'],
      shortcut: '4',
      payload: { kind: 'tab', tab: 'players' },
    },
    {
      id: 'nav-server-mods',
      title: 'Server → Mods',
      subtitle: 'Manage Fabric 26.3 mods and Modrinth installs',
      category: 'navigation',
      keywords: ['server', 'mods', 'fabric', 'modrinth', 'plugins'],
      shortcut: '5',
      payload: { kind: 'tab', tab: 'server', serverSubTab: 'mods' },
    },
    {
      id: 'nav-server-network',
      title: 'Server → Network',
      subtitle: 'Playit tunnels, Bedrock crossplay and invite links',
      category: 'navigation',
      keywords: ['network', 'playit', 'bedrock', 'geyser', 'ports', 'invite', 'tunnel', 'ip', 'address', 'join', 'lr-guardian', 'lr-lucy', '147.185.221.216', 'ply.gg'],
      payload: { kind: 'tab', tab: 'server', serverSubTab: 'network' },
    },
  ];

  if (!isViewer) {
    items.push(
      {
        id: 'nav-server-world',
        title: 'Server → Gameplay',
        subtitle: 'MOTD, difficulty, view distance and rules',
        category: 'navigation',
        keywords: ['gameplay', 'world', 'settings', 'motd', 'difficulty', 'pvp'],
        payload: { kind: 'tab', tab: 'server', serverSubTab: 'world' },
      },
      {
        id: 'nav-server-runtime',
        title: 'Server → JVM & Idle',
        subtitle: 'Heap sizing, GC flags and idle auto-stop',
        category: 'navigation',
        keywords: ['jvm', 'java', 'heap', 'gc', 'idle', 'runtime', 'memory'],
        payload: { kind: 'tab', tab: 'server', serverSubTab: 'runtime' },
      },
      {
        id: 'nav-server-schedules',
        title: 'Server → Automation',
        subtitle: 'Scheduled backups and auto-restarts',
        category: 'navigation',
        keywords: ['automation', 'schedule', 'cron', 'tasks', 'auto'],
        payload: { kind: 'tab', tab: 'server', serverSubTab: 'schedules' },
      },
      {
        id: 'nav-server-discord',
        title: 'Server → Discord',
        subtitle: 'Webhook alerts and event notifications',
        category: 'navigation',
        keywords: ['discord', 'webhook', 'alerts', 'notifications'],
        payload: { kind: 'tab', tab: 'server', serverSubTab: 'discord' },
      },
      {
        id: 'nav-backups',
        title: 'Backups & Snapshots',
        subtitle: 'Google Drive world archives and restores',
        category: 'navigation',
        keywords: ['backups', 'snapshots', 'drive', 'restore', 'download', 'archive'],
        shortcut: '6',
        payload: { kind: 'tab', tab: 'backups' },
      },
    );
  }

  // Server Controls (admin only)
  if (!isViewer) {
    items.push(
      {
        id: 'act-start',
        title: 'Start Server',
        subtitle: ctx.status === 'ONLINE' ? 'Server is already running' : 'Launch Fabric 26.3 runtime',
        category: 'action',
        keywords: ['start', 'boot', 'launch', 'power on', 'run'],
        tone: 'emerald',
        payload: { kind: 'action', action: 'start' },
      },
      {
        id: 'act-restart',
        title: 'Restart Server',
        subtitle: 'Gracefully reboot Minecraft process',
        category: 'action',
        keywords: ['restart', 'reboot', 'reload'],
        tone: 'sky',
        payload: { kind: 'action', action: 'restart' },
      },
      {
        id: 'act-backup',
        title: 'Save & Backup World',
        subtitle: 'Flush chunks and upload snapshot to Drive',
        category: 'action',
        keywords: ['save', 'backup', 'snapshot', 'sync', 'drive'],
        tone: 'teal',
        payload: { kind: 'action', action: 'backup' },
      },
      {
        id: 'act-stop',
        title: 'Stop Server',
        subtitle: isOffline ? 'Server is offline' : 'Cleanly stop Minecraft process',
        category: 'action',
        keywords: ['stop', 'shutdown', 'power off', 'halt'],
        tone: 'amber',
        payload: { kind: 'action', action: 'stop' },
      },
      {
        id: 'act-stop-sync',
        title: 'Stop & Sync to Drive',
        subtitle: 'Save world, upload backup and disconnect tunnel',
        category: 'action',
        keywords: ['stop', 'sync', 'drive', 'disconnect', 'close'],
        tone: 'rose',
        payload: { kind: 'action', action: 'stop_sync' },
      },
      // Quick Console Commands
      {
        id: 'cmd-tps',
        title: 'Run /tps',
        subtitle: 'Check current ticks per second',
        category: 'command',
        keywords: ['tps', 'lag', 'tick', 'command'],
        disabled: isOffline,
        payload: { kind: 'console', cmd: 'tps' },
      },
      {
        id: 'cmd-list',
        title: 'Run /list',
        subtitle: 'Print online player roster in console',
        category: 'command',
        keywords: ['list', 'players', 'who', 'online'],
        disabled: isOffline,
        payload: { kind: 'console', cmd: 'list' },
      },
      {
        id: 'cmd-save-all',
        title: 'Run /save-all flush',
        subtitle: 'Force immediate world save to disk',
        category: 'command',
        keywords: ['save', 'flush', 'disk', 'chunks'],
        disabled: isOffline,
        payload: { kind: 'console', cmd: 'save-all flush' },
      },
      {
        id: 'cmd-whitelist',
        title: 'Run /whitelist list',
        subtitle: 'Inspect whitelisted Java players',
        category: 'command',
        keywords: ['whitelist', 'wl', 'allow'],
        disabled: isOffline,
        payload: { kind: 'console', cmd: 'whitelist list' },
      },
      {
        id: 'cmd-seed',
        title: 'Run /seed',
        subtitle: 'Display current world generation seed',
        category: 'command',
        keywords: ['seed', 'world', 'gen'],
        disabled: isOffline,
        payload: { kind: 'console', cmd: 'seed' },
      },
      {
        id: 'cmd-geyser',
        title: 'Run /geyser version',
        subtitle: 'Check Bedrock crossplay bridge version',
        category: 'command',
        keywords: ['geyser', 'bedrock', 'version', 'crossplay'],
        disabled: isOffline,
        payload: { kind: 'console', cmd: 'geyser version' },
      },
    );
  }

  // Players (deduplicated by lowercase name)
  const seenPlayers = new Set<string>();
  for (const p of ctx.players) {
    const key = p.name.trim().toLowerCase();
    if (!key || seenPlayers.has(key) || key === 'playitprobe') continue;
    seenPlayers.add(key);
    items.push({
      id: `player-${key}`,
      title: `Inspect ${p.name}`,
      subtitle: `${p.online ? 'Online' : 'Offline'} · ${p.bedrock ? 'Bedrock' : 'Java'} inventory & stats`,
      category: 'player',
      keywords: ['player', 'inspect', 'inventory', p.name.toLowerCase(), p.bedrock ? 'bedrock' : 'java'],
      payload: { kind: 'player', name: p.name, uuid: p.uuid },
    });
  }

  // Workspace utilities
  items.push({
    id: 'ws-theme',
    title: ctx.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
    subtitle: 'Toggle dashboard color appearance',
    category: 'appearance',
    keywords: ['theme', 'dark', 'light', 'mode', 'appearance', 'color'],
    payload: { kind: 'theme' },
  });

  if (!isViewer) {
    items.push({
      id: 'ws-bridge',
      title: 'Open Bridge Settings',
      subtitle: 'Manage Gist Vault, tunnel link or offline snapshot',
      category: 'appearance',
      keywords: ['bridge', 'gist', 'tunnel', 'connection', 'settings'],
      payload: { kind: 'bridge' },
    });

    if (ctx.hasGist) {
      items.push({
        id: 'ws-relink',
        title: 'Re-link from Secret Gist',
        subtitle: 'Re-fetch and decrypt the latest tunnel endpoint',
        category: 'appearance',
        keywords: ['relink', 'refresh', 'gist', 'reconnect'],
        payload: { kind: 'relink' },
      });
    }
  }

  items.push({
    id: 'ws-lock',
    title: 'Lock Console Session',
    subtitle: 'Clear in-memory tokens and return to sign-in',
    category: 'appearance',
    keywords: ['lock', 'logout', 'sign out', 'exit', 'portal'],
    tone: 'amber',
    payload: { kind: 'lock' },
  });

  return items;
}

function scoreSubsequence(text: string, query: string): number {
  let ti = 0;
  let qi = 0;
  let consecutive = 0;
  let score = 0;
  while (ti < text.length && qi < query.length) {
    if (text[ti] === query[qi]) {
      consecutive += 1;
      score += 1 + consecutive * 0.5;
      qi += 1;
    } else {
      consecutive = 0;
    }
    ti += 1;
  }
  return qi === query.length ? score : 0;
}

export function filterPaletteCommands(
  commands: readonly PaletteCommand[],
  rawQuery: string,
): PaletteCommand[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [...commands];

  const scored: { cmd: PaletteCommand; score: number; index: number }[] = [];
  for (let i = 0; i < commands.length; i += 1) {
    const cmd = commands[i];
    const title = cmd.title.toLowerCase();
    const subtitle = (cmd.subtitle ?? '').toLowerCase();
    const keywords = cmd.keywords.map((k) => k.toLowerCase());

    let score = 0;
    if (title === q) {
      score = 120;
    } else if (title.startsWith(q)) {
      score = 95;
    } else if (title.includes(q)) {
      score = 75;
    } else if (keywords.some((k) => k === q)) {
      score = 70;
    } else if (keywords.some((k) => k.startsWith(q))) {
      score = 55;
    } else if (keywords.some((k) => k.includes(q))) {
      score = 40;
    } else if (subtitle.includes(q)) {
      score = 30;
    } else {
      const sub = scoreSubsequence(title, q);
      if (sub > 0) {
        score = Math.min(25, sub);
      }
    }

    if (score > 0) {
      // Slightly deprioritize disabled commands on tie
      if (cmd.disabled) score -= 5;
      scored.push({ cmd, score, index: i });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.map((entry) => entry.cmd);
}

export function stepSelectionIndex(current: number, delta: number, length: number): number {
  if (length <= 0) return 0;
  return ((current + delta) % length + length) % length;
}
