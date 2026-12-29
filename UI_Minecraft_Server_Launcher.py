# @title MC 26.3 SMP — 1-Cell Server Control Center { display-mode: "form" }
# @markdown **Single-Cell Launcher:** Drive staging, 2 rolling snapshots, Java 25, Fabric 26.3, Modrinth mods, Geyser/Floodgate + Playit.gg, live API for `mc-remote-2`, Cloudflare tunnel + GitHub Gist backup bridge. **All secrets are loaded automatically from Colab Secrets (sidebar key icon).**

# @markdown ---
# @markdown ### 1. Storage, Mods & Bedrock Crossplay (optional override: secret `PLAYIT_NETHERNET_TOKEN_OR_YAML`)
FORCE_RESYNC_FROM_DRIVE = False  # @param {type:"boolean"}
REINSTALL_FABRIC_JAR = False  # @param {type:"boolean"}
UPDATE_MODS = True  # @param {type:"boolean"}
INCLUDE_SPARK_PROFILER = True  # @param {type:"boolean"}
INCLUDE_SKINRESTORER = True  # @param {type:"boolean"}
INCLUDE_CHUNKY = True  # @param {type:"boolean"}
INCLUDE_LEDGER = True  # @param {type:"boolean"}
ENABLE_BEDROCK_CROSSPLAY = True  # @param {type:"boolean"}
PLAYIT_NETHERNET_TOKEN_OR_YAML = ""  # @param {type:"string"}
BEDROCK_PORT = 19132  # @param {type:"integer"}
JAVA_SERVER_ADDRESS = "lr-guardian.tun.ply.gg"  # @param {type:"string"}
BEDROCK_SERVER_ADDRESS = "lr-lucy.tun.ply.gg:19132"  # @param {type:"string"}
BEDROCK_DIRECT_IP = "147.185.221.216:58338"  # @param {type:"string"}
APPLY_UI_SETTINGS_TO_CONFIG = True  # @param {type:"boolean"}
RESET_PROPERTIES_TO_CLEAN_26_3_DEFAULTS = False  # @param {type:"boolean"}

# @markdown ---
# @markdown ### 2. RAM & JVM Allocation (Colab 12.7 GB Limit -> 11 GB Hard Cap)
UPDATE_JVM_RAM_CONFIG = True  # @param {type:"boolean"}
MIN_RAM_GB = 8  # @param {type:"slider", min:1, max:11, step:1}
MAX_RAM_GB = 10  # @param {type:"slider", min:2, max:11, step:1}
GC_PROFILE = "G1GC (Recommended for 2-vCPU + C2ME)"  # @param ["G1GC (Recommended for 2-vCPU + C2ME)", "ZGC (Generational / Low Pause)"]
EXTRA_JVM_FLAGS = ""  # @param {type:"string"}

# @markdown ---
# @markdown ### 3. Access, Cracked / Official Mode & Member Limits
AUTH_MODE = "Cracked / Offline (No Mojang Check | online-mode=false)"  # @param ["Official (Mojang Login | online-mode=true)", "Cracked / Offline (No Mojang Check | online-mode=false)"]
MAX_PLAYERS = 10  # @param {type:"integer"}
WHITELIST_ENABLED = False  # @param {type:"boolean"}
ENFORCE_WHITELIST = False  # @param {type:"boolean"}
ALLOW_FLIGHT = False  # @param {type:"boolean"}
SECURE_CHAT_PROFILE = "Auto (True for Official, False for Cracked)"  # @param ["Auto (True for Official, False for Cracked)", "True (Require Mojang Signed Key)", "False (Allow Unsigned Clients)"]
PREVENT_PROXY_CONNECTIONS = False  # @param {type:"boolean"}
OP_PERMISSION_LEVEL = 2  # @param {type:"slider", min:0, max:4, step:1}
FUNCTION_PERMISSION_LEVEL = 2  # @param {type:"slider", min:1, max:4, step:1}
PLAYER_IDLE_TIMEOUT_MIN = 0  # @param {type:"integer"}
HIDE_ONLINE_PLAYERS = False  # @param {type:"boolean"}
LOG_PLAYER_IPS = True  # @param {type:"boolean"}
ACCEPTS_TRANSFERS = False  # @param {type:"boolean"}

# @markdown ---
# @markdown ### 4. World Generation & Seed *(Only affects newly created worlds / new `LEVEL_NAME`)*
LEVEL_NAME = "world"  # @param {type:"string"}
LEVEL_SEED = ""  # @param {type:"string"}
LEVEL_TYPE = "minecraft:normal"  # @param ["minecraft:normal", "minecraft:flat", "minecraft:large_biomes", "minecraft:amplified", "minecraft:single_biome_surface"]
GENERATOR_SETTINGS = "{}"  # @param {type:"string"}
GENERATE_STRUCTURES = True  # @param {type:"boolean"}
MAX_WORLD_SIZE = 29999984  # @param {type:"integer"}
HARDCORE = False  # @param {type:"boolean"}

# @markdown ---
# @markdown ### 5. Gameplay, Difficulty & 26.3 Game Rules
GAMEMODE = "survival"  # @param ["survival", "creative", "adventure", "spectator"]
FORCE_GAMEMODE = False  # @param {type:"boolean"}
DIFFICULTY = "normal"  # @param ["normal", "easy", "hard", "peaceful"]
SPAWN_PROTECTION = 4# @param {type:"slider", min:0, max:64, step:1}
PVP_ENABLED = True  # @param {type:"boolean"}
ALLOW_NETHER_PORTALS = True  # @param {type:"boolean"}
SPAWN_MONSTERS = True  # @param {type:"boolean"}
ENABLE_COMMAND_BLOCKS = True  # @param {type:"boolean"}
KEEP_INVENTORY = False  # @param {type:"boolean"}
MOB_GRIEFING = True  # @param {type:"boolean"}
PLAYERS_SLEEPING_PERCENTAGE = 25  # @param {type:"slider", min:0, max:100, step:5}

# @markdown ---
# @markdown ### 6. Idle Behavior, Server List, Performance & Networking
IDLE_POWER_MODE = "Pause When Empty (Save CPU - Default)"  # @param ["Pause When Empty (Save CPU - Default)", "Run Continuously (No Pause / AFK & Farms)", "Auto-Stop After 40m Empty (Ignores PlayitProbe)"]
MOTD = "Fabric 26.3 Server\nhttps://mc-remote-2.aminecraftserver.workers.dev/"  # @param {type:"string"}
VIEW_DISTANCE = 12  # @param {type:"slider", min:3, max:32, step:1}
SIMULATION_DISTANCE = 10  # @param {type:"slider", min:3, max:32, step:1}
ENTITY_BROADCAST_RANGE_PCT = 100  # @param {type:"slider", min:10, max:500, step:5}
MAX_TICK_TIME_MS = 60000  # @param {type:"integer"}
REGION_FILE_COMPRESSION = "deflate"  # @param ["deflate", "lz4", "none"]
SYNC_CHUNK_WRITES = True  # @param {type:"boolean"}
NETWORK_COMPRESSION_THRESHOLD = 256  # @param {type:"integer"}
RATE_LIMIT_PACKETS = 0  # @param {type:"integer"}
CHAT_SPAM_THRESHOLD_SEC = 10  # @param {type:"integer"}
COMMAND_SPAM_THRESHOLD_SEC = 10  # @param {type:"integer"}
ENABLE_STATUS = True  # @param {type:"boolean"}
SERVER_PORT = 25565  # @param {type:"integer"}

# @markdown ---
# @markdown ### 7. RCON, Query, Resource Pack & Raw Overrides
ENABLE_RCON = False  # @param {type:"boolean"}
RCON_PORT = 25575  # @param {type:"integer"}
RCON_PASSWORD = ""  # @param {type:"string"}
ENABLE_QUERY = False  # @param {type:"boolean"}
QUERY_PORT = 25565  # @param {type:"integer"}
RESOURCE_PACK_URL = ""  # @param {type:"string"}
RESOURCE_PACK_SHA1 = ""  # @param {type:"string"}
REQUIRE_RESOURCE_PACK = False  # @param {type:"boolean"}
RESOURCE_PACK_PROMPT = ""  # @param {type:"string"}
EXTRA_SERVER_PROPERTIES = ""  # @param {type:"string"}

# @markdown ---
# @markdown ### 8. Playit.gg Tunnel Controls
PLAYIT_ACTION = "Auto (Connect / Restore Saved Tunnel)"  # @param ["Auto (Connect / Restore Saved Tunnel)", "Reconnect Tunnel (Reset Connection / IP)", "Reset Saved Key & Generate New Claim Link", "Stop Playit Tunnel"]
PLAYIT_SECRET = ""  # @param {type:"string"}
RESET_SAVED_PLAYIT = False  # @param {type:"boolean"}

# @markdown ---
# @markdown ### 9. Web Panel Bridge (Colab Secrets: `MC_SITE_URL`, `MC_BOT_SYNC_SECRET` / `BOT_SYNC_SECRET`, `GITHUB_GIST_ID`, `GITHUB_GIST_TOKEN`, `APP_MASTER_PIN`) & Watchdog
WEB_APP_URL = "https://mc-remote-2.aminecraftserver.workers.dev/"  # @param {type:"string"}
GITHUB_GIST_ID = ""  # @param {type:"string"}
GITHUB_GIST_TOKEN = ""  # @param {type:"string"}
APP_MASTER_PIN = ""  # @param {type:"string"}
POPOUT_MODE = "Auto (Cloudflare Zen-Safe -> Colab Fallback)"  # @param ["Auto (Cloudflare Zen-Safe -> Colab Fallback)", "Cloudflare Window (Zen-Safe + Token Locked)", "Colab Private Proxy", "Off (Colab Only)"]
AUTO_START_IF_OFFLINE = True  # @param {type:"boolean"}
FAST_BACKUP_MINUTES = 5  # @param {type:"slider", min:1, max:30, step:1}
HOURLY_BACKUP_MINUTES = 60  # @param {type:"slider", min:15, max:180, step:15}
AUTO_BACKUP_MINUTES = FAST_BACKUP_MINUTES
MAX_ROLLING_SNAPSHOTS = 2  # @param {type:"slider", min:2, max:8, step:1}
AUTO_STOP_BEFORE_HOURS = 11.0  # @param {type:"number"}
UI_REFRESH_SECONDS = 5  # @param {type:"slider", min:2, max:30, step:1}
CONSOLE_LINES = 300  # @param {type:"slider", min:50, max:1000, step:50}
ALSO_STOP_PLAYIT_ON_SHUTDOWN = True  # @param {type:"boolean"}

# @markdown ---
# @markdown ### 10. Discord Webhook Alerts & Permanent Chat Archive (loaded from Colab Secrets)
DISCORD_WEBHOOK_URL = ""  # @param {type:"string"}
DISCORD_NOTIFY_JOIN_LEAVE = True  # @param {type:"boolean"}
DISCORD_NOTIFY_BACKUPS = False  # @param {type:"boolean"}
DISCORD_CHAT_ARCHIVE_WEBHOOK_URL = ""  # @param {type:"string"}
DISCORD_CHAT_ARCHIVE_CHANNEL_ID = ""  # @param {type:"string"}
DISCORD_CHAT_ARCHIVE_INCLUDE_PRESENCE = True  # @param {type:"boolean"}

# @markdown ---
# @markdown ### 11. Discord Group Chat Bot (loaded from Colab Secret `DISCORD_BOT_TOKEN`)
DISCORD_BOT_TOKEN = ""  # @param {type:"string"}
DISCORD_ALLOWED_USER_IDS = "610420466678628352, 821411135089278987"  # @param {type:"string"}

import asyncio, base64, builtins, collections, datetime, gzip, hashlib, hmac, html, io, json, math, os, re, secrets, shlex, shutil, sqlite3, socket, struct, subprocess, sys, tempfile, threading, time, urllib.parse, urllib.request, uuid as uuid_lib, zipfile, zlib
try:
    import numpy as np
except Exception:
    np = None
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import requests

for pkg_import, pip_name in (("jupyter_ui_poll", "jupyter-ui-poll"), ("cryptography", "cryptography"), ("nbtlib", "nbtlib"), ("PIL", "pillow")):
    try: __import__(pkg_import)
    except ImportError: subprocess.run([sys.executable, "-m", "pip", "install", "-q", pip_name], check=True)

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
try: import nbtlib
except Exception: nbtlib = None
from jupyter_ui_poll import ui_events
import ipywidgets as w
from IPython.display import HTML, clear_output, display

DRIVE_DIR = "/content/drive/MyDrive/minecraft-26.3-fabric"
SNAPSHOT_DIR, PRE_RESTORE_DIR = f"{DRIVE_DIR}/world_snapshots", f"{DRIVE_DIR}/world_snapshots/pre_restore"
WORK_DIR, JAVA_DIR = "/content/mc-server", "/opt/java25"
JAVA_BIN = f"{JAVA_DIR}/bin/java"
JAVA_URL = "https://api.adoptium.net/v3/binary/latest/25/ga/linux/x64/jre/hotspot/normal/eclipse"
FABRIC_URL = "https://meta.fabricmc.net/v2/versions/loader/26.3/0.20.1/1.1.2/server/jar"
FABRIC_JAR = f"{WORK_DIR}/fabric-server.jar"
MODS_DIR, LATEST_LOG, BOOT_LOG = f"{WORK_DIR}/mods", f"{WORK_DIR}/logs/latest.log", "/tmp/mc_tmux_console.log"
PROPS_FILE, MANAGED_FILE = f"{WORK_DIR}/server.properties", f"{WORK_DIR}/managed_mods.json"
LAUNCH_CFG, GAMERULES_CFG, SYNC_META = f"{WORK_DIR}/.launch_config.json", f"{WORK_DIR}/.desired_gamerules.json", f"{WORK_DIR}/.last_sync_meta.json"
WAYPOINTS_CFG, SCHEDULES_CFG, TRAILS_CFG = f"{WORK_DIR}/.waypoints.json", f"{WORK_DIR}/.schedules.json", f"{WORK_DIR}/.player_trails.json"
FORM_HASH_FILE, PENDING_GEYSER = f"{WORK_DIR}/.last_colab_form.json", f"{WORK_DIR}/.pending_geyser_nxs.json"
GEYSER_YML, GEYSER_STATE = f"{WORK_DIR}/config/Geyser-Fabric/config.yml", f"{WORK_DIR}/config/Geyser-Fabric/nethernet/provider-state"
SOCK, ETC_TOML, ROOT_TOML = "/tmp/playit.sock", "/etc/playit/playit.toml", "/root/.config/playit_gg/playit.toml"
DRV_SECRET, DRV_TOML = f"{DRIVE_DIR}/playit_secret.txt", f"{DRIVE_DIR}/playit.toml"
MAP_TILE_CACHE = "/tmp/mc_map_tiles"
MAP_TEX_CACHE = "/tmp/mc_tex_atlas"
BACKUP_MAP_CACHE = "/tmp/mc_backup_map_cache"
HEADERS = {"User-Agent": "Colab-MC-26.3-Fabric-1Cell/2.0"}

prev_cleanup = getattr(builtins, "_mc_popout_cleanup", None)
if callable(prev_cleanup):
    try: prev_cleanup()
    except Exception: pass

is_up = lambda s="mc": bool(shutil.which("tmux")) and subprocess.run(["tmux", "has-session", "-t", s], capture_output=True).returncode == 0
has_spark = lambda: os.path.isdir(MODS_DIR) and any(f.lower().startswith("spark") and f.endswith(".jar") for f in os.listdir(MODS_DIR))
clean_gist = lambda r: str(r or "").split("#")[0].split("?")[0].rstrip("/").split("/")[-1].strip()
_strip_mc_codes = lambda s: re.sub(r"\x1b\[[0-9;?]*[A-Za-z]|§.", "", s or "")
def _run_rsync(args):
    for attempt in range(2):
        res = subprocess.run(args, capture_output=True, text=True)
        if res.returncode == 0:
            return
        if res.returncode == 24:
            if attempt == 0:
                time.sleep(0.8)
                continue
            print(f"[Rsync] Ignored transient exit 24 (vanished source file): {(res.stderr or '').strip()[:240]}")
            return
        err_tail = (res.stderr or res.stdout or "").strip()
        if err_tail:
            print(f"[Rsync] Error {res.returncode}: {err_tail[:400]}")
        raise subprocess.CalledProcessError(res.returncode, args, output=res.stdout, stderr=res.stderr)
def _read_json(path, default=None):
    if not os.path.exists(path): return {} if default is None else default
    with open(path, "r", encoding="utf-8") as f: return json.load(f)
def _write_json(path, data, indent=None):
    with open(path, "w", encoding="utf-8") as f: json.dump(data, f, indent=indent)
def _get_secret_or_param(param_val, secret_name):
    val = str(param_val or "").strip()
    if val: return val
    try:
        from google.colab import userdata
        return str(userdata.get(secret_name) or "").strip()
    except Exception: return ""
_get_playit_nxs = lambda: _get_secret_or_param(PLAYIT_NETHERNET_TOKEN_OR_YAML, "PLAYIT_NETHERNET_TOKEN_OR_YAML")
_get_gist_id = lambda: _get_secret_or_param(GITHUB_GIST_ID, "GITHUB_GIST_ID")
_get_gist_token = lambda: _get_secret_or_param(GITHUB_GIST_TOKEN, "GITHUB_GIST_TOKEN")
_get_master_pin = lambda: _get_secret_or_param(APP_MASTER_PIN, "APP_MASTER_PIN")
_get_bot_sync_secret = lambda: _get_secret_or_param("", "MC_BOT_SYNC_SECRET") or _get_secret_or_param("", "BOT_SYNC_SECRET")
_get_site_url_secret = lambda: (_get_secret_or_param("", "MC_SITE_URL") or str(WEB_APP_URL or "").strip() or "https://mc-remote-2.aminecraftserver.workers.dev").rstrip("/")
_get_discord_webhook = lambda: _get_secret_or_param(DISCORD_WEBHOOK_URL, "DISCORD_WEBHOOK_URL")
_get_chat_archive_webhook = lambda: _get_secret_or_param(DISCORD_CHAT_ARCHIVE_WEBHOOK_URL, "DISCORD_CHAT_ARCHIVE_WEBHOOK_URL")
_get_chat_archive_channel_id = lambda: _get_secret_or_param(DISCORD_CHAT_ARCHIVE_CHANNEL_ID, "DISCORD_CHAT_ARCHIVE_CHANNEL_ID")
_get_discord_bot_token = lambda: _get_secret_or_param(DISCORD_BOT_TOKEN, "DISCORD_BOT_TOKEN")
def _get_colab_secret(secret_name):
    try:
        from google.colab import userdata
        return str(userdata.get(secret_name) or "").strip()
    except Exception: return ""
_get_discord_allowed_raw = lambda: " ".join(x for x in (
    str(DISCORD_ALLOWED_USER_IDS or "").strip(),
    _get_colab_secret("DISCORD_ALLOWED_USER_IDS"),
    _get_colab_secret("ADMIN_DISCORD_ID"),
    _get_colab_secret("ADMIN_DISCORD_IDS"),
) if x)
_EXPECTED_COLAB_SECRETS = (
    "BOT_SYNC_SECRET",
    "MC_BOT_SYNC_SECRET",
    "MC_SITE_URL",
    "PLAYIT_NETHERNET_TOKEN_OR_YAML",
    "GITHUB_GIST_TOKEN",
    "GITHUB_GIST_ID",
    "APP_MASTER_PIN",
    "DISCORD_WEBHOOK_URL",
    "DISCORD_BOT_TOKEN",
)
_secrets_health_cache = {"t": 0.0, "val": (0, len(_EXPECTED_COLAB_SECRETS), list(_EXPECTED_COLAB_SECRETS))}
def _secrets_health(force=False):
    now_m = time.monotonic()
    if (not force) and (now_m - _secrets_health_cache["t"] < 30.0):
        return _secrets_health_cache["val"]
    form_fallbacks = {
        "PLAYIT_NETHERNET_TOKEN_OR_YAML": PLAYIT_NETHERNET_TOKEN_OR_YAML,
        "GITHUB_GIST_ID": GITHUB_GIST_ID,
        "GITHUB_GIST_TOKEN": GITHUB_GIST_TOKEN,
        "APP_MASTER_PIN": APP_MASTER_PIN,
        "DISCORD_WEBHOOK_URL": DISCORD_WEBHOOK_URL,
        "DISCORD_BOT_TOKEN": DISCORD_BOT_TOKEN,
    }
    present = 0
    missing = []
    for name in _EXPECTED_COLAB_SECRETS:
        val = _get_secret_or_param(form_fallbacks.get(name, ""), name)
        if val: present += 1
        else: missing.append(name)
    res = (present, len(_EXPECTED_COLAB_SECRETS), missing)
    _secrets_health_cache["t"] = now_m
    _secrets_health_cache["val"] = res
    return res
def _parse_allowed_discord_ids(raw=None):
    txt = _get_discord_allowed_raw() if raw is None else str(raw or "")
    txt = re.sub(r"[\u200B-\u200F\u202A-\u202E\uFEFF]", "", txt)
    out = set()
    for part in re.split(r"[\s,;|/\\\"'\[\]()<>@]+", txt.strip()):
        if part.isdigit() and 15 <= len(part) <= 22: out.add(int(part))
    return out
def _is_discord_admin(user_id, configured_ids, bot_owner_ids):
    if isinstance(user_id, bool) or not isinstance(user_id, int) or user_id <= 0: return False
    effective = configured_ids if configured_ids else bot_owner_ids
    return user_id in effective
def _discord_source():
    if str(DISCORD_WEBHOOK_URL or "").strip(): return "form"
    try:
        from google.colab import userdata
        if str(userdata.get("DISCORD_WEBHOOK_URL") or "").strip(): return "secret"
    except Exception: pass
    return "none"
def _validate_discord_url(url):
    p = urllib.parse.urlparse(str(url or "").strip())
    hosts = {"discord.com", "discordapp.com", "ptb.discord.com", "canary.discord.com"}
    parts = [x for x in p.path.split("/") if x]
    if p.scheme != "https" or p.netloc.lower() not in hosts or len(parts) < 4 or parts[0] != "api" or parts[1] != "webhooks":
        raise ValueError("Invalid Discord webhook URL (expected https://discord.com/api/webhooks/...).")
    return p.geturl()
def _parse_ram_gb(flag, fallback):
    m = re.search(r"(\d+)\s*([gmGM])?", str(flag or ""))
    if not m: return fallback
    val = int(m.group(1))
    if (m.group(2) or "g").lower() == "m": return max(1, round(val / 1024))
    return max(1, val)

if not os.path.ismount("/content/drive"):
    from google.colab import drive
    try:
        drive.mount("/content/drive", timeout_ms=180000)
    except ValueError:
        try:
            drive.mount("/content/drive", force_remount=True, timeout_ms=180000)
        except ValueError as _dm_exc:
            raise RuntimeError("Google Drive mount failed. Allow browser popups & cookies for Colab, click 'Connect to Google Drive' -> Allow, or mount via the left Files sidebar (Folder icon) first.") from _dm_exc
for d_p in (DRIVE_DIR, SNAPSHOT_DIR, PRE_RESTORE_DIR, WORK_DIR): os.makedirs(d_p, exist_ok=True)

need_pkgs = [pkg for bin_n, pkg in (("tmux", "tmux"), ("rsync", "rsync"), ("curl", "curl"), ("gpg", "gnupg")) if not shutil.which(bin_n)]
if need_pkgs:
    subprocess.run(["apt-get", "update", "-qq"], check=True)
    subprocess.run(["apt-get", "install", "-y", "-qq", *need_pkgs], check=True)

def patch_geyser_yml(raw_nxs, b_port, force_if_new=False):
    if not os.path.exists(GEYSER_YML): return False
    try: import yaml
    except ImportError:
        subprocess.run([sys.executable, "-m", "pip", "install", "-q", "pyyaml"], check=True); import yaml
    tok, ep = "", "https://nethernet.playit.gg"
    raw_n = (raw_nxs or "").strip()
    if raw_n:
        if ":" in raw_n or "\n" in raw_n:
            m_tk, m_ep = re.search(r"token:\s*['\"]?([^\s'\"#]+)", raw_n), re.search(r"endpoint:\s*['\"]?(https?://[^\s'\"#]+)", raw_n)
            if m_tk: tok = m_tk.group(1).strip()
            if m_ep: ep = m_ep.group(1).strip()
        else: tok = raw_n.strip().strip('"').strip("'")
    with open(GEYSER_YML, "r", encoding="utf-8") as gf: gc = yaml.safe_load(gf) or {}
    if not isinstance(gc, dict): return False
    before = json.dumps(gc, sort_keys=True)
    b = gc.setdefault("bedrock", {}); b.update({"address": "0.0.0.0", "port": max(1, min(65534, int(b_port))), "clone-remote-port": False, "transport": "nethernet"})
    if "enable-proxy-protocol" in b: b["enable-proxy-protocol"] = False
    sig = b.setdefault("signaling", {}); sig.update({"mode": "nxs", "advertise-addresses": [], "stun-discovery": False})
    nxs = sig.setdefault("nxs", {}); old_t = str(nxs.get("token") or "").strip(); nxs["endpoint"] = ep
    if tok:
        nxs["token"] = tok
        if old_t and old_t != tok and os.path.exists(GEYSER_STATE): shutil.rmtree(GEYSER_STATE, ignore_errors=True)
    adv = gc.get("advanced")
    if isinstance(adv, dict) and isinstance(adv.get("bedrock"), dict) and "use-haproxy-protocol" in adv["bedrock"]:
        adv["bedrock"]["use-haproxy-protocol"] = False
    gc.setdefault("java", {})["auth-type"] = "floodgate"
    if json.dumps(gc, sort_keys=True) != before or force_if_new:
        shutil.copy2(GEYSER_YML, GEYSER_YML + ".bak")
        with open(GEYSER_YML, "w", encoding="utf-8") as gf: yaml.safe_dump(gc, gf, sort_keys=False, default_flow_style=False)
        return True
    return False

mc_live_on_entry = is_up("mc")
if mc_live_on_entry:
    print("[Setup] Minecraft is ALREADY running in tmux 'mc' — skipping file/mod/Playit changes and re-attaching UI...")
else:
    print("[1/5] Staging server files from Google Drive -> Local SSD...")
    drive_items = [p for p in os.listdir(DRIVE_DIR) if p not in ("playit.toml", "playit_secret.txt", "world_snapshots")]
    ssd_ready = os.path.exists(FABRIC_JAR) or os.path.isdir(f"{WORK_DIR}/world")
    rsync_base = ["rsync", "-a", "--exclude=playit.toml", "--exclude=playit_secret.txt", "--exclude=session.lock", "--exclude=.last_sync_meta.json", "--exclude=world_snapshots"]
    if drive_items:
        if FORCE_RESYNC_FROM_DRIVE:
            if not (os.path.exists(f"{DRIVE_DIR}/fabric-server.jar") or os.path.isdir(f"{DRIVE_DIR}/world")):
                raise RuntimeError("SAFETY STOP: FORCE_RESYNC_FROM_DRIVE=True, but Drive has no server files.")
            _run_rsync([*rsync_base, "--delete", f"{DRIVE_DIR}/", f"{WORK_DIR}/"])
        else:
            _run_rsync([*rsync_base, *(["--update"] if ssd_ready else []), f"{DRIVE_DIR}/", f"{WORK_DIR}/"])

    if not os.path.exists(JAVA_BIN):
        print("[2/5] Installing Eclipse Temurin Java 25 JRE...")
        tar_p, tmp_d = "/tmp/jre25.tar.gz", "/opt/.java25_tmp"
        try:
            with urllib.request.urlopen(urllib.request.Request(JAVA_URL, headers=HEADERS), timeout=120) as r, open(tar_p, "wb") as f: shutil.copyfileobj(r, f)
            shutil.rmtree(tmp_d, ignore_errors=True); os.makedirs(tmp_d, exist_ok=True)
            subprocess.run(["tar", "-xzf", tar_p, "-C", tmp_d, "--strip-components=1"], check=True)
            shutil.rmtree(JAVA_DIR, ignore_errors=True); shutil.move(tmp_d, JAVA_DIR)
        finally:
            if os.path.exists(tar_p): os.remove(tar_p)
            shutil.rmtree(tmp_d, ignore_errors=True)

    if REINSTALL_FABRIC_JAR or not os.path.exists(FABRIC_JAR) or os.path.getsize(FABRIC_JAR) < 10240:
        print("[2/5] Downloading Fabric 26.3 launcher...")
        tmp_j = FABRIC_JAR + ".tmp"
        try:
            with urllib.request.urlopen(urllib.request.Request(FABRIC_URL, headers=HEADERS), timeout=60) as r, open(tmp_j, "wb") as f: shutil.copyfileobj(r, f)
            os.replace(tmp_j, FABRIC_JAR)
        finally:
            if os.path.exists(tmp_j): os.remove(tmp_j)

    os.makedirs(MODS_DIR, exist_ok=True)
    if UPDATE_MODS:
        print("[3/5] Syncing 26.3 Fabric mods via Modrinth...")
        MOD_PREFIXES = {
            "fabric-api": ("fabric-api",), "lithium": ("lithium",), "ferrite-core": ("ferrite-core", "ferritecore"),
            "krypton": ("krypton",), "scalablelux": ("scalablelux",), "servercore": ("servercore",),
            "c2me-fabric": ("c2me",), "spark": ("spark",), "skinrestorer": ("skinrestorer",),
            "chunky": ("chunky",), "ledger": ("ledger",), "fabric-language-kotlin": ("fabric-language-kotlin",),
            "geyser": ("geyser",), "floodgate": ("floodgate",),
        }
        SLUGS = ["fabric-api", "lithium", "ferrite-core", "krypton", "scalablelux", "servercore", "c2me-fabric"]
        CORE_SLUGS = set(SLUGS)
        opt_flags = [("spark", INCLUDE_SPARK_PROFILER), ("skinrestorer", INCLUDE_SKINRESTORER), ("chunky", INCLUDE_CHUNKY), ("ledger", INCLUDE_LEDGER)]
        for sn, en in opt_flags:
            if en: SLUGS.append(sn)
        if ENABLE_BEDROCK_CROSSPLAY: SLUGS.extend(["geyser", "floodgate"])

        managed = _read_json(MANAGED_FILE, {})
        for sn, en in opt_flags:
            if not en and sn in managed:
                old_opt = managed.pop(sn, {}).get("filename")
                if old_opt and os.path.exists(f"{MODS_DIR}/{old_opt}"): os.remove(f"{MODS_DIR}/{old_opt}")

        rank = {"release": 0, "beta": 1, "alpha": 2}
        def _file_sha(p):
            h = hashlib.sha512()
            with open(p, "rb") as f:
                for ch in iter(lambda: f.read(262144), b""): h.update(ch)
            return h.hexdigest()

        seen_pids, pending = set(), []
        def _sync_slug(slug_or_id, is_pid=False):
            if is_pid:
                pr = requests.get(f"https://api.modrinth.com/v2/project/{slug_or_id}", headers=HEADERS, timeout=20)
                if pr.status_code != 200: return
                slug = pr.json().get("slug") or slug_or_id
            else: slug = slug_or_id
            vers = requests.get(f"https://api.modrinth.com/v2/project/{slug}/version",
                                params={"loaders": '["fabric"]', "game_versions": '["26.3"]', "include_changelog": "false"}, headers=HEADERS, timeout=30).json()
            elig = [v for v in vers if "26.3" in v.get("game_versions", []) and "fabric" in v.get("loaders", []) and v.get("files")]
            if not elig:
                if is_pid or slug not in CORE_SLUGS:
                    print(f"  [!] Skipped optional/unresolved mod '{slug}' (no 26.3 Fabric build yet)."); return
                raise RuntimeError(f"No 26.3 Fabric build for {slug}")
            br = min(rank.get(v.get("version_type", "alpha"), 9) for v in elig)
            chosen = sorted([v for v in elig if rank.get(v.get("version_type", "alpha"), 9) == br], key=lambda v: v.get("date_published", ""), reverse=True)[0]
            seen_pids.add(chosen.get("project_id", ""))
            prim = next((f for f in chosen["files"] if f.get("primary") and f["filename"].endswith(".jar")), chosen["files"][0])
            fn, url, exp = prim["filename"], prim["url"], prim.get("hashes", {}).get("sha512", "")
            tgt = f"{MODS_DIR}/{fn}"
            old_fn = managed.get(slug, {}).get("filename") if isinstance(managed.get(slug), dict) else None
            if old_fn and old_fn != fn and os.path.exists(f"{MODS_DIR}/{old_fn}"): os.remove(f"{MODS_DIR}/{old_fn}")
            for ex_f in os.listdir(MODS_DIR):
                if ex_f != fn and ex_f.endswith(".jar") and any(ex_f.lower().startswith(p + c) for p in MOD_PREFIXES.get(slug, (slug,)) for c in ("-", "_", "+")):
                    os.remove(f"{MODS_DIR}/{ex_f}")
            if not (os.path.exists(tgt) and (not exp or _file_sha(tgt) == exp)):
                tmp_m = tgt + ".tmp"
                try:
                    with requests.get(url, headers=HEADERS, stream=True, timeout=60) as dr:
                        dr.raise_for_status()
                        with open(tmp_m, "wb") as out:
                            for ch in dr.iter_content(262144):
                                if ch: out.write(ch)
                    if exp and _file_sha(tmp_m) != exp: raise RuntimeError(f"Checksum mismatch: {fn}")
                    os.replace(tmp_m, tgt)
                finally:
                    if os.path.exists(tmp_m): os.remove(tmp_m)
                print(f"  -> {slug}: {fn}")
            managed[slug] = {"project_id": chosen.get("project_id", ""), "filename": fn, "version_type": chosen.get("version_type", "")}
            for dep in chosen.get("dependencies", []):
                if dep.get("dependency_type") == "required" and dep.get("project_id") not in seen_pids: pending.append(dep["project_id"])

        for s in SLUGS: _sync_slug(s)
        while pending:
            pid = pending.pop(0)
            if pid not in seen_pids: _sync_slug(pid, is_pid=True)
        _write_json(MANAGED_FILE, managed, indent=2)

    print("[4/5] Checking RAM, server.properties, Geyser & 26.3 game rules...")
    with open(f"{WORK_DIR}/eula.txt", "w", encoding="utf-8") as ef: ef.write("eula=true\n")

    with open("/proc/meminfo", "r", encoding="utf-8") as mf:
        host_ram_gb = next((int(l.split()[1]) / 1048576 for l in mf if l.startswith("MemTotal:")), 12.7)
    smax = max(2, min(11, int(MAX_RAM_GB)))
    smin = max(1, min(smax, int(MIN_RAM_GB)))
    if host_ram_gb < 15.0 and smax >= 9:
        print(f"  [!] MEMORY WARNING: -Xmx{smax}G on {host_ram_gb:.1f} GB Colab VM risks OOM kills under load (6–8 GB safest).")

    DEFAULTS_26_3 = {
        "accepts-transfers": "false", "allow-flight": "false", "broadcast-console-to-ops": "true", "broadcast-rcon-to-ops": "true",
        "bug-report-link": "", "chat-spam-threshold-seconds": "10", "command-spam-threshold-seconds": "10", "difficulty": "easy",
        "enable-code-of-conduct": "false", "enable-jmx-monitoring": "false", "enable-query": "false", "enable-rcon": "false",
        "enable-status": "true", "enforce-secure-profile": "true", "enforce-whitelist": "false", "entity-broadcast-range-percentage": "100",
        "force-gamemode": "false", "function-permission-level": "2", "gamemode": "survival", "generate-structures": "true",
        "generator-settings": "{}", "hardcore": "false", "hide-online-players": "false", "initial-disabled-packs": "",
        "initial-enabled-packs": "vanilla", "level-name": "world", "level-seed": "", "level-type": "minecraft\\:normal", "log-ips": "true",
        "management-server-allowed-origins": "", "management-server-enabled": "false", "management-server-host": "localhost",
        "management-server-port": "0", "management-server-secret": "", "management-server-tls-enabled": "true",
        "management-server-tls-keystore": "", "management-server-tls-keystore-password": "", "max-chained-neighbor-updates": "1000000",
        "max-players": "20", "max-tick-time": "60000", "max-world-size": "29999984", "motd": "A Minecraft Server",
        "network-compression-threshold": "256", "online-mode": "true", "op-permission-level": "4", "pause-when-empty-seconds": "60",
        "player-idle-timeout": "0", "prevent-proxy-connections": "false", "query.port": "25565", "rate-limit": "0",
        "rcon.password": "", "rcon.port": "25575", "region-file-compression": "deflate", "require-resource-pack": "false",
        "resource-pack": "", "resource-pack-id": "", "resource-pack-prompt": "", "resource-pack-sha1": "", "server-ip": "",
        "server-port": "25565", "simulation-distance": "10", "spawn-protection": "16", "status-heartbeat-interval": "0",
        "sync-chunk-writes": "true", "text-filtering-config": "", "text-filtering-version": "0", "use-native-transport": "true",
        "view-distance": "10", "white-list": "false",
    }
    REMOVED_KEYS = {"pvp", "allow-nether", "spawn-monsters", "enable-command-block", "spawn-animals", "spawn-npcs"}
    b2s = lambda v: "true" if bool(v) else "false"
    is_off = AUTH_MODE.startswith("Official")
    sec_prof = is_off if SECURE_CHAT_PROFILE.startswith("Auto") else SECURE_CHAT_PROFILE.startswith("True")
    prev_proxy = bool(PREVENT_PROXY_CONNECTIONS) and is_off
    rcon_pass = str(RCON_PASSWORD).strip()
    en_rcon = bool(ENABLE_RCON) and bool(rcon_pass)
    rp_sha1 = str(RESOURCE_PACK_SHA1).strip().lower()
    if rp_sha1 and not re.fullmatch(r"[0-9a-f]{40}", rp_sha1): rp_sha1 = ""
    pause_sec_val = "-1" if IDLE_POWER_MODE.startswith("Run Continuously") else "60"

    ui_props = {
        "online-mode": b2s(is_off), "enforce-secure-profile": b2s(sec_prof), "prevent-proxy-connections": b2s(prev_proxy),
        "max-players": str(max(1, int(MAX_PLAYERS))), "white-list": b2s(WHITELIST_ENABLED), "enforce-whitelist": b2s(ENFORCE_WHITELIST),
        "allow-flight": b2s(ALLOW_FLIGHT), "op-permission-level": str(max(0, min(4, int(OP_PERMISSION_LEVEL)))),
        "function-permission-level": str(max(1, min(4, int(FUNCTION_PERMISSION_LEVEL)))),
        "player-idle-timeout": str(max(0, int(PLAYER_IDLE_TIMEOUT_MIN))), "hide-online-players": b2s(HIDE_ONLINE_PLAYERS),
        "log-ips": b2s(LOG_PLAYER_IPS), "accepts-transfers": b2s(ACCEPTS_TRANSFERS),
        "level-name": re.sub(r"[\\/\0]", "_", str(LEVEL_NAME).strip()) or "world",
        "level-seed": str(LEVEL_SEED).replace("\n", " ").replace("\r", " ").strip(),
        "level-type": str(LEVEL_TYPE).strip(), "generator-settings": str(GENERATOR_SETTINGS).strip() or "{}",
        "generate-structures": b2s(GENERATE_STRUCTURES), "max-world-size": str(max(1, min(29999984, int(MAX_WORLD_SIZE)))),
        "hardcore": b2s(HARDCORE), "gamemode": GAMEMODE, "force-gamemode": b2s(FORCE_GAMEMODE), "difficulty": DIFFICULTY,
        "spawn-protection": str(max(0, int(SPAWN_PROTECTION))),
        "motd": str(MOTD).replace("\n", " ").replace("\r", " ").strip() or "Fabric 26.3 Server",
        "view-distance": str(max(3, min(32, int(VIEW_DISTANCE)))), "simulation-distance": str(max(3, min(32, int(SIMULATION_DISTANCE)))),
        "entity-broadcast-range-percentage": str(max(10, min(1000, int(ENTITY_BROADCAST_RANGE_PCT)))),
        "pause-when-empty-seconds": pause_sec_val, "max-tick-time": str(int(MAX_TICK_TIME_MS)),
        "region-file-compression": REGION_FILE_COMPRESSION, "sync-chunk-writes": b2s(SYNC_CHUNK_WRITES),
        "network-compression-threshold": str(int(NETWORK_COMPRESSION_THRESHOLD)), "rate-limit": str(max(0, int(RATE_LIMIT_PACKETS))),
        "chat-spam-threshold-seconds": str(max(0, int(CHAT_SPAM_THRESHOLD_SEC))), "command-spam-threshold-seconds": str(max(0, int(COMMAND_SPAM_THRESHOLD_SEC))),
        "enable-status": b2s(ENABLE_STATUS), "server-port": str(max(1, min(65534, int(SERVER_PORT)))),
        "enable-rcon": b2s(en_rcon), "rcon.port": str(max(1, min(65534, int(RCON_PORT)))), "rcon.password": rcon_pass,
        "enable-query": b2s(ENABLE_QUERY), "query.port": str(max(1, min(65534, int(QUERY_PORT)))),
        "resource-pack": str(RESOURCE_PACK_URL).strip(), "resource-pack-sha1": rp_sha1,
        "require-resource-pack": b2s(REQUIRE_RESOURCE_PACK), "resource-pack-prompt": str(RESOURCE_PACK_PROMPT).replace("\n", " ").strip(),
    }
    if EXTRA_SERVER_PROPERTIES.strip():
        for pair in re.split(r"[;\n]+|,\s*(?=[A-Za-z0-9._-]+\s*=)", EXTRA_SERVER_PROPERTIES.strip()):
            if "=" in pair:
                ek, ev = pair.split("=", 1); ek = ek.strip()
                if ek and ek not in REMOVED_KEYS: ui_props[ek] = ev.strip()

    ui_rules = {
        "pvp": bool(PVP_ENABLED), "allow_entering_nether_using_portals": bool(ALLOW_NETHER_PORTALS),
        "spawn_monsters": bool(SPAWN_MONSTERS), "command_blocks_work": bool(ENABLE_COMMAND_BLOCKS),
        "keep_inventory": bool(KEEP_INVENTORY), "mob_griefing": bool(MOB_GRIEFING),
        "players_sleeping_percentage": max(0, min(100, int(PLAYERS_SLEEPING_PERCENTAGE))),
    }
    gc_f = ["-XX:+UseZGC"] if GC_PROFILE.startswith("ZGC") else ["-XX:+UseG1GC", "-XX:G1HeapRegionSize=16M"]
    ex_f = shlex.split(EXTRA_JVM_FLAGS.strip()) if EXTRA_JVM_FLAGS.strip() else []
    ui_ram = {"mem_flags": [f"-Xms{smin}G", f"-Xmx{smax}G"], "gc_flags": gc_f, "extra_jvm_flags": ex_f}

    form_sig = hashlib.md5(json.dumps({"p": ui_props, "r": ui_rules, "m": ui_ram, "i": IDLE_POWER_MODE}, sort_keys=True).encode()).hexdigest()
    prev_sig = _read_json(FORM_HASH_FILE, {}).get("sig")
    form_changed = (form_sig != prev_sig)
    _write_json(FORM_HASH_FILE, {"sig": form_sig, "idle_mode": IDLE_POWER_MODE})

    if (UPDATE_JVM_RAM_CONFIG and form_changed) or not os.path.exists(LAUNCH_CFG):
        _write_json(LAUNCH_CFG, ui_ram, indent=2)
    if (APPLY_UI_SETTINGS_TO_CONFIG and form_changed) or not os.path.exists(GAMERULES_CFG):
        _write_json(GAMERULES_CFG, ui_rules, indent=2)

    existing_p = {}
    if os.path.exists(PROPS_FILE):
        with open(PROPS_FILE, "r", errors="replace") as pf_in:
            for ln in pf_in:
                if "=" in ln and not ln.strip().startswith("#"): k, v = ln.strip().split("=", 1); existing_p[k.strip()] = v.strip()

    if not os.path.exists(PROPS_FILE) or RESET_PROPERTIES_TO_CLEAN_26_3_DEFAULTS or (APPLY_UI_SETTINGS_TO_CONFIG and form_changed):
        if os.path.exists(PROPS_FILE): shutil.copy2(PROPS_FILE, PROPS_FILE + ".bak")
        final_p = dict(DEFAULTS_26_3)
        if not RESET_PROPERTIES_TO_CLEAN_26_3_DEFAULTS:
            final_p.update({k: v for k, v in existing_p.items() if k not in REMOVED_KEYS})
        if APPLY_UI_SETTINGS_TO_CONFIG or not os.path.exists(PROPS_FILE): final_p.update(ui_props)
        with open(PROPS_FILE, "w") as pf:
            pf.write("# Minecraft 26.3 Fabric Server Properties\n")
            for k in sorted(final_p): pf.write(f"{k}={final_p[k]}\n")
    else:
        print("  -> Colab Form unchanged — preserved existing/Phone-App server settings!")

    if ENABLE_BEDROCK_CROSSPLAY:
        _nxs_cfg = _get_playit_nxs()
        if os.path.exists(GEYSER_YML):
            if _nxs_cfg or APPLY_UI_SETTINGS_TO_CONFIG:
                patch_geyser_yml(_nxs_cfg, BEDROCK_PORT)
        elif _nxs_cfg:
            _write_json(PENDING_GEYSER, {"raw": _nxs_cfg, "port": BEDROCK_PORT})

# ==============================================================================
# PHASE 2: PLAYIT.GG SETUP, RESET/CLAIM & RECONNECT
# ==============================================================================
if not os.path.exists("/opt/playit/playitd"):
    print("[5/5] Installing Playit.gg (non-systemd)...")
    os.makedirs("/usr/share/keyrings", exist_ok=True)
    subprocess.run(["curl", "-fsSL", "https://packages.playit.gg/keys/playit.gpg", "-o", "/tmp/p.gpg"], check=True)
    subprocess.run(["gpg", "--batch", "--yes", "--dearmor", "-o", "/usr/share/keyrings/playit.gpg", "/tmp/p.gpg"], check=True)
    os.remove("/tmp/p.gpg")
    subprocess.run(["curl", "-fsSL", "-o", "/etc/apt/sources.list.d/playit.list", "https://packages.playit.gg/repo-files/playit-debian.list"], check=True)
    subprocess.run(["apt-get", "update", "-qq"], check=True)
    with tempfile.TemporaryDirectory() as td:
        subprocess.run(["apt-get", "download", "playit"], cwd=td, check=True)
        subprocess.run(["dpkg-deb", "-x", [f"{td}/{f}" for f in os.listdir(td) if f.endswith(".deb")][0], "/"], check=True)

PLAYITD = "/opt/playit/playitd" if os.path.exists("/opt/playit/playitd") else shutil.which("playitd")
PLAYIT_CLI = shutil.which("playit") or "/opt/playit/playit"

def start_playit(action="Auto (Connect / Restore Saved Tunnel)", secret_in="", reset_flag=False):
    def _kill():
        for s in ("playit-claim", "playit"):
            if is_up(s): subprocess.run(["tmux", "kill-session", "-t", s], check=False)
        if os.path.exists(SOCK): os.remove(SOCK)

    if action == "Stop Playit Tunnel": _kill(); return "Playit tunnel stopped."
    force_claim = (action == "Reset Saved Key & Generate New Claim Link")
    if reset_flag or force_claim:
        _kill()
        for p in (DRV_SECRET, DRV_TOML, ETC_TOML, ROOT_TOML):
            if os.path.exists(p): os.remove(p)

    sec = "" if force_claim else secret_in.strip().strip('"').strip("'").removeprefix("SECRET_KEY=").strip()
    if sec and not re.fullmatch(r"[A-Za-z0-9_-]{24,128}", sec): raise ValueError("Invalid PLAYIT_SECRET.")
    if action.startswith("Auto") and not reset_flag and not sec and is_up("playit"): return "Playit already running."
    _kill()
    if sec:
        with open(DRV_SECRET, "w", encoding="utf-8") as sf: sf.write(sec + "\n")
        subprocess.run(["tmux", "new-session", "-d", "-s", "playit", f"{shlex.quote(PLAYITD)} --secret {shlex.quote(sec)} --socket-path {SOCK}"], check=True)
    elif os.path.exists(DRV_SECRET) and os.path.getsize(DRV_SECRET) > 0:
        with open(DRV_SECRET, "r", encoding="utf-8") as sf: sv = sf.read().strip()
        subprocess.run(["tmux", "new-session", "-d", "-s", "playit", f"{shlex.quote(PLAYITD)} --secret {shlex.quote(sv)} --socket-path {SOCK}"], check=True)
    elif os.path.exists(DRV_TOML) and os.path.getsize(DRV_TOML) > 0:
        os.makedirs("/etc/playit", exist_ok=True); shutil.copy2(DRV_TOML, ETC_TOML)
        subprocess.run(["tmux", "new-session", "-d", "-s", "playit", f"{shlex.quote(PLAYITD)} --secret-path {shlex.quote(ETC_TOML)} --socket-path {SOCK}"], check=True)
    else:
        os.makedirs("/etc/playit", exist_ok=True)
        subprocess.run(["tmux", "new-session", "-d", "-s", "playit", f"{shlex.quote(PLAYITD)} --secret-path {shlex.quote(ETC_TOML)} --socket-path {SOCK}"], check=True)
        for _ in range(20):
            if os.path.exists(SOCK): break
            time.sleep(0.5)
        subprocess.run(["tmux", "new-session", "-d", "-s", "playit-claim", "-x", "160", "-y", "40", f"{shlex.quote(PLAYIT_CLI)} --socket-path {SOCK}"], check=True)
        curl_u, ansi = None, re.compile(r"\x1b\[[0-9;?]*[A-Za-z]")
        for _ in range(40):
            txt = ansi.sub("", subprocess.run(["tmux", "capture-pane", "-pt", "playit-claim", "-J", "-S", "-200"], capture_output=True, text=True).stdout or "")
            m = re.search(r"https://playit\.gg/claim/[A-Za-z0-9_-]+", txt)
            if m: curl_u = m.group(0); break
            time.sleep(0.5)
        if not curl_u: _kill(); raise RuntimeError("Could not capture Playit claim URL.")
        print("CLAIM URL:", curl_u)
        display(HTML(f'<div style="padding:12px;background:#163824;border:1px solid #2ea043;border-radius:10px;color:#56d364;margin:8px 0;"><b>Open to Claim Playit Agent (120s):</b> <a href="{curl_u}" target="_blank" style="color:#79c0ff;font-size:15px;">{curl_u}</a></div>'))
        for _ in range(120):
            if os.path.exists(ETC_TOML) and os.path.getsize(ETC_TOML) > 10: time.sleep(0.5); break
            time.sleep(1)
        else: _kill(); raise TimeoutError("Timed out waiting for Playit claim approval.")
        subprocess.run(["tmux", "kill-session", "-t", "playit-claim"], check=False)
        shutil.copy2(ETC_TOML, DRV_TOML)
    return "Playit tunnel started."

if mc_live_on_entry:
    if not is_up("playit"): start_playit("Auto (Connect / Restore Saved Tunnel)", "", False)
else:
    print("[5/5] Connecting Playit.gg tunnel...")
    start_playit(PLAYIT_ACTION, PLAYIT_SECRET, RESET_SAVED_PLAYIT)
    time.sleep(2)

# ==============================================================================
# PHASE 3: CORE ACTIONS, CACHED TELEMETRY, HISTORY & SNAPSHOTS
# ==============================================================================
action_lock, data_lock, tunnel_lock = threading.Lock(), threading.Lock(), threading.Lock()
hist_tps, hist_cpu, hist_ram = collections.deque(maxlen=60), collections.deque(maxlen=60), collections.deque(maxlen=60)
_cache = {"t_slow": 0.0, "world_mb": 0.0, "mods": [], "snap_cnt": 0, "snap_mb": 0.0, "snap_latest": "None",
          "fast_bk_latest": "None", "hourly_bk_latest": "None",
          "t_playit": 0.0, "p_st": "Offline", "p_tun": "—", "t_hist": 0.0}

state = {
    "exit_loop": False, "shutdown_at": None, "shutdown_expected": False, "was_up": is_up("mc"),
    "rules_applied": False, "start_t": time.monotonic(), "last_bk_t": time.monotonic(),
    "last_fast_bk_t": time.monotonic(), "last_hourly_bk_t": time.monotonic(),
    "last_real_player_t": time.monotonic(), "last_boot_chk_t": 0.0, "last_cf_chk_t": time.monotonic(),
    "empty_autostop_min": 40 if IDLE_POWER_MODE.startswith("Auto-Stop") else 0,
    "auto_backup": FAST_BACKUP_MINUTES > 0 or HOURLY_BACKUP_MINUTES > 0, "newest_top": False,
    "last_tps": None, "last_mspt": None, "discord_log_pos": 0, "last_discord_chk_t": 0.0,
    "status_msg": "Control Center active.", "status_col": "#2dd4bf",
    "popout_base": "", "popout_url": "", "popout_note": "",
    "site_sync_status": "idle", "site_sync_host": "", "site_sync_at": "",
    "site_sync_url": "", "site_sync_last_url": "", "site_sync_last_try": 0.0,
    "site_sync_msg": "", "site_sync_busy": False, "ui_dirty": False,
    "stop_warned": False, "last_restart_t": time.monotonic(), "last_weather_t": time.monotonic(), "last_announce_t": time.monotonic(),
    "last_gist_snap_t": time.monotonic(),
}
_init_disc = (_read_json(LAUNCH_CFG, {}) or {}).get("discord") or {}
state["discord_notify_join_leave"] = bool(_init_disc.get("join_leave", DISCORD_NOTIFY_JOIN_LEAVE))
state["discord_notify_backups"] = bool(_init_disc.get("backups", DISCORD_NOTIFY_BACKUPS))
state["discord_notify_lifecycle"] = bool(_init_disc.get("lifecycle", True))
state["chat_archive_enabled"] = bool(_init_disc.get("chat_archive_enabled", True))
state["chat_archive_channel_id"] = str(_init_disc.get("chat_archive_channel_id") or "").strip()
state["chat_archive_webhook_url"] = str(_init_disc.get("chat_archive_webhook_url") or "").strip()
state["chat_archive_include_presence"] = bool(_init_disc.get("chat_archive_include_presence", DISCORD_CHAT_ARCHIVE_INCLUDE_PRESENCE))
if state["was_up"] and os.path.exists(LATEST_LOG):
    state["discord_log_pos"] = os.path.getsize(LATEST_LOG)
    with open(LATEST_LOG, "rb") as _lf:
        if b"Done (" in _lf.read(512 * 1024): state["rules_applied"] = True

def send_cmd(cmd):
    clean = cmd.strip().lstrip("/")
    if not clean: return []
    if not is_up("mc"): raise RuntimeError("Server is offline.")
    cmds = (["spark tps", "tick query"] if clean.lower() == "tps" and has_spark() else ["tick query"] if clean.lower() == "tps" else [clean])
    for c in cmds:
        subprocess.run(["tmux", "send-keys", "-t", "mc", "-l", c], check=True)
        subprocess.run(["tmux", "send-keys", "-t", "mc", "Enter"], check=True)
    return cmds

def read_props():
    d = {}
    if os.path.exists(PROPS_FILE):
        with open(PROPS_FILE, "r", errors="replace") as pf:
            for ln in pf:
                if "=" in ln and not ln.strip().startswith("#"): k, v = ln.strip().split("=", 1); d[k.strip()] = v.strip()
    return d

def _vi(n):
    out, n = bytearray(), n & 0xFFFFFFFF
    while True:
        b = n & 0x7F; n >>= 7; out.append(b | 0x80 if n else b)
        if not n: return bytes(out)

def _rvi(s):
    v = 0
    for i in range(5):
        b = s.recv(1)[0]; v |= (b & 0x7F) << (7 * i)
        if not (b & 0x80): return v
    raise ValueError

def ping_slp(port=25565):
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=1.0) as s:
            s.settimeout(1.2)
            hs = b"\x00\x00\x09127.0.0.1" + struct.pack(">H", port) + b"\x01"
            s.sendall(_vi(len(hs)) + hs + b"\x01\x00")
            t0 = time.monotonic(); _ = _rvi(s); _ = _rvi(s); jl = _rvi(s)
            buf = bytearray()
            while len(buf) < jl: buf.extend(s.recv(jl - len(buf)))
            p = json.loads(buf.decode("utf-8", errors="replace")); pl = p.get("players", {})
            return {"ok": True, "ms": round((time.monotonic()-t0)*1000, 1), "on": pl.get("online", 0), "max": pl.get("max", 0),
                    "names": [x.get("name", "?") for x in pl.get("sample", []) if isinstance(x, dict)]}
    except Exception: return {"ok": False}

def _snapshot_ledger_into_world(lvl):
    wpath = f"{WORK_DIR}/{lvl}"
    if not os.path.isdir(wpath):
        return None
    try:
        src_db = _find_ledger_db()
    except Exception:
        src_db = ""
    if not src_db or not os.path.isfile(src_db):
        return None
    dst_db = os.path.join(wpath, "ledger_snapshot.sqlite")
    tmp_dst = dst_db + ".tmp"
    src_conn = dst_conn = None
    try:
        if os.path.exists(tmp_dst):
            os.remove(tmp_dst)
        src_conn = sqlite3.connect(f"file:{src_db}?mode=ro", uri=True, timeout=4.0)
        dst_conn = sqlite3.connect(tmp_dst, timeout=4.0)
        src_conn.backup(dst_conn)
        dst_conn.close(); dst_conn = None
        src_conn.close(); src_conn = None
        os.replace(tmp_dst, dst_db)
        return dst_db
    except Exception:
        try:
            if os.path.exists(tmp_dst):
                os.remove(tmp_dst)
        except OSError:
            pass
        return None
    finally:
        if dst_conn is not None:
            try: dst_conn.close()
            except Exception: pass
        if src_conn is not None:
            try: src_conn.close()
            except Exception: pass

def _create_temp_world_archive(lvl):
    wpath = f"{WORK_DIR}/{lvl}"
    if not os.path.isdir(wpath): return None
    tmp_arc = "/tmp/mc_world_snap.tar.gz"
    if os.path.exists(tmp_arc): os.remove(tmp_arc)
    ledger_snap = _snapshot_ledger_into_world(lvl)
    try:
        subprocess.run(["tar", "-czf", tmp_arc, "-C", WORK_DIR, lvl], check=True)
    finally:
        if ledger_snap and os.path.exists(ledger_snap):
            try: os.remove(ledger_snap)
            except OSError: pass
    return tmp_arc

def _snapshot_tier_from_name(fn):
    low = str(fn or "").lower()
    if low.startswith("pre_restore_"): return "pre_restore"
    if low.startswith("hourly_"): return "hourly"
    if low.startswith("fast_"): return "fast"
    return "legacy"

def _snapshot_tier_label(tier):
    if tier == "fast": return f"Fast ({int(FAST_BACKUP_MINUTES)}m)"
    if tier == "hourly": return f"Hourly ({int(HOURLY_BACKUP_MINUTES)}m)"
    if tier == "pre_restore": return "Pre-Restore"
    return "Snapshot"

def _commit_snapshot(tmp_arc, lvl, is_pre_restore=False, tier="fast"):
    if not tmp_arc or not os.path.exists(tmp_arc): return None
    target_dir = PRE_RESTORE_DIR if is_pre_restore else SNAPSHOT_DIR
    os.makedirs(target_dir, exist_ok=True)
    stamp = datetime.datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
    norm_tier = "pre_restore" if is_pre_restore else ("hourly" if tier == "hourly" else "fast")
    pfx = "pre_restore_" if is_pre_restore else f"{norm_tier}_"
    dest_tmp = f"{target_dir}/{pfx}{lvl}_{stamp}.tar.gz.tmp"
    dest_fin = f"{target_dir}/{pfx}{lvl}_{stamp}.tar.gz"
    shutil.move(tmp_arc, dest_tmp); os.replace(dest_tmp, dest_fin)
    if is_pre_restore:
        snaps = sorted([f for f in os.listdir(target_dir) if f.endswith(".tar.gz")], key=lambda fn: os.path.getmtime(f"{target_dir}/{fn}"))
        while len(snaps) > 2:
            oldest = snaps.pop(0)
            try: os.remove(f"{target_dir}/{oldest}")
            except OSError: pass
    else:
        # Keep exactly 1 latest snapshot per tier (fast = 5m disconnect safety, hourly = 1h grief catch)
        same_tier = sorted(
            [f for f in os.listdir(target_dir) if f.endswith(".tar.gz") and _snapshot_tier_from_name(f) == norm_tier],
            key=lambda fn: os.path.getmtime(f"{target_dir}/{fn}"),
        )
        while len(same_tier) > 1:
            oldest = same_tier.pop(0)
            try: os.remove(f"{target_dir}/{oldest}")
            except OSError: pass
        # Clean up extra legacy un-tiered files so Drive holds cleanly 2 active snapshots
        extra_keep = max(2, int(MAX_ROLLING_SNAPSHOTS))
        all_snaps = sorted([f for f in os.listdir(target_dir) if f.endswith(".tar.gz")], key=lambda fn: os.path.getmtime(f"{target_dir}/{fn}"))
        while len(all_snaps) > extra_keep:
            cand = next((f for f in all_snaps if _snapshot_tier_from_name(f) == "legacy"), None)
            if not cand: break
            all_snaps.remove(cand)
            try: os.remove(f"{target_dir}/{cand}")
            except OSError: pass
    _cache["t_slow"] = 0.0
    return os.path.basename(dest_fin)

def sync_configs_to_drive():
    if not os.path.ismount("/content/drive"): return
    for fp in (PROPS_FILE, LAUNCH_CFG, GAMERULES_CFG, GEYSER_YML, WAYPOINTS_CFG, SCHEDULES_CFG, TRAILS_CFG):
        if os.path.exists(fp):
            dst = os.path.join(DRIVE_DIR, os.path.relpath(fp, WORK_DIR))
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy2(fp, dst)

def sync_drive(mode, update_fast=True, update_hourly=False):
    if not os.path.ismount("/content/drive") or not os.path.exists(FABRIC_JAR):
        raise RuntimeError("Safety block: Drive unmounted or fabric-server.jar missing.")
    _run_rsync(["rsync", "-a", "--delete", "--exclude=playit.toml", "--exclude=playit_secret.txt",
                "--exclude=session.lock", "--exclude=.last_sync_meta.json", "--exclude=world_snapshots",
                f"{WORK_DIR}/", f"{DRIVE_DIR}/"])
    ts = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    for p in (SYNC_META, f"{DRIVE_DIR}/.last_sync_meta.json"): _write_json(p, {"timestamp": ts, "mode": mode})
    now_m = time.monotonic()
    state["last_bk_t"] = now_m
    if update_fast: state["last_fast_bk_t"] = now_m
    if update_hourly: state["last_hourly_bk_t"] = now_m
    return ts

def _flush_world_save_locked(wait_iters=12, step_sec=0.35):
    pos = os.path.getsize(LATEST_LOG) if os.path.exists(LATEST_LOG) else 0
    send_cmd("save-all flush")
    for _ in range(wait_iters):
        time.sleep(step_sec)
        if os.path.exists(LATEST_LOG):
            with open(LATEST_LOG, "rb") as lf:
                lf.seek(pos)
                if b"Saved the game" in lf.read(): return True
    return False

def live_backup(mode="live_backup", tier="fast"):
    with action_lock:
        lvl = read_props().get("level-name", "world") or "world"
        was_up, off, tmp_arc = is_up("mc"), False, None
        eff_tier = "hourly" if tier == "hourly" else "fast"
        try:
            if was_up:
                send_cmd("save-off"); off = True; time.sleep(1)
                _flush_world_save_locked(16, 0.5)
            tmp_arc = _create_temp_world_archive(lvl)
            ts = sync_drive(mode, update_fast=True, update_hourly=(eff_tier == "hourly"))
        finally:
            if off and is_up("mc"): send_cmd("save-on")
        saved_fn = _commit_snapshot(tmp_arc, lvl, is_pre_restore=False, tier=eff_tier)
        # Ensure an hourly anchor exists immediately on first manual/fast backup
        has_hourly = os.path.isdir(SNAPSHOT_DIR) and any(_snapshot_tier_from_name(f) == "hourly" and f.endswith(".tar.gz") for f in os.listdir(SNAPSHOT_DIR))
        if eff_tier == "fast" and not has_hourly and saved_fn:
            src_fp = os.path.join(SNAPSHOT_DIR, saved_fn)
            if os.path.isfile(src_fp):
                stamp_h = datetime.datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
                dst_h = os.path.join(SNAPSHOT_DIR, f"hourly_{lvl}_{stamp_h}.tar.gz")
                try:
                    shutil.copy2(src_fp, dst_h)
                    state["last_hourly_bk_t"] = time.monotonic()
                    _cache["t_slow"] = 0.0
                except OSError:
                    pass
        cnt = len([f for f in os.listdir(SNAPSHOT_DIR) if f.endswith(".tar.gz")]) if os.path.isdir(SNAPSHOT_DIR) else 0
        tier_lbl = _snapshot_tier_label(eff_tier)
        send_discord(f"💾 {tier_lbl} Snapshot Synced", f"Mode: `{mode}`\nFile: `{saved_fn or 'saved'}`\nSlots: **{cnt}/2** (Fast {FAST_BACKUP_MINUTES}m + Hourly {HOURLY_BACKUP_MINUTES}m) at `{ts}`", 0x10B981, category="backups")
        return f"{tier_lbl} backup synced ({cnt}/2 slots) at {ts}."

def start_srv():
    with action_lock:
        if is_up("mc"): return "Server is already running."
        cfg = _read_json(LAUNCH_CFG, {})
        mem, gc, ex = cfg.get("mem_flags", ["-Xms4G", "-Xmx7G"]), cfg.get("gc_flags", ["-XX:+UseG1GC", "-XX:G1HeapRegionSize=16M"]), cfg.get("extra_jvm_flags", [])
        for p in (LATEST_LOG, BOOT_LOG):
            if os.path.exists(p): os.remove(p)
        cmd = " ".join([shlex.quote(JAVA_BIN), *mem, *gc, *[shlex.quote(x) for x in ex], "-jar", "fabric-server.jar", "nogui"])
        subprocess.run(["tmux", "new-session", "-d", "-s", "mc", "-c", WORK_DIR, cmd], check=True)
        subprocess.run(["tmux", "pipe-pane", "-t", "mc", "-o", f"cat >> {BOOT_LOG}"], check=False)
        state["rules_applied"], state["shutdown_expected"], state["was_up"] = False, False, True
        state["shutdown_at"], state["last_tps"], state["last_mspt"], state["discord_log_pos"], state["stop_warned"] = None, None, None, 0, False
        state["last_real_player_t"] = state["last_restart_t"] = time.monotonic()
        return f"Started server ({' '.join(mem + gc)}). Watching live boot..."

def stop_srv(do_sync=False, mode="stop_sync"):
    with action_lock:
        lvl = read_props().get("level-name", "world") or "world"
        state["shutdown_expected"] = True
        if is_up("mc"):
            send_cmd("save-all"); time.sleep(2); send_cmd("stop")
            for _ in range(60):
                if not is_up("mc"): break
                time.sleep(1)
            if is_up("mc"): raise TimeoutError("Server did not exit within 60s.")
        state["was_up"], state["last_tps"], state["last_mspt"] = False, None, None
        if do_sync:
            tmp_arc = _create_temp_world_archive(lvl)
            ts = sync_drive(mode)
            _commit_snapshot(tmp_arc, lvl, is_pre_restore=False)
            sync_gist_snapshot()
            if ALSO_STOP_PLAYIT_ON_SHUTDOWN and shutil.which("tmux"):
                for s in ("playit-claim", "playit"):
                    if is_up(s): subprocess.run(["tmux", "kill-session", "-t", s], check=False)
                if os.path.exists(SOCK): os.remove(SOCK)
            send_discord("🛑 Server Stopped & Synced", f"Mode: `{mode}`\nWorld synced to Google Drive at `{ts}`.", 0xF59E0B)
            state["shutdown_at"] = time.monotonic() + 2.5
            return f"Stopped & synced (+ snapshot) to Drive at {ts}. Safe to close Colab!"
        return "Server stopped cleanly (Drive untouched)."

def has_real_players(slp):
    if not slp.get("ok"): return False
    on = int(slp.get("on", 0) or 0)
    if on <= 0: return False
    names = slp.get("names", [])
    if not names: return True
    if any(n.lower() != "playitprobe" for n in names): return True
    return on > 1

def collect_state(role="admin", log_limit=None):
    with data_lock:
        now = time.monotonic()
        props = read_props()
        port, lvl = int(props.get("server-port", "25565") or 25565), props.get("level-name", "world") or "world"
        mc_up = is_up("mc")
        slp = ping_slp(port) if mc_up else {"ok": False}
        if mc_up and slp.get("ok") and has_real_players(slp): state["last_real_player_t"] = now

        j_rss_mb, j_cpu, j_up, j_heap = 0.0, None, "—", "—"
        if mc_up:
            for line in subprocess.run(["ps", "-C", "java", "-o", "pid=,rss=,etime=,%cpu=,args="], capture_output=True, text=True).stdout.splitlines():
                if "fabric-server.jar" in line:
                    parts = line.strip().split(None, 4)
                    if len(parts) >= 5:
                        j_rss_mb, j_up, j_cpu = int(parts[1]) / 1024.0, parts[2], round(float(parts[3]), 1)
                        j_heap = " ".join(a for a in parts[4].split() if a.startswith(("-Xms", "-Xmx"))) or "—"
                    break

        mt = ma = 0.0
        with open("/proc/meminfo", "r", encoding="utf-8") as mf:
            for ln in mf:
                if ln.startswith("MemTotal:"): mt = int(ln.split()[1]) / 1048576
                elif ln.startswith("MemAvailable:"): ma = int(ln.split()[1]) / 1048576
        vm_used = max(0.0, mt - ma)
        vm_pct = round((vm_used / mt * 100.0) if mt > 0 else 0.0, 1)
        load1, load5, _ = os.getloadavg()
        cpus = os.cpu_count() or 1
        ssd_free = round(shutil.disk_usage(WORK_DIR).free / (1024**3), 1)

        if now - _cache["t_slow"] > 15.0:
            _cache["t_slow"] = now
            wpath = f"{WORK_DIR}/{lvl}"
            _cache["world_mb"] = round(sum(os.path.getsize(f"{r}/{fn}") for r, _, fs in os.walk(wpath) for fn in fs) / 1048576, 1) if os.path.exists(wpath) else 0.0
            managed = _read_json(MANAGED_FILE, {})
            by_file = {v.get("filename"): (k, v.get("version_type", "custom")) for k, v in managed.items() if isinstance(v, dict)}
            mlist = []
            if os.path.isdir(MODS_DIR):
                for fn in sorted(os.listdir(MODS_DIR)):
                    if not (fn.endswith(".jar") or fn.endswith(".jar.disabled")): continue
                    enabled = fn.endswith(".jar")
                    base_fn = fn[:-9] if not enabled else fn
                    slug, chan = by_file.get(base_fn, by_file.get(fn, (base_fn.split("-")[0], "custom")))
                    mlist.append({"name": slug, "file": fn, "channel": chan.upper(), "mb": round(os.path.getsize(f"{MODS_DIR}/{fn}")/1048576, 2), "enabled": enabled})
            _cache["mods"] = mlist
            snaps = sorted([f for f in os.listdir(SNAPSHOT_DIR) if f.endswith(".tar.gz")], key=lambda fn: os.path.getmtime(f"{SNAPSHOT_DIR}/{fn}")) if os.path.isdir(SNAPSHOT_DIR) else []
            _cache["snap_cnt"] = len(snaps)
            _cache["snap_mb"] = round(sum(os.path.getsize(f"{SNAPSHOT_DIR}/{fn}") for fn in snaps) / 1048576, 1)
            _cache["snap_latest"] = datetime.datetime.fromtimestamp(os.path.getmtime(f"{SNAPSHOT_DIR}/{snaps[-1]}")).strftime("%H:%M") if snaps else "None"
            fast_list = [f for f in snaps if _snapshot_tier_from_name(f) == "fast"]
            hourly_list = [f for f in snaps if _snapshot_tier_from_name(f) == "hourly"]
            _cache["fast_bk_latest"] = datetime.datetime.fromtimestamp(os.path.getmtime(f"{SNAPSHOT_DIR}/{fast_list[-1]}")).strftime("%H:%M") if fast_list else "None"
            _cache["hourly_bk_latest"] = datetime.datetime.fromtimestamp(os.path.getmtime(f"{SNAPSHOT_DIR}/{hourly_list[-1]}")).strftime("%H:%M") if hourly_list else "None"

        if now - _cache["t_playit"] > 10.0:
            _cache["t_playit"] = now
            if is_up("playit"):
                p_st_out = subprocess.run([PLAYIT_CLI, "--socket-path", SOCK, "status"], capture_output=True, text=True).stdout or ""
                p_txt = subprocess.run(["tmux", "capture-pane", "-pt", "playit", "-S", "-60"], capture_output=True, text=True).stdout or ""
                recent_errs = sum(1 for l in [x for x in p_txt.splitlines() if x.strip()][-12:] if "SessionNotSetup" in l)
                _cache["p_st"] = "Connected" if ("running" in p_st_out.lower() or ("playit connected" in p_txt and recent_errs < 3)) else ("Reconnecting" if recent_errs >= 3 else "Starting")
                m_t = re.search(r"tunnel_count=(\d+)", p_txt)
                _cache["p_tun"] = m_t.group(1) if m_t else "—"
            else:
                _cache["p_st"], _cache["p_tun"] = "Offline", "—"

        full_log = ""
        if os.path.exists(LATEST_LOG):
            with open(LATEST_LOG, "rb") as lf:
                sz = os.path.getsize(LATEST_LOG)
                if sz > 2 * 1024 * 1024: lf.seek(sz - 2 * 1024 * 1024)
                full_log = lf.read().decode("utf-8", "replace")
        suppressed_set = set(_suppressed_probe_lines) if "_suppressed_probe_lines" in globals() else set()
        all_lines = [ln for ln in full_log.splitlines() if ln not in suppressed_set]
        tps = mspt = None
        recent_lines = all_lines[-200:]
        for idx, raw_ln in enumerate(recent_lines):
            ln = _strip_mc_codes(raw_ln)
            m = re.search(r"Average time per tick:\s*([0-9.]+)\s*ms", ln)
            if m:
                mspt = round(float(m.group(1)), 1)
                tps = min(20.0, round(1000.0 / max(mspt, 0.01), 1))
            m2 = re.search(r"TPS from last 5s.*?:\s*([0-9.*]+)", ln)
            if m2:
                try: tps = round(float(m2.group(1).lstrip("*")), 1)
                except ValueError: pass
            elif "TPS from last 5s" in ln and idx + 1 < len(recent_lines):
                nxt = _strip_mc_codes(recent_lines[idx + 1])
                m3 = re.search(r"([0-9]+(?:\.[0-9]+)?)", nxt)
                if m3:
                    try: tps = round(float(m3.group(1)), 1)
                    except ValueError: pass
        if mc_up:
            if tps is not None: state["last_tps"] = tps
            else: tps = state.get("last_tps")
            if mspt is not None: state["last_mspt"] = mspt
            else: mspt = state.get("last_mspt")
        else:
            state["last_tps"], state["last_mspt"] = None, None

        if now - _cache["t_hist"] >= 10.0:
            _cache["t_hist"] = now
            if mc_up:
                hist_tps.append(tps if tps is not None else 20.0)
                hist_cpu.append(j_cpu if j_cpu is not None else 0.0)
                hist_ram.append(vm_pct)

        boot_txt = ""
        if os.path.exists(LATEST_LOG) and os.path.getsize(LATEST_LOG) > 2 * 1024 * 1024:
            with open(LATEST_LOG, "rb") as lf: boot_txt = lf.read(160 * 1024).decode("utf-8", "replace")
        log_search_txt = (boot_txt + full_log) if boot_txt else full_log
        has_g = any(m["name"] == "geyser" for m in _cache["mods"])
        tr_st = "nethernet"
        if os.path.exists(GEYSER_YML):
            with open(GEYSER_YML, "r", errors="replace") as gf:
                m_tr = re.search(r"transport:\s*(\S+)", gf.read())
            if m_tr: tr_st = m_tr.group(1)
        if not has_g: b_state = "Not Installed"
        elif not mc_up: b_state = "Offline"
        elif "Registered with the external signaling service" in log_search_txt: b_state = "NetherNet Online"
        elif "Started Geyser" in log_search_txt: b_state = "No NXS Link"
        else: b_state = "Booting..."

        eff_lines = max(50, min(1000, int(log_limit))) if log_limit else max(50, min(1000, int(CONSOLE_LINES)))
        if all_lines:
            log_lines = all_lines[-eff_lines:]
            err_c, warn_c, info_c, tot_c = sum(1 for l in all_lines if "/ERROR]" in l or "Exception" in l), sum(1 for l in all_lines if "/WARN]" in l), sum(1 for l in all_lines if "/INFO]" in l), len(all_lines)
        elif mc_up and os.path.exists(BOOT_LOG):
            with open(BOOT_LOG, "r", errors="replace") as bf:
                raw_b = [f"[Boot] {l}" for l in bf.read().splitlines() if l.strip()]
            log_lines, err_c, warn_c, info_c, tot_c = raw_b[-eff_lines:], 0, 0, len(raw_b), len(raw_b)
        else:
            log_lines, err_c, warn_c, info_c, tot_c = ["(Server offline — click ▶ Start to boot)"], 0, 0, 0, 0

        next_fast_bk = f"{max(0, int(FAST_BACKUP_MINUTES - (now - state.get('last_fast_bk_t', state['last_bk_t']))/60))}m" if (state["auto_backup"] and FAST_BACKUP_MINUTES > 0 and mc_up) else ("Paused" if not state["auto_backup"] else "Off")
        next_hourly_bk = f"{max(0, int(HOURLY_BACKUP_MINUTES - (now - state.get('last_hourly_bk_t', state['last_bk_t']))/60))}m" if (state["auto_backup"] and HOURLY_BACKUP_MINUTES > 0 and mc_up) else ("Paused" if not state["auto_backup"] else "Off")
        next_bk = next_fast_bk
        rem_stop = f"{max(0.0, float(AUTO_STOP_BEFORE_HOURS) - (now - state['start_t'])/3600):.1f}h" if AUTO_STOP_BEFORE_HOURS > 0 else "Off"
        pause_cfg = props.get("pause-when-empty-seconds", "60")
        if state["empty_autostop_min"] > 0:
            idle_lbl = ("40m Stop (Active)" if has_real_players(slp) else f"Empty Stop: {max(0, int(state['empty_autostop_min'] - (now - state['last_real_player_t']) / 60))}m") if (mc_up and slp.get("ok")) else "40m Auto-Stop"
        elif pause_cfg in ("-1", "0"): idle_lbl = "Always Run"
        else: idle_lbl = f"Pause ({pause_cfg}s)"

        last_sync = _read_json(SYNC_META, {}).get("timestamp", "Not yet")
        status_str = "ONLINE" if (mc_up and slp.get("ok")) else ("BOOTING" if mc_up else "OFFLINE")
        players_list = [n for n in slp.get("names", []) if n.lower() != "playitprobe"] if slp.get("ok") else []

        return {
            "status": status_str, "online": slp.get("on", 0) if slp.get("ok") else 0,
            "max": slp.get("max", int(props.get("max-players", "20") or 20)), "players": players_list,
            "ping_ms": slp.get("ms") if slp.get("ok") else None,
            "auth": "Official" if props.get("online-mode", "true") == "true" else "Cracked",
            "port": port, "bedrock_port": BEDROCK_PORT,
            "java_address": JAVA_SERVER_ADDRESS, "bedrock_address": BEDROCK_SERVER_ADDRESS, "bedrock_direct_ip": BEDROCK_DIRECT_IP,
            "tps": tps, "mspt": mspt, "cpu": j_cpu, "load1": round(load1, 2), "load5": round(load5, 2), "cpus": cpus,
            "vm_used": round(vm_used, 1), "vm_total": round(mt, 1), "vm_pct": vm_pct,
            "java_rss": f"{j_rss_mb/1024:.2f} GB" if j_rss_mb >= 1024 else f"{j_rss_mb:.0f} MB",
            "heap": j_heap, "uptime": j_up, "ssd_free": ssd_free,
            "world_mb": _cache["world_mb"], "snap_cnt": _cache["snap_cnt"], "snap_mb": _cache["snap_mb"],
            "max_snaps": int(MAX_ROLLING_SNAPSHOTS), "snap_latest": _cache["snap_latest"], "last_sync": last_sync,
            "fast_backup_min": int(FAST_BACKUP_MINUTES), "hourly_backup_min": int(HOURLY_BACKUP_MINUTES),
            "next_fast_bk": next_fast_bk, "next_hourly_bk": next_hourly_bk,
            "fast_bk_latest": _cache.get("fast_bk_latest", "None"), "hourly_bk_latest": _cache.get("hourly_bk_latest", "None"),
            "next_bk": next_bk, "rem_stop": rem_stop, "idle_label": idle_lbl,
            "playit_state": _cache["p_st"], "tunnels": _cache["p_tun"],
            "bedrock_state": b_state, "transport": tr_st, "mods_cnt": len(_cache["mods"]), "mods": _cache["mods"],
            "hist": {"tps": list(hist_tps), "cpu": list(hist_cpu), "ram": list(hist_ram)},
            "auto_backup": state["auto_backup"], "newest_top": state["newest_top"],
            "status_msg": state["status_msg"], "status_col": state["status_col"],
            "api_version": 12,
            "role": role,
            "viewer_url": (f"{state['popout_base']}/?k={urllib.parse.quote(viewer_token)}" if (role == "admin" and state.get("popout_base")) else ""),
            "logs": {"lines": log_lines, "total": tot_c, "err": err_c, "warn": warn_c, "info": info_c},
        }

# ==============================================================================
# PHASE 4: API SERVER (PURE JSON + REDIRECT / + SETTINGS/SNAPSHOTS) & GIST BRIDGE
# ==============================================================================
def run_action_name(act, cmd=""):
    try:
        if act == "cmd":
            c = cmd.strip()
            if not c: return "Enter a command first.", "#8b7eff"
            smart = _try_smart_bedrock_cmd(c)
            if smart is not None:
                return smart
            send_cmd(c); time.sleep(0.35); return f"Sent: {c}", "#8b7eff"
        elif act == "start": return start_srv(), "#34d399"
        elif act == "restart": stop_srv(False); return start_srv(), "#60a5fa"
        elif act == "stop": return stop_srv(False), "#fbbf24"
        elif act == "save_flush":
            with action_lock:
                if _flush_world_save_locked(12, 0.35):
                    return "World flushed to SSD (save-all flush complete).", "#34d399"
            return "Sent save-all flush to server console.", "#34d399"
        elif act == "backup": return live_backup("manual_backup", tier="fast"), "#34d399"
        elif act == "backup_hourly": return live_backup("manual_hourly_backup", tier="hourly"), "#34d399"
        elif act == "stop_sync": return stop_srv(True, "manual_stop_sync"), "#34d399"
        elif act == "playit": start_playit("Reconnect Tunnel (Reset Connection / IP)"); time.sleep(4); _cache["t_playit"] = 0.0; return "Playit reconnected.", "#60a5fa"
        elif act == "toggle_ab":
            state["auto_backup"] = not state["auto_backup"]
            return f"5m + 1h Auto-Backup {'enabled' if state['auto_backup'] else 'paused'}.", "#34d399" if state["auto_backup"] else "#fbbf24"
        elif act == "toggle_rev":
            state["newest_top"] = not state["newest_top"]
            return f"Log order: {'Newest on Top' if state['newest_top'] else 'Chronological'}.", "#8b7eff"
        elif act == "discord_test":
            send_discord("🔔 Test Alert", "MC 26.3 Server Panel webhook connection verified!", 0x0F766E, wait=True, category=None)
            return "Discord test alert delivered! Check your Discord channel.", "#34d399"
        elif act == "chat_archive_test":
            ok = send_chat_archive("Server", "Chat archive channel connected! Every in-game message will be saved here.", kind="system", wait=True)
            if not ok:
                raise RuntimeError("No chat archive channel ID or webhook URL is configured yet.")
            return "Chat archive test message delivered!", "#34d399"
        elif act == "spark_report":
            rep = api_spark_report(trigger_live=True)
            tps_v = rep.get("tps_1m") or rep.get("tps_5s") or "--"
            mspt_v = rep.get("mspt_med") or "--"
            return f"Spark check: TPS {tps_v} | MSPT med {mspt_v}ms", "#34d399"
        elif act == "ledger_rollback":
            clean_rb = re.sub(r"[\r\n;&|]+", " ", str(cmd or "").strip())
            if not clean_rb: raise ValueError("Specify rollback filter, e.g. player:Steve time:1h")
            send_cmd(f"ledger rollback {clean_rb}")
            time.sleep(0.5)
            return f"Sent: ledger rollback {clean_rb}", "#fbbf24"
        return "Unknown action", "#f87171"
    except Exception as exc: return f"Error: {exc}", "#f87171"

DISCORD_PANEL_BUTTONS = (
    ("▶ Start", "success", 0, "start"),
    ("🔄 Restart", "primary", 0, "restart"),
    ("⏹ Stop", "secondary", 0, "stop"),
    ("💾 Save Flush", "secondary", 1, "save_flush"),
    ("☁️ Save & Sync", "success", 1, "backup"),
    ("🛑 Stop & Sync", "danger", 1, "stop_sync"),
    ("📊 Refresh", "secondary", 1, "refresh"),
)
DISCORD_CONSOLE_FILTERS = ("all", "warn_err", "err")
DISCORD_SETTING_TOGGLES = (
    ("pvp", "PvP Combat", "Allow player-vs-player damage"),
    ("keep_inventory", "Keep Inventory", "Keep items & XP on death"),
    ("whitelist", "Whitelist", "Restrict joins (requires save & restart)"),
    ("allow_flight", "Allow Flight", "Prevent anti-flight kicks"),
    ("nether", "Nether Portals", "Enable Nether dimension"),
    ("monsters", "Spawn Monsters", "Natural hostile mobs"),
    ("cmd_blocks", "Command Blocks", "Allow command blocks"),
    ("mob_griefing", "Mob Griefing", "Creeper / Enderman block edits"),
    ("discord_notify_lifecycle", "Discord: Online / Stop / Crash", "Lifecycle webhook embeds"),
    ("discord_notify_join_leave", "Discord: Player Join & Leave", "Player session webhook embeds"),
    ("discord_notify_backups", "Discord: Backup Alerts", "Notify when Drive backups finish"),
)
_PLAYER_MOD_CMD_MAP = {
    "wl_add": "whitelist add", "wl+": "whitelist add", "whitelist add": "whitelist add",
    "wl_rem": "whitelist remove", "wl-": "whitelist remove", "whitelist remove": "whitelist remove",
    "fwl_add": "fwhitelist add", "fwl+": "fwhitelist add", "fwhitelist add": "fwhitelist add",
    "fwl_rem": "fwhitelist remove", "fwl-": "fwhitelist remove", "fwhitelist remove": "fwhitelist remove",
    "op": "op", "deop": "deop", "kick": "kick", "ban": "ban", "pardon": "pardon", "unban": "pardon",
}
_discord_bot_ref = {"bot": None, "loop": None, "owners": set()}

def _fmt_discord_playtime(secs):
    s = max(0, int(secs or 0))
    h, m = s // 3600, (s % 3600) // 60
    if h > 0: return f"{h}h {m}m"
    if m > 0: return f"{m}m"
    return f"{s}s"

def _fmt_discord_item(it):
    if not isinstance(it, dict): return ""
    name = str(it.get("name") or _fmt_mc_id(it.get("id")))
    cnt = int(it.get("count", 1) or 1)
    suffix = f" x{cnt}" if cnt > 1 else ""
    enchs = it.get("enchantments") or []
    ench_txt = f" *({', '.join(enchs[:3])}{'+' if len(enchs) > 3 else ''})*" if enchs else ""
    cont = it.get("contents") or []
    cont_txt = f" `[📦 {len(cont)}]`" if cont else ""
    return f"**{name}**{suffix}{ench_txt}{cont_txt}"

def _mc_item_short_style(raw_id):
    s = str(raw_id or "").lower()
    if "netherite" in s: col = (168, 85, 247)
    elif "diamond" in s: col = (56, 189, 248)
    elif "elytra" in s: col = (192, 132, 252)
    elif "totem" in s or "gold" in s or "torch" in s: col = (250, 204, 21)
    elif "emerald" in s or "ender" in s: col = (16, 185, 129)
    elif "redstone" in s or "apple" in s or "beef" in s: col = (248, 113, 113)
    elif "iron" in s or "shield" in s: col = (203, 213, 225)
    elif "potion" in s or "shulker" in s: col = (232, 121, 249)
    else: col = (148, 163, 184)
    tail = s.split(":")[-1]
    parts = [p for p in tail.split("_") if p]
    if len(parts) >= 2:
        short = (parts[0][:2] + parts[-1][:1]).upper()
    elif parts:
        short = parts[0][:3].upper()
    else:
        short = "ITM"
    return short, col

_MC_TEX_CACHE_DIR = "/tmp/mc_tex_cache_v2"
_MC_TEX_ALIASES = {
    "crossbow": "item/crossbow_standby", "compass": "item/compass_00", "recovery_compass": "item/recovery_compass_00",
    "clock": "item/clock_00", "crafting_table": "block/crafting_table_front", "furnace": "block/furnace_front",
    "blast_furnace": "block/blast_furnace_front", "smoker": "block/smoker_front", "barrel": "block/barrel_side",
    "grass_block": "block/grass_block_side", "tnt": "block/tnt_side", "hay_block": "block/hay_block_side",
    "ancient_debris": "block/ancient_debris_side", "enchanting_table": "block/enchanting_table_top",
}

def _load_mc_sprite_pil(raw_id, image_mod):
    clean = str(raw_id or "").split(":")[-1].strip().lower()
    if not clean or not re.fullmatch(r"[a-z0-9_.-]+", clean): return None
    try:
        os.makedirs(_MC_TEX_CACHE_DIR, exist_ok=True)
        cache_p = os.path.join(_MC_TEX_CACHE_DIR, f"{clean}.png")
        miss_p = os.path.join(_MC_TEX_CACHE_DIR, f"{clean}.miss")
        if os.path.exists(cache_p):
            return image_mod.open(cache_p).convert("RGBA")
        if os.path.exists(miss_p):
            return None
        urls = [
            f"https://mc.nerothe.com/img/1.21.4/minecraft_{clean}.png",
            f"https://minecraftitemids.com/item/32/{clean}.png",
        ]
        if clean in _MC_TEX_ALIASES:
            urls.append(f"https://assets.mcasset.cloud/26.3/assets/minecraft/textures/{_MC_TEX_ALIASES[clean]}.png")
        urls.extend((
            f"https://assets.mcasset.cloud/26.3/assets/minecraft/textures/item/{clean}.png",
            f"https://assets.mcasset.cloud/26.3/assets/minecraft/textures/block/{clean}.png",
        ))
        for url in urls:
            try:
                req = urllib.request.Request(url, headers=HEADERS)
                with urllib.request.urlopen(req, timeout=1.5) as r:
                    if r.status == 200:
                        raw = r.read()
                        with open(cache_p, "wb") as cf: cf.write(raw)
                        return image_mod.open(io.BytesIO(raw)).convert("RGBA")
            except Exception:
                continue
        open(miss_p, "wb").close()
    except Exception:
        pass
    return None

def _render_discord_inventory_png(detail):
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        return None
    if not isinstance(detail, dict): return None
    W, H = 548, 594
    img = Image.new("RGB", (W, H), (198, 198, 198))
    draw = ImageDraw.Draw(img)
    font = ImageFont.load_default()
    # Classic Minecraft raised outer window bevel (#C6C6C6 with white & #555555 borders)
    draw.rectangle([0, 0, W - 1, H - 1], outline=(0, 0, 0), width=1)
    draw.line([(1, 1), (W - 2, 1), (1, 1), (1, H - 2)], fill=(255, 255, 255), width=2)
    draw.line([(2, H - 2), (W - 2, H - 2), (W - 2, 2)], fill=(85, 85, 85), width=2)

    name = str(detail.get("name") or "Player")
    status_lbl = "ONLINE" if detail.get("online") else "OFFLINE"
    st_col = (21, 128, 61) if detail.get("online") else (71, 85, 105)
    plat_lbl = "BEDROCK" if detail.get("bedrock") else "JAVA"
    gm = str(detail.get("gamemode") or "unknown").upper()
    dim = str(detail.get("dimension") or "unknown").replace("_", " ").upper()
    pos = detail.get("pos")
    pos_txt = f"{pos[0]}, {pos[1]}, {pos[2]}" if isinstance(pos, list) and len(pos) >= 3 else "No Pos"

    draw.rectangle([14, 12, W - 14, 84], fill=(175, 175, 175), outline=(85, 85, 85), width=1)
    draw.text((24, 18), f"{name}  [{plat_lbl}]  -  {status_lbl}", fill=(30, 30, 30), font=font)
    draw.text((24, 34), f"{gm}  |  {dim} ({pos_txt})", fill=st_col, font=font)

    hp = float(detail.get("health") if detail.get("health") is not None else 0)
    fd = float(detail.get("food") if detail.get("food") is not None else 0)
    xp = int(detail.get("xp_level") if detail.get("xp_level") is not None else 0)
    xp_p = float(detail.get("xp_progress") if detail.get("xp_progress") is not None else 0)
    for bx, lbl, ratio, fill_c in (
        (24, f"HP {detail.get('health', '--')}/20", min(1.0, max(0.0, hp / 20.0)), (220, 38, 38)),
        (198, f"Food {detail.get('food', '--')}/20", min(1.0, max(0.0, fd / 20.0)), (217, 119, 6)),
        (372, f"XP Lv {xp}", min(1.0, max(0.0, xp_p)), (22, 163, 74)),
    ):
        draw.text((bx, 52), lbl, fill=(45, 45, 45), font=font)
        draw.rectangle([bx, 66, bx + 150, 74], fill=(55, 55, 55))
        if ratio > 0:
            draw.rectangle([bx + 1, 67, bx + max(3, int(149 * ratio)), 73], fill=fill_c)

    def _draw_slot(x, y, item, ph=""):
        sz = 48
        has_ench = bool(item and item.get("enchantments"))
        draw.rectangle([x, y, x + sz, y + sz], fill=(139, 139, 139))
        draw.line([(x, y), (x + sz, y)], fill=(55, 55, 55), width=2)
        draw.line([(x, y), (x, y + sz)], fill=(55, 55, 55), width=2)
        draw.line([(x + 1, y + sz), (x + sz, y + sz)], fill=(255, 255, 255), width=2)
        draw.line([(x + sz, y + 1), (x + sz, y + sz)], fill=(255, 255, 255), width=2)
        if item:
            short, accent = _mc_item_short_style(item.get("id"))
            sp = _load_mc_sprite_pil(item.get("id"), Image)
            if sp is not None:
                sp_big = sp.resize((36, 36), Image.NEAREST)
                if has_ench:
                    tint = Image.new("RGBA", sp_big.size, (168, 85, 247, 72))
                    sp_big = Image.alpha_composite(sp_big, Image.composite(tint, Image.new("RGBA", sp_big.size, (0, 0, 0, 0)), sp_big.getchannel("A")))
                img.paste(sp_big, (x + 6, y + 6), sp_big)
            else:
                draw.rectangle([x + 7, y + 7, x + sz - 7, y + 30], fill=(70, 70, 70), outline=accent, width=1)
                draw.text((x + 14, y + 13), short, fill=accent, font=font)
            if item.get("contents"):
                if "bundle" in str(item.get("id") or "").lower():
                    fill_r = min(1.0, len(item["contents"]) / 8.0)
                    draw.rectangle([x + 6, y + sz - 7, x + sz - 6, y + sz - 3], fill=(0, 0, 0))
                    draw.rectangle([x + 6, y + sz - 7, x + 6 + max(4, int((sz - 12) * fill_r)), y + sz - 4], fill=(85, 119, 255))
                else:
                    draw.rectangle([x + 3, y + 3, x + 21, y + 14], fill=(126, 34, 206))
                    draw.text((x + 5, y + 4), f"+{len(item['contents'])}", fill=(255, 255, 255), font=font)
            if item.get("damage"):
                max_d = int(item.get("max_damage") or (2031 if item["damage"] > 400 else 407))
                r_dmg = max(0.05, min(1.0, 1.0 - item["damage"] / max_d))
                bcol = (85, 255, 85) if r_dmg > 0.5 else ((255, 255, 85) if r_dmg > 0.2 else (255, 85, 85))
                draw.rectangle([x + 6, y + sz - 7, x + sz - 6, y + sz - 3], fill=(0, 0, 0))
                draw.rectangle([x + 6, y + sz - 7, x + 6 + max(2, int((sz - 12) * r_dmg)), y + sz - 4], fill=bcol)
            cnt = int(item.get("count", 1) or 1)
            if cnt > 1:
                lbl_c = f"{cnt}"
                tx = x + sz - (7 * len(lbl_c)) - 3
                ty = y + sz - 14
                draw.text((tx + 1, ty + 1), lbl_c, fill=(63, 63, 63), font=font)
                draw.text((tx, ty), lbl_c, fill=(255, 255, 255), font=font)
        elif ph:
            draw.text((x + 8, y + 18), ph, fill=(95, 95, 95), font=font)

    start_x, gap = 24, 56
    armor = detail.get("armor") or {}
    draw.text((24, 90), "EQUIPPED ARMOR & OFFHAND", fill=(148, 163, 184), font=font)
    for i, (ak, ph) in enumerate((("helmet", "HELM"), ("chestplate", "CHST"), ("leggings", "LEGS"), ("boots", "BOOT"), ("offhand", "OFF"))):
        _draw_slot(start_x + i * gap, 104, armor.get(ak), ph)

    inv_map = {int(it["slot"]): it for it in (detail.get("inventory") or []) if isinstance(it, dict) and "slot" in it}
    draw.text((24, 160), "INVENTORY (27) & HOTBAR (9)", fill=(148, 163, 184), font=font)
    for row_i, row_slots in enumerate((range(9, 18), range(18, 27), range(27, 36))):
        for col_i, slot_idx in enumerate(row_slots):
            _draw_slot(start_x + col_i * gap, 174 + row_i * 52, inv_map.get(slot_idx))
    for col_i, slot_idx in enumerate(range(0, 9)):
        _draw_slot(start_x + col_i * gap, 336, inv_map.get(slot_idx))

    ender_map = {int(it["slot"]): it for it in (detail.get("ender_chest") or []) if isinstance(it, dict) and "slot" in it}
    draw.text((24, 392), "ENDER CHEST (27)", fill=(192, 132, 252), font=font)
    for row_i, row_slots in enumerate((range(0, 9), range(9, 18), range(18, 27))):
        for col_i, slot_idx in enumerate(row_slots):
            _draw_slot(start_x + col_i * gap, 406 + row_i * 52, ender_map.get(slot_idx))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return buf

def _floodgate_uuid_from_xuid(xuid_val):
    x_int = int(str(xuid_val).strip())
    return str(uuid_lib.UUID(int=x_int))

def _resolve_bedrock_player(raw_target, allow_api=True):
    clean = str(raw_target or "").strip().strip('"').strip("'")
    if not clean:
        return None, None
    base = clean.lstrip(".")
    dotted = f".{base}"
    cand_names = {clean.lower(), base.lower(), dotted.lower()}
    uc, wl, ops, bans = _read_player_lists()
    log_by_name, _ = _scan_log_player_uuids()
    for lst in (ops, wl, uc, bans):
        for entry in lst:
            nm = str(entry.get("name") or "").strip()
            uid = str(entry.get("uuid") or "").strip().lower()
            if nm.lower() in cand_names and (nm.startswith(".") or uid.startswith("00000000-0000-0000-")):
                return (nm if nm.startswith(".") else dotted), uid
    for nm_l, pair in log_by_name.items():
        if nm_l in cand_names and (nm_l.startswith(".") or str(pair[0]).startswith("00000000-0000-0000-")):
            canon = pair[1] if pair[1].startswith(".") else dotted
            return canon, str(pair[0]).lower()
    if allow_api:
        try:
            r = requests.get(
                f"https://api.geysermc.org/v2/utils/uuid/bedrock_or_java/{urllib.parse.quote(dotted)}?prefix=.",
                headers=HEADERS,
                timeout=8,
            )
            if r.status_code == 200:
                js = r.json() or {}
                uid = str(js.get("id") or "").strip().lower()
                if uid:
                    if "-" not in uid and len(uid) == 32:
                        uid = str(uuid_lib.UUID(hex=uid))
                    nm_out = str(js.get("name") or dotted).strip()
                    return (nm_out if nm_out.startswith(".") else dotted), uid
        except Exception:
            pass
        try:
            rx = requests.get(
                f"https://api.geysermc.org/v2/xbox/xuid/{urllib.parse.quote(base)}",
                headers=HEADERS,
                timeout=8,
            )
            if rx.status_code == 200:
                xuid = (rx.json() or {}).get("xuid")
                if xuid:
                    return dotted, _floodgate_uuid_from_xuid(xuid)
        except Exception:
            pass
    return None, None

def _write_json_player_entry(filename, name, uid, extra=None, remove=False):
    fp = f"{WORK_DIR}/{filename}"
    items = _read_json(fp, [])
    if not isinstance(items, list):
        items = []
    uid_l = str(uid or "").lower()
    nm_l = str(name or "").lower()
    kept = [
        x for x in items
        if isinstance(x, dict)
        and str(x.get("uuid") or "").lower() != uid_l
        and str(x.get("name") or "").lower() != nm_l
    ]
    if not remove:
        rec = {"uuid": uid_l, "name": name}
        if extra:
            rec.update(extra)
        kept.append(rec)
    _write_json(fp, kept, indent=2)
    return kept

def _touch_usercache_entry(name, uid):
    fp = f"{WORK_DIR}/usercache.json"
    exp = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=30)).strftime("%Y-%m-%d %H:%M:%S +0000")
    _write_json_player_entry("usercache.json", name, uid, extra={"expiresOn": exp}, remove=False)

def _try_smart_bedrock_cmd(raw_cmd):
    clean = str(raw_cmd or "").strip().lstrip("/")
    m_fwl = re.fullmatch(r"(fwhitelist|whitelist)\s+(add|remove)\s+(.+)", clean, re.I)
    if m_fwl:
        root_cmd = m_fwl.group(1).lower()
        sub = m_fwl.group(2).lower()
        raw_t = m_fwl.group(3).strip().strip('"').strip("'")
        is_explicit_bedrock = (root_cmd == "fwhitelist") or raw_t.startswith(".")
        if not is_explicit_bedrock:
            return None
        base = raw_t.lstrip(".")
        if not base:
            raise ValueError("Enter a Bedrock gamertag.")
        dotted = f".{base}"
        fg_cmd = f'fwhitelist {sub} "{base}"' if " " in base else f"fwhitelist {sub} {base}"
        mc_up = is_up("mc")
        if mc_up:
            sz_before = os.path.getsize(LATEST_LOG) if os.path.exists(LATEST_LOG) else 0
            send_cmd(fg_cmd)
            time.sleep(0.9)
            log_delta = ""
            if os.path.exists(LATEST_LOG):
                with open(LATEST_LOG, "rb") as lf:
                    lf.seek(min(sz_before, os.path.getsize(LATEST_LOG)))
                    log_delta = lf.read(65536).decode("utf-8", "replace").lower()
            if ("added" in log_delta or "removed" in log_delta or "already" in log_delta) and not any(
                err in log_delta for err in ("error", "unknown", "failed", "could not", "couldn't", "unable")
            ):
                sync_configs_to_drive()
                _cache["t_slow"] = 0.0
                return f"Sent: {fg_cmd}", "#34d399"
        canon, fg_uid = _resolve_bedrock_player(dotted, allow_api=True)
        if not fg_uid:
            if mc_up:
                return f"Sent {fg_cmd} (Xbox XUID lookup failed for offline Bedrock fallback; have them join once with whitelist temporarily off).", "#fbbf24"
            raise ValueError(f"Could not look up Bedrock UUID for '{base}' while server is offline.")
        _write_json_player_entry("whitelist.json", canon or dotted, fg_uid, remove=(sub == "remove"))
        _touch_usercache_entry(canon or dotted, fg_uid)
        if mc_up:
            send_cmd("whitelist reload")
            time.sleep(0.3)
        sync_configs_to_drive()
        _cache["t_slow"] = 0.0
        verb = "Added" if sub == "add" else "Removed"
        return f"{verb} Bedrock player {canon or dotted} ({fg_uid}) via whitelist.json + live reload!", "#34d399"

    m_op = re.fullmatch(r"(op|deop)\s+(.+)", clean, re.I)
    if m_op:
        act_op = m_op.group(1).lower()
        raw_t = m_op.group(2).strip().strip('"').strip("'")
        uc, wl, ops, bans = _read_player_lists()
        java_known = any(
            str(x.get("name") or "").lower() == raw_t.lower()
            and not str(x.get("name") or "").startswith(".")
            and not str(x.get("uuid") or "").lower().startswith("00000000-0000-0000-")
            for lst in (uc, wl, ops, bans) for x in lst
        )
        fg_name, fg_uid = _resolve_bedrock_player(raw_t, allow_api=raw_t.startswith("."))
        if not fg_name and (raw_t.startswith(".") or not java_known):
            fg_name, fg_uid = _resolve_bedrock_player(raw_t, allow_api=True)
        if not fg_name or (java_known and not raw_t.startswith(".")):
            return None
        mc_up = is_up("mc")
        if mc_up:
            cmd_target = f'@a[name="{fg_name}"]' if " " in fg_name else fg_name
            sz_before = os.path.getsize(LATEST_LOG) if os.path.exists(LATEST_LOG) else 0
            send_cmd(f"{act_op} {cmd_target}")
            time.sleep(0.6)
            log_delta = ""
            if os.path.exists(LATEST_LOG):
                with open(LATEST_LOG, "rb") as lf:
                    lf.seek(min(sz_before, os.path.getsize(LATEST_LOG)))
                    log_delta = lf.read(65536).decode("utf-8", "replace").lower()
            if "server operator" in log_delta or "already an operator" in log_delta or "nothing changed" in log_delta:
                sync_configs_to_drive()
                _cache["t_slow"] = 0.0
                return f"{'Granted OP to' if act_op == 'op' else 'Removed OP from'} {fg_name}!", "#34d399"
        if not fg_uid:
            raise ValueError(f"Could not resolve Floodgate UUID for Bedrock player {fg_name}.")
        _write_json_player_entry(
            "ops.json",
            fg_name,
            fg_uid,
            extra={"level": 4, "bypassesPlayerLimit": False},
            remove=(act_op == "deop"),
        )
        _touch_usercache_entry(fg_name, fg_uid)
        sync_configs_to_drive()
        _cache["t_slow"] = 0.0
        if act_op == "op":
            note = "Restart server if currently running to activate offline ops.json changes." if mc_up else "Saved cleanly to ops.json for next start."
            return f"Added Bedrock OP {fg_name} ({fg_uid}) to ops.json. {note}", "#34d399"
        note = "Restart server if currently running to apply ops.json removal." if mc_up else "Removed cleanly from ops.json."
        return f"Removed Bedrock OP {fg_name} from ops.json. {note}", "#fbbf24"
    return None

def _resolve_player_mod_cmd(action_raw, player_raw, reason_raw=""):
    act_k = re.sub(r"\s+", " ", str(action_raw or "").strip().lower())
    cmd_prefix = _PLAYER_MOD_CMD_MAP.get(act_k)
    if not cmd_prefix:
        raise ValueError("Invalid action. Use: wl_add, wl_rem, fwl_add, fwl_rem, op, deop, kick, ban, or pardon.")
    target = re.sub(r"[\r\n;&|]+", " ", str(player_raw or "").strip()).strip().strip('"').strip("'")
    if cmd_prefix in ("fwhitelist add", "fwhitelist remove"):
        target = target.lstrip(".")
    if not target or not re.fullmatch(r"[.\w \-]{2,32}", target):
        raise ValueError("Enter a valid player username (2-32 chars).")
    arg = f'"{target}"' if " " in target else target
    reason = re.sub(r"[\r\n]+", " ", str(reason_raw or "").strip())
    if cmd_prefix in ("ban", "kick") and reason:
        return f"{cmd_prefix} {arg} {reason}"
    return f"{cmd_prefix} {arg}"

def _dedupe_player_names(names):
    out = []
    seen = set()
    for raw in (names or []):
        nm = str(raw or "").strip()
        if not nm:
            continue
        nl = nm.lower()
        if nl == "playitprobe" or nl in seen:
            continue
        seen.add(nl)
        out.append(nm)
    return out

def _dedupe_player_dicts(players):
    best = {}
    for p in (players or []):
        if not isinstance(p, dict):
            continue
        nm = str(p.get("name") or "").strip()
        if not nm:
            continue
        nl = nm.lower()
        if nl == "playitprobe":
            continue
        score = (
            1 if p.get("online") else 0,
            1 if p.get("has_data") else 0,
            int(p.get("playtime_sec") or 0),
            1 if p.get("pos") or (p.get("x") is not None) else 0,
        )
        prev = best.get(nl)
        if prev is None or score > prev[0]:
            best[nl] = (score, p)
    items = [pair[1] for pair in best.values()]
    items.sort(key=lambda x: (not bool(x.get("online")), -int(x.get("playtime_sec") or 0), str(x.get("name") or "").lower()))
    return items

def _filter_discord_logs(lines, filt="all", newest_top=False, max_lines=15):
    cleaned = [_strip_mc_codes(x).replace("`", "'") for x in (lines or [])]
    f = str(filt or "all").strip().lower()
    if f in ("warn", "warnings"):
        cleaned = [x for x in cleaned if "/WARN]" in x]
    elif f == "warn_err":
        cleaned = [x for x in cleaned if "/WARN]" in x or "/ERROR]" in x or "Exception" in x or "FATAL" in x]
    elif f in ("err", "error", "errors"):
        cleaned = [x for x in cleaned if "/ERROR]" in x or "Exception" in x or "FATAL" in x]
    elif f == "chat":
        def _is_chat(ln):
            return bool(
                re.search(r"\[Not Secure\]|\[Server\]|\s<[^>]{1,24}>\s", ln)
                or any(k in ln for k in ("joined the game", "left the game", "was slain by", "died", "made the advancement", "completed the challenge", "reached the goal"))
            )
        cleaned = [x for x in cleaned if _is_chat(x)]
    tail = cleaned[-max(1, int(max_lines or 15)):]
    if newest_top:
        tail = list(reversed(tail))
    return tail

def _nice_grid_step(span):
    target = max(16.0, float(span or 96.0) / 4.5)
    for step in (16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384):
        if step >= target:
            return step
    return 32768

def _compute_radar_viewport(pts_p, pts_w, include_waypoints=False, min_span=96.0, pad_ratio=0.35):
    p_xy = [(float(p["x"]), float(p["z"])) for p in (pts_p or []) if p.get("x") is not None and p.get("z") is not None]
    w_xy = [(float(w["x"]), float(w["z"])) for w in (pts_w or []) if w.get("x") is not None and w.get("z") is not None]
    if include_waypoints and (p_xy or w_xy):
        focus = p_xy + w_xy
    elif p_xy:
        focus = p_xy
    elif w_xy:
        focus = w_xy
    else:
        focus = [(0.0, 0.0)]
    min_x = min(x for x, _ in focus)
    max_x = max(x for x, _ in focus)
    min_z = min(z for _, z in focus)
    max_z = max(z for _, z in focus)
    mid_x = (min_x + max_x) / 2.0
    mid_z = (min_z + max_z) / 2.0
    raw_span = max(max_x - min_x, max_z - min_z)
    if raw_span < 1.0:
        half_span = float(min_span) / 2.0
    else:
        half_span = max(float(min_span) / 2.0, (raw_span * (1.0 + float(pad_ratio))) / 2.0)
    return {
        "mid_x": mid_x,
        "mid_z": mid_z,
        "half_span": half_span,
        "span": half_span * 2.0,
        "min_x": mid_x - half_span,
        "max_x": mid_x + half_span,
        "min_z": mid_z - half_span,
        "max_z": mid_z + half_span,
        "focus_mode": "waypoints" if (include_waypoints or (not p_xy and w_xy)) else "players",
    }

def _render_discord_radar_png(radar_data, dimension="overworld", include_waypoints=False, return_meta=False):
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        return (None, None) if return_meta else None
    if not isinstance(radar_data, dict):
        return (None, None) if return_meta else None
    W, H = 640, 640
    PX0, PY0, PX1, PY1 = 18, 62, W - 18, H - 24
    PW, PH = PX1 - PX0, PY1 - PY0
    dim_clean = str(dimension or "overworld").replace("minecraft:", "").lower()
    pts_p = _dedupe_player_dicts([
        p for p in (radar_data.get("players") or [])
        if str(p.get("dimension", "overworld")).replace("minecraft:", "").lower() == dim_clean
    ])
    pts_w = [
        w for w in (radar_data.get("waypoints") or [])
        if str(w.get("dimension", "overworld")).replace("minecraft:", "").lower() == dim_clean
    ]
    regs = (radar_data.get("regions") or {}).get(dim_clean) or []
    vp = _compute_radar_viewport(pts_p, pts_w, include_waypoints=include_waypoints, min_span=96.0, pad_ratio=0.35)
    v_min_x, v_max_x = vp["min_x"], vp["max_x"]
    v_min_z, v_max_z = vp["min_z"], vp["max_z"]
    v_span = max(1.0, vp["span"])

    def _to_px(wx, wz):
        sx = PX0 + ((float(wx) - v_min_x) / v_span) * PW
        sz = PY0 + ((float(wz) - v_min_z) / v_span) * PH
        return sx, sz

    img = Image.new("RGB", (W, H), (11, 17, 16))
    draw = ImageDraw.Draw(img)
    font = ImageFont.load_default()

    # Header bar
    dim_lbl = {"overworld": "OVERWORLD", "the_nether": "THE NETHER", "the_end": "THE END"}.get(dim_clean, dim_clean.upper())
    dim_accent = {"overworld": (16, 185, 129), "the_nether": (248, 113, 113), "the_end": (192, 132, 252)}.get(dim_clean, (45, 212, 191))
    draw.rectangle([12, 10, W - 12, 52], fill=(18, 26, 25), outline=(45, 68, 63), width=1)
    draw.rectangle([12, 10, 17, 52], fill=dim_accent)
    zoom_lbl = "+WP" if include_waypoints else "PLAYERS"
    draw.text((26, 17), f"{dim_lbl}  |  Players: {len(pts_p)}  |  Zoom: {int(round(v_span))}b ({zoom_lbl})", fill=(230, 245, 240), font=font)
    draw.text((26, 33), f"Center: ({int(round(vp['mid_x']))}, {int(round(vp['mid_z']))})   Range X:[{int(round(v_min_x))}..{int(round(v_max_x))}]  Z:[{int(round(v_min_z))}..{int(round(v_max_z))}]", fill=(148, 179, 172), font=font)

    # Map plot backdrop
    plot_bg = {"overworld": (14, 24, 22), "the_nether": (28, 14, 16), "the_end": (19, 15, 29)}.get(dim_clean, (14, 24, 22))
    draw.rectangle([PX0, PY0, PX1, PY1], fill=plot_bg, outline=(48, 76, 69), width=1)

    # Render only intersecting region tiles, pixel-cropped precisely to the zoomed viewport
    lvl_name = read_props().get("level-name", "world") or "world"
    bk_name = str(radar_data.get("backup_name") or "").strip()
    tile_wb = None
    tile_ck = "live"
    if bk_name:
        try:
            tile_wb, _, _, tile_ck, _, _ = _resolve_map_world(lvl_name, "live", backup_name=bk_name)
        except Exception:
            tile_wb = None
    resamp = Image.Resampling.NEAREST if hasattr(Image, "Resampling") else Image.NEAREST
    for rx, rz in regs:
        rx0, rz0 = float(rx) * 512.0, float(rz) * 512.0
        rx1, rz1 = rx0 + 512.0, rz0 + 512.0
        ox0, oz0 = max(rx0, v_min_x), max(rz0, v_min_z)
        ox1, oz1 = min(rx1, v_max_x), min(rz1, v_max_z)
        if ox1 <= ox0 or oz1 <= oz0:
            continue
        dx0 = max(PX0, min(PX1, int(round(PX0 + ((ox0 - v_min_x) / v_span) * PW))))
        dy0 = max(PY0, min(PY1, int(round(PY0 + ((oz0 - v_min_z) / v_span) * PH))))
        dx1 = max(PX0, min(PX1, int(round(PX0 + ((ox1 - v_min_x) / v_span) * PW))))
        dy1 = max(PY0, min(PY1, int(round(PY0 + ((oz1 - v_min_z) / v_span) * PH))))
        dw, dh = dx1 - dx0, dy1 - dy0
        if dw < 1 or dh < 1:
            continue
        pasted = False
        try:
            tbytes = _render_region_tile_png(lvl_name, dim_clean, rx, rz, world_base=tile_wb, cache_key=tile_ck)
            if tbytes:
                tile_im = Image.open(io.BytesIO(tbytes)).convert("RGBA")
                tw, th = tile_im.size
                sx0 = max(0, min(tw - 1, int(math.floor(((ox0 - rx0) / 512.0) * tw))))
                sy0 = max(0, min(th - 1, int(math.floor(((oz0 - rz0) / 512.0) * th))))
                sx1 = max(sx0 + 1, min(tw, int(math.ceil(((ox1 - rx0) / 512.0) * tw))))
                sy1 = max(sy0 + 1, min(th, int(math.ceil(((oz1 - rz0) / 512.0) * th))))
                crop_im = tile_im.crop((sx0, sy0, sx1, sy1)).resize((dw, dh), resamp)
                img.paste(crop_im, (dx0, dy0), crop_im)
                pasted = True
        except Exception:
            pass
        if not pasted:
            draw.rectangle([dx0, dy0, dx1, dy1], fill=(22, 38, 34), outline=(42, 76, 66), width=1)

    # Smart world coordinate grid
    g_step = _nice_grid_step(v_span)
    gx_val = math.ceil(v_min_x / g_step) * g_step
    while gx_val <= v_max_x:
        px_f, _ = _to_px(gx_val, v_min_z)
        px = int(round(px_f))
        if PX0 + 8 < px < PX1 - 8:
            is_zero = abs(gx_val) < 0.01
            draw.line([(px, PY0 + 1), (px, PY1 - 1)], fill=(70, 108, 98) if is_zero else (34, 52, 48), width=1)
            draw.text((px + 3, PY0 + 4), str(int(gx_val)), fill=(120, 155, 146), font=font)
        gx_val += g_step
    gz_val = math.ceil(v_min_z / g_step) * g_step
    while gz_val <= v_max_z:
        _, pz_f = _to_px(v_min_x, gz_val)
        pz = int(round(pz_f))
        if PY0 + 14 < pz < PY1 - 10:
            is_zero = abs(gz_val) < 0.01
            draw.line([(PX0 + 1, pz), (PX1 - 1, pz)], fill=(70, 108, 98) if is_zero else (34, 52, 48), width=1)
            draw.text((PX0 + 4, pz + 2), str(int(gz_val)), fill=(120, 155, 146), font=font)
        gz_val += g_step

    # Re-draw crisp border over tiles/grid
    draw.rectangle([PX0, PY0, PX1, PY1], outline=(56, 92, 83), width=1)

    # Label collision tracker
    placed_boxes = []

    def _draw_tag(ax, ay, txt, fg, bg=(12, 18, 17)):
        tw = max(24, len(txt) * 6 + 8)
        th = 14
        candidates = [
            (ax + 10, ay - 7),
            (ax - tw - 10, ay - 7),
            (ax - tw // 2, ay - 22),
            (ax - tw // 2, ay + 10),
            (ax + 10, ay + 10),
            (ax + 10, ay - 24),
        ]
        chosen = None
        for lx, ly in candidates:
            lx = max(PX0 + 4, min(PX1 - tw - 4, lx))
            ly = max(PY0 + 4, min(PY1 - th - 16, ly))
            box = (lx, ly, lx + tw, ly + th)
            if not any(not (box[2] < b[0] or box[0] > b[2] or box[3] < b[1] or box[1] > b[3]) for b in placed_boxes):
                chosen = box
                break
        if chosen is None:
            lx = max(PX0 + 4, min(PX1 - tw - 4, ax + 10))
            ly = max(PY0 + 4, min(PY1 - th - 16, ay - 7))
            chosen = (lx, ly, lx + tw, ly + th)
        placed_boxes.append(chosen)
        draw.rectangle(chosen, fill=bg, outline=fg, width=1)
        draw.text((chosen[0] + 4, chosen[1] + 2), txt, fill=fg, font=font)

    # Waypoints (only draw those inside viewport unless toggled on)
    for wp in pts_w:
        if wp.get("x") is None or wp.get("z") is None:
            continue
        wx, wz = float(wp["x"]), float(wp["z"])
        if wx < v_min_x or wx > v_max_x or wz < v_min_z or wz > v_max_z:
            continue
        px_f, pz_f = _to_px(wx, wz)
        px, pz = int(round(px_f)), int(round(pz_f))
        draw.polygon([(px, pz - 7), (px + 7, pz), (px, pz + 7), (px - 7, pz)], fill=(245, 158, 11), outline=(254, 243, 199))
        _draw_tag(px, pz, f"{wp.get('name', 'WP')} ({int(round(wx))},{int(round(wz))})", (252, 211, 77), (32, 24, 10))

    # Players (offline first so online markers always stay on top)
    for pl in sorted(pts_p, key=lambda x: bool(x.get("online"))):
        if pl.get("x") is None or pl.get("z") is None:
            continue
        wx, wz = float(pl["x"]), float(pl["z"])
        px_f, pz_f = _to_px(wx, wz)
        px = max(PX0 + 8, min(PX1 - 8, int(round(px_f))))
        pz = max(PY0 + 8, min(PY1 - 8, int(round(pz_f))))
        is_on = bool(pl.get("online"))
        dot_c = (16, 185, 129) if is_on else (148, 163, 184)
        ring_c = (236, 253, 245) if is_on else (51, 65, 85)
        r = 7 if is_on else 5
        if is_on:
            draw.ellipse([px - 11, pz - 11, px + 11, pz + 11], outline=(52, 211, 153), width=1)
        draw.ellipse([px - r, pz - r, px + r, pz + r], fill=dot_c, outline=ring_c, width=2)
        _draw_tag(px, pz, f"{pl['name']} ({int(round(wx))},{int(round(wz))})", (236, 253, 245) if is_on else (203, 213, 225), (12, 34, 27) if is_on else (22, 30, 34))

    # Scale bar
    scale_blocks = g_step
    scale_px = max(24, min(140, int(round((scale_blocks / v_span) * PW))))
    sb_x, sb_y = PX0 + 10, PY1 - 14
    draw.rectangle([sb_x - 4, sb_y - 12, sb_x + scale_px + 42, sb_y + 6], fill=(11, 17, 16))
    draw.line([(sb_x, sb_y), (sb_x + scale_px, sb_y)], fill=(226, 240, 234), width=2)
    draw.line([(sb_x, sb_y - 4), (sb_x, sb_y + 3)], fill=(226, 240, 234), width=1)
    draw.line([(sb_x + scale_px, sb_y - 4), (sb_x + scale_px, sb_y + 3)], fill=(226, 240, 234), width=1)
    draw.text((sb_x + scale_px + 6, sb_y - 6), f"{int(scale_blocks)}b", fill=(203, 225, 218), font=font)

    # Compass N badge
    draw.text((PX1 - 22, PY0 + 6), "N^", fill=(148, 179, 172), font=font)

    # Empty state notice
    if not pts_p and not pts_w:
        msg = f"No players or waypoints in {dim_lbl.title()}"
        draw.rectangle([W // 2 - 120, H // 2 - 12, W // 2 + 120, H // 2 + 14], fill=(16, 24, 23), outline=(56, 92, 83), width=1)
        draw.text((W // 2 - 108, H // 2 - 4), msg, fill=(180, 200, 194), font=font)

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    if return_meta:
        return buf, vp
    return buf

# ---------------- Recursive NBT / Container Inspector Helpers ----------------
def _item_is_container(it):
    return bool(isinstance(it, dict) and isinstance(it.get("contents"), list) and len(it["contents"]) > 0)

def _item_slot_label(bucket, slot_val):
    if bucket == "armor":
        return {"helmet": "Helm", "chestplate": "Chest", "leggings": "Legs", "boots": "Boots", "offhand": "Offhand"}.get(str(slot_val), str(slot_val).title())
    try:
        s = int(slot_val)
    except Exception:
        return str(slot_val)
    if bucket == "inventory":
        if 0 <= s <= 8:
            return f"Hotbar {s + 1}"
        if 9 <= s <= 35:
            return f"Slot {s - 8}"
    elif bucket == "ender_chest":
        return f"EC {s + 1}"
    return f"Slot {s + 1}"

def _item_durability_info(it):
    if not isinstance(it, dict):
        return None
    dmg = it.get("damage")
    if dmg is None:
        return None
    dmg = max(0, int(dmg))
    max_d = it.get("max_damage")
    if max_d is not None and int(max_d) > 0:
        max_d = int(max_d)
        rem = max(0, max_d - dmg)
        pct = (rem / max_d) * 100.0
        return {"used": dmg, "max": max_d, "remaining": rem, "pct": pct}
    return {"used": dmg, "max": None, "remaining": None, "pct": None}

def _item_tag_badges(it):
    if not isinstance(it, dict):
        return ""
    tags = []
    enchs = it.get("enchantments") or []
    if enchs:
        tags.append(f"E:{len(enchs)}")
    dur = _item_durability_info(it)
    if dur:
        tags.append(f"{int(round(dur['pct']))}%" if dur["pct"] is not None else f"-{dur['used']}")
    if _item_is_container(it):
        tags.append(f"Box:{len(it['contents'])}")
    return " · ".join(tags)

def _collect_player_bucket_items(detail, bucket="inventory"):
    out = []
    if not isinstance(detail, dict):
        return out
    if bucket == "armor":
        ar = detail.get("armor") or {}
        for ak in ("helmet", "chestplate", "leggings", "boots", "offhand"):
            it = ar.get(ak)
            if isinstance(it, dict):
                out.append((ak, _item_slot_label("armor", ak), it))
    elif bucket == "ender_chest":
        for it in sorted((detail.get("ender_chest") or []), key=lambda x: int(x.get("slot", 0) or 0)):
            if isinstance(it, dict):
                sl = int(it.get("slot", 0) or 0)
                out.append((str(sl), _item_slot_label("ender_chest", sl), it))
    else:
        for it in sorted((detail.get("inventory") or []), key=lambda x: int(x.get("slot", 0) or 0)):
            if isinstance(it, dict):
                sl = int(it.get("slot", 0) or 0)
                out.append((str(sl), _item_slot_label("inventory", sl), it))
    return out

def _item_has_nbt_details(it):
    return bool(
        isinstance(it, dict)
        and (
            it.get("enchantments")
            or it.get("damage")
            or it.get("custom_name")
            or _item_is_container(it)
        )
    )

def _resolve_item_path(detail, bucket, path_keys):
    if not path_keys:
        return None, []
    root_items = _collect_player_bucket_items(detail, bucket)
    first_key = str(path_keys[0])
    cur = None
    crumbs = []
    for k, sl_lbl, it in root_items:
        if k == first_key:
            cur = it
            crumbs.append(f"{sl_lbl}: {it.get('name', _fmt_mc_id(it.get('id')))}")
            break
    if cur is None:
        return None, []
    for raw_idx in path_keys[1:]:
        contents = cur.get("contents") or []
        try:
            idx = int(raw_idx)
        except Exception:
            break
        if not (0 <= idx < len(contents)):
            break
        cur = contents[idx]
        crumbs.append(str(cur.get("name") or _fmt_mc_id(cur.get("id"))))
    return cur, crumbs

def _format_player_clean_header(detail):
    tags = [
        "Bedrock" if detail.get("bedrock") else "Java",
        "Online" if detail.get("online") else "Offline",
    ]
    if detail.get("op_level"):
        tags.append(f"OP L{detail['op_level']}")
    if detail.get("whitelisted"):
        tags.append("WL")
    if detail.get("banned"):
        tags.append("Banned")
    pos = detail.get("pos")
    pos_txt = f"`{pos[0]}, {pos[1]}, {pos[2]}`" if isinstance(pos, list) and len(pos) >= 3 else "`Unknown`"
    inv_n = len(detail.get("inventory") or [])
    arm_n = sum(1 for v in (detail.get("armor") or {}).values() if v)
    ec_n = len(detail.get("ender_chest") or [])
    src_tag = f" · Backup: `{detail['backup_name']}`" if detail.get("source") == "backup" and detail.get("backup_name") else ""
    lines = [
        f"{' · '.join(tags)} · Seen `{detail.get('last_seen') or 'Unknown'}`{src_tag}",
        f"**Mode:** `{str(detail.get('gamemode') or 'unknown').title()}` | **Dim:** `{_fmt_mc_id(detail.get('dimension') or 'unknown')}` @ {pos_txt}",
        f"**HP:** `{detail.get('health', '--')}/20` · **Food:** `{detail.get('food', '--')}/20` · **XP Lv:** `{detail.get('xp_level', '--')}`",
        f"**Storage:** Inventory `{inv_n}` · Armor/Off `{arm_n}` · Ender Chest `{ec_n}` *(tap **NBT Inspector** for enchants, durability & shulkers/bundles)*",
    ]
    if detail.get("nbt_error"):
        lines.append(f"⚠️ *{detail['nbt_error']}*")
    return "\n".join(lines)

def _build_item_detail_embed_info(player_name, bucket, item, crumbs):
    b_lbl = {"inventory": "Inventory", "armor": "Armor & Offhand", "ender_chest": "Ender Chest"}.get(bucket, bucket.title())
    name = str(item.get("name") or _fmt_mc_id(item.get("id")))
    raw_id = str(item.get("id") or "unknown")
    cnt = int(item.get("count", 1) or 1)
    trail = " › ".join([b_lbl, *crumbs])
    color = 0xA855F7 if item.get("enchantments") else (0x0D9488 if _item_is_container(item) else 0x38BDF8)
    desc_lines = [f"**Path:** `{trail}`"]
    fields = [
        {"name": "Item ID", "value": f"`{raw_id}`", "inline": True},
        {"name": "Count", "value": f"`x{cnt}`", "inline": True},
        {"name": "Custom Name", "value": f"Yes (`{name}`)" if item.get("custom_name") else "No", "inline": True},
    ]
    enchs = item.get("enchantments") or []
    if enchs:
        ench_txt = "\n".join(f"• {e}" for e in enchs[:20])
        fields.append({"name": f"Enchantments ({len(enchs)})", "value": ench_txt[:1000], "inline": False})
    dur = _item_durability_info(item)
    if dur:
        if dur["max"] is not None:
            bar = _discord_make_bar(dur["pct"], width=12)
            dur_val = f"`{dur['remaining']}/{dur['max']}` ({dur['pct']:.0f}% left · {dur['used']} used)\n{bar}"
        else:
            dur_val = f"`{dur['used']}` durability used *(max durability not recorded in NBT)*"
        fields.append({"name": "Durability", "value": dur_val, "inline": False})
    if _item_is_container(item):
        cont = item["contents"]
        c_lines = []
        for idx, sub in enumerate(cont[:18]):
            sub_nm = str(sub.get("name") or _fmt_mc_id(sub.get("id")))
            sub_cnt = int(sub.get("count", 1) or 1)
            sub_b = _item_tag_badges(sub)
            tag_s = f" `[{sub_b}]`" if sub_b else ""
            c_lines.append(f"`{idx + 1}.` **{sub_nm}**{' x' + str(sub_cnt) if sub_cnt > 1 else ''}{tag_s}")
        if len(cont) > 18:
            c_lines.append(f"*...+{len(cont) - 18} more (pick from dropdown below)*")
        kind = "Bundle" if "bundle" in raw_id.lower() else "Container"
        fields.append({
            "name": f"{kind} Contents ({len(cont)})",
            "value": "\n".join(c_lines)[:1024] or "*Empty*",
            "inline": False,
        })
        desc_lines.append("*Select an item inside below to inspect its enchants, durability, or nested container.*")
    elif not enchs and not dur:
        desc_lines.append("*No enchantments, durability damage, or nested items on this stack.*")
    return {
        "title": f"{player_name} — {name}",
        "description": "\n".join(desc_lines),
        "fields": fields,
        "color": color,
    }

# ---------------- Ledger CSV & Backup Download Helpers ----------------
def _csv_safe_cell(val):
    s = str("" if val is None else val)
    if s and s[0] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + s
    return s

def _build_ledger_csv_bytes(events):
    import csv
    sio = io.StringIO()
    w = csv.writer(sio)
    w.writerow(["id", "time", "player", "is_player", "action", "world", "x", "y", "z", "object", "old_object", "rolled_back"])
    for e in (events or []):
        w.writerow([
            e.get("id", ""),
            _csv_safe_cell(e.get("time", "")),
            _csv_safe_cell(e.get("player", "")),
            bool(e.get("is_player", False)),
            _csv_safe_cell(e.get("action", "")),
            _csv_safe_cell(e.get("world", "")),
            e.get("x", 0),
            e.get("y", 0),
            e.get("z", 0),
            _csv_safe_cell(e.get("object", "")),
            _csv_safe_cell(e.get("old_object", "")),
            bool(e.get("rolled_back", False)),
        ])
    data = sio.getvalue().encode("utf-8-sig")
    buf = io.BytesIO(data)
    buf.seek(0)
    return buf

_DISCORD_MAX_UPLOAD_BYTES = int(9.5 * 1024 * 1024)

def _prepare_snapshot_download(name):
    clean_fn, real_path = api_get_snapshot_path(name)
    sz = os.path.getsize(real_path)
    base = (state.get("popout_base") or "").strip().rstrip("/")
    is_cf = bool(base) and ".colab.dev" not in base
    dl_url = (
        f"{base}/api/snapshots/download?name={urllib.parse.quote(clean_fn)}&k={urllib.parse.quote(pop_token)}"
        if is_cf else ""
    )
    return {
        "name": clean_fn,
        "path": real_path,
        "size_bytes": sz,
        "size_mb": round(sz / 1048576.0, 2),
        "can_upload": sz <= _DISCORD_MAX_UPLOAD_BYTES,
        "url": dl_url,
    }

def _build_discord_panel_embed_data(panel_state, snap, snapshots_data=None, overview_data=None, player_detail=None, settings_data=None, note="", note_col="#60a5fa", extra_data=None):
    st = str(snap.get("status") or "OFFLINE")
    color = 0xEF4444 if note_col in ("#f87171", "#ef4444") else _discord_status_color(st)
    tab = panel_state.get("tab", "server")
    dedup_online = _dedupe_player_names(snap.get("players") or [])
    p_txt = f"{len(dedup_online)}/{snap.get('max', 20)}" + (f" — {', '.join(f'`{p}`' for p in dedup_online[:10])}" if dedup_online else " *(none)*")
    if len(dedup_online) > 10:
        p_txt += f" (+{len(dedup_online) - 10})"
    title = "MC 26.3 Server Hub"
    lines = []
    if tab in ("server", "controls"):
        tps_v, mspt_v = snap.get("tps"), snap.get("mspt")
        perf_t = f"TPS `{tps_v}` · MSPT `{mspt_v}ms`" if tps_v is not None else "TPS `--`"
        lines = [
            f"**Status:** `{st}` | **Uptime:** `{snap.get('uptime', '0s')}` | **Auth:** `{snap.get('auth', 'Cracked')}`",
            f"**Players:** {p_txt}",
            f"**Java:** `{snap.get('java_address', JAVA_SERVER_ADDRESS)}`",
            f"**Bedrock:** `{snap.get('bedrock_address', BEDROCK_SERVER_ADDRESS)}` · Alt `{snap.get('bedrock_direct_ip', BEDROCK_DIRECT_IP)}`",
            f"**Perf:** {perf_t} | **RAM:** `{snap.get('vm_pct', 0)}%` (`{snap.get('java_rss', '0 MB')}`)",
            f"**Backups:** `{snap.get('snap_cnt', 0)}/{snap.get('max_snaps', MAX_ROLLING_SNAPSHOTS)}` · Next `{snap.get('next_bk', '--')}` · Last Sync `{snap.get('last_sync', 'Not yet')}`",
        ]
    elif tab == "players":
        ov = overview_data or {"known": [], "whitelist": [], "ops": [], "banned": [], "whitelist_enabled": False}
        known = _dedupe_player_dicts(ov.get("known") or [])
        online_k = [p for p in known if p.get("online")]
        offline_k = [p for p in known if not p.get("online")]
        title = "Players"
        lines = [f"**Whitelist:** `{'ON' if ov.get('whitelist_enabled') else 'OFF'}` · **Total Known:** `{len(known)}` · **Online:** `{len(online_k)}`"]
        if online_k:
            lines.append("**Online Now:** " + ", ".join(f"`{p['name']}`" for p in online_k[:15]))
        if offline_k:
            lines.append("**Recent / Top Playtime:**\n" + "\n".join(
                f"• **{p['name']}** ({'BR' if p.get('bedrock') else 'JV'}) — `{_fmt_discord_playtime(p.get('playtime_sec'))}`"
                for p in offline_k[:10]
            ))
    elif tab == "map":
        title = "World Map"
        ext = extra_data or {}
        rad = ext.get("radar") or {}
        dim_f = panel_state.get("radar_dim", "overworld")
        r_pls = _dedupe_player_dicts([p for p in (rad.get("players") or []) if str(p.get("dimension", "overworld")).replace("minecraft:", "").lower() == dim_f])
        lines = [f"**Dimension:** `{_fmt_mc_id(dim_f)}` · **Players here:** `{len(r_pls)}`"]
        if r_pls:
            lines.append("\n".join(f"{'🟢' if p.get('online') else '⚪'} **{p['name']}**: `{int(round(p['x']))}, {int(round(p['y']))}, {int(round(p['z']))}`" for p in r_pls[:12]))
    else:
        title = "Data & Config"
        lines = [
            f"**Snapshots:** `{snap.get('snap_cnt', 0)}/{snap.get('max_snaps', MAX_ROLLING_SNAPSHOTS)}` (`{snap.get('snap_mb', 0)} MB`)",
            f"**Mods Installed:** `{len(snap.get('mods') or [])}`",
            "*Pick a tool below: Backups, Ledger Audit, Config, or Mods.*",
        ]
    if note:
        lines.append(f"\n> {note}")
    return {"title": title, "description": "\n".join(lines)[:3800], "color": color}

_DISCORD_BRAND_FOOTER = "MC 26.3 SMP · Fabric Crossplay"
_DISCORD_CMD_SUGGESTIONS = (
    "list",
    "tps",
    "tick query",
    "whitelist list",
    "save-all",
    "time set day",
    "time set night",
    "weather clear",
    "difficulty normal",
    "difficulty hard",
    "gamerule keepInventory true",
    "gamerule doDaylightCycle true",
    "spark tps",
    "geyser reload",
)
_discord_webhook_q = None
_discord_webhook_lock = threading.Lock()
_discord_recent_alerts = {}

def _discord_escape_fence(txt):
    return str(txt or "").replace("```", "`\u200b``")

def _discord_make_bar(pct, width=10):
    p = max(0.0, min(100.0, float(pct or 0.0)))
    filled = int(round((p / 100.0) * width))
    return ("▰" * filled) + ("▱" * (width - filled))

def _discord_status_color(status_str):
    s = str(status_str or "").upper()
    if s == "ONLINE": return 0x10B981
    if s == "BOOTING": return 0xF59E0B
    if s == "OFFLINE": return 0xEF4444
    return 0x0D9488

def _discord_hex_color(hex_str, fallback=0x0D9488):
    try:
        h = str(hex_str or "").strip().lstrip("#")
        if len(h) == 6:
            return int(h, 16)
    except Exception:
        pass
    return fallback

def _discord_silence_voice_warnings():
    try:
        import logging
        class _VoiceWarnFilter(logging.Filter):
            def filter(self, record):
                msg = str(record.getMessage() or "")
                if ("PyNaCl is not installed" in msg) or ("davey is not installed" in msg):
                    return False
                return True
        flt = _VoiceWarnFilter()
        for lg_name in ("discord", "discord.client", "discord.voice_client", "discord.voice_state"):
            lg = logging.getLogger(lg_name)
            if not any(getattr(f, "__class__", None).__name__ == "_VoiceWarnFilter" for f in lg.filters):
                lg.addFilter(flt)
    except Exception:
        pass

def _discord_known_player_names(limit=25):
    names = []
    try:
        ov = api_players_overview() or {}
        for p in _dedupe_player_dicts(ov.get("known") or []):
            nm = str(p.get("name") or "").strip()
            if nm:
                names.append((nm, bool(p.get("online")), bool(p.get("bedrock"))))
    except Exception:
        pass
    names.sort(key=lambda t: (not t[1], t[0].lower()))
    return names[:limit]

def _build_status_embed_fields(snap):
    on_names = _dedupe_player_names(snap.get("players") or [])
    mx = snap.get("max", 20)
    on_cnt = max(len(on_names), int(snap.get("online") or 0)) if not on_names else len(on_names)
    pl_txt = ", ".join(f"`{p}`" for p in on_names[:12]) if on_names else "*No players online*"
    if len(on_names) > 12:
        pl_txt += f" (+{len(on_names) - 12} more)"
    tps = snap.get("tps")
    mspt = snap.get("mspt")
    tps_txt = f"`{tps:.1f}`" + (f" · `{mspt:.1f}ms`" if mspt is not None else "") if tps is not None else "`—`"
    ram_pct = float(snap.get("vm_pct") or 0.0)
    ram_txt = f"`{snap.get('vm_used', 0)}/{snap.get('vm_total', 0)} GB` ({int(round(ram_pct))}%)\n{_discord_make_bar(ram_pct)}"
    w_mb = float(snap.get("world_mb") or 0.0)
    w_txt = f"`{w_mb / 1024:.2f} GB`" if w_mb >= 1024 else f"`{w_mb:.0f} MB`"
    sn_txt = f"`{snap.get('snap_cnt', 0)}/{snap.get('max_snaps', MAX_ROLLING_SNAPSHOTS)}`"
    cf_base = (state.get("popout_base") or "").strip()
    cf_host = urllib.parse.urlparse(cf_base).netloc if (cf_base and ".colab.dev" not in cf_base) else "Not ready"
    sync_st = state.get("site_sync_status") or "idle"
    sync_at = state.get("site_sync_at") or "—"
    return [
        {"name": f"Players ({on_cnt}/{mx})", "value": pl_txt, "inline": False},
        {"name": "TPS / MSPT", "value": tps_txt, "inline": True},
        {"name": "VM RAM", "value": ram_txt, "inline": True},
        {"name": "World / Snaps", "value": f"{w_txt} · {sn_txt}", "inline": True},
        {"name": "Java Address", "value": f"`{snap.get('java_address', JAVA_SERVER_ADDRESS)}`", "inline": True},
        {"name": "Bedrock Address", "value": f"`{snap.get('bedrock_address', BEDROCK_SERVER_ADDRESS)}`\nAlt: `{snap.get('bedrock_direct_ip', BEDROCK_DIRECT_IP)}`", "inline": True},
        {"name": "Playit / Geyser", "value": f"{snap.get('playit_state', '—')}\n{snap.get('bedrock_state', '—')}", "inline": True},
        {"name": "Backups / Web Sync", "value": f"Next: `{snap.get('next_bk', '—')}`\nWeb: `{sync_st}` ({sync_at})", "inline": True},
        {"name": "Tunnel / Uptime", "value": f"`{cf_host}` · Uptime `{snap.get('uptime', '—')}`", "inline": False},
    ]

def _discord_clean_btn_label(txt):
    return str(txt or "")[:80]

def start_discord_bot():
    tok = _get_discord_bot_token()
    if not tok:
        return False

    # Prevent duplicate bot threads / double logins when re-running cells
    prev_bot = _discord_bot_ref.get("bot")
    prev_loop = _discord_bot_ref.get("loop")
    if prev_bot is not None and prev_loop is not None and not prev_loop.is_closed():
        try:
            if not prev_bot.is_closed():
                return True
        except Exception:
            pass

    _discord_silence_voice_warnings()
    try:
        import discord
        from discord import app_commands
        if not hasattr(app_commands, "allowed_contexts"):
            raise ImportError("Upgrade discord.py")
    except ImportError:
        try:
            print("[DiscordBot] Installing discord.py >= 2.4...")
            subprocess.run([sys.executable, "-m", "pip", "install", "-q", "-U", "discord.py>=2.4.0"], check=True)
            import discord
            from discord import app_commands
            _discord_silence_voice_warnings()
        except Exception as exc:
            print(f"[DiscordBot] Skipped (install failed: {exc})")
            return False

    def _make_embed(info=None, title="", description="", color=0x0D9488, fields=None, footer=None):
        if isinstance(info, dict):
            title = info.get("title", title)
            description = info.get("description", description)
            color = info.get("color", color)
            fields = info.get("fields", fields)
            footer = info.get("footer", footer)
        emb = discord.Embed(
            title=str(title or "MC 26.3 SMP")[:256],
            description=str(description or "")[:4000] if description else None,
            color=color if isinstance(color, int) else _discord_hex_color(color, 0x0D9488),
            timestamp=datetime.datetime.now(datetime.timezone.utc),
        )
        if fields:
            for fld in fields[:25]:
                emb.add_field(
                    name=str(fld.get("name") or "Info")[:256],
                    value=str(fld.get("value") or "—")[:1024],
                    inline=bool(fld.get("inline", True)),
                )
        emb.set_footer(text=str(footer or _DISCORD_BRAND_FOOTER)[:2048])
        return emb

    def _is_admin(uid):
        return _is_discord_admin(uid, _parse_allowed_discord_ids(), _discord_bot_ref["owners"])

    async def _safe_defer(interaction, ephemeral=False):
        if not interaction.response.is_done():
            await interaction.response.defer(ephemeral=ephemeral)

    async def _safe_ephemeral(interaction, msg=None, embed=None, file_obj=None, view=None):
        kwargs = {"ephemeral": True}
        if embed is not None:
            kwargs["embed"] = embed
        elif msg is not None:
            kwargs["content"] = str(msg)[:1950]
        if file_obj is not None:
            kwargs["file"] = file_obj
        if view is not None:
            kwargs["view"] = view
        try:
            if not interaction.response.is_done():
                await interaction.response.send_message(**kwargs)
            else:
                await interaction.followup.send(**kwargs)
        except Exception:
            pass

    async def _deny_admin(interaction, action_label="run this action"):
        emb = _make_embed(
            title="Admin Access Required",
            description=(
                f"Only server admins can **{action_label}**.\n"
                f"Your Discord ID: `{interaction.user.id}` *(add to `DISCORD_ALLOWED_USER_IDS`).*"
            ),
            color=0xEF4444,
        )
        await _safe_ephemeral(interaction, embed=emb)

    async def _send_or_edit(interaction, embed, view, files=None, edit_mode=True):
        atts = list(files) if files else []
        if edit_mode:
            await interaction.edit_original_response(embed=embed, view=view, attachments=atts)
        elif atts:
            await interaction.followup.send(embed=embed, view=view, files=atts)
        else:
            await interaction.followup.send(embed=embed, view=view)

    def _build_links_embed(is_adm):
        base = (state.get("popout_base") or "").strip()
        is_cf = bool(base) and ".colab.dev" not in base
        lines = [
            f"**Java (Fabric 26.3):** `{JAVA_SERVER_ADDRESS}`",
            f"**Bedrock (Geyser):** `{BEDROCK_SERVER_ADDRESS}`",
            f"**Bedrock Direct IP:** `{BEDROCK_DIRECT_IP}`",
            f"**Web Panel:** {_get_site_url_secret()}",
        ]
        if is_cf:
            lines.append(f"**Read-Only Viewer Link:** {base}/?k={urllib.parse.quote(viewer_token)}")
            if is_adm:
                lines.append(f"\n**Admin Direct Link *(private)*:**\n{state.get('popout_url', '')}")
        else:
            lines.append("\n*Cloudflare tunnel isn't ready yet — try again shortly.*")
        return _make_embed(title="Join Info & Panel Links", description="\n".join(lines), color=0x0D9488)

    async def _send_snapshot_download(interaction, snap_name):
        if not _is_admin(interaction.user.id):
            await _deny_admin(interaction, "download world backups")
            return
        await _safe_defer(interaction, ephemeral=True)
        try:
            info = await asyncio.to_thread(_prepare_snapshot_download, snap_name)
        except Exception as exc:
            await _safe_ephemeral(interaction, embed=_make_embed(title="Download Failed", description=str(exc), color=0xEF4444))
            return
        lines = [
            f"**Snapshot:** `{info['name']}`",
            f"**Size:** `{info['size_mb']:.2f} MB` (`{info['size_bytes']:,}` bytes)",
        ]
        file_obj = None
        if info["can_upload"]:
            try:
                file_obj = discord.File(info["path"], filename=info["name"])
                lines.append("Attached directly below *(private to you)*.")
            except Exception as exc:
                lines.append(f"*Direct upload failed ({exc}). Use the link below.*")
        else:
            lines.append("*Larger than Discord's 9.5 MB upload limit — use the direct link below.*")
        if info["url"]:
            lines.append(f"**Private Download Link:**\n{info['url']}")
            lines.append("*Keep this link private — it carries your admin bridge token.*")
        elif not file_obj:
            lines.append("*Cloudflare tunnel isn't active yet — start tunnel or run `/server web_sync` and retry.*")
        await _safe_ephemeral(
            interaction,
            embed=_make_embed(title="Backup Snapshot Download", description="\n".join(lines), color=0x0D9488),
            file_obj=file_obj,
        )

    # ---------------- Autocompletes ----------------
    async def _player_ac(interaction: discord.Interaction, current: str):
        q = str(current or "").strip().lower()
        choices = []
        for nm, is_on, is_bed in _discord_known_player_names(limit=50):
            if (not q) or (q in nm.lower()):
                tag = ("🟢 " if is_on else "⚪ ") + nm + (" (Bedrock)" if is_bed else "")
                choices.append(app_commands.Choice(name=tag[:100], value=nm[:100]))
                if len(choices) >= 25:
                    break
        return choices

    async def _snapshot_ac(interaction: discord.Interaction, current: str):
        q = str(current or "").strip().lower()
        choices = []
        try:
            snaps = (api_get_snapshots() or {}).get("snapshots") or []
            for s in snaps:
                nm = str(s.get("name") or "")
                if (not q) or (q in nm.lower()):
                    lbl = f"{nm} ({s.get('size_mb', 0)} MB)"[:100]
                    choices.append(app_commands.Choice(name=lbl, value=nm[:100]))
                    if len(choices) >= 25:
                        break
        except Exception:
            pass
        return choices

    async def _cmd_ac(interaction: discord.Interaction, current: str):
        q = str(current or "").strip().lower()
        return [
            app_commands.Choice(name=c[:100], value=c[:100])
            for c in _DISCORD_CMD_SUGGESTIONS
            if (not q) or (q in c.lower())
        ][:25]

    # ---------------- Base Auto-Disabling View ----------------
    class _BaseView(discord.ui.View):
        def __init__(self, timeout=600):
            super().__init__(timeout=timeout)
            self.msg_inter = None

        def _btn(self, label, style, row, cb, disabled=False):
            b = discord.ui.Button(label=_discord_clean_btn_label(label), style=style, row=row, disabled=disabled)
            b.callback = cb
            self.add_item(b)
            return b

        async def on_timeout(self):
            for child in self.children:
                child.disabled = True
            if self.msg_inter is not None:
                try:
                    await self.msg_inter.edit_original_response(view=self)
                except Exception:
                    pass

        async def on_error(self, interaction: discord.Interaction, error: Exception, item):
            await _safe_ephemeral(interaction, embed=_make_embed(title="Action Error", description=str(error)[:600], color=0xEF4444))

    # ---------------- Modals ----------------
    class _CmdModal(discord.ui.Modal, title="Run Server Console Command"):
        cmd_in = discord.ui.TextInput(label="Command (without /)", placeholder="e.g. list, tps, whitelist add Steve", max_length=200)
        def __init__(self, on_done=None):
            super().__init__()
            self.on_done = on_done
        async def on_submit(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "run console commands")
                return
            await _safe_defer(interaction, ephemeral=True)
            cmd_txt = self.cmd_in.value.strip().lstrip("/")
            if not cmd_txt:
                await _safe_ephemeral(interaction, "Enter a valid command.")
                return
            msg, col = await asyncio.to_thread(run_action_name, "cmd", cmd_txt)
            state["status_msg"], state["status_col"] = msg, col
            if self.on_done:
                try:
                    await self.on_done(msg, col)
                except Exception:
                    pass
            await _safe_ephemeral(interaction, embed=_make_embed(title=f"> {cmd_txt[:80]}", description=f"**Result:** {msg}", color=col))

    class _PlayerModModal(discord.ui.Modal, title="Player Moderation"):
        act_in = discord.ui.TextInput(label="Action", placeholder="wl_add, wl_rem, fwl_add, fwl_rem, op, deop, kick, ban, pardon", max_length=24)
        player_in = discord.ui.TextInput(label="Player Name (prefix . for Bedrock)", max_length=32)
        reason_in = discord.ui.TextInput(label="Reason (optional, kick/ban)", required=False, max_length=120)
        def __init__(self, default_player="", on_done=None):
            super().__init__()
            self.on_done = on_done
            if default_player:
                self.player_in.default = str(default_player)[:32]
        async def on_submit(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "moderate players")
                return
            await _safe_defer(interaction, ephemeral=True)
            try:
                full_cmd = _resolve_player_mod_cmd(self.act_in.value, self.player_in.value, self.reason_in.value)
                msg, col = await asyncio.to_thread(run_action_name, "cmd", full_cmd)
                state["status_msg"], state["status_col"] = msg, col
                if self.on_done:
                    try:
                        await self.on_done(msg, col)
                    except Exception:
                        pass
                await _safe_ephemeral(interaction, embed=_make_embed(title="Moderation Applied", description=f"`{full_cmd}`\n{msg}", color=col))
            except Exception as exc:
                await _safe_ephemeral(interaction, embed=_make_embed(title="Moderation Error", description=str(exc), color=0xEF4444))

    class _SettingsModal(discord.ui.Modal, title="Edit Server Config (Restarts MC)"):
        motd_in = discord.ui.TextInput(label="MOTD", max_length=120)
        gamemode_in = discord.ui.TextInput(label="Gamemode (survival/creative/adventure)", max_length=20)
        diff_in = discord.ui.TextInput(label="Difficulty (peaceful/easy/normal/hard)", max_length=20)
        maxp_in = discord.ui.TextInput(label="Max Players (1-100)", max_length=4)
        view_in = discord.ui.TextInput(label="View Distance (3-32)", max_length=4)
        def __init__(self, cur_cfg, on_done=None):
            super().__init__()
            self.cur_cfg = cur_cfg
            self.on_done = on_done
            self.motd_in.default = str(cur_cfg.get("motd", "Fabric 26.3 Server"))[:120]
            self.gamemode_in.default = str(cur_cfg.get("gamemode", "survival"))
            self.diff_in.default = str(cur_cfg.get("difficulty", "normal"))
            self.maxp_in.default = str(cur_cfg.get("max_players", 20))
            self.view_in.default = str(cur_cfg.get("view_distance", 10))
        async def on_submit(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "edit server settings")
                return
            await _safe_defer(interaction, ephemeral=True)
            try:
                gm = self.gamemode_in.value.strip().lower()
                df = self.diff_in.value.strip().lower()
                if gm not in ("survival", "creative", "adventure", "spectator"):
                    raise ValueError("Invalid gamemode.")
                if df not in ("peaceful", "easy", "normal", "hard"):
                    raise ValueError("Invalid difficulty.")
                payload = {
                    **self.cur_cfg,
                    "restart": True,
                    "motd": self.motd_in.value.strip() or "Fabric 26.3 Server",
                    "gamemode": gm,
                    "difficulty": df,
                    "max_players": max(1, min(100, int(self.maxp_in.value.strip()))),
                    "view_distance": max(3, min(32, int(self.view_in.value.strip()))),
                }
                msg, col = await asyncio.to_thread(api_save_settings, payload)
                state["status_msg"], state["status_col"] = msg, col
                if self.on_done:
                    await self.on_done(msg, col)
                await _safe_ephemeral(interaction, msg)
            except Exception as exc:
                await _safe_ephemeral(interaction, f"Error: {exc}")

    class _SchedulesModal(discord.ui.Modal, title="Scheduled Tasks & Broadcasts"):
        restart_h = discord.ui.TextInput(label="Auto-Restart Every N Hours (0 = Off)", max_length=4)
        warn_m = discord.ui.TextInput(label="Stop Warning Minutes (0-15)", max_length=4)
        weather_m = discord.ui.TextInput(label="Auto Weather Clear Min (0 = Off)", max_length=4)
        ann_m = discord.ui.TextInput(label="Broadcast Every N Min (0 = Off)", max_length=4)
        ann_txt = discord.ui.TextInput(label="Broadcast Chat Message", required=False, max_length=180)
        def __init__(self, cur, on_done=None):
            super().__init__()
            self.on_done = on_done
            self.restart_h.default = str(cur.get("auto_restart_hours", 0))
            self.warn_m.default = str(cur.get("stop_warning_min", 5))
            self.weather_m.default = str(cur.get("weather_clear_min", 0))
            self.ann_m.default = str(cur.get("announce_min", 0))
            self.ann_txt.default = str(cur.get("announce_text", ""))[:180]
        async def on_submit(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "edit schedules")
                return
            await _safe_defer(interaction, ephemeral=True)
            try:
                msg, col = await asyncio.to_thread(api_save_schedules, {
                    "auto_restart_hours": max(0, int(self.restart_h.value.strip() or 0)),
                    "stop_warning_min": max(0, min(15, int(self.warn_m.value.strip() or 0))),
                    "weather_clear_min": max(0, int(self.weather_m.value.strip() or 0)),
                    "announce_min": max(0, int(self.ann_m.value.strip() or 0)),
                    "announce_text": self.ann_txt.value.strip(),
                })
                if self.on_done:
                    await self.on_done(msg, col)
                await _safe_ephemeral(interaction, msg)
            except Exception as exc:
                await _safe_ephemeral(interaction, f"Error: {exc}")

    class _WaypointModal(discord.ui.Modal, title="Add / Update Waypoint"):
        name_in = discord.ui.TextInput(label="Waypoint Name", placeholder="Base, Stronghold, Blaze Farm", max_length=32)
        dim_in = discord.ui.TextInput(label="Dimension (overworld / the_nether / the_end)", max_length=20)
        coords_in = discord.ui.TextInput(label="X, Y, Z Coordinates", placeholder="120, 64, -305", max_length=40)
        def __init__(self, default_dim="overworld", on_done=None):
            super().__init__()
            self.dim_in.default = str(default_dim)
            self.on_done = on_done
        async def on_submit(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "add waypoints")
                return
            await _safe_defer(interaction, ephemeral=True)
            try:
                pts = [float(x) for x in re.split(r"[\s,;]+", self.coords_in.value.strip()) if x]
                if len(pts) != 3:
                    raise ValueError("Provide exactly 3 numbers: X, Y, Z")
                msg, col = await asyncio.to_thread(api_save_waypoint, {
                    "action": "add",
                    "name": self.name_in.value.strip(),
                    "dimension": self.dim_in.value.strip().lower(),
                    "x": pts[0], "y": pts[1], "z": pts[2],
                })
                if self.on_done:
                    await self.on_done(msg, col)
                await _safe_ephemeral(interaction, msg)
            except Exception as exc:
                await _safe_ephemeral(interaction, f"Error: {exc}")

    class _LedgerFilterModal(discord.ui.Modal, title="Filter Ledger Audit"):
        player_in = discord.ui.TextInput(label="Player (blank = all)", required=False, max_length=32)
        action_in = discord.ui.TextInput(label="Action (all / block-break / item-remove...)", default="all", required=False, max_length=32)
        win_in = discord.ui.TextInput(label="Window in Minutes (1-1440)", default="60", max_length=5)
        def __init__(self, view_obj):
            super().__init__()
            self.view_obj = view_obj
            self.player_in.default = str(view_obj.player_q or "")[:32]
            self.action_in.default = str(view_obj.action_q or "all")[:32]
            self.win_in.default = str(view_obj.window_min or 60)
        async def on_submit(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "filter Ledger")
                return
            await _safe_defer(interaction, ephemeral=True)
            self.view_obj.player_q = self.player_in.value.strip()
            self.view_obj.action_q = self.action_in.value.strip() or "all"
            try:
                self.view_obj.window_min = max(1, min(1440, int(self.win_in.value.strip() or 60)))
            except Exception:
                self.view_obj.window_min = 60
            self.view_obj.page = 0
            await self.view_obj.refresh(edit_mode=True, note="Ledger filter updated.")
            await _safe_ephemeral(interaction, "Updated Ledger filter.")

    class _LedgerRollbackModal(discord.ui.Modal, title="Prepare Ledger Rollback"):
        args_in = discord.ui.TextInput(label="Rollback Filter Args", placeholder="e.g. player:Griefer time:1h range:10", max_length=100)
        def __init__(self, view_obj):
            super().__init__()
            self.view_obj = view_obj
        async def on_submit(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "rollback Ledger actions")
                return
            args = self.args_in.value.strip()
            if not args:
                await _safe_ephemeral(interaction, "Provide rollback arguments.")
                return
            self.view_obj.pending_rollback = args
            await _safe_defer(interaction, ephemeral=True)
            await self.view_obj.refresh(edit_mode=True, note=f"Confirm rollback: `/ledger rollback {args}`")
            await _safe_ephemeral(interaction, f"Click **Confirm Rollback** on the panel to execute `/ledger rollback {args}`.")

    class _ModrinthModal(discord.ui.Modal, title="Search or Install 26.3 Fabric Mod"):
        query_in = discord.ui.TextInput(label="Search Query (blank = top downloads)", required=False, max_length=60)
        slug_in = discord.ui.TextInput(label="Exact Slug to Install Now (optional)", placeholder="sodium, lithium, voicechat...", required=False, max_length=60)
        def __init__(self, view_obj):
            super().__init__()
            self.view_obj = view_obj
        async def on_submit(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "manage mods")
                return
            await _safe_defer(interaction, ephemeral=True)
            try:
                slug = self.slug_in.value.strip()
                if slug:
                    msg, col = await asyncio.to_thread(api_mods_install, slug)
                    await self.view_obj.refresh(edit_mode=True, note=msg, note_col=col)
                    await _safe_ephemeral(interaction, msg)
                else:
                    res = await asyncio.to_thread(api_mods_search, self.query_in.value.strip())
                    self.view_obj.search_results = res.get("results") or []
                    await self.view_obj.refresh(edit_mode=True, note=f"Found {len(self.view_obj.search_results)} Modrinth results.")
                    await _safe_ephemeral(interaction, "Search results updated.")
            except Exception as exc:
                await _safe_ephemeral(interaction, f"Error: {exc}")

    # ---------------- 1. Status View ----------------
    class _StatusView(_BaseView):
        def __init__(self):
            super().__init__(timeout=600)
            self._btn("↻ Refresh", discord.ButtonStyle.primary, 0, self._refresh_cb)
            self._btn("Open Hub", discord.ButtonStyle.secondary, 0, self._hub_cb)
            self._btn("Join / Links", discord.ButtonStyle.secondary, 0, self._links_cb)

        async def _refresh_cb(self, interaction: discord.Interaction):
            await _safe_defer(interaction)
            snap = await asyncio.to_thread(collect_state)
            emb = _make_embed(
                title=f"MC 26.3 SMP — {snap.get('status', 'OFFLINE')}",
                color=_discord_status_color(snap.get("status")),
                fields=_build_status_embed_fields(snap),
                footer=f"Updated {datetime.datetime.now().strftime('%H:%M:%S')} · {_DISCORD_BRAND_FOOTER}",
            )
            await interaction.edit_original_response(embed=emb, view=self)

        async def _hub_cb(self, interaction: discord.Interaction):
            await _safe_defer(interaction)
            v = _HubPanelView("server")
            v.msg_inter = interaction
            await v.refresh(interaction, edit_mode=False)

        async def _links_cb(self, interaction: discord.Interaction):
            await _safe_ephemeral(interaction, embed=_build_links_embed(_is_admin(interaction.user.id)))

    # ---------------- 2. Command Result View ----------------
    class _CmdResultView(_BaseView):
        def __init__(self, last_cmd):
            super().__init__(timeout=300)
            self.last_cmd = last_cmd
            self._btn("↻ Re-run", discord.ButtonStyle.primary, 0, self._rerun_cb)
            self._btn("New Command", discord.ButtonStyle.secondary, 0, self._new_cb)

        async def _rerun_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "run console commands")
                return
            await _safe_defer(interaction)
            msg, col = await asyncio.to_thread(run_action_name, "cmd", self.last_cmd)
            snap = await asyncio.to_thread(collect_state)
            tail = _filter_discord_logs((snap.get("logs") or {}).get("lines") or [], "all", False, 8)
            safe_tail = _discord_escape_fence("\n".join(tail) or "(No logs yet)")
            emb = _make_embed(
                title=f"> {self.last_cmd[:65]}",
                description=f"**Result:** {msg}\n```\n{safe_tail[:3200]}\n```",
                color=_discord_hex_color(col, 0x0D9488),
            )
            await interaction.edit_original_response(embed=emb, view=self)

        async def _new_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "run console commands")
                return
            await interaction.response.send_modal(_CmdModal())

    # ---------------- 3. Server Confirm View ----------------
    class _ServerConfirmView(_BaseView):
        def __init__(self, action, label):
            super().__init__(timeout=120)
            self.action = action
            self.label = label
            self._btn(f"Confirm {label}", discord.ButtonStyle.danger, 0, self._confirm_cb)
            self._btn("Cancel", discord.ButtonStyle.secondary, 0, self._cancel_cb)

        async def _confirm_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, f"execute {self.label}")
                return
            await _safe_defer(interaction)
            for c in self.children:
                c.disabled = True
            msg, col = await asyncio.to_thread(run_action_name, self.action)
            state["status_msg"], state["status_col"] = msg, col
            await interaction.edit_original_response(
                embed=_make_embed(title=self.label, description=msg, color=col),
                view=self,
            )

        async def _cancel_cb(self, interaction: discord.Interaction):
            await _safe_defer(interaction)
            for c in self.children:
                c.disabled = True
            await interaction.edit_original_response(
                embed=_make_embed(title="Cancelled", description=f"**{self.label}** was cancelled.", color=0x64748B),
                view=self,
            )

    # ---------------- 4. Console View ----------------
    class _ConsoleView(_BaseView):
        def __init__(self, filt="all"):
            super().__init__(timeout=600)
            self.filt = filt if filt in ("all", "warn", "err", "chat") else "all"
            self.newest_top = False

        def _rebuild(self):
            self.clear_items()
            for fid, lbl in (("all", "All"), ("warn", "Warn"), ("err", "Errors"), ("chat", "Chat")):
                self._btn(lbl, discord.ButtonStyle.primary if self.filt == fid else discord.ButtonStyle.secondary, 0, self._set_filt(fid))
            self._btn("↻ Refresh", discord.ButtonStyle.secondary, 0, self._refresh_cb)
            self._btn("Run Command", discord.ButtonStyle.success, 1, self._modal_cb)
            self._btn("Flip Order", discord.ButtonStyle.secondary, 1, self._flip_cb)
            for cmd_s, lbl in (("list", "list"), ("tps", "tps"), ("save-all", "save-all")):
                self._btn(lbl, discord.ButtonStyle.secondary, 1, self._quick_cmd(cmd_s))

        def _set_filt(self, fid):
            async def _cb(interaction: discord.Interaction):
                if not _is_admin(interaction.user.id):
                    await _deny_admin(interaction, "view server console")
                    return
                self.filt = fid
                await _safe_defer(interaction)
                await self.refresh(edit_mode=True)
            return _cb

        async def _flip_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "view server console")
                return
            self.newest_top = not self.newest_top
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def _refresh_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "view server console")
                return
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def _modal_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "run console commands")
                return
            await interaction.response.send_modal(_CmdModal(on_done=lambda m, c: self.refresh(edit_mode=True, note=m)))

        def _quick_cmd(self, cmd_s):
            async def _cb(interaction: discord.Interaction):
                if not _is_admin(interaction.user.id):
                    await _deny_admin(interaction, "run console commands")
                    return
                await _safe_defer(interaction)
                msg, col = await asyncio.to_thread(run_action_name, "cmd", cmd_s)
                await self.refresh(edit_mode=True, note=f"`{cmd_s}`: {msg}")
            return _cb

        async def refresh(self, interaction=None, edit_mode=True, note=""):
            if interaction is not None:
                self.msg_inter = interaction
            snap = await asyncio.to_thread(collect_state)
            logs_obj = snap.get("logs") or {}
            lines = _filter_discord_logs(logs_obj.get("lines") or [], self.filt, self.newest_top, 16)
            body = _discord_escape_fence("\n".join(ln[-140:] for ln in lines) or "(No matching lines)")
            ord_lbl = "Newest first" if self.newest_top else "Chronological"
            desc = f"**Status:** `{snap.get('status', 'OFFLINE')}` · **Filter:** `{self.filt}` · **Order:** `{ord_lbl}`\n```\n{body[:3300]}\n```"
            if note:
                desc += f"\n> {note}"
            emb = _make_embed(
                title="Live Server Console",
                description=desc,
                color=_discord_status_color(snap.get("status")),
                footer=f"Total {logs_obj.get('total', 0)} · Warn {logs_obj.get('warn', 0)} · Error {logs_obj.get('err', 0)}",
            )
            self._rebuild()
            await _send_or_edit(self.msg_inter, emb, self, edit_mode=edit_mode)

    # ---------------- 5. Players Directory View ----------------
    class _PlayersView(_BaseView):
        def __init__(self, sub="directory"):
            super().__init__(timeout=600)
            self.sub = sub
            self.cached_ov = None

        def _rebuild(self):
            self.clear_items()
            for sid, lbl in (("directory", "Directory"), ("whitelist", "Whitelist"), ("ops_bans", "Ops & Bans")):
                self._btn(lbl, discord.ButtonStyle.primary if self.sub == sid else discord.ButtonStyle.secondary, 0, self._set_sub(sid))
            self._btn("Moderate", discord.ButtonStyle.secondary, 0, self._mod_cb)
            self._btn("↻ Refresh", discord.ButtonStyle.secondary, 0, self._ref_cb)
            known = _dedupe_player_dicts((self.cached_ov or {}).get("known") or [])
            opts = [
                discord.SelectOption(
                    label=f"{'🟢' if p.get('online') else '⚪'} {p['name']} ({'BR' if p.get('bedrock') else 'JV'})"[:95],
                    description=f"Playtime {_fmt_discord_playtime(p.get('playtime_sec'))} · Kills {p.get('mob_kills', 0)}"[:95],
                    value=str(p["uuid"])[:95],
                )
                for p in known[:25]
            ]
            sel = discord.ui.Select(
                placeholder="Open player PNG & NBT Inspector...",
                options=opts or [discord.SelectOption(label="No recorded players yet", value="__none__")],
                disabled=not opts,
                row=1,
            )
            sel.callback = self._pick_player_cb
            self.add_item(sel)

        def _set_sub(self, sid):
            async def _cb(interaction: discord.Interaction):
                self.sub = sid
                await _safe_defer(interaction)
                await self.refresh(edit_mode=True)
            return _cb

        async def _ref_cb(self, interaction: discord.Interaction):
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def _mod_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "moderate players")
                return
            await interaction.response.send_modal(_PlayerModModal(on_done=lambda m, c: self.refresh(edit_mode=True, note=m)))

        async def _pick_player_cb(self, interaction: discord.Interaction):
            uid = interaction.data["values"][0]
            if uid == "__none__":
                await _safe_defer(interaction)
                return
            await _safe_defer(interaction)
            pv = _PlayerInspectorView(player_uuid=uid)
            pv.msg_inter = interaction
            await pv.refresh(interaction, edit_mode=False)

        async def refresh(self, interaction=None, edit_mode=True, note=""):
            if interaction is not None:
                self.msg_inter = interaction
            ov = await asyncio.to_thread(api_players_overview)
            self.cached_ov = ov
            known = _dedupe_player_dicts(ov.get("known") or [])
            online_k = [p for p in known if p.get("online")]
            offline_k = [p for p in known if not p.get("online")]
            wl_lbl = "ON" if ov.get("whitelist_enabled") else "OFF"
            fields = []
            if self.sub == "whitelist":
                wl_clean = _dedupe_player_names([x.get("name") for x in (ov.get("whitelist") or []) if isinstance(x, dict)])
                desc = f"**Whitelist Enforced:** `{wl_lbl}` · **Entries:** `{len(wl_clean)}`"
                fields.append({
                    "name": "Whitelisted Players",
                    "value": ("\n".join(f"• `{nm}` ({'Bedrock' if nm.startswith('.') else 'Java'})" for nm in wl_clean[:30]) or "*Whitelist is empty*")[:1024],
                    "inline": False,
                })
            elif self.sub == "ops_bans":
                ops = ov.get("ops") or []
                bans = ov.get("banned") or []
                desc = f"**Operators:** `{len(ops)}` · **Banned:** `{len(bans)}`"
                fields.append({
                    "name": "Operators",
                    "value": (", ".join(f"`{x['name']}` (L{x.get('level', 4)})" for x in ops[:20]) or "*None*")[:1024],
                    "inline": False,
                })
                fields.append({
                    "name": "Banned",
                    "value": ("\n".join(f"• `{x['name']}` — {x.get('reason', 'Banned')}" for x in bans[:15]) or "*None*")[:1024],
                    "inline": False,
                })
            else:
                desc = f"**Whitelist:** `{wl_lbl}` · **Known:** `{len(known)}` · **Online:** `{len(online_k)}`"
                if online_k:
                    fields.append({
                        "name": f"Online Now ({len(online_k)})",
                        "value": "\n".join(
                            f"🟢 **{p['name']}** ({'BR' if p.get('bedrock') else 'JV'}) — `{_fmt_discord_playtime(p.get('playtime_sec'))}`"
                            for p in online_k[:15]
                        )[:1024],
                        "inline": False,
                    })
                if offline_k:
                    fields.append({
                        "name": f"Top Offline / Playtime ({len(offline_k)})",
                        "value": "\n".join(
                            f"⚪ **{p['name']}** ({'BR' if p.get('bedrock') else 'JV'}) — `{_fmt_discord_playtime(p.get('playtime_sec'))}` · `{p.get('blocks_mined', 0):,}` mined"
                            for p in offline_k[:12]
                        )[:1024],
                        "inline": False,
                    })
                if not online_k and not offline_k:
                    desc += "\n*No recorded players yet.*"
            if note:
                desc += f"\n> {note}"
            emb = _make_embed(title="Players", description=desc, fields=fields, color=0x0D9488)
            self._rebuild()
            await _send_or_edit(self.msg_inter, emb, self, edit_mode=edit_mode)

    # ---------------- 6. Player Inspector (PNG + Recursive NBT/Container Drill-Down) ----------------
    class _PlayerInspectorView(_BaseView):
        def __init__(self, player_uuid="", player_name="", backup_name="", initial_mode="gear"):
            super().__init__(timeout=890)
            self.player_uuid = player_uuid
            self.player_name = player_name
            self.backup_name = str(backup_name or "").strip()
            self.mode = initial_mode
            self.bucket = "inventory"
            self.item_path = []
            self.bucket_page = 0
            self.sub_page = 0
            self.detail = None
            self.sync_next = not bool(self.backup_name)

        def _rebuild(self):
            self.clear_items()
            d = self.detail or {}
            # Row 0: clean mode tabs
            self._btn("Gear PNG", discord.ButtonStyle.primary if self.mode == "gear" else discord.ButtonStyle.secondary, 0, self._set_mode("gear"))
            self._btn("NBT Inspector", discord.ButtonStyle.primary if self.mode == "nbt" else discord.ButtonStyle.secondary, 0, self._set_mode("nbt"))
            self._btn("Stats", discord.ButtonStyle.primary if self.mode == "stats" else discord.ButtonStyle.secondary, 0, self._set_mode("stats"))
            if not self.backup_name:
                self._btn("Sync Live", discord.ButtonStyle.success, 0, self._sync_cb)
                self._btn("Moderate", discord.ButtonStyle.secondary, 0, self._mod_cb)
            else:
                self._btn("↻ Refresh", discord.ButtonStyle.secondary, 0, self._ref_cb)

            if self.mode == "nbt" and d:
                inv_n = len(d.get("inventory") or [])
                arm_n = sum(1 for v in (d.get("armor") or {}).values() if v)
                ec_n = len(d.get("ender_chest") or [])
                # Row 1: container bucket selector + Back/Page controls
                self._btn(f"Inventory ({inv_n})", discord.ButtonStyle.primary if self.bucket == "inventory" else discord.ButtonStyle.secondary, 1, self._set_bucket("inventory"))
                self._btn(f"Armor/Off ({arm_n})", discord.ButtonStyle.primary if self.bucket == "armor" else discord.ButtonStyle.secondary, 1, self._set_bucket("armor"))
                self._btn(f"Ender Chest ({ec_n})", discord.ButtonStyle.primary if self.bucket == "ender_chest" else discord.ButtonStyle.secondary, 1, self._set_bucket("ender_chest"))
                if self.item_path:
                    self._btn("⬅ Back", discord.ButtonStyle.secondary, 1, self._back_cb)
                    cur_item_hdr, _ = _resolve_item_path(d, self.bucket, self.item_path)
                    sub_total = len((cur_item_hdr or {}).get("contents") or [])
                    if sub_total > 25:
                        sub_pages = max(1, (sub_total + 24) // 25)
                        self.sub_page = max(0, min(self.sub_page, sub_pages - 1))
                        self._btn(f"Page {self.sub_page + 1}/{sub_pages}", discord.ButtonStyle.secondary, 1, self._next_sub_page_cb)
                else:
                    total_items = len(_collect_player_bucket_items(d, self.bucket))
                    if total_items > 25:
                        b_pages = max(1, (total_items + 24) // 25)
                        self.bucket_page = max(0, min(self.bucket_page, b_pages - 1))
                        self._btn(f"Page {self.bucket_page + 1}/{b_pages}", discord.ButtonStyle.secondary, 1, self._next_page_cb)

                # Row 2: item / nested-container selector dropdown (max 25 options)
                if not self.item_path:
                    entries = _collect_player_bucket_items(d, self.bucket)
                    start = self.bucket_page * 25
                    chunk = entries[start:start + 25]
                    opts = []
                    for key, sl_lbl, it in chunk:
                        nm = str(it.get("name") or _fmt_mc_id(it.get("id")))
                        cnt = int(it.get("count", 1) or 1)
                        badges = _item_tag_badges(it)
                        lbl = f"{sl_lbl}: {nm}" + (f" x{cnt}" if cnt > 1 else "")
                        desc_s = badges or ("Plain stack" if not _item_has_nbt_details(it) else "NBT data")
                        opts.append(discord.SelectOption(label=lbl[:95], description=desc_s[:95], value=f"root:{key}"[:95]))
                    placeholder = f"Pick an item in {self.bucket.replace('_', ' ').title()}..."
                else:
                    cur_item, _ = _resolve_item_path(d, self.bucket, self.item_path)
                    contents = (cur_item or {}).get("contents") or []
                    sub_start = self.sub_page * 25
                    sub_chunk = contents[sub_start:sub_start + 25]
                    opts = []
                    for offset, sub in enumerate(sub_chunk):
                        idx = sub_start + offset
                        nm = str(sub.get("name") or _fmt_mc_id(sub.get("id")))
                        cnt = int(sub.get("count", 1) or 1)
                        badges = _item_tag_badges(sub)
                        lbl = f"{idx + 1}. {nm}" + (f" x{cnt}" if cnt > 1 else "")
                        opts.append(discord.SelectOption(label=lbl[:95], description=(badges or "Inspect item")[:95], value=f"sub:{idx}"[:95]))
                    placeholder = "Drill into item inside container..." if opts else "Container is empty"
                if opts:
                    sel = discord.ui.Select(placeholder=placeholder[:100], options=opts, row=2)
                    sel.callback = self._pick_item_cb
                    self.add_item(sel)

        def _set_mode(self, m):
            async def _cb(interaction: discord.Interaction):
                self.mode = m
                await _safe_defer(interaction)
                await self.refresh(edit_mode=True)
            return _cb

        def _set_bucket(self, bk):
            async def _cb(interaction: discord.Interaction):
                self.bucket = bk
                self.item_path = []
                self.bucket_page = 0
                self.sub_page = 0
                await _safe_defer(interaction)
                await self.refresh(edit_mode=True)
            return _cb

        async def _back_cb(self, interaction: discord.Interaction):
            if self.item_path:
                self.item_path.pop()
            self.sub_page = 0
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def _next_page_cb(self, interaction: discord.Interaction):
            total = len(_collect_player_bucket_items(self.detail or {}, self.bucket))
            pages = max(1, (total + 24) // 25)
            self.bucket_page = (self.bucket_page + 1) % pages
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def _next_sub_page_cb(self, interaction: discord.Interaction):
            cur_it, _ = _resolve_item_path(self.detail or {}, self.bucket, self.item_path)
            total = len((cur_it or {}).get("contents") or [])
            pages = max(1, (total + 24) // 25)
            self.sub_page = (self.sub_page + 1) % pages
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def _pick_item_cb(self, interaction: discord.Interaction):
            val = str(interaction.data["values"][0] or "")
            if val.startswith("root:"):
                self.item_path = [val[5:]]
            elif val.startswith("sub:"):
                self.item_path.append(val[4:])
            self.sub_page = 0
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def _sync_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "flush live player data")
                return
            self.sync_next = True
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True, note="Flushed live playerdata.")

        async def _ref_cb(self, interaction: discord.Interaction):
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def _mod_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "moderate players")
                return
            nm = (self.detail or {}).get("name") or self.player_name
            await interaction.response.send_modal(_PlayerModModal(default_player=nm, on_done=lambda m, c: self.refresh(edit_mode=True, note=m)))

        async def refresh(self, interaction=None, edit_mode=True, note=""):
            if interaction is not None:
                self.msg_inter = interaction
            if self.detail is None or self.sync_next:
                self.detail = await asyncio.to_thread(
                    api_player_detail, self.player_uuid, self.player_name, bool(self.sync_next), self.backup_name
                )
                self.sync_next = False
                self.player_uuid = self.detail.get("uuid") or self.player_uuid
                self.player_name = self.detail.get("name") or self.player_name
            d = self.detail
            files = []
            if self.mode == "stats":
                ps = d.get("stats") or {}
                adv = d.get("advancements") or {}
                fields = [
                    {"name": "Totals", "value": f"Playtime `{_fmt_discord_playtime(ps.get('playtime_sec'))}`\nMobs `{ps.get('mob_kills', 0)}` · PvP `{ps.get('player_kills', 0)}` · Deaths `{ps.get('deaths', 0)}`", "inline": True},
                    {"name": "Travel & Mining", "value": f"Mined `{ps.get('blocks_mined', 0):,}`\nWalk `{ps.get('walk_blocks', 0):,}m` · Elytra `{ps.get('elytra_blocks', 0):,}m`", "inline": True},
                    {"name": "Top Mined", "value": (", ".join(f"{_fmt_mc_id(x['id'])} ({x['count']:,})" for x in (ps.get("top_mined") or [])[:5]) or "*None*")[:1024], "inline": False},
                    {"name": "Top Killed", "value": (", ".join(f"{_fmt_mc_id(x['id'])} ({x['count']:,})" for x in (ps.get("top_killed") or [])[:5]) or "*None*")[:1024], "inline": False},
                    {"name": f"Advancements ({adv.get('completed', 0)}/{adv.get('total', 0)})", "value": (", ".join((adv.get("recent") or [])[:6]) or "*None*")[:1024], "inline": False},
                ]
                emb = _make_embed(title=f"{d.get('name', 'Player')} — Stats", description=note or None, fields=fields, color=0x0D9488)
            elif self.mode == "nbt":
                if self.item_path:
                    cur_it, crumbs = _resolve_item_path(d, self.bucket, self.item_path)
                    if cur_it is not None:
                        info = _build_item_detail_embed_info(d.get("name", "Player"), self.bucket, cur_it, crumbs)
                        if note:
                            info["description"] += f"\n\n> {note}"
                        emb = _make_embed(info)
                    else:
                        self.item_path = []
                        emb = _make_embed(title=f"{d.get('name', 'Player')} — NBT Inspector", description="Item no longer present. Select another item below.", color=0x0D9488)
                else:
                    b_lbl = {"inventory": "Inventory", "armor": "Armor & Offhand", "ender_chest": "Ender Chest"}.get(self.bucket, self.bucket)
                    items = _collect_player_bucket_items(d, self.bucket)
                    special = [(sl, it) for _, sl, it in items if _item_has_nbt_details(it)]
                    lines = [f"Pick any item from **{b_lbl}** below to inspect its **enchants**, **durability**, **custom name**, or nested **Shulker / Bundle** items."]
                    if special:
                        lines.append(f"**With NBT/Containers ({len(special)}):** " + ", ".join(
                            f"`{sl}` ({_item_tag_badges(it)})" for sl, it in special[:10]
                        ))
                        if len(special) > 10:
                            lines[-1] += f" (+{len(special) - 10})"
                    elif not items:
                        lines.append(f"*{b_lbl} is empty.*")
                    if note:
                        lines.append(f"\n> {note}")
                    emb = _make_embed(title=f"{d.get('name', 'Player')} — {b_lbl} NBT", description="\n".join(lines), color=0xA855F7)
            else:
                desc = _format_player_clean_header(d)
                if note:
                    desc += f"\n> {note}"
                emb = _make_embed(title=f"Player — {d.get('name', 'Player')}", description=desc, color=0x10B981 if d.get("online") else 0x64748B)
                png_buf = await asyncio.to_thread(_render_discord_inventory_png, d)
                if png_buf:
                    emb.set_image(url="attachment://inventory.png")
                    files = [discord.File(png_buf, filename="inventory.png")]
            self._rebuild()
            await _send_or_edit(self.msg_inter, emb, self, files=files, edit_mode=edit_mode)

    # ---------------- 7. Auto-Zoomed Map View (All Dimensions) ----------------
    class _MapView(_BaseView):
        def __init__(self, dimension="overworld", include_waypoints=False, backup_name=""):
            super().__init__(timeout=600)
            self.dimension = str(dimension or "overworld").replace("minecraft:", "").lower()
            if self.dimension not in ("overworld", "the_nether", "the_end"):
                self.dimension = "overworld"
            self.include_waypoints = bool(include_waypoints)
            self.backup_name = str(backup_name or "").strip()
            self.sync_next = not bool(self.backup_name)
            self.cached_radar = None

        def _rebuild(self):
            self.clear_items()
            for did, lbl in (("overworld", "Overworld"), ("the_nether", "Nether"), ("the_end", "The End")):
                self._btn(lbl, discord.ButtonStyle.primary if self.dimension == did else discord.ButtonStyle.secondary, 0, self._set_dim(did))
            self._btn(
                "Zoom: +WP" if self.include_waypoints else "Zoom: Players",
                discord.ButtonStyle.success if not self.include_waypoints else discord.ButtonStyle.secondary,
                0,
                self._toggle_zoom_cb,
            )
            self._btn("Sync Pos", discord.ButtonStyle.secondary, 0, self._sync_cb)
            if not self.backup_name:
                self._btn("+ Waypoint", discord.ButtonStyle.secondary, 1, self._add_wp_cb)
                wps = [w for w in ((self.cached_radar or {}).get("waypoints") or []) if str(w.get("dimension", "overworld")).replace("minecraft:", "").lower() == self.dimension]
                if wps:
                    opts = [
                        discord.SelectOption(
                            label=f"Delete: {w.get('name', 'WP')}"[:95],
                            description=f"{int(round(float(w.get('x', 0))))}, {int(round(float(w.get('y', 64))))}, {int(round(float(w.get('z', 0))))}"[:95],
                            value=str(w.get("name", ""))[:95],
                        )
                        for w in wps[:25]
                    ]
                    sel = discord.ui.Select(placeholder="Delete a waypoint in this dimension...", options=opts, row=2)
                    sel.callback = self._del_wp_cb
                    self.add_item(sel)

        def _set_dim(self, did):
            async def _cb(interaction: discord.Interaction):
                self.dimension = did
                await _safe_defer(interaction)
                await self.refresh(edit_mode=True)
            return _cb

        async def _toggle_zoom_cb(self, interaction: discord.Interaction):
            self.include_waypoints = not self.include_waypoints
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def _sync_cb(self, interaction: discord.Interaction):
            if not self.backup_name and not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "flush live player positions")
                return
            self.sync_next = True
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True, note="Synced latest positions.")

        async def _add_wp_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "add waypoints")
                return
            await interaction.response.send_modal(_WaypointModal(default_dim=self.dimension, on_done=lambda m, c: self.refresh(edit_mode=True, note=m)))

        async def _del_wp_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "delete waypoints")
                return
            wp_name = interaction.data["values"][0]
            await _safe_defer(interaction)
            msg, col = await asyncio.to_thread(api_save_waypoint, {"action": "delete", "name": wp_name})
            await self.refresh(edit_mode=True, note=msg)

        async def refresh(self, interaction=None, edit_mode=True, note=""):
            if interaction is not None:
                self.msg_inter = interaction
            if self.cached_radar is None or self.sync_next:
                self.cached_radar = await asyncio.to_thread(api_radar, bool(self.sync_next), "live", False, self.backup_name)
                self.sync_next = False
            rad = self.cached_radar or {"players": [], "waypoints": []}
            r_pls = _dedupe_player_dicts([
                p for p in (rad.get("players") or [])
                if str(p.get("dimension", "overworld")).replace("minecraft:", "").lower() == self.dimension
            ])
            r_wps = [
                w for w in (rad.get("waypoints") or [])
                if str(w.get("dimension", "overworld")).replace("minecraft:", "").lower() == self.dimension
            ]
            png_buf, vp = await asyncio.to_thread(
                _render_discord_radar_png, rad, self.dimension, self.include_waypoints, True
            )
            seed_s = str(rad.get("seed") or "").strip()
            wkd_dim = -1 if self.dimension == "the_nether" else 1 if self.dimension == "the_end" else 0
            fx, fz = (int(round(vp["mid_x"])), int(round(vp["mid_z"]))) if vp else (0, 0)
            wkd_url = f"https://wkd.gg/minecraft/world-explorer/?seed={urllib.parse.quote(seed_s or '0')}&edition=java&version=26.3&dimension={wkd_dim}&x={fx}&z={fz}&zoom=1&px={fx}&pz={fz}"
            p_lines = "\n".join(
                f"{'🟢' if p.get('online') else '⚪'} **{p['name']}**: `{int(round(float(p.get('x', 0) or 0)))}, {int(round(float(p.get('y', 0) or 0)))}, {int(round(float(p.get('z', 0) or 0)))}`"
                for p in r_pls[:15]
                if p.get("x") is not None and p.get("z") is not None
            ) or "*No players in this dimension*"
            w_line = ", ".join(f"`{w['name']}`" for w in r_wps[:10]) or "*None*"
            span_txt = f"{int(round(vp['span']))}b" if vp else "—"
            src_txt = f" · Backup `{self.backup_name}`" if self.backup_name else ""
            desc = (
                f"**Seed:** `{seed_s or 'Unknown'}` · **Span:** `{span_txt}` · [WKD.gg Explorer]({wkd_url}){src_txt}\n"
                f"**Players ({len(r_pls)}):**\n{p_lines}\n"
                f"**Waypoints ({len(r_wps)}):** {w_line}"
            )
            if note:
                desc += f"\n> {note}"
            dim_title = {"overworld": "Overworld", "the_nether": "The Nether", "the_end": "The End"}.get(self.dimension, self.dimension)
            emb = _make_embed(title=f"World Map — {dim_title}", description=desc, color=0x10B981 if self.dimension == "overworld" else (0xF87171 if self.dimension == "the_nether" else 0xC084FC))
            files = []
            if png_buf:
                emb.set_image(url="attachment://map.png")
                files = [discord.File(png_buf, filename="map.png")]
            self._rebuild()
            await _send_or_edit(self.msg_inter, emb, self, files=files, edit_mode=edit_mode)

    # ---------------- 8. Ledger Audit + CSV Export + Rollback ----------------
    class _LedgerView(_BaseView):
        def __init__(self, player_q="", action_q="all", window_min=60, backup_name=""):
            super().__init__(timeout=600)
            self.player_q = str(player_q or "").strip()
            self.action_q = str(action_q or "all").strip()
            self.window_min = max(1, min(1440, int(window_min or 60)))
            self.backup_name = str(backup_name or "").strip()
            self.players_only = False
            self.page = 0
            self.per_page = 10
            self.cached_data = None
            self.pending_rollback = None

        def _rebuild(self):
            self.clear_items()
            evs = (self.cached_data or {}).get("events") or []
            max_page = max(0, (len(evs) - 1) // self.per_page)
            self._btn("◀ Prev", discord.ButtonStyle.secondary, 0, self._prev_cb, disabled=(self.page <= 0))
            self._btn("Next ▶", discord.ButtonStyle.secondary, 0, self._next_cb, disabled=(self.page >= max_page))
            self._btn("Filter", discord.ButtonStyle.primary, 0, self._filter_cb)
            self._btn("Players Only" if not self.players_only else "All Sources", discord.ButtonStyle.secondary, 0, self._toggle_src_cb)
            self._btn("↻ Refresh", discord.ButtonStyle.secondary, 0, self._ref_cb)
            self._btn("⬇ Download CSV", discord.ButtonStyle.success, 1, self._csv_cb, disabled=(not evs))
            if not self.backup_name:
                if self.pending_rollback:
                    self._btn("Confirm Rollback", discord.ButtonStyle.danger, 1, self._confirm_rb_cb)
                    self._btn("Cancel", discord.ButtonStyle.secondary, 1, self._cancel_rb_cb)
                else:
                    self._btn("↩ Rollback", discord.ButtonStyle.danger, 1, self._rb_modal_cb)

        async def _prev_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "browse Ledger")
                return
            self.page = max(0, self.page - 1)
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def _next_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "browse Ledger")
                return
            self.page += 1
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def _filter_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "filter Ledger")
                return
            await interaction.response.send_modal(_LedgerFilterModal(self))

        async def _toggle_src_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "filter Ledger")
                return
            self.players_only = not self.players_only
            self.page = 0
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def _ref_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "browse Ledger")
                return
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def _csv_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "export Ledger CSV")
                return
            await _safe_defer(interaction, ephemeral=True)
            data = self.cached_data or await asyncio.to_thread(
                api_ledger_query, self.player_q, self.action_q, 500, self.players_only, self.window_min, self.backup_name
            )
            evs = data.get("events") or []
            if not evs:
                await _safe_ephemeral(interaction, "No Ledger events to export for this filter.")
                return
            csv_buf = await asyncio.to_thread(_build_ledger_csv_bytes, evs)
            ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
            fn = f"ledger_{ts}.csv"
            await _safe_ephemeral(
                interaction,
                embed=_make_embed(title="Ledger CSV Export", description=f"Exported **{len(evs)}** rows (`window: {self.window_min}m`).", color=0x10B981),
                file_obj=discord.File(csv_buf, filename=fn),
            )

        async def _rb_modal_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "rollback Ledger actions")
                return
            await interaction.response.send_modal(_LedgerRollbackModal(self))

        async def _confirm_rb_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "rollback Ledger actions")
                return
            rb_args = self.pending_rollback
            self.pending_rollback = None
            await _safe_defer(interaction)
            msg, col = await asyncio.to_thread(run_action_name, "ledger_rollback", rb_args)
            await self.refresh(edit_mode=True, note=msg)

        async def _cancel_rb_cb(self, interaction: discord.Interaction):
            self.pending_rollback = None
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True, note="Rollback cancelled.")

        async def refresh(self, interaction=None, edit_mode=True, note=""):
            if interaction is not None:
                self.msg_inter = interaction
            data = await asyncio.to_thread(
                api_ledger_query, self.player_q, self.action_q, 500, self.players_only, self.window_min, self.backup_name
            )
            self.cached_data = data
            evs = data.get("events") or []
            max_page = max(0, (len(evs) - 1) // self.per_page)
            self.page = max(0, min(self.page, max_page))
            slice_e = evs[self.page * self.per_page:(self.page + 1) * self.per_page]
            filt_txt = f"Player: `{self.player_q or 'all'}` · Action: `{self.action_q}` · Window: `{self.window_min}m`"
            if self.backup_name:
                filt_txt += f" · Backup: `{self.backup_name}`"
            if not data.get("available"):
                desc = f"{filt_txt}\n\n*{data.get('note', 'Ledger DB not available yet.')}*"
            elif not slice_e:
                desc = f"{filt_txt}\n\n*No matching events found in window.*"
            else:
                rows = [
                    f"`{e['time'][11:19]}` **{e['player']}** `{e['action']}` **{e['object'] or e['old_object'] or '—'}** @ `{e['x']},{e['y']},{e['z']}`{' `[RB]`' if e.get('rolled_back') else ''}"
                    for e in slice_e
                ]
                desc = f"{filt_txt}\n**Showing {len(slice_e)} of {len(evs)}** *(Page {self.page + 1}/{max_page + 1})*\n\n" + "\n".join(rows)
            if self.pending_rollback:
                desc += f"\n\n⚠️ **Confirm Rollback:** `/ledger rollback {self.pending_rollback}`"
            if note:
                desc += f"\n> {note}"
            emb = _make_embed(
                title="Ledger Audit",
                description=desc,
                color=0xF59E0B if self.pending_rollback else 0x38BDF8,
            )
            self._rebuild()
            await _send_or_edit(self.msg_inter, emb, self, edit_mode=edit_mode)

    # ---------------- 9. Backups Manager + Direct Download + Restore Confirm ----------------
    class _BackupsView(_BaseView):
        def __init__(self):
            super().__init__(timeout=600)
            self.snaps = []
            self.selected = ""
            self.pending_restore = None

        def _rebuild(self):
            self.clear_items()
            self._btn("Backup Now", discord.ButtonStyle.success, 0, self._backup_now_cb)
            self._btn("⬇ Download", discord.ButtonStyle.primary, 0, self._download_cb, disabled=(not self.selected))
            if self.pending_restore:
                self._btn("Confirm Restore", discord.ButtonStyle.danger, 0, self._confirm_restore_cb)
                self._btn("Cancel", discord.ButtonStyle.secondary, 0, self._cancel_restore_cb)
            else:
                self._btn("♻ Restore", discord.ButtonStyle.danger, 0, self._ask_restore_cb, disabled=(not self.selected))
            self._btn("↻ Refresh", discord.ButtonStyle.secondary, 0, self._ref_cb)
            opts = [
                discord.SelectOption(
                    label=s["name"][:95],
                    description=f"{s['size_mb']} MB · {s['time']}"[:95],
                    value=s["name"][:95],
                    default=(s["name"] == self.selected),
                )
                for s in self.snaps[:25]
            ]
            sel = discord.ui.Select(
                placeholder="Select a snapshot to download or restore...",
                options=opts or [discord.SelectOption(label="No snapshots yet", value="__none__")],
                disabled=not opts,
                row=1,
            )
            sel.callback = self._select_cb
            self.add_item(sel)

        async def _select_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "manage backups")
                return
            val = interaction.data["values"][0]
            if val != "__none__":
                self.selected = val
                self.pending_restore = None
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def _backup_now_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "create backups")
                return
            await _safe_defer(interaction)
            msg, col = await asyncio.to_thread(run_action_name, "backup")
            state["status_msg"], state["status_col"] = msg, col
            await self.refresh(edit_mode=True, note=msg)

        async def _download_cb(self, interaction: discord.Interaction):
            if not self.selected:
                await _safe_ephemeral(interaction, "Select a snapshot first.")
                return
            await _send_snapshot_download(interaction, self.selected)

        async def _ask_restore_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "restore snapshots")
                return
            if not self.selected:
                await _safe_defer(interaction)
                return
            self.pending_restore = self.selected
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def _cancel_restore_cb(self, interaction: discord.Interaction):
            self.pending_restore = None
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True, note="Restore cancelled.")

        async def _confirm_restore_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "restore snapshots")
                return
            target = self.pending_restore
            self.pending_restore = None
            await _safe_defer(interaction)
            try:
                msg, col = await asyncio.to_thread(api_restore_snapshot, target)
                state["status_msg"], state["status_col"] = msg, col
                await self.refresh(edit_mode=True, note=msg)
            except Exception as exc:
                await self.refresh(edit_mode=True, note=f"Restore failed: {exc}")

        async def _ref_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "manage backups")
                return
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def refresh(self, interaction=None, edit_mode=True, note=""):
            if interaction is not None:
                self.msg_inter = interaction
            sn = await asyncio.to_thread(api_get_snapshots)
            self.snaps = sn.get("snapshots") or []
            if self.selected not in [s["name"] for s in self.snaps]:
                self.selected = self.snaps[0]["name"] if self.snaps else ""
            lines = [
                f"{'▶ ' if s['name'] == self.selected else '• '} **[{s.get('tier_label') or 'Snapshot'}]** `{s['name']}` — **{s['size_mb']} MB** ({s['time']})"
                for s in self.snaps[:10]
            ] or ["*No rolling snapshots saved yet.*"]
            desc = (
                f"**Dual-Tier Slots:** `{len(self.snaps)}/2` (⚡ Fast `{FAST_BACKUP_MINUTES}m` disconnect safety · 🕐 Hourly `{HOURLY_BACKUP_MINUTES}m` grief catch)\n\n"
                + "\n".join(lines)
            )
            desc += "\n\n*Downloads `<= 9.5 MB` upload directly to Discord; larger archives send a private Cloudflare link.*"
            if self.pending_restore:
                desc += f"\n\n⚠️ **Confirm Restore:** stops MC, saves an emergency backup, and restores `{self.pending_restore}`."
            if note:
                desc += f"\n> {note}"
            emb = _make_embed(title="World Backups & Snapshots", description=desc, color=0xF59E0B if self.pending_restore else 0x0D9488)
            self._rebuild()
            await _send_or_edit(self.msg_inter, emb, self, edit_mode=edit_mode)

    # ---------------- 10. Config & Schedules View ----------------
    class _ConfigView(_BaseView):
        def __init__(self):
            super().__init__(timeout=600)
            self.cached_cfg = None
            self.cached_sched = None

        def _rebuild(self):
            self.clear_items()
            self._btn("Edit Server Cfg", discord.ButtonStyle.primary, 0, self._cfg_modal_cb)
            self._btn("Schedules", discord.ButtonStyle.secondary, 0, self._sched_modal_cb)
            self._btn("Test Webhook", discord.ButtonStyle.secondary, 0, self._test_wh_cb)
            self._btn("↻ Refresh", discord.ButtonStyle.secondary, 0, self._ref_cb)
            cfg = self.cached_cfg or {}
            opts = [
                discord.SelectOption(
                    label=f"{'✅ ON' if cfg.get(k) else '❌ OFF'} — {lbl}"[:95],
                    description=hint[:95],
                    value=k,
                )
                for k, lbl, hint in DISCORD_SETTING_TOGGLES
            ]
            sel = discord.ui.Select(placeholder="Toggle a gamerule or Discord alert live...", options=opts, row=1)
            sel.callback = self._toggle_cb
            self.add_item(sel)

        async def _cfg_modal_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "edit server settings")
                return
            cur = self.cached_cfg or await asyncio.to_thread(api_get_settings)
            await interaction.response.send_modal(_SettingsModal(cur, on_done=lambda m, c: self.refresh(edit_mode=True, note=m)))

        async def _sched_modal_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "edit schedules")
                return
            cur = self.cached_sched or await asyncio.to_thread(api_get_schedules)
            await interaction.response.send_modal(_SchedulesModal(cur, on_done=lambda m, c: self.refresh(edit_mode=True, note=m)))

        async def _test_wh_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "test Discord webhook")
                return
            await _safe_defer(interaction)
            msg, col = await asyncio.to_thread(run_action_name, "discord_test")
            await self.refresh(edit_mode=True, note=msg)

        async def _toggle_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "toggle settings")
                return
            key = interaction.data["values"][0]
            await _safe_defer(interaction)
            cur = await asyncio.to_thread(api_get_settings)
            cur[key] = not bool(cur.get(key))
            cur["restart"] = False
            msg, col = await asyncio.to_thread(api_save_settings, cur)
            await self.refresh(edit_mode=True, note=f"Toggled `{key}`: {msg}")

        async def _ref_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "view config")
                return
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def refresh(self, interaction=None, edit_mode=True, note=""):
            if interaction is not None:
                self.msg_inter = interaction
            cfg = await asyncio.to_thread(api_get_settings)
            sched = await asyncio.to_thread(api_get_schedules)
            self.cached_cfg, self.cached_sched = cfg, sched
            pairs = [(lbl.split(":")[0], bool(cfg.get(k))) for k, lbl, _ in DISCORD_SETTING_TOGGLES]
            rules_txt = " · ".join(f"{'✅' if v else '❌'} {n}" for n, v in pairs[:8])
            alerts_txt = " · ".join(f"{'✅' if v else '❌'} {n}" for n, v in pairs[8:])
            ca_cfg = _get_chat_archive_cfg()
            ca_target = f"<#{ca_cfg['channel_id']}>" if ca_cfg["channel_id"] else ("Dedicated Webhook" if ca_cfg["webhook_url"] else "Not set (`/chatarchive`)")
            ca_status = f"{'✅ ON' if ca_cfg['enabled'] else '❌ OFF'} · Target: {ca_target} · Presence: {'ON' if ca_cfg['include_presence'] else 'OFF'}"
            fields = [
                {"name": "Server Core", "value": f"Mode: `{cfg.get('gamemode')}` (`{cfg.get('difficulty')}`) · Max: `{cfg.get('max_players')}` · View/Sim: `{cfg.get('view_distance')}/{cfg.get('sim_distance')}`\nMOTD: `{cfg.get('motd')}`", "inline": False},
                {"name": "Gamerules & Flags", "value": rules_txt[:1024], "inline": False},
                {"name": f"Discord Webhook ({cfg.get('discord_source', 'none')})", "value": alerts_txt[:1024], "inline": False},
                {"name": "Permanent Chat Archive", "value": ca_status[:1024], "inline": False},
                {"name": "Schedules & Snapshots", "value": f"Fast Snap: `{FAST_BACKUP_MINUTES}m` · Hourly Anchor: `{HOURLY_BACKUP_MINUTES}m` · Restart: `{sched.get('auto_restart_hours', 0)}h` · Warning: `{sched.get('stop_warning_min', 5)}m`", "inline": False},
            ]
            emb = _make_embed(title="Config & Schedules", description=note or None, fields=fields, color=0x0D9488)
            self._rebuild()
            await _send_or_edit(self.msg_inter, emb, self, edit_mode=edit_mode)

    # ---------------- 11. Mods Manager View ----------------
    class _ModsView(_BaseView):
        def __init__(self, initial_results=None):
            super().__init__(timeout=600)
            self.mods = []
            self.search_results = list(initial_results or [])
            self.pending_remove = None

        def _rebuild(self):
            self.clear_items()
            self._btn("Modrinth Search/Install", discord.ButtonStyle.success, 0, self._search_cb)
            if self.pending_remove:
                self._btn("Confirm Remove", discord.ButtonStyle.danger, 0, self._confirm_rm_cb)
                self._btn("Cancel", discord.ButtonStyle.secondary, 0, self._cancel_rm_cb)
            self._btn("↻ Refresh", discord.ButtonStyle.secondary, 0, self._ref_cb)
            m_opts = [
                discord.SelectOption(
                    label=f"{'✅' if m.get('enabled', True) else '⏸️'} {m['name']} — {m['file']}"[:95],
                    description=f"Toggle {'Disable' if m.get('enabled', True) else 'Enable'} ({m['mb']} MB)"[:95],
                    value=m["file"][:95],
                )
                for m in self.mods[:25]
            ]
            if m_opts:
                sel = discord.ui.Select(placeholder="Enable / Disable an installed mod...", options=m_opts, row=1)
                sel.callback = self._toggle_cb
                self.add_item(sel)
            rm_opts = [
                discord.SelectOption(label=f"Remove: {m['file']}"[:95], value=m["file"][:95])
                for m in self.mods
                if not str(m.get("file") or "").lower().startswith("fabric-api")
            ][:25]
            if rm_opts and not self.pending_remove:
                sel_rm = discord.ui.Select(placeholder="Remove a mod...", options=rm_opts, row=2)
                sel_rm.callback = self._ask_rm_cb
                self.add_item(sel_rm)

        async def _search_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "search or install mods")
                return
            await interaction.response.send_modal(_ModrinthModal(self))

        async def _toggle_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "toggle mods")
                return
            fn = interaction.data["values"][0]
            await _safe_defer(interaction)
            msg, col = await asyncio.to_thread(api_mods_toggle, fn)
            await self.refresh(edit_mode=True, note=msg, note_col=col)

        async def _ask_rm_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "remove mods")
                return
            self.pending_remove = interaction.data["values"][0]
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def _cancel_rm_cb(self, interaction: discord.Interaction):
            self.pending_remove = None
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True, note="Mod removal cancelled.")

        async def _confirm_rm_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "remove mods")
                return
            fn = self.pending_remove
            self.pending_remove = None
            await _safe_defer(interaction)
            msg, col = await asyncio.to_thread(api_mods_remove, fn)
            await self.refresh(edit_mode=True, note=msg, note_col=col)

        async def _ref_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "view mods")
                return
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True)

        async def refresh(self, interaction=None, edit_mode=True, note="", note_col="#0d9488"):
            if interaction is not None:
                self.msg_inter = interaction
            snap = await asyncio.to_thread(collect_state)
            self.mods = snap.get("mods") or []
            m_lines = "\n".join(
                f"{'✅' if m.get('enabled', True) else '⏸️'} `{m['file']}` ({m['mb']} MB)"
                for m in self.mods[:18]
            ) or "*No mods installed.*"
            fields = [{"name": f"Installed ({len(self.mods)})", "value": m_lines[:1024], "inline": False}]
            if self.search_results:
                s_lines = "\n".join(
                    f"• **{x['title']}** (`{x['slug']}`) {'`[Installed]`' if x.get('installed') else ''}"
                    for x in self.search_results[:8]
                )
                fields.append({"name": "Modrinth Results (MC 26.3 Fabric)", "value": s_lines[:1024], "inline": False})
            desc = f"⚠️ **Confirm Remove:** `{self.pending_remove}`" if self.pending_remove else None
            if note:
                desc = (desc + "\n> " + note) if desc else f"> {note}"
            emb = _make_embed(title="Fabric 26.3 Mods", description=desc, fields=fields, color=0xF59E0B if self.pending_remove else _discord_hex_color(note_col, 0x0D9488))
            self._rebuild()
            await _send_or_edit(self.msg_inter, emb, self, edit_mode=edit_mode)

    # ---------------- 12. Unified Hub Panel (4 Clean Tabs) ----------------
    class _HubPanelView(_BaseView):
        def __init__(self, initial_tab="server"):
            super().__init__(timeout=890)
            self.tab = initial_tab if initial_tab in ("server", "players", "map", "data") else "server"
            self.pending_stop_sync = False

        def _rebuild(self):
            self.clear_items()
            for tid, lbl in (("server", "Server"), ("players", "Players"), ("map", "Map"), ("data", "Data & Tools")):
                self._btn(lbl, discord.ButtonStyle.primary if self.tab == tid else discord.ButtonStyle.secondary, 0, self._nav(tid))
            if self.tab == "server":
                self._btn("▶ Start", discord.ButtonStyle.success, 1, self._act("start", "Start"))
                self._btn("↻ Restart", discord.ButtonStyle.primary, 1, self._act("restart", "Restart"))
                self._btn("⏹ Stop", discord.ButtonStyle.secondary, 1, self._act("stop", "Stop"))
                self._btn("Save Flush", discord.ButtonStyle.secondary, 1, self._act("save_flush", "Save Flush"))
                self._btn("Backup", discord.ButtonStyle.success, 1, self._act("backup", "Backup"))
                self._btn("Console", discord.ButtonStyle.secondary, 2, self._open_view(lambda: _ConsoleView("all"), admin=True))
                self._btn("Command", discord.ButtonStyle.secondary, 2, self._cmd_modal_cb)
                self._btn("Playit", discord.ButtonStyle.secondary, 2, self._act("playit", "Playit"))
                self._btn("Web Sync", discord.ButtonStyle.secondary, 2, self._act("web_sync", "Web Sync"))
                if self.pending_stop_sync:
                    self._btn("Confirm Stop & Sync", discord.ButtonStyle.danger, 2, self._confirm_stop_sync_cb)
                else:
                    self._btn("Stop & Sync", discord.ButtonStyle.danger, 2, self._ask_stop_sync_cb)
            elif self.tab == "players":
                self._btn("Open Directory", discord.ButtonStyle.primary, 1, self._open_view(lambda: _PlayersView("directory")))
                self._btn("Whitelist", discord.ButtonStyle.secondary, 1, self._open_view(lambda: _PlayersView("whitelist")))
                self._btn("Ops & Bans", discord.ButtonStyle.secondary, 1, self._open_view(lambda: _PlayersView("ops_bans")))
                self._btn("Moderate", discord.ButtonStyle.secondary, 1, self._mod_cb)
            elif self.tab == "map":
                self._btn("Overworld", discord.ButtonStyle.success, 1, self._open_view(lambda: _MapView("overworld")))
                self._btn("The Nether", discord.ButtonStyle.danger, 1, self._open_view(lambda: _MapView("the_nether")))
                self._btn("The End", discord.ButtonStyle.primary, 1, self._open_view(lambda: _MapView("the_end")))
            else:
                self._btn("Backups / Download", discord.ButtonStyle.success, 1, self._open_view(lambda: _BackupsView(), admin=True))
                self._btn("Ledger / CSV", discord.ButtonStyle.primary, 1, self._open_view(lambda: _LedgerView(), admin=True))
                self._btn("Config & Alerts", discord.ButtonStyle.secondary, 1, self._open_view(lambda: _ConfigView(), admin=True))
                self._btn("Mods", discord.ButtonStyle.secondary, 1, self._open_view(lambda: _ModsView(), admin=True))

        def _nav(self, tid):
            async def _cb(interaction: discord.Interaction):
                self.tab = tid
                self.pending_stop_sync = False
                await _safe_defer(interaction)
                await self.refresh(edit_mode=True)
            return _cb

        def _open_view(self, factory, admin=False):
            async def _cb(interaction: discord.Interaction):
                if admin and not _is_admin(interaction.user.id):
                    await _deny_admin(interaction, "open this admin view")
                    return
                await _safe_defer(interaction)
                v = factory()
                v.msg_inter = interaction
                await v.refresh(interaction, edit_mode=False)
            return _cb

        def _act(self, act_name, lbl):
            async def _cb(interaction: discord.Interaction):
                if not _is_admin(interaction.user.id):
                    await _deny_admin(interaction, f"use {lbl}")
                    return
                await _safe_defer(interaction)
                if act_name == "web_sync":
                    _, msg, col = await asyncio.to_thread(sync_bridge_to_website, True)
                else:
                    msg, col = await asyncio.to_thread(run_action_name, act_name)
                    state["status_msg"], state["status_col"] = msg, col
                await self.refresh(edit_mode=True, note=f"{lbl}: {msg}", note_col=col)
            return _cb

        async def _ask_stop_sync_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "stop & sync server")
                return
            self.pending_stop_sync = True
            await _safe_defer(interaction)
            await self.refresh(edit_mode=True, note="⚠️ Click **Confirm Stop & Sync** to shut down & upload to Drive.", note_col="#f59e0b")

        async def _confirm_stop_sync_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "stop & sync server")
                return
            self.pending_stop_sync = False
            await _safe_defer(interaction)
            msg, col = await asyncio.to_thread(run_action_name, "stop_sync")
            state["status_msg"], state["status_col"] = msg, col
            await self.refresh(edit_mode=True, note=msg, note_col=col)

        async def _cmd_modal_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "run console commands")
                return
            await interaction.response.send_modal(_CmdModal(on_done=lambda m, c: self.refresh(edit_mode=True, note=m, note_col=c)))

        async def _mod_cb(self, interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "moderate players")
                return
            await interaction.response.send_modal(_PlayerModModal(on_done=lambda m, c: self.refresh(edit_mode=True, note=m, note_col=c)))

        async def refresh(self, interaction=None, edit_mode=True, note="", note_col="#0d9488"):
            if interaction is not None:
                self.msg_inter = interaction
            snap = await asyncio.to_thread(collect_state)
            ov = await asyncio.to_thread(api_players_overview) if self.tab == "players" else None
            info = _build_discord_panel_embed_data({"tab": self.tab}, snap, overview_data=ov, note=note, note_col=note_col)
            emb = _make_embed(info)
            self._rebuild()
            await _send_or_edit(self.msg_inter, emb, self, edit_mode=edit_mode)

    # ---------------- Bot Thread & 16 Clean Slash Commands ----------------
    def _bot_thread():
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        _discord_bot_ref["loop"] = loop

        class _McBot(discord.Client):
            def __init__(self):
                super().__init__(intents=discord.Intents.default())
                self.tree = app_commands.CommandTree(self)
                self._presence_task = None

            async def _presence_loop(self):
                await self.wait_until_ready()
                while not self.is_closed():
                    try:
                        snap = await asyncio.to_thread(collect_state)
                        st = str(snap.get("status") or "OFFLINE").upper()
                        if st == "ONLINE":
                            on_cnt = len(_dedupe_player_names(snap.get("players") or []))
                            tps_v = f"{snap['tps']:.1f} TPS" if snap.get("tps") is not None else "booting"
                            act = discord.Game(name=f"MC 26.3 · {on_cnt}/{snap.get('max', 20)} · {tps_v}")
                            await self.change_presence(status=discord.Status.online, activity=act)
                        elif st == "BOOTING":
                            await self.change_presence(status=discord.Status.dnd, activity=discord.Activity(type=discord.ActivityType.watching, name="Server booting…"))
                        else:
                            await self.change_presence(status=discord.Status.idle, activity=discord.Activity(type=discord.ActivityType.watching, name="Server offline"))
                    except Exception:
                        pass
                    await asyncio.sleep(45)

            async def setup_hook(self):
                try:
                    app_info = await self.application_info()
                    owners = set()
                    if getattr(app_info, "owner", None):
                        owners.add(app_info.owner.id)
                    if getattr(app_info, "team", None):
                        for m in app_info.team.members:
                            owners.add(m.id)
                    _discord_bot_ref["owners"] = owners
                except Exception:
                    pass
                synced = await self.tree.sync()
                _discord_bot_ref["cmd_count"] = len(synced)

            async def on_ready(self):
                _discord_bot_ref["ready"] = True
                _discord_bot_ref["user"] = str(self.user)
                _discord_bot_ref["started_at"] = int(time.time())
                n_cmds = _discord_bot_ref.get("cmd_count", 0)
                n_adm = len(_parse_allowed_discord_ids() or _discord_bot_ref.get("owners", set()))
                print(f"[DiscordBot] Online as {self.user} — {n_cmds} clean commands synced (Servers, DMs & Group DMs) | Admins: {n_adm}")
                if self._presence_task is None or self._presence_task.done():
                    self._presence_task = loop.create_task(self._presence_loop())

        bot = _McBot()
        _discord_bot_ref["bot"] = bot

        @bot.tree.error
        async def _on_tree_error(interaction: discord.Interaction, error: app_commands.AppCommandError):
            msg = str(error)
            if isinstance(error, app_commands.CommandOnCooldown):
                msg = f"Slow down — try again in **{error.retry_after:.1f}s**."
            await _safe_ephemeral(interaction, embed=_make_embed(title="Command Error", description=msg[:800], color=0xEF4444))

        def _everywhere(fn):
            return app_commands.allowed_installs(guilds=True, users=True)(
                app_commands.allowed_contexts(guilds=True, dms=True, private_channels=True)(fn)
            )

        # 1. /status
        @_everywhere
        @bot.tree.command(name="status", description="Live server status card (players, TPS, RAM, join IPs)")
        async def _cmd_status(interaction: discord.Interaction):
            await _safe_defer(interaction)
            snap = await asyncio.to_thread(collect_state)
            view = _StatusView()
            view.msg_inter = interaction
            emb = _make_embed(
                title=f"MC 26.3 SMP — {snap.get('status', 'OFFLINE')}",
                color=_discord_status_color(snap.get("status")),
                fields=_build_status_embed_fields(snap),
            )
            await interaction.followup.send(embed=emb, view=view)

        # 2. /players
        @_everywhere
        @bot.tree.command(name="players", description="Deduped player list, whitelist, ops & bans")
        async def _cmd_players(interaction: discord.Interaction):
            await _safe_defer(interaction)
            v = _PlayersView("directory")
            v.msg_inter = interaction
            await v.refresh(interaction, edit_mode=False)

        # 3. /player <player> [backup]
        @_everywhere
        @bot.tree.command(name="player", description="Clean inventory PNG + recursive NBT, enchants, durability & shulker/bundle inspector")
        @app_commands.describe(player="Java username or Bedrock .Gamertag", backup="Optional backup snapshot (admin only)")
        @app_commands.autocomplete(player=_player_ac, backup=_snapshot_ac)
        async def _cmd_player(interaction: discord.Interaction, player: str, backup: str = ""):
            if backup.strip() and not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "inspect players inside backup archives")
                return
            await _safe_defer(interaction)
            try:
                v = _PlayerInspectorView(player_name=player.strip(), backup_name=backup.strip())
                v.msg_inter = interaction
                await v.refresh(interaction, edit_mode=False)
            except Exception as exc:
                await interaction.followup.send(embed=_make_embed(title="Player Not Found", description=str(exc), color=0xEF4444))

        # 4. /map [dimension] [include_waypoints] [backup]
        @_everywhere
        @bot.tree.command(name="map", description="Auto-zoomed 2D world map around all players in a dimension")
        @app_commands.describe(
            dimension="Dimension to view",
            include_waypoints="Include far waypoints in zoom calculation (default: off)",
            backup="Optional backup snapshot (admin only)",
        )
        @app_commands.choices(dimension=[
            app_commands.Choice(name="Overworld", value="overworld"),
            app_commands.Choice(name="The Nether", value="the_nether"),
            app_commands.Choice(name="The End", value="the_end"),
        ])
        @app_commands.autocomplete(backup=_snapshot_ac)
        async def _cmd_map(interaction: discord.Interaction, dimension: app_commands.Choice[str] = None, include_waypoints: bool = False, backup: str = ""):
            if backup.strip() and not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "view backup maps")
                return
            await _safe_defer(interaction)
            v = _MapView(dimension=(dimension.value if dimension else "overworld"), include_waypoints=include_waypoints, backup_name=backup.strip())
            v.msg_inter = interaction
            await v.refresh(interaction, edit_mode=False)

        # 5. /panel [section]
        @_everywhere
        @bot.tree.command(name="panel", description="Open the unified 4-tab MC 26.3 control hub")
        @app_commands.choices(section=[
            app_commands.Choice(name="Server", value="server"),
            app_commands.Choice(name="Players", value="players"),
            app_commands.Choice(name="Map", value="map"),
            app_commands.Choice(name="Data & Tools", value="data"),
        ])
        async def _cmd_panel(interaction: discord.Interaction, section: app_commands.Choice[str] = None):
            await _safe_defer(interaction)
            v = _HubPanelView(section.value if section else "server")
            v.msg_inter = interaction
            await v.refresh(interaction, edit_mode=False)

        # 6. /links
        @_everywhere
        @bot.tree.command(name="links", description="Java/Bedrock join addresses, web panel & viewer link")
        async def _cmd_links(interaction: discord.Interaction):
            is_adm = _is_admin(interaction.user.id)
            await interaction.response.send_message(embed=_build_links_embed(is_adm), ephemeral=is_adm)

        # 7. /server <action>
        @_everywhere
        @bot.tree.command(name="server", description="Start, restart, stop, backup, or sync the server (admin)")
        @app_commands.choices(action=[
            app_commands.Choice(name="Start Server", value="start"),
            app_commands.Choice(name="Restart Server", value="restart"),
            app_commands.Choice(name="Stop Server (keep Colab awake)", value="stop"),
            app_commands.Choice(name="Stop & Sync to Google Drive", value="stop_sync"),
            app_commands.Choice(name="Flush World Save", value="save_flush"),
            app_commands.Choice(name="Create Backup + Snapshot", value="backup"),
            app_commands.Choice(name="Reconnect Playit Tunnel", value="playit"),
            app_commands.Choice(name="Sync Tunnel URL to Website", value="web_sync"),
        ])
        async def _cmd_server(interaction: discord.Interaction, action: app_commands.Choice[str]):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "control server power")
                return
            if action.value == "stop_sync":
                cv = _ServerConfirmView("stop_sync", "Stop & Sync")
                cv.msg_inter = interaction
                await interaction.response.send_message(
                    embed=_make_embed(title="Confirm Stop & Sync", description="This saves the world, stops Minecraft, and uploads to Google Drive.", color=0xF59E0B),
                    view=cv,
                )
                return
            await _safe_defer(interaction)
            if action.value == "web_sync":
                _, msg, col = await asyncio.to_thread(sync_bridge_to_website, True)
            else:
                msg, col = await asyncio.to_thread(run_action_name, action.value)
                state["status_msg"], state["status_col"] = msg, col
            await interaction.followup.send(embed=_make_embed(title=action.name, description=msg, color=col))

        # 8. /console [filter]
        @_everywhere
        @bot.tree.command(name="console", description="Live server console viewer with filters & quick commands (admin)")
        @app_commands.choices(filter=[
            app_commands.Choice(name="All Lines", value="all"),
            app_commands.Choice(name="Warnings", value="warn"),
            app_commands.Choice(name="Errors", value="err"),
            app_commands.Choice(name="Chat & Events", value="chat"),
        ])
        async def _cmd_console(interaction: discord.Interaction, filter: app_commands.Choice[str] = None):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "view server console")
                return
            await _safe_defer(interaction, ephemeral=True)
            v = _ConsoleView(filter.value if filter else "all")
            v.msg_inter = interaction
            await v.refresh(interaction, edit_mode=False)

        # 9. /cmd <command>
        @_everywhere
        @bot.tree.command(name="cmd", description="Run a Minecraft console command with autocomplete (admin)")
        @app_commands.describe(command="Command without leading slash")
        @app_commands.autocomplete(command=_cmd_ac)
        async def _cmd_cmd(interaction: discord.Interaction, command: str):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "run console commands")
                return
            clean = command.strip().lstrip("/")
            if not clean:
                await _safe_ephemeral(interaction, "Enter a command to run.")
                return
            await _safe_defer(interaction)
            msg, col = await asyncio.to_thread(run_action_name, "cmd", clean)
            snap = await asyncio.to_thread(collect_state)
            tail = _filter_discord_logs((snap.get("logs") or {}).get("lines") or [], "all", False, 8)
            safe_tail = _discord_escape_fence("\n".join(tail) or "(No logs yet)")
            emb = _make_embed(
                title=f"> {clean[:65]}",
                description=f"**Result:** {msg}\n```\n{safe_tail[:3200]}\n```",
                color=_discord_hex_color(col, 0x10B981),
            )
            rv = _CmdResultView(clean)
            rv.msg_inter = interaction
            await interaction.followup.send(embed=emb, view=rv)

        # 10. /say <message>
        @_everywhere
        @bot.tree.command(name="say", description="Broadcast a chat message inside Minecraft (admin)")
        @app_commands.describe(message="Message to show all online players")
        async def _cmd_say(interaction: discord.Interaction, message: str):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "broadcast in-game chat")
                return
            txt = message.strip()[:220]
            if not txt:
                await _safe_ephemeral(interaction, "Message cannot be empty.")
                return
            await _safe_defer(interaction)
            msg, col = await asyncio.to_thread(run_action_name, "cmd", f"say [Discord · {interaction.user.display_name}] {txt}")
            await interaction.followup.send(embed=_make_embed(title="In-Game Broadcast", description=f"**{interaction.user.display_name}:** {txt}\n*{msg}*", color=col))

        # 11. /moderate <action> [player] [reason]
        @_everywhere
        @bot.tree.command(name="moderate", description="Whitelist (Java/Bedrock), OP, kick, ban & pardon (admin)")
        @app_commands.describe(action="Moderation action", player="Java username or Bedrock .Gamertag", reason="Optional kick/ban reason")
        @app_commands.choices(action=[
            app_commands.Choice(name="Whitelist Add (Java)", value="wl_add"),
            app_commands.Choice(name="Whitelist Remove (Java)", value="wl_rem"),
            app_commands.Choice(name="Floodgate WL Add (Bedrock)", value="fwl_add"),
            app_commands.Choice(name="Floodgate WL Remove (Bedrock)", value="fwl_rem"),
            app_commands.Choice(name="List Whitelist", value="list"),
            app_commands.Choice(name="OP Player", value="op"),
            app_commands.Choice(name="De-OP Player", value="deop"),
            app_commands.Choice(name="Kick Player", value="kick"),
            app_commands.Choice(name="Ban Player", value="ban"),
            app_commands.Choice(name="Pardon / Unban", value="pardon"),
        ])
        @app_commands.autocomplete(player=_player_ac)
        async def _cmd_moderate(interaction: discord.Interaction, action: app_commands.Choice[str], player: str = "", reason: str = ""):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "moderate players")
                return
            await _safe_defer(interaction)
            if action.value == "list":
                ov = await asyncio.to_thread(api_players_overview)
                wl = _dedupe_player_names([x.get("name") for x in (ov.get("whitelist") or []) if isinstance(x, dict)])
                await interaction.followup.send(embed=_make_embed(
                    title=f"Whitelist ({len(wl)})",
                    description=(", ".join(f"`{n}`" for n in wl) or "*Whitelist is empty.*"),
                    color=0x0D9488,
                ))
                return
            if not player.strip():
                await interaction.followup.send(embed=_make_embed(title="Missing Player", description="Provide a `player` name.", color=0xF59E0B))
                return
            try:
                full_cmd = _resolve_player_mod_cmd(action.value, player.strip(), reason.strip())
                msg, col = await asyncio.to_thread(run_action_name, "cmd", full_cmd)
                state["status_msg"], state["status_col"] = msg, col
                await interaction.followup.send(embed=_make_embed(title=action.name, description=f"`{full_cmd}`\n{msg}", color=col))
            except Exception as exc:
                await interaction.followup.send(embed=_make_embed(title="Failed", description=str(exc), color=0xEF4444))

        # 12. /ledger [player] [action] [minutes] [backup]
        @_everywhere
        @bot.tree.command(name="ledger", description="Ledger grief & chest audit with CSV download & rollback (admin)")
        @app_commands.describe(
            player="Optional player name filter",
            action="Action filter (all, block-break, item-remove...)",
            minutes="Time window in minutes (1-1440, default 60)",
            backup="Optional backup snapshot",
        )
        @app_commands.autocomplete(player=_player_ac, backup=_snapshot_ac)
        async def _cmd_ledger(interaction: discord.Interaction, player: str = "", action: str = "all", minutes: int = 60, backup: str = ""):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "inspect Ledger audit logs")
                return
            await _safe_defer(interaction, ephemeral=True)
            v = _LedgerView(player_q=player, action_q=action, window_min=minutes, backup_name=backup)
            v.msg_inter = interaction
            await v.refresh(interaction, edit_mode=False)

        # 13. /backups [action] [snapshot]
        @_everywhere
        @bot.tree.command(name="backups", description="List, create, download (.tar.gz / link), or restore backups (admin)")
        @app_commands.choices(action=[
            app_commands.Choice(name="Open Manager", value="manage"),
            app_commands.Choice(name="Backup + Snapshot Now", value="now"),
            app_commands.Choice(name="Download Snapshot", value="download"),
        ])
        @app_commands.autocomplete(snapshot=_snapshot_ac)
        async def _cmd_backups(interaction: discord.Interaction, action: app_commands.Choice[str] = None, snapshot: str = ""):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "manage backups")
                return
            act = action.value if action else "manage"
            if act == "now":
                await _safe_defer(interaction)
                msg, col = await asyncio.to_thread(run_action_name, "backup")
                state["status_msg"], state["status_col"] = msg, col
                await interaction.followup.send(embed=_make_embed(title="Backup Complete", description=msg, color=col))
                return
            if act == "download":
                target = snapshot.strip()
                if not target:
                    sn = (await asyncio.to_thread(api_get_snapshots)).get("snapshots") or []
                    target = sn[0]["name"] if sn else ""
                if not target:
                    await _safe_ephemeral(interaction, "No snapshots available to download yet.")
                    return
                await _send_snapshot_download(interaction, target)
                return
            await _safe_defer(interaction, ephemeral=True)
            v = _BackupsView()
            v.msg_inter = interaction
            await v.refresh(interaction, edit_mode=False)

        # 14. /config
        @_everywhere
        @bot.tree.command(name="config", description="Toggle gamerules, Discord alerts, server config & schedules (admin)")
        async def _cmd_config(interaction: discord.Interaction):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "manage server config")
                return
            await _safe_defer(interaction, ephemeral=True)
            v = _ConfigView()
            v.msg_inter = interaction
            await v.refresh(interaction, edit_mode=False)

        # 15. /mods [query]
        @_everywhere
        @bot.tree.command(name="mods", description="Toggle, search, install, or remove Fabric 26.3 mods (admin)")
        @app_commands.describe(query="Optional Modrinth search query")
        async def _cmd_mods(interaction: discord.Interaction, query: str = ""):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "manage mods")
                return
            await _safe_defer(interaction, ephemeral=True)
            res = []
            if query.strip():
                try:
                    res = (await asyncio.to_thread(api_mods_search, query.strip())).get("results") or []
                except Exception:
                    res = []
            v = _ModsView(initial_results=res)
            v.msg_inter = interaction
            await v.refresh(interaction, edit_mode=False)

        # 16. /help
        @_everywhere
        @bot.tree.command(name="help", description="List all commands and your role")
        async def _cmd_help(interaction: discord.Interaction):
            role_lbl = "Admin" if _is_admin(interaction.user.id) else "Viewer"
            fields = [
                {"name": "Everyone", "value": (
                    "`/status` — Live status, TPS, RAM & join IPs\n"
                    "`/players` — Deduped player list, WL, ops & bans\n"
                    "`/player <name>` — PNG gear + NBT/enchants/durability/shulker inspector\n"
                    "`/map [dimension]` — Auto-zoomed world map for all 3 dimensions\n"
                    "`/panel [section]` — Unified 4-tab hub\n"
                    "`/links` — Java/Bedrock IPs & panel links"
                ), "inline": False},
                {"name": "Admin Only", "value": (
                    "`/server <action>` — Power, Save, Backup, Stop & Sync (confirm), Playit\n"
                    "`/console [filter]` — Live logs & quick commands\n"
                    "`/cmd <command>` — Console runner w/ autocomplete\n"
                    "`/say <message>` — Broadcast to Minecraft chat\n"
                    "`/moderate <action> [player]` — WL (Java/Bedrock), OP, kick, ban, pardon\n"
                    "`/ledger` — Audit log, CSV download & rollback\n"
                    "`/backups` — Snapshots, direct download & restore\n"
                    "`/config` — Gamerules, alerts, MOTD/difficulty & schedules\n"
                    "`/chatarchive [channel]` — Set permanent in-game chat archive channel\n"
                    "`/mods [query]` — Toggle, search/install & remove mods"
                ), "inline": False},
            ]
            await interaction.response.send_message(
                embed=_make_embed(title=f"MC 26.3 Bot Commands ({role_lbl})", color=0x0D9488, fields=fields),
                ephemeral=True,
            )

        # 17. /chatarchive [channel] [enabled] [include_presence] [test]
        @_everywhere
        @bot.tree.command(name="chatarchive", description="Set or toggle the permanent Discord chat archive channel (admin)")
        @app_commands.describe(
            channel="Discord channel where every in-game chat message is permanently archived",
            enabled="Enable or pause chat archiving",
            include_presence="Also archive player join & leave lines",
            test="Send a test archive message right now",
        )
        async def _cmd_chatarchive(
            interaction: discord.Interaction,
            channel: discord.TextChannel = None,
            enabled: bool = None,
            include_presence: bool = None,
            test: bool = False,
        ):
            if not _is_admin(interaction.user.id):
                await _deny_admin(interaction, "configure chat archive channel")
                return
            await _safe_defer(interaction, ephemeral=True)
            patch = {}
            if channel is not None:
                patch["chat_archive_channel_id"] = str(channel.id)
                patch["chat_archive_enabled"] = True if enabled is None else bool(enabled)
            elif enabled is not None:
                patch["chat_archive_enabled"] = bool(enabled)
            if include_presence is not None:
                patch["chat_archive_include_presence"] = bool(include_presence)
            if patch:
                _write_json(LAUNCH_CFG, _save_discord_alerts_to_launch_cfg(patch), indent=2)
                try: sync_configs_to_drive()
                except Exception: pass
            cfg_now = _get_chat_archive_cfg()
            note = ""
            if test:
                ok = await asyncio.to_thread(send_chat_archive, "Server", "Chat archive test message — every in-game chat will be saved here.", "system", True)
                note = "\n\n✅ Test message sent!" if ok else "\n\n⚠️ Could not deliver test message — pick a channel or configure a webhook URL."
            target_txt = f"<#{cfg_now['channel_id']}>" if cfg_now["channel_id"] else ("Dedicated Webhook URL" if cfg_now["webhook_url"] else "Not configured yet")
            emb = _make_embed(
                title="Permanent Chat Archive",
                description=(
                    f"**Status:** {'✅ Enabled' if cfg_now['enabled'] else '⏸ Paused'}\n"
                    f"**Archive Channel:** {target_txt}\n"
                    f"**Include Joins/Leaves:** {'Yes' if cfg_now['include_presence'] else 'No'}\n\n"
                    "*Every in-game chat message & `/say` broadcast is archived in chronological order.*"
                    + note
                ),
                color=0x0EA5E9 if cfg_now["enabled"] else 0xF59E0B,
            )
            await interaction.followup.send(embed=emb, ephemeral=True)

        try:
            loop.run_until_complete(bot.start(tok))
        except Exception as exc:
            _discord_bot_ref["last_error"] = str(exc)
            print(f"[DiscordBot] Stopped / Error: {exc}")
        finally:
            _discord_bot_ref["ready"] = False
            try:
                loop.close()
            except Exception:
                pass

    threading.Thread(target=_bot_thread, daemon=True, name="discord-bot").start()
    return True

def _get_discord_alerts():
    return {
        "join_leave": bool(state.get("discord_notify_join_leave", DISCORD_NOTIFY_JOIN_LEAVE)),
        "backups": bool(state.get("discord_notify_backups", DISCORD_NOTIFY_BACKUPS)),
        "lifecycle": bool(state.get("discord_notify_lifecycle", True)),
    }

def _get_chat_archive_cfg():
    ch_id = str(state.get("chat_archive_channel_id") or "").strip() or _get_chat_archive_channel_id()
    wh_url = str(state.get("chat_archive_webhook_url") or "").strip() or _get_chat_archive_webhook()
    return {
        "enabled": bool(state.get("chat_archive_enabled", True)),
        "channel_id": ch_id,
        "webhook_url": wh_url,
        "include_presence": bool(state.get("chat_archive_include_presence", DISCORD_CHAT_ARCHIVE_INCLUDE_PRESENCE)),
    }

def _mask_webhook_url(raw):
    s = str(raw or "").strip()
    if not s: return ""
    if len(s) <= 28: return "configured"
    return s[:36] + "…" + s[-6:]

def _save_discord_alerts_to_launch_cfg(req, lc=None):
    cfg = lc if isinstance(lc, dict) else _read_json(LAUNCH_CFG, {})
    d = _get_discord_alerts()
    for key, req_key, st_key in (
        ("join_leave", "discord_notify_join_leave", "discord_notify_join_leave"),
        ("backups", "discord_notify_backups", "discord_notify_backups"),
        ("lifecycle", "discord_notify_lifecycle", "discord_notify_lifecycle"),
    ):
        if req_key in req:
            val = bool(req[req_key])
            d[key] = val
            state[st_key] = val
    for cfg_key in ("chat_archive_enabled", "chat_archive_include_presence"):
        if cfg_key in req:
            val = bool(req[cfg_key])
            d[cfg_key] = val
            state[cfg_key] = val
        else:
            d[cfg_key] = bool(state.get(cfg_key, True))
    if "chat_archive_channel_id" in req:
        ch_clean = re.sub(r"[^0-9]", "", str(req.get("chat_archive_channel_id") or ""))[:24]
        d["chat_archive_channel_id"] = ch_clean
        state["chat_archive_channel_id"] = ch_clean
    else:
        d["chat_archive_channel_id"] = str(state.get("chat_archive_channel_id") or "")
    if "chat_archive_webhook_url" in req:
        raw_wh = str(req.get("chat_archive_webhook_url") or "").strip()
        if raw_wh == "":
            d["chat_archive_webhook_url"] = ""
            state["chat_archive_webhook_url"] = ""
        elif "…" not in raw_wh and raw_wh.startswith("http"):
            valid_wh = _validate_discord_url(raw_wh)
            d["chat_archive_webhook_url"] = valid_wh
            state["chat_archive_webhook_url"] = valid_wh
    else:
        d["chat_archive_webhook_url"] = str(state.get("chat_archive_webhook_url") or "")
    cfg["discord"] = d
    return cfg

_discord_chat_q = None
_discord_chat_lock = threading.Lock()

def _parse_chat_archive_line(cln):
    s = str(cln or "").strip()
    if not s or "Panel/INFO" in s: return None
    ts_m = re.match(r"^\[(\d{2}:\d{2}:\d{2})\]", s)
    ts_lbl = ts_m.group(1) if ts_m else datetime.datetime.now().strftime("%H:%M:%S")
    body = re.sub(r"^\[\d{2}:\d{2}:\d{2}\]\s+\[[^\]]+\]:?\s*", "", s)
    body = re.sub(r"^\[(?:CHAT|Not Secure)\]\s*", "", body, flags=re.I).strip()
    m_pl = re.match(r"^<([A-Za-z0-9_.]{1,32})>\s+([\s\S]+)$", body)
    if m_pl:
        sender, txt = m_pl.group(1), m_pl.group(2).strip()
        if txt and sender.lower() != "playitprobe":
            return {"kind": "chat", "sender": sender, "text": txt, "ts": ts_lbl}
    m_sv = re.match(r"^\[(?:Server|Rcon)\]\s+([\s\S]+)$", body, flags=re.I)
    if m_sv:
        txt = m_sv.group(1).strip()
        if txt:
            return {"kind": "server", "sender": "Server", "text": txt, "ts": ts_lbl}
    return None

def _send_via_bot_channel(channel_id_str, content, wait=False):
    bot = _discord_bot_ref.get("bot")
    loop = _discord_bot_ref.get("loop")
    if not bot or not loop or not _discord_bot_ref.get("ready") or not str(channel_id_str).isdigit():
        return False
    cid = int(channel_id_str)
    async def _post():
        ch = bot.get_channel(cid) or await bot.fetch_channel(cid)
        await ch.send(content=content[:1950])
        return True
    try:
        fut = asyncio.run_coroutine_threadsafe(_post(), loop)
        if wait:
            return bool(fut.result(timeout=10))
        return True
    except Exception:
        return False

def _deliver_chat_archive_item(item):
    cfg = _get_chat_archive_cfg()
    sender = str(item.get("sender") or "Server")[:80]
    text = str(item.get("text") or "").strip()[:1800]
    kind = item.get("kind", "chat")
    ts_lbl = item.get("ts") or datetime.datetime.now().strftime("%H:%M:%S")
    if not text: return False
    if kind == "presence":
        bot_line = f"`[{ts_lbl}]` *{text}*"
        wh_payload = {"username": "MC 26.3 Archive", "content": bot_line[:1950]}
    elif kind == "server":
        bot_line = f"`[{ts_lbl}]` **[Server]** {text}"
        wh_payload = {"username": "Server Broadcast", "content": f"`[{ts_lbl}]` {text}"[:1950]}
    elif kind == "system":
        bot_line = f"`[{ts_lbl}]` ℹ️ {text}"
        wh_payload = {"username": "MC 26.3 Archive", "content": bot_line[:1950]}
    else:
        bedrock = sender.startswith(".")
        badge = " `PE`" if bedrock else ""
        bot_line = f"`[{ts_lbl}]` **{sender}**{badge}: {text}"
        wh_payload = {
            "username": f"{sender}{' (PE)' if bedrock else ''}"[:80],
            "content": f"`[{ts_lbl}]` {text}"[:1950],
        }
        if not bedrock and re.match(r"^[A-Za-z0-9_]{3,16}$", sender):
            wh_payload["avatar_url"] = f"https://mc-heads.net/avatar/{urllib.parse.quote(sender)}/64"
    wh_url = cfg["webhook_url"]
    if wh_url:
        clean_wh = _validate_discord_url(wh_url)
        res = _post_discord_webhook_with_retry(clean_wh, wh_payload, timeout=8)
        return res.status_code < 400
    ch_id = cfg["channel_id"]
    if ch_id:
        return _send_via_bot_channel(ch_id, bot_line, wait=True)
    return False

def _ensure_discord_chat_worker():
    global _discord_chat_q
    with _discord_chat_lock:
        if _discord_chat_q is not None:
            return _discord_chat_q
        import queue
        q = queue.Queue(maxsize=512)
        _discord_chat_q = q
        def _worker():
            while True:
                item = q.get()
                try:
                    _deliver_chat_archive_item(item)
                    time.sleep(0.35)
                except Exception:
                    pass
                finally:
                    q.task_done()
        threading.Thread(target=_worker, daemon=True, name="discord-chat-archive").start()
        return q

def send_chat_archive(sender, text, kind="chat", ts=None, wait=False):
    cfg = _get_chat_archive_cfg()
    if not wait and not cfg["enabled"]:
        return False
    if not (cfg["webhook_url"] or cfg["channel_id"]):
        return False
    item = {"sender": sender, "text": text, "kind": kind, "ts": ts}
    if wait:
        try: return bool(_deliver_chat_archive_item(item))
        except Exception: return False
    try:
        q = _ensure_discord_chat_worker()
        q.put_nowait(item)
        return True
    except Exception:
        return False

def _post_discord_webhook_with_retry(clean_url, payload, timeout=8):
    for attempt in range(2):
        res = requests.post(clean_url, json=payload, timeout=timeout)
        if res.status_code == 429 and attempt == 0:
            try:
                wait_s = min(10.0, float((res.json() or {}).get("retry_after", 1.5)))
            except Exception:
                wait_s = 1.5
            time.sleep(max(0.5, wait_s))
            continue
        return res
    return res

def _ensure_discord_webhook_worker():
    global _discord_webhook_q
    with _discord_webhook_lock:
        if _discord_webhook_q is not None:
            return _discord_webhook_q
        import queue
        q = queue.Queue(maxsize=64)
        _discord_webhook_q = q
        def _worker():
            while True:
                item = q.get()
                try:
                    clean_url, payload = item
                    _post_discord_webhook_with_retry(clean_url, payload, timeout=6)
                except Exception:
                    pass
                finally:
                    q.task_done()
        threading.Thread(target=_worker, daemon=True, name="discord-webhook").start()
        return q

def send_discord(title, desc, color=0x0D9488, wait=False, category="lifecycle", fields=None, footer=None):
    if category is not None and not _get_discord_alerts().get(category, False):
        return False
    url = _get_discord_webhook()
    if not url:
        if wait:
            raise RuntimeError("No DISCORD_WEBHOOK_URL set in Colab Secrets (sidebar key icon) or notebook form Section 10.")
        return False

    # Brief duplicate-event suppression (skip for explicit wait=True tests)
    if not wait:
        dedup_key = f"{category}:{str(title)[:80]}:{str(desc)[:120]}"
        now_m = time.monotonic()
        last_t = _discord_recent_alerts.get(dedup_key, 0.0)
        if (now_m - last_t) < 2.0:
            return False
        _discord_recent_alerts[dedup_key] = now_m
        if len(_discord_recent_alerts) > 128:
            cutoff = now_m - 60.0
            for k in [k for k, v in _discord_recent_alerts.items() if v < cutoff]:
                _discord_recent_alerts.pop(k, None)

    embed = {
        "title": str(title or "MC 26.3 SMP")[:256],
        "description": str(desc or "")[:3800],
        "color": color if isinstance(color, int) else _discord_hex_color(color, 0x0D9488),
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "footer": {"text": str(footer or _DISCORD_BRAND_FOOTER)[:2048]},
    }
    if fields:
        embed["fields"] = [
            {"name": str(f.get("name") or "Info")[:256], "value": str(f.get("value") or "—")[:1024], "inline": bool(f.get("inline", True))}
            for f in fields[:25]
        ]
    payload = {"username": "MC 26.3 Server Panel", "embeds": [embed]}

    if wait:
        clean_url = _validate_discord_url(url)
        res = _post_discord_webhook_with_retry(clean_url, payload, timeout=8)
        if res.status_code >= 400:
            raise RuntimeError(f"Discord rejected webhook (HTTP {res.status_code}): {res.text[:160]}")
        return True
    try:
        clean_url = _validate_discord_url(url)
        q = _ensure_discord_webhook_worker()
        q.put_nowait((clean_url, payload))
        return True
    except Exception:
        return False

def _fmt_mc_id(raw_id):
    s = str(raw_id or "").split(":")[-1]
    return " ".join(w.capitalize() for w in s.replace("_", " ").split()) or str(raw_id or "Unknown")

def _extract_text_comp(val):
    if isinstance(val, dict):
        parts = [str(val.get("text") or "")]
        if isinstance(val.get("extra"), list): parts.extend(_extract_text_comp(x) for x in val["extra"])
        return "".join(parts).strip()
    if isinstance(val, list): return "".join(_extract_text_comp(x) for x in val).strip()
    s = str(val or "").strip()
    if s.startswith("{") or s.startswith("["):
        try: return _extract_text_comp(json.loads(s))
        except Exception: pass
    return s.strip('"')

def _extract_nbt_item(it, slot_override=None, depth=0):
    if not isinstance(it, dict) or not it.get("id"): return None
    raw_id = str(it.get("id"))
    cnt = int(it.get("count", it.get("Count", 1)) or 1)
    enchs, custom_name, damage, max_dmg, contents = [], "", None, None, []
    comps = it.get("components")
    if isinstance(comps, dict):
        if comps.get("minecraft:custom_name") is not None: custom_name = _extract_text_comp(comps.get("minecraft:custom_name"))
        if comps.get("minecraft:damage") is not None:
            try: damage = int(comps.get("minecraft:damage"))
            except Exception: pass
        if comps.get("minecraft:max_damage") is not None:
            try: max_dmg = int(comps.get("minecraft:max_damage"))
            except Exception: pass
        for ench_k in ("minecraft:enchantments", "minecraft:stored_enchantments"):
            ec = comps.get(ench_k)
            if isinstance(ec, dict):
                lv = ec.get("levels") if isinstance(ec.get("levels"), dict) else ec
                if isinstance(lv, dict):
                    for ek, ev in lv.items():
                        if ek == "show_in_tooltip": continue
                        try: enchs.append(f"{_fmt_mc_id(ek)} {int(ev)}")
                        except Exception: pass
        if depth < 4:
            mc_cont = comps.get("minecraft:container")
            if isinstance(mc_cont, list):
                for ce in mc_cont:
                    if isinstance(ce, dict) and isinstance(ce.get("item"), dict):
                        c_slot = int(ce.get("slot", 0) or 0)
                        sub = _extract_nbt_item(ce["item"], slot_override=c_slot, depth=depth + 1)
                        if sub: contents.append(sub)
            mc_bund = comps.get("minecraft:bundle_contents")
            if isinstance(mc_bund, list):
                for b_idx, be in enumerate(mc_bund):
                    if isinstance(be, dict):
                        sub = _extract_nbt_item(be, slot_override=b_idx, depth=depth + 1)
                        if sub: contents.append(sub)
    tag = it.get("tag")
    if isinstance(tag, dict):
        if not custom_name and isinstance(tag.get("display"), dict) and tag["display"].get("Name"):
            custom_name = _extract_text_comp(tag["display"]["Name"])
        if damage is None and tag.get("Damage") is not None:
            try: damage = int(tag["Damage"])
            except Exception: pass
        for el in (tag.get("Enchantments"), tag.get("StoredEnchantments")):
            if isinstance(el, list):
                for eo in el:
                    if isinstance(eo, dict) and eo.get("id"):
                        try: enchs.append(f"{_fmt_mc_id(eo['id'])} {int(eo.get('lvl', 1))}")
                        except Exception: pass
        if depth < 4 and not contents:
            bet = tag.get("BlockEntityTag")
            if isinstance(bet, dict) and isinstance(bet.get("Items"), list):
                for se in bet["Items"]:
                    sub = _extract_nbt_item(se, depth=depth + 1)
                    if sub: contents.append(sub)
            elif isinstance(tag.get("Items"), list):
                for b_idx, se in enumerate(tag["Items"]):
                    sub = _extract_nbt_item(se, slot_override=b_idx, depth=depth + 1)
                    if sub: contents.append(sub)
    if contents: contents.sort(key=lambda x: x["slot"])
    out = {"slot": int(slot_override if slot_override is not None else (it.get("Slot", 0) or 0)), "id": raw_id, "name": custom_name or _fmt_mc_id(raw_id), "count": cnt}
    if custom_name: out["custom_name"] = True
    if enchs: out["enchantments"] = enchs
    if damage: out["damage"] = damage
    if max_dmg: out["max_damage"] = max_dmg
    if contents: out["contents"] = contents
    return out

def _mc_offline_uuid(name):
    raw = bytearray(hashlib.md5(f"OfflinePlayer:{name}".encode("utf-8")).digest())
    raw[6] = (raw[6] & 0x0F) | 0x30
    raw[8] = (raw[8] & 0x3F) | 0x80
    return str(uuid_lib.UUID(bytes=bytes(raw)))

def _scan_log_player_uuids():
    by_name, by_uuid = {}, {}
    if not os.path.exists(LATEST_LOG): return by_name, by_uuid
    try:
        with open(LATEST_LOG, "rb") as lf:
            sz = os.path.getsize(LATEST_LOG)
            if sz > 512 * 1024: lf.seek(sz - 512 * 1024)
            txt = lf.read().decode("utf-8", "replace")
        for m in re.finditer(r"UUID of player (\S+) is ([0-9a-fA-F-]{32,36})", txt):
            nm, u_raw = m.group(1), m.group(2).lower()
            if len(u_raw) == 32: u_raw = str(uuid_lib.UUID(u_raw))
            by_name[nm.lower()] = (u_raw, nm)
            by_uuid[u_raw] = nm
        for m in re.finditer(r"Floodgate player logged in as (\.\S+).*?([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})", txt):
            nm, u_raw = m.group(1), m.group(2).lower()
            by_name[nm.lower()] = (u_raw, nm)
            by_uuid[u_raw] = nm
    except Exception: pass
    return by_name, by_uuid

def _find_player_dirs(lvl, world_base=None):
    base = world_base or f"{WORK_DIR}/{lvl}"
    p_data = [d for d in (f"{base}/players/data", f"{base}/playerdata") if os.path.isdir(d)]
    p_stats = [d for d in (f"{base}/players/stats", f"{base}/stats") if os.path.isdir(d)]
    p_adv = [d for d in (f"{base}/players/advancements", f"{base}/advancements") if os.path.isdir(d)]
    return p_data, p_stats, p_adv

def _find_player_file(dirs, rel_names):
    for d in dirs:
        for fn in rel_names:
            cand = f"{d}/{fn}"
            if os.path.exists(cand): return cand
    return ""

def _norm_dim(raw_dim):
    s = str(raw_dim if raw_dim is not None else "overworld").strip().replace("minecraft:", "").lower()
    return {"0": "overworld", "-1": "the_nether", "1": "the_end"}.get(s, s or "overworld")

def _read_player_lists():
    uc = _read_json(f"{WORK_DIR}/usercache.json", [])
    wl = _read_json(f"{WORK_DIR}/whitelist.json", [])
    ops = _read_json(f"{WORK_DIR}/ops.json", [])
    bans = _read_json(f"{WORK_DIR}/banned-players.json", [])
    return (
        [x for x in uc if isinstance(x, dict) and x.get("uuid") and x.get("name")],
        [{"uuid": str(x.get("uuid", "")), "name": str(x.get("name", ""))} for x in wl if isinstance(x, dict) and x.get("name")],
        [{"uuid": str(x.get("uuid", "")), "name": str(x.get("name", "")), "level": int(x.get("level", 4) or 4), "bypassesPlayerLimit": bool(x.get("bypassesPlayerLimit", False))} for x in ops if isinstance(x, dict) and x.get("name")],
        [{"uuid": str(x.get("uuid", "")), "name": str(x.get("name", "")), "created": str(x.get("created", "")), "source": str(x.get("source", "")), "expires": str(x.get("expires", "forever")), "reason": str(x.get("reason", "Banned by an operator."))} for x in bans if isinstance(x, dict) and x.get("name")],
    )

def _read_player_stats(stats_path):
    raw = _read_json(stats_path, {})
    st = raw.get("stats", {}) if isinstance(raw, dict) else {}
    cust = st.get("minecraft:custom", {}) if isinstance(st.get("minecraft:custom"), dict) else {}
    mined = st.get("minecraft:mined", {}) if isinstance(st.get("minecraft:mined"), dict) else {}
    killed = st.get("minecraft:killed", {}) if isinstance(st.get("minecraft:killed"), dict) else {}
    play_ticks = int(cust.get("minecraft:play_one_minute", cust.get("minecraft:play_time", 0)) or 0)
    top_mined = sorted([{"id": k, "count": int(v or 0)} for k, v in mined.items() if int(v or 0) > 0], key=lambda x: x["count"], reverse=True)[:8]
    top_killed = sorted([{"id": k, "count": int(v or 0)} for k, v in killed.items() if int(v or 0) > 0], key=lambda x: x["count"], reverse=True)[:8]
    return {
        "playtime_sec": play_ticks // 20,
        "deaths": int(cust.get("minecraft:deaths", 0) or 0),
        "mob_kills": int(cust.get("minecraft:mob_kills", 0) or 0),
        "player_kills": int(cust.get("minecraft:player_kills", 0) or 0),
        "blocks_mined": sum(int(v or 0) for v in mined.values()),
        "walk_blocks": int(cust.get("minecraft:walk_one_cm", 0) or 0) // 100,
        "elytra_blocks": int(cust.get("minecraft:aviate_one_cm", 0) or 0) // 100,
        "jumps": int(cust.get("minecraft:jump", 0) or 0),
        "damage_dealt": int(cust.get("minecraft:damage_dealt", 0) or 0) // 10,
        "damage_taken": int(cust.get("minecraft:damage_taken", 0) or 0) // 10,
        "time_since_death_sec": int(cust.get("minecraft:time_since_death", 0) or 0) // 20,
        "top_mined": top_mined,
        "top_killed": top_killed,
    }

def api_players_overview(backup_name=""):
    props = read_props()
    lvl = props.get("level-name", "world") or "world"
    bk_clean = str(backup_name or "").strip()
    bk_meta = None
    world_base = None
    if bk_clean:
        bk_meta = _get_backup_meta_by_name(bk_clean)
        world_base = _ensure_backup_world_extracted(lvl, bk_meta)
        if not world_base or not os.path.isdir(world_base):
            raise FileNotFoundError(f"Could not extract backup archive '{bk_meta['name']}'.")
    port = int(props.get("server-port", "25565") or 25565)
    slp = (ping_slp(port) if is_up("mc") else {"ok": False}) if not bk_meta else {"ok": False}
    raw_online = [n for n in slp.get("names", []) if n.lower() != "playitprobe"] if slp.get("ok") else []
    online_names = {n.lower() for n in raw_online}
    uc, wl, ops, bans = _read_player_lists()
    log_by_name, log_by_uuid = _scan_log_player_uuids()
    wl_names = {x["name"].lower() for x in wl}; wl_uuids = {x["uuid"].lower() for x in wl if x["uuid"]}
    op_by_uuid = {x["uuid"].lower(): x["level"] for x in ops if x["uuid"]}
    op_by_name = {x["name"].lower(): x["level"] for x in ops}
    ban_uuids = {x["uuid"].lower() for x in bans if x["uuid"]}; ban_names = {x["name"].lower() for x in bans}
    name_by_uuid = {}
    for lst in (uc, wl, ops, bans):
        for x in lst:
            u = str(x.get("uuid") or "").lower().strip()
            n = str(x.get("name") or "").strip()
            if u and n and n.lower() != "playitprobe" and u not in name_by_uuid: name_by_uuid[u] = n
    for u, nm in log_by_uuid.items():
        if nm.lower() != "playitprobe" and u not in name_by_uuid: name_by_uuid[u] = nm
    p_data, p_stats, _ = _find_player_dirs(lvl, world_base=world_base)
    known_names = [*raw_online, *(x["name"] for lst in (uc, wl, ops, bans) for x in lst if x.get("name"))]
    off_map = {_mc_offline_uuid(nm): nm for nm in known_names}
    by_uuid = {} if bk_meta else dict(name_by_uuid)
    if not bk_meta:
        for nm in raw_online:
            nl = nm.lower()
            if not any(v.lower() == nl for v in by_uuid.values()):
                lu = log_by_name.get(nl, (None,))[0] or _mc_offline_uuid(nm)
                by_uuid[lu] = nm
    for d_scan, ext in ([*((d, ".dat") for d in p_data), *((d, ".json") for d in p_stats)]):
        if not os.path.isdir(d_scan): continue
        for fn in os.listdir(d_scan):
            if fn.endswith(ext) and not fn.endswith("_old" + ext) and not fn.endswith(".dat_old"):
                u = fn[:-len(ext)].lower()
                if re.fullmatch(r"[0-9a-f-]{32,36}", u) and u not in by_uuid:
                    by_uuid[u] = name_by_uuid.get(u) or log_by_uuid.get(u) or off_map.get(u) or u[:8]
    known = []
    for u, name in by_uuid.items():
        dat_p = _find_player_file(p_data, (f"{u}.dat", f"{u}.dat_old"))
        st_p = _find_player_file(p_stats, (f"{u}.json",))
        has_dat = bool(dat_p)
        sdata = _read_player_stats(st_p) if st_p else None
        mtime = os.path.getmtime(dat_p) if has_dat else (os.path.getmtime(st_p) if st_p else 0)
        last_seen = datetime.datetime.fromtimestamp(mtime).strftime("%Y-%m-%d %H:%M") if mtime else ""
        nl = name.lower()
        known.append({
            "uuid": u, "name": name,
            "bedrock": name.startswith(".") or u.startswith("00000000-0000-0000-"),
            "online": (nl in online_names) if not bk_meta else False,
            "op_level": op_by_uuid.get(u, op_by_name.get(nl)),
            "whitelisted": (u in wl_uuids) or (nl in wl_names),
            "banned": (u in ban_uuids) or (nl in ban_names),
            "last_seen": last_seen,
            "playtime_sec": sdata["playtime_sec"] if sdata else 0,
            "deaths": sdata["deaths"] if sdata else 0,
            "mob_kills": sdata["mob_kills"] if sdata else 0,
            "blocks_mined": sdata["blocks_mined"] if sdata else 0,
            "has_data": has_dat,
        })
    # Drop phantom UUID-only duplicates when another entry for the exact same name has real world data
    has_real_name = {k["name"].lower() for k in known if k["has_data"] or k["playtime_sec"] > 0}
    known = [k for k in known if k["has_data"] or k["playtime_sec"] > 0 or k["name"].lower() not in has_real_name]
    known.sort(key=lambda x: (not x["online"], -x["playtime_sec"], x["name"].lower()))
    res = {"known": known, "whitelist": wl, "ops": ops, "banned": bans, "whitelist_enabled": props.get("white-list", "false") == "true"}
    if bk_meta:
        res["source"] = "backup"
        res["backup_name"] = bk_meta["name"]
    return res

def api_player_detail(uuid_in="", name_in="", sync_live=False, backup_name=""):
    props = read_props()
    lvl = props.get("level-name", "world") or "world"
    bk_clean = str(backup_name or "").strip()
    bk_meta = None
    world_base = None
    if bk_clean:
        bk_meta = _get_backup_meta_by_name(bk_clean)
        world_base = _ensure_backup_world_extracted(lvl, bk_meta)
        if not world_base or not os.path.isdir(world_base):
            raise FileNotFoundError(f"Could not extract backup archive '{bk_meta['name']}'.")
    port = int(props.get("server-port", "25565") or 25565)
    uc, wl, ops, bans = _read_player_lists()
    u_clean = str(uuid_in or "").strip().lower()
    n_clean = str(name_in or "").strip()
    if u_clean and not re.fullmatch(r"[0-9a-f-]{32,36}", u_clean): raise ValueError("Invalid player UUID.")
    log_by_name, log_by_uuid = _scan_log_player_uuids()
    if not u_clean and n_clean:
        nl = n_clean.lower()
        for lst in (uc, wl, ops, bans):
            for x in lst:
                if str(x.get("name", "")).lower() == nl and x.get("uuid"):
                    u_clean = str(x["uuid"]).lower(); break
            if u_clean: break
        if not u_clean and nl in log_by_name:
            u_clean = log_by_name[nl][0]
        p_data_pre, p_stats_pre, _ = _find_player_dirs(lvl, world_base=world_base)
        if not u_clean and not n_clean.startswith("."):
            cand_u = _mc_offline_uuid(n_clean)
            if _find_player_file(p_data_pre, (f"{cand_u}.dat", f"{cand_u}.dat_old")) or _find_player_file(p_stats_pre, (f"{cand_u}.json",)):
                u_clean = cand_u
    if not u_clean: raise FileNotFoundError("Player UUID not found. Join once first so Minecraft records playerdata.")
    resolved_name = n_clean or log_by_uuid.get(u_clean) or u_clean[:8]
    for lst in (uc, wl, ops, bans):
        for x in lst:
            if str(x.get("uuid", "")).lower() == u_clean and x.get("name"):
                resolved_name = str(x["name"]); break
        if resolved_name != (n_clean or log_by_uuid.get(u_clean) or u_clean[:8]): break
    slp = (ping_slp(port) if is_up("mc") else {"ok": False}) if not bk_meta else {"ok": False}
    online_names = {n.lower() for n in slp.get("names", []) if n.lower() != "playitprobe"} if slp.get("ok") else set()
    is_online = (resolved_name.lower() in online_names) if not bk_meta else False
    if sync_live and not bk_meta and is_online and is_up("mc"):
        with action_lock: _flush_world_save_locked(12, 0.35)
    p_data, p_stats, p_adv = _find_player_dirs(lvl, world_base=world_base)
    def _has_any_files(uid):
        return bool(_find_player_file(p_data, (f"{uid}.dat", f"{uid}.dat_old")) or _find_player_file(p_stats, (f"{uid}.json",)) or _find_player_file(p_adv, (f"{uid}.json",)))
    if not _has_any_files(u_clean) and resolved_name:
        for alt_u in (log_by_name.get(resolved_name.lower(), (None,))[0], None if resolved_name.startswith(".") else _mc_offline_uuid(resolved_name)):
            if alt_u and alt_u != u_clean and _has_any_files(alt_u):
                u_clean = alt_u; break
    dat_p = _find_player_file(p_data, (f"{u_clean}.dat", f"{u_clean}.dat_old"))
    st_p = _find_player_file(p_stats, (f"{u_clean}.json",))
    adv_p = _find_player_file(p_adv, (f"{u_clean}.json",))
    inv_items, ender_items, armor = [], [], {"helmet": None, "chestplate": None, "leggings": None, "boots": None, "offhand": None}
    has_nbt, nbt_err, gm_str, health, food, xp_lvl, xp_p, dim, pos_xyz = False, None, None, None, None, None, None, None, None
    if dat_p and nbtlib is None:
        nbt_err = "nbtlib Python library not installed in Colab runtime"
    elif dat_p and nbtlib is not None:
        try:
            nbt = nbtlib.load(dat_p)
            has_nbt = True
            gm_map = {0: "survival", 1: "creative", 2: "adventure", 3: "spectator"}
            if "playerGameType" in nbt: gm_str = gm_map.get(int(nbt["playerGameType"]), "survival")
            if "Health" in nbt: health = round(float(nbt["Health"]), 1)
            if "foodLevel" in nbt: food = int(nbt["foodLevel"])
            if "XpLevel" in nbt: xp_lvl = int(nbt["XpLevel"])
            if "XpP" in nbt: xp_p = round(float(nbt["XpP"]), 3)
            if "Dimension" in nbt: dim = _norm_dim(nbt["Dimension"])
            if "Pos" in nbt and len(nbt["Pos"]) >= 3: pos_xyz = [round(float(nbt["Pos"][0]), 1), round(float(nbt["Pos"][1]), 1), round(float(nbt["Pos"][2]), 1)]
            slot_map = {103: "helmet", 102: "chestplate", 101: "leggings", 100: "boots", -106: "offhand"}
            for raw_it in nbt.get("Inventory", []):
                item = _extract_nbt_item(raw_it)
                if not item: continue
                if item["slot"] in slot_map: armor[slot_map[item["slot"]]] = item
                elif 0 <= item["slot"] <= 35: inv_items.append(item)
            eq = nbt.get("equipment")
            if isinstance(eq, dict):
                for ek, ak in (("head", "helmet"), ("chest", "chestplate"), ("legs", "leggings"), ("feet", "boots"), ("offhand", "offhand")):
                    if armor[ak] is None and isinstance(eq.get(ek), dict):
                        ex_item = _extract_nbt_item(eq[ek], slot_override=0)
                        if ex_item: armor[ak] = ex_item
            for raw_e in nbt.get("EnderItems", []):
                eitem = _extract_nbt_item(raw_e)
                if eitem and 0 <= eitem["slot"] <= 26: ender_items.append(eitem)
            inv_items.sort(key=lambda x: x["slot"]); ender_items.sort(key=lambda x: x["slot"])
        except Exception as exc: nbt_err = str(exc)
    stats = _read_player_stats(st_p) if st_p else _read_player_stats("")
    adv_raw = _read_json(adv_p, {}) if adv_p else {}
    adv_keys = [k for k in adv_raw.keys() if not k.startswith("minecraft:recipes/") and k != "DataVersion"] if isinstance(adv_raw, dict) else []
    adv_done = [k for k in adv_keys if isinstance(adv_raw.get(k), dict) and adv_raw[k].get("done")]
    adv_entries = {}
    for ak in adv_keys:
        av = adv_raw.get(ak)
        if not isinstance(av, dict): continue
        crit_d = av.get("criteria") if isinstance(av.get("criteria"), dict) else {}
        ts_vals = sorted([str(tv) for tv in crit_d.values() if tv])
        adv_entries[ak] = {
            "done": bool(av.get("done")),
            "criteria_done": len(crit_d),
            "completed_at": ts_vals[-1][:16] if ts_vals else "",
        }
    mtime = os.path.getmtime(dat_p) if dat_p else (os.path.getmtime(st_p) if st_p else 0)
    last_seen = datetime.datetime.fromtimestamp(mtime).strftime("%Y-%m-%d %H:%M") if mtime else ""
    wl_match = any((x["uuid"].lower() == u_clean if x["uuid"] else False) or x["name"].lower() == resolved_name.lower() for x in wl)
    op_lvl = next((x["level"] for x in ops if (x["uuid"].lower() == u_clean if x["uuid"] else False) or x["name"].lower() == resolved_name.lower()), 0)
    ban_obj = next((x for x in bans if (x["uuid"].lower() == u_clean if x["uuid"] else False) or x["name"].lower() == resolved_name.lower()), None)
    return {
        "uuid": u_clean, "name": resolved_name,
        "bedrock": resolved_name.startswith(".") or u_clean.startswith("00000000-0000-0000-"),
        "online": is_online, "whitelisted": wl_match, "op_level": op_lvl,
        "banned": ban_obj is not None, "ban_reason": ban_obj.get("reason") if ban_obj else None,
        "last_seen": last_seen, "has_nbt": has_nbt, "nbt_error": nbt_err,
        "gamemode": gm_str, "health": health, "food": food, "xp_level": xp_lvl, "xp_progress": xp_p,
        "dimension": dim, "pos": pos_xyz,
        "inventory": inv_items, "armor": armor, "ender_chest": ender_items,
        "stats": stats,
        "advancements": {"completed": len(adv_done), "total": len(adv_keys), "recent": [_fmt_mc_id(k.split("/")[-1]) for k in adv_done[-12:][::-1]], "entries": adv_entries},
        **({"source": "backup", "backup_name": bk_meta["name"]} if bk_meta else {"source": "live"}),
    }

def api_get_settings():
    p = read_props()
    lc = _read_json(LAUNCH_CFG, {})
    gr = _read_json(GAMERULES_CFG, {})
    mem = lc.get("mem_flags") or ["-Xms4G", "-Xmx7G"]
    min_r = _parse_ram_gb(mem[0], 4)
    max_r = _parse_ram_gb(mem[-1], 7)
    idle_m = "40m" if state["empty_autostop_min"] > 0 else ("always" if p.get("pause-when-empty-seconds") in ("-1", "0") else "pause")
    return {
        "online_mode": p.get("online-mode", "false") == "true", "idle_mode": idle_m,
        "gamemode": p.get("gamemode", "survival"), "difficulty": p.get("difficulty", "normal"),
        "max_players": int(p.get("max-players", "20") or 20), "view_distance": int(p.get("view-distance", "10") or 10),
        "sim_distance": int(p.get("simulation-distance", "8") or 8), "sleep_pct": int(gr.get("players_sleeping_percentage", 100)),
        "min_ram": min_r, "max_ram": max_r, "motd": p.get("motd", "Fabric 26.3 Server"),
        "allow_flight": p.get("allow-flight", "false") == "true", "whitelist": p.get("white-list", "false") == "true",
        "pvp": bool(gr.get("pvp", True)), "keep_inventory": bool(gr.get("keep_inventory", False)),
        "nether": bool(gr.get("allow_entering_nether_using_portals", True)), "monsters": bool(gr.get("spawn_monsters", True)),
        "cmd_blocks": bool(gr.get("command_blocks_work", True)), "mob_griefing": bool(gr.get("mob_griefing", True)),
        "discord_configured": bool(_get_discord_webhook()), "discord_source": _discord_source(),
        "discord_notify_join_leave": _get_discord_alerts()["join_leave"],
        "discord_notify_backups": _get_discord_alerts()["backups"],
        "discord_notify_lifecycle": _get_discord_alerts()["lifecycle"],
        "chat_archive_enabled": _get_chat_archive_cfg()["enabled"],
        "chat_archive_channel_id": _get_chat_archive_cfg()["channel_id"],
        "chat_archive_webhook_configured": bool(_get_chat_archive_cfg()["webhook_url"]),
        "chat_archive_webhook_masked": _mask_webhook_url(_get_chat_archive_cfg()["webhook_url"]),
        "chat_archive_include_presence": _get_chat_archive_cfg()["include_presence"],
        "fast_backup_min": int(FAST_BACKUP_MINUTES),
        "hourly_backup_min": int(HOURLY_BACKUP_MINUTES),
    }

def api_save_settings(req):
    rules = {
        "pvp": bool(req.get("pvp", True)), "keep_inventory": bool(req.get("keep_inventory", False)),
        "allow_entering_nether_using_portals": bool(req.get("nether", True)),
        "spawn_monsters": bool(req.get("monsters", True)), "command_blocks_work": bool(req.get("cmd_blocks", True)),
        "mob_griefing": bool(req.get("mob_griefing", True)),
        "players_sleeping_percentage": max(0, min(100, int(req.get("sleep_pct", 100)))),
    }
    _write_json(GAMERULES_CFG, rules, indent=2)
    if is_up("mc"):
        for k, v in rules.items(): send_cmd(f"gamerule {k} {str(v).lower() if isinstance(v, bool) else v}")
    if not req.get("restart"):
        _write_json(LAUNCH_CFG, _save_discord_alerts_to_launch_cfg(req), indent=2)
        sync_configs_to_drive()
        return "Applied live settings & saved to Drive!", "#34d399"

    p = read_props()
    if os.path.exists(PROPS_FILE): shutil.copy2(PROPS_FILE, PROPS_FILE + ".bak")
    is_off = bool(req.get("online_mode", False))
    idle_m = req.get("idle_mode", "pause")
    state["empty_autostop_min"] = 40 if idle_m == "40m" else 0
    state["last_real_player_t"] = time.monotonic()
    p.update({
        "online-mode": "true" if is_off else "false", "enforce-secure-profile": "true" if is_off else "false",
        "pause-when-empty-seconds": "-1" if idle_m == "always" else "60",
        "gamemode": req.get("gamemode", "survival"), "difficulty": req.get("difficulty", "normal"),
        "max-players": str(max(1, int(req.get("max_players", 20)))),
        "view-distance": str(max(3, min(32, int(req.get("view_distance", 10))))),
        "simulation-distance": str(max(3, min(32, int(req.get("sim_distance", 8))))),
        "motd": str(req.get("motd", "Fabric 26.3 Server")).replace("\n", " ").strip(),
        "allow-flight": "true" if req.get("allow_flight") else "false",
        "white-list": "true" if req.get("whitelist") else "false",
    })
    with open(PROPS_FILE, "w") as pf:
        for k in sorted(p): pf.write(f"{k}={p[k]}\n")

    lc = _save_discord_alerts_to_launch_cfg(req)
    smax = max(2, min(11, int(req.get("max_ram", 7))))
    smin = max(1, min(smax, int(req.get("min_ram", 4))))
    lc["mem_flags"] = [f"-Xms{smin}G", f"-Xmx{smax}G"]
    _write_json(LAUNCH_CFG, lc, indent=2)
    sync_configs_to_drive()
    if is_up("mc"):
        stop_srv(False); start_srv()
        return "Saved settings to Drive & restarting server!", "#60a5fa"
    return "Saved settings to Drive (server is offline).", "#34d399"

def _get_schedules():
    raw = _read_json(SCHEDULES_CFG, {})
    if not isinstance(raw, dict): raw = {}
    return {
        "auto_restart_hours": max(0, min(24, int(raw.get("auto_restart_hours", 0) or 0))),
        "stop_warning_min": max(0, min(15, int(raw.get("stop_warning_min", 5) if raw.get("stop_warning_min") is not None else 5))),
        "weather_clear_min": max(0, min(120, int(raw.get("weather_clear_min", 0) or 0))),
        "announce_min": max(0, min(240, int(raw.get("announce_min", 0) or 0))),
        "announce_text": str(raw.get("announce_text", "") or "").replace("\n", " ").strip()[:180],
    }

def api_get_schedules():
    return _get_schedules()

def api_save_schedules(req):
    if not isinstance(req, dict): raise ValueError("Invalid schedules payload.")
    prev = _get_schedules()
    nxt = {
        "auto_restart_hours": max(0, min(24, int(req.get("auto_restart_hours", prev["auto_restart_hours"]) or 0))),
        "stop_warning_min": max(0, min(15, int(req.get("stop_warning_min", prev["stop_warning_min"]) or 0))),
        "weather_clear_min": max(0, min(120, int(req.get("weather_clear_min", prev["weather_clear_min"]) or 0))),
        "announce_min": max(0, min(240, int(req.get("announce_min", prev["announce_min"]) or 0))),
        "announce_text": str(req.get("announce_text", prev["announce_text"]) or "").replace("\n", " ").strip()[:180],
    }
    _write_json(SCHEDULES_CFG, nxt, indent=2)
    sync_configs_to_drive()
    now_t = time.monotonic()
    state["last_weather_t"] = state["last_announce_t"] = now_t
    state["stop_warned"] = False
    return "Scheduled automation saved & synced to Drive!", "#34d399"

def _parse_spark_lines(lines):
    cleaned = [_strip_mc_codes(x) for x in (lines or []) if x]
    tps_vals = {"tps_5s": None, "tps_10s": None, "tps_1m": None, "tps_5m": None, "tps_15m": None}
    mspt_vals = {"mspt_min": None, "mspt_med": None, "mspt_p95": None, "mspt_max": None}
    cpu_proc = cpu_sys = mem_line = None
    spark_lines = []
    for ln in cleaned[-160:]:
        if "[spark]" in ln.lower() or "tps from last" in ln.lower() or "tick durations" in ln.lower() or "mspt" in ln.lower() or "cpu usage" in ln.lower() or "memory usage" in ln.lower():
            spark_lines.append(ln.strip())
        m_tps = re.search(r"([0-9.*]+),\s*([0-9.*]+),\s*([0-9.*]+),\s*([0-9.*]+),\s*([0-9.*]+)", ln)
        if m_tps:
            for k, grp in zip(("tps_5s", "tps_10s", "tps_1m", "tps_5m", "tps_15m"), m_tps.groups()):
                try: tps_vals[k] = round(float(grp.lstrip("*")), 2)
                except ValueError: pass
        else:
            m_tps3 = re.search(r"([0-9.*]+)\s*[/,]\s*([0-9.*]+)\s*[/,]\s*([0-9.*]+)", ln)
            if m_tps3 and ("tps" in ln.lower() or "from last" in ln.lower() or "/" in ln):
                for k, grp in zip(("tps_1m", "tps_5m", "tps_15m"), m_tps3.groups()):
                    try: tps_vals[k] = round(float(grp.lstrip("*")), 2)
                    except ValueError: pass
        m_mspt = re.search(r"min[:\s]+([0-9.]+).*?med(?:ian)?[:\s]+([0-9.]+).*?(?:95%ile|95th)[:\s]+([0-9.]+).*?max[:\s]+([0-9.]+)", ln, re.I)
        if m_mspt:
            for k, grp in zip(("mspt_min", "mspt_med", "mspt_p95", "mspt_max"), m_mspt.groups()):
                try: mspt_vals[k] = round(float(grp), 1)
                except ValueError: pass
        m_cpu = re.search(r"([0-9.]+)%\s*\(process\).*?([0-9.]+)%\s*\(system\)", ln, re.I) or re.search(r"process[:\s]+([0-9.]+)%.*?system[:\s]+([0-9.]+)%", ln, re.I)
        if m_cpu:
            try: cpu_proc, cpu_sys = round(float(m_cpu.group(1)), 1), round(float(m_cpu.group(2)), 1)
            except ValueError: pass
        m_tick_avg = re.search(r"Average time per tick:\s*([0-9.]+)\s*ms", ln, re.I)
        if m_tick_avg:
            spark_lines.append(ln.strip())
            try:
                mspt_med_fb = round(float(m_tick_avg.group(1)), 1)
                if mspt_vals["mspt_med"] is None: mspt_vals["mspt_med"] = mspt_med_fb
                if tps_vals["tps_1m"] is None and mspt_med_fb > 0:
                    tps_vals["tps_1m"] = min(20.0, round(1000.0 / max(mspt_med_fb, 0.01), 1))
            except ValueError: pass
        m_pct = re.search(r"Percentiles:.*?P50:\s*([0-9.]+)\s*ms.*?P95:\s*([0-9.]+)\s*ms.*?P99:\s*([0-9.]+)\s*ms", ln, re.I)
        if m_pct:
            spark_lines.append(ln.strip())
            try:
                if mspt_vals["mspt_med"] is None: mspt_vals["mspt_med"] = round(float(m_pct.group(1)), 1)
                if mspt_vals["mspt_p95"] is None: mspt_vals["mspt_p95"] = round(float(m_pct.group(2)), 1)
                if mspt_vals["mspt_max"] is None: mspt_vals["mspt_max"] = round(float(m_pct.group(3)), 1)
            except ValueError: pass
        if "memory:" in ln.lower() or "allocated:" in ln.lower():
            mem_line = ln.strip()
    return {**tps_vals, **mspt_vals, "cpu_process": cpu_proc, "cpu_system": cpu_sys, "memory_summary": mem_line, "lines": spark_lines[-14:]}

def api_spark_report(trigger_live=False):
    spark_on = has_spark()
    mc_up = is_up("mc")
    if trigger_live and mc_up:
        with action_lock:
            if spark_on:
                send_cmd("spark tps")
                send_cmd("spark health --memory")
            else:
                send_cmd("tick query")
        time.sleep(1.1)
    log_tail = []
    if os.path.exists(LATEST_LOG):
        with open(LATEST_LOG, "rb") as lf:
            sz = os.path.getsize(LATEST_LOG)
            if sz > 128 * 1024: lf.seek(sz - 128 * 1024)
            log_tail = lf.read().decode("utf-8", "replace").splitlines()[-160:]
    parsed = _parse_spark_lines(log_tail)
    parsed["spark_installed"] = spark_on
    parsed["server_online"] = mc_up
    return parsed

def _extract_seed_from_nbt(obj, depth=0):
    if depth > 5 or not isinstance(obj, dict):
        return None
    for k in ("seed", "RandomSeed"):
        v = obj.get(k)
        if v is not None and not isinstance(v, (dict, list)) and str(v).strip():
            try:
                return str(int(v))
            except Exception:
                pass
    prio = ("Data", "data", "WorldGenSettings", "dimensions", "minecraft:overworld", "generator", "biome_source")
    seen = set()
    for k in prio:
        if k in obj:
            seen.add(k)
            found = _extract_seed_from_nbt(obj.get(k), depth + 1)
            if found is not None:
                return found
    for k, v in obj.items():
        if k not in seen and isinstance(v, dict):
            found = _extract_seed_from_nbt(v, depth + 1)
            if found is not None:
                return found
    return None

def _java_string_hash32(text):
    h = 0
    for ch in text:
        h = (31 * h + ord(ch)) & 0xFFFFFFFF
    return h - 0x100000000 if h >= 0x80000000 else h

def _read_world_seed(lvl, world_base=None):
    base_root = world_base or os.path.join(WORK_DIR, lvl)
    for rel in (("data", "minecraft", "world_gen_settings.dat"), ("level.dat",), ("level.dat_old",)):
        sp = os.path.join(base_root, *rel)
        if os.path.exists(sp) and nbtlib is not None:
            try:
                nbt = nbtlib.load(sp)
                found = _extract_seed_from_nbt(nbt)
                if found is not None:
                    return found
            except Exception:
                pass
    raw_ps = str(read_props().get("level-seed", "") or "").strip()
    if raw_ps:
        if re.fullmatch(r"-?\d+", raw_ps):
            return raw_ps
        return str(_java_string_hash32(raw_ps))
    log_cands = [LATEST_LOG] if os.path.exists(LATEST_LOG) else []
    logs_dir = os.path.join(WORK_DIR, "logs")
    if os.path.isdir(logs_dir):
        extra = sorted(
            (os.path.join(logs_dir, fn) for fn in os.listdir(logs_dir) if fn.endswith(".log") or fn.endswith(".log.gz")),
            key=lambda p: os.path.getmtime(p),
            reverse=True,
        )
        log_cands.extend(p for p in extra[:6] if p != LATEST_LOG)
    for lp in log_cands:
        try:
            if lp.endswith(".gz"):
                import gzip
                with gzip.open(lp, "rb") as gf:
                    txt = gf.read().decode("utf-8", "replace")
            else:
                with open(lp, "rb") as lf:
                    sz = os.path.getsize(lp)
                    if sz > 512 * 1024: lf.seek(sz - 512 * 1024)
                    txt = lf.read().decode("utf-8", "replace")
            ms = re.findall(r"Seed:\s*\[(-?\d+)\]", txt)
            if ms: return ms[-1]
        except Exception:
            pass
    return ""

_live_pos_cache = {}
_suppressed_probe_lines = collections.deque(maxlen=300)
_trail_lock = threading.Lock()
_backup_extract_lock = threading.Lock()
_last_trail_probe_t = 0.0
_last_trail_flush_t = 0.0

def _has_world_regions(world_base):
    if not world_base or not os.path.isdir(world_base):
        return False
    for rel in (
        "region",
        "dimensions/minecraft/overworld/region",
        "DIM-1/region",
        "dimensions/minecraft/the_nether/region",
        "DIM1/region",
        "dimensions/minecraft/the_end/region",
    ):
        d = os.path.join(world_base, rel)
        try:
            if os.path.isdir(d) and any(fn.endswith(".mca") and os.path.getsize(os.path.join(d, fn)) > 0 for fn in os.listdir(d)):
                return True
        except Exception:
            pass
    return False

def _get_latest_backup_meta():
    if not os.path.isdir(SNAPSHOT_DIR):
        return None
    snaps = [f for f in os.listdir(SNAPSHOT_DIR) if f.endswith(".tar.gz")]
    if not snaps:
        return None
    snaps.sort(key=lambda fn: os.path.getmtime(os.path.join(SNAPSHOT_DIR, fn)), reverse=True)
    fn = snaps[0]
    fp = os.path.join(SNAPSHOT_DIR, fn)
    try:
        mt = os.path.getmtime(fp)
        sz_mb = round(os.path.getsize(fp) / 1048576, 1)
    except OSError:
        return None
    return {
        "name": fn,
        "path": fp,
        "mtime": int(mt),
        "time": datetime.datetime.fromtimestamp(mt).strftime("%Y-%m-%d %H:%M"),
        "size_mb": sz_mb,
    }

def _get_backup_meta_by_name(name):
    clean_fn, real_path = api_get_snapshot_path(name)
    try:
        mt = os.path.getmtime(real_path)
        sz_mb = round(os.path.getsize(real_path) / 1048576, 1)
    except OSError:
        raise FileNotFoundError("Snapshot not found.")
    return {
        "name": clean_fn,
        "path": real_path,
        "mtime": int(mt),
        "time": datetime.datetime.fromtimestamp(mt).strftime("%Y-%m-%d %H:%M"),
        "size_mb": sz_mb,
    }

def _ensure_backup_world_extracted(lvl, snap_meta, max_cached=3):
    import tarfile
    if not snap_meta:
        return ""
    tag = f"{snap_meta['mtime']}_{re.sub(r'[^A-Za-z0-9._-]', '_', snap_meta['name'])}"
    cache_root = os.path.join(BACKUP_MAP_CACHE, tag)
    world_root = os.path.join(cache_root, lvl)
    done_marker = os.path.join(cache_root, ".ready")
    if os.path.isfile(done_marker) and os.path.isdir(world_root):
        try:
            os.utime(done_marker, None)
        except OSError:
            pass
        return world_root
    with _backup_extract_lock:
        if os.path.isfile(done_marker) and os.path.isdir(world_root):
            try:
                os.utime(done_marker, None)
            except OSError:
                pass
            return world_root
        os.makedirs(BACKUP_MAP_CACHE, exist_ok=True)
        # Keep up to `max_cached` most-recently-used extracted archives for fast switching
        existing = []
        for entry in os.listdir(BACKUP_MAP_CACHE):
            if entry == tag or entry.endswith(".tmp"):
                continue
            ep = os.path.join(BACKUP_MAP_CACHE, entry)
            if not os.path.isdir(ep):
                continue
            mk = os.path.join(ep, ".ready")
            try:
                mt = os.path.getmtime(mk if os.path.isfile(mk) else ep)
            except OSError:
                mt = 0.0
            existing.append((mt, ep))
        existing.sort(key=lambda t: t[0], reverse=True)
        keep_n = max(0, int(max_cached) - 1)
        for _, old_ep in existing[keep_n:]:
            shutil.rmtree(old_ep, ignore_errors=True)
        tmp_root = cache_root + ".tmp"
        shutil.rmtree(tmp_root, ignore_errors=True)
        os.makedirs(tmp_root, exist_ok=True)
        tmp_real = os.path.realpath(tmp_root)
        want_suffixes = (".mca", ".dat", ".dat_old", ".json")
        db_suffixes = (".sqlite", ".db", ".sqlite-wal", ".sqlite-shm")
        with tarfile.open(snap_meta["path"], "r:gz") as tf:
            members = []
            for m in tf.getmembers():
                if not m.isfile():
                    continue
                raw_name = str(m.name or "").replace("\\", "/")
                if not raw_name or raw_name.startswith("/") or "\x00" in raw_name:
                    continue
                norm = raw_name.lstrip("./")
                parts = [p for p in norm.split("/") if p]
                if not parts or ".." in parts:
                    continue
                lower_norm = norm.lower()
                base_l = parts[-1].lower()
                is_world_data = norm.endswith(want_suffixes) and (
                    "/region/" in norm
                    or norm.startswith("region/")
                    or "/playerdata/" in norm
                    or "/players/data/" in norm
                    or "/stats/" in norm
                    or "/advancements/" in norm
                    or "/players/stats/" in norm
                    or "/players/advancements/" in norm
                    or base_l in ("level.dat", "level.dat_old", "world_gen_settings.dat")
                )
                is_ledger_db = ("ledger" in base_l) and lower_norm.endswith(db_suffixes)
                if not (is_world_data or is_ledger_db):
                    continue
                dest_real = os.path.realpath(os.path.join(tmp_real, *parts))
                if os.path.commonpath([tmp_real, dest_real]) != tmp_real:
                    continue
                members.append((m, dest_real))
            for m, dest_real in members:
                os.makedirs(os.path.dirname(dest_real), exist_ok=True)
                src_f = tf.extractfile(m)
                if src_f is None:
                    continue
                with src_f, open(dest_real, "wb") as out_f:
                    shutil.copyfileobj(src_f, out_f)
        if not os.path.isdir(os.path.join(tmp_root, lvl)):
            subdirs = [d for d in os.listdir(tmp_root) if os.path.isdir(os.path.join(tmp_root, d))]
            if subdirs:
                os.rename(os.path.join(tmp_root, subdirs[0]), os.path.join(tmp_root, lvl))
            else:
                os.makedirs(os.path.join(tmp_root, lvl), exist_ok=True)
        with open(os.path.join(tmp_root, ".ready"), "w", encoding="utf-8") as mf:
            mf.write(snap_meta["name"])
        shutil.rmtree(cache_root, ignore_errors=True)
        os.replace(tmp_root, cache_root)
        return world_root

def _resolve_map_world(lvl, source_in="live", backup_name=""):
    bk_clean = str(backup_name or "").strip()
    live_dir = os.path.join(WORK_DIR, lvl)
    drive_dir = os.path.join(DRIVE_DIR, lvl)
    has_live = _has_world_regions(live_dir)
    if bk_clean:
        bk_meta = _get_backup_meta_by_name(bk_clean)
        bk_dir = _ensure_backup_world_extracted(lvl, bk_meta)
        if not bk_dir or not os.path.isdir(bk_dir):
            raise FileNotFoundError(f"Could not extract backup archive '{bk_meta['name']}'.")
        safe_key = re.sub(r"[^A-Za-z0-9._-]", "_", bk_meta["name"])[:40]
        return bk_dir, "backup", f"Backup: {bk_meta['name']}", f"backup_{bk_meta['mtime']}_{safe_key}", bk_meta, has_live
    req_src = str(source_in or "live").strip().lower()
    latest_bk = _get_latest_backup_meta()
    if req_src == "backup":
        if latest_bk:
            bk_dir = _ensure_backup_world_extracted(lvl, latest_bk)
            if bk_dir and os.path.isdir(bk_dir):
                safe_key = re.sub(r"[^A-Za-z0-9._-]", "_", latest_bk["name"])[:40]
                return bk_dir, "backup", f"Backup: {latest_bk['name']}", f"backup_{latest_bk['mtime']}_{safe_key}", latest_bk, has_live
        if _has_world_regions(drive_dir):
            return drive_dir, "drive", "Google Drive World", "drive", latest_bk, has_live
    if has_live:
        return live_dir, "live", "Live SSD World", "live", latest_bk, True
    if _has_world_regions(drive_dir):
        return drive_dir, "drive", "Google Drive World", "drive", latest_bk, False
    if latest_bk:
        bk_dir = _ensure_backup_world_extracted(lvl, latest_bk)
        if bk_dir and os.path.isdir(bk_dir):
            safe_key = re.sub(r"[^A-Za-z0-9._-]", "_", latest_bk["name"])[:40]
            return bk_dir, "backup", f"Backup: {latest_bk['name']}", f"backup_{latest_bk['mtime']}_{safe_key}", latest_bk, False
    return live_dir, "live", "Live SSD World", "live", latest_bk, False

def _load_player_trails():
    data = _read_json(TRAILS_CFG, {})
    if isinstance(data, dict) and isinstance(data.get("players"), dict):
        return data["players"]
    if isinstance(data, dict):
        return data
    return {}

def _record_trail_points(player_rows, force_save=False):
    global _last_trail_flush_t
    if not player_rows:
        return _load_player_trails()
    now_ts = int(time.time())
    with _trail_lock:
        trails = _load_player_trails()
        changed = False
        for pr in player_rows:
            if not pr.get("online"):
                continue
            key = str(pr.get("name") or pr.get("uuid") or "").strip()
            if not key or key.lower() == "playitprobe":
                continue
            dim = _norm_dim(pr.get("dimension"))
            x, y, z = round(float(pr["x"]), 1), round(float(pr["y"]), 1), round(float(pr["z"]), 1)
            pts = trails.get(key)
            if not isinstance(pts, list):
                pts = []
            last = pts[-1] if pts else None
            moved = True
            if isinstance(last, dict):
                dx = x - float(last.get("x", 0))
                dy = y - float(last.get("y", 0))
                dz = z - float(last.get("z", 0))
                moved = (_norm_dim(last.get("dim")) != dim) or ((dx * dx + dy * dy + dz * dz) >= 9.0)
            if moved:
                pts.append({"t": now_ts, "dim": dim, "x": x, "y": y, "z": z})
                if len(pts) > 400:
                    pts = pts[-400:]
                trails[key] = pts
                changed = True
        if changed and (force_save or (time.monotonic() - _last_trail_flush_t) >= 20.0 or not os.path.exists(TRAILS_CFG)):
            _write_json(TRAILS_CFG, {"players": trails}, indent=None)
            _last_trail_flush_t = time.monotonic()
        return trails

def _sample_live_player_positions(timeout_sec=0.55):
    global _last_trail_probe_t
    if not is_up("mc") or not os.path.exists(LATEST_LOG):
        return {}
    props = read_props()
    port = int(props.get("server-port", "25565") or 25565)
    slp = ping_slp(port)
    if not slp.get("ok") or not has_real_players(slp):
        return {}
    expected = max(1, len([n for n in slp.get("names", []) if n.lower() != "playitprobe"]))
    with action_lock:
        pos0 = os.path.getsize(LATEST_LOG) if os.path.exists(LATEST_LOG) else 0
        try:
            send_cmd("execute as @a run data get entity @s Dimension")
            send_cmd("execute as @a run data get entity @s Pos")
        except Exception:
            return {}
        _last_trail_probe_t = time.monotonic()
        deadline = time.monotonic() + timeout_sec
        chunk_txt = ""
        while time.monotonic() < deadline:
            time.sleep(0.1)
            try:
                if os.path.exists(LATEST_LOG) and os.path.getsize(LATEST_LOG) > pos0:
                    with open(LATEST_LOG, "rb") as lf:
                        lf.seek(pos0)
                        chunk_txt = lf.read().decode("utf-8", "replace")
                    pos_hits = chunk_txt.count("has the following entity data: [")
                    if pos_hits >= expected:
                        break
            except Exception:
                break
    dims_map = {}
    pos_map = {}
    now_ts = time.time()
    for raw_ln in chunk_txt.splitlines():
        clean_ln = _strip_mc_codes(raw_ln)
        m = re.match(r"^(?:\[[^\]]+\]:?\s*)*(.+?)\s+has the following entity data:\s+(.+)$", clean_ln)
        if not m:
            continue
        pname = m.group(1).strip()
        if ":" in pname:
            pname = pname.split(":")[-1].strip()
        val = m.group(2).strip()
        m_dim = re.fullmatch(r'"([^"]+)"', val)
        if m_dim:
            dims_map[pname.lower()] = (pname, _norm_dim(m_dim.group(1)))
            _suppressed_probe_lines.append(raw_ln)
            continue
        m_pos = re.fullmatch(r"\[\s*(-?[0-9.]+)d?,\s*(-?[0-9.]+)d?,\s*(-?[0-9.]+)d?\s*\]", val)
        if m_pos:
            pos_map[pname.lower()] = (
                pname,
                [round(float(m_pos.group(1)), 1), round(float(m_pos.group(2)), 1), round(float(m_pos.group(3)), 1)],
            )
            _suppressed_probe_lines.append(raw_ln)
    for k, (pname, coords) in pos_map.items():
        dim = dims_map.get(k, (pname, _live_pos_cache.get(k, {}).get("dim", "overworld")))[1]
        _live_pos_cache[k] = {"name": pname, "dim": dim, "x": coords[0], "y": coords[1], "z": coords[2], "t": now_ts}
    return _live_pos_cache

def _extract_nbt_death_spawn(nbt):
    death_pos = None
    spawn_pos = None
    try:
        ld = nbt.get("LastDeathLocation")
        if isinstance(ld, dict) and "pos" in ld and len(ld["pos"]) >= 3:
            death_pos = {
                "dimension": _norm_dim(ld.get("dimension")),
                "x": round(float(ld["pos"][0]), 1),
                "y": round(float(ld["pos"][1]), 1),
                "z": round(float(ld["pos"][2]), 1),
            }
    except Exception:
        pass
    try:
        resp = nbt.get("respawn")
        if isinstance(resp, dict) and "pos" in resp and len(resp["pos"]) >= 3:
            spawn_pos = {
                "dimension": _norm_dim(resp.get("dimension")),
                "x": round(float(resp["pos"][0]), 1),
                "y": round(float(resp["pos"][1]), 1),
                "z": round(float(resp["pos"][2]), 1),
            }
        elif all(k in nbt for k in ("SpawnX", "SpawnY", "SpawnZ")):
            spawn_pos = {
                "dimension": _norm_dim(nbt.get("SpawnDimension", "overworld")),
                "x": round(float(nbt["SpawnX"]), 1),
                "y": round(float(nbt["SpawnY"]), 1),
                "z": round(float(nbt["SpawnZ"]), 1),
            }
    except Exception:
        pass
    return death_pos, spawn_pos

def api_map_trails(req):
    if not isinstance(req, dict):
        raise ValueError("Invalid trails payload.")
    act = str(req.get("action") or "clear").lower()
    if act != "clear":
        raise ValueError("Unsupported trail action.")
    target = str(req.get("player") or "").strip()
    with _trail_lock:
        trails = _load_player_trails()
        if not target or target.lower() == "all":
            trails = {}
            msg = "Cleared all saved player trails."
        else:
            trails = {k: v for k, v in trails.items() if k.lower() != target.lower()}
            msg = f"Cleared trail for '{target}'."
        _write_json(TRAILS_CFG, {"players": trails}, indent=None)
    sync_configs_to_drive()
    return msg, "#fbbf24"

def api_radar(sync_live=False, source_in="live", flush_world=False, backup_name=""):
    props = read_props()
    lvl = props.get("level-name", "world") or "world"
    bk_clean = str(backup_name or "").strip()
    world_base, active_src, src_label, cache_key, latest_bk, has_live = _resolve_map_world(lvl, source_in, backup_name=bk_clean)
    seed_val = _read_world_seed(lvl, world_base=world_base) or _read_world_seed(lvl)
    if sync_live and not bk_clean and is_up("mc") and active_src == "live":
        _sample_live_player_positions()
        if flush_world:
            with action_lock:
                _flush_world_save_locked(12, 0.35)
                if not seed_val:
                    send_cmd("seed")
                    for _ in range(4):
                        time.sleep(0.25)
                        seed_val = _read_world_seed(lvl, world_base=world_base)
                        if seed_val: break
    ov = api_players_overview(backup_name=bk_clean)
    p_data, _, _ = _find_player_dirs(lvl, world_base=world_base)
    radar_players = []
    seen_names = set()
    for p in ov.get("known", []):
        u = p["uuid"]
        dat_p = _find_player_file(p_data, (f"{u}.dat", f"{u}.dat_old"))
        dim, pos_xyz, health = "overworld", None, None
        death_pos = spawn_pos = None
        if dat_p and nbtlib is not None:
            try:
                nbt = nbtlib.load(dat_p)
                if "Dimension" in nbt: dim = _norm_dim(nbt["Dimension"])
                if "Pos" in nbt and len(nbt["Pos"]) >= 3:
                    pos_xyz = [round(float(nbt["Pos"][0]), 1), round(float(nbt["Pos"][1]), 1), round(float(nbt["Pos"][2]), 1)]
                if "Health" in nbt: health = round(float(nbt["Health"]), 1)
                death_pos, spawn_pos = _extract_nbt_death_spawn(nbt)
            except Exception: pass
        nl = p["name"].lower()
        if active_src == "live" and p["online"] and nl in _live_pos_cache:
            lc = _live_pos_cache[nl]
            if (time.time() - lc.get("t", 0)) < 120:
                dim = lc["dim"]
                pos_xyz = [lc["x"], lc["y"], lc["z"]]
        if pos_xyz is not None:
            seen_names.add(nl)
            radar_players.append({
                "uuid": u, "name": p["name"], "bedrock": p["bedrock"], "online": p["online"] if active_src == "live" else False,
                "dimension": dim, "x": pos_xyz[0], "y": pos_xyz[1], "z": pos_xyz[2],
                "health": health, "last_seen": p.get("last_seen", ""),
                "death_pos": death_pos, "spawn_pos": spawn_pos,
            })
    if active_src == "live":
        for nl, lc in list(_live_pos_cache.items()):
            if nl not in seen_names and nl != "playitprobe" and (time.time() - lc.get("t", 0)) < 120:
                radar_players.append({
                    "uuid": _mc_offline_uuid(lc["name"]), "name": lc["name"], "bedrock": lc["name"].startswith("."),
                    "online": True, "dimension": lc["dim"], "x": lc["x"], "y": lc["y"], "z": lc["z"],
                    "health": None, "last_seen": "Online", "death_pos": None, "spawn_pos": None,
                })
    if active_src == "live":
        trails = _record_trail_points(radar_players, force_save=bool(sync_live))
    else:
        trails = _load_player_trails()
    wps = _read_json(WAYPOINTS_CFG, [])
    if not isinstance(wps, list): wps = []
    regs, reg_revs = _read_world_regions(lvl, with_revs=True, world_base=world_base)
    last_sync = _read_json(SYNC_META, {}).get("timestamp", "Not yet")
    return {
        "seed": seed_val or _read_world_seed(lvl),
        "players": radar_players,
        "waypoints": wps,
        "regions": regs,
        "region_revs": reg_revs,
        "trails": trails,
        "active_source": active_src,
        "source_label": src_label,
        "backup_name": (latest_bk["name"] if (bk_clean and latest_bk) else None),
        "latest_backup": ({k: latest_bk[k] for k in ("name", "time", "size_mb")} if latest_bk else None),
        "has_live_world": has_live,
        "last_sync": last_sync,
    }

_AIR_IDS = frozenset(("minecraft:air", "minecraft:cave_air", "minecraft:void_air", "minecraft:barrier", "minecraft:light", "minecraft:structure_void", "minecraft:moving_piston", "minecraft:piston_head"))
_WATER_IDS = frozenset(("minecraft:water", "minecraft:flowing_water", "minecraft:kelp", "minecraft:kelp_plant", "minecraft:seagrass", "minecraft:tall_seagrass", "minecraft:bubble_column"))
_LAVA_IDS = frozenset(("minecraft:lava", "minecraft:flowing_lava"))
_GRASS_TINT_IDS = frozenset(("minecraft:grass_block", "minecraft:short_grass", "minecraft:tall_grass", "minecraft:fern", "minecraft:large_fern", "minecraft:sugar_cane", "minecraft:vine", "minecraft:bush"))
_FOLIAGE_TINT_IDS = frozenset(("minecraft:oak_leaves", "minecraft:jungle_leaves", "minecraft:acacia_leaves", "minecraft:dark_oak_leaves", "minecraft:mangrove_leaves"))

_EXACT_BLOCK_RGB = {
    "minecraft:grass_block": (122, 178, 86), "minecraft:short_grass": (118, 174, 82), "minecraft:tall_grass": (118, 174, 82),
    "minecraft:oak_leaves": (74, 138, 52), "minecraft:birch_leaves": (108, 152, 76), "minecraft:spruce_leaves": (66, 108, 66),
    "minecraft:jungle_leaves": (58, 144, 42), "minecraft:acacia_leaves": (86, 134, 48), "minecraft:dark_oak_leaves": (54, 104, 40),
    "minecraft:mangrove_leaves": (72, 132, 54), "minecraft:azalea_leaves": (88, 136, 56), "minecraft:flowering_azalea_leaves": (122, 134, 92),
    "minecraft:cherry_leaves": (244, 172, 206), "minecraft:pale_oak_leaves": (146, 154, 144),
    "minecraft:stone": (126, 126, 128), "minecraft:cobblestone": (112, 112, 114), "minecraft:mossy_cobblestone": (94, 114, 88),
    "minecraft:deepslate": (76, 78, 84), "minecraft:cobbled_deepslate": (72, 74, 80), "minecraft:tuff": (108, 109, 102),
    "minecraft:granite": (154, 106, 88), "minecraft:diorite": (190, 190, 192), "minecraft:andesite": (136, 136, 138),
    "minecraft:calcite": (222, 224, 218), "minecraft:dripstone_block": (134, 107, 92), "minecraft:amethyst_block": (134, 98, 192),
    "minecraft:dirt": (134, 96, 67), "minecraft:coarse_dirt": (119, 85, 59), "minecraft:rooted_dirt": (138, 100, 72),
    "minecraft:podzol": (106, 77, 42), "minecraft:mycelium": (112, 98, 114), "minecraft:mud": (60, 57, 62),
    "minecraft:moss_block": (90, 118, 46), "minecraft:moss_carpet": (90, 118, 46), "minecraft:farmland": (104, 72, 42),
    "minecraft:dirt_path": (148, 122, 76), "minecraft:sand": (222, 212, 160), "minecraft:red_sand": (192, 104, 38),
    "minecraft:sandstone": (214, 202, 152), "minecraft:red_sandstone": (182, 96, 36), "minecraft:gravel": (132, 128, 126),
    "minecraft:clay": (162, 168, 182), "minecraft:snow": (240, 246, 252), "minecraft:snow_block": (242, 248, 254),
    "minecraft:powder_snow": (236, 244, 250), "minecraft:ice": (154, 194, 252), "minecraft:packed_ice": (142, 182, 246),
    "minecraft:blue_ice": (118, 168, 250), "minecraft:frosted_ice": (162, 198, 252),
    "minecraft:lava": (236, 98, 28), "minecraft:flowing_lava": (236, 98, 28), "minecraft:magma_block": (142, 64, 34),
    "minecraft:obsidian": (24, 18, 36), "minecraft:crying_obsidian": (52, 24, 86), "minecraft:bedrock": (66, 66, 68),
    "minecraft:netherrack": (112, 44, 44), "minecraft:crimson_nylium": (156, 34, 46), "minecraft:warped_nylium": (26, 134, 122),
    "minecraft:soul_sand": (82, 64, 52), "minecraft:soul_soil": (76, 60, 48), "minecraft:basalt": (74, 74, 82),
    "minecraft:smooth_basalt": (68, 68, 76), "minecraft:blackstone": (48, 46, 54), "minecraft:nether_bricks": (56, 28, 34),
    "minecraft:glowstone": (238, 198, 114), "minecraft:shroomlight": (242, 148, 78),
    "minecraft:end_stone": (220, 217, 158), "minecraft:end_stone_bricks": (214, 211, 152), "minecraft:purpur_block": (168, 121, 168),
    "minecraft:chorus_plant": (94, 58, 94), "minecraft:chorus_flower": (154, 118, 158),
    "minecraft:wheat": (218, 186, 64), "minecraft:carrots": (96, 154, 48), "minecraft:potatoes": (98, 158, 52),
    "minecraft:beetroots": (118, 62, 54), "minecraft:sugar_cane": (132, 184, 86), "minecraft:pumpkin": (216, 126, 24),
    "minecraft:melon": (132, 174, 44), "minecraft:hay_block": (208, 176, 48), "minecraft:rail": (154, 132, 94),
    "minecraft:powered_rail": (184, 144, 62), "minecraft:torch": (254, 212, 108), "minecraft:wall_torch": (254, 212, 108),
    "minecraft:lantern": (248, 196, 98), "minecraft:campfire": (238, 142, 48), "minecraft:beacon": (132, 232, 224),
    "minecraft:terracotta": (152, 92, 67), "minecraft:white_terracotta": (209, 177, 161), "minecraft:orange_terracotta": (161, 83, 37),
    "minecraft:yellow_terracotta": (186, 133, 36), "minecraft:red_terracotta": (143, 61, 46), "minecraft:brown_terracotta": (77, 50, 35),
    "minecraft:light_gray_terracotta": (135, 107, 98), "minecraft:cyan_terracotta": (86, 91, 91),
    "minecraft:sculk": (18, 42, 48), "minecraft:sculk_vein": (22, 64, 72), "minecraft:sculk_catalyst": (24, 58, 64),
    "minecraft:lily_pad": (56, 136, 48), "minecraft:bricks": (150, 82, 68), "minecraft:prismarine": (98, 162, 146),
    "minecraft:resin_block": (218, 92, 24), "minecraft:creaking_heart": (98, 72, 68), "minecraft:pale_moss_block": (108, 114, 102),
    "minecraft:mud_bricks": (136, 103, 79), "minecraft:tuff_bricks": (98, 102, 94), "minecraft:packed_mud": (142, 106, 78),
    "minecraft:bamboo_block": (136, 148, 62), "minecraft:mossy_stone_bricks": (110, 120, 104), "minecraft:stone_bricks": (122, 122, 124),
}
_DYE_RGB = {
    "white": (242, 244, 246), "orange": (224, 122, 34), "magenta": (188, 76, 198), "light_blue": (102, 162, 226),
    "yellow": (234, 206, 48), "lime": (118, 198, 36), "pink": (236, 142, 174), "gray": (78, 82, 86),
    "light_gray": (156, 158, 152), "cyan": (42, 138, 154), "purple": (136, 62, 178), "blue": (56, 76, 168),
    "brown": (114, 74, 44), "green": (82, 118, 42), "red": (164, 46, 42), "black": (34, 34, 40),
}
_WOOD_RGB = {
    "oak": (162, 130, 78), "spruce": (106, 78, 46), "birch": (212, 200, 152), "jungle": (162, 116, 82),
    "acacia": (168, 92, 50), "dark_oak": (66, 44, 22), "mangrove": (118, 54, 48), "cherry": (226, 178, 172),
    "pale_oak": (226, 218, 212), "bamboo": (196, 174, 74), "crimson": (102, 48, 70), "warped": (44, 108, 102),
}
_BLOCK_RGB_CACHE = {}
_MAP_TILE_LOCKS = collections.defaultdict(threading.Lock)

def _mc_block_info(block_id, biome_id=""):
    key = (block_id, biome_id)
    cached = _BLOCK_RGB_CACHE.get(key)
    if cached is not None:
        return cached
    bid = str(block_id or "")
    if bid in _AIR_IDS:
        res = (0, 0, 0, 0)
    elif bid in _WATER_IDS:
        b_l = biome_id.lower()
        rgb = (44, 156, 210) if "warm_ocean" in b_l else (56, 128, 164) if "swamp" in b_l else (44, 108, 208)
        res = (1, *rgb)
    elif bid in _LAVA_IDS:
        res = (2, 236, 98, 28)
    else:
        tail = bid.split(":", 1)[-1]
        rgb = _EXACT_BLOCK_RGB.get(bid)
        if rgb is None:
            if "copper" in tail:
                rgb = (82, 162, 132) if "oxidized" in tail else (106, 152, 108) if "weathered" in tail else (154, 124, 96) if "exposed" in tail else (192, 107, 79)
            elif any(k in tail for k in ("_wool", "_concrete", "_carpet", "_bed", "_stained_glass", "_banner", "_shulker_box", "_glazed_terracotta", "_candle")):
                rgb = next((c for dn, c in _DYE_RGB.items() if tail.startswith(dn + "_")), (180, 180, 180))
            elif any(k in tail for k in ("_planks", "_log", "_wood", "_slab", "_stairs", "_fence", "_door", "_trapdoor", "_sign")):
                rgb = next((c for wn, c in _WOOD_RGB.items() if wn in tail), (144, 118, 78))
            elif "_leaves" in tail:
                rgb = (74, 138, 52)
            elif "deepslate" in tail:
                rgb = (76, 78, 84)
            elif "blackstone" in tail:
                rgb = (48, 46, 54)
            elif "stone" in tail or "cobble" in tail:
                rgb = (124, 124, 126)
            elif "waterlogged" in tail:
                rgb = (56, 112, 188)
            else:
                rgb = (132, 134, 130)
        b_l = biome_id.lower()
        if bid in _GRASS_TINT_IDS:
            if "cherry_grove" in b_l: rgb = (168, 186, 104)
            elif "badlands" in b_l: rgb = (144, 129, 77)
            elif "desert" in b_l or "savanna" in b_l: rgb = (168, 166, 78)
            elif "swamp" in b_l: rgb = (98, 114, 62)
            elif "snowy" in b_l or "taiga" in b_l or "grove" in b_l: rgb = (104, 148, 114)
            elif "jungle" in b_l: rgb = (92, 178, 66)
        elif bid in _FOLIAGE_TINT_IDS:
            if "swamp" in b_l: rgb = (84, 106, 52)
            elif "badlands" in b_l: rgb = (128, 118, 68)
            elif "desert" in b_l or "savanna" in b_l: rgb = (144, 146, 56)
            elif "jungle" in b_l: rgb = (56, 154, 42)
        res = (3, rgb[0], rgb[1], rgb[2])
    if len(_BLOCK_RGB_CACHE) < 4096:
        _BLOCK_RGB_CACHE[key] = res
    return res

_NBT_FIXED = {1: 1, 2: 2, 3: 4, 4: 8, 5: 4, 6: 8}

def _nbt_skip(tag_id, buf, pos):
    if tag_id in _NBT_FIXED:
        return pos + _NBT_FIXED[tag_id]
    if tag_id == 7:
        return pos + 4 + struct.unpack_from(">i", buf, pos)[0]
    if tag_id == 8:
        return pos + 2 + struct.unpack_from(">H", buf, pos)[0]
    if tag_id == 9:
        et = buf[pos]
        cnt = struct.unpack_from(">i", buf, pos + 1)[0]
        pos += 5
        if et in _NBT_FIXED:
            return pos + cnt * _NBT_FIXED[et]
        for _ in range(cnt):
            pos = _nbt_skip(et, buf, pos)
        return pos
    if tag_id == 10:
        while True:
            tid = buf[pos]; pos += 1
            if tid == 0:
                return pos
            nlen = struct.unpack_from(">H", buf, pos)[0]
            pos = _nbt_skip(tid, buf, pos + 2 + nlen)
    if tag_id == 11:
        return pos + 4 + struct.unpack_from(">i", buf, pos)[0] * 4
    if tag_id == 12:
        return pos + 4 + struct.unpack_from(">i", buf, pos)[0] * 8
    return pos

def _nbt_read_str(buf, pos):
    nlen = struct.unpack_from(">H", buf, pos)[0]
    return buf[pos + 2 : pos + 2 + nlen].decode("utf-8", "replace"), pos + 2 + nlen

def _nbt_parse_pal_entry(buf, pos):
    name = None
    while True:
        tid = buf[pos]; pos += 1
        if tid == 0:
            return name if name is not None else "__unknown__", pos
        key, pos = _nbt_read_str(buf, pos)
        if tid == 8 and key in ("id", "Name", "name", "Id", ""):
            name, pos = _nbt_read_str(buf, pos)
        else:
            pos = _nbt_skip(tid, buf, pos)

def _nbt_parse_section(buf, pos):
    sec_y = None
    pal, bdata = None, None
    biomes = None
    while True:
        tid = buf[pos]; pos += 1
        if tid == 0:
            return sec_y, pal, bdata, biomes, pos
        key, pos = _nbt_read_str(buf, pos)
        if key in ("Y", "y") and tid == 1:
            sec_y = struct.unpack_from(">b", buf, pos)[0]
            pos += 1
        elif key in ("Y", "y") and tid == 2:
            sec_y = struct.unpack_from(">h", buf, pos)[0]
            pos += 2
        elif key in ("Y", "y") and tid == 3:
            sec_y = struct.unpack_from(">i", buf, pos)[0]
            pos += 4
        elif key in ("Y", "y") and tid == 4:
            sec_y = struct.unpack_from(">q", buf, pos)[0]
            pos += 8
        elif key in ("block_states", "BlockStates") and tid == 10:
            while True:
                stid = buf[pos]; pos += 1
                if stid == 0: break
                skey, pos = _nbt_read_str(buf, pos)
                if skey in ("palette", "Palette") and stid == 9:
                    et = buf[pos]; cnt = struct.unpack_from(">i", buf, pos + 1)[0]; pos += 5
                    if et == 10 and cnt > 0:
                        pal = []
                        for _ in range(cnt):
                            nm, pos = _nbt_parse_pal_entry(buf, pos)
                            pal.append(nm)
                    elif et == 8 and cnt > 0:
                        pal = []
                        for _ in range(cnt):
                            nm, pos = _nbt_read_str(buf, pos)
                            pal.append(nm or "minecraft:air")
                    else:
                        for _ in range(max(0, cnt)): pos = _nbt_skip(et, buf, pos)
                elif skey in ("data", "Data") and stid == 12:
                    cnt = struct.unpack_from(">i", buf, pos)[0]; pos += 4
                    bdata = struct.unpack_from(f">{cnt}Q", buf, pos) if cnt > 0 else ()
                    pos += max(0, cnt) * 8
                else:
                    pos = _nbt_skip(stid, buf, pos)
        elif key == "biomes" and tid == 10:
            while True:
                btid = buf[pos]; pos += 1
                if btid == 0: break
                bkey, pos = _nbt_read_str(buf, pos)
                if bkey in ("palette", "Palette") and btid == 9:
                    et = buf[pos]; cnt = struct.unpack_from(">i", buf, pos + 1)[0]; pos += 5
                    if et == 8 and cnt > 0:
                        biomes = []
                        for _ in range(cnt):
                            bs, pos = _nbt_read_str(buf, pos)
                            biomes.append(bs)
                    elif et == 10 and cnt > 0:
                        biomes = []
                        for _ in range(cnt):
                            nm, pos = _nbt_parse_pal_entry(buf, pos)
                            biomes.append(nm)
                    else:
                        for _ in range(max(0, cnt)): pos = _nbt_skip(et, buf, pos)
                else:
                    pos = _nbt_skip(btid, buf, pos)
        else:
            pos = _nbt_skip(tid, buf, pos)

def _nbt_extract_sections_from_compound(buf, pos):
    y_pos = None
    sections = []
    hm_ws = None
    while pos < len(buf):
        tid = buf[pos]; pos += 1
        if tid == 0: break
        key, pos = _nbt_read_str(buf, pos)
        if key == "yPos" and tid == 3:
            y_pos = struct.unpack_from(">i", buf, pos)[0]; pos += 4
        elif key == "Heightmaps" and tid == 10:
            while True:
                htid = buf[pos]; pos += 1
                if htid == 0: break
                hkey, pos = _nbt_read_str(buf, pos)
                if hkey == "WORLD_SURFACE" and htid == 12:
                    cnt = struct.unpack_from(">i", buf, pos)[0]; pos += 4
                    hm_ws = struct.unpack_from(f">{cnt}Q", buf, pos) if cnt > 0 else None
                    pos += max(0, cnt) * 8
                else:
                    pos = _nbt_skip(htid, buf, pos)
        elif key in ("sections", "Sections") and tid == 9:
            et = buf[pos]; cnt = struct.unpack_from(">i", buf, pos + 1)[0]; pos += 5
            if et == 10 and cnt > 0:
                for _ in range(cnt):
                    sy, pal, bdata, biomes, pos = _nbt_parse_section(buf, pos)
                    if sy is not None and pal:
                        sections.append((sy, pal, bdata, biomes[0] if biomes else ""))
            elif cnt > 0:
                for _ in range(cnt): pos = _nbt_skip(et, buf, pos)
        elif key == "Level" and tid == 10 and not sections:
            ly, lsecs, lhm, pos = _nbt_extract_sections_from_compound(buf, pos)
            if lsecs:
                if y_pos is None: y_pos = ly
                if hm_ws is None: hm_ws = lhm
                sections = lsecs
        else:
            pos = _nbt_skip(tid, buf, pos)
    return y_pos, sections, hm_ws, pos

def _nbt_parse_chunk_for_map(raw_bytes):
    if len(raw_bytes) < 4 or raw_bytes[0] != 10:
        return 0, [], None
    pos = 3 + struct.unpack_from(">H", raw_bytes, 1)[0]
    y_pos, sections, hm_ws, _ = _nbt_extract_sections_from_compound(raw_bytes, pos)
    if not sections and nbtlib is not None:
        return _nbtlib_parse_chunk_for_map(raw_bytes)
    if y_pos is None:
        y_pos = min((s[0] for s in sections), default=-4)
    return y_pos, sections, hm_ws

def _nbtlib_unwrap_root(nbt):
    if not isinstance(nbt, dict):
        return None
    r_attr = getattr(nbt, "root", None)
    cands = []
    if isinstance(r_attr, dict) and r_attr is not nbt:
        cands.append(r_attr)
    if "" in nbt and isinstance(nbt[""], dict):
        cands.append(nbt[""])
    cands.append(nbt)
    for cand in cands:
        if isinstance(cand, dict) and any(k in cand for k in ("sections", "Sections", "DataVersion", "xPos", "Status", "Level")):
            if "Level" in cand and isinstance(cand.get("Level"), dict) and "sections" not in cand and "Sections" not in cand:
                return cand["Level"]
            return cand
    for cand in cands:
        if isinstance(cand, dict) and len(cand) > 0:
            return cand
    return nbt

def _extract_pal_entry_name(p):
    if isinstance(p, str):
        s = str(p).strip()
        return s if s else "minecraft:air"
    if isinstance(p, dict):
        for k in ("id", "Name", "name", "Id", ""):
            if k in p and isinstance(p[k], str):
                s = str(p[k]).strip()
                return s if s else "minecraft:air"
        for v in p.values():
            if isinstance(v, dict):
                for k in ("id", "Name", "name", "Id"):
                    if k in v and isinstance(v[k], str):
                        s = str(v[k]).strip()
                        return s if s else "minecraft:air"
    return "__unknown__"

def _nbtlib_parse_chunk_for_map(raw_bytes):
    if nbtlib is None:
        return 0, [], None
    nbt = nbtlib.File.parse(io.BytesIO(raw_bytes))
    root = _nbtlib_unwrap_root(nbt)
    if not isinstance(root, dict):
        return 0, [], None
    y_pos = int(root["yPos"]) if "yPos" in root else None
    hm_ws = None
    hm_node = root.get("Heightmaps")
    if isinstance(hm_node, dict) and "WORLD_SURFACE" in hm_node:
        hm_ws = [int(v) & 0xFFFFFFFFFFFFFFFF for v in hm_node["WORLD_SURFACE"]]
    sections = []
    sec_list = root["sections"] if "sections" in root else (root["Sections"] if "Sections" in root else [])
    for sec in sec_list:
        if not isinstance(sec, dict):
            continue
        sy_raw = sec["Y"] if "Y" in sec else (sec["y"] if "y" in sec else None)
        if sy_raw is None:
            continue
        sy = int(sy_raw)
        pal = None
        bdata = None
        bs = sec["block_states"] if "block_states" in sec else (sec["BlockStates"] if "BlockStates" in sec else None)
        if isinstance(bs, dict):
            raw_pal = bs["palette"] if "palette" in bs else (bs["Palette"] if "Palette" in bs else [])
            if len(raw_pal) > 0:
                pal = [_extract_pal_entry_name(p) for p in raw_pal]
            raw_data = bs["data"] if "data" in bs else (bs["Data"] if "Data" in bs else None)
            if raw_data is not None and len(raw_data) > 0:
                bdata = tuple(int(v) & 0xFFFFFFFFFFFFFFFF for v in raw_data)
        elif "Palette" in sec:
            raw_pal = sec["Palette"] or []
            if len(raw_pal) > 0:
                pal = [_extract_pal_entry_name(p) for p in raw_pal]
            raw_data = sec.get("BlockStates")
            if raw_data is not None and len(raw_data) > 0:
                bdata = tuple(int(v) & 0xFFFFFFFFFFFFFFFF for v in raw_data)
        if not pal:
            continue
        biome_id = ""
        biomes = sec.get("biomes")
        if isinstance(biomes, dict) and "palette" in biomes and len(biomes["palette"]) > 0:
            biome_id = _extract_pal_entry_name(biomes["palette"][0])
        sections.append((sy, pal, bdata, biome_id))
    if y_pos is None:
        y_pos = min((s[0] for s in sections), default=-4)
    return y_pos, sections, hm_ws

def _diag_chunk_failure(raw_bytes, fast_err, lib_err, ctype):
    parts = [f"ctype={ctype}", f"bytes={len(raw_bytes)}", f"head={raw_bytes[:6].hex()}"]
    if fast_err:
        parts.append(f"fast={fast_err}")
    if lib_err:
        parts.append(f"nbtlib={lib_err}")
    if nbtlib is not None and len(raw_bytes) >= 3:
        try:
            nbt = nbtlib.File.parse(io.BytesIO(raw_bytes))
            root = _nbtlib_unwrap_root(nbt)
            if isinstance(root, dict):
                ks = [str(k) for k in list(root.keys())[:10]]
                st = str(root.get("Status", "?"))
                dv = str(root.get("DataVersion", "?"))
                secs = root["sections"] if "sections" in root else (root["Sections"] if "Sections" in root else [])
                parts.append(f"dv={dv} st={st} keys={ks} nsec={len(secs)}")
                if len(secs) > 0 and isinstance(secs[min(4, len(secs)-1)], dict):
                    s4 = secs[min(4, len(secs)-1)]
                    sks = [str(k) for k in list(s4.keys())[:8]]
                    parts.append(f"secKeys={sks}")
                    bs4 = s4.get("block_states")
                    parts.append(f"bsType={type(bs4).__name__}")
                    if isinstance(bs4, dict):
                        parts.append(f"bsKeys={[str(k) for k in list(bs4.keys())[:6]]}")
                        p4 = bs4.get("palette") if "palette" in bs4 else bs4.get("Palette")
                        if p4 is not None and len(p4) > 0:
                            parts.append(f"pal0={repr(p4[0])[:64]}")
                    elif bs4 is not None:
                        parts.append(f"bsRepr={repr(bs4)[:64]}")
        except Exception as exc:
            parts.append(f"inspectErr={type(exc).__name__}:{exc}")
    return " | ".join(parts)

def _extract_chunk_surface(raw_bytes, is_nether=False):
    fast_err = ""
    lib_err = ""
    sections = []
    y_pos = 0
    hm_ws = None
    try:
        y_pos, sections, hm_ws = _nbt_parse_chunk_for_map(raw_bytes)
    except Exception as exc:
        fast_err = f"{type(exc).__name__}:{exc}"
    if not sections and nbtlib is not None:
        try:
            y_pos, sections, hm_ws = _nbtlib_parse_chunk_for_map(raw_bytes)
        except Exception as exc:
            lib_err = f"{type(exc).__name__}:{exc}"
    if not sections:
        if fast_err or lib_err:
            raise RuntimeError(f"fast={fast_err or 'empty'} nbtlib={lib_err or 'empty'}")
        return None
    sec_map = {}
    max_sy = -999
    min_sy = 999
    for sy, pal, bdata, biome_id in sections:
        if all(b in _AIR_IDS or b == "__unknown__" for b in pal):
            continue
        pal_info = [_mc_block_info(b, biome_id) for b in pal]
        bits = max(4, (len(pal) - 1).bit_length()) if len(pal) > 1 and bdata else 0
        per_long = (64 // bits) if bits else 0
        mask = ((1 << bits) - 1) if bits else 0
        sec_map[sy] = (pal_info, bdata, bits, per_long, mask)
        if sy > max_sy: max_sy = sy
        if sy < min_sy: min_sy = sy
    if not sec_map:
        has_unknown = any("__unknown__" in pal for _, pal, _, _ in sections)
        return None if has_unknown else "air_only"

    sorted_sys = sorted(sec_map.keys(), reverse=True)
    rgbs = [(0, 0, 0)] * 256
    ys = [-999] * 256
    wdepth = [0] * 256
    done = [False] * 256

    if is_nether:
        # Ignore Nether bedrock roof & 1-block ceiling pockets; require >=2 consecutive cavern air blocks before landing on floor
        air_streak = [0] * 256
        seen_cavern = [False] * 256
        rem = 256
        for sy in sorted_sys:
            if sy > 7 or rem <= 0:
                continue
            pal_info, bdata, bits, per_long, mask = sec_map[sy]
            base_y = sy * 16
            if bits == 0:
                info0 = pal_info[0]
                if info0[0] == 0:
                    for c in range(256):
                        if not done[c]:
                            air_streak[c] += 16
                            seen_cavern[c] = True
                    continue
                if sy <= 7:
                    rgb = (info0[1], info0[2], info0[3])
                    top_y = base_y + 15
                    for c in range(256):
                        if not done[c] and seen_cavern[c]:
                            rgbs[c] = rgb; ys[c] = top_y; done[c] = True; rem -= 1
                continue
            for ly in range(15, -1, -1):
                wy = base_y + ly
                if wy >= 122: continue
                row_off = ly << 8
                for c in range(256):
                    if done[c]: continue
                    idx = row_off | c
                    pidx = (bdata[idx // per_long] >> ((idx % per_long) * bits)) & mask
                    info = pal_info[pidx] if pidx < len(pal_info) else pal_info[0]
                    kind = info[0]
                    if kind == 0:
                        air_streak[c] += 1
                        if air_streak[c] >= 2:
                            seen_cavern[c] = True
                        continue
                    air_streak[c] = 0
                    if not seen_cavern[c] and wy >= 88:
                        continue
                    if kind == 1:
                        wdepth[c] += 1
                        if ys[c] == -999:
                            ys[c] = wy; rgbs[c] = (info[1], info[2], info[3])
                    else:
                        if wdepth[c] == 0:
                            ys[c] = wy; rgbs[c] = (info[1], info[2], info[3])
                        done[c] = True; rem -= 1
                if rem <= 0: break
        return rgbs, ys, wdepth

    # Overworld / End: Fast path with WORLD_SURFACE hint + top-down fallback
    ws_heights = None
    if hm_ws:
        min_block_y = y_pos * 16
        ws_heights = []
        for lval in hm_ws:
            for j in range(7):
                if len(ws_heights) >= 256: break
                ws_heights.append(min_block_y + ((lval >> (j * 9)) & 0x1FF) - 1)
            if len(ws_heights) >= 256: break

    rem = 256
    if ws_heights and len(ws_heights) == 256:
        for c in range(256):
            hy = ws_heights[c]
            while hy >= min_sy * 16:
                sy = hy >> 4
                sec = sec_map.get(sy)
                if sec is None:
                    hy = (sy * 16) - 1
                    continue
                pal_info, bdata, bits, per_long, mask = sec
                if bits == 0:
                    info = pal_info[0]
                else:
                    idx = ((hy & 15) << 8) | c
                    w_i = idx // per_long
                    pidx = (bdata[w_i] >> ((idx % per_long) * bits)) & mask if w_i < len(bdata) else 0
                    info = pal_info[pidx] if pidx < len(pal_info) else pal_info[0]
                kind = info[0]
                if kind == 0:
                    hy -= 1
                    continue
                if kind == 1:
                    if wdepth[c] == 0:
                        ys[c] = hy; rgbs[c] = (info[1], info[2], info[3])
                    wdepth[c] += 1
                    hy -= 1
                    if wdepth[c] >= 18:
                        done[c] = True; rem -= 1
                        break
                    continue
                if wdepth[c] == 0:
                    ys[c] = hy; rgbs[c] = (info[1], info[2], info[3])
                done[c] = True; rem -= 1
                break

    if rem > 0:
        for sy in sorted_sys:
            if rem <= 0: break
            pal_info, bdata, bits, per_long, mask = sec_map[sy]
            base_y = sy * 16
            if bits == 0:
                info0 = pal_info[0]
                if info0[0] == 1:
                    for c in range(256):
                        if not done[c]:
                            if wdepth[c] == 0:
                                ys[c] = base_y + 15; rgbs[c] = (info0[1], info0[2], info0[3])
                            wdepth[c] += 16
                    continue
                rgb = (info0[1], info0[2], info0[3])
                for c in range(256):
                    if not done[c]:
                        if wdepth[c] == 0:
                            ys[c] = base_y + 15; rgbs[c] = rgb
                        done[c] = True; rem -= 1
                continue
            for ly in range(15, -1, -1):
                wy = base_y + ly
                row_off = ly << 8
                for c in range(256):
                    if done[c]: continue
                    idx = row_off | c
                    w_i = idx // per_long
                    pidx = (bdata[w_i] >> ((idx % per_long) * bits)) & mask if w_i < len(bdata) else 0
                    info = pal_info[pidx] if pidx < len(pal_info) else pal_info[0]
                    kind = info[0]
                    if kind == 0: continue
                    if kind == 1:
                        if wdepth[c] == 0:
                            ys[c] = wy; rgbs[c] = (info[1], info[2], info[3])
                        wdepth[c] += 1
                        if wdepth[c] >= 18:
                            done[c] = True; rem -= 1
                    else:
                        if wdepth[c] == 0:
                            ys[c] = wy; rgbs[c] = (info[1], info[2], info[3])
                        done[c] = True; rem -= 1
                if rem <= 0: break

    return rgbs, ys, wdepth

def _decompress_lz4_java(comp):
    try:
        import lz4.block as _lz4b
    except ImportError:
        subprocess.run([sys.executable, "-m", "pip", "install", "-q", "lz4"], check=False)
        import lz4.block as _lz4b
    if not comp.startswith(b"LZ4Block"):
        return _lz4b.decompress(comp)
    out = bytearray()
    pos = 0
    n = len(comp)
    while pos + 21 <= n and comp[pos : pos + 8] == b"LZ4Block":
        token = comp[pos + 8]
        c_len, u_len, _chk = struct.unpack_from("<III", comp, pos + 9)
        pos += 21
        if pos + c_len > n:
            break
        payload = comp[pos : pos + c_len]
        pos += c_len
        if u_len == 0:
            continue
        method = token & 0xF0
        if method == 0x10:
            out.extend(payload)
        elif method == 0x20:
            out.extend(_lz4b.decompress(payload, uncompressed_size=u_len))
        else:
            raise ValueError(f"Unsupported LZ4 method 0x{method:02x}")
    return bytes(out)

def _decompress_mca_chunk(ctype, comp, rdir=None, rx=None, rz=None, cidx=0):
    if (ctype & 0x80) and rdir and rx is not None and rz is not None:
        cx_w = (rx * 32) + (cidx & 31)
        cz_w = (rz * 32) + (cidx >> 5)
        mcc_path = os.path.join(rdir, f"c.{cx_w}.{cz_w}.mcc")
        if not os.path.isfile(mcc_path):
            return None
        with open(mcc_path, "rb") as mf:
            comp = mf.read()
        ctype = ctype & 0x7F
    if ctype == 2:
        return zlib.decompress(comp)
    if ctype == 1:
        return gzip.decompress(comp)
    if ctype == 3:
        return comp
    if ctype == 4:
        return _decompress_lz4_java(comp)
    return None

def _find_region_dir(lvl, dim_clean, world_base=None):
    base = world_base or f"{WORK_DIR}/{lvl}"
    cands = {
        "overworld": (f"{base}/dimensions/minecraft/overworld/region", f"{base}/region"),
        "the_nether": (f"{base}/dimensions/minecraft/the_nether/region", f"{base}/DIM-1/region"),
        "the_end": (f"{base}/dimensions/minecraft/the_end/region", f"{base}/DIM1/region"),
    }.get(dim_clean, ())
    for d in cands:
        try:
            if os.path.isdir(d) and any(fn.endswith(".mca") and os.path.getsize(f"{d}/{fn}") > 0 for fn in os.listdir(d)):
                return d
        except Exception:
            pass
    for d in cands:
        if os.path.isdir(d):
            return d
    return ""

def _render_region_tiles(lvl, dim_clean, rx, rz, world_base=None, cache_key="live"):
    from PIL import Image
    rdir = _find_region_dir(lvl, dim_clean, world_base=world_base)
    if not rdir:
        raise FileNotFoundError(f"Region directory missing for {dim_clean}.")
    mca_path = f"{rdir}/r.{rx}.{rz}.mca"
    if not os.path.isfile(mca_path) or os.path.getsize(mca_path) < 8192:
        raise FileNotFoundError(f"Region r.{rx}.{rz}.mca not found or empty.")
    tile_dir = f"{MAP_TILE_CACHE}/v2/{cache_key}/{lvl}/{dim_clean}"
    os.makedirs(tile_dir, exist_ok=True)
    tile_path = f"{tile_dir}/r.{rx}.{rz}.png"
    height_path = f"{tile_dir}/r.{rx}.{rz}.height.png"
    mca_mtime = os.path.getmtime(mca_path)

    with _MAP_TILE_LOCKS[(cache_key, lvl, dim_clean, rx, rz)]:
        if (
            os.path.isfile(tile_path)
            and os.path.isfile(height_path)
            and os.path.getsize(tile_path) >= 120
            and os.path.getsize(height_path) >= 120
            and os.path.getmtime(tile_path) >= mca_mtime - 0.01
            and os.path.getmtime(height_path) >= mca_mtime - 0.01
        ):
            with open(tile_path, "rb") as tf, open(height_path, "rb") as hf:
                return tf.read(), hf.read()

        with open(mca_path, "rb") as mf:
            reg_bytes = mf.read()
        if len(reg_bytes) < 8192:
            raise FileNotFoundError(f"Region r.{rx}.{rz}.mca has truncated header.")

        y_grid = [-999] * (512 * 512)
        wd_grid = [0] * (512 * 512)
        rgb_grid = [None] * (512 * 512)
        is_nether = (dim_clean == "the_nether")
        chunks_present = 0
        chunks_parsed = 0
        chunks_air_only = 0
        chunks_failed = 0
        first_err = ""
        sample_raw = None
        sample_ctype = None
        sample_size = -1

        for cidx in range(1024):
            off_val = struct.unpack_from(">I", reg_bytes, cidx * 4)[0]
            sec_off = off_val >> 8
            sec_cnt = off_val & 0xFF
            if sec_off < 2 or sec_cnt == 0:
                continue
            chunks_present += 1
            bpos = sec_off * 4096
            if bpos + 5 > len(reg_bytes):
                continue
            clen, ctype = struct.unpack_from(">IB", reg_bytes, bpos)
            cend = bpos + 4 + clen
            if clen <= 1 or cend > len(reg_bytes):
                continue
            comp = reg_bytes[bpos + 5 : cend]
            raw_nbt = None
            try:
                raw_nbt = _decompress_mca_chunk(ctype, comp, rdir=rdir, rx=rx, rz=rz, cidx=cidx)
                if raw_nbt is None:
                    chunks_failed += 1
                    if not first_err: first_err = f"Unsupported compression type {ctype}"
                    continue
                surf = _extract_chunk_surface(raw_nbt, is_nether=is_nether)
            except Exception as exc:
                chunks_failed += 1
                if not first_err: first_err = f"{type(exc).__name__}: {exc}"
                if raw_nbt is not None and (sample_raw is None or len(comp) > sample_size):
                    sample_raw, sample_ctype, sample_size = raw_nbt, ctype, len(comp)
                continue
            if surf == "air_only":
                chunks_air_only += 1
                if sample_raw is None:
                    sample_raw, sample_ctype, sample_size = raw_nbt, ctype, len(comp)
                continue
            if surf is None:
                chunks_failed += 1
                if sample_raw is None or len(comp) > sample_size:
                    sample_raw, sample_ctype, sample_size = raw_nbt, ctype, len(comp)
                continue
            c_rgbs, c_ys, c_wds = surf
            cx_base = (cidx & 31) << 4
            cz_base = (cidx >> 5) << 4
            chunk_hits = 0
            for lz in range(16):
                gz = cz_base + lz
                g_row = (gz << 9) + cx_base
                c_row = lz << 4
                for lx in range(16):
                    ci = c_row + lx
                    gi = g_row + lx
                    if c_ys[ci] != -999:
                        rgb_grid[gi] = c_rgbs[ci]
                        y_grid[gi] = c_ys[ci]
                        wd_grid[gi] = c_wds[ci]
                        chunk_hits += 1
            if chunk_hits > 0:
                chunks_parsed += 1

        if chunks_present == 0:
            raise FileNotFoundError(f"No chunks saved yet in r.{rx}.{rz}.mca (try Flush Blocks).")
        if chunks_parsed == 0:
            if chunks_air_only > 0 and chunks_failed == 0 and not first_err:
                pass
            else:
                diag = _diag_chunk_failure(sample_raw, first_err, "", sample_ctype) if sample_raw else (first_err or "unreadable")
                raise RuntimeError(f"Decoded 0/{chunks_present} chunks [v8] in r.{rx}.{rz}.mca ({diag}).")

        rgba = bytearray(512 * 512 * 4)
        hrgba = bytearray(512 * 512 * 4)
        for pz in range(512):
            row_start = pz << 9
            n_start = (pz - 1) << 9 if pz > 0 else row_start
            for px in range(512):
                gi = row_start + px
                base_rgb = rgb_grid[gi]
                if base_rgb is None:
                    continue
                yc = y_grid[gi]
                yn = y_grid[n_start + px] if pz > 0 else yc
                yw = y_grid[gi - 1] if px > 0 else yc
                if yn == -999: yn = yc
                if yw == -999: yw = yc
                wd = wd_grid[gi]
                if wd > 0:
                    d_fac = max(0.56, 1.04 - min(wd, 18) * 0.028)
                    r = min(255, int(base_rgb[0] * d_fac))
                    g = min(255, int(base_rgb[1] * d_fac))
                    b = min(255, int(base_rgb[2] * d_fac))
                else:
                    dh = max(-4.5, min(4.5, (yc - yn) * 0.72 + (yc - yw) * 0.28))
                    shade = 1.0 + dh * 0.055
                    r = max(0, min(255, int(base_rgb[0] * shade)))
                    g = max(0, min(255, int(base_rgb[1] * shade)))
                    b = max(0, min(255, int(base_rgb[2] * shade)))
                p4 = gi << 2
                rgba[p4] = r; rgba[p4 + 1] = g; rgba[p4 + 2] = b; rgba[p4 + 3] = 255
                yv = max(0, min(65535, int(yc) + 128))
                hrgba[p4] = (yv >> 8) & 0xFF
                hrgba[p4 + 1] = yv & 0xFF
                hrgba[p4 + 2] = max(0, min(255, int(wd)))
                hrgba[p4 + 3] = 255

        out_buf = io.BytesIO()
        Image.frombytes("RGBA", (512, 512), bytes(rgba)).save(out_buf, format="PNG", compress_level=3)
        png_bytes = out_buf.getvalue()
        h_buf = io.BytesIO()
        Image.frombytes("RGBA", (512, 512), bytes(hrgba)).save(h_buf, format="PNG", compress_level=3)
        h_bytes = h_buf.getvalue()
        tmp_tp = f"{tile_path}.{threading.get_ident()}.tmp"
        with open(tmp_tp, "wb") as wf: wf.write(png_bytes)
        os.replace(tmp_tp, tile_path)
        tmp_hp = f"{height_path}.{threading.get_ident()}.tmp"
        with open(tmp_hp, "wb") as wf: wf.write(h_bytes)
        os.replace(tmp_hp, height_path)
        return png_bytes, h_bytes

def _render_region_tile_png(lvl, dim_clean, rx, rz, world_base=None, cache_key="live"):
    try:
        c_bytes, _ = _render_region_tiles(lvl, dim_clean, rx, rz, world_base=world_base, cache_key=cache_key)
        return c_bytes
    except Exception:
        return None

_ATLAS_LOCK = threading.Lock()
_MESH_PATCH_LOCKS = collections.defaultdict(threading.Lock)

# Canonical 512-slot (16x32 grid of 16x16 textures = 256x512) Minecraft block atlas
# Each entry: (slot_idx, candidate_png_names, tint_rgb_or_None, fallback_rgb)
_ATLAS_SLOT_DEFS = (
    (0, ("white_concrete.png", "quartz_block_top.png"), None, (240, 240, 240)),
    (1, ("grass_block_top.png",), (114, 178, 78), (114, 178, 78)),
    (2, ("grass_block_side.png",), None, (124, 108, 72)),
    (3, ("dirt.png",), None, (134, 96, 67)),
    (4, ("coarse_dirt.png",), None, (119, 85, 59)),
    (5, ("dirt_path_top.png", "grass_path_top.png"), None, (148, 122, 76)),
    (6, ("dirt_path_side.png", "grass_path_side.png"), None, (140, 104, 70)),
    (7, ("farmland_moist.png", "farmland.png"), None, (92, 58, 34)),
    (8, ("podzol_top.png",), None, (106, 77, 42)),
    (9, ("mycelium_top.png",), None, (112, 98, 114)),
    (10, ("mud.png", "packed_mud.png"), None, (60, 57, 62)),
    (11, ("stone.png",), None, (126, 126, 128)),
    (12, ("cobblestone.png",), None, (112, 112, 114)),
    (13, ("mossy_cobblestone.png",), None, (94, 114, 88)),
    (14, ("stone_bricks.png",), None, (122, 122, 124)),
    (15, ("deepslate.png",), None, (76, 78, 84)),
    (16, ("cobbled_deepslate.png",), None, (72, 74, 80)),
    (17, ("tuff.png",), None, (108, 109, 102)),
    (18, ("granite.png",), None, (154, 106, 88)),
    (19, ("diorite.png",), None, (190, 190, 192)),
    (20, ("andesite.png",), None, (136, 136, 138)),
    (21, ("calcite.png",), None, (222, 224, 218)),
    (22, ("dripstone_block.png",), None, (134, 107, 92)),
    (23, ("sand.png",), None, (222, 212, 160)),
    (24, ("red_sand.png",), None, (192, 104, 38)),
    (25, ("sandstone_top.png",), None, (218, 206, 158)),
    (26, ("sandstone.png",), None, (212, 200, 150)),
    (27, ("gravel.png",), None, (132, 128, 126)),
    (28, ("clay.png",), None, (162, 168, 182)),
    (29, ("snow.png",), None, (242, 248, 254)),
    (30, ("ice.png",), None, (154, 194, 252)),
    (31, ("packed_ice.png",), None, (142, 182, 246)),
    (32, ("water_still.png",), (54, 126, 218), (54, 126, 218)),
    (33, ("lava_still.png",), None, (238, 102, 28)),
    (34, ("obsidian.png",), None, (24, 18, 36)),
    (35, ("bedrock.png",), None, (66, 66, 68)),
    (36, ("oak_log.png",), None, (108, 84, 52)),
    (37, ("oak_log_top.png",), None, (156, 126, 78)),
    (38, ("oak_planks.png",), None, (162, 130, 78)),
    (39, ("birch_log.png",), None, (224, 222, 216)),
    (40, ("birch_log_top.png",), None, (208, 194, 146)),
    (41, ("birch_planks.png",), None, (192, 175, 121)),
    (42, ("spruce_log.png",), None, (68, 48, 28)),
    (43, ("spruce_log_top.png",), None, (118, 86, 52)),
    (44, ("spruce_planks.png",), None, (114, 84, 48)),
    (45, ("dark_oak_log.png",), None, (54, 42, 26)),
    (46, ("dark_oak_planks.png",), None, (66, 43, 20)),
    (47, ("jungle_log.png",), None, (94, 74, 38)),
    (48, ("jungle_planks.png",), None, (160, 115, 80)),
    (49, ("acacia_log.png",), None, (104, 98, 92)),
    (50, ("acacia_planks.png",), None, (168, 90, 50)),
    (51, ("cherry_log.png",), None, (54, 36, 42)),
    (52, ("cherry_planks.png",), None, (226, 178, 172)),
    (53, ("mangrove_log.png",), None, (86, 66, 52)),
    (54, ("mangrove_planks.png",), None, (117, 54, 48)),
    (55, ("bamboo_planks.png", "birch_planks.png"), None, (193, 173, 80)),
    (56, ("pale_oak_log.png", "birch_log.png"), None, (86, 84, 82)),
    (57, ("pale_oak_planks.png", "birch_planks.png"), None, (227, 217, 212)),
    (58, ("oak_leaves.png",), (94, 162, 62), (74, 138, 52)),
    (59, ("birch_leaves.png",), (126, 170, 84), (108, 152, 76)),
    (60, ("spruce_leaves.png",), (88, 138, 88), (66, 108, 66)),
    (61, ("jungle_leaves.png",), (82, 174, 54), (58, 144, 42)),
    (62, ("acacia_leaves.png",), (114, 158, 66), (86, 134, 48)),
    (63, ("dark_oak_leaves.png",), (76, 134, 52), (54, 104, 40)),
    (64, ("mangrove_leaves.png",), (94, 154, 68), (72, 132, 54)),
    (65, ("cherry_leaves.png",), None, (244, 172, 206)),
    (66, ("azalea_leaves.png", "oak_leaves.png"), None, (88, 136, 56)),
    (67, ("flowering_azalea_leaves.png", "azalea_leaves.png"), None, (122, 134, 92)),
    (68, ("pale_oak_leaves.png", "birch_leaves.png"), None, (146, 154, 144)),
    (69, ("short_grass.png", "grass.png"), (114, 174, 80), (114, 174, 80)),
    (70, ("tall_grass_top.png", "short_grass.png"), (114, 174, 80), (114, 174, 80)),
    (71, ("fern.png",), (104, 162, 72), (104, 162, 72)),
    (72, ("dandelion.png",), None, (238, 212, 54)),
    (73, ("poppy.png",), None, (218, 54, 48)),
    (74, ("azure_bluet.png",), None, (226, 232, 240)),
    (75, ("wildflowers.png", "pink_petals.png", "dandelion.png"), None, (236, 208, 114)),
    (76, ("sugar_cane.png",), (126, 182, 82), (126, 182, 82)),
    (77, ("wheat_stage7.png",), None, (218, 186, 64)),
    (78, ("carrots_stage3.png",), None, (96, 154, 48)),
    (79, ("potatoes_stage3.png",), None, (98, 158, 52)),
    (80, ("moss_block.png",), None, (90, 118, 46)),
    (81, ("lily_pad.png",), (66, 146, 54), (56, 136, 48)),
    (82, ("seagrass.png",), (64, 154, 88), (56, 136, 78)),
    (83, ("kelp.png", "kelp_plant.png"), None, (62, 128, 64)),
    (84, ("bricks.png",), None, (150, 82, 68)),
    (85, ("glass.png",), None, (194, 228, 238)),
    (86, ("crafting_table_top.png",), None, (168, 122, 78)),
    (87, ("crafting_table_front.png",), None, (152, 108, 68)),
    (88, ("furnace_top.png",), None, (118, 118, 120)),
    (89, ("furnace_front.png",), None, (108, 108, 112)),
    (90, ("barrel_top.png", "oak_planks.png"), None, (138, 108, 72)),
    (91, ("barrel_side.png", "oak_planks.png"), None, (126, 98, 64)),
    (92, ("torch.png",), None, (254, 212, 108)),
    (93, ("lantern.png",), None, (248, 196, 98)),
    (94, ("campfire_log.png", "oak_log.png"), None, (238, 142, 48)),
    (95, ("hay_block_top.png",), None, (208, 176, 48)),
    (96, ("hay_block_side.png",), None, (198, 166, 44)),
    (97, ("pumpkin_top.png",), None, (216, 126, 24)),
    (98, ("pumpkin_side.png",), None, (216, 126, 24)),
    (99, ("melon_side.png",), None, (132, 174, 44)),
    (100, ("iron_bars.png",), None, (126, 132, 136)),
    (101, ("oak_door_top.png",), None, (158, 124, 72)),
    (102, ("oak_trapdoor.png",), None, (148, 116, 68)),
    (103, ("bookshelf.png",), None, (148, 112, 76)),
    (104, ("moss_carpet.png", "moss_block.png"), None, (90, 118, 46)),
    (105, ("coal_ore.png",), None, (98, 98, 102)),
    (106, ("iron_ore.png",), None, (142, 128, 120)),
    (107, ("copper_ore.png",), None, (138, 126, 108)),
    (108, ("gold_ore.png",), None, (168, 152, 92)),
    (109, ("diamond_ore.png",), None, (98, 168, 178)),
    (110, ("redstone_ore.png",), None, (154, 92, 92)),
    (111, ("lapis_ore.png",), None, (96, 114, 158)),
    (112, ("emerald_ore.png",), None, (98, 158, 112)),
    (113, ("copper_block.png",), None, (192, 107, 79)),
    (114, ("exposed_copper.png",), None, (154, 124, 96)),
    (115, ("weathered_copper.png",), None, (106, 152, 108)),
    (116, ("oxidized_copper.png",), None, (82, 162, 132)),
    (117, ("sculk.png",), None, (18, 42, 48)),
    (118, ("netherrack.png",), None, (112, 44, 44)),
    (119, ("nether_bricks.png",), None, (56, 28, 34)),
    (120, ("crimson_nylium.png",), None, (156, 34, 46)),
    (121, ("warped_nylium.png",), None, (26, 134, 122)),
    (122, ("soul_sand.png",), None, (82, 64, 52)),
    (123, ("soul_soil.png",), None, (76, 60, 48)),
    (124, ("basalt_side.png",), None, (74, 74, 82)),
    (125, ("blackstone.png",), None, (48, 46, 54)),
    (126, ("glowstone.png",), None, (238, 198, 114)),
    (127, ("shroomlight.png",), None, (242, 148, 78)),
    (128, ("end_stone.png",), None, (220, 217, 158)),
    (129, ("end_stone_bricks.png",), None, (214, 211, 152)),
    (130, ("purpur_block.png",), None, (168, 121, 168)),
    (131, ("terracotta.png",), None, (152, 92, 67)),
    (132, ("white_wool.png",), None, (233, 236, 236)),
    (133, ("red_wool.png",), None, (161, 39, 34)),
    (134, ("blue_wool.png",), None, (53, 57, 157)),
    (135, ("yellow_wool.png",), None, (248, 198, 39)),
    (136, ("brown_wool.png",), None, (114, 71, 40)),
    (137, ("gray_wool.png",), None, (62, 68, 71)),
    (138, ("black_wool.png",), None, (20, 21, 25)),
    (139, ("green_wool.png",), None, (84, 109, 27)),
    (140, ("cyan_wool.png",), None, (21, 137, 145)),
    (141, ("orange_wool.png",), None, (240, 118, 19)),
    (142, ("mud_bricks.png",), None, (136, 103, 79)),
    (143, ("tuff_bricks.png",), None, (98, 102, 94)),
    (144, ("prismarine.png",), None, (98, 162, 146)),
    (145, ("amethyst_block.png",), None, (134, 98, 192)),
    (146, ("cactus_side.png",), None, (86, 136, 52)),
    (147, ("cactus_top.png",), None, (96, 148, 58)),
    (148, ("white_terracotta.png",), None, (209, 177, 161)),
    (149, ("orange_terracotta.png",), None, (161, 83, 37)),
    (150, ("red_terracotta.png",), None, (143, 61, 46)),
    (151, ("yellow_terracotta.png",), None, (186, 133, 36)),
    (152, ("brown_terracotta.png",), None, (77, 50, 35)),
    (153, ("light_gray_terracotta.png",), None, (135, 107, 98)),
    (154, ("cyan_terracotta.png",), None, (86, 91, 91)),
    (155, ("spruce_door_top.png", "oak_door_top.png"), None, (114, 84, 48)),
    (156, ("bush.png", "tall_grass_bottom.png", "short_grass.png"), (108, 168, 76), (108, 168, 76)),
    (157, ("vine.png",), (94, 154, 62), (76, 136, 48)),
    (158, ("magma.png",), None, (162, 74, 34)),
    (159, ("polished_andesite.png",), None, (142, 144, 144)),
    (160, ("smooth_stone.png",), None, (158, 158, 158)),
    (161, ("oak_sapling.png",), None, (108, 156, 62)),
    (162, ("birch_sapling.png",), None, (126, 168, 78)),
    (163, ("stripped_oak_log.png",), None, (176, 144, 90)),
    (164, ("stripped_birch_log.png",), None, (204, 188, 132)),
    (165, ("stripped_spruce_log.png",), None, (118, 90, 56)),
    (166, ("barrel_side.png", "oak_planks.png"), None, (162, 118, 62)),
    (167, ("spruce_trapdoor.png", "spruce_planks.png"), None, (114, 84, 48)),
    (168, ("birch_trapdoor.png", "birch_planks.png"), None, (192, 175, 121)),
    (169, ("pink_petals.png",), None, (244, 178, 212)),
    # === Expanded MCV3 Slots 170..286 ===
    (170, ("deepslate_coal_ore.png", "coal_ore.png"), None, (66, 68, 74)),
    (171, ("deepslate_iron_ore.png", "iron_ore.png"), None, (112, 98, 92)),
    (172, ("deepslate_copper_ore.png", "copper_ore.png"), None, (116, 102, 84)),
    (173, ("deepslate_gold_ore.png", "gold_ore.png"), None, (148, 128, 66)),
    (174, ("deepslate_diamond_ore.png", "diamond_ore.png"), None, (72, 148, 158)),
    (175, ("deepslate_redstone_ore.png", "redstone_ore.png"), None, (132, 62, 62)),
    (176, ("deepslate_lapis_ore.png", "lapis_ore.png"), None, (66, 84, 142)),
    (177, ("deepslate_emerald_ore.png", "emerald_ore.png"), None, (62, 138, 86)),
    (178, ("furnace_side.png",), None, (118, 118, 120)),
    (179, ("crafting_table_side.png",), None, (152, 108, 68)),
    (180, ("smoker_front.png", "furnace_front.png"), None, (98, 94, 88)),
    (181, ("smoker_side.png", "furnace_side.png"), None, (108, 102, 94)),
    (182, ("smoker_top.png", "furnace_top.png"), None, (102, 98, 94)),
    (183, ("blast_furnace_front.png", "furnace_front.png"), None, (86, 88, 92)),
    (184, ("blast_furnace_side.png", "furnace_side.png"), None, (92, 94, 98)),
    (185, ("blast_furnace_top.png", "smooth_stone.png"), None, (112, 114, 118)),
    (186, ("oak_planks.png",), None, (162, 118, 62)),  # chest_top fallback (refined below)
    (187, ("oak_planks.png",), None, (152, 108, 56)),  # chest_side
    (188, ("oak_planks.png",), None, (156, 112, 58)),  # chest_front
    (189, ("obsidian.png",), None, (28, 52, 56)),      # ender_chest_top
    (190, ("obsidian.png",), None, (24, 48, 52)),      # ender_chest_side
    (191, ("obsidian.png",), None, (26, 50, 54)),      # ender_chest_front
    (192, ("oak_planks.png",), None, (156, 110, 58)),  # trapped_chest_front
    (193, ("chiseled_bookshelf_empty.png", "bookshelf.png"), None, (152, 118, 72)),
    (194, ("lectern_top.png", "oak_planks.png"), None, (162, 124, 72)),
    (195, ("loom_front.png", "oak_planks.png"), None, (152, 120, 78)),
    (196, ("smithing_table_top.png", "dark_oak_planks.png"), None, (62, 60, 72)),
    (197, ("smithing_table_side.png", "dark_oak_planks.png"), None, (68, 62, 68)),
    (198, ("cartography_table_top.png", "dark_oak_planks.png"), None, (148, 128, 92)),
    (199, ("fletching_table_top.png", "birch_planks.png"), None, (196, 178, 126)),
    # All wood + iron trapdoors (200..207)
    (200, ("dark_oak_trapdoor.png", "dark_oak_planks.png"), None, (66, 43, 20)),
    (201, ("jungle_trapdoor.png", "jungle_planks.png"), None, (160, 115, 80)),
    (202, ("acacia_trapdoor.png", "acacia_planks.png"), None, (168, 90, 50)),
    (203, ("cherry_trapdoor.png", "cherry_planks.png"), None, (226, 178, 172)),
    (204, ("mangrove_trapdoor.png", "mangrove_planks.png"), None, (117, 54, 48)),
    (205, ("bamboo_trapdoor.png", "bamboo_planks.png"), None, (193, 173, 80)),
    (206, ("pale_oak_trapdoor.png", "pale_oak_planks.png"), None, (227, 217, 212)),
    (207, ("iron_trapdoor.png", "iron_block.png"), None, (212, 214, 218)),
    # All wood + iron door halves (208..227)
    (208, ("oak_door_bottom.png", "oak_planks.png"), None, (162, 130, 78)),
    (209, ("spruce_door_bottom.png", "spruce_planks.png"), None, (114, 84, 48)),
    (210, ("birch_door_top.png", "birch_planks.png"), None, (192, 175, 121)),
    (211, ("birch_door_bottom.png", "birch_planks.png"), None, (192, 175, 121)),
    (212, ("dark_oak_door_top.png", "dark_oak_planks.png"), None, (66, 43, 20)),
    (213, ("dark_oak_door_bottom.png", "dark_oak_planks.png"), None, (66, 43, 20)),
    (214, ("jungle_door_top.png", "jungle_planks.png"), None, (160, 115, 80)),
    (215, ("jungle_door_bottom.png", "jungle_planks.png"), None, (160, 115, 80)),
    (216, ("acacia_door_top.png", "acacia_planks.png"), None, (168, 90, 50)),
    (217, ("acacia_door_bottom.png", "acacia_planks.png"), None, (168, 90, 50)),
    (218, ("cherry_door_top.png", "cherry_planks.png"), None, (226, 178, 172)),
    (219, ("cherry_door_bottom.png", "cherry_planks.png"), None, (226, 178, 172)),
    (220, ("mangrove_door_top.png", "mangrove_planks.png"), None, (117, 54, 48)),
    (221, ("mangrove_door_bottom.png", "mangrove_planks.png"), None, (117, 54, 48)),
    (222, ("bamboo_door_top.png", "bamboo_planks.png"), None, (193, 173, 80)),
    (223, ("bamboo_door_bottom.png", "bamboo_planks.png"), None, (193, 173, 80)),
    (224, ("pale_oak_door_top.png", "pale_oak_planks.png"), None, (227, 217, 212)),
    (225, ("pale_oak_door_bottom.png", "pale_oak_planks.png"), None, (227, 217, 212)),
    (226, ("iron_door_top.png", "iron_block.png"), None, (216, 218, 222)),
    (227, ("iron_door_bottom.png", "iron_block.png"), None, (216, 218, 222)),
    # Canonical 16 wool/dye textures (232..247)
    (232, ("white_wool.png",), None, (233, 236, 236)),
    (233, ("orange_wool.png",), None, (240, 118, 19)),
    (234, ("magenta_wool.png",), None, (189, 68, 179)),
    (235, ("light_blue_wool.png",), None, (58, 175, 217)),
    (236, ("yellow_wool.png",), None, (248, 198, 39)),
    (237, ("lime_wool.png",), None, (112, 185, 25)),
    (238, ("pink_wool.png",), None, (237, 141, 172)),
    (239, ("gray_wool.png",), None, (62, 68, 71)),
    (240, ("light_gray_wool.png",), None, (142, 142, 134)),
    (241, ("cyan_wool.png",), None, (21, 137, 145)),
    (242, ("purple_wool.png",), None, (121, 42, 172)),
    (243, ("blue_wool.png",), None, (53, 57, 157)),
    (244, ("brown_wool.png",), None, (114, 71, 40)),
    (245, ("green_wool.png",), None, (84, 109, 27)),
    (246, ("red_wool.png",), None, (161, 39, 34)),
    (247, ("black_wool.png",), None, (20, 21, 25)),
    # Rails, leaf litter & saplings (248..255)
    (248, ("rail.png",), None, (138, 128, 112)),
    (249, ("powered_rail.png",), None, (212, 174, 72)),
    (250, ("detector_rail.png",), None, (176, 86, 72)),
    (251, ("activator_rail.png",), None, (168, 72, 62)),
    (252, ("leaf_litter.png", "dead_bush.png"), None, (148, 102, 58)),
    (253, ("spruce_sapling.png",), None, (78, 118, 72)),
    (254, ("cherry_sapling.png",), None, (238, 168, 198)),
    (255, ("dark_oak_sapling.png",), None, (108, 134, 62)),
    # Extra flowers, torches, lanterns, workstations, solid base, pillow, latches, metal blocks (256..286)
    (256, ("oxeye_daisy.png",), None, (242, 240, 224)),
    (257, ("cornflower.png",), None, (72, 112, 224)),
    (258, ("lily_of_the_valley.png",), None, (238, 242, 240)),
    (259, ("allium.png",), None, (188, 122, 226)),
    (260, ("red_tulip.png",), None, (224, 58, 52)),
    (261, ("orange_tulip.png",), None, (236, 124, 38)),
    (262, ("white_tulip.png",), None, (242, 242, 244)),
    (263, ("pink_tulip.png",), None, (238, 152, 186)),
    (265, ("soul_torch.png",), None, (96, 232, 240)),
    (266, ("redstone_torch.png",), None, (255, 72, 54)),
    (268, ("soul_lantern.png",), None, (98, 224, 238)),
    (270, ("stonecutter_top.png", "smooth_stone.png"), None, (134, 132, 130)),
    (271, ("stonecutter_side.png", "smooth_stone.png"), None, (124, 122, 120)),
    (272, ("composter_side.png", "spruce_planks.png"), None, (122, 92, 54)),
    (273, ("composter_top.png", "spruce_planks.png"), None, (108, 82, 48)),
    (274, ("grindstone_side.png", "stone.png"), None, (136, 136, 138)),
    (275, (), None, (248, 248, 248)),  # pure solid base for 3D vertex-colored parts (torch/lantern/rail/bed/banner)
    (276, (), None, (244, 246, 246)),  # bed pillow
    (277, (), None, (192, 196, 204)),  # iron chest latch
    (278, (), None, (116, 232, 224)),  # ender chest clasp
    (279, ("cobblestone.png",), None, (112, 112, 116)),  # lever base
    (280, ("oak_planks.png",), None, (132, 98, 56)),     # lever stick
    (282, ("iron_block.png",), None, (220, 222, 226)),
    (283, ("gold_block.png",), None, (246, 208, 62)),
    (284, ("diamond_block.png",), None, (98, 236, 228)),
    (285, ("emerald_block.png",), None, (42, 204, 88)),
    (286, ("lapis_block.png",), None, (30, 68, 148)),
)

def _tint_tile_rgba(tile, rgb):
    tr, tg, tb = rgb
    px = tile.load()
    for yy in range(16):
        for xx in range(16):
            r, g, b, a = px[xx, yy]
            px[xx, yy] = ((r * tr) // 255, (g * tg) // 255, (b * tb) // 255, a)
    return tile

def _proc_fallback_tile(slot, base_rgb):
    from PIL import Image
    br, bg, bb = base_rgb
    img = Image.new("RGBA", (16, 16))
    px = img.load()
    if slot in (275, 276, 277, 278):
        img = Image.new("RGBA", (16, 16), (br, bg, bb, 255))
        return img
    is_foliage = slot in (58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 85)
    is_plant = slot in (69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 82, 83, 92, 93, 156, 157, 161, 162, 169, 252, 253, 254, 255, 256, 257, 258, 259, 260, 261, 262, 263, 265, 266, 268)
    for yy in range(16):
        for xx in range(16):
            h = ((xx * 37 + yy * 73 + slot * 19) ^ (xx * yy)) & 31
            delta = (h - 15) * 2
            if is_plant:
                dx = abs(xx - 7.5)
                if yy < 3 or dx > (2.2 + (15 - yy) * 0.25) or ((xx + yy * 3 + slot) % 5 == 0):
                    px[xx, yy] = (0, 0, 0, 0)
                    continue
            if is_foliage and slot != 85 and ((xx * 13 + yy * 29 + slot) % 7 == 0):
                px[xx, yy] = (0, 0, 0, 0)
                continue
            if slot == 85:
                border = xx in (0, 15) or yy in (0, 15) or (xx == yy and xx in (3, 4, 11))
                px[xx, yy] = (210, 238, 248, 220 if border else 0)
                continue
            if slot == 2:
                cr, cg, cb = (114, 178, 78) if yy < 3 + ((xx * 5) % 3) else (134, 96, 67)
                px[xx, yy] = (max(0, min(255, cr + delta)), max(0, min(255, cg + delta)), max(0, min(255, cb + delta)), 255)
                continue
            alpha = 185 if slot == 32 else 255
            px[xx, yy] = (max(0, min(255, br + delta)), max(0, min(255, bg + delta)), max(0, min(255, bb + delta)), alpha)
    return img

def _build_mc_texture_atlas():
    from PIL import Image
    os.makedirs(MAP_TEX_CACHE, exist_ok=True)
    atlas_path = os.path.join(MAP_TEX_CACHE, "atlas_v2.png")
    if os.path.isfile(atlas_path) and os.path.getsize(atlas_path) >= 4096:
        with open(atlas_path, "rb") as f:
            return f.read()
    with _ATLAS_LOCK:
        if os.path.isfile(atlas_path) and os.path.getsize(atlas_path) >= 4096:
            with open(atlas_path, "rb") as f:
                return f.read()
        atlas = Image.new("RGBA", (256, 512), (0, 0, 0, 0))
        jar_path = os.path.join(MAP_TEX_CACHE, f"client.{threading.get_ident()}.jar")
        zf = None
        jar_names = {}
        try:
            man = requests.get("https://piston-meta.mojang.com/mc/game/version_manifest_v2.json", headers=HEADERS, timeout=10).json()
            vers = man.get("versions", [])
            ver_obj = next((v for v in vers if v.get("id") == "26.3"), None) or next((v for v in vers if v.get("type") == "release"), None)
            if ver_obj and ver_obj.get("url"):
                vmeta = requests.get(ver_obj["url"], headers=HEADERS, timeout=10).json()
                jar_url = vmeta.get("downloads", {}).get("client", {}).get("url", "")
                if jar_url:
                    with requests.get(jar_url, headers=HEADERS, stream=True, timeout=35) as r:
                        r.raise_for_status()
                        with open(jar_path, "wb") as jf:
                            for chunk in r.iter_content(262144):
                                if chunk: jf.write(chunk)
                    zf = zipfile.ZipFile(jar_path, "r")
                    for nm in zf.namelist():
                        if nm.startswith("assets/minecraft/textures/block/") and nm.endswith(".png"):
                            jar_names[nm.rsplit("/", 1)[-1]] = nm
        except Exception:
            zf = None
        try:
            def _read_jar_tile(cands):
                if zf is None: return None
                for cname in cands:
                    zname = jar_names.get(cname)
                    if not zname: continue
                    with zf.open(zname) as zf_in:
                        im = Image.open(zf_in).convert("RGBA")
                    w0, h0 = im.size
                    if h0 > w0 and w0 >= 16:
                        im = im.crop((0, 0, w0, w0))
                    if im.size != (16, 16):
                        im = im.resize((16, 16), Image.NEAREST)
                    return im
                return None
            for slot, cands, tint, fb_rgb in _ATLAS_SLOT_DEFS:
                tile = _read_jar_tile(cands)
                if tile is None:
                    tile = _proc_fallback_tile(slot, fb_rgb)
                else:
                    if slot == 2:
                        ov = _read_jar_tile(("grass_block_side_overlay.png",))
                        if ov is not None:
                            ov = _tint_tile_rgba(ov, (114, 178, 78))
                            tile = Image.alpha_composite(tile, ov)
                    elif tint is not None:
                        tile = _tint_tile_rgba(tile, tint)
                    if slot == 32:
                        px = tile.load()
                        for yy in range(16):
                            for xx in range(16):
                                r, g, b, _ = px[xx, yy]
                                px[xx, yy] = (r, g, b, 210)
                gx = (slot & 15) * 16
                gy = (slot >> 4) * 16
                atlas.paste(tile, (gx, gy))
        finally:
            if zf is not None:
                try: zf.close()
                except Exception: pass
            if os.path.isfile(jar_path):
                try: os.remove(jar_path)
                except Exception: pass
        buf = io.BytesIO()
        atlas.save(buf, format="PNG", compress_level=6)
        out_b = buf.getvalue()
        tmp_ap = atlas_path + f".{threading.get_ident()}.tmp"
        with open(tmp_ap, "wb") as wf: wf.write(out_b)
        os.replace(tmp_ap, atlas_path)
        return out_b

_DYE_ORDER = (
    "white", "orange", "magenta", "light_blue", "yellow", "lime", "pink", "gray",
    "light_gray", "cyan", "purple", "blue", "brown", "green", "red", "black",
)
_DYE_IDX = {name: i for i, name in enumerate(_DYE_ORDER)}
_BANNER_PAT_MAP = {
    "stripe_bottom": 1, "bs": 1,
    "stripe_top": 2, "ts": 2,
    "stripe_left": 3, "ls": 3,
    "stripe_right": 4, "rs": 4,
    "stripe_center": 5, "cs": 5,
    "stripe_middle": 6, "ms": 6,
    "cross": 7, "cr": 7, "straight_cross": 7, "sc": 7,
    "border": 8, "bo": 8,
    "chevron": 9, "bt": 9, "tt": 9,
    "rhombus": 10, "mr": 10, "diamond": 10,
    "circle": 11, "mc": 11,
    "saltire": 12, "x": 12,
    "gradient": 13, "gra": 13, "gru": 13,
    "creeper": 14, "cre": 14,
    "half_vertical": 15, "vh": 15, "vhr": 15,
}

# Canonical block -> (mat_id, opaque_occluder, is_liquid)
# occ=1 ONLY for full opaque cubes so trees/caves/huts/roofs/water/workstations never extrude pillars
_EXACT_VOXEL_MAT = {
    "minecraft:grass_block": (1, 1, 0), "minecraft:dirt": (2, 1, 0), "minecraft:coarse_dirt": (3, 1, 0), "minecraft:rooted_dirt": (3, 1, 0),
    "minecraft:dirt_path": (4, 1, 0), "minecraft:farmland": (5, 1, 0), "minecraft:podzol": (6, 1, 0), "minecraft:mycelium": (7, 1, 0), "minecraft:mud": (8, 1, 0),
    "minecraft:stone": (9, 1, 0), "minecraft:cobblestone": (10, 1, 0), "minecraft:mossy_cobblestone": (11, 1, 0), "minecraft:stone_bricks": (12, 1, 0), "minecraft:mossy_stone_bricks": (12, 1, 0), "minecraft:cracked_stone_bricks": (12, 1, 0),
    "minecraft:deepslate": (13, 1, 0), "minecraft:cobbled_deepslate": (14, 1, 0), "minecraft:tuff": (15, 1, 0), "minecraft:granite": (16, 1, 0), "minecraft:diorite": (17, 1, 0), "minecraft:andesite": (18, 1, 0), "minecraft:calcite": (19, 1, 0), "minecraft:dripstone_block": (20, 1, 0),
    "minecraft:sand": (21, 1, 0), "minecraft:red_sand": (22, 1, 0), "minecraft:sandstone": (23, 1, 0), "minecraft:smooth_sandstone": (23, 1, 0), "minecraft:gravel": (24, 1, 0), "minecraft:clay": (25, 1, 0),
    "minecraft:snow_block": (26, 1, 0), "minecraft:snow": (27, 0, 0), "minecraft:powder_snow": (26, 1, 0), "minecraft:ice": (28, 0, 0), "minecraft:frosted_ice": (28, 0, 0), "minecraft:packed_ice": (29, 1, 0), "minecraft:blue_ice": (29, 1, 0),
    "minecraft:water": (30, 0, 1), "minecraft:flowing_water": (30, 0, 1), "minecraft:bubble_column": (30, 0, 1),
    "minecraft:lava": (31, 1, 0), "minecraft:flowing_lava": (31, 1, 0), "minecraft:obsidian": (32, 1, 0), "minecraft:crying_obsidian": (32, 1, 0), "minecraft:bedrock": (33, 1, 0),
    "minecraft:oak_log": (34, 1, 0), "minecraft:oak_wood": (34, 1, 0), "minecraft:oak_planks": (35, 1, 0),
    "minecraft:birch_log": (36, 1, 0), "minecraft:birch_wood": (36, 1, 0), "minecraft:birch_planks": (37, 1, 0),
    "minecraft:spruce_log": (38, 1, 0), "minecraft:spruce_wood": (38, 1, 0), "minecraft:spruce_planks": (39, 1, 0),
    "minecraft:dark_oak_log": (40, 1, 0), "minecraft:dark_oak_wood": (40, 1, 0), "minecraft:dark_oak_planks": (41, 1, 0),
    "minecraft:jungle_log": (42, 1, 0), "minecraft:jungle_wood": (42, 1, 0), "minecraft:jungle_planks": (43, 1, 0),
    "minecraft:acacia_log": (44, 1, 0), "minecraft:acacia_wood": (44, 1, 0), "minecraft:acacia_planks": (45, 1, 0),
    "minecraft:cherry_log": (46, 1, 0), "minecraft:cherry_wood": (46, 1, 0), "minecraft:cherry_planks": (47, 1, 0),
    "minecraft:mangrove_log": (48, 1, 0), "minecraft:mangrove_wood": (48, 1, 0), "minecraft:mangrove_planks": (49, 1, 0),
    "minecraft:bamboo_planks": (50, 1, 0), "minecraft:bamboo_block": (50, 1, 0),
    "minecraft:pale_oak_log": (51, 1, 0), "minecraft:pale_oak_wood": (51, 1, 0), "minecraft:pale_oak_planks": (52, 1, 0),
    "minecraft:oak_leaves": (53, 0, 0), "minecraft:birch_leaves": (54, 0, 0), "minecraft:spruce_leaves": (55, 0, 0), "minecraft:jungle_leaves": (56, 0, 0),
    "minecraft:acacia_leaves": (57, 0, 0), "minecraft:dark_oak_leaves": (58, 0, 0), "minecraft:mangrove_leaves": (59, 0, 0), "minecraft:cherry_leaves": (60, 0, 0),
    "minecraft:azalea_leaves": (61, 0, 0), "minecraft:flowering_azalea_leaves": (62, 0, 0), "minecraft:pale_oak_leaves": (63, 0, 0),
    "minecraft:short_grass": (64, 0, 0), "minecraft:tall_grass": (65, 0, 0), "minecraft:fern": (66, 0, 0), "minecraft:large_fern": (66, 0, 0),
    "minecraft:dandelion": (67, 0, 0), "minecraft:poppy": (68, 0, 0), "minecraft:azure_bluet": (69, 0, 0),
    "minecraft:oxeye_daisy": (209, 0, 0), "minecraft:cornflower": (210, 0, 0), "minecraft:lily_of_the_valley": (211, 0, 0),
    "minecraft:allium": (212, 0, 0), "minecraft:red_tulip": (213, 0, 0), "minecraft:orange_tulip": (214, 0, 0),
    "minecraft:white_tulip": (215, 0, 0), "minecraft:pink_tulip": (216, 0, 0),
    "minecraft:wildflowers": (70, 0, 0), "minecraft:pink_petals": (174, 0, 0), "minecraft:leaf_litter": (203, 0, 0),
    "minecraft:sugar_cane": (71, 0, 0), "minecraft:wheat": (72, 0, 0), "minecraft:carrots": (73, 0, 0), "minecraft:potatoes": (74, 0, 0), "minecraft:beetroots": (208, 0, 0),
    "minecraft:moss_block": (75, 1, 0), "minecraft:pale_moss_block": (75, 1, 0), "minecraft:moss_carpet": (76, 0, 0), "minecraft:lily_pad": (77, 0, 0),
    "minecraft:seagrass": (78, 0, 0), "minecraft:tall_seagrass": (78, 0, 0), "minecraft:kelp": (79, 0, 0), "minecraft:kelp_plant": (79, 0, 0),
    "minecraft:bricks": (80, 1, 0), "minecraft:glass": (81, 0, 0), "minecraft:glass_pane": (81, 0, 0),
    "minecraft:crafting_table": (82, 1, 0), "minecraft:furnace": (83, 1, 0), "minecraft:smoker": (183, 1, 0), "minecraft:blast_furnace": (184, 1, 0),
    "minecraft:chiseled_bookshelf": (187, 1, 0), "minecraft:lectern": (188, 0, 0), "minecraft:loom": (189, 1, 0),
    "minecraft:smithing_table": (190, 1, 0), "minecraft:cartography_table": (191, 1, 0), "minecraft:fletching_table": (192, 1, 0),
    "minecraft:stonecutter": (193, 0, 0), "minecraft:composter": (194, 1, 0), "minecraft:grindstone": (195, 0, 0),
    "minecraft:barrel": (84, 1, 0),
    "minecraft:torch": (85, 0, 0), "minecraft:wall_torch": (196, 0, 0),
    "minecraft:soul_torch": (197, 0, 0), "minecraft:soul_wall_torch": (198, 0, 0),
    "minecraft:redstone_torch": (199, 0, 0), "minecraft:redstone_wall_torch": (200, 0, 0),
    "minecraft:lantern": (86, 0, 0), "minecraft:soul_lantern": (201, 0, 0),
    "minecraft:campfire": (87, 0, 0), "minecraft:soul_campfire": (220, 0, 0),
    "minecraft:lever": (202, 0, 0),
    "minecraft:rail": (204, 0, 0), "minecraft:powered_rail": (205, 0, 0), "minecraft:detector_rail": (206, 0, 0), "minecraft:activator_rail": (207, 0, 0),
    "minecraft:hay_block": (88, 1, 0), "minecraft:pumpkin": (89, 1, 0), "minecraft:carved_pumpkin": (89, 1, 0), "minecraft:jack_o_lantern": (89, 1, 0), "minecraft:melon": (90, 1, 0),
    # Slabs
    "minecraft:oak_slab": (91, 0, 0), "minecraft:spruce_slab": (92, 0, 0), "minecraft:birch_slab": (93, 0, 0), "minecraft:dark_oak_slab": (165, 0, 0),
    "minecraft:jungle_slab": (254, 0, 0), "minecraft:acacia_slab": (255, 0, 0), "minecraft:cherry_slab": (256, 0, 0),
    "minecraft:mangrove_slab": (257, 0, 0), "minecraft:bamboo_slab": (258, 0, 0), "minecraft:pale_oak_slab": (259, 0, 0),
    "minecraft:cobblestone_slab": (94, 0, 0), "minecraft:stone_brick_slab": (95, 0, 0),
    "minecraft:deepslate_slab": (170, 0, 0), "minecraft:cobbled_deepslate_slab": (349, 0, 0), "minecraft:polished_deepslate_slab": (170, 0, 0), "minecraft:deepslate_brick_slab": (170, 0, 0),
    "minecraft:quartz_slab": (172, 0, 0), "minecraft:smooth_quartz_slab": (172, 0, 0),
    # Stairs
    "minecraft:oak_stairs": (96, 0, 0), "minecraft:spruce_stairs": (97, 0, 0), "minecraft:birch_stairs": (98, 0, 0), "minecraft:dark_oak_stairs": (166, 0, 0),
    "minecraft:jungle_stairs": (260, 0, 0), "minecraft:acacia_stairs": (261, 0, 0), "minecraft:cherry_stairs": (262, 0, 0),
    "minecraft:mangrove_stairs": (263, 0, 0), "minecraft:bamboo_stairs": (264, 0, 0), "minecraft:pale_oak_stairs": (265, 0, 0),
    "minecraft:cobblestone_stairs": (99, 0, 0), "minecraft:stone_brick_stairs": (100, 0, 0),
    "minecraft:deepslate_stairs": (171, 0, 0), "minecraft:cobbled_deepslate_stairs": (350, 0, 0), "minecraft:polished_deepslate_stairs": (171, 0, 0), "minecraft:deepslate_brick_stairs": (171, 0, 0),
    "minecraft:quartz_stairs": (173, 0, 0), "minecraft:smooth_quartz_stairs": (173, 0, 0),
    # Fences & Fence Gates
    "minecraft:oak_fence": (101, 0, 0), "minecraft:spruce_fence": (102, 0, 0), "minecraft:birch_fence": (168, 0, 0), "minecraft:dark_oak_fence": (167, 0, 0),
    "minecraft:jungle_fence": (238, 0, 0), "minecraft:acacia_fence": (239, 0, 0), "minecraft:cherry_fence": (240, 0, 0),
    "minecraft:mangrove_fence": (241, 0, 0), "minecraft:bamboo_fence": (242, 0, 0), "minecraft:pale_oak_fence": (243, 0, 0),
    "minecraft:oak_fence_gate": (244, 0, 0), "minecraft:spruce_fence_gate": (245, 0, 0), "minecraft:birch_fence_gate": (246, 0, 0), "minecraft:dark_oak_fence_gate": (247, 0, 0),
    "minecraft:jungle_fence_gate": (248, 0, 0), "minecraft:acacia_fence_gate": (249, 0, 0), "minecraft:cherry_fence_gate": (250, 0, 0),
    "minecraft:mangrove_fence_gate": (251, 0, 0), "minecraft:bamboo_fence_gate": (252, 0, 0), "minecraft:pale_oak_fence_gate": (253, 0, 0),
    # Walls
    "minecraft:cobblestone_wall": (103, 0, 0), "minecraft:stone_brick_wall": (169, 0, 0), "minecraft:cobbled_deepslate_wall": (343, 0, 0),
    # Doors (all 10 woods + iron)
    "minecraft:oak_door": (104, 0, 0), "minecraft:spruce_door": (105, 0, 0), "minecraft:birch_door": (229, 0, 0), "minecraft:dark_oak_door": (230, 0, 0),
    "minecraft:jungle_door": (231, 0, 0), "minecraft:acacia_door": (232, 0, 0), "minecraft:cherry_door": (233, 0, 0),
    "minecraft:mangrove_door": (234, 0, 0), "minecraft:bamboo_door": (235, 0, 0), "minecraft:pale_oak_door": (236, 0, 0), "minecraft:iron_door": (237, 0, 0),
    # Trapdoors (all 10 woods + iron)
    "minecraft:spruce_trapdoor": (162, 0, 0), "minecraft:oak_trapdoor": (163, 0, 0), "minecraft:birch_trapdoor": (164, 0, 0),
    "minecraft:dark_oak_trapdoor": (221, 0, 0), "minecraft:jungle_trapdoor": (222, 0, 0), "minecraft:acacia_trapdoor": (223, 0, 0),
    "minecraft:cherry_trapdoor": (224, 0, 0), "minecraft:mangrove_trapdoor": (225, 0, 0), "minecraft:bamboo_trapdoor": (226, 0, 0),
    "minecraft:pale_oak_trapdoor": (227, 0, 0), "minecraft:iron_trapdoor": (228, 0, 0),
    # Buttons (all 10 woods + stone + polished_blackstone)
    "minecraft:oak_button": (266, 0, 0), "minecraft:spruce_button": (267, 0, 0), "minecraft:birch_button": (268, 0, 0), "minecraft:dark_oak_button": (269, 0, 0),
    "minecraft:jungle_button": (270, 0, 0), "minecraft:acacia_button": (271, 0, 0), "minecraft:cherry_button": (272, 0, 0),
    "minecraft:mangrove_button": (273, 0, 0), "minecraft:bamboo_button": (274, 0, 0), "minecraft:pale_oak_button": (275, 0, 0),
    "minecraft:stone_button": (276, 0, 0), "minecraft:polished_blackstone_button": (277, 0, 0),
    # Shelves (all 10 woods)
    "minecraft:oak_shelf": (278, 0, 0), "minecraft:spruce_shelf": (279, 0, 0), "minecraft:birch_shelf": (280, 0, 0), "minecraft:dark_oak_shelf": (281, 0, 0),
    "minecraft:jungle_shelf": (282, 0, 0), "minecraft:acacia_shelf": (283, 0, 0), "minecraft:cherry_shelf": (284, 0, 0),
    "minecraft:mangrove_shelf": (285, 0, 0), "minecraft:bamboo_shelf": (286, 0, 0), "minecraft:pale_oak_shelf": (287, 0, 0),
    # Regular + all 8 Deepslate Ores
    "minecraft:bookshelf": (107, 1, 0), "minecraft:iron_bars": (108, 0, 0),
    "minecraft:coal_ore": (109, 1, 0), "minecraft:iron_ore": (110, 1, 0), "minecraft:copper_ore": (111, 1, 0), "minecraft:gold_ore": (112, 1, 0),
    "minecraft:diamond_ore": (113, 1, 0), "minecraft:redstone_ore": (114, 1, 0), "minecraft:lapis_ore": (115, 1, 0), "minecraft:emerald_ore": (116, 1, 0),
    "minecraft:deepslate_coal_ore": (175, 1, 0), "minecraft:deepslate_iron_ore": (176, 1, 0), "minecraft:deepslate_copper_ore": (177, 1, 0), "minecraft:deepslate_gold_ore": (178, 1, 0),
    "minecraft:deepslate_diamond_ore": (179, 1, 0), "minecraft:deepslate_redstone_ore": (180, 1, 0), "minecraft:deepslate_lapis_ore": (181, 1, 0), "minecraft:deepslate_emerald_ore": (182, 1, 0),
    "minecraft:copper_block": (117, 1, 0), "minecraft:exposed_copper": (118, 1, 0), "minecraft:weathered_copper": (119, 1, 0), "minecraft:oxidized_copper": (120, 1, 0), "minecraft:sculk": (121, 1, 0),
    "minecraft:iron_block": (344, 1, 0), "minecraft:gold_block": (345, 1, 0), "minecraft:diamond_block": (346, 1, 0), "minecraft:emerald_block": (347, 1, 0), "minecraft:lapis_block": (348, 1, 0),
    "minecraft:netherrack": (122, 1, 0), "minecraft:nether_bricks": (123, 1, 0), "minecraft:crimson_nylium": (124, 1, 0), "minecraft:warped_nylium": (125, 1, 0),
    "minecraft:soul_sand": (126, 1, 0), "minecraft:soul_soil": (127, 1, 0), "minecraft:basalt": (128, 1, 0), "minecraft:smooth_basalt": (128, 1, 0), "minecraft:blackstone": (129, 1, 0),
    "minecraft:glowstone": (130, 1, 0), "minecraft:shroomlight": (131, 1, 0), "minecraft:end_stone": (132, 1, 0), "minecraft:end_stone_bricks": (133, 1, 0), "minecraft:purpur_block": (134, 1, 0),
    "minecraft:terracotta": (135, 1, 0), "minecraft:white_wool": (136, 1, 0), "minecraft:red_wool": (137, 1, 0), "minecraft:blue_wool": (138, 1, 0),
    "minecraft:yellow_wool": (139, 1, 0), "minecraft:brown_wool": (140, 1, 0), "minecraft:gray_wool": (141, 1, 0), "minecraft:black_wool": (142, 1, 0),
    "minecraft:green_wool": (143, 1, 0), "minecraft:cyan_wool": (144, 1, 0), "minecraft:orange_wool": (145, 1, 0),
    "minecraft:magenta_wool": (337, 1, 0), "minecraft:light_blue_wool": (338, 1, 0), "minecraft:lime_wool": (339, 1, 0),
    "minecraft:pink_wool": (340, 1, 0), "minecraft:light_gray_wool": (341, 1, 0), "minecraft:purple_wool": (342, 1, 0),
    "minecraft:mud_bricks": (146, 1, 0), "minecraft:packed_mud": (146, 1, 0), "minecraft:tuff_bricks": (147, 1, 0), "minecraft:prismarine": (148, 1, 0), "minecraft:amethyst_block": (149, 1, 0),
    "minecraft:cactus": (150, 0, 0), "minecraft:magma_block": (151, 1, 0), "minecraft:polished_andesite": (152, 1, 0), "minecraft:smooth_stone": (153, 1, 0),
    "minecraft:oak_sapling": (154, 0, 0), "minecraft:birch_sapling": (155, 0, 0),
    "minecraft:spruce_sapling": (217, 0, 0), "minecraft:cherry_sapling": (218, 0, 0), "minecraft:dark_oak_sapling": (219, 0, 0),
    "minecraft:stripped_oak_log": (156, 1, 0), "minecraft:stripped_birch_log": (157, 1, 0), "minecraft:stripped_spruce_log": (158, 1, 0),
    "minecraft:chest": (159, 0, 0), "minecraft:trapped_chest": (185, 0, 0), "minecraft:ender_chest": (186, 0, 0),
    "minecraft:bush": (160, 0, 0), "minecraft:vine": (161, 0, 0), "minecraft:firefly_bush": (160, 0, 0), "minecraft:sweet_berry_bush": (160, 0, 0),
}
# Register all 16 carpets (288..303), all 16 beds (304..319), all 16 standing & wall banners (320..335)
for _di, _dn in enumerate(_DYE_ORDER):
    _EXACT_VOXEL_MAT[f"minecraft:{_dn}_carpet"] = (288 + _di, 0, 0)
    _EXACT_VOXEL_MAT[f"minecraft:{_dn}_bed"] = (304 + _di, 0, 0)
    _EXACT_VOXEL_MAT[f"minecraft:{_dn}_banner"] = (320 + _di, 0, 0)
    _EXACT_VOXEL_MAT[f"minecraft:{_dn}_wall_banner"] = (320 + _di, 0, 0)

_LEAF_MAT_IDS = frozenset((53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63))
_PLANT_MAT_IDS = frozenset(list((64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 78, 79, 85, 86, 154, 155, 160, 161, 174)) + list(range(196, 221)))
_PARTIAL_SOLID_IDS = frozenset(list((27, 76, 77, 81, 87, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 108, 150, 159, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 185, 186, 188, 193, 195, 343, 349, 350)) + list(range(221, 336)))
_VOXEL_CLASSIFY_CACHE = {}

def _match_dye_idx(tail):
    for dn in sorted(_DYE_IDX.keys(), key=len, reverse=True):
        if tail.startswith(dn + "_"):
            return _DYE_IDX[dn]
    return 0

def _classify_mc_voxel(bid):
    cached = _VOXEL_CLASSIFY_CACHE.get(bid)
    if cached is not None:
        return cached
    s = str(bid or "")
    if s in _AIR_IDS or s == "__unknown__" or not s:
        res = (0, 0, 0)
    elif s in _EXACT_VOXEL_MAT:
        res = _EXACT_VOXEL_MAT[s]
    else:
        tail = s.split(":", 1)[-1]
        if "_leaves" in tail:
            res = (54 if "birch" in tail else 55 if "spruce" in tail else 60 if "cherry" in tail else 58 if "dark" in tail else 59 if "mangrove" in tail else 63 if "pale" in tail else 53, 0, 0)
        elif "_carpet" in tail:
            res = (288 + _match_dye_idx(tail), 0, 0)
        elif "bed" in tail and "bedrock" not in tail:
            res = (304 + _match_dye_idx(tail), 0, 0)
        elif "banner" in tail:
            res = (320 + _match_dye_idx(tail), 0, 0)
        elif "_button" in tail:
            res = (277 if "blackstone" in tail else 276 if "stone" in tail else 267 if "spruce" in tail else 268 if "birch" in tail else 269 if "dark_oak" in tail else 270 if "jungle" in tail else 271 if "acacia" in tail else 272 if "cherry" in tail else 273 if "mangrove" in tail else 274 if "bamboo" in tail else 275 if "pale_oak" in tail else 266, 0, 0)
        elif "_shelf" in tail:
            res = (279 if "spruce" in tail else 280 if "birch" in tail else 281 if "dark_oak" in tail else 282 if "jungle" in tail else 283 if "acacia" in tail else 284 if "cherry" in tail else 285 if "mangrove" in tail else 286 if "bamboo" in tail else 287 if "pale_oak" in tail else 278, 0, 0)
        elif "_fence_gate" in tail:
            res = (245 if "spruce" in tail else 246 if "birch" in tail else 247 if "dark_oak" in tail else 248 if "jungle" in tail else 249 if "acacia" in tail else 250 if "cherry" in tail else 251 if "mangrove" in tail else 252 if "bamboo" in tail else 253 if "pale_oak" in tail else 244, 0, 0)
        elif "_slab" in tail:
            res = (165 if "dark_oak" in tail else 254 if "jungle" in tail else 255 if "acacia" in tail else 256 if "cherry" in tail else 257 if "mangrove" in tail else 258 if "bamboo" in tail else 259 if "pale_oak" in tail else 349 if "cobbled_deepslate" in tail else 170 if "deepslate" in tail else 172 if "quartz" in tail else 92 if "spruce" in tail else 93 if "birch" in tail else 94 if "cobble" in tail else 95 if ("stone" in tail or "brick" in tail) else 91, 0, 0)
        elif "_stairs" in tail:
            res = (166 if "dark_oak" in tail else 260 if "jungle" in tail else 261 if "acacia" in tail else 262 if "cherry" in tail else 263 if "mangrove" in tail else 264 if "bamboo" in tail else 265 if "pale_oak" in tail else 350 if "cobbled_deepslate" in tail else 171 if "deepslate" in tail else 173 if "quartz" in tail else 97 if "spruce" in tail else 98 if "birch" in tail else 99 if "cobble" in tail else 100 if ("stone" in tail or "brick" in tail) else 96, 0, 0)
        elif "_fence" in tail or "_wall" in tail:
            res = (343 if "cobbled_deepslate" in tail else 169 if "stone_brick" in tail else 103 if ("stone" in tail or "cobble" in tail or "brick" in tail or "deepslate" in tail) else 167 if "dark_oak" in tail else 168 if "birch" in tail else 238 if "jungle" in tail else 239 if "acacia" in tail else 240 if "cherry" in tail else 241 if "mangrove" in tail else 242 if "bamboo" in tail else 243 if "pale_oak" in tail else 102 if "spruce" in tail else 101, 0, 0)
        elif "_door" in tail:
            res = (237 if "iron" in tail else 229 if "birch" in tail else 230 if "dark_oak" in tail else 231 if "jungle" in tail else 232 if "acacia" in tail else 233 if "cherry" in tail else 234 if "mangrove" in tail else 235 if "bamboo" in tail else 236 if "pale_oak" in tail else 105 if "spruce" in tail else 104, 0, 0)
        elif "_trapdoor" in tail:
            res = (228 if "iron" in tail else 162 if "spruce" in tail else 164 if "birch" in tail else 221 if "dark_oak" in tail else 222 if "jungle" in tail else 223 if "acacia" in tail else 224 if "cherry" in tail else 225 if "mangrove" in tail else 226 if "bamboo" in tail else 227 if "pale_oak" in tail else 163, 0, 0)
        elif "_glass" in tail:
            res = (81, 0, 0)
        elif "deepslate_" in tail and "_ore" in tail:
            res = (175 if "coal" in tail else 176 if "iron" in tail else 177 if "copper" in tail else 178 if "gold" in tail else 179 if "diamond" in tail else 180 if "redstone" in tail else 181 if "lapis" in tail else 182 if "emerald" in tail else 13, 1, 0)
        elif "rail" in tail:
            res = (205 if "powered" in tail else 206 if "detector" in tail else 207 if "activator" in tail else 204, 0, 0)
        elif any(k in tail for k in ("_planks", "_log", "_wood", "_stem", "_hyphae")):
            res = (37 if "birch" in tail else 39 if "spruce" in tail else 41 if "dark" in tail else 43 if "jungle" in tail else 45 if "acacia" in tail else 47 if "cherry" in tail else 49 if "mangrove" in tail else 50 if "bamboo" in tail else 52 if "pale" in tail else 35, 1, 0)
        elif any(k in tail for k in ("flower", "tulip", "orchid", "allium", "cornflower", "rose", "lilac", "peony", "sunflower", "torch", "lantern", "sapling", "mushroom", "sprouts", "roots", "grass")):
            res = (196 if "wall_torch" in tail else 197 if "soul_torch" in tail else 199 if "redstone_torch" in tail else 85 if "torch" in tail else 201 if "soul_lantern" in tail else 86 if "lantern" in tail else 68 if ("rose" in tail or "tulip" in tail) else 67 if "sunflower" in tail else 69 if ("bluet" in tail or "lily" in tail or "orchid" in tail) else 64, 0, 0)
        elif "chest" in tail:
            res = (186 if "ender" in tail else 185 if "trapped" in tail else 159, 0, 0)
        elif "copper" in tail:
            res = (120 if "oxidized" in tail else 119 if "weathered" in tail else 118 if "exposed" in tail else 117, 1, 0)
        elif "deepslate" in tail:
            res = (13, 1, 0)
        elif "terracotta" in tail:
            res = (135, 1, 0)
        elif any(k in tail for k in ("wool", "concrete", "shulker")):
            di = _match_dye_idx(tail)
            legacy_w = {0: 136, 1: 145, 4: 139, 7: 141, 9: 144, 11: 138, 12: 140, 13: 143, 14: 137, 15: 142}
            res = (legacy_w.get(di, 136), 1, 0)
        elif "stone" in tail or "cobble" in tail or "brick" in tail:
            res = (12, 1, 0)
        else:
            res = (9, 1, 0)
    if len(_VOXEL_CLASSIFY_CACHE) < 4096:
        _VOXEL_CLASSIFY_CACHE[bid] = res
    return res

_FACING_BITS = {"north": 0, "east": 1, "south": 2, "west": 3}

def _encode_voxel_state_word(facing=None, half=None, is_open=None, axis=None, is_special=False, attachment=None, variant=0, style=0):
    w = _FACING_BITS.get(str(facing or "").lower(), 0)
    if str(half or "").lower() in ("top", "upper"):
        w |= 0x04
    if str(is_open or "").lower() in ("true", "1"):
        w |= 0x08
    ax = str(axis or "").lower()
    if ax == "x":
        w |= 0x10
    elif ax == "z":
        w |= 0x20
    if is_special:
        w |= 0x40
    att = str(attachment or "").lower()
    if att == "wall":
        w |= (1 << 7)
    elif att == "ceiling":
        w |= (2 << 7)
    w |= (int(variant) & 0x03) << 9
    w |= (int(style) & 0x1F) << 11
    return w & 0xFFFF

def _nbt_parse_pal_entry_3d(buf, pos):
    name = None
    facing = None
    half = None
    is_open = None
    axis = None
    part = None
    hanging = None
    face = None
    shape = None
    variant = 0
    while True:
        tid = buf[pos]; pos += 1
        if tid == 0:
            nm = name if name is not None else "__unknown__"
            if not axis and shape:
                if "east_west" in shape: axis = "x"
                elif "north_south" in shape: axis = "z"
            is_spec = (str(part or "").lower() == "head") or (str(hanging or "").lower() == "true") or ("_wall_banner" in nm)
            st = _encode_voxel_state_word(
                facing=facing, half=half, is_open=is_open, axis=axis,
                is_special=is_spec, attachment=face, variant=variant, style=0,
            )
            return (nm, st), pos
        key, pos = _nbt_read_str(buf, pos)
        if tid == 8 and key in ("id", "Name", "name", "Id", ""):
            name, pos = _nbt_read_str(buf, pos)
        elif tid == 10 and key in ("Properties", "properties"):
            while True:
                ptid = buf[pos]; pos += 1
                if ptid == 0: break
                pkey, pos = _nbt_read_str(buf, pos)
                if ptid == 8 and pkey in ("type", "half"):
                    half, pos = _nbt_read_str(buf, pos)
                elif ptid == 8 and pkey == "facing":
                    facing, pos = _nbt_read_str(buf, pos)
                elif ptid == 8 and pkey in ("open", "powered"):
                    v, pos = _nbt_read_str(buf, pos)
                    if pkey == "open" or is_open is None:
                        is_open = v
                elif ptid == 8 and pkey == "axis":
                    axis, pos = _nbt_read_str(buf, pos)
                elif ptid == 8 and pkey == "part":
                    part, pos = _nbt_read_str(buf, pos)
                elif ptid == 8 and pkey == "hanging":
                    hanging, pos = _nbt_read_str(buf, pos)
                elif ptid == 8 and pkey == "face":
                    face, pos = _nbt_read_str(buf, pos)
                elif ptid == 8 and pkey == "shape":
                    shape, pos = _nbt_read_str(buf, pos)
                elif ptid == 8 and pkey in ("flower_amount", "segment_amount"):
                    vv, pos = _nbt_read_str(buf, pos)
                    try: variant = max(0, min(3, int(vv) - 1))
                    except Exception: pass
                else:
                    pos = _nbt_skip(ptid, buf, pos)
        else:
            pos = _nbt_skip(tid, buf, pos)

def _nbt_parse_chunk_3d(raw_bytes):
    if len(raw_bytes) < 4 or raw_bytes[0] != 10:
        return [], {}
    mv = memoryview(raw_bytes)
    pos = 3 + struct.unpack_from(">H", raw_bytes, 1)[0]
    sections = []
    banner_pats = {}
    while pos < len(raw_bytes):
        tid = raw_bytes[pos]; pos += 1
        if tid == 0: break
        key, pos = _nbt_read_str(raw_bytes, pos)
        if key in ("sections", "Sections") and tid == 9:
            et = raw_bytes[pos]; cnt = struct.unpack_from(">i", raw_bytes, pos + 1)[0]; pos += 5
            if et == 10 and cnt > 0:
                for _ in range(cnt):
                    sy = None
                    pal = None
                    bdata_mv = None
                    sky_mv = None
                    blk_mv = None
                    while True:
                        stid = raw_bytes[pos]; pos += 1
                        if stid == 0: break
                        skey, pos = _nbt_read_str(raw_bytes, pos)
                        if skey in ("Y", "y") and stid in (1, 2, 3, 4):
                            fmt = {1: ">b", 2: ">h", 3: ">i", 4: ">q"}[stid]
                            sy = struct.unpack_from(fmt, raw_bytes, pos)[0]
                            pos += struct.calcsize(fmt)
                        elif skey == "SkyLight" and stid == 7:
                            bcnt = struct.unpack_from(">i", raw_bytes, pos)[0]; pos += 4
                            if bcnt == 2048: sky_mv = mv[pos : pos + 2048]
                            pos += max(0, bcnt)
                        elif skey == "BlockLight" and stid == 7:
                            bcnt = struct.unpack_from(">i", raw_bytes, pos)[0]; pos += 4
                            if bcnt == 2048: blk_mv = mv[pos : pos + 2048]
                            pos += max(0, bcnt)
                        elif skey in ("block_states", "BlockStates") and stid == 10:
                            while True:
                                btid = raw_bytes[pos]; pos += 1
                                if btid == 0: break
                                bkey, pos = _nbt_read_str(raw_bytes, pos)
                                if bkey in ("palette", "Palette") and btid == 9:
                                    pet = raw_bytes[pos]; pcnt = struct.unpack_from(">i", raw_bytes, pos + 1)[0]; pos += 5
                                    if pet == 10 and pcnt > 0:
                                        pal = []
                                        for _ in range(pcnt):
                                            pe, pos = _nbt_parse_pal_entry_3d(raw_bytes, pos)
                                            pal.append(pe)
                                    elif pet == 8 and pcnt > 0:
                                        pal = []
                                        for _ in range(pcnt):
                                            nm, pos = _nbt_read_str(raw_bytes, pos)
                                            pal.append((nm or "minecraft:air", 0))
                                    else:
                                        for _ in range(max(0, pcnt)): pos = _nbt_skip(pet, raw_bytes, pos)
                                elif bkey in ("data", "Data") and btid == 12:
                                    dcnt = struct.unpack_from(">i", raw_bytes, pos)[0]; pos += 4
                                    if dcnt > 0: bdata_mv = mv[pos : pos + dcnt * 8]
                                    pos += max(0, dcnt) * 8
                                else:
                                    pos = _nbt_skip(btid, raw_bytes, pos)
                        else:
                            pos = _nbt_skip(stid, raw_bytes, pos)
                    if sy is not None and pal:
                        sections.append((sy, pal, bdata_mv, sky_mv, blk_mv))
            elif cnt > 0:
                for _ in range(cnt): pos = _nbt_skip(et, raw_bytes, pos)
        elif key == "block_entities" and tid == 9:
            et = raw_bytes[pos]; cnt = struct.unpack_from(">i", raw_bytes, pos + 1)[0]; pos += 5
            if et == 10 and cnt > 0:
                for _ in range(cnt):
                    be_id = ""; bx = by = bz = None; first_pat = 0; first_col = 0
                    while True:
                        bt = raw_bytes[pos]; pos += 1
                        if bt == 0: break
                        bk, pos = _nbt_read_str(raw_bytes, pos)
                        if bk == "id" and bt == 8:
                            be_id, pos = _nbt_read_str(raw_bytes, pos)
                        elif bk == "x" and bt == 3:
                            bx = struct.unpack_from(">i", raw_bytes, pos)[0]; pos += 4
                        elif bk == "y" and bt == 3:
                            by = struct.unpack_from(">i", raw_bytes, pos)[0]; pos += 4
                        elif bk == "z" and bt == 3:
                            bz = struct.unpack_from(">i", raw_bytes, pos)[0]; pos += 4
                        elif bk == "patterns" and bt == 9:
                            pet = raw_bytes[pos]; pcnt = struct.unpack_from(">i", raw_bytes, pos + 1)[0]; pos += 5
                            if pet == 10 and pcnt > 0:
                                for pi in range(pcnt):
                                    p_nm = ""; p_col = 0
                                    while True:
                                        pt = raw_bytes[pos]; pos += 1
                                        if pt == 0: break
                                        pk, pos = _nbt_read_str(raw_bytes, pos)
                                        if pk == "pattern" and pt == 8:
                                            p_nm, pos = _nbt_read_str(raw_bytes, pos)
                                        elif pk == "color" and pt == 8:
                                            cs, pos = _nbt_read_str(raw_bytes, pos)
                                            p_col = _DYE_IDX.get(str(cs or "").lower(), 0)
                                        elif pk == "Color" and pt in (1, 3):
                                            fmt = ">b" if pt == 1 else ">i"
                                            p_col = int(struct.unpack_from(fmt, raw_bytes, pos)[0]) & 0x0F
                                            pos += struct.calcsize(fmt)
                                        else:
                                            pos = _nbt_skip(pt, raw_bytes, pos)
                                    if pi == 0:
                                        tail_p = str(p_nm or "").split(":", 1)[-1].lower()
                                        first_pat = _BANNER_PAT_MAP.get(tail_p, 0)
                                        first_col = p_col
                            else:
                                for _ in range(max(0, pcnt)): pos = _nbt_skip(pet, raw_bytes, pos)
                        else:
                            pos = _nbt_skip(bt, raw_bytes, pos)
                    if "banner" in be_id and bx is not None and by is not None and bz is not None and first_pat > 0:
                        banner_pats[(bx & 15, by, bz & 15)] = (first_pat, first_col)
            elif cnt > 0:
                for _ in range(cnt): pos = _nbt_skip(et, raw_bytes, pos)
        else:
            pos = _nbt_skip(tid, raw_bytes, pos)
    return sections, banner_pats

def _decode_chunk_sections_3d(raw_bytes):
    secs, bpats = _nbt_parse_chunk_3d(raw_bytes)
    if not secs and nbtlib is not None:
        nbt = nbtlib.File.parse(io.BytesIO(raw_bytes))
        root = _nbtlib_unwrap_root(nbt)
        if isinstance(root, dict):
            slist = root["sections"] if "sections" in root else (root["Sections"] if "Sections" in root else [])
            for sec in slist:
                if not isinstance(sec, dict): continue
                sy_r = sec.get("Y", sec.get("y"))
                if sy_r is None: continue
                bs = sec.get("block_states", sec.get("BlockStates"))
                if not isinstance(bs, dict): continue
                rpal = bs.get("palette", bs.get("Palette", []))
                if not rpal: continue
                pal = []
                for p in rpal:
                    nm = _extract_pal_entry_name(p)
                    st = 0
                    if isinstance(p, dict):
                        props = p.get("Properties", p.get("properties"))
                        if isinstance(props, dict):
                            shp = str(props.get("shape") or "")
                            ax = props.get("axis") or ("x" if "east_west" in shp else ("z" if "north_south" in shp else None))
                            fa = props.get("flower_amount", props.get("segment_amount"))
                            var = 0
                            if fa is not None:
                                try: var = max(0, min(3, int(fa) - 1))
                                except Exception: pass
                            is_spec = (str(props.get("part") or "").lower() == "head") or (str(props.get("hanging") or "").lower() == "true") or ("_wall_banner" in nm)
                            st = _encode_voxel_state_word(
                                facing=props.get("facing"),
                                half=props.get("type", props.get("half")),
                                is_open=props.get("open", props.get("powered")),
                                axis=ax,
                                is_special=is_spec,
                                attachment=props.get("face"),
                                variant=var,
                            )
                    pal.append((nm, st))
                rdata = bs.get("data", bs.get("Data"))
                bmv = None
                if rdata is not None and len(rdata) > 0 and np is not None:
                    bmv = np.array([int(v) & 0xFFFFFFFFFFFFFFFF for v in rdata], dtype=">u8").tobytes()
                sky_b = bytes(int(v) & 0xFF for v in sec["SkyLight"]) if "SkyLight" in sec and len(sec["SkyLight"]) == 2048 else None
                blk_b = bytes(int(v) & 0xFF for v in sec["BlockLight"]) if "BlockLight" in sec and len(sec["BlockLight"]) == 2048 else None
                secs.append((int(sy_r), pal, bmv, sky_b, blk_b))
    return secs, bpats

def _render_map_mesh(lvl, dim_clean, px, pz, world_base=None, cache_key="live"):
    empty_gz = gzip.compress(b"MCV3" + struct.pack("<iiI", px, pz, 0), compresslevel=4)
    if np is None:
        return empty_gz
    rdir = _find_region_dir(lvl, dim_clean, world_base=world_base)
    if not rdir:
        return empty_gz
    rx_main, rz_main = px >> 3, pz >> 3
    main_mca = f"{rdir}/r.{rx_main}.{rz_main}.mca"
    if not os.path.isfile(main_mca) or os.path.getsize(main_mca) < 8192:
        return empty_gz
    mesh_dir = f"{MAP_TILE_CACHE}/mesh_v3/{cache_key}/{lvl}/{dim_clean}"
    os.makedirs(mesh_dir, exist_ok=True)
    mesh_path = f"{mesh_dir}/p.{px}.{pz}.mcv3.gz"
    mca_mtime = os.path.getmtime(main_mca)

    with _MESH_PATCH_LOCKS[(cache_key, lvl, dim_clean, px, pz)]:
        if os.path.isfile(mesh_path) and os.path.getsize(mesh_path) >= 24 and os.path.getmtime(mesh_path) >= mca_mtime - 0.01:
            with open(mesh_path, "rb") as mf:
                return mf.read()

        mca_mem = {}
        def _get_mca_bytes(arx, arz):
            k = (arx, arz)
            if k in mca_mem: return mca_mem[k]
            fp = f"{rdir}/r.{arx}.{arz}.mca"
            if not os.path.isfile(fp) or os.path.getsize(fp) < 8192:
                mca_mem[k] = None; return None
            with open(fp, "rb") as f: data = f.read()
            mca_mem[k] = data if len(data) >= 8192 else None
            return mca_mem[k]

        def _read_chunk_secs(cx_w, cz_w):
            arx, arz = cx_w >> 5, cz_w >> 5
            rb = _get_mca_bytes(arx, arz)
            if rb is None: return None, {}
            cidx = ((cz_w & 31) << 5) | (cx_w & 31)
            off_val = struct.unpack_from(">I", rb, cidx * 4)[0]
            sec_off = off_val >> 8; sec_cnt = off_val & 0xFF
            if sec_off < 2 or sec_cnt == 0: return None, {}
            bpos = sec_off * 4096
            if bpos + 5 > len(rb): return None, {}
            clen, ctype = struct.unpack_from(">IB", rb, bpos)
            cend = bpos + 4 + clen
            if clen <= 1 or cend > len(rb): return None, {}
            raw_nbt = _decompress_mca_chunk(ctype, rb[bpos + 5 : cend], rdir=rdir, rx=arx, rz=arz, cidx=cidx)
            if not raw_nbt: return None, {}
            return _decode_chunk_sections_3d(raw_nbt)

        cx0, cz0 = px * 4, pz * 4
        interior = {}
        banner_map = {}
        min_sy, max_sy = 999, -999
        for scz in range(4):
            for scx in range(4):
                secs, bpats = _read_chunk_secs(cx0 + scx, cz0 + scz)
                if not secs: continue
                if bpats:
                    for (blx, bly, blz), pv in bpats.items():
                        banner_map[(bly, scz * 16 + blz, scx * 16 + blx)] = pv
                pop_secs = []
                for sy, pal, bmv, smv, lmv in secs:
                    pcls = [_classify_mc_voxel(nm) for nm, _ in pal]
                    if any(pc[0] != 0 for pc in pcls):
                        if sy < min_sy: min_sy = sy
                        if sy > max_sy: max_sy = sy
                        pop_secs.append((sy, pal, pcls, bmv, smv, lmv))
                if pop_secs:
                    interior[(scx, scz)] = pop_secs
        if not interior:
            with open(mesh_path, "wb") as wf: wf.write(empty_gz)
            return empty_gz

        is_nether = (dim_clean == "the_nether")
        if is_nether and max_sy > 7:
            max_sy = min(max_sy, 7)
        H = (max_sy - min_sy + 1) * 16
        y_base = min_sy * 16

        mat_g = np.zeros((H + 2, 66, 66), dtype=np.uint16)
        occ_g = np.zeros((H + 2, 66, 66), dtype=np.uint8)
        liq_g = np.zeros((H + 2, 66, 66), dtype=np.uint8)
        sky_g = np.full((H + 2, 66, 66), 15, dtype=np.uint8)
        blk_g = np.zeros((H + 2, 66, 66), dtype=np.uint8)
        state_g = np.zeros((H + 2, 66, 66), dtype=np.uint16)
        extra_g = np.zeros((H + 2, 66, 66), dtype=np.uint8)

        def _fill_section(y0, z_sl, x_sl, pal, pcls, bmv, smv, lmv, sl_sub=None):
            p_mat = np.array([c[0] for c in pcls], dtype=np.uint16)
            p_occ = np.array([c[1] for c in pcls], dtype=np.uint8)
            p_liq = np.array([c[2] for c in pcls], dtype=np.uint8)
            p_st = np.array([st for _, st in pal], dtype=np.uint16)
            if len(pal) == 1 or bmv is None:
                m3 = np.full((16, 16, 16), p_mat[0], dtype=np.uint16)
                o3 = np.full((16, 16, 16), p_occ[0], dtype=np.uint8)
                l3 = np.full((16, 16, 16), p_liq[0], dtype=np.uint8)
                s3 = np.full((16, 16, 16), p_st[0], dtype=np.uint16)
            else:
                bits = max(4, (len(pal) - 1).bit_length())
                per_long = 64 // bits
                mask = (1 << bits) - 1
                arr = np.frombuffer(bmv, dtype=">u8")
                shifts = np.arange(per_long, dtype=np.uint64) * np.uint64(bits)
                flat = ((arr[:, None] >> shifts[None, :]) & np.uint64(mask)).reshape(-1)
                if flat.size < 4096:
                    idx = np.zeros(4096, dtype=np.uint16)
                    idx[:flat.size] = np.minimum(flat, len(pal) - 1)
                else:
                    idx = np.minimum(flat[:4096], len(pal) - 1).astype(np.uint16, copy=False)
                idx3 = idx.reshape(16, 16, 16)
                m3, o3, l3, s3 = p_mat[idx3], p_occ[idx3], p_liq[idx3], p_st[idx3]

            y_end = min(H + 1, y0 + 16)
            yc = y_end - y0
            if yc <= 0: return
            if sl_sub is None:
                mat_g[y0:y_end, z_sl, x_sl] = m3[:yc]
                occ_g[y0:y_end, z_sl, x_sl] = o3[:yc]
                liq_g[y0:y_end, z_sl, x_sl] = l3[:yc]
                state_g[y0:y_end, z_sl, x_sl] = s3[:yc]
                if smv is not None:
                    sa = np.frombuffer(smv, dtype=np.uint8)
                    s4 = np.empty(4096, dtype=np.uint8)
                    s4[0::2] = sa & 0x0F; s4[1::2] = sa >> 4
                    sky_g[y0:y_end, z_sl, x_sl] = s4.reshape(16, 16, 16)[:yc]
                else:
                    sky_g[y0:y_end, z_sl, x_sl] = 0 if is_nether else 14
                if lmv is not None:
                    ba = np.frombuffer(lmv, dtype=np.uint8)
                    b4 = np.empty(4096, dtype=np.uint8)
                    b4[0::2] = ba & 0x0F; b4[1::2] = ba >> 4
                    blk_g[y0:y_end, z_sl, x_sl] = b4.reshape(16, 16, 16)[:yc]
            else:
                axis_z, axis_s = sl_sub
                if axis_z:
                    mat_g[y0:y_end, z_sl, x_sl] = m3[:yc, axis_s, :]
                    occ_g[y0:y_end, z_sl, x_sl] = o3[:yc, axis_s, :]
                    liq_g[y0:y_end, z_sl, x_sl] = l3[:yc, axis_s, :]
                else:
                    mat_g[y0:y_end, z_sl, x_sl] = m3[:yc, :, axis_s]
                    occ_g[y0:y_end, z_sl, x_sl] = o3[:yc, :, axis_s]
                    liq_g[y0:y_end, z_sl, x_sl] = l3[:yc, :, axis_s]

        for (scx, scz), pop_secs in interior.items():
            zs = slice(1 + scz * 16, 1 + scz * 16 + 16)
            xs = slice(1 + scx * 16, 1 + scx * 16 + 16)
            for sy, pal, pcls, bmv, smv, lmv in pop_secs:
                if sy < min_sy or sy > max_sy: continue
                _fill_section(1 + (sy - min_sy) * 16, zs, xs, pal, pcls, bmv, smv, lmv)

        # Apply banner NBT pattern style (bits 11..15) + pattern dye color (extra byte 0..15)
        for (bly, plz, plx), (pat_id, pat_col) in banner_map.items():
            yi = 1 + (bly - y_base)
            if 1 <= yi <= H and 0 <= plz < 64 and 0 <= plx < 64:
                cur_st = int(state_g[yi, 1 + plz, 1 + plx]) & 0x07FF
                state_g[yi, 1 + plz, 1 + plx] = np.uint16(cur_st | ((pat_id & 0x1F) << 11))
                extra_g[yi, 1 + plz, 1 + plx] = np.uint8(pat_col & 0x0F)

        # 1-block neighbor apron so patch edges never show false seams or underground skirts
        border_jobs = []
        for sc in range(4):
            border_jobs.append((cx0 - 1, cz0 + sc, slice(1 + sc * 16, 1 + sc * 16 + 16), 0, (False, 15)))
            border_jobs.append((cx0 + 4, cz0 + sc, slice(1 + sc * 16, 1 + sc * 16 + 16), 65, (False, 0)))
            border_jobs.append((cx0 + sc, cz0 - 1, 0, slice(1 + sc * 16, 1 + sc * 16 + 16), (True, 15)))
            border_jobs.append((cx0 + sc, cz0 + 4, 65, slice(1 + sc * 16, 1 + sc * 16 + 16), (True, 0)))
        for bcx, bcz, bzs, bxs, sub in border_jobs:
            bsecs, _ = _read_chunk_secs(bcx, bcz)
            if not bsecs: continue
            for sy, pal, bmv, smv, lmv in bsecs:
                if sy < min_sy or sy > max_sy: continue
                pcls = [_classify_mc_voxel(nm) for nm, _ in pal]
                _fill_section(1 + (sy - min_sy) * 16, bzs, bxs, pal, pcls, bmv, smv, lmv, sl_sub=sub)

        mc = mat_g[1:-1, 1:-1, 1:-1]
        oc = occ_g[1:-1, 1:-1, 1:-1]
        lc = liq_g[1:-1, 1:-1, 1:-1]
        stc = state_g[1:-1, 1:-1, 1:-1]
        exc = extra_g[1:-1, 1:-1, 1:-1]
        tc = (stc >> 2) & 1

        nb_occ = [occ_g[2:, 1:-1, 1:-1], occ_g[:-2, 1:-1, 1:-1], occ_g[1:-1, 1:-1, 2:], occ_g[1:-1, 1:-1, :-2], occ_g[1:-1, 2:, 1:-1], occ_g[1:-1, :-2, 1:-1]]
        nb_liq = [liq_g[2:, 1:-1, 1:-1], liq_g[:-2, 1:-1, 1:-1], liq_g[1:-1, 1:-1, 2:], liq_g[1:-1, 1:-1, :-2], liq_g[1:-1, 2:, 1:-1], liq_g[1:-1, :-2, 1:-1]]
        nb_mat = [mat_g[2:, 1:-1, 1:-1], mat_g[:-2, 1:-1, 1:-1], mat_g[1:-1, 1:-1, 2:], mat_g[1:-1, 1:-1, :-2], mat_g[1:-1, 2:, 1:-1], mat_g[1:-1, :-2, 1:-1]]

        is_leaf = np.isin(mc, list(_LEAF_MAT_IDS))
        is_always_vis = np.isin(mc, list(_PLANT_MAT_IDS | _PARTIAL_SOLID_IDS))
        is_solid = oc == 1
        is_water = lc == 1
        is_cutout_cube = (oc == 0) & (~is_water) & (~is_always_vis) & (mc != 0)

        face_mask = np.zeros_like(mc, dtype=np.uint8)
        for d in range(6):
            vis = np.zeros_like(mc, dtype=bool)
            vis |= is_solid & (nb_occ[d] == 0)
            vis |= is_water & (nb_occ[d] == 0) & (nb_liq[d] == 0)
            vis |= is_leaf & (nb_occ[d] == 0) & (nb_mat[d] != mc)
            vis |= is_cutout_cube & (nb_occ[d] == 0) & (nb_mat[d] != mc)
            vis |= is_always_vis
            face_mask[vis] |= np.uint8(1 << d)
        face_mask[tc == 1] |= np.uint8(0x40)

        sky_max = np.maximum.reduce([
            sky_g[1:-1, 1:-1, 1:-1], sky_g[2:, 1:-1, 1:-1], sky_g[:-2, 1:-1, 1:-1],
            sky_g[1:-1, 1:-1, 2:], sky_g[1:-1, 1:-1, :-2], sky_g[1:-1, 2:, 1:-1], sky_g[1:-1, :-2, 1:-1]
        ])
        blk_max = np.maximum.reduce([
            blk_g[1:-1, 1:-1, 1:-1], blk_g[2:, 1:-1, 1:-1], blk_g[:-2, 1:-1, 1:-1],
            blk_g[1:-1, 1:-1, 2:], blk_g[1:-1, 1:-1, :-2], blk_g[1:-1, 2:, 1:-1], blk_g[1:-1, :-2, 1:-1]
        ])

        # Widened local cutoff so caves & undersides (-Y) stream cleanly when spectating underground
        y_indices = np.arange(H, dtype=np.int16) + np.int16(y_base)
        non_air = (mc != 0)
        has_any = non_air.any(axis=0)
        col_top_idx = np.where(has_any, (H - 1) - np.argmax(non_air[::-1, :, :], axis=0), 0)
        col_top_y = y_indices[col_top_idx]
        if is_nether:
            vis_zone = (y_indices[:, None, None] <= 122) & (y_indices[:, None, None] >= 24)
        else:
            vis_zone = (y_indices[:, None, None] >= (col_top_y[None, :, :] - 48)) | (sky_max > 0) | (blk_max >= 1)

        exposed = (mc != 0) & ((face_mask & 0x3F) != 0) & vis_zone
        yy, zz, xx = np.nonzero(exposed)
        n_vox = int(yy.size)
        if n_vox == 0:
            with open(mesh_path, "wb") as wf: wf.write(empty_gz)
            return empty_gz
        # Safety budget clamp on extreme anomalous worlds so mobile WebGL stays smooth
        if n_vox > 85000:
            step = max(1, (n_vox + 84999) // 85000)
            yy, zz, xx = yy[::step], zz[::step], xx[::step]
            n_vox = int(yy.size)

        dt = np.dtype([("lx", "u1"), ("lz", "u1"), ("y", "<i2"), ("mat", "<u2"), ("mask", "u1"), ("light", "u1"), ("state", "<u2"), ("extra", "u1")])
        recs = np.empty(n_vox, dtype=dt)
        recs["lx"] = xx.astype(np.uint8)
        recs["lz"] = zz.astype(np.uint8)
        recs["y"] = (yy.astype(np.int16) + np.int16(y_base))
        recs["mat"] = mc[yy, zz, xx]
        recs["mask"] = face_mask[yy, zz, xx]
        recs["light"] = ((sky_max[yy, zz, xx] & 0x0F) << 4) | (blk_max[yy, zz, xx] & 0x0F)
        recs["state"] = stc[yy, zz, xx]
        recs["extra"] = exc[yy, zz, xx]

        raw_payload = b"MCV3" + struct.pack("<iiI", px, pz, n_vox) + recs.tobytes()
        gz_bytes = gzip.compress(raw_payload, compresslevel=4)
        tmp_mp = mesh_path + f".{threading.get_ident()}.tmp"
        with open(tmp_mp, "wb") as wf: wf.write(gz_bytes)
        os.replace(tmp_mp, mesh_path)
        return gz_bytes

def api_map_atlas():
    return _build_mc_texture_atlas()

def api_map_mesh(dim_in="overworld", px_in=0, pz_in=0, source_in="live", backup_name=""):
    dim_clean = _norm_map_dim(dim_in)
    px, pz = int(px_in), int(pz_in)
    lvl = read_props().get("level-name", "world") or "world"
    world_base, _, _, cache_key, _, _ = _resolve_map_world(lvl, source_in, backup_name=backup_name)
    return _render_map_mesh(lvl, dim_clean, px, pz, world_base=world_base, cache_key=cache_key)

def _norm_map_dim(dim_in="overworld"):
    dim_clean = str(dim_in or "overworld").replace("minecraft:", "").strip().lower()
    if dim_clean == "nether": dim_clean = "the_nether"
    elif dim_clean == "end": dim_clean = "the_end"
    if dim_clean not in ("overworld", "the_nether", "the_end"):
        raise ValueError("Invalid dimension.")
    return dim_clean

def _inspect_world_block(world_base, dim_clean, bx, bz, by=None):
    rx, rz = bx >> 9, bz >> 9
    cx, cz = (bx >> 4) & 31, (bz >> 4) & 31
    lx, lz = bx & 15, bz & 15
    base_res = {
        "found": False, "x": bx, "y": by, "z": bz,
        "block_id": "minecraft:void_air", "block_name": "Unexplored Chunk",
        "biome": "", "water_depth": 0, "color": "#0f1413",
        "chunk": [bx >> 4, bz >> 4], "region": [rx, rz],
    }
    lvl = read_props().get("level-name", "world") or "world"
    rdir = _find_region_dir(lvl, dim_clean, world_base=world_base)
    if not rdir:
        return base_res
    mca_path = os.path.join(rdir, f"r.{rx}.{rz}.mca")
    if not os.path.isfile(mca_path) or os.path.getsize(mca_path) < 8192:
        return base_res
    cidx = (cz << 5) | cx
    with open(mca_path, "rb") as mf:
        mf.seek(cidx * 4)
        off_val = struct.unpack(">I", mf.read(4))[0]
        sec_off = off_val >> 8
        sec_cnt = off_val & 0xFF
        if sec_off < 2 or sec_cnt == 0:
            return base_res
        mf.seek(sec_off * 4096)
        hdr = mf.read(5)
        if len(hdr) < 5:
            return base_res
        clen, ctype = struct.unpack(">IB", hdr)
        if clen <= 1:
            return base_res
        comp = mf.read(clen - 1)
    raw_nbt = _decompress_mca_chunk(ctype, comp, rdir=rdir, rx=rx, rz=rz, cidx=cidx)
    if raw_nbt is None:
        return base_res
    try:
        y_pos, sections, _ = _nbt_parse_chunk_for_map(raw_nbt)
    except Exception:
        y_pos, sections, _ = _nbtlib_parse_chunk_for_map(raw_nbt)
    if not sections:
        return base_res
    col = (lz << 4) | lx
    sec_map = {}
    for sy, pal, bdata, biome_id in sections:
        if all(b in _AIR_IDS or b == "__unknown__" for b in pal):
            continue
        bits = max(4, (len(pal) - 1).bit_length()) if len(pal) > 1 and bdata else 0
        per_long = (64 // bits) if bits else 0
        mask = ((1 << bits) - 1) if bits else 0
        sec_map[sy] = (pal, bdata, bits, per_long, mask, biome_id)
    if not sec_map:
        return base_res
    if by is not None:
        sy = int(by) >> 4
        sec = sec_map.get(sy)
        if sec is not None:
            pal, bdata, bits, per_long, mask, biome_id = sec
            ly = int(by) & 15
            if bits == 0: bid = pal[0]
            else:
                idx = (ly << 8) | col
                w_i = idx // per_long
                pidx = (bdata[w_i] >> ((idx % per_long) * bits)) & mask if w_i < len(bdata) else 0
                bid = pal[pidx] if pidx < len(pal) else pal[0]
            if bid not in _AIR_IDS and bid != "__unknown__":
                info = _mc_block_info(bid, biome_id)
                return {
                    "found": True, "x": bx, "y": int(by), "z": bz,
                    "block_id": bid, "block_name": _fmt_mc_id(bid),
                    "biome": biome_id, "water_depth": 0,
                    "color": f"#{info[1]:02x}{info[2]:02x}{info[3]:02x}",
                    "chunk": [bx >> 4, bz >> 4], "region": [rx, rz],
                }
    sorted_sys = sorted(sec_map.keys(), reverse=True)
    is_nether = (dim_clean == "the_nether")
    air_streak = 0
    seen_cavern = False
    wdepth = 0
    top_bid = None
    top_y = None
    top_biome = ""
    top_rgb = (132, 134, 130)
    finished = False
    for sy in sorted_sys:
        if finished:
            break
        if is_nether and sy > 7:
            continue
        pal, bdata, bits, per_long, mask, biome_id = sec_map[sy]
        base_y = sy * 16
        for ly in range(15, -1, -1):
            wy = base_y + ly
            if is_nether and wy >= 122:
                continue
            if bits == 0:
                bid = pal[0]
            else:
                idx = (ly << 8) | col
                w_i = idx // per_long
                pidx = (bdata[w_i] >> ((idx % per_long) * bits)) & mask if w_i < len(bdata) else 0
                bid = pal[pidx] if pidx < len(pal) else pal[0]
            info = _mc_block_info(bid, biome_id)
            kind = info[0]
            if kind == 0:
                if is_nether:
                    air_streak += 1
                    if air_streak >= 2:
                        seen_cavern = True
                continue
            if is_nether:
                air_streak = 0
                if not seen_cavern and wy >= 88:
                    continue
            if kind == 1:
                if top_bid is None:
                    top_bid, top_y, top_biome = bid, wy, biome_id
                    top_rgb = (info[1], info[2], info[3])
                wdepth += 1
                if wdepth >= 18:
                    finished = True
                    break
            else:
                if top_bid is None:
                    top_bid, top_y, top_biome = bid, wy, biome_id
                    top_rgb = (info[1], info[2], info[3])
                finished = True
                break
    if top_bid is None:
        return base_res
    return {
        "found": True,
        "x": bx, "y": top_y, "z": bz,
        "block_id": top_bid,
        "block_name": _fmt_mc_id(top_bid),
        "biome": top_biome,
        "water_depth": wdepth,
        "color": f"#{top_rgb[0]:02x}{top_rgb[1]:02x}{top_rgb[2]:02x}",
        "chunk": [bx >> 4, bz >> 4],
        "region": [rx, rz],
    }

def api_map_block(dim_in="overworld", x_in=0, z_in=0, source_in="live", y_in=None, backup_name=""):
    dim_clean = _norm_map_dim(dim_in)
    bx, bz = int(float(x_in)), int(float(z_in))
    by = int(float(y_in)) if y_in not in (None, "", "null") else None
    lvl = read_props().get("level-name", "world") or "world"
    world_base, _, _, _, _, _ = _resolve_map_world(lvl, source_in, backup_name=backup_name)
    return _inspect_world_block(world_base, dim_clean, bx, bz, by=by)

def api_map_tile(dim_in="overworld", rx_in=0, rz_in=0, source_in="live", backup_name=""):
    dim_clean = _norm_map_dim(dim_in)
    rx = int(rx_in); rz = int(rz_in)
    lvl = read_props().get("level-name", "world") or "world"
    world_base, _, _, cache_key, _, _ = _resolve_map_world(lvl, source_in, backup_name=backup_name)
    c_bytes, _ = _render_region_tiles(lvl, dim_clean, rx, rz, world_base=world_base, cache_key=cache_key)
    return c_bytes

def api_map_height(dim_in="overworld", rx_in=0, rz_in=0, source_in="live", backup_name=""):
    dim_clean = _norm_map_dim(dim_in)
    rx = int(rx_in); rz = int(rz_in)
    lvl = read_props().get("level-name", "world") or "world"
    world_base, _, _, cache_key, _, _ = _resolve_map_world(lvl, source_in, backup_name=backup_name)
    _, h_bytes = _render_region_tiles(lvl, dim_clean, rx, rz, world_base=world_base, cache_key=cache_key)
    return h_bytes

def _read_world_regions(lvl, with_revs=False, world_base=None):
    out = {}
    revs = {}
    for dim_key in ("overworld", "the_nether", "the_end"):
        rdir = _find_region_dir(lvl, dim_key, world_base=world_base)
        if not rdir or not os.path.isdir(rdir): continue
        coords = []
        try:
            for fn in os.listdir(rdir):
                m = re.fullmatch(r"r\.(-?\d+)\.(-?\d+)\.mca", fn)
                if not m: continue
                fp = f"{rdir}/{fn}"
                if os.path.getsize(fp) <= 0: continue
                coords.append((int(m.group(1)), int(m.group(2)), int(os.path.getmtime(fp))))
        except Exception:
            continue
        if coords:
            coords.sort(key=lambda c: c[0] * c[0] + c[1] * c[1])
            top = coords[:800]
            out[dim_key] = [[c[0], c[1]] for c in top]
            revs[dim_key] = {f"{c[0]},{c[1]}": c[2] for c in top}
    return (out, revs) if with_revs else out

def api_save_waypoint(req):
    if not isinstance(req, dict): raise ValueError("Invalid waypoint payload.")
    act = str(req.get("action") or "add").lower()
    name = str(req.get("name") or "").strip()[:32]
    if not name: raise ValueError("Waypoint name is required.")
    wps = _read_json(WAYPOINTS_CFG, [])
    if not isinstance(wps, list): wps = []
    if act == "delete":
        wps = [w for w in wps if str(w.get("name", "")).lower() != name.lower()]
        _write_json(WAYPOINTS_CFG, wps, indent=2)
        sync_configs_to_drive()
        return f"Removed waypoint '{name}'.", "#fbbf24"
    dim = str(req.get("dimension") or "overworld").replace("minecraft:", "").strip().lower()
    if dim not in ("overworld", "the_nether", "the_end"): dim = "overworld"
    wp = {
        "name": name, "dimension": dim,
        "x": round(float(req.get("x", 0)), 1),
        "y": round(float(req.get("y", 64)), 1),
        "z": round(float(req.get("z", 0)), 1),
        "color": str(req.get("color") or "#f59e0b")[:16],
    }
    wps = [w for w in wps if str(w.get("name", "")).lower() != name.lower()]
    wps.append(wp)
    _write_json(WAYPOINTS_CFG, wps, indent=2)
    sync_configs_to_drive()
    return f"Saved waypoint '{name}' ({dim}: {wp['x']}, {wp['y']}, {wp['z']}).", "#34d399"

def _find_ledger_db(world_base=None):
    cands = []
    if world_base is not None:
        # Strict per-backup search: never silently fall back to live DB
        parent_d = os.path.dirname(world_base)
        search_roots = [world_base]
        if parent_d and os.path.isdir(parent_d) and parent_d != world_base:
            search_roots.append(parent_d)
        for base_d in search_roots:
            for parts in (
                ("ledger_snapshot.sqlite",),
                ("ledger.sqlite",), ("ledger.db",),
                ("ledger", "ledger.sqlite"), ("ledger", "ledger.db"),
                ("data", "ledger.sqlite"), ("data", "ledger.db"),
            ):
                cands.append(os.path.join(base_d, *parts))
        for cand in cands:
            if os.path.isfile(cand): return cand
        for base_d in search_roots:
            if os.path.isdir(base_d):
                for fn in sorted(os.listdir(base_d)):
                    if "ledger" in fn.lower() and (fn.lower().endswith(".sqlite") or fn.lower().endswith(".db")):
                        fp = os.path.join(base_d, fn)
                        if os.path.isfile(fp): return fp
        return ""
    lvl = read_props().get("level-name", "world") or "world"
    toml_p = f"{WORK_DIR}/config/ledger.toml"
    if os.path.exists(toml_p):
        try:
            with open(toml_p, "r", errors="replace") as tf:
                m_loc = re.search(r'^\s*location\s*=\s*["\']([^"\']+)["\']', tf.read(), re.M)
            if m_loc and m_loc.group(1).strip():
                loc = m_loc.group(1).strip()
                cands.append(loc if os.path.isabs(loc) else os.path.join(WORK_DIR, loc))
        except Exception: pass
    for base_d in (os.path.join(WORK_DIR, lvl), WORK_DIR):
        for parts in (("ledger.sqlite",), ("ledger.db",), ("ledger", "ledger.sqlite"), ("ledger", "ledger.db"), ("data", "ledger.sqlite"), ("data", "ledger.db")):
            cands.append(os.path.join(base_d, *parts))
    for cand in cands:
        if os.path.isfile(cand): return cand
    for base_d in (os.path.join(WORK_DIR, lvl), WORK_DIR):
        if os.path.isdir(base_d):
            for fn in sorted(os.listdir(base_d)):
                if "ledger" in fn.lower() and (fn.lower().endswith(".sqlite") or fn.lower().endswith(".db")):
                    fp = os.path.join(base_d, fn)
                    if os.path.isfile(fp): return fp
    return ""

def _parse_ledger_ts(t_raw):
    if isinstance(t_raw, (int, float)):
        return float(t_raw) / 1000.0 if t_raw > 1e12 else float(t_raw)
    s = str(t_raw or "").strip()
    if not s:
        return None
    if re.fullmatch(r"\d+(\.\d+)?", s):
        v = float(s)
        return v / 1000.0 if v > 1e12 else v
    norm = s.replace("T", " ").replace("Z", "")
    for fmt in ("%Y-%m-%d %H:%M:%S.%f", "%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M"):
        try:
            return datetime.datetime.strptime(norm[:26], fmt).timestamp()
        except ValueError:
            continue
    return None

def api_ledger_query(player_q="", action_q="all", limit=200, players_only=False, window_min=15, backup_name=""):
    try:
        win_min = max(1, min(1440, int(window_min or 15)))
    except Exception:
        win_min = 15
    try:
        lim = max(1, min(500, int(limit or 200)))
    except Exception:
        lim = 200
    bk_clean = str(backup_name or "").strip()
    bk_meta = None
    world_base = None
    if bk_clean:
        lvl = read_props().get("level-name", "world") or "world"
        bk_meta = _get_backup_meta_by_name(bk_clean)
        world_base = _ensure_backup_world_extracted(lvl, bk_meta)
        db_path = _find_ledger_db(world_base=world_base)
        if not db_path:
            return {
                "available": False,
                "db_path": world_base or bk_meta["name"],
                "events": [],
                "window_min": win_min,
                "backup_name": bk_meta["name"],
                "total_in_window": 0,
                "note": f"No Ledger SQLite DB was bundled inside backup '{bk_meta['name']}'. New backups automatically include a consistent ledger_snapshot.sqlite.",
            }
    else:
        db_path = _find_ledger_db()
        if not db_path:
            return {
                "available": False,
                "db_path": "",
                "events": [],
                "window_min": win_min,
                "backup_name": None,
                "total_in_window": 0,
                "note": "Ledger SQLite DB not created yet (join/interact in world or check INCLUDE_LEDGER=True).",
            }
    pq = str(player_q or "").strip().lower()
    aq = str(action_q or "all").strip().lower()
    events = []
    total_in_window = 0
    anchor_ts = None
    conn = None
    try:
        conn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True, timeout=4.0)
        cur = conn.cursor()
        tables = {r[0].lower(): r[0] for r in cur.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
        act_tbl = tables.get("actions")
        if not act_tbl:
            return {
                "available": True,
                "db_path": db_path,
                "events": [],
                "window_min": win_min,
                "backup_name": bk_meta["name"] if bk_meta else None,
                "total_in_window": 0,
                "note": "Ledger actions table not initialized yet.",
            }

        def _cols(tname):
            return {r[1].lower(): r[1] for r in cur.execute(f'PRAGMA table_info("{tname}")').fetchall()}
        def _load_lookup(cands, name_cols):
            for tn in cands:
                real_t = tables.get(tn)
                if not real_t: continue
                tc = _cols(real_t)
                id_c = tc.get("id")
                val_c = next((tc[c] for c in name_cols if c in tc), None)
                if id_c and val_c:
                    return {row[0]: str(row[1]) for row in cur.execute(f'SELECT "{id_c}", "{val_c}" FROM "{real_t}"').fetchall()}
            return {}
        def _first_col(d, *keys):
            for k in keys:
                if k in d and d[k] is not None:
                    return d[k]
            return None

        p_map = _load_lookup(("players",), ("player_name", "name", "player"))
        s_map = _load_lookup(("sources", "source_identifiers"), ("name", "source", "source_name", "identifier"))
        w_map = _load_lookup(("worlds",), ("identifier", "world", "name"))
        a_map = _load_lookup(("action_identifiers", "actionidentifiers"), ("action_identifier", "identifier", "name", "action"))
        o_map = _load_lookup(("object_identifiers", "objectidentifiers"), ("identifier", "object", "name"))
        ac = _cols(act_tbl)
        id_c = ac.get("id") or "id"
        rows = cur.execute(f'SELECT * FROM "{act_tbl}" ORDER BY "{id_c}" DESC LIMIT 5000').fetchall()
        col_names = [d[0].lower() for d in cur.description]
        parsed_rows = []
        latest_ev_ts = None
        for row in rows:
            rd = dict(zip(col_names, row))
            t_raw = rd.get("timestamp") if rd.get("timestamp") is not None else rd.get("time")
            ev_ts = _parse_ledger_ts(t_raw)
            if ev_ts is not None and (latest_ev_ts is None or ev_ts > latest_ev_ts):
                latest_ev_ts = ev_ts
            parsed_rows.append((rd, ev_ts, t_raw))

        # Anchor window to current time on live queries, or latest recorded event inside backup archive
        if bk_meta:
            anchor_ts = latest_ev_ts if latest_ev_ts is not None else float(bk_meta["mtime"])
        else:
            anchor_ts = time.time()
        min_ts = anchor_ts - (win_min * 60.0)
        max_ts = anchor_ts + 60.0

        for rd, ev_ts, t_raw in parsed_rows:
            if ev_ts is not None:
                if ev_ts < min_ts or ev_ts > max_ts:
                    continue
            raw_act = _first_col(rd, "action_id", "action_type", "action", "type")
            act_str = a_map.get(raw_act, str(raw_act if raw_act is not None else "action"))
            raw_pl = _first_col(rd, "source_player", "source_player_id", "player_id", "player")
            raw_src = _first_col(rd, "source", "source_id", "source_name")
            if raw_pl is not None:
                pl_str = p_map.get(raw_pl, f"Player#{raw_pl}")
                is_player = True
            else:
                src_raw = s_map.get(raw_src) if raw_src is not None else None
                pl_str = f"@{_fmt_mc_id(src_raw)}" if src_raw else (f"@Source#{raw_src}" if raw_src is not None else "@Environment")
                is_player = False
            if is_player and pl_str.lower() == "playitprobe" and pq != "playitprobe":
                continue
            if players_only and not is_player:
                continue
            raw_w = _first_col(rd, "world_id", "world")
            w_str = w_map.get(raw_w, str(raw_w if raw_w is not None else "overworld")).replace("minecraft:", "")
            raw_obj = _first_col(rd, "object_id", "object_name", "object")
            raw_old = _first_col(rd, "old_object_id", "old_object_name", "old_object")
            obj_str = o_map.get(raw_obj, str(raw_obj if raw_obj is not None else ""))
            old_str = o_map.get(raw_old, str(raw_old if raw_old is not None else ""))
            if pq and pq not in pl_str.lower(): continue
            if aq and aq != "all" and aq not in act_str.lower(): continue
            total_in_window += 1
            if len(events) >= lim:
                continue
            if ev_ts is not None:
                t_str = datetime.datetime.fromtimestamp(ev_ts).strftime("%Y-%m-%d %H:%M:%S")
            else:
                t_str = str(t_raw or "")[:19].replace("T", " ")
            events.append({
                "id": int(rd.get(id_c.lower()) or 0),
                "time": t_str,
                "action": act_str,
                "player": pl_str,
                "is_player": is_player,
                "world": w_str,
                "x": int(rd.get("x") or 0), "y": int(rd.get("y") or 0), "z": int(rd.get("z") or 0),
                "object": _fmt_mc_id(obj_str) if obj_str else "",
                "old_object": _fmt_mc_id(old_str) if old_str else "",
                "rolled_back": bool(rd.get("rolled_back") or rd.get("rolledback")),
            })
    finally:
        if conn is not None: conn.close()
    return {
        "available": True,
        "db_path": db_path,
        "events": events,
        "window_min": win_min,
        "backup_name": bk_meta["name"] if bk_meta else None,
        "total_in_window": total_in_window,
        "window_anchor": datetime.datetime.fromtimestamp(anchor_ts).strftime("%Y-%m-%d %H:%M:%S") if anchor_ts is not None else "",
    }

def _sync_mod_drive(filename, remove=False):
    if not os.path.ismount("/content/drive"): return
    d_mods = f"{DRIVE_DIR}/mods"
    os.makedirs(d_mods, exist_ok=True)
    src_p, dst_p = f"{MODS_DIR}/{filename}", f"{d_mods}/{filename}"
    if remove:
        if os.path.exists(dst_p): os.remove(dst_p)
    elif os.path.exists(src_p):
        shutil.copy2(src_p, dst_p)

def api_mods_search(q=""):
    params = {"facets": '[["versions:26.3"],["categories:fabric"]]', "limit": "12", "index": "relevance" if q.strip() else "downloads"}
    if q.strip(): params["query"] = q.strip()
    r = requests.get("https://api.modrinth.com/v2/search", params=params, headers=HEADERS, timeout=15)
    r.raise_for_status()
    managed = _read_json(MANAGED_FILE, {})
    installed_slugs = {k.lower() for k in managed.keys()}
    if os.path.isdir(MODS_DIR):
        for fn in os.listdir(MODS_DIR):
            if fn.endswith(".jar") or fn.endswith(".jar.disabled"):
                installed_slugs.add(fn.split("-")[0].lower())
    results = []
    for h in r.json().get("hits", []):
        sl = str(h.get("slug") or "")
        results.append({
            "project_id": str(h.get("project_id") or ""),
            "slug": sl,
            "title": str(h.get("title") or sl),
            "description": str(h.get("description") or "")[:180],
            "downloads": int(h.get("downloads") or 0),
            "icon_url": str(h.get("icon_url") or ""),
            "installed": sl.lower() in installed_slugs,
        })
    return {"results": results}

def api_mods_install(slug):
    clean_slug = re.sub(r"[^A-Za-z0-9_-]", "", str(slug or "").strip())
    if not clean_slug: raise ValueError("Provide a valid Modrinth mod slug.")
    vers = requests.get(f"https://api.modrinth.com/v2/project/{clean_slug}/version",
                        params={"loaders": '["fabric"]', "game_versions": '["26.3"]', "include_changelog": "false"}, headers=HEADERS, timeout=20).json()
    elig = [v for v in (vers if isinstance(vers, list) else []) if "26.3" in v.get("game_versions", []) and "fabric" in v.get("loaders", []) and v.get("files")]
    if not elig: raise RuntimeError(f"No MC 26.3 Fabric release found for '{clean_slug}'.")
    rank = {"release": 0, "beta": 1, "alpha": 2}
    br = min(rank.get(v.get("version_type", "alpha"), 9) for v in elig)
    chosen = sorted([v for v in elig if rank.get(v.get("version_type", "alpha"), 9) == br], key=lambda v: v.get("date_published", ""), reverse=True)[0]
    prim = next((f for f in chosen["files"] if f.get("primary") and f["filename"].endswith(".jar")), chosen["files"][0])
    fn, url, exp = prim["filename"], prim["url"], prim.get("hashes", {}).get("sha512", "")
    os.makedirs(MODS_DIR, exist_ok=True)
    tgt = f"{MODS_DIR}/{fn}"
    tmp_m = tgt + ".tmp"
    try:
        with requests.get(url, headers=HEADERS, stream=True, timeout=60) as dr:
            dr.raise_for_status()
            with open(tmp_m, "wb") as out:
                for ch in dr.iter_content(262144):
                    if ch: out.write(ch)
        if exp:
            h = hashlib.sha512()
            with open(tmp_m, "rb") as hf:
                for ch in iter(lambda: hf.read(262144), b""): h.update(ch)
            if h.hexdigest() != exp: raise RuntimeError(f"SHA-512 checksum mismatch for {fn}")
        os.replace(tmp_m, tgt)
    finally:
        if os.path.exists(tmp_m): os.remove(tmp_m)
    managed = _read_json(MANAGED_FILE, {})
    old_fn = managed.get(clean_slug, {}).get("filename") if isinstance(managed.get(clean_slug), dict) else None
    if old_fn and old_fn != fn:
        for stale in (old_fn, old_fn + ".disabled"):
            if os.path.exists(f"{MODS_DIR}/{stale}"): os.remove(f"{MODS_DIR}/{stale}")
            _sync_mod_drive(stale, remove=True)
    managed[clean_slug] = {"project_id": chosen.get("project_id", ""), "filename": fn, "version_type": chosen.get("version_type", "release")}
    _write_json(MANAGED_FILE, managed, indent=2)
    _sync_mod_drive(fn, remove=False)
    _cache["t_slow"] = 0.0
    return f"Installed {fn} (26.3 Fabric). Restart server to load.", "#34d399"

def api_mods_toggle(filename):
    fn = os.path.basename(str(filename or "").strip())
    if not fn or not (fn.endswith(".jar") or fn.endswith(".jar.disabled")): raise ValueError("Invalid mod filename.")
    if fn.lower().startswith("fabric-api"): raise ValueError("fabric-api is required by all mods and cannot be disabled.")
    src_p = f"{MODS_DIR}/{fn}"
    if not os.path.exists(src_p): raise FileNotFoundError(f"Mod file not found: {fn}")
    new_fn = f"{fn}.disabled" if fn.endswith(".jar") else fn[:-9]
    os.replace(src_p, f"{MODS_DIR}/{new_fn}")
    _sync_mod_drive(fn, remove=True)
    _sync_mod_drive(new_fn, remove=False)
    _cache["t_slow"] = 0.0
    return f"{'Disabled' if new_fn.endswith('.disabled') else 'Enabled'} {new_fn} (restart server to apply).", "#fbbf24" if new_fn.endswith(".disabled") else "#34d399"

def api_mods_remove(filename):
    fn = os.path.basename(str(filename or "").strip())
    if not fn or not (fn.endswith(".jar") or fn.endswith(".jar.disabled")): raise ValueError("Invalid mod filename.")
    if fn.lower().startswith("fabric-api"): raise ValueError("fabric-api is core and cannot be removed.")
    tgt = f"{MODS_DIR}/{fn}"
    if not os.path.exists(tgt): raise FileNotFoundError(f"Mod file not found: {fn}")
    os.remove(tgt)
    _sync_mod_drive(fn, remove=True)
    managed = _read_json(MANAGED_FILE, {})
    for k in [mk for mk, mv in managed.items() if isinstance(mv, dict) and mv.get("filename") in (fn, fn.removesuffix(".disabled"))]:
        managed.pop(k, None)
    _write_json(MANAGED_FILE, managed, indent=2)
    _cache["t_slow"] = 0.0
    return f"Removed {fn}. Restart server to apply.", "#fbbf24"

def api_get_snapshots():
    snaps = []
    if os.path.isdir(SNAPSHOT_DIR):
        for fn in sorted([f for f in os.listdir(SNAPSHOT_DIR) if f.endswith(".tar.gz")], key=lambda x: os.path.getmtime(f"{SNAPSHOT_DIR}/{x}"), reverse=True):
            fp = f"{SNAPSHOT_DIR}/{fn}"
            tier = _snapshot_tier_from_name(fn)
            snaps.append({
                "name": fn,
                "time": datetime.datetime.fromtimestamp(os.path.getmtime(fp)).strftime("%Y-%m-%d %H:%M"),
                "size_mb": round(os.path.getsize(fp)/1048576, 1),
                "tier": tier,
                "tier_label": _snapshot_tier_label(tier),
            })
    return {"snapshots": snaps}

def api_get_snapshot_path(name):
    clean = str(name or "").strip()
    if not clean or os.path.basename(clean) != clean or "/" in clean or "\\" in clean or ".." in clean or "\x00" in clean or not clean.endswith(".tar.gz"):
        raise ValueError("Invalid snapshot.")
    real_dir = os.path.realpath(SNAPSHOT_DIR)
    real_path = os.path.realpath(os.path.join(real_dir, clean))
    if os.path.commonpath([real_dir, real_path]) != real_dir or real_path == real_dir:
        raise ValueError("Invalid snapshot.")
    if not os.path.isfile(real_path):
        raise FileNotFoundError("Snapshot not found.")
    return clean, real_path

def api_restore_snapshot(name):
    _, snap_path = api_get_snapshot_path(name)
    if subprocess.run(["tar", "-tzf", snap_path], capture_output=True).returncode != 0: raise RuntimeError("Snapshot integrity failed!")
    lvl = read_props().get("level-name", "world") or "world"
    with action_lock:
        if is_up("mc"):
            send_cmd("save-all"); time.sleep(2); send_cmd("stop")
            for _ in range(60):
                if not is_up("mc"): break
                time.sleep(1)
            if is_up("mc"): raise TimeoutError("Server did not stop in 60s.")
        tmp_safety = _create_temp_world_archive(lvl)
        _commit_snapshot(tmp_safety, lvl, is_pre_restore=True)
        wpath = f"{WORK_DIR}/{lvl}"
        if os.path.isdir(wpath): shutil.rmtree(wpath)
        subprocess.run(["tar", "-xzf", snap_path, "-C", WORK_DIR], check=True)
        sync_drive("snapshot_restore")
    start_srv()
    return f"Restored {name} & restarted server!", "#34d399"

pop_httpd, cf_proc = None, None
pop_token = secrets.token_urlsafe(18)
viewer_token = secrets.token_urlsafe(16)

def _auth_role(tok):
    if tok and hmac.compare_digest(tok, pop_token): return "admin"
    if tok and hmac.compare_digest(tok, viewer_token): return "viewer"
    return None

_auth_lock = threading.Lock()
_auth_failures = {}
_AUTH_MAX_ATTEMPTS = 5
_AUTH_BASE_LOCKOUT_S = 30.0
_AUTH_GLOBAL_KEY = "__global__"

def _verify_master_pin(client_key, entered_pin):
    master = _get_master_pin()
    now = time.time()
    with _auth_lock:
        if len(_auth_failures) > 256:
            stale = [k for k, v in _auth_failures.items() if k != _AUTH_GLOBAL_KEY and v.get("locked_until", 0.0) < now - 600.0]
            for k in stale: _auth_failures.pop(k, None)
        for key in (client_key, _AUTH_GLOBAL_KEY):
            rec = _auth_failures.get(key)
            if rec and rec.get("locked_until", 0.0) > now:
                retry_s = max(1, int(math.ceil(rec["locked_until"] - now)))
                return False, 429, {"ok": False, "msg": f"Too many incorrect PIN attempts. Try again in {retry_s}s.", "retry_after": retry_s, "attempts_left": 0}
    if not master:
        return True, 200, {"ok": True, "pin_required": False}
    if hmac.compare_digest(str(entered_pin or ""), master):
        with _auth_lock:
            _auth_failures.pop(client_key, None)
            _auth_failures.pop(_AUTH_GLOBAL_KEY, None)
        return True, 200, {"ok": True, "pin_required": True}
    with _auth_lock:
        c_rec = _auth_failures.setdefault(client_key, {"count": 0, "locked_until": 0.0})
        c_rec["count"] += 1
        g_rec = _auth_failures.setdefault(_AUTH_GLOBAL_KEY, {"count": 0, "locked_until": 0.0})
        g_rec["count"] += 1
        if c_rec["count"] >= _AUTH_MAX_ATTEMPTS:
            mult = min(8, 2 ** max(0, (c_rec["count"] - _AUTH_MAX_ATTEMPTS) // _AUTH_MAX_ATTEMPTS))
            lock_s = _AUTH_BASE_LOCKOUT_S * mult
            c_rec["locked_until"] = now + lock_s
            return False, 429, {"ok": False, "msg": f"Too many incorrect PIN attempts. Locked for {int(lock_s)}s.", "retry_after": int(lock_s), "attempts_left": 0}
        if g_rec["count"] >= _AUTH_MAX_ATTEMPTS * 3:
            g_rec["locked_until"] = now + _AUTH_BASE_LOCKOUT_S
            return False, 429, {"ok": False, "msg": f"Too many failed attempts globally. Locked for {int(_AUTH_BASE_LOCKOUT_S)}s.", "retry_after": int(_AUTH_BASE_LOCKOUT_S), "attempts_left": 0}
        left = max(0, _AUTH_MAX_ATTEMPTS - c_rec["count"])
        return False, 403, {"ok": False, "msg": f"Incorrect Master PIN ({left} attempt{'s' if left != 1 else ''} left).", "attempts_left": left}

class _PopHandler(BaseHTTPRequestHandler):
    def _client_key(self):
        fwd = (self.headers.get("CF-Connecting-IP") or self.headers.get("X-Forwarded-For") or "").split(",")[0].strip()
        return fwd or (self.client_address[0] if self.client_address else "unknown")
    def log_message(self, *args): pass
    def _cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Expose-Headers", "Content-Disposition, Content-Length")
    def _send(self, code, body, ctype="application/json"):
        raw = body.encode("utf-8") if isinstance(body, str) else body
        self.send_response(code); self.send_header("Content-Type", f"{ctype}; charset=utf-8")
        self._cors_headers(); self.send_header("Cache-Control", "no-store"); self.send_header("X-Robots-Tag", "noindex, nofollow")
        self.send_header("Content-Length", str(len(raw))); self.end_headers(); self.wfile.write(raw)
    def do_OPTIONS(self):
        self.send_response(204); self._cors_headers(); self.send_header("Access-Control-Max-Age", "86400"); self.end_headers()

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        qs = urllib.parse.parse_qs(u.query)
        tok = qs.get("k", [""])[0]
        role = _auth_role(tok)
        if not role: return self._send(403, "Forbidden", "text/plain")
        if u.path == "/":
            base_api = state["popout_base"] or f"https://{self.headers.get('Host', '')}"
            redir = f"{_get_site_url_secret()}/#api={urllib.parse.quote(base_api, safe='')}&k={urllib.parse.quote(tok, safe='')}"
            self.send_response(302); self.send_header("Location", redir); self.send_header("Cache-Control", "no-store"); self.end_headers(); return
        if u.path == "/api/auth/check":
            mc_up = is_up("mc")
            return self._send(200, json.dumps({
                "ok": True,
                "role": role,
                "pin_required": bool(_get_master_pin()),
                "api_version": 12,
                "status": "ONLINE" if mc_up else "OFFLINE",
                "host": state.get("popout_base") or "",
            }))
        if u.path == "/api/state":
            try: req_l = int(qs.get("lines", ["0"])[0] or 0) or None
            except Exception: req_l = None
            return self._send(200, json.dumps(collect_state(role, log_limit=req_l)))
        if u.path == "/api/players/overview":
            try:
                bk_param = qs.get("backup", [""])[0]
                if bk_param and role != "admin":
                    return self._send(403, json.dumps({"msg": "Admin role required to inspect backup archives."}))
                return self._send(200, json.dumps(api_players_overview(backup_name=bk_param)))
            except FileNotFoundError as exc: return self._send(404, json.dumps({"msg": str(exc)}))
            except ValueError as exc: return self._send(400, json.dumps({"msg": str(exc)}))
        if u.path == "/api/player":
            try:
                bk_param = qs.get("backup", [""])[0]
                if bk_param and role != "admin":
                    return self._send(403, json.dumps({"msg": "Admin role required to inspect backup archives."}))
                detail = api_player_detail(qs.get("uuid", [""])[0], qs.get("name", [""])[0], qs.get("sync", ["0"])[0] == "1", backup_name=bk_param)
                return self._send(200, json.dumps(detail))
            except FileNotFoundError as exc: return self._send(404, json.dumps({"msg": str(exc)}))
            except ValueError as exc: return self._send(400, json.dumps({"msg": str(exc)}))
        if u.path in ("/api/map", "/api/radar"):
            try:
                bk_param = qs.get("backup", [""])[0]
                if bk_param and role != "admin":
                    return self._send(403, json.dumps({"msg": "Admin role required to inspect backup archives."}))
                return self._send(200, json.dumps(api_radar(
                    sync_live=(qs.get("sync", ["0"])[0] == "1"),
                    source_in=qs.get("source", ["live"])[0],
                    flush_world=(role == "admin" and qs.get("flush", ["0"])[0] == "1"),
                    backup_name=bk_param,
                )))
            except FileNotFoundError as exc: return self._send(404, json.dumps({"msg": str(exc)}))
            except ValueError as exc: return self._send(400, json.dumps({"msg": str(exc)}))
        if u.path == "/api/map/block":
            try:
                bk_param = qs.get("backup", [""])[0]
                if bk_param and role != "admin":
                    return self._send(403, json.dumps({"msg": "Admin role required to inspect backup archives."}))
                binfo = api_map_block(qs.get("dim", ["overworld"])[0], qs.get("x", ["0"])[0], qs.get("z", ["0"])[0], qs.get("source", ["live"])[0], qs.get("y", [None])[0], backup_name=bk_param)
                return self._send(200, json.dumps(binfo))
            except FileNotFoundError as exc: return self._send(404, json.dumps({"msg": str(exc)}))
            except Exception as exc: return self._send(400, json.dumps({"msg": str(exc)}))
        if u.path == "/api/map/atlas":
            try:
                apng = api_map_atlas()
                self.send_response(200); self.send_header("Content-Type", "image/png")
                self._cors_headers(); self.send_header("Cache-Control", "public, max-age=86400")
                self.send_header("Content-Length", str(len(apng))); self.end_headers(); self.wfile.write(apng); return
            except Exception as exc: return self._send(500, json.dumps({"msg": str(exc)}))
        if u.path == "/api/map/mesh":
            try:
                src_param = qs.get("source", ["live"])[0]
                bk_param = qs.get("backup", [""])[0]
                if bk_param and role != "admin":
                    return self._send(403, json.dumps({"msg": "Admin role required to inspect backup archives."}))
                has_rev = bool(qs.get("rev", [""])[0].strip())
                gz_b = api_map_mesh(qs.get("dim", ["overworld"])[0], qs.get("px", ["0"])[0], qs.get("pz", ["0"])[0], source_in=src_param, backup_name=bk_param)
                self.send_response(200); self.send_header("Content-Type", "application/octet-stream")
                self.send_header("Content-Encoding", "gzip")
                self._cors_headers(); self.send_header("Cache-Control", "public, max-age=3600" if (has_rev or bk_param) else "public, max-age=15")
                self.send_header("Content-Length", str(len(gz_b))); self.end_headers(); self.wfile.write(gz_b); return
            except FileNotFoundError as exc: return self._send(404, json.dumps({"msg": str(exc)}))
            except ValueError as exc: return self._send(400, json.dumps({"msg": str(exc)}))
            except Exception as exc: return self._send(422, json.dumps({"msg": str(exc)}))
        if u.path in ("/api/map/tile", "/api/map/height"):
            try:
                src_param = qs.get("source", ["live"])[0]
                bk_param = qs.get("backup", [""])[0]
                if bk_param and role != "admin":
                    return self._send(403, json.dumps({"msg": "Admin role required to inspect backup archives."}))
                has_rev = bool(qs.get("rev", [""])[0].strip())
                fn_map = api_map_height if u.path == "/api/map/height" else api_map_tile
                png_b = fn_map(qs.get("dim", ["overworld"])[0], qs.get("rx", ["0"])[0], qs.get("rz", ["0"])[0], source_in=src_param, backup_name=bk_param)
                self.send_response(200); self.send_header("Content-Type", "image/png")
                self._cors_headers(); self.send_header("Cache-Control", "public, max-age=3600" if (has_rev or bk_param) else "public, max-age=15")
                self.send_header("Content-Length", str(len(png_b))); self.end_headers(); self.wfile.write(png_b); return
            except FileNotFoundError as exc: return self._send(404, json.dumps({"msg": str(exc)}))
            except ValueError as exc: return self._send(400, json.dumps({"msg": str(exc)}))
            except Exception as exc: return self._send(422, json.dumps({"msg": str(exc)}))
        if u.path == "/api/spark":
            return self._send(200, json.dumps(api_spark_report(trigger_live=(role == "admin" and qs.get("live", ["0"])[0] == "1"))))
        if role != "admin":
            return self._send(403, json.dumps({"msg": "Read-only viewer token cannot access admin endpoints.", "col": "#f87171"}))
        if u.path == "/api/settings": return self._send(200, json.dumps(api_get_settings()))
        if u.path == "/api/snapshots": return self._send(200, json.dumps(api_get_snapshots()))
        if u.path == "/api/snapshots/download":
            req_name = qs.get("name", [""])[0]
            check_only = qs.get("check", ["0"])[0] == "1"
            headers_sent = False
            try:
                clean_fn, snap_path = api_get_snapshot_path(req_name)
                safe_fn = re.sub(r"[^A-Za-z0-9._-]", "_", clean_fn)
                with open(snap_path, "rb") as sf:
                    fsize = os.fstat(sf.fileno()).st_size
                    if check_only:
                        return self._send(200, json.dumps({"ok": True, "name": clean_fn, "size_bytes": fsize}))
                    self.send_response(200)
                    self.send_header("Content-Type", "application/octet-stream")
                    self.send_header("Content-Disposition", f'attachment; filename="{safe_fn}"; filename*=UTF-8\'\'{urllib.parse.quote(clean_fn)}')
                    self.send_header("Content-Length", str(fsize))
                    self._cors_headers()
                    self.send_header("Cache-Control", "no-store")
                    self.send_header("X-Robots-Tag", "noindex, nofollow")
                    self.send_header("X-Content-Type-Options", "nosniff")
                    self.end_headers()
                    headers_sent = True
                    while True:
                        chunk = sf.read(262144)
                        if not chunk: break
                        self.wfile.write(chunk)
                return
            except (BrokenPipeError, ConnectionResetError): return
            except FileNotFoundError as exc:
                if not headers_sent: return self._send(404, json.dumps({"msg": str(exc), "col": "#f87171"}))
            except ValueError as exc:
                if not headers_sent: return self._send(400, json.dumps({"msg": str(exc), "col": "#f87171"}))
            except Exception as exc:
                if not headers_sent: return self._send(500, json.dumps({"msg": f"Download failed: {exc}", "col": "#f87171"}))
            return
        if u.path == "/api/schedules": return self._send(200, json.dumps(api_get_schedules()))
        if u.path == "/api/ledger":
            try:
                return self._send(200, json.dumps(api_ledger_query(
                    qs.get("player", [""])[0],
                    qs.get("action", ["all"])[0],
                    qs.get("limit", ["200"])[0],
                    qs.get("only_players", ["0"])[0] == "1",
                    window_min=qs.get("window_min", ["15"])[0],
                    backup_name=qs.get("backup", [""])[0],
                )))
            except FileNotFoundError as exc: return self._send(404, json.dumps({"msg": str(exc)}))
            except ValueError as exc: return self._send(400, json.dumps({"msg": str(exc)}))
            except Exception as exc: return self._send(400, json.dumps({"msg": str(exc)}))
        if u.path == "/api/mods/search":
            try: return self._send(200, json.dumps(api_mods_search(qs.get("q", [""])[0])))
            except Exception as exc: return self._send(400, json.dumps({"msg": str(exc)}))
        return self._send(404, "Not found", "text/plain")

    def do_POST(self):
        u = urllib.parse.urlparse(self.path)
        tok = urllib.parse.parse_qs(u.query).get("k", [""])[0]
        role = _auth_role(tok)
        if not role:
            return self._send(403, json.dumps({"msg": "Forbidden: invalid bridge token.", "col": "#f87171"}))
        try:
            n = int(self.headers.get("Content-Length") or 0)
            req = json.loads(self.rfile.read(n).decode("utf-8") or "{}")
            if not isinstance(req, dict): raise ValueError("JSON body must be an object.")
        except Exception as exc:
            return self._send(400, json.dumps({"msg": f"Invalid JSON request: {exc}", "col": "#f87171"}))
        if u.path == "/api/auth/verify":
            if role == "viewer":
                return self._send(200, json.dumps({"ok": True, "role": "viewer", "pin_required": False}))
            ok, code, payload = _verify_master_pin(self._client_key(), req.get("pin", ""))
            payload["role"] = role
            return self._send(code, json.dumps(payload))
        if role != "admin":
            return self._send(403, json.dumps({"msg": "Read-only friend link cannot modify the server.", "col": "#f87171"}))
        try:
            if u.path == "/api/action": msg, col = run_action_name(req.get("action", ""), req.get("cmd", ""))
            elif u.path == "/api/settings": msg, col = api_save_settings(req)
            elif u.path == "/api/restore_snapshot": msg, col = api_restore_snapshot(req.get("name", ""))
            elif u.path == "/api/waypoints": msg, col = api_save_waypoint(req)
            elif u.path == "/api/map/trails": msg, col = api_map_trails(req)
            elif u.path == "/api/schedules": msg, col = api_save_schedules(req)
            elif u.path == "/api/mods/install": msg, col = api_mods_install(req.get("slug", ""))
            elif u.path == "/api/mods/toggle": msg, col = api_mods_toggle(req.get("file", ""))
            elif u.path == "/api/mods/remove": msg, col = api_mods_remove(req.get("file", ""))
            else: return self._send(404, json.dumps({"msg": "Not found", "col": "#f87171"}))
        except Exception as exc: msg, col = f"Error: {exc}", "#f87171"
        state["status_msg"], state["status_col"] = msg, col
        return self._send(200, json.dumps({"msg": msg, "col": col}))

pop_port = 0
def _ensure_cloudflared_bin():
    cf_bin = "/usr/local/bin/cloudflared"
    if not os.path.exists(cf_bin):
        print("[WebPanel] Downloading cloudflared...")
        subprocess.run(["curl", "-fsSL", "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64", "-o", cf_bin], check=True)
        os.chmod(cf_bin, 0o755)
    return cf_bin

def start_cloudflare_tunnel(port, max_attempts=3):
    global cf_proc
    if not port or not tunnel_lock.acquire(blocking=False): return False
    try:
        try: cf_bin = _ensure_cloudflared_bin()
        except Exception as exc:
            state["popout_note"] = f"cloudflared download failed ({exc})"
            return False
        profiles = [("--protocol", "http2"), ("--protocol", "http2"), ()][:max_attempts]
        for idx, extra_args in enumerate(profiles, 1):
            if state.get("exit_loop") or state.get("shutdown_at"): return False
            label = "HTTP/2" if extra_args else "Auto/QUIC"
            print(f"[WebPanel] Starting Cloudflare {label} tunnel (attempt {idx}/{len(profiles)})...")
            if cf_proc and cf_proc.poll() is None:
                try: cf_proc.terminate(); cf_proc.wait(timeout=3)
                except Exception: pass
            cf_log = "/tmp/cf_popout.log"
            if os.path.exists(cf_log): os.remove(cf_log)
            cf_fh = open(cf_log, "w", buffering=1)
            try:
                cf_proc = subprocess.Popen([cf_bin, "tunnel", "--no-autoupdate", *extra_args, "--url", f"http://127.0.0.1:{port}"], stdout=cf_fh, stderr=subprocess.STDOUT)
            finally:
                cf_fh.close()
            found_url = ""
            for _ in range(45):
                if state.get("exit_loop") or state.get("shutdown_at"): break
                if os.path.exists(cf_log):
                    with open(cf_log, "r", errors="replace") as lf: log_c = lf.read()
                    m_cf = re.search(r"https://[a-z0-9-]+\.trycloudflare\.com", log_c)
                    if m_cf: found_url = m_cf.group(0); break
                    if cf_proc.poll() is not None: break
                time.sleep(0.4)
            if found_url and not (state.get("exit_loop") or state.get("shutdown_at")):
                state["popout_base"] = found_url
                state["popout_url"] = f"{found_url}/?k={urllib.parse.quote(pop_token)}"
                state["popout_note"] = "Cloudflare active."
                return True
            if cf_proc and cf_proc.poll() is None:
                try: cf_proc.terminate()
                except Exception: pass
            if state.get("exit_loop") or state.get("shutdown_at"): return False
            time.sleep(1.5)
        return False
    finally:
        tunnel_lock.release()

def _encrypt_gist_payload(obj, pin=None):
    use_pin = str(pin if pin is not None else _get_master_pin())
    salt, iv = os.urandom(16), os.urandom(12)
    key = hashlib.pbkdf2_hmac("sha256", use_pin.encode("utf-8"), salt, 100_000, dklen=32)
    pt = json.dumps(obj, separators=(",", ":")).encode("utf-8")
    ct = AESGCM(key).encrypt(iv, pt, None)
    return {"v": 1, "salt": base64.b64encode(salt).decode(), "iv": base64.b64encode(iv).decode(), "ct": base64.b64encode(ct).decode()}

def _collect_gist_snapshot():
    try:
        st = collect_state(role="admin", log_limit=350)
        snap = {
            "recordedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "apiUrl": state.get("popout_base") or "",
            "state": st,
        }
        for key, fn in (
            ("playersOverview", api_players_overview),
            ("radar", lambda: api_radar(False)),
            ("settings", api_get_settings),
            ("snapshots", lambda: api_get_snapshots().get("snapshots", [])),
            ("schedules", api_get_schedules),
        ):
            try:
                snap[key] = fn()
            except Exception:
                pass
        return snap
    except Exception:
        return None

def sync_gist_snapshot():
    gid, gtok, gpin = clean_gist(_get_gist_id()), _get_gist_token(), _get_master_pin()
    if not (gid and gtok and gpin):
        return False
    snap = _collect_gist_snapshot()
    if not snap:
        return False
    try:
        pkg = _encrypt_gist_payload(snap)
        gr = requests.patch(
            f"https://api.github.com/gists/{gid}",
            headers={"Authorization": f"Bearer {gtok}", "Accept": "application/vnd.github+json"},
            json={"files": {"mc_snapshot.json": {"content": json.dumps(pkg)}}},
            timeout=15,
        )
        gr.raise_for_status()
        state["last_gist_snap_t"] = time.monotonic()
        return True
    except Exception:
        return False

def update_gist_endpoint(include_snapshot=True):
    base = state.get("popout_base", "")
    if not base or ".colab.dev" in base:
        return False
    gid, gtok, gpin = clean_gist(_get_gist_id()), _get_gist_token(), _get_master_pin()
    if not (gid and gtok and gpin):
        return False
    try:
        files_payload = {
            "mc_endpoint.json": {"content": json.dumps(_encrypt_gist_payload({"url": base, "k": pop_token, "ts": int(time.time())}))},
        }
        if include_snapshot:
            snap = _collect_gist_snapshot()
            if snap:
                files_payload["mc_snapshot.json"] = {"content": json.dumps(_encrypt_gist_payload(snap))}
        gr = requests.patch(
            f"https://api.github.com/gists/{gid}",
            headers={"Authorization": f"Bearer {gtok}", "Accept": "application/vnd.github+json"},
            json={"files": files_payload},
            timeout=15,
        )
        gr.raise_for_status()
        if include_snapshot and "mc_snapshot.json" in files_payload:
            state["last_gist_snap_t"] = time.monotonic()
        state["popout_note"] = "Cloudflare active. Phone App Synced!"
        return True
    except Exception as exc:
        state["popout_note"] = f"Cloudflare active. Gist error: {exc}"
        return False

if not POPOUT_MODE.startswith("Off"):
    pop_httpd = ThreadingHTTPServer(("127.0.0.1", 0), _PopHandler)
    pop_port = pop_httpd.server_address[1]
    threading.Thread(target=pop_httpd.serve_forever, daemon=True).start()

    if POPOUT_MODE.startswith(("Auto", "Cloudflare")):
        start_cloudflare_tunnel(pop_port, max_attempts=3)

    if not state["popout_base"] and POPOUT_MODE in ("Auto (Cloudflare Zen-Safe -> Colab Fallback)", "Colab Private Proxy"):
        try:
            from google.colab.output import eval_js
            p_url = eval_js(f"google.colab.kernel.proxyPort({pop_port}, {{'cache': false}})").rstrip("/")
            state["popout_base"] = p_url
            state["popout_url"] = f"{p_url}/?k={urllib.parse.quote(pop_token)}"
            state["popout_note"] = "Cloudflare failed — Colab Proxy active (Phone App CORS blocked; auto-retrying Cloudflare)."
        except Exception as exc: state["popout_note"] = f"Tunnel unavailable ({exc})"

    update_gist_endpoint()

_site_sync_lock = threading.Lock()
_site_sync_cfg_cache = {"loaded": False, "site_url": "https://mc-remote-2.aminecraftserver.workers.dev", "secret": ""}

def _load_site_sync_cfg(refresh=False):
    if _site_sync_cfg_cache["loaded"] and not refresh:
        return _site_sync_cfg_cache["site_url"], _site_sync_cfg_cache["secret"]
    site_url = (os.environ.get("MC_SITE_URL") or "").strip().rstrip("/")
    secret = (os.environ.get("MC_BOT_SYNC_SECRET") or os.environ.get("BOT_SYNC_SECRET") or "").strip()
    try:
        from google.colab import userdata
        if not site_url:
            site_url = (userdata.get("MC_SITE_URL") or "").strip().rstrip("/")
        if not secret:
            secret = (userdata.get("MC_BOT_SYNC_SECRET") or userdata.get("BOT_SYNC_SECRET") or "").strip()
    except Exception:
        pass
    if not site_url:
        site_url = str(WEB_APP_URL or "").strip().rstrip("/") or _site_sync_cfg_cache.get("site_url") or "https://mc-remote-2.aminecraftserver.workers.dev"
    if not secret and _site_sync_cfg_cache.get("secret"):
        secret = _site_sync_cfg_cache["secret"]
    _site_sync_cfg_cache["site_url"] = site_url
    _site_sync_cfg_cache["secret"] = secret
    _site_sync_cfg_cache["loaded"] = True
    return site_url, secret

def sync_bridge_to_website(force=False):
    """POST the active Cloudflare tunnel URL + session tokens to /api/bot/sync-bridge.
    Strict deduplication + backoff prevents burning Cloudflare free-tier Worker quota.
    """
    base = (state.get("popout_base") or "").strip().rstrip("/")
    if not base.startswith("https://") or ".colab.dev" in base:
        msg = "No active trycloudflare.com URL yet — wait for Cloudflare tunnel."
        state["site_sync_status"] = "pending"
        state["site_sync_msg"] = msg
        return False, msg, "#f59e0b"

    now_m = time.monotonic()
    last_url = state.get("site_sync_last_url") or ""
    last_st = state.get("site_sync_status") or "idle"
    last_try = float(state.get("site_sync_last_try") or 0.0)
    if not force:
        if last_url == base and last_st == "synced":
            return True, state.get("site_sync_msg") or "Website already synced.", "#34d399"
        if last_url == base and last_st == "rate_limited" and (now_m - last_try) < 900.0:
            return False, state.get("site_sync_msg") or "Rate-limited (429) — paused.", "#f59e0b"
        if last_url == base and last_st == "error" and (now_m - last_try) < 300.0:
            return False, state.get("site_sync_msg") or "Sync backoff active.", "#f59e0b"

    site_url, secret = _load_site_sync_cfg(refresh=(force or not _site_sync_cfg_cache.get("secret")))
    state["site_sync_url"] = site_url
    if not secret:
        msg = "Add MC_BOT_SYNC_SECRET (or BOT_SYNC_SECRET) in Colab Secrets (key icon) to sync the website."
        state["site_sync_status"] = "missing_secret"
        state["site_sync_msg"] = msg
        return False, msg, "#f59e0b"

    if not _site_sync_lock.acquire(blocking=False):
        return False, "Website sync already in progress...", "#f59e0b"

    state["site_sync_busy"] = True
    state["site_sync_last_try"] = now_m
    state["site_sync_last_url"] = base
    try:
        r = requests.post(
            f"{site_url}/api/bot/sync-bridge",
            headers={"Authorization": f"Bearer {secret}", "Content-Type": "application/json"},
            json={"apiUrl": base, "adminToken": pop_token, "viewerToken": viewer_token},
            timeout=15,
        )
        host = urllib.parse.urlparse(base).netloc or base
        ts = datetime.datetime.now().strftime("%H:%M:%S")
        if r.status_code == 200:
            try:
                body = r.json()
                host = str(body.get("host") or host)
            except Exception:
                pass
            state["site_sync_status"] = "synced"
            state["site_sync_host"] = host
            state["site_sync_at"] = ts
            msg = f"Website synced → {host} ({ts})"
            state["site_sync_msg"] = msg
            return True, msg, "#34d399"
        if r.status_code == 429:
            state["site_sync_status"] = "rate_limited"
            msg = "Website returned HTTP 429 (Cloudflare limit) — auto-retry paused 15m."
            state["site_sync_msg"] = msg
            return False, msg, "#f59e0b"
        detail = ""
        try:
            detail = (r.text or "").strip().replace("\n", " ")[:120]
        except Exception:
            pass
        state["site_sync_status"] = "error"
        msg = f"Website sync failed (HTTP {r.status_code})" + (f": {detail}" if detail else "")
        state["site_sync_msg"] = msg
        return False, msg, "#f87171"
    except Exception as exc:
        state["site_sync_status"] = "error"
        msg = f"Website sync error: {exc}"
        state["site_sync_msg"] = msg
        return False, msg, "#f87171"
    finally:
        state["site_sync_busy"] = False
        _site_sync_lock.release()

def trigger_site_sync(force=False, announce=True):
    """Run sync_bridge_to_website on a daemon thread and flag the UI to repaint."""
    if announce and state.get("site_sync_busy"):
        return
    if announce:
        state["status_msg"] = "Syncing Cloudflare tunnel to website..."
        state["status_col"] = "#2dd4bf"
        state["ui_dirty"] = True
    def _worker():
        _, msg, col = sync_bridge_to_website(force=force)
        if announce:
            state["status_msg"] = msg
            state["status_col"] = col
        state["ui_dirty"] = True
    threading.Thread(target=_worker, daemon=True).start()

if state.get("popout_base") and ".colab.dev" not in state.get("popout_base", ""):
    trigger_site_sync(force=False, announce=False)

start_discord_bot()

def _cleanup_popout():
    state["exit_loop"] = True
    if (time.monotonic() - float(state.get("last_gist_snap_t") or 0.0)) >= 4.0:
        try:
            sync_gist_snapshot()
        except Exception:
            pass
    dbot, dloop = _discord_bot_ref.get("bot"), _discord_bot_ref.get("loop")
    if dbot and dloop and not dloop.is_closed():
        try: asyncio.run_coroutine_threadsafe(dbot.close(), dloop)
        except Exception: pass
    if pop_httpd:
        try: pop_httpd.shutdown(); pop_httpd.server_close()
        except Exception: pass
    proc = cf_proc
    if proc and proc.poll() is None:
        try: proc.terminate()
        except Exception: pass
builtins._mc_popout_cleanup = _cleanup_popout

# ==============================================================================
# PHASE 5: MC 26.3 CONTROL CENTER UI + WATCHDOG LOOP
# ==============================================================================
clear_output(wait=True)
display(HTML("""<style>
.sk-shell{background:linear-gradient(180deg,#111816 0%,#0b0f0e 100%)!important;border:1px solid #232c28!important;border-radius:18px!important;padding:16px!important;box-shadow:0 16px 38px rgba(0,0,0,0.45),inset 0 1px 0 rgba(255,255,255,0.03)!important;font-family:"Plus Jakarta Sans",Inter,system-ui,-apple-system,sans-serif!important;color:#eef2f0!important;}
.sk-shell .widget-box,.sk-shell .widget-hbox,.sk-shell .widget-vbox,.sk-shell .widget-html,.sk-shell .widget-html-content{background:transparent!important;margin:0!important;}
.sk-shell .widget-html{width:100%!important;}
.sk-row{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:8px!important;margin:10px 0 0 0!important;}
.sk-row-actions{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:7px!important;margin:9px 0 0 0!important;padding:9px 10px!important;background:#0e1412!important;border:1px solid #1e2723!important;border-radius:12px!important;}
.sk-row-sub{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:6px!important;margin:8px 0 0 0!important;padding-top:8px!important;border-top:1px solid #1b2420!important;}
.sk-input{flex:1 1 280px!important;min-width:190px!important;}
.sk-input input{background:#080c0b!important;color:#eef2f0!important;border:1px solid #26312c!important;border-radius:11px!important;height:38px!important;padding:0 14px!important;font-size:12.5px!important;font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,monospace!important;box-shadow:inset 0 1px 2px rgba(0,0,0,0.35)!important;transition:border-color 0.15s ease,box-shadow 0.15s ease!important;}
.sk-input input::placeholder{color:#5e6f67!important;}
.sk-input input:focus{border-color:#14b8a6!important;box-shadow:0 0 0 3px rgba(20,184,166,0.16)!important;outline:none!important;}
.sk-shell .sk-btn{height:34px!important;line-height:32px!important;padding:0 13px!important;border-radius:10px!important;font-size:12px!important;font-weight:700!important;letter-spacing:0.01em!important;border:1px solid #26312c!important;box-shadow:none!important;cursor:pointer!important;transition:filter 0.14s ease,transform 0.1s ease,border-color 0.14s ease,box-shadow 0.14s ease!important;}
.sk-shell .sk-btn:hover{filter:brightness(1.12)!important;transform:translateY(-1px)!important;}
.sk-shell .sk-btn:active{transform:translateY(0)!important;filter:brightness(0.96)!important;}
.sk-shell .sk-teal{background:linear-gradient(180deg,#14b8a6 0%,#0d9488 100%)!important;color:#041a17!important;border-color:#2dd4bf!important;height:38px!important;padding:0 16px!important;box-shadow:0 4px 14px rgba(13,148,136,0.28)!important;}
.sk-shell .sk-teal-soft{background:#0f2926!important;color:#2dd4bf!important;border-color:#145e56!important;}
.sk-shell .sk-green{background:#0d261c!important;color:#34d399!important;border-color:#1a5a3f!important;}
.sk-shell .sk-sky{background:#0d2230!important;color:#38bdf8!important;border-color:#1b4c66!important;}
.sk-shell .sk-amber{background:#2d200a!important;color:#fbbf24!important;border-color:#6b4b12!important;}
.sk-shell .sk-red{background:#321418!important;color:#fb7185!important;border-color:#6e242e!important;}
.sk-shell .sk-ghost{background:#151d1a!important;color:#c9d4ce!important;border-color:#27332d!important;}
.sk-shell .sk-toggle-green.mod-active{background:#0d261c!important;color:#34d399!important;border-color:#1a5a3f!important;}
.sk-shell .sk-chip{height:29px!important;line-height:27px!important;padding:0 11px!important;font-size:11.5px!important;font-weight:600!important;font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,monospace!important;border-radius:8px!important;background:#101715!important;color:#94a39c!important;border-color:#222c27!important;}
.sk-shell .sk-chip:hover{color:#2dd4bf!important;border-color:#145e56!important;background:#0e211e!important;}
.sk-shell .sk-sep{display:inline-block!important;width:1px!important;height:18px!important;background:#232c28!important;margin:0 3px!important;}
.sk-hdr{display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;align-items:center;padding-bottom:12px;border-bottom:1px solid #1e2824;}
.sk-brand{display:flex;align-items:center;gap:10px;margin-right:4px;}
.sk-logo{width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,#0f332e 0%,#0b211f 100%);border:1px solid #1b5b52;display:flex;align-items:center;justify-content:center;color:#2dd4bf;font-weight:800;font-size:11.5px;letter-spacing:0.04em;font-family:"JetBrains Mono",ui-monospace,monospace;box-shadow:inset 0 1px 0 rgba(45,212,191,0.18);}
.sk-pills{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}
.sk-pill{display:inline-flex;align-items:center;gap:5px;padding:3.5px 9.5px;border-radius:999px;font-size:11px;font-weight:700;line-height:1.25;white-space:nowrap;letter-spacing:0.01em;}
.sk-link-primary{display:inline-flex;align-items:center;gap:5px;padding:6.5px 13px;border-radius:10px;background:#0d9488;color:#ffffff!important;border:1px solid #14b8a6;text-decoration:none!important;font-size:12px;font-weight:700;white-space:nowrap;box-shadow:0 4px 12px rgba(13,148,136,0.25);}
.sk-link-ghost{display:inline-flex;align-items:center;gap:5px;padding:6.5px 12px;border-radius:10px;background:#151d1a;color:#d6e0da!important;border:1px solid #27332d;text-decoration:none!important;font-size:12px;font-weight:600;white-space:nowrap;}
.sk-kpi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(142px,1fr));gap:8px;margin:11px 0;}
.sk-kpi{background:#0e1412;border:1px solid #1f2925;border-radius:12px;padding:9px 11px;min-width:0;}
.sk-kpi-lbl{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.07em;color:#6f8279;display:flex;justify-content:space-between;align-items:center;gap:4px;}
.sk-kpi-val{font-size:15px;font-weight:800;color:#eef2f0;margin-top:3px;font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums;}
.sk-kpi-sub{font-size:10.5px;color:#7d9087;margin-top:2px;font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sk-bar-track{height:4px;border-radius:999px;background:#1b2420;margin-top:5px;overflow:hidden;}
.sk-bar-fill{height:100%;border-radius:999px;transition:width 0.3s ease;}
.sk-term-wrap{background:#080c0b;border:1px solid #1e2824;border-radius:13px;overflow:hidden;}
.sk-term-hdr{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding:7px 12px;background:#111615;border-bottom:1px solid #1b2420;font-size:10.5px;font-weight:700;letter-spacing:0.08em;color:#7b8e85;text-transform:uppercase;}
.sk-term-meta{font-family:"JetBrains Mono",ui-monospace,monospace;text-transform:none;letter-spacing:0;}
.sk-log-scroll{padding:10px 12px;height:230px;overflow-y:auto;font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;line-height:1.5;white-space:pre-wrap;word-break:break-word;}
.sk-log-scroll::-webkit-scrollbar{width:7px;height:7px;}
.sk-log-scroll::-webkit-scrollbar-track{background:#0d1311;}
.sk-log-scroll::-webkit-scrollbar-thumb{background:#26322d;border-radius:99px;}
.sk-log-scroll::-webkit-scrollbar-thumb:hover{background:#35463f;}
.sk-join-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px 0;padding:7.5px 12px;border-radius:11px;background:#0e1412;border:1px solid #1f2925;font-size:11.5px;font-family:'JetBrains Mono',ui-monospace,monospace;}
.sk-toast{display:flex;align-items:center;gap:8px;margin-top:9px;padding:7.5px 12px;border-radius:10px;background:#0e1412;border:1px solid #1e2824;font-size:11.5px;font-weight:600;line-height:1.35;}
</style>"""))

def _format_mc_log_line(raw):
    esc = html.escape(raw)
    if any(k in raw for k in ("ERROR", "FATAL", "Exception", "Traceback")):
        return f"<div style='color:#fda4af;'>{esc}</div>"
    if "WARN" in raw:
        return f"<div style='color:#fcd34d;'>{esc}</div>"
    if "[DiscordBot]" in raw:
        return f"<div style='color:#7dd3fc;'>{esc}</div>"
    if any(k in raw for k in ("joined the game", "Done (", "Target tick rate")):
        return f"<div style='color:#6ee7b7;'>{esc}</div>"
    if "left the game" in raw:
        return f"<div style='color:#94a3b8;'>{esc}</div>"
    if any(k in raw for k in ("<", "System chat:")):
        return f"<div style='color:#e2e8f0;'>{esc}</div>"
    return f"<div style='color:#c7d2cc;'>{esc}</div>"

def _render_status_toast(msg, col):
    safe_msg = html.escape(str(msg or "Ready."))
    safe_col = html.escape(str(col or "#2dd4bf"))
    return (
        f"<div class='sk-toast' style='color:{safe_col};border-color:{safe_col}33;'>"
        f"<span style='width:7px;height:7px;border-radius:999px;background:{safe_col};flex:0 0 7px;'></span>"
        f"<span>{safe_msg}</span></div>"
    )

def render_colab_summary(d):
    st_c = "#34d399" if d["status"] == "ONLINE" else ("#f59e0b" if d["status"] == "BOOTING" else "#fb7185")
    bd_c = "#34d399" if "Online" in d["bedrock_state"] else "#f59e0b"
    pl_c = "#34d399" if d["playit_state"] == "Connected" else "#f59e0b"
    base_url = (state.get("popout_base") or "").strip()
    is_cf = bool(base_url) and ".colab.dev" not in base_url
    cf_host = urllib.parse.urlparse(base_url).netloc if is_cf else ("Colab Proxy" if ".colab.dev" in base_url else "Starting…")
    site_st = state.get("site_sync_status") or "idle"
    if state.get("site_sync_busy"):
        ws_pill = "<span class='sk-pill' style='background:#0f2926;color:#2dd4bf;border:1px solid #145e56;'>● Syncing Web</span>"
    elif site_st == "synced":
        ws_pill = "<span class='sk-pill' style='background:#0d261c;color:#34d399;border:1px solid #1a5a3f;'>● Web Synced</span>"
    elif site_st == "rate_limited":
        ws_pill = "<span class='sk-pill' style='background:#2d200a;color:#fbbf24;border:1px solid #6b4b12;'>● 429 Paused</span>"
    elif site_st == "missing_secret":
        ws_pill = "<span class='sk-pill' style='background:#2d200a;color:#fbbf24;border:1px solid #6b4b12;'>● Missing Sync Secret</span>"
    elif site_st == "error":
        ws_pill = "<span class='sk-pill' style='background:#321418;color:#fb7185;border:1px solid #6e242e;'>● Sync Error</span>"
    elif "Phone App Synced" in (state.get("popout_note") or ""):
        ws_pill = "<span class='sk-pill' style='background:#0d261c;color:#34d399;border:1px solid #1a5a3f;'>● Gist Synced</span>"
    elif ".colab.dev" in base_url:
        ws_pill = "<span class='sk-pill' style='background:#2d200a;color:#fbbf24;border:1px solid #6b4b12;'>⚠ Proxy Fallback</span>"
    else:
        ws_pill = "<span class='sk-pill' style='background:#151d1a;color:#94a39c;border:1px solid #27332d;'>● Ready to Sync</span>"

    sec_ok, sec_tot, sec_miss = _secrets_health()
    if sec_ok == sec_tot:
        sec_pill = f"<span class='sk-pill' title='All {sec_tot} Colab Secrets loaded safely' style='background:#0d261c;color:#34d399;border:1px solid #1a5a3f;'>Secrets {sec_ok}/{sec_tot}</span>"
    else:
        miss_txt = html.escape(", ".join(sec_miss))
        sec_pill = f"<span class='sk-pill' title='Missing in Colab Secrets: {miss_txt}' style='background:#2d200a;color:#fbbf24;border:1px solid #6b4b12;'>Secrets {sec_ok}/{sec_tot}</span>"

    open_btn = (f"<a href='{html.escape(state['popout_url'])}' target='_blank' class='sk-link-primary'>↗ Open Panel</a>" if is_cf else "")
    view_btn = (f"<a href='{html.escape(d['viewer_url'])}' target='_blank' class='sk-link-ghost'>👁 Viewer</a>" if is_cf and d.get("viewer_url") else "")
    tps_disp = f"{d['tps']:.1f}" if d["tps"] is not None else "—"
    tps_c = "#34d399" if (d["tps"] is not None and d["tps"] >= 18.0) else ("#fbbf24" if (d["tps"] is not None and d["tps"] >= 14.0) else ("#fb7185" if d["tps"] is not None else "#eef2f0"))
    mspt_disp = f"{d['mspt']:.1f} ms/tick" if d["mspt"] is not None else "waiting for tick"
    ram_pct = max(0, min(100, int(round(d["vm_pct"] or 0))))
    ram_c = "#fb7185" if ram_pct >= 88 else ("#fbbf24" if ram_pct >= 74 else "#2dd4bf")
    sync_at = html.escape(state.get("site_sync_at") or "—")
    world_gb = f"{d['world_mb']/1024:.2f} GB" if d["world_mb"] >= 1024 else f"{d['world_mb']:.0f} MB"
    log_info = d["logs"]
    log_lines = log_info["lines"][-24:]
    lines_html = "".join(_format_mc_log_line(l) for l in log_lines) if log_lines else "<div style='color:#66756e;'>Waiting for server logs…</div>"
    err_badge = (f"<span style='color:#fda4af;margin-left:8px;'>{log_info['err']} ERR</span>" if log_info.get("err") else "")
    warn_badge = (f"<span style='color:#fcd34d;margin-left:8px;'>{log_info['warn']} WARN</span>" if log_info.get("warn") else "")
    uptime_txt = html.escape(str(d.get("uptime") or "—"))

    return (
        f"<div>"
        f"<div class='sk-hdr'>"
        f"<div class='sk-pills'>"
        f"<div class='sk-brand'><div class='sk-logo'>MC</div>"
        f"<div style='line-height:1.15;'><div style='font-size:14.5px;font-weight:800;color:#ffffff;letter-spacing:-0.015em;'>MC 26.3 SMP</div>"
        f"<div style='font-size:10px;font-weight:600;color:#788c82;text-transform:uppercase;letter-spacing:0.07em;'>Fabric Crossplay · Single Cell</div></div></div>"
        f"<span class='sk-pill' style='background:{st_c}1a;color:{st_c};border:1px solid {st_c}55;'>● {d['status']} · {d['online']}/{d['max']}</span>"
        f"<span class='sk-pill' style='background:{bd_c}14;color:{bd_c};border:1px solid {bd_c}44;'>Bedrock: {html.escape(d['bedrock_state'])}</span>"
        f"<span class='sk-pill' style='background:{pl_c}14;color:{pl_c};border:1px solid {pl_c}44;'>Playit: {html.escape(d['playit_state'])}</span>"
        f"{ws_pill}{sec_pill}</div>"
        f"<div style='display:flex;gap:7px;align-items:center;'>{open_btn}{view_btn}</div></div>"
        f"<div class='sk-kpi-grid'>"
        f"<div class='sk-kpi'><div class='sk-kpi-lbl'><span>TPS</span><span style='color:{tps_c};'>●</span></div>"
        f"<div class='sk-kpi-val' style='color:{tps_c};'>{tps_disp}</div>"
        f"<div class='sk-kpi-sub'>{mspt_disp}</div></div>"
        f"<div class='sk-kpi'><div class='sk-kpi-lbl'><span>VM RAM</span><span>{ram_pct}%</span></div>"
        f"<div class='sk-kpi-val'>{d['vm_used']}/{d['vm_total']} GB</div>"
        f"<div class='sk-bar-track'><div class='sk-bar-fill' style='width:{ram_pct}%;background:{ram_c};'></div></div></div>"
        f"<div class='sk-kpi'><div class='sk-kpi-lbl'><span>World / Snaps</span><span>{d['snap_cnt']}/{d['max_snaps']}</span></div>"
        f"<div class='sk-kpi-val'>{world_gb}</div>"
        f"<div class='sk-kpi-sub'>Next bk: {html.escape(str(d['next_bk']))} · {html.escape(str(d['snap_latest']))}</div></div>"
        f"<div class='sk-kpi'><div class='sk-kpi-lbl'><span>Tunnel</span><span style='color:#2dd4bf;'>CF</span></div>"
        f"<div class='sk-kpi-val' style='font-size:12.5px;color:#2dd4bf;padding-top:2px;' title='{html.escape(cf_host)}'>{html.escape(cf_host)}</div>"
        f"<div class='sk-kpi-sub'>Uptime: {uptime_txt}</div></div>"
        f"<div class='sk-kpi'><div class='sk-kpi-lbl'><span>Web Sync</span><span>{html.escape(str(d['auth']))}</span></div>"
        f"<div class='sk-kpi-val' style='font-size:13.5px;padding-top:1px;'>{sync_at}</div>"
        f"<div class='sk-kpi-sub'>Drive: {html.escape(str(d['last_sync']))}</div></div>"
        f"</div>"
        f"<div class='sk-join-bar'>"
        f"<span style='color:#6f8279;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.07em;'>Join IPs</span>"
        f"<span style='color:#7dd3fc;'>Java: <b>{html.escape(str(d.get('java_address', JAVA_SERVER_ADDRESS)))}</b></span>"
        f"<span style='color:#2c3933;'>|</span>"
        f"<span style='color:#2dd4bf;'>Bedrock: <b>{html.escape(str(d.get('bedrock_address', BEDROCK_SERVER_ADDRESS)))}</b></span>"
        f"<span style='color:#2c3933;'>|</span>"
        f"<span style='color:#cbd5e1;'>Alt IP: <b>{html.escape(str(d.get('bedrock_direct_ip', BEDROCK_DIRECT_IP)))}</b></span></div>"
        f"<div class='sk-term-wrap'>"
        f"<div class='sk-term-hdr'>"
        f"<span>Live Console{err_badge}{warn_badge}</span>"
        f"<span class='sk-term-meta'>{len(log_lines)} / {log_info.get('total', len(log_lines))} lines</span></div>"
        f"<div class='sk-log-scroll'>{lines_html}</div></div></div>"
    )

if is_up("mc"): state["status_msg"] = "Re-attached to running server."
elif AUTO_START_IF_OFFLINE: state["status_msg"] = start_srv()
else: state["status_msg"] = "Ready (Server offline)."
if state["popout_note"]: state["status_msg"] += f" | {state['popout_note']}"

w_sum = w.HTML(render_colab_summary(collect_state()))
w_msg = w.HTML(_render_status_toast(state["status_msg"], state["status_col"]))
inp = w.Text(placeholder="Command without / + Enter", layout=w.Layout(width="auto", margin="0")); inp.add_class("sk-input")
b_send = w.Button(description="Send", layout=w.Layout(width="auto", margin="0"))
b_ref = w.Button(description="↻ Refresh", layout=w.Layout(width="auto", margin="0"))
b_st = w.Button(description="▶ Start", layout=w.Layout(width="auto", margin="0"))
b_rs = w.Button(description="↻ Restart", layout=w.Layout(width="auto", margin="0"))
b_sp = w.Button(description="■ Stop", layout=w.Layout(width="auto", margin="0"))
b_bk = w.Button(description="💾 Backup", layout=w.Layout(width="auto", margin="0"))
b_ss = w.Button(description="⏻ Stop & Sync", layout=w.Layout(width="auto", margin="0"))
t_ab = w.ToggleButton(value=state["auto_backup"], description=f"Auto-Backup: {'ON' if state['auto_backup'] else 'OFF'}", layout=w.Layout(width="auto", margin="0"))
b_pl = w.Button(description="↻ Playit", layout=w.Layout(width="auto", margin="0"))
b_ws = w.Button(description="⇅ Sync Website", layout=w.Layout(width="auto", margin="0"))
b_cs = w.Button(description="⏸ Stop Cell", layout=w.Layout(width="auto", margin="0"))

for b, c in (
    (b_send, "sk-teal"), (b_ref, "sk-ghost"),
    (b_st, "sk-green"), (b_rs, "sk-sky"), (b_sp, "sk-amber"),
    (b_bk, "sk-ghost"), (b_ss, "sk-red"), (b_pl, "sk-sky"),
    (b_ws, "sk-teal-soft"), (b_cs, "sk-ghost"),
):
    b.add_class("sk-btn"); b.add_class(c)
t_ab.add_class("sk-btn"); t_ab.add_class("sk-ghost"); t_ab.add_class("sk-toggle-green")
q_btns = [w.Button(description=lbl, layout=w.Layout(width="auto", margin="0")) for lbl in ("list", "tps", "whitelist list", "save-all")]
for qb in q_btns: qb.add_class("sk-btn"); qb.add_class("sk-chip")
w_sep = w.HTML("<span class='sk-sep'></span>")

def refresh_ui(note=None, col="#2dd4bf"):
    if note: state["status_msg"], state["status_col"] = note, col
    state["ui_dirty"] = False
    w_sum.value = render_colab_summary(collect_state())
    w_msg.value = _render_status_toast(state["status_msg"], state["status_col"])
    t_ab.value = state["auto_backup"]; t_ab.description = f"Auto-Backup: {'ON' if state['auto_backup'] else 'OFF'}"

def on_act(act, pending="", cmd_txt=""):
    if pending: refresh_ui(pending, "#f59e0b")
    msg, col = run_action_name(act, cmd_txt)
    refresh_ui(msg, col)

def on_send(_=None):
    t = inp.value.strip()
    if t: inp.value = ""; on_act("cmd", "", t)

b_send.on_click(on_send)
try: inp.on_submit(on_send)
except AttributeError: pass
b_ref.on_click(lambda _: (_secrets_health(force=True), refresh_ui(f"Refreshed at {datetime.datetime.now().strftime('%H:%M:%S')}", "#2dd4bf")))
b_st.on_click(lambda _: on_act("start"))
b_rs.on_click(lambda _: on_act("restart", "Restarting…"))
b_sp.on_click(lambda _: on_act("stop", "Stopping…"))
b_bk.on_click(lambda _: on_act("backup", "Saving Drive backup + snapshot…"))
b_ss.on_click(lambda _: on_act("stop_sync", "Stopping & syncing to Drive (wait ~15s)…"))
b_pl.on_click(lambda _: on_act("playit", "Reconnecting Playit…"))
b_ws.on_click(lambda _: (trigger_site_sync(force=True, announce=True), refresh_ui()))
t_ab.observe(lambda ch: (state.__setitem__("auto_backup", bool(ch["new"])), refresh_ui(f"15m Auto-Backup {'enabled' if state['auto_backup'] else 'paused'}.", "#34d399" if state["auto_backup"] else "#f59e0b")), names="value")
b_cs.on_click(lambda _: state.__setitem__("exit_loop", True))
for qb in q_btns: qb.on_click(lambda b: on_act("cmd", "", b.description))

r1 = w.HBox([inp, b_send, b_ref], layout=w.Layout(flex_flow="row wrap")); r1.add_class("sk-row")
r2 = w.HBox([b_st, b_rs, b_sp, b_ss, b_bk, t_ab, b_pl], layout=w.Layout(flex_flow="row wrap")); r2.add_class("sk-row-actions")
r3 = w.HBox([b_ws, b_cs, w_sep, *q_btns], layout=w.Layout(flex_flow="row wrap")); r3.add_class("sk-row-sub")
ui = w.VBox([w_sum, r1, r2, r3, w_msg]); ui.add_class("sk-shell")
display(ui)

last_ui_t = time.monotonic()
threading.Thread(target=_build_mc_texture_atlas, daemon=True).start()
try:
    with ui_events() as poll:
        while not state["exit_loop"]:
            poll(10)
            now = time.monotonic()
            if state["shutdown_at"] and now >= state["shutdown_at"]: break
            mc_now = is_up("mc")

            if mc_now and not state["rules_applied"] and (now - state["last_boot_chk_t"]) >= 1.5:
                state["last_boot_chk_t"] = now
                if os.path.exists(LATEST_LOG):
                    with open(LATEST_LOG, "rb") as _lf: done_seen = b"Done (" in _lf.read(512 * 1024)
                    if done_seen:
                        state["rules_applied"] = True
                        if os.path.exists(PENDING_GEYSER) and os.path.exists(GEYSER_YML):
                            pg = _read_json(PENDING_GEYSER, {})
                            if pg and patch_geyser_yml(pg.get("raw", ""), pg.get("port", BEDROCK_PORT), force_if_new=True):
                                os.remove(PENDING_GEYSER); send_cmd("geyser reload"); sync_configs_to_drive()
                        if os.path.exists(GAMERULES_CFG):
                            rules = _read_json(GAMERULES_CFG, {})
                            for k, v in rules.items(): send_cmd(f"gamerule {k} {str(v).lower() if isinstance(v, bool) else v}")
                            send_cmd("tick query")
                            refresh_ui(f"Server online! Applied {len(rules)} game rules.", "#34d399")
                        pr_o = read_props()
                        send_discord(
                            "🟢 Minecraft Server Online",
                            f"Auth: **{'Official' if pr_o.get('online-mode','true')=='true' else 'Cracked'}**\n"
                            f"**Java:** `{JAVA_SERVER_ADDRESS}`\n"
                            f"**Bedrock:** `{BEDROCK_SERVER_ADDRESS}`\n"
                            f"**Direct IP:** `{BEDROCK_DIRECT_IP}`",
                            0x10B981,
                        )

            if POPOUT_MODE.startswith(("Auto", "Cloudflare")) and pop_port and not state["shutdown_at"] and (now - state["last_cf_chk_t"]) >= 30.0:
                state["last_cf_chk_t"] = now
                need_cf = (not state["popout_base"]) or (".colab.dev" in state["popout_base"]) or (cf_proc is not None and cf_proc.poll() is not None)
                if need_cf and not tunnel_lock.locked():
                    def _bg_tunnel():
                        if start_cloudflare_tunnel(pop_port, max_attempts=3):
                            update_gist_endpoint()
                            trigger_site_sync(force=False, announce=True)
                    threading.Thread(target=_bg_tunnel, daemon=True).start()

            if mc_now and state["rules_applied"] and (now - state["last_discord_chk_t"]) >= 2.0:
                state["last_discord_chk_t"] = now
                if os.path.exists(LATEST_LOG):
                    try:
                        sz_l = os.path.getsize(LATEST_LOG)
                        if state["discord_log_pos"] > sz_l: state["discord_log_pos"] = 0
                        if sz_l > state["discord_log_pos"]:
                            with open(LATEST_LOG, "rb") as _dlf:
                                _dlf.seek(state["discord_log_pos"])
                                chunk = _dlf.read(256 * 1024).decode("utf-8", "replace")
                            _alerts_jl = _get_discord_alerts()["join_leave"]
                            _ca_cfg = _get_chat_archive_cfg()
                            for raw_cln in chunk.splitlines():
                                cln = _strip_mc_codes(raw_cln)
                                mj = re.search(r":\s+(?:System chat:\s+)?(\S+) joined the game", cln)
                                ml = re.search(r":\s+(?:System chat:\s+)?(\S+) left the game", cln)
                                if mj and mj.group(1).lower() != "playitprobe":
                                    pname = mj.group(1)
                                    if _alerts_jl:
                                        send_discord("👋 Player Joined", f"**{pname}** joined the server.", 0x38BDF8, category="join_leave")
                                    if _ca_cfg["enabled"] and _ca_cfg["include_presence"]:
                                        send_chat_archive("Server", f"**{pname}** joined the game", kind="presence")
                                elif ml and ml.group(1).lower() != "playitprobe":
                                    pname = ml.group(1)
                                    if _alerts_jl:
                                        send_discord("🚪 Player Left", f"**{pname}** left the server.", 0x94A3B8, category="join_leave")
                                    if _ca_cfg["enabled"] and _ca_cfg["include_presence"]:
                                        send_chat_archive("Server", f"**{pname}** left the game", kind="presence")
                                else:
                                    chat_ev = _parse_chat_archive_line(cln)
                                    if chat_ev and _ca_cfg["enabled"]:
                                        send_chat_archive(chat_ev["sender"], chat_ev["text"], kind=chat_ev["kind"], ts=chat_ev["ts"])
                            state["discord_log_pos"] = sz_l
                    except Exception: pass

            if state["was_up"] and not mc_now and not state["shutdown_expected"]:
                state["was_up"] = False
                refresh_ui("[!] Server exited unexpectedly — check console logs.", "#f87171")
                err_tail = ""
                if os.path.exists(LATEST_LOG):
                    with open(LATEST_LOG, "r", errors="replace") as _ef:
                        err_tail = "\n".join([l for l in _ef.read().splitlines()[-40:] if "ERROR" in l or "Exception" in l or "FATAL" in l][-6:])
                send_discord("🔴 Server Crashed / Exited Unexpectedly", f"```\n{err_tail or 'Check Colab console for details.'}\n```", 0xEF4444)
            state["was_up"] = mc_now
            if not mc_now: state["last_real_player_t"] = now

            if mc_now and not state["shutdown_at"] and state.get("rules_applied") and (now - _last_trail_probe_t) >= 15.0:
                try:
                    _sample_live_player_positions(timeout_sec=0.35)
                    if _live_pos_cache:
                        _tr_rows = [{"name": v["name"], "online": True, "dimension": v["dim"], "x": v["x"], "y": v["y"], "z": v["z"]} for v in _live_pos_cache.values() if (time.time() - v.get("t", 0)) < 45]
                        if _tr_rows: _record_trail_points(_tr_rows, force_save=False)
                except Exception: pass

            # Dual-Tier Auto-Backup: 1h Hourly Anchor (grief catch) + 5m Fast Snapshot (Colab disconnect safety)
            if state["auto_backup"] and mc_now and not state["shutdown_at"]:
                last_h = float(state.get("last_hourly_bk_t", state["last_bk_t"]))
                last_f = float(state.get("last_fast_bk_t", state["last_bk_t"]))
                if HOURLY_BACKUP_MINUTES > 0 and (now - last_h) >= HOURLY_BACKUP_MINUTES * 60:
                    refresh_ui(f"Running {HOURLY_BACKUP_MINUTES}m hourly anchor snapshot...", "#fbbf24")
                    try: refresh_ui(f"[Hourly] {live_backup('auto_hourly_1h', tier='hourly')}", "#34d399")
                    except Exception as e: refresh_ui(f"Hourly backup error: {e}", "#f87171")
                elif FAST_BACKUP_MINUTES > 0 and (now - last_f) >= FAST_BACKUP_MINUTES * 60:
                    refresh_ui(f"Running {FAST_BACKUP_MINUTES}m fast disconnect-safety snapshot...", "#fbbf24")
                    try: refresh_ui(f"[Fast] {live_backup('auto_fast_5m', tier='fast')}", "#34d399")
                    except Exception as e: refresh_ui(f"Fast backup error: {e}", "#f87171")

            _sched = _get_schedules()
            if mc_now and state["rules_applied"] and not state["shutdown_at"]:
                if AUTO_STOP_BEFORE_HOURS > 0 and _sched["stop_warning_min"] > 0 and not state.get("stop_warned"):
                    _rem_m = (float(AUTO_STOP_BEFORE_HOURS) * 60.0) - ((now - state["start_t"]) / 60.0)
                    if 0 < _rem_m <= _sched["stop_warning_min"]:
                        state["stop_warned"] = True
                        try: send_cmd(f"say [Server] Auto-stopping & saving to Google Drive in ~{max(1, int(round(_rem_m)))} min!")
                        except Exception: pass
                if _sched["auto_restart_hours"] > 0 and ((now - state["last_restart_t"]) / 3600.0) >= float(_sched["auto_restart_hours"]):
                    state["last_restart_t"] = now
                    try:
                        send_cmd("say [Server] Scheduled restart in 5 seconds...")
                        time.sleep(4)
                        stop_srv(False); start_srv()
                        send_discord("🔄 Scheduled Server Restart", f"Completed {_sched['auto_restart_hours']}h periodic restart.", 0x60A5FA)
                    except Exception as _re_exc: refresh_ui(f"Scheduled restart error: {_re_exc}", "#f87171")
                if _sched["weather_clear_min"] > 0 and (now - state["last_weather_t"]) >= _sched["weather_clear_min"] * 60:
                    state["last_weather_t"] = now
                    try: send_cmd("weather clear")
                    except Exception: pass
                if _sched["announce_min"] > 0 and _sched["announce_text"] and (now - state["last_announce_t"]) >= _sched["announce_min"] * 60:
                    state["last_announce_t"] = now
                    try: send_cmd(f"say {_sched['announce_text']}")
                    except Exception: pass

            if AUTO_STOP_BEFORE_HOURS > 0 and not state["shutdown_at"] and ((now - state["start_t"]) / 3600.0) >= float(AUTO_STOP_BEFORE_HOURS):
                refresh_ui(f"Reached {AUTO_STOP_BEFORE_HOURS}h limit — stopping & syncing...", "#fbbf24")
                msg = stop_srv(True, "auto_stop_limit"); refresh_ui(msg, "#34d399")

            if state.get("ui_dirty") or (now - last_ui_t) >= int(UI_REFRESH_SECONDS):
                refresh_ui(); last_ui_t = now
                if state["empty_autostop_min"] > 0 and mc_now and not state["shutdown_at"] and ((now - state["last_real_player_t"]) / 60.0) >= state["empty_autostop_min"]:
                    refresh_ui("No real players for 40m — stopping & syncing...", "#fbbf24")
                    msg = stop_srv(True, "auto_stop_empty_40m"); refresh_ui(msg, "#34d399")

            if (now - float(state.get("last_gist_snap_t") or 0.0)) >= 300.0 and not state["shutdown_at"]:
                state["last_gist_snap_t"] = now
                threading.Thread(target=sync_gist_snapshot, daemon=True).start()

            time.sleep(0.25)

    if state["exit_loop"] or state["shutdown_at"]:
        refresh_ui("CELL STOPPED — Click Colab's ▶ Play button to turn controls back on.", "#fbbf24")
except KeyboardInterrupt:
    state["exit_loop"] = True
    refresh_ui("CELL STOPPED — Click Colab's ▶ Play button to re-enable controls.", "#fbbf24")
finally:
    _cleanup_popout()