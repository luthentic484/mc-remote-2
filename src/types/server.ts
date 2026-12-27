export type ServerStatus = 'ONLINE' | 'BOOTING' | 'OFFLINE';

export type ModChannel = 'RELEASE' | 'BETA' | 'ALPHA' | 'CUSTOM';

export interface ModInfo {
  name: string;
  file: string;
  channel: ModChannel | string;
  mb: number;
  enabled?: boolean;
}

export interface LogSummary {
  lines: string[];
  total: number;
  err: number;
  warn: number;
  info: number;
}

export interface ServerHist {
  tps: number[];
  cpu: number[];
  ram: number[];
}

export interface ServerState {
  status: ServerStatus;
  online: number;
  max: number;
  players: string[];
  ping_ms: number | null;
  auth: 'Cracked' | 'Official';
  port: number;
  bedrock_port: number;
  tps: number | null;
  mspt: number | null;
  cpu: number | null;
  load1: number;
  load5: number;
  cpus: number;
  vm_used: number;
  vm_total: number;
  vm_pct: number;
  java_rss: string;
  heap: string;
  uptime: string;
  ssd_free: number;
  world_mb: number;
  snap_cnt: number;
  snap_mb: number;
  max_snaps: number;
  snap_latest: string;
  last_sync: string;
  fast_backup_min?: number;
  hourly_backup_min?: number;
  next_fast_bk?: string;
  next_hourly_bk?: string;
  fast_bk_latest?: string;
  hourly_bk_latest?: string;
  next_bk: string;
  rem_stop: string;
  idle_label: string;
  playit_state: 'Connected' | 'Reconnecting' | 'Starting' | 'Offline' | string;
  tunnels: string;
  bedrock_state:
    | 'NetherNet Online'
    | 'Booting...'
    | 'No NXS Link'
    | 'Offline'
    | 'Not Installed'
    | string;
  transport: string;
  mods_cnt: number;
  mods: ModInfo[];
  hist: ServerHist;
  auto_backup: boolean;
  newest_top: boolean;
  status_msg: string;
  status_col: string;
  api_version?: number;
  role?: 'admin' | 'viewer';
  viewer_url?: string;
  logs: LogSummary;
}

export type ActionName =
  | 'cmd'
  | 'start'
  | 'restart'
  | 'stop'
  | 'save_flush'
  | 'backup'
  | 'backup_hourly'
  | 'stop_sync'
  | 'playit'
  | 'toggle_ab'
  | 'toggle_rev'
  | 'discord_test'
  | 'chat_archive_test'
  | 'spark_report'
  | 'ledger_rollback';

export interface ActionResponse {
  msg: string;
  col: string;
}

export type IdleMode = 'pause' | 'always' | '40m';

export interface ServerSettings {
  online_mode: boolean;
  idle_mode: IdleMode;
  gamemode: 'survival' | 'creative' | 'adventure' | 'spectator';
  difficulty: 'peaceful' | 'easy' | 'normal' | 'hard';
  max_players: number;
  view_distance: number;
  sim_distance: number;
  sleep_pct: number;
  min_ram: number;
  max_ram: number;
  motd: string;
  allow_flight: boolean;
  whitelist: boolean;
  pvp: boolean;
  keep_inventory: boolean;
  nether: boolean;
  monsters: boolean;
  cmd_blocks: boolean;
  mob_griefing: boolean;
  discord_configured?: boolean;
  discord_source?: 'secret' | 'form' | 'none';
  discord_notify_join_leave?: boolean;
  discord_notify_backups?: boolean;
  discord_notify_lifecycle?: boolean;
  chat_archive_enabled?: boolean;
  chat_archive_channel_id?: string;
  chat_archive_webhook_url?: string;
  chat_archive_webhook_configured?: boolean;
  chat_archive_webhook_masked?: string;
  chat_archive_include_presence?: boolean;
  fast_backup_min?: number;
  hourly_backup_min?: number;
}

export interface SnapshotInfo {
  name: string;
  time: string;
  size_mb: number;
  tier?: 'fast' | 'hourly' | 'pre_restore' | 'legacy' | string;
  tier_label?: string;
}

export interface SnapshotsResponse {
  snapshots: SnapshotInfo[];
}

export interface SnapshotDownloadCheck {
  ok: boolean;
  name: string;
  size_bytes: number;
}

export type TabId = 'home' | 'console' | 'health' | 'map' | 'players' | 'server' | 'backups';

export type ServerSubTabId =
  | 'mods'
  | 'network'
  | 'world'
  | 'runtime'
  | 'schedules'
  | 'discord';

export type ConnectionMode = 'real' | 'demo';

export interface ActiveConnection {
  mode: ConnectionMode;
  apiUrl: string;
  token: string;
  gistId?: string;
}

export interface SavedBridgeMeta {
  /** Remembered GitHub Secret Gist ID (stores AES-GCM ciphertext only; zero raw secrets). */
  gistId: string;
  /** Optional non-secret Cloudflare host label shown as a hint (never stores bearer tokens). */
  lastHostLabel?: string;
  webAuthnEnabled?: boolean;
  webAuthnCredentialId?: string;
  wrappedPin?: string;
}

export interface AuthCheckResponse {
  ok: boolean;
  role: 'admin' | 'viewer';
  pin_required: boolean;
  api_version?: number;
  status?: string;
  host?: string;
  legacyFallback?: boolean;
}

export interface AuthVerifyResponse {
  ok: boolean;
  role?: 'admin' | 'viewer';
  pin_required?: boolean;
  msg?: string;
  attempts_left?: number;
  retry_after?: number;
}

export interface PendingHashChallenge {
  apiUrl: string;
  token: string;
  role: 'admin' | 'viewer';
  pinRequired: boolean;
  hostLabel: string;
  serverStatus?: string;
  legacyBackend?: boolean;
}

export interface PlayerSummary {
  uuid: string;
  name: string;
  bedrock: boolean;
  online: boolean;
  op_level?: number | null;
  whitelisted: boolean;
  banned: boolean;
  last_seen: string;
  playtime_sec: number;
  deaths: number;
  mob_kills: number;
  blocks_mined: number;
  has_data: boolean;
}

export interface WhitelistEntry {
  uuid: string;
  name: string;
}

export interface OpEntry {
  uuid: string;
  name: string;
  level: number;
  bypassesPlayerLimit: boolean;
}

export interface BanEntry {
  uuid: string;
  name: string;
  created: string;
  source: string;
  expires: string;
  reason: string;
}

export interface PlayersOverviewResponse {
  known: PlayerSummary[];
  whitelist: WhitelistEntry[];
  ops: OpEntry[];
  banned: BanEntry[];
  whitelist_enabled: boolean;
}

export interface PlayerItem {
  slot: number;
  id: string;
  name: string;
  custom_name?: boolean;
  count: number;
  enchantments?: string[];
  damage?: number;
  max_damage?: number;
  contents?: PlayerItem[];
}

export interface PlayerArmor {
  helmet: PlayerItem | null;
  chestplate: PlayerItem | null;
  leggings: PlayerItem | null;
  boots: PlayerItem | null;
  offhand: PlayerItem | null;
}

export interface PlayerStatEntry {
  id: string;
  count: number;
}

export interface PlayerStatsData {
  playtime_sec: number;
  deaths: number;
  mob_kills: number;
  player_kills: number;
  blocks_mined: number;
  walk_blocks: number;
  elytra_blocks: number;
  jumps: number;
  damage_dealt: number;
  damage_taken: number;
  time_since_death_sec: number;
  top_mined: PlayerStatEntry[];
  top_killed: PlayerStatEntry[];
}

export interface AdvancementProgressEntry {
  done: boolean;
  criteria_done: number;
  completed_at?: string;
}

export interface PlayerAdvancementsData {
  completed: number;
  total: number;
  recent: string[];
  entries?: Record<string, AdvancementProgressEntry>;
}

export interface PlayerDetailResponse {
  uuid: string;
  name: string;
  bedrock: boolean;
  online: boolean;
  whitelisted: boolean;
  op_level: number;
  banned: boolean;
  ban_reason?: string | null;
  last_seen: string;
  has_nbt: boolean;
  nbt_error?: string | null;
  gamemode?: string | null;
  health?: number | null;
  food?: number | null;
  xp_level?: number | null;
  xp_progress?: number | null;
  dimension?: string | null;
  pos?: [number, number, number] | null;
  inventory: PlayerItem[];
  armor: PlayerArmor;
  ender_chest: PlayerItem[];
  stats: PlayerStatsData;
  advancements: PlayerAdvancementsData;
}

export interface MapPinCoord {
  dimension: string;
  x: number;
  y: number;
  z: number;
}

export interface TrailPoint {
  t: number;
  dim: string;
  x: number;
  y: number;
  z: number;
}

export type MapSource = 'live' | 'backup';

export interface LatestBackupMeta {
  name: string;
  time: string;
  size_mb: number;
}

export interface RadarPlayer {
  uuid: string;
  name: string;
  bedrock: boolean;
  online: boolean;
  dimension: string;
  x: number;
  y: number;
  z: number;
  health?: number | null;
  last_seen?: string;
  death_pos?: MapPinCoord | null;
  spawn_pos?: MapPinCoord | null;
}

export interface Waypoint {
  name: string;
  dimension: string;
  x: number;
  y: number;
  z: number;
  color?: string;
}

export interface RadarResponse {
  seed?: string;
  players: RadarPlayer[];
  waypoints: Waypoint[];
  regions?: Record<string, [number, number][]>;
  region_revs?: Record<string, Record<string, number>>;
  trails?: Record<string, TrailPoint[]>;
  active_source?: 'live' | 'drive' | 'backup' | string;
  source_label?: string;
  latest_backup?: LatestBackupMeta | null;
  has_live_world?: boolean;
  last_sync?: string;
}

export interface MapBlockInfo {
  found: boolean;
  x: number;
  y: number | null;
  z: number;
  block_id: string;
  block_name: string;
  biome: string;
  water_depth: number;
  color: string;
  chunk: [number, number];
  region: [number, number];
}

export interface LedgerEvent {
  id: number;
  time: string;
  action: string;
  player: string;
  is_player?: boolean;
  world: string;
  x: number;
  y: number;
  z: number;
  object: string;
  old_object: string;
  rolled_back: boolean;
}

export interface LedgerResponse {
  available: boolean;
  db_path: string;
  events: LedgerEvent[];
  note?: string;
}

export interface ModSearchHit {
  project_id: string;
  slug: string;
  title: string;
  description: string;
  downloads: number;
  icon_url: string;
  installed: boolean;
}

export interface ModSearchResponse {
  results: ModSearchHit[];
}

export interface ScheduleConfig {
  auto_restart_hours: number;
  stop_warning_min: number;
  weather_clear_min: number;
  announce_min: number;
  announce_text: string;
}

export interface SparkReport {
  tps_5s: number | null;
  tps_10s: number | null;
  tps_1m: number | null;
  tps_5m: number | null;
  tps_15m: number | null;
  mspt_min: number | null;
  mspt_med: number | null;
  mspt_p95: number | null;
  mspt_max: number | null;
  cpu_process: number | null;
  cpu_system: number | null;
  memory_summary: string | null;
  lines: string[];
  spark_installed: boolean;
  server_online: boolean;
}

export interface AuthUserProfile {
  id: string;
  edition: 'java' | 'bedrock';
  inGameName: string;
  serverMatchName: string;
  discordId: string;
  role: 'admin' | 'member';
  createdAt: string;
  lastLoginAt: string;
  ignLinked?: boolean;
  authProvider?: 'local' | 'discord';
  discordUsername?: string;
  discordAvatarUrl?: string | null;
}

export interface AdminNotification {
  id: string;
  kind: 'username_change' | 'ign_linked' | 'change_requested' | 'change_approved' | 'change_rejected' | string;
  actorDiscordId: string;
  actorDiscordName: string;
  oldValue: string;
  newValue: string;
  source: 'web' | 'discord_bot' | string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface UsernameChangeRequest {
  id: string;
  accountId: string;
  discordId: string;
  discordName: string;
  oldEdition: 'java' | 'bedrock';
  oldName: string;
  newEdition: 'java' | 'bedrock';
  newName: string;
  source: 'web' | 'discord_bot' | string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | string;
  reason?: string;
  reviewerNote?: string;
  reviewedBy?: string;
  createdAt: string;
  reviewedAt?: string | null;
}

export interface PublicServerSummary {
  status: 'ONLINE' | 'BOOTING' | 'OFFLINE';
  online: number;
  max: number;
  players: string[];
  tps: number | null;
  version: string;
  motd: string;
  updatedAt: string;
}

export interface PublicServerInfoResponse {
  server: PublicServerSummary;
  knownPlayersCount: number;
  accountsCount: number;
  bridgeLinked: boolean;
  bridgeUpdatedAt?: string | null;
  ledgerWindowMinutes: number;
}

export interface BackupInspectionBundle {
  snapshot: SnapshotInfo;
  players: PlayersOverviewResponse;
  playerDetails: Record<string, PlayerDetailResponse>;
  radar: RadarResponse;
  ledger: LedgerResponse;
  perBackupSupported: boolean;
  note?: string;
}

