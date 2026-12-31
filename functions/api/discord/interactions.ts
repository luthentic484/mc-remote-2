import {
  matchKnownServerPlayer,
  normalizeMinecraftUsername,
  validateDiscordId,
  type MinecraftEdition,
} from '../../../src/utils/authValidation';
import { SERVER_ADDRESSES } from '../../../src/utils/serverAddresses';
import {
  DISCORD_ONLY_HASH,
  DISCORD_ONLY_SALT,
  isAdminDiscordId,
  jsonResponse,
  resolveNameChangePolicy,
} from '../../_lib/auth';
import {
  createAdminNotification,
  decideNameChangeRequest,
  isIgnLinked,
  listKnownPlayerNames,
  listPendingNameRequests,
  readBridgeConnection,
  readServerSummary,
  sendAdminWebhookNotification,
  upsertPendingNameRequest,
  type AccountRow,
} from '../../_lib/db';
import type { CloudflareEnv, PagesHandler } from '../../_lib/types';

const EPHEMERAL_FLAG = 64;
const COLOR_TEAL = 0x0f766e;
const COLOR_GREEN = 0x10b981;
const COLOR_AMBER = 0xf59e0b;
const COLOR_RED = 0xef4444;
const COLOR_SLATE = 0x475569;

const HEX_RE = /^[0-9a-fA-F]+$/;
const MAX_SIGNATURE_SKEW_SEC = 300; // 5 minutes replay guard

const ADMIN_ONLY_COMMANDS = new Set([
  'server',
  'console',
  'cmd',
  'say',
  'moderate',
  'ledger',
  'backups',
  'config',
  'mods',
  'chatarchive',
  'mcapprove',
]);

const LIVE_COMMAND_DESCRIPTIONS: Record<string, string> = {
  player: 'inventory & NBT inspection',
  map: '2D world map rendering',
  panel: 'live 4-tab server control hub',
  server: 'start, restart, stop, backup, or sync',
  console: 'live server console viewer',
  cmd: 'Minecraft console command execution',
  say: 'in-game chat broadcasts',
  moderate: 'whitelist, OP, kick, ban & pardon',
  ledger: 'Ledger grief & chest audit logs',
  backups: 'snapshot listing, downloads & restores',
  config: 'gamerules, schedules & alert toggles',
  mods: 'Fabric 26.3 mod management',
  chatarchive: 'permanent Discord chat archive channel',
};

export interface DiscordInteractionOption {
  name: string;
  type?: number;
  value?: string | number | boolean;
  focused?: boolean;
  options?: DiscordInteractionOption[];
}

export interface DiscordUser {
  id?: string;
  username?: string;
  global_name?: string | null;
}

export interface DiscordInteractionPayload {
  type: number;
  data?: {
    name?: string;
    custom_id?: string;
    options?: DiscordInteractionOption[];
  };
  member?: {
    user?: DiscordUser;
  };
  user?: DiscordUser;
}

function strictHexToBytes(hex: string, expectedBytes: number): Uint8Array | null {
  const clean = hex.trim();
  if (clean.length !== expectedBytes * 2 || !HEX_RE.test(clean)) return null;
  const out = new Uint8Array(expectedBytes);
  for (let i = 0; i < expectedBytes; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/** Verify Discord Ed25519 request signature using Web Crypto (works in Cloudflare Workers and Node 22+). */
export async function verifyDiscordSignature(input: {
  publicKeyHex: string;
  signatureHex: string;
  timestamp: string;
  rawBody: string;
  nowMs?: number;
  enforceTimestampSkew?: boolean;
}): Promise<boolean> {
  const pubBytes = strictHexToBytes(input.publicKeyHex, 32);
  const sigBytes = strictHexToBytes(input.signatureHex, 64);
  const ts = input.timestamp.trim();
  if (!pubBytes || !sigBytes || !/^\d{9,12}$/.test(ts)) return false;

  if (input.enforceTimestampSkew !== false) {
    const nowSec = Math.floor((input.nowMs ?? Date.now()) / 1000);
    const tsSec = Number(ts);
    if (!Number.isFinite(tsSec) || Math.abs(nowSec - tsSec) > MAX_SIGNATURE_SKEW_SEC) {
      return false;
    }
  }

  try {
    const key = await crypto.subtle.importKey(
      'raw',
      pubBytes.buffer as ArrayBuffer,
      { name: 'Ed25519' },
      false,
      ['verify'],
    );
    const payloadBytes = new TextEncoder().encode(`${ts}${input.rawBody}`);
    return await crypto.subtle.verify(
      { name: 'Ed25519' },
      key,
      sigBytes.buffer as ArrayBuffer,
      payloadBytes.buffer as ArrayBuffer,
    );
  } catch {
    return false;
  }
}

function getCallerUser(payload: DiscordInteractionPayload): {
  id: string;
  displayName: string;
} {
  const user = payload.member?.user ?? payload.user;
  const id = typeof user?.id === 'string' ? user.id.trim() : '';
  const displayName = (user?.global_name || user?.username || id || 'Player').slice(0, 80);
  return { id, displayName };
}

function getOptionValue(
  options: DiscordInteractionOption[] | undefined,
  name: string,
): string | number | boolean | undefined {
  if (!Array.isArray(options)) return undefined;
  const found = options.find((opt) => opt.name === name);
  return found?.value;
}

function getFocusedOption(
  options: DiscordInteractionOption[] | undefined,
): DiscordInteractionOption | undefined {
  if (!Array.isArray(options)) return undefined;
  return options.find((opt) => opt.focused);
}

function embedReply(
  embed: {
    title: string;
    description?: string;
    color?: number;
    fields?: Array<{ name: string; value: string; inline?: boolean }>;
    footer?: { text: string };
  },
  ephemeral = false,
) {
  return {
    type: 4,
    data: {
      embeds: [
        {
          title: embed.title.slice(0, 256),
          description: embed.description?.slice(0, 4000),
          color: embed.color ?? COLOR_TEAL,
          fields: embed.fields?.slice(0, 25),
          footer: embed.footer ?? { text: 'MC 26.3 SMP · 24/7 Cloudflare Responder' },
          timestamp: new Date().toISOString(),
        },
      ],
      ...(ephemeral ? { flags: EPHEMERAL_FLAG } : {}),
    },
  };
}

function formatServerStatusBadge(status: string | undefined, isRecent: boolean): {
  label: string;
  color: number;
} {
  if (status === 'ONLINE' && isRecent) return { label: 'ONLINE', color: COLOR_GREEN };
  if (status === 'BOOTING' && isRecent) return { label: 'BOOTING', color: COLOR_AMBER };
  return { label: 'OFFLINE', color: COLOR_SLATE };
}

function isTimestampRecent(iso: string | null | undefined, maxAgeMs = 15 * 60 * 1000): boolean {
  if (!iso) return false;
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed) || parsed <= 0) return false;
  return Date.now() - parsed <= maxAgeMs;
}

export function buildOfflineFallbackEmbed(input: {
  commandName: string;
  panelUrl: string;
  bridgeOnline: boolean;
}) {
  const cmdLabel = input.commandName.replace(/[^a-z0-9_-]/gi, '').slice(0, 32) || 'command';
  const featureDesc = LIVE_COMMAND_DESCRIPTIONS[cmdLabel] || 'live Minecraft server controls';

  if (input.bridgeOnline) {
    return embedReply(
      {
        title: `/${cmdLabel} needs the Web Panel right now`,
        description:
          `The server appears to be running, but **/${cmdLabel}** (${featureDesc}) executes inside the Colab bot/bridge.\n\n` +
          `Open the web panel to run it immediately: ${input.panelUrl}`,
        color: COLOR_AMBER,
        fields: [
          {
            name: 'Works 24/7 here',
            value: '`/status` · `/players` · `/links` · `/mcname` · `/help`',
            inline: false,
          },
        ],
      },
      true,
    );
  }

  return embedReply(
    {
      title: 'Server Instance Offline',
      description:
        `The Google Colab server instance is currently offline or sleeping, so **/${cmdLabel}** (${featureDesc}) cannot run right now.\n\n` +
        `Start the launcher notebook in Google Colab to bring Minecraft and live bot commands back online.`,
      color: COLOR_SLATE,
      fields: [
        {
          name: 'Join Addresses (once online)',
          value:
            `**Java:** \`${SERVER_ADDRESSES.javaHost}\`\n` +
            `**Bedrock:** \`${SERVER_ADDRESSES.bedrockAddress}\`\n` +
            `**Fallback IP:** \`${SERVER_ADDRESSES.bedrockFallbackAddress}\``,
          inline: false,
        },
        {
          name: 'Web Panel & 24/7 Commands',
          value: `${input.panelUrl}\n\`/status\` · \`/players\` · \`/links\` · \`/mcname\` · \`/help\``,
          inline: false,
        },
      ],
    },
    true,
  );
}

/**
 * Core pure dispatcher for all Discord HTTP interactions (PING, slash commands,
 * autocomplete, and stale buttons/modals). Always resolves quickly so Discord never
 * displays "The application did not respond".
 */
export async function handleDiscordInteraction(
  payload: DiscordInteractionPayload,
  env: CloudflareEnv,
  requestOrigin: string,
  waitUntil?: (promise: Promise<unknown>) => void,
): Promise<Record<string, unknown>> {
  // Type 1: Discord endpoint verification handshake
  if (payload.type === 1) {
    return { type: 1 };
  }

  const panelUrl = (env.APP_URL || '').trim().replace(/\/+$/, '') || requestOrigin;

  // Type 4: Autocomplete — respond immediately with matching known_players or empty choices
  if (payload.type === 4) {
    const focused = getFocusedOption(payload.data?.options);
    if (focused?.name === 'player' && env.DB) {
      try {
        const query = String(focused.value || '').trim().toLowerCase();
        const names = await listKnownPlayerNames(env.DB);
        const matches = names
          .filter((name) => !query || name.toLowerCase().includes(query))
          .slice(0, 25)
          .map((name) => ({ name: name.slice(0, 100), value: name.slice(0, 100) }));
        return { type: 8, data: { choices: matches } };
      } catch {
        return { type: 8, data: { choices: [] } };
      }
    }
    return { type: 8, data: { choices: [] } };
  }

  // Type 3 (button/select) & Type 5 (modal submit) from older Colab messages
  if (payload.type === 3 || payload.type === 5) {
    return embedReply(
      {
        title: 'Server Instance Offline',
        description:
          'This interactive button/menu came from a previous live bot session and the Google Colab server instance is not responding directly here.\n\n' +
          `Check \`/status\` or open ${panelUrl} to view the latest snapshot and bridge status.`,
        color: COLOR_SLATE,
      },
      true,
    );
  }

  if (payload.type !== 2) {
    return embedReply(
      {
        title: 'Unsupported Interaction',
        description: 'This Discord interaction type is not supported yet. Try `/help`.',
        color: COLOR_SLATE,
      },
      true,
    );
  }

  const cmdName = String(payload.data?.name || '').trim().toLowerCase();
  const options = payload.data?.options;
  const caller = getCallerUser(payload);
  const callerIsAdmin = isAdminDiscordId(caller.id, env);

  // Admin permission check upfront for privileged commands
  if (ADMIN_ONLY_COMMANDS.has(cmdName) && !callerIsAdmin) {
    // Also allow D1 accounts explicitly promoted to role='admin'
    let promotedAdmin = false;
    if (env.DB && caller.id) {
      try {
        const row = await env.DB
          .prepare('SELECT role FROM accounts WHERE discord_id = ? LIMIT 1')
          .bind(caller.id)
          .first<{ role: string }>();
        promotedAdmin = row?.role === 'admin';
      } catch {
        promotedAdmin = false;
      }
    }
    if (!promotedAdmin) {
      return embedReply(
        {
          title: 'Admin Only',
          description: `Only configured server admins can use **/${cmdName}**.`,
          color: COLOR_RED,
        },
        true,
      );
    }
  }

  // Read cached summary/bridge state from D1 quickly
  let summary = null as Awaited<ReturnType<typeof readServerSummary>> | null;
  let bridge = null as Awaited<ReturnType<typeof readBridgeConnection>> | null;
  let knownCount = 0;
  if (env.DB) {
    try {
      const [sumRes, bridgeRes, knownRes] = await Promise.all([
        readServerSummary(env.DB),
        readBridgeConnection(env.DB),
        env.DB.prepare('SELECT COUNT(*) AS cnt FROM known_players').first<{ cnt: number }>(),
      ]);
      summary = sumRes;
      bridge = bridgeRes;
      knownCount = Number(knownRes?.cnt ?? 0);
    } catch {
      // Keep fail-safe defaults if D1 has a transient error
    }
  }

  const recentUpdate = isTimestampRecent(summary?.updatedAt) || isTimestampRecent(bridge?.updatedAt);
  const bridgeOnline = Boolean(summary?.status === 'ONLINE' && recentUpdate);

  // 1. /links — always available 24/7
  if (cmdName === 'links') {
    return embedReply({
      title: 'MC 26.3 SMP — Join Addresses & Links',
      description: 'Connect from Java Edition or Bedrock/PE crossplay once the server is online.',
      color: COLOR_TEAL,
      fields: [
        { name: 'Java Edition', value: `\`${SERVER_ADDRESSES.javaHost}\``, inline: true },
        { name: 'Bedrock / PE', value: `\`${SERVER_ADDRESSES.bedrockAddress}\``, inline: true },
        { name: 'Bedrock Fallback IP', value: `\`${SERVER_ADDRESSES.bedrockFallbackAddress}\``, inline: false },
        { name: 'Web Panel (24/7)', value: panelUrl, inline: false },
      ],
    });
  }

  // 2. /help — always available 24/7
  if (cmdName === 'help') {
    return embedReply({
      title: 'MC 26.3 SMP — Bot Commands',
      description:
        'This bot now runs **24/7 on Cloudflare** so commands always respond instead of timing out.',
      color: COLOR_TEAL,
      fields: [
        {
          name: 'Always Online (24/7)',
          value:
            '`/status` — Last synced players, TPS & join IPs\n' +
            '`/players` — Roster & online player snapshot\n' +
            '`/links` — Java/Bedrock addresses & web panel\n' +
            '`/mcname` — Link or request a Minecraft name change\n' +
            '`/mcapprove` — *(Admin)* Review pending name requests\n' +
            '`/help` — Show this guide',
          inline: false,
        },
        {
          name: 'Requires Colab Server Online',
          value:
            '`/player` · `/map` · `/panel`\n' +
            '*(Admin)* `/server` · `/console` · `/cmd` · `/say` · `/moderate` · `/ledger` · `/backups` · `/config` · `/mods` · `/chatarchive`',
          inline: false,
        },
      ],
    });
  }

  // 3. /status — always available 24/7 from D1 summary
  if (cmdName === 'status') {
    const badge = formatServerStatusBadge(summary?.status, recentUpdate);
    const onlineText = summary
      ? `${summary.online}/${summary.max}${summary.players.length ? ` (${summary.players.join(', ')})` : ''}`
      : '0/20';
    const tpsText =
      bridgeOnline && typeof summary?.tps === 'number' ? `${summary.tps.toFixed(1)} TPS` : '—';
    const updatedLine = summary?.updatedAt && Date.parse(summary.updatedAt) > 0
      ? `<t:${Math.floor(Date.parse(summary.updatedAt) / 1000)}:R>`
      : 'Never synced';

    return embedReply({
      title: `MC 26.3 SMP — ${badge.label}`,
      description:
        badge.label === 'OFFLINE'
          ? 'The Google Colab server instance is currently offline or sleeping. Start the Colab notebook to bring live play and controls back online.'
          : summary?.motd || 'Crossplay Survival SMP for Java & Bedrock friends.',
      color: badge.color,
      fields: [
        { name: 'Players', value: onlineText, inline: true },
        { name: 'TPS', value: tpsText, inline: true },
        { name: 'Last Sync', value: updatedLine, inline: true },
        {
          name: 'Join IPs',
          value:
            `Java: \`${SERVER_ADDRESSES.javaHost}\`\n` +
            `Bedrock: \`${SERVER_ADDRESSES.bedrockAddress}\`\n` +
            `Web Panel: ${panelUrl}`,
          inline: false,
        },
      ],
    });
  }

  // 4. /players — 24/7 snapshot from D1
  if (cmdName === 'players') {
    const onlineList = summary?.players ?? [];
    const header = bridgeOnline
      ? `Currently online (**${onlineList.length}**): ${onlineList.length ? onlineList.map((p) => `\`${p}\``).join(', ') : 'Nobody online right now'}`
      : 'The Colab server instance is currently **offline** (live whitelist, ops, and bans require Colab online).';
    return embedReply({
      title: 'MC 26.3 SMP — Players Snapshot',
      description: header,
      color: bridgeOnline ? COLOR_GREEN : COLOR_SLATE,
      fields: [
        { name: 'Known Joined Players', value: String(knownCount), inline: true },
        { name: 'Server State', value: bridgeOnline ? 'ONLINE' : 'OFFLINE', inline: true },
        { name: 'Full Roster & Stats', value: panelUrl, inline: false },
      ],
    });
  }

  // 5. /mcname — full 24/7 D1 support
  if (cmdName === 'mcname') {
    if (!env.DB) {
      return embedReply(
        {
          title: 'Database Unavailable',
          description: 'Cloudflare D1 is not bound to this Worker yet, so `/mcname` cannot save changes.',
          color: COLOR_RED,
        },
        true,
      );
    }
    const idCheck = validateDiscordId(caller.id);
    if (!idCheck.ok) {
      return embedReply({ title: 'Invalid Account', description: idCheck.error, color: COLOR_RED }, true);
    }
    const rawEdition = String(getOptionValue(options, 'edition') || 'java').toLowerCase();
    const edition: MinecraftEdition = rawEdition === 'bedrock' ? 'bedrock' : 'java';
    const rawName = String(getOptionValue(options, 'username') || '');
    const reason = String(getOptionValue(options, 'reason') || '').trim().slice(0, 200);
    const norm = normalizeMinecraftUsername(rawName, edition);
    if (!norm.ok) {
      return embedReply({ title: 'Invalid Username', description: norm.error, color: COLOR_RED }, true);
    }

    try {
      const db = env.DB;
      const existing = await db
        .prepare('SELECT * FROM accounts WHERE discord_id = ? LIMIT 1')
        .bind(idCheck.id)
        .first<AccountRow>();
      const [taken, knownPlayers] = await Promise.all([
        db
          .prepare('SELECT id FROM accounts WHERE lookup_key = ? AND discord_id != ? LIMIT 1')
          .bind(norm.value.lookupKey, idCheck.id)
          .first<{ id: string }>(),
        listKnownPlayerNames(db),
      ]);
      if (taken) {
        return embedReply(
          {
            title: 'Username Already Linked',
            description: `\`${norm.value.inputName}\` is already linked to another Discord account.`,
            color: COLOR_AMBER,
          },
          true,
        );
      }

      const isAdmin = existing ? existing.role === 'admin' || callerIsAdmin : callerIsAdmin;
      const matchedServerName = knownPlayers.length
        ? matchKnownServerPlayer(norm.value, knownPlayers)
        : null;
      if (!isAdmin && knownPlayers.length > 0 && !matchedServerName) {
        return embedReply(
          {
            title: 'Player Not Found on Server',
            description: `No ${edition === 'bedrock' ? 'Bedrock' : 'Java'} player matching \`${norm.value.serverName}\` has joined the server yet. Hop in once first!`,
            color: COLOR_AMBER,
          },
          true,
        );
      }

      const wasLinked = existing ? isIgnLinked(existing) : false;
      const oldName = existing && wasLinked ? existing.in_game_name : '';
      const newServerMatch = matchedServerName ?? norm.value.serverName;

      if (existing && wasLinked && oldName === norm.value.inputName && existing.edition === edition) {
        return embedReply(
          {
            title: 'Already Linked',
            description: `Your account is already linked to \`${oldName}\` (${edition.toUpperCase()}).`,
            color: COLOR_TEAL,
          },
          true,
        );
      }

      const policy = resolveNameChangePolicy({ isAdmin, isLinked: Boolean(existing && wasLinked) });
      if (existing && policy === 'require_approval') {
        const req = await upsertPendingNameRequest(db, {
          account: { ...existing, discord_username: caller.displayName },
          newEdition: edition,
          newName: norm.value.inputName,
          lookupKey: norm.value.lookupKey,
          serverMatchName: newServerMatch,
          source: 'discord_bot',
          reason,
        });
        await createAdminNotification(db, {
          kind: 'change_requested',
          actorDiscordId: idCheck.id,
          actorDiscordName: caller.displayName,
          oldValue: oldName,
          newValue: norm.value.inputName,
          source: 'discord_bot',
          message: `${caller.displayName} requested a name change via Discord: "${oldName}" → "${norm.value.inputName}".`,
        });
        const hook = sendAdminWebhookNotification(
          env,
          'Username Change Request (Discord)',
          `**Player:** ${caller.displayName} (\`${idCheck.id}\`)\n**Change:** \`${oldName}\` → \`${norm.value.inputName}\` (${edition.toUpperCase()})\n**ID:** \`${req.id.slice(0, 8)}\``,
          COLOR_AMBER,
        );
        if (waitUntil) waitUntil(hook);
        return embedReply(
          {
            title: 'Change Request Submitted',
            description: `Request \`${req.id.slice(0, 8)}\` sent to admins for approval: \`${oldName}\` → \`${norm.value.inputName}\` (${edition.toUpperCase()}).`,
            color: COLOR_AMBER,
          },
          true,
        );
      }

      const nowIso = new Date().toISOString();
      if (existing) {
        await db
          .prepare(
            'UPDATE accounts SET edition = ?, in_game_name = ?, server_match_name = ?, lookup_key = ?, discord_username = ? WHERE id = ?',
          )
          .bind(edition, norm.value.inputName, newServerMatch, norm.value.lookupKey, caller.displayName, existing.id)
          .run();
      } else {
        await db
          .prepare(
            `INSERT INTO accounts
             (id, edition, in_game_name, server_match_name, lookup_key, discord_id, discord_username, discord_avatar, role, password_salt, password_hash, created_at, last_login_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?)`,
          )
          .bind(
            crypto.randomUUID(),
            edition,
            norm.value.inputName,
            newServerMatch,
            norm.value.lookupKey,
            idCheck.id,
            caller.displayName,
            isAdmin ? 'admin' : 'member',
            DISCORD_ONLY_SALT,
            DISCORD_ONLY_HASH,
            nowIso,
            nowIso,
          )
          .run();
      }

      await createAdminNotification(db, {
        kind: wasLinked ? 'username_change' : 'ign_linked',
        actorDiscordId: idCheck.id,
        actorDiscordName: caller.displayName,
        oldValue: oldName,
        newValue: norm.value.inputName,
        source: 'discord_bot',
        message: wasLinked
          ? `${caller.displayName} updated their Minecraft name via Discord: "${oldName}" → "${norm.value.inputName}".`
          : `${caller.displayName} linked their Minecraft name via Discord: "${norm.value.inputName}".`,
      });
      return embedReply(
        {
          title: wasLinked ? 'Minecraft Name Updated' : 'Minecraft Name Linked',
          description: `Saved as \`${norm.value.inputName}\` (${edition.toUpperCase()}).`,
          color: COLOR_GREEN,
        },
        true,
      );
    } catch {
      return embedReply(
        {
          title: 'Could Not Save Name',
          description: 'Something went wrong while updating your account. Please try again or use the web panel.',
          color: COLOR_RED,
        },
        true,
      );
    }
  }

  // 6. /mcapprove — full 24/7 admin D1 support
  if (cmdName === 'mcapprove') {
    if (!env.DB) {
      return embedReply(
        { title: 'Database Unavailable', description: 'Cloudflare D1 is not bound to this Worker.', color: COLOR_RED },
        true,
      );
    }
    const action = String(getOptionValue(options, 'action') || 'list').toLowerCase();
    try {
      const db = env.DB;
      if (action === 'list') {
        const pending = await listPendingNameRequests(db, 10);
        if (pending.length === 0) {
          return embedReply({ title: 'Pending Name Requests', description: 'No pending requests right now.', color: COLOR_TEAL }, true);
        }
        return embedReply(
          {
            title: `Pending Name Requests (${pending.length})`,
            description: pending
              .map(
                (r) =>
                  `• \`${r.id.slice(0, 8)}\` — **${r.discordName}**: \`${r.oldName}\` → \`${r.newName}\` (${r.newEdition.toUpperCase()})`,
              )
              .join('\n'),
            color: COLOR_AMBER,
          },
          true,
        );
      }
      if (action !== 'approve' && action !== 'reject') {
        return embedReply(
          { title: 'Invalid Action', description: 'Use `list`, `approve`, or `reject`.', color: COLOR_RED },
          true,
        );
      }
      let requestId = String(getOptionValue(options, 'request_id') || getOptionValue(options, 'id') || '').trim();
      if (!requestId) {
        return embedReply({ title: 'Missing Request ID', description: 'Provide the request ID from `/mcapprove list`.', color: COLOR_RED }, true);
      }
      if (requestId.length < 36) {
        const pending = await listPendingNameRequests(db, 50);
        const matches = pending.filter((r) => r.id.toLowerCase().startsWith(requestId.toLowerCase()));
        if (matches.length !== 1) {
          return embedReply(
            {
              title: matches.length === 0 ? 'Request Not Found' : 'Ambiguous ID',
              description:
                matches.length === 0
                  ? `No pending request starts with \`${requestId}\`.`
                  : `Multiple pending requests match \`${requestId}\`. Use more characters.`,
              color: COLOR_AMBER,
            },
            true,
          );
        }
        requestId = matches[0].id;
      }
      const res = await decideNameChangeRequest(db, {
        requestId,
        decision: action,
        reviewerDiscordId: caller.id,
        reviewerName: caller.displayName,
        reviewerNote: String(getOptionValue(options, 'note') || '').trim() || undefined,
      });
      if (!res.ok) {
        return embedReply({ title: 'Action Failed', description: res.error, color: COLOR_RED }, true);
      }
      const req = res.request;
      return embedReply(
        {
          title: action === 'approve' ? 'Request Approved' : 'Request Rejected',
          description: `**${req.discordName}**: \`${req.oldName}\` → \`${req.newName}\` (${req.newEdition.toUpperCase()})`,
          color: action === 'approve' ? COLOR_GREEN : COLOR_RED,
        },
        true,
      );
    } catch {
      return embedReply(
        { title: 'Error', description: 'Unable to process that approval right now. Please try again.', color: COLOR_RED },
        true,
      );
    }
  }

  // 7. Fail-safe reply for ALL live-server commands (and any future/unknown command)
  return buildOfflineFallbackEmbed({
    commandName: cmdName,
    panelUrl,
    bridgeOnline,
  });
}

export const onRequestPost: PagesHandler = async ({ request, env, waitUntil }) => {
  const publicKey = (env.DISCORD_PUBLIC_KEY || '').trim();
  if (!publicKey) {
    return jsonResponse(
      { error: 'DISCORD_PUBLIC_KEY is not configured on Cloudflare Worker yet.' },
      503,
    );
  }

  const signature = request.headers.get('X-Signature-Ed25519') || '';
  const timestamp = request.headers.get('X-Signature-Timestamp') || '';
  const rawBody = await request.text();

  const valid = await verifyDiscordSignature({
    publicKeyHex: publicKey,
    signatureHex: signature,
    timestamp,
    rawBody,
  });
  if (!valid) {
    return new Response('Invalid request signature', {
      status: 401,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  let payload: DiscordInteractionPayload;
  try {
    payload = JSON.parse(rawBody) as DiscordInteractionPayload;
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload.' }, 400);
  }

  const reply = await handleDiscordInteraction(payload, env, new URL(request.url).origin, waitUntil);
  return jsonResponse(reply, 200);
};
