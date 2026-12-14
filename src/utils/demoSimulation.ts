import type {
  ActionName,
  ActionResponse,
  ServerSettings,
  ServerState,
  SnapshotInfo,
} from '../types/server';
import { sanitizeCommand } from './consoleFormat';

export interface DemoStore {
  state: ServerState;
  settings: ServerSettings;
  snapshots: SnapshotInfo[];
  whitelistJava: string[];
  whitelistBedrock: string[];
  uptimeSeconds: number;
  stoppedCleanly: boolean;
}

const INITIAL_LOGS: string[] = [
  '[21:02:11] [main/INFO]: Loading Minecraft 26.3 with Fabric Loader 0.16.10',
  '[21:02:13] [main/INFO]: Loading 11 mods: fabric-api, lithium, ferritecore, krypton, c2me, geyser-fabric, floodgate-fabric, luckperms, spark, bluemap, carpet',
  '[21:02:18] [Server thread/INFO]: Preparing level "world"',
  '[21:02:23] [Server thread/INFO]: Done (4.821s)! For help, type "help"',
  '[21:02:24] [Geyser-Fabric/INFO]: Registered with the external signaling service (NetherNet Online)',
  '[21:02:25] [Playit/INFO]: Tunnel active: 2 endpoints bound (Java 25565, Bedrock 19132)',
  '[21:04:09] [Server thread/INFO]: Luth joined the game',
  '[21:06:41] [Server thread/INFO]: .Nav_desu joined the game',
  '[21:09:12] [Server thread/INFO]: [CHAT] <Luth> base chunk loader looks super smooth at 20 tps',
  '[21:11:30] [Server thread/WARN]: Can\'t keep up! Is the server overloaded? Running 2041ms or 40 ticks behind',
  '[21:15:00] [AutoBackup/INFO]: Saved the game (world_2026-12-13_21-15-00.tar.gz synced to Google Drive)',
];

function computeLogCounts(lines: string[]) {
  let err = 0;
  let warn = 0;
  let info = 0;
  for (const l of lines) {
    if (/ERROR\]|Exception|FATAL/.test(l)) err++;
    else if (/WARN\]/.test(l)) warn++;
    else info++;
  }
  return { lines, total: lines.length, err, warn, info };
}

function formatUptime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

function nowTimeStr(): string {
  const d = new Date();
  return [d.getHours(), d.getMinutes(), d.getSeconds()]
    .map((v) => String(v).padStart(2, '0'))
    .join(':');
}

export function createInitialDemoStore(): DemoStore {
  const settings: ServerSettings = {
    online_mode: false,
    idle_mode: 'pause',
    gamemode: 'survival',
    difficulty: 'hard',
    max_players: 20,
    view_distance: 10,
    sim_distance: 8,
    sleep_pct: 50,
    min_ram: 4,
    max_ram: 7,
    motd: 'MC 26.3 Fabric Crossplay • Java + Bedrock',
    allow_flight: true,
    whitelist: true,
    pvp: true,
    keep_inventory: false,
    nether: true,
    monsters: true,
    cmd_blocks: false,
    mob_griefing: true,
  };

  const snapshots: SnapshotInfo[] = [
    { name: 'world_2026-12-13_21-15-00.tar.gz', time: '2026-12-13 21:15', size_mb: 36.4 },
    { name: 'world_2026-12-13_20-45-00.tar.gz', time: '2026-12-13 20:45', size_mb: 36.2 },
    { name: 'world_2026-12-13_20-15-00.tar.gz', time: '2026-12-13 20:15', size_mb: 36.5 },
    { name: 'world_2026-12-13_19-45-00.tar.gz', time: '2026-12-13 19:45', size_mb: 36.1 },
  ];

  const uptimeSeconds = 2 * 3600 + 14 * 60 + 9;

  const state: ServerState = {
    status: 'ONLINE',
    online: 2,
    max: 20,
    players: ['Luth', '.Nav_desu'],
    ping_ms: 2.4,
    auth: 'Cracked',
    port: 25565,
    bedrock_port: 19132,
    tps: 20.0,
    mspt: 4.2,
    cpu: 42.5,
    load1: 0.65,
    load5: 0.58,
    cpus: 2,
    vm_used: 6.4,
    vm_total: 12.7,
    vm_pct: 50.4,
    java_rss: '4.85 GB',
    heap: '-Xms4G -Xmx7G',
    uptime: formatUptime(uptimeSeconds),
    ssd_free: 106.2,
    world_mb: 98.4,
    snap_cnt: 4,
    snap_mb: 145.2,
    max_snaps: 4,
    snap_latest: '21:15',
    last_sync: '2026-12-13 21:15:02',
    next_bk: '12m',
    rem_stop: '8.7h',
    idle_label: 'Pause (60s)',
    playit_state: 'Connected',
    tunnels: '2',
    bedrock_state: 'NetherNet Online',
    transport: 'nethernet',
    mods_cnt: 10,
    mods: [
      { name: 'fabric-api', file: 'fabric-api-0.118.0+26.3.jar', channel: 'RELEASE', mb: 2.14 },
      { name: 'lithium', file: 'lithium-fabric-mc26.3-0.14.2.jar', channel: 'RELEASE', mb: 0.85 },
      { name: 'ferritecore', file: 'ferritecore-7.1.1-fabric.jar', channel: 'RELEASE', mb: 0.14 },
      { name: 'krypton', file: 'krypton-0.2.9.jar', channel: 'RELEASE', mb: 0.42 },
      { name: 'c2me-fabric', file: 'c2me-fabric-mc26.3-0.3.1.jar', channel: 'BETA', mb: 3.68 },
      { name: 'geyser-fabric', file: 'Geyser-Fabric-26.3.jar', channel: 'RELEASE', mb: 14.2 },
      { name: 'floodgate-fabric', file: 'floodgate-fabric-2.2.4.jar', channel: 'RELEASE', mb: 4.15 },
      { name: 'spark', file: 'spark-1.10.119-fabric.jar', channel: 'RELEASE', mb: 1.92 },
      { name: 'luckperms', file: 'LuckPerms-Fabric-5.4.145.jar', channel: 'RELEASE', mb: 1.76 },
      { name: 'nethernet-bridge', file: 'nethernet-experimental-0.9.jar', channel: 'ALPHA', mb: 0.64 },
    ],
    hist: {
      tps: [19.8, 19.9, 20.0, 20.0, 19.9, 19.7, 20.0, 20.0, 19.9, 20.0, 20.0, 20.0],
      cpu: [34.0, 36.5, 41.2, 39.8, 44.1, 48.0, 37.5, 35.2, 39.0, 41.8, 40.2, 42.5],
      ram: [49.2, 49.4, 49.8, 50.0, 50.1, 50.5, 50.2, 49.9, 50.1, 50.3, 50.2, 50.4],
    },
    auto_backup: true,
    newest_top: false,
    status_msg: 'Server online! (Demo Mode)',
    status_col: '#34d399',
    logs: computeLogCounts(INITIAL_LOGS),
  };

  return {
    state,
    settings,
    snapshots,
    whitelistJava: ['Luth', 'Arnav'],
    whitelistBedrock: ['.Nav_desu'],
    uptimeSeconds,
    stoppedCleanly: false,
  };
}

export function tickDemoStore(store: DemoStore): DemoStore {
  if (store.state.status !== 'ONLINE') {
    return store;
  }

  const nextSec = store.uptimeSeconds + 3;
  const wave = Math.sin(nextSec / 9);
  const tps = Number((19.88 + wave * 0.12).toFixed(1));
  const mspt = Number((4.6 - wave * 1.1).toFixed(1));
  const cpu = Number(Math.max(18, Math.min(82, (store.state.cpu ?? 42.5) + wave * 2.4)).toFixed(1));
  const vmPct = Number(
    Math.max(46, Math.min(62, store.state.vm_pct + Math.cos(nextSec / 14) * 0.3)).toFixed(1),
  );
  const vmUsed = Number(((vmPct / 100) * store.state.vm_total).toFixed(2));

  const nextState: ServerState = {
    ...store.state,
    tps,
    mspt,
    cpu,
    load1: Number((cpu / 62).toFixed(2)),
    load5: Number(((cpu * 0.9) / 62).toFixed(2)),
    vm_pct: vmPct,
    vm_used: vmUsed,
    ping_ms: Number((2.2 + Math.abs(wave) * 0.6).toFixed(1)),
    uptime: formatUptime(nextSec),
    hist: {
      tps: [...store.state.hist.tps.slice(-19), tps],
      cpu: [...store.state.hist.cpu.slice(-19), cpu],
      ram: [...store.state.hist.ram.slice(-19), vmPct],
    },
  };

  return {
    ...store,
    uptimeSeconds: nextSec,
    state: nextState,
  };
}

export function applyDemoAction(
  store: DemoStore,
  action: ActionName,
  rawCmd?: string,
): { store: DemoStore; response: ActionResponse } {
  const ts = nowTimeStr();
  let lines = [...store.state.logs.lines];
  let nextState = { ...store.state };
  let nextSnapshots = [...store.snapshots];
  let wlJava = [...store.whitelistJava];
  let wlBedrock = [...store.whitelistBedrock];
  let stoppedCleanly = store.stoppedCleanly;
  let response: ActionResponse = { msg: 'Action executed', col: '#34d399' };

  const appendLog = (msg: string) => {
    lines = [...lines.slice(-399), msg];
  };

  switch (action) {
    case 'start': {
      stoppedCleanly = false;
      nextState.status = 'ONLINE';
      nextState.playit_state = 'Connected';
      nextState.tunnels = '2';
      nextState.bedrock_state = 'NetherNet Online';
      nextState.players = ['Luth', '.Nav_desu'];
      nextState.online = 2;
      nextState.tps = 20.0;
      nextState.status_msg = 'Server started';
      nextState.status_col = '#34d399';
      appendLog(`[${ts}] [Server thread/INFO]: Done (4.104s)! For help, type "help"`);
      appendLog(
        `[${ts}] [Geyser-Fabric/INFO]: Registered with the external signaling service (NetherNet Online)`,
      );
      response = { msg: 'Server started and online', col: '#34d399' };
      break;
    }
    case 'restart': {
      stoppedCleanly = false;
      nextState.status = 'ONLINE';
      nextState.tps = 20.0;
      nextState.status_msg = 'Server restarted cleanly';
      nextState.status_col = '#60a5fa';
      appendLog(`[${ts}] [Server thread/INFO]: Stopping server for restart...`);
      appendLog(`[${ts}] [Server thread/INFO]: Saved the game`);
      appendLog(`[${ts}] [Server thread/INFO]: Done (3.942s)! For help, type "help"`);
      response = { msg: 'Server restarted', col: '#60a5fa' };
      break;
    }
    case 'stop': {
      nextState.status = 'OFFLINE';
      nextState.online = 0;
      nextState.players = [];
      nextState.tps = 0;
      nextState.mspt = 0;
      nextState.cpu = 4.2;
      nextState.bedrock_state = 'Offline';
      nextState.status_msg = 'Server stopped (Colab idle)';
      nextState.status_col = '#fbbf24';
      appendLog(`[${ts}] [Server thread/INFO]: Stopping server`);
      appendLog(`[${ts}] [Server thread/INFO]: Saved the game`);
      response = { msg: 'Server stopped', col: '#fbbf24' };
      break;
    }
    case 'backup': {
      const snapName = `world_${new Date().toISOString().slice(0, 10)}_${ts.replace(/:/g, '-')}.tar.gz`;
      const size = Number((36.1 + (nextSnapshots.length % 5) * 0.2).toFixed(1));
      nextSnapshots = [
        { name: snapName, time: `${new Date().toISOString().slice(0, 10)} ${ts.slice(0, 5)}`, size_mb: size },
        ...nextSnapshots.slice(0, store.state.max_snaps - 1),
      ];
      nextState.snap_cnt = nextSnapshots.length;
      nextState.snap_mb = Number(nextSnapshots.reduce((s, x) => s + x.size_mb, 0).toFixed(1));
      nextState.snap_latest = ts.slice(0, 5);
      nextState.last_sync = `${new Date().toISOString().slice(0, 10)} ${ts}`;
      nextState.status_msg = 'World saved & synced to Google Drive';
      nextState.status_col = '#34d399';
      appendLog(`[${ts}] [Server thread/INFO]: Saved the game`);
      appendLog(`[${ts}] [DriveSync/INFO]: Snapshot ${snapName} (${size} MB) uploaded to Drive`);
      response = { msg: `Backup synced (${snapName})`, col: '#34d399' };
      break;
    }
    case 'stop_sync': {
      stoppedCleanly = true;
      nextState.status = 'OFFLINE';
      nextState.online = 0;
      nextState.players = [];
      nextState.playit_state = 'Offline';
      nextState.tunnels = '0';
      nextState.bedrock_state = 'Offline';
      nextState.status_msg = 'Server stopped & synced to Drive. Tunnel closed.';
      nextState.status_col = '#f87171';
      appendLog(`[${ts}] [Server thread/INFO]: Saved the game`);
      appendLog(`[${ts}] [ColabBridge/INFO]: Final Drive sync complete. Shutting down tunnel.`);
      response = {
        msg: 'Stop & Sync triggered — Drive synced & Colab tunnel disconnected cleanly.',
        col: '#f87171',
      };
      break;
    }
    case 'playit': {
      nextState.playit_state = 'Connected';
      nextState.tunnels = '2';
      nextState.bedrock_state = 'NetherNet Online';
      appendLog(`[${ts}] [Playit/INFO]: Tunnel re-established: 2 active tunnels (25565, 19132)`);
      appendLog(
        `[${ts}] [Geyser-Fabric/INFO]: Registered with the external signaling service (NetherNet Online)`,
      );
      response = { msg: 'Playit tunnel reconnected', col: '#8b7eff' };
      break;
    }
    case 'toggle_ab': {
      nextState.auto_backup = !nextState.auto_backup;
      appendLog(
        `[${ts}] [AutoBackup/INFO]: Auto-backup ${nextState.auto_backup ? 'ENABLED' : 'PAUSED'}`,
      );
      response = {
        msg: `Auto-Backup ${nextState.auto_backup ? 'ON' : 'OFF'}`,
        col: '#34d399',
      };
      break;
    }
    case 'toggle_rev': {
      nextState.newest_top = !nextState.newest_top;
      response = {
        msg: nextState.newest_top ? 'Console order: Newest first' : 'Console order: Chronological',
        col: '#60a5fa',
      };
      break;
    }
    case 'cmd': {
      const clean = sanitizeCommand(rawCmd ?? '');
      if (!clean) {
        return { store, response: { msg: 'Empty command ignored', col: '#fbbf24' } };
      }
      appendLog(`[${ts}] [Panel/INFO]: > ${clean}`);
      const parts = clean.split(/\s+/);
      const root = parts[0].toLowerCase();

      if (root === 'list') {
        appendLog(
          `[${ts}] [Server thread/INFO]: There are ${nextState.players.length} of a max of ${nextState.max} players online: ${nextState.players.join(', ')}`,
        );
      } else if (root === 'tps') {
        appendLog(
          `[${ts}] [Server thread/INFO]: TPS from last 1m, 5m, 15m: ${nextState.tps}, 20.0, 19.9 (MSPT: ${nextState.mspt}ms)`,
        );
      } else if (root === 'save-all') {
        appendLog(`[${ts}] [Server thread/INFO]: Saved the game`);
      } else if (root === 'whitelist') {
        const sub = (parts[1] ?? '').toLowerCase();
        const target = parts[2];
        if (sub === 'list') {
          appendLog(
            `[${ts}] [Server thread/INFO]: There are ${wlJava.length} whitelisted Java player(s): ${wlJava.join(', ')}`,
          );
        } else if (sub === 'add' && target) {
          if (!wlJava.includes(target)) wlJava.push(target);
          appendLog(`[${ts}] [Server thread/INFO]: Added ${target} to the whitelist`);
        } else if (sub === 'remove' && target) {
          wlJava = wlJava.filter((p) => p !== target);
          appendLog(`[${ts}] [Server thread/INFO]: Removed ${target} from the whitelist`);
        } else if (sub === 'on') {
          appendLog(`[${ts}] [Server thread/INFO]: Whitelist is now turned on`);
        } else if (sub === 'off') {
          appendLog(`[${ts}] [Server thread/INFO]: Whitelist is now turned off`);
        }
      } else if (root === 'fwhitelist') {
        const sub = (parts[1] ?? '').toLowerCase();
        const target = parts[2];
        if (sub === 'add' && target) {
          if (!wlBedrock.includes(target)) wlBedrock.push(target);
          appendLog(`[${ts}] [Floodgate/INFO]: Added Bedrock player ${target} to Floodgate whitelist`);
        } else if (sub === 'remove' && target) {
          wlBedrock = wlBedrock.filter((p) => p !== target);
          appendLog(`[${ts}] [Floodgate/INFO]: Removed Bedrock player ${target} from Floodgate whitelist`);
        }
      } else if (root === 'kick' && parts[1]) {
        const target = parts[1];
        nextState.players = nextState.players.filter((p) => p !== target);
        nextState.online = nextState.players.length;
        appendLog(`[${ts}] [Server thread/INFO]: ${target} left the game`);
        appendLog(`[${ts}] [Server thread/INFO]: Kicked ${target}: Kicked by an operator`);
      } else if (root === 'ban' && parts[1]) {
        const target = parts[1];
        nextState.players = nextState.players.filter((p) => p !== target);
        nextState.online = nextState.players.length;
        appendLog(`[${ts}] [Server thread/INFO]: Banned ${target}: Banned by an operator`);
      } else if (root === 'op' && parts[1]) {
        appendLog(`[${ts}] [Server thread/INFO]: Made ${parts[1]} a server operator`);
      } else if (root === 'deop' && parts[1]) {
        appendLog(`[${ts}] [Server thread/INFO]: Made ${parts[1]} no longer a server operator`);
      } else if (root === 'gamemode' && parts[1] && parts[2]) {
        appendLog(`[${ts}] [Server thread/INFO]: Set ${parts[2]}'s game mode to ${parts[1]} Mode`);
      } else if (root === 'geyser') {
        const sub = (parts[1] ?? '').toLowerCase();
        if (sub === 'version') {
          appendLog(`[${ts}] [Geyser-Fabric/INFO]: GeyserMC v2.6.3-b742 (Java 26.3, Bedrock 1.21.80+)`);
        } else if (sub === 'reload') {
          appendLog(`[${ts}] [Geyser-Fabric/INFO]: Reloaded Geyser configuration and NetherNet link`);
        }
      } else if (root === 'floodgate' && (parts[1] ?? '').toLowerCase() === 'firewall') {
        appendLog(`[${ts}] [Floodgate/INFO]: Floodgate firewall active — Playit proxy verified`);
      } else {
        appendLog(`[${ts}] [Server thread/INFO]: Executed "${clean}"`);
      }

      response = { msg: `Sent: ${clean}`, col: '#60a5fa' };
      break;
    }
  }

  nextState.logs = computeLogCounts(lines);

  return {
    store: {
      ...store,
      state: nextState,
      snapshots: nextSnapshots,
      whitelistJava: wlJava,
      whitelistBedrock: wlBedrock,
      stoppedCleanly,
    },
    response,
  };
}

export function applyDemoSettings(
  store: DemoStore,
  nextSettings: ServerSettings,
  restart: boolean,
): { store: DemoStore; response: ActionResponse } {
  const ts = nowTimeStr();
  const idleLabelMap = {
    pause: 'Pause (60s)',
    always: 'Always Run',
    '40m': 'Empty Stop: 35m',
  };

  const nextLines = [
    ...store.state.logs.lines.slice(-398),
    restart
      ? `[${ts}] [ColabBridge/INFO]: Settings saved & synced to Google Drive; server restarted.`
      : `[${ts}] [Server thread/INFO]: Applied live game rules without restart.`,
  ];

  const nextState: ServerState = {
    ...store.state,
    auth: nextSettings.online_mode ? 'Official' : 'Cracked',
    max: nextSettings.max_players,
    idle_label: idleLabelMap[nextSettings.idle_mode],
    heap: `-Xms${nextSettings.min_ram}G -Xmx${nextSettings.max_ram}G`,
    last_sync: restart ? `${new Date().toISOString().slice(0, 10)} ${ts}` : store.state.last_sync,
    logs: computeLogCounts(nextLines),
  };

  return {
    store: {
      ...store,
      settings: nextSettings,
      state: nextState,
    },
    response: {
      msg: restart ? 'Settings saved & synced to Drive (server restarted)' : 'Game rules applied live',
      col: '#34d399',
    },
  };
}

export function restoreDemoSnapshot(
  store: DemoStore,
  snapshotName: string,
): { store: DemoStore; response: ActionResponse } {
  const ts = nowTimeStr();
  const nextLines = [
    ...store.state.logs.lines.slice(-396),
    `[${ts}] [DriveSync/INFO]: Stopping server for snapshot restore...`,
    `[${ts}] [DriveSync/INFO]: Saved emergency pre-restore backup`,
    `[${ts}] [DriveSync/INFO]: Extracted ${snapshotName} and synced Drive`,
    `[${ts}] [Server thread/INFO]: Done (4.210s)! Restored world online`,
  ];
  return {
    store: {
      ...store,
      state: {
        ...store.state,
        status: 'ONLINE',
        last_sync: `${new Date().toISOString().slice(0, 10)} ${ts}`,
        logs: computeLogCounts(nextLines),
      },
    },
    response: {
      msg: `Restored ${snapshotName} cleanly`,
      col: '#34d399',
    },
  };
}
