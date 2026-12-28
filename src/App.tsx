import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  History,
  Link2,
  RefreshCw,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  ActionName,
  ActiveConnection,
  AdminNotification,
  AuthUserProfile,
  BackupInspectionBundle,
  LedgerResponse,
  MapSource,
  ModSearchHit,
  PendingHashChallenge,
  PlayerDetailResponse,
  PlayersOverviewResponse,
  PublicServerInfoResponse,
  RadarResponse,
  SavedBridgeMeta,
  ScheduleConfig,
  ServerSettings,
  ServerState,
  ServerSubTabId,
  SnapshotInfo,
  SparkReport,
  TabId,
  UsernameChangeRequest,
} from './types/server';
import {
  LEDGER_WINDOW_MINUTES,
  normalizeMinecraftUsername,
  type MinecraftEdition,
} from './utils/authValidation';
import {
  buildServerSummarySignature,
  cancelNameChangeRequest,
  decideAdminNameRequest,
  fetchAdminNotifications,
  fetchCloudAuthStatus,
  fetchCloudBridgeConnection,
  fetchCloudPublicServerInfo,
  fetchNameChangeRequests,
  invalidateCloudClientCache,
  isCloudRateLimited,
  logoutCloudSession,
  markAdminNotificationsRead,
  syncCloudServerMetadata,
  updateCloudProfile,
  type CloudAuthStatus,
  type UpdateProfileResult,
} from './utils/cloudAuthClient';
import {
  clearLocalSession,
  getCurrentLocalSession,
  getLocalPublicServerInfo,
  saveLocalKnownPlayers,
  saveLocalServerSummary,
} from './utils/localAuthStore';
import {
  buildDiscordAuthProfile,
  fetchDiscordAuthStatus,
  logoutDiscordSession,
} from './utils/discordAuth';
import { buildDemoBackupInspection } from './utils/backupInspector';
import { fetchGistAndDecrypt, parseDirectHash } from './utils/cryptoBridge';
import {
  clearSavedBridgeMeta,
  extractHostLabel,
  loadSavedBridgeMeta,
  saveBridgeMeta,
} from './utils/bridgeStorage';
import {
  clearCachedSnapshot,
  formatSnapshotAge,
  loadCachedSnapshot,
  pickNewerSnapshot,
  saveCachedSnapshot,
  type CachedServerSnapshot,
} from './utils/offlineSnapshotCache';
import { formatIstDateTime } from './utils/istTime';
import {
  buildSnapshotDownloadUrl,
  checkBridgeAuth,
  checkSnapshotDownload,
  fetchLedger,
  fetchMapBlock,
  fetchPlayerDetail,
  fetchPlayersOverview,
  fetchSchedules,
  fetchServerSettings,
  fetchServerState,
  fetchSnapshots,
  fetchSparkReport,
  fetchWorldMap,
  postModAction,
  postRestoreSnapshot,
  postSchedules,
  postServerAction,
  postServerSettings,
  postTrailAction,
  postWaypoint,
  searchModrinthMods,
} from './utils/apiClient';
import {
  buildDemoSnapshotArchive,
  triggerBlobDownload,
  triggerBrowserDownload,
} from './utils/backupDownload';
import {
  applyDemoAction,
  applyDemoClearTrails,
  applyDemoModOp,
  applyDemoSchedules,
  applyDemoSettings,
  applyDemoWaypoint,
  createInitialDemoStore,
  getDemoLedger,
  getDemoPlayerDetail,
  getDemoPlayersOverview,
  getDemoRadar,
  getDemoSparkReport,
  restoreDemoSnapshot,
  searchDemoMods,
  tickDemoStore,
  type DemoStore,
} from './utils/demoSimulation';
import { getDemoMapBlock } from './utils/demoWorldMap';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  TAB_LABELS,
  detectSwipeAxisLock,
  evaluateDrawerGesture,
  evaluateTabSwipe,
  getAdjacentTab,
  getTabTransitionDirection,
  shouldIgnoreSwipeTarget,
} from './utils/swipeGestures';
import { useTheme } from './hooks/useTheme';
import { ConnectBridgeCard } from './components/ConnectBridgeCard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Sidebar } from './components/Sidebar';
import { MobileNav } from './components/MobileNav';
import { MobileChatSheet } from './components/MobileChatSheet';
import { MobileQuickPowerSheet } from './components/MobileQuickPowerSheet';
import { TopActionBar } from './components/TopActionBar';
import { ConsoleTab } from './components/ConsoleTab';
import { HealthTab } from './components/HealthTab';
import { PlayersTab } from './components/PlayersTab';
import { WorldMapTab } from './components/WorldMapTab';
import { ServerTab } from './components/ServerTab';
import { BackupsTab } from './components/BackupsTab';
import { BackupInspectorModal } from './components/BackupInspectorModal';
import { AuthPortalModal } from './components/AuthPortalModal';
import { ServerLandingPage } from './components/ServerLandingPage';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { NotificationCenterModal } from './components/NotificationCenterModal';
import { UserProfileMenu } from './components/UserProfileMenu';
import { LinkIgnBanner } from './components/LinkIgnBanner';
import { PasskeyUnlockModal, type PasskeyPromptTarget } from './components/PasskeyUnlockModal';
import { buildPaletteCommands, type PaletteCommand } from './utils/commandPalette';
import {
  createAlertBaseline,
  detectNewAlertEvents,
  fireBrowserNotification,
  loadAlertHistory,
  loadAlertPreferences,
  playAlertTone,
  saveAlertHistory,
  saveAlertPreferences,
  triggerAlertHaptic,
  type AlertEvent,
  type AlertPreferences,
} from './utils/alertEngine';
import type { MapFocusTarget } from './utils/ledgerTools';
import { parseChatLogLine } from './utils/consoleFormat';
import { getVisibleNavItems } from './utils/navConfig';
import { clearPasskeyRecord, resolveConsoleEntryRoute } from './utils/passkeyGate';

export default function App() {
  const isBrowserOnline = useOnlineStatus();
  const { theme, toggleTheme } = useTheme();

  const [savedMeta, setSavedMeta] = useState<SavedBridgeMeta | null>(() => loadSavedBridgeMeta());
  const [connection, setConnection] = useState<ActiveConnection | null>(null);
  const [showBridgeModal, setShowBridgeModal] = useState(false);
  const [verifyingHash, setVerifyingHash] = useState(false);
  const [pendingHashChallenge, setPendingHashChallenge] = useState<PendingHashChallenge | null>(
    null,
  );
  const [bridgeError, setBridgeError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('console');
  const [serverSubTab, setServerSubTab] = useState<ServerSubTabId>('mods');
  const [tabDir, setTabDir] = useState<'next' | 'prev' | 'none'>('none');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [mobilePowerOpen, setMobilePowerOpen] = useState(false);
  const [seenChatCount, setSeenChatCount] = useState<number>(0);
  const chatBaselineInitRef = useRef(false);
  const [drawerEdgeDragPx, setDrawerEdgeDragPx] = useState<number | null>(null);
  const [tabSwipeDrag, setTabSwipeDrag] = useState<{
    offsetX: number;
    dir: 'prev' | 'next' | null;
    progress: number;
  } | null>(null);
  const viewportSwipeRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velX: number;
    isLeftEdge: boolean;
    target: EventTarget | null;
    kind: 'pending' | 'tab' | 'drawer-edge' | 'vertical';
  } | null>(null);
  const toastDragRef = useRef<{ startX: number; lastX: number } | null>(null);
  const [toastOffsetX, setToastOffsetX] = useState(0);

  // Demo state store
  const [demoStore, setDemoStore] = useState<DemoStore>(() => createInitialDemoStore());

  // Real backend state
  const [realState, setRealState] = useState<ServerState | null>(null);
  const [realSettings, setRealSettings] = useState<ServerSettings | null>(null);
  const [realSnapshots, setRealSnapshots] = useState<SnapshotInfo[]>([]);
  const [realPlayersOverview, setRealPlayersOverview] = useState<PlayersOverviewResponse | null>(null);
  const [realSpark, setRealSpark] = useState<SparkReport | null>(null);
  const [realRadar, setRealRadar] = useState<RadarResponse | null>(null);
  const [mapSource, setMapSource] = useState<MapSource>('live');
  const [realLedger, setRealLedger] = useState<LedgerResponse | null>(null);
  const [realSchedules, setRealSchedules] = useState<ScheduleConfig | null>(null);
  const [modSearchResults, setModSearchResults] = useState<ModSearchHit[]>([]);
  const [demoLedgerFilter, setDemoLedgerFilter] = useState({ player: '', action: 'all', playersOnly: false });
  const [consoleLinesLimit, setConsoleLinesLimit] = useState<number>(300);
  const consoleLinesRef = useRef<number>(300);

  const [pollError, setPollError] = useState<string | null>(null);
  const [stoppedCleanlyBanner, setStoppedCleanlyBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<{ id: number; msg: string; col: string } | null>(null);
  const [toastClosing, setToastClosing] = useState(false);

  const [busyAction, setBusyAction] = useState<ActionName | null>(null);
  const [refreshingState, setRefreshingState] = useState(false);
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [loadingSnapshots, setLoadingSnapshots] = useState(false);
  const [loadingPlayersOverview, setLoadingPlayersOverview] = useState(false);
  const [loadingSpark, setLoadingSpark] = useState(false);
  const [loadingRadar, setLoadingRadar] = useState(false);
  const [loadingLedger, setLoadingLedger] = useState(false);
  const [savingSchedules, setSavingSchedules] = useState(false);
  const [searchingMods, setSearchingMods] = useState(false);
  const [modBusy, setModBusy] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorLoading, setInspectorLoading] = useState(false);
  const [inspectorError, setInspectorError] = useState<string | null>(null);
  const [inspectorDetail, setInspectorDetail] = useState<PlayerDetailResponse | null>(null);
  const [restoringSnapshot, setRestoringSnapshot] = useState(false);
  const [downloadingSnapshot, setDownloadingSnapshot] = useState<string | null>(null);
  const [relinking, setRelinking] = useState(false);
  const [consoleExpanded, setConsoleExpanded] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteOrigin, setPaletteOrigin] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  // Player Account + Public Landing State (Cloudflare D1 + Discord OAuth, local fallback in static preview)
  const [cloudStatus, setCloudStatus] = useState<CloudAuthStatus | null>(null);
  const [authUser, setAuthUser] = useState<AuthUserProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [publicInfo, setPublicInfo] = useState<PublicServerInfoResponse>(() =>
    getLocalPublicServerInfo(Boolean(loadSavedBridgeMeta()?.gistId)),
  );
  const [adminNotifications, setAdminNotifications] = useState<AdminNotification[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [pendingNameRequests, setPendingNameRequests] = useState<UsernameChangeRequest[]>([]);
  const [myPendingNameRequest, setMyPendingNameRequest] = useState<UsernameChangeRequest | null>(null);
  const [myLatestNameRequest, setMyLatestNameRequest] = useState<UsernameChangeRequest | null>(null);
  const [ignBannerDismissed, setIgnBannerDismissed] = useState(false);
  const [passkeyTarget, setPasskeyTarget] = useState<PasskeyPromptTarget | null>(null);
  const passkeyVerifiedRef = useRef(false);

  // Per-Backup Archive Inspector Modal state (3rd button on every snapshot row)
  const [backupInspectorOpen, setBackupInspectorOpen] = useState(false);
  const [backupInspectorSnap, setBackupInspectorSnap] = useState<SnapshotInfo | null>(null);
  const [backupInspectorBundle, setBackupInspectorBundle] = useState<BackupInspectionBundle | null>(null);
  const [backupInspectorLoading, setBackupInspectorLoading] = useState(false);
  const [backupInspectorError, setBackupInspectorError] = useState<string | null>(null);
  const [notifCenterOpen, setNotifCenterOpen] = useState(false);
  const [alertPrefs, setAlertPrefs] = useState<AlertPreferences>(() => loadAlertPreferences());
  const [alertEvents, setAlertEvents] = useState<AlertEvent[]>(() => loadAlertHistory());
  const alertBaselineRef = useRef(createAlertBaseline());
  const [mapFocusTarget, setMapFocusTarget] = useState<MapFocusTarget | null>(null);
  const lastSummarySyncRef = useRef<number>(0);
  const lastSummarySigRef = useRef<string>('');

  const selectTab = useCallback((next: TabId) => {
    setActiveTab((prev) => {
      if (prev !== next) {
        setTabDir(getTabTransitionDirection(prev, next));
      }
      return next;
    });
    if (next !== 'console') {
      setConsoleExpanded(false);
    }
  }, []);

  const cachedSnapshotRef = useRef<CachedServerSnapshot | null>(loadCachedSnapshot());
  const [cachedSnapshotState, setCachedSnapshotState] = useState<CachedServerSnapshot | null>(
    () => cachedSnapshotRef.current,
  );
  const [lastLiveAt, setLastLiveAt] = useState<string | null>(
    () => cachedSnapshotRef.current?.recordedAt ?? null,
  );
  const [isCachedOffline, setIsCachedOffline] = useState(false);

  const persistSnapshotPatch = useCallback(
    (patch: Partial<CachedServerSnapshot>, apiUrl?: string) => {
      const prev = cachedSnapshotRef.current;
      const nextState = patch.state ?? prev?.state;
      if (!nextState) return;
      const merged: CachedServerSnapshot = {
        ...prev,
        ...patch,
        state: nextState,
        recordedAt: patch.recordedAt ?? prev?.recordedAt ?? new Date().toISOString(),
        apiUrl: apiUrl ?? prev?.apiUrl,
      };
      cachedSnapshotRef.current = merged;
      setCachedSnapshotState(merged);
      saveCachedSnapshot(merged);
    },
    [],
  );

  const hydrateFromCachedSnapshot = useCallback((snap: CachedServerSnapshot) => {
    setRealState(snap.state);
    if (snap.playersOverview) setRealPlayersOverview(snap.playersOverview);
    if (snap.radar) setRealRadar(snap.radar);
    if (snap.spark) setRealSpark(snap.spark);
    if (snap.settings) setRealSettings(snap.settings);
    if (snap.snapshots) setRealSnapshots(snap.snapshots);
    if (snap.schedules) setRealSchedules(snap.schedules);
    if (snap.ledger) setRealLedger(snap.ledger);
    setLastLiveAt(snap.recordedAt);
    setIsCachedOffline(true);
  }, []);

  const pollingPausedRef = useRef(false);
  const sessionPinRef = useRef<string | null>(null);
  const pollAbortRef = useRef<AbortController | null>(null);
  const pollSeqRef = useRef(0);
  const toastDismissTimerRef = useRef<number | null>(null);

  const showNotice = useCallback((msg: string, col = '#10b981') => {
    if (toastDismissTimerRef.current !== null) {
      window.clearTimeout(toastDismissTimerRef.current);
      toastDismissTimerRef.current = null;
    }
    setToastClosing(false);
    setToast({ id: Date.now() + Math.random(), msg, col });
  }, []);

  const dismissToast = useCallback(() => {
    if (toastDismissTimerRef.current !== null) {
      window.clearTimeout(toastDismissTimerRef.current);
    }
    setToastClosing(true);
    toastDismissTimerRef.current = window.setTimeout(() => {
      toastDismissTimerRef.current = null;
      setToast(null);
      setToastClosing(false);
    }, 155);
  }, []);

  useEffect(() => {
    return () => {
      if (toastDismissTimerRef.current !== null) {
        window.clearTimeout(toastDismissTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const tExit = window.setTimeout(() => setToastClosing(true), 4040);
    const tClear = window.setTimeout(() => {
      setToast(null);
      setToastClosing(false);
    }, 4200);
    return () => {
      window.clearTimeout(tExit);
      window.clearTimeout(tClear);
    };
  }, [toast]);

  // Global Cmd+K / Ctrl+K shortcut for Quick Command Palette
  useEffect(() => {
    if (!connection) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [connection]);

  // Direct URL hash gate (#api=<url>&k=<token>):
  // NEVER auto-enter the console or store bearer tokens in localStorage.
  // Instead, strip the hash from history immediately, probe role & PIN requirement
  // into ephemeral React state, and pause at the Security Gate for explicit sign-in.
  useEffect(() => {
    const hashParsed = parseDirectHash(window.location.hash);
    if (hashParsed) {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search,
      );
      let cancelled = false;
      setVerifyingHash(true);
      setBridgeError(null);
      const ctrl = new AbortController();
      const timeoutId = window.setTimeout(() => ctrl.abort(), 7000);
      checkBridgeAuth(hashParsed.apiUrl, hashParsed.token, ctrl.signal)
        .then((authInfo) => {
          if (cancelled) return;
          setPendingHashChallenge({
            apiUrl: hashParsed.apiUrl,
            token: hashParsed.token,
            role: authInfo.role === 'viewer' ? 'viewer' : 'admin',
            pinRequired: Boolean(authInfo.pin_required),
            hostLabel: extractHostLabel(authInfo.host || hashParsed.apiUrl) ?? 'trycloudflare-bridge',
            serverStatus: authInfo.status,
            legacyBackend: Boolean(authInfo.legacyFallback),
          });
        })
        .catch((err) => {
          if (cancelled) return;
          const msg = err instanceof Error ? err.message : '';
          setBridgeError(
            msg.toLowerCase().includes('unauthorized')
              ? 'This bridge link token is invalid or has rotated. Use your Secret Gist + Master PIN or copy a fresh link from Colab.'
              : 'Direct bridge link is offline or unreachable right now. Sign in with Gist + PIN or inspect your last cached snapshot.',
          );
        })
        .finally(() => {
          window.clearTimeout(timeoutId);
          if (!cancelled) setVerifyingHash(false);
        });
      return () => {
        cancelled = true;
        window.clearTimeout(timeoutId);
        ctrl.abort();
      };
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const init = createInitialDemoStore();
      const role = params.get('demoRole') === 'viewer' ? 'viewer' : 'admin';
      const nowIso = new Date().toISOString();
      setAuthUser({
        id: role === 'admin' ? 'demo-admin' : 'demo-member',
        edition: 'java',
        inGameName: role === 'admin' ? 'ServerOwner' : 'AlexMiner',
        serverMatchName: role === 'admin' ? 'ServerOwner' : 'AlexMiner',
        discordId: role === 'admin' ? '610420466678628352' : '998877665544332211',
        discordUsername: role === 'admin' ? 'OwnerDemo' : 'Alex',
        role: role === 'admin' ? 'admin' : 'member',
        ignLinked: true,
        authProvider: 'discord',
        createdAt: nowIso,
        lastLoginAt: nowIso,
      });
      if (role === 'admin') {
        setPendingNameRequests([
          {
            id: 'demo-req-1',
            accountId: 'demo-member',
            discordId: '998877665544332211',
            discordName: 'Alex',
            oldEdition: 'java',
            oldName: 'AlexMiner',
            newEdition: 'java',
            newName: 'AlexBuilder',
            source: 'discord_bot',
            status: 'pending',
            reason: 'Changed my Mojang name',
            createdAt: nowIso,
          },
        ]);
      }
      setDemoStore({ ...init, state: { ...init.state, role } });
      setConnection({ mode: 'demo', apiUrl: 'demo://local', token: 'demo' });
      return;
    }

    // Probe Cloudflare Pages Functions auth backend first; fall back to local preview mode otherwise
    const meta = loadSavedBridgeMeta();
    setPublicInfo(getLocalPublicServerInfo(Boolean(meta?.gistId)));
    void fetchCloudAuthStatus().then(async (status) => {
      if (status) {
        setCloudStatus(status);
        const cloudInfo = await fetchCloudPublicServerInfo();
        if (cloudInfo) setPublicInfo(cloudInfo);
        if (status.authenticated && status.user) {
          setAuthUser(status.user);
        }
        return;
      }
      const exp = await fetchDiscordAuthStatus();
      if (exp.connected && exp.user) {
        setAuthUser(buildDiscordAuthProfile(exp.user));
        return;
      }
      const existingSession = getCurrentLocalSession();
      if (existingSession) {
        setAuthUser(existingSession);
      }
    });
  }, [persistSnapshotPatch]);

  const pollRealState = useCallback(async (conn: ActiveConnection, isManual = false) => {
    if (conn.mode !== 'real') return;
    if (conn.apiUrl === 'offline://cached') {
      setIsCachedOffline(true);
      if (isManual) setRefreshingState(false);
      return;
    }
    if (pollingPausedRef.current && !isManual) return;
    pollAbortRef.current?.abort();
    const ctrl = new AbortController();
    pollAbortRef.current = ctrl;
    const seq = ++pollSeqRef.current;

    if (isManual) setRefreshingState(true);
    try {
      const next = await fetchServerState(conn.apiUrl, conn.token, ctrl.signal, consoleLinesRef.current);
      if (seq !== pollSeqRef.current) return;
      const nowIso = new Date().toISOString();
      setRealState(next);
      setLastLiveAt(nowIso);
      setIsCachedOffline(false);
      setPollError(null);
      persistSnapshotPatch({ state: next, recordedAt: nowIso }, conn.apiUrl);
    } catch (err) {
      if (ctrl.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
        return;
      }
      if (seq !== pollSeqRef.current) return;
      if (cachedSnapshotRef.current?.state) {
        setIsCachedOffline(true);
      }
      setPollError(
        err instanceof Error
          ? err.message
          : 'Unable to reach Colab bridge. Check tunnel status or Re-link.',
      );
    } finally {
      if (isManual && seq === pollSeqRef.current) {
        setRefreshingState(false);
      }
    }
  }, [persistSnapshotPatch]);

  // 3000ms polling loop (or 3000ms demo simulation tick)
  useEffect(() => {
    if (!connection) return;

    if (connection.mode === 'demo') {
      const id = window.setInterval(() => {
        setDemoStore((prev) => tickDemoStore(prev));
      }, 3000);
      return () => window.clearInterval(id);
    }

    pollingPausedRef.current = false;
    pollRealState(connection, false);
    const id = window.setInterval(() => {
      if (!pollingPausedRef.current) {
        pollRealState(connection, false);
      }
    }, 3000);

    return () => {
      window.clearInterval(id);
      pollAbortRef.current?.abort();
    };
  }, [connection, pollRealState]);

  const loadSettings = useCallback(async () => {
    if (!connection || connection.mode === 'demo' || connection.apiUrl === 'offline://cached') return;
    setLoadingSettings(true);
    try {
      const data = await fetchServerSettings(connection.apiUrl, connection.token);
      setRealSettings(data);
      persistSnapshotPatch({ settings: data }, connection.apiUrl);
    } catch (err) {
      if (!cachedSnapshotRef.current?.settings) {
        showNotice(
          err instanceof Error ? err.message : 'Failed to load server settings',
          '#ef4444',
        );
      }
    } finally {
      setLoadingSettings(false);
    }
  }, [connection, showNotice, persistSnapshotPatch]);

  const loadSnapshots = useCallback(async () => {
    if (!connection || connection.mode === 'demo' || connection.apiUrl === 'offline://cached') return;
    setLoadingSnapshots(true);
    try {
      const data = await fetchSnapshots(connection.apiUrl, connection.token);
      const list = data.snapshots ?? [];
      setRealSnapshots(list);
      persistSnapshotPatch({ snapshots: list }, connection.apiUrl);
    } catch (err) {
      if (!cachedSnapshotRef.current?.snapshots?.length) {
        showNotice(
          err instanceof Error ? err.message : 'Failed to load Drive snapshots',
          '#ef4444',
        );
      }
    } finally {
      setLoadingSnapshots(false);
    }
  }, [connection, showNotice, persistSnapshotPatch]);

  const loadPlayersOverview = useCallback(async () => {
    if (!connection || connection.mode === 'demo' || connection.apiUrl === 'offline://cached') return;
    setLoadingPlayersOverview(true);
    try {
      const data = await fetchPlayersOverview(connection.apiUrl, connection.token);
      setRealPlayersOverview(data);
      persistSnapshotPatch({ playersOverview: data }, connection.apiUrl);
    } catch (err) {
      if (!cachedSnapshotRef.current?.playersOverview) {
        showNotice(
          err instanceof Error ? err.message : 'Failed to load player directory',
          '#ef4444',
        );
      }
    } finally {
      setLoadingPlayersOverview(false);
    }
  }, [connection, showNotice, persistSnapshotPatch]);

  const loadSpark = useCallback(
    async (live = false) => {
      if (!connection || connection.mode === 'demo' || connection.apiUrl === 'offline://cached') return;
      setLoadingSpark(true);
      try {
        const data = await fetchSparkReport(connection.apiUrl, connection.token, live);
        setRealSpark(data);
        persistSnapshotPatch({ spark: data }, connection.apiUrl);
      } catch (err) {
        if (!cachedSnapshotRef.current?.spark) {
          showNotice(
            err instanceof Error ? err.message : 'Failed to fetch Spark metrics',
            '#ef4444',
          );
        }
      } finally {
        setLoadingSpark(false);
      }
    },
    [connection, showNotice, persistSnapshotPatch],
  );

  const loadRadar = useCallback(
    async (syncLive = false, opts?: { flush?: boolean; source?: MapSource }) => {
      if (!connection || connection.mode === 'demo' || connection.apiUrl === 'offline://cached') return;
      setLoadingRadar(true);
      try {
        const src = opts?.source ?? mapSource;
        const data = await fetchWorldMap(connection.apiUrl, connection.token, {
          sync: syncLive,
          flush: opts?.flush,
          source: src,
        });
        setRealRadar(data);
        if (src === 'live') {
          persistSnapshotPatch({ radar: data }, connection.apiUrl);
        }
      } catch (err) {
        if (!cachedSnapshotRef.current?.radar) {
          showNotice(
            err instanceof Error ? err.message : 'Failed to load world map',
            '#ef4444',
          );
        }
      } finally {
        setLoadingRadar(false);
      }
    },
    [connection, mapSource, showNotice, persistSnapshotPatch],
  );

  const loadLedger = useCallback(
    async (player = '', action = 'all', playersOnly = false) => {
      if (!connection || connection.mode === 'demo' || connection.apiUrl === 'offline://cached') return;
      setLoadingLedger(true);
      try {
        const data = await fetchLedger(connection.apiUrl, connection.token, {
          player,
          action,
          playersOnly,
        });
        setRealLedger(data);
        if (!player && action === 'all' && !playersOnly) {
          persistSnapshotPatch({ ledger: data }, connection.apiUrl);
        }
      } catch (err) {
        if (!cachedSnapshotRef.current?.ledger) {
          showNotice(
            err instanceof Error ? err.message : 'Failed to query Ledger audit database',
            '#ef4444',
          );
        }
      } finally {
        setLoadingLedger(false);
      }
    },
    [connection, showNotice, persistSnapshotPatch],
  );

  const loadSchedules = useCallback(async () => {
    if (!connection || connection.mode === 'demo' || connection.apiUrl === 'offline://cached') return;
    try {
      const data = await fetchSchedules(connection.apiUrl, connection.token);
      setRealSchedules(data);
      persistSnapshotPatch({ schedules: data }, connection.apiUrl);
    } catch (err) {
      if (!cachedSnapshotRef.current?.schedules) {
        showNotice(
          err instanceof Error ? err.message : 'Failed to load scheduled tasks',
          '#ef4444',
        );
      }
    }
  }, [connection, showNotice, persistSnapshotPatch]);

  const handleInspectPlayer = useCallback(
    async (player: { uuid?: string; name?: string; sync?: boolean }) => {
      setInspectorOpen(true);
      setInspectorError(null);
      if (!connection) return;
      if (connection.mode === 'demo') {
        try {
          setInspectorDetail(getDemoPlayerDetail(demoStore, player));
        } catch (err) {
          setInspectorDetail(null);
          setInspectorError(err instanceof Error ? err.message : 'Player not found');
        }
        return;
      }

      const cachedDetails = cachedSnapshotRef.current?.playerDetails ?? {};
      const cachedMatch =
        (player.uuid ? cachedDetails[player.uuid.toLowerCase()] : undefined) ??
        (player.name ? cachedDetails[`name:${player.name.toLowerCase()}`] : undefined);

      if (connection.apiUrl === 'offline://cached') {
        if (cachedMatch) {
          setInspectorDetail(cachedMatch);
        } else {
          setInspectorDetail(null);
          setInspectorError('Offline snapshot: open this player while online once to cache their NBT inventory.');
        }
        return;
      }

      setInspectorLoading(true);
      try {
        const detail = await fetchPlayerDetail(connection.apiUrl, connection.token, player);
        setInspectorDetail(detail);
        persistSnapshotPatch(
          {
            playerDetails: {
              ...cachedDetails,
              [detail.uuid.toLowerCase()]: detail,
              [`name:${detail.name.toLowerCase()}`]: detail,
            },
          },
          connection.apiUrl,
        );
      } catch (err) {
        if (cachedMatch) {
          setInspectorDetail(cachedMatch);
        } else {
          setInspectorDetail(null);
          setInspectorError(err instanceof Error ? err.message : 'Failed to read player data');
        }
      } finally {
        setInspectorLoading(false);
      }
    },
    [connection, demoStore, persistSnapshotPatch],
  );

  // Fetch tab-specific data on tab visit when connected to real backend
  useEffect(() => {
    if (!connection || connection.mode !== 'real') return;
    const isViewerRole = realState?.role === 'viewer';
    if (activeTab === 'health') {
      loadSpark(false);
    } else if (
      activeTab === 'server' &&
      (serverSubTab === 'world' || serverSubTab === 'runtime' || serverSubTab === 'discord')
    ) {
      if (!isViewerRole) {
        loadSettings();
      }
    } else if (activeTab === 'server' && serverSubTab === 'schedules') {
      if (!isViewerRole) {
        loadSchedules();
      }
    } else if (activeTab === 'backups') {
      if (!isViewerRole) {
        loadSnapshots();
      }
    } else if (activeTab === 'players') {
      loadPlayersOverview();
    } else if (activeTab === 'map') {
      loadRadar(false, { source: mapSource });
      if (!isViewerRole) {
        loadLedger('', 'all');
      }
    }
  }, [
    activeTab,
    serverSubTab,
    connection,
    realState?.role,
    mapSource,
    loadSettings,
    loadSchedules,
    loadSnapshots,
    loadPlayersOverview,
    loadRadar,
    loadLedger,
    loadSpark,
  ]);

  const handleSyncOfflineSnapshot = (
    snapshot: CachedServerSnapshot | null | undefined,
    metaUpdate?: Partial<SavedBridgeMeta>,
    sessionPin?: string,
  ) => {
    if (sessionPin) {
      sessionPinRef.current = sessionPin;
    }
    if (metaUpdate) {
      const mergedMeta: SavedBridgeMeta = {
        gistId: metaUpdate.gistId ?? savedMeta?.gistId ?? '',
        lastHostLabel:
          'lastHostLabel' in metaUpdate ? metaUpdate.lastHostLabel : savedMeta?.lastHostLabel,
        webAuthnEnabled:
          'webAuthnEnabled' in metaUpdate ? metaUpdate.webAuthnEnabled : savedMeta?.webAuthnEnabled,
        webAuthnCredentialId:
          'webAuthnCredentialId' in metaUpdate
            ? metaUpdate.webAuthnCredentialId
            : savedMeta?.webAuthnCredentialId,
        wrappedPin: 'wrappedPin' in metaUpdate ? metaUpdate.wrappedPin : savedMeta?.wrappedPin,
      };
      const persisted = mergedMeta.gistId || mergedMeta.wrappedPin ? mergedMeta : null;
      setSavedMeta(persisted);
      saveBridgeMeta(persisted);
    }
    const bestSnap = pickNewerSnapshot(cachedSnapshotRef.current, snapshot);
    if (bestSnap?.state && snapshot && bestSnap === snapshot) {
      persistSnapshotPatch(snapshot, snapshot.apiUrl);
    }
  };

  const handleLockToPortal = () => {
    pollAbortRef.current?.abort();
    pollingPausedRef.current = true;
    sessionPinRef.current = null;
    passkeyVerifiedRef.current = false;
    setPasskeyTarget(null);
    setPendingHashChallenge(null);
    setShowBridgeModal(false);
    setConsoleExpanded(false);
    setPollError(null);
    setIsCachedOffline(false);
    setConnection(null);
    if (authUser) {
      if (cloudStatus?.backend === 'cloudflare') {
        void logoutCloudSession();
        setCloudStatus((prev) => (prev ? { ...prev, authenticated: false, user: null, pendingDiscord: null } : prev));
      } else {
        if (authUser.authProvider === 'discord') {
          void logoutDiscordSession();
        }
        clearLocalSession();
      }
      setAuthUser(null);
      setAdminNotifications([]);
      setUnreadNotifCount(0);
      setIgnBannerDismissed(false);
    }
  };

  const handleForgetDevice = () => {
    clearSavedBridgeMeta();
    clearPasskeyRecord();
    passkeyVerifiedRef.current = false;
    clearCachedSnapshot();
    setSavedMeta(null);
    setCachedSnapshotState(null);
    handleLockToPortal();
  };

  const handleConnect = (
    conn: ActiveConnection,
    metaUpdate?: Partial<SavedBridgeMeta>,
    sessionPin?: string,
    verifiedState?: ServerState,
    gistSnapshot?: CachedServerSnapshot | null,
  ) => {
    if (sessionPin) {
      sessionPinRef.current = sessionPin;
    }
    setPendingHashChallenge(null);
    pollAbortRef.current?.abort();
    pollingPausedRef.current = conn.apiUrl === 'offline://cached';
    setStoppedCleanlyBanner(null);
    setPollError(null);
    setBridgeError(null);
    setIsCachedOffline(false);
    setRealSettings(null);
    setRealSnapshots([]);
    setRealPlayersOverview(null);
    setRealSpark(null);
    setRealRadar(null);
    setRealLedger(null);
    setRealSchedules(null);

    if (verifiedState) {
      const nowIso = new Date().toISOString();
      setRealState(verifiedState);
      setLastLiveAt(nowIso);
      persistSnapshotPatch({ state: verifiedState, recordedAt: nowIso }, conn.apiUrl);
    } else {
      const bestSnap = pickNewerSnapshot(cachedSnapshotRef.current, gistSnapshot);
      if (bestSnap?.state) {
        if (gistSnapshot && bestSnap === gistSnapshot) {
          persistSnapshotPatch(gistSnapshot, gistSnapshot.apiUrl || conn.apiUrl);
        }
        hydrateFromCachedSnapshot(bestSnap);
      } else {
        setRealState(null);
      }
    }
    setModSearchResults([]);
    setInspectorOpen(false);
    setInspectorDetail(null);
    setShowBridgeModal(false);

    if (metaUpdate) {
      const merged: SavedBridgeMeta = {
        gistId: metaUpdate.gistId ?? savedMeta?.gistId ?? '',
        lastHostLabel:
          'lastHostLabel' in metaUpdate ? metaUpdate.lastHostLabel : savedMeta?.lastHostLabel,
        webAuthnEnabled:
          'webAuthnEnabled' in metaUpdate ? metaUpdate.webAuthnEnabled : savedMeta?.webAuthnEnabled,
        webAuthnCredentialId:
          'webAuthnCredentialId' in metaUpdate
            ? metaUpdate.webAuthnCredentialId
            : savedMeta?.webAuthnCredentialId,
        wrappedPin: 'wrappedPin' in metaUpdate ? metaUpdate.wrappedPin : savedMeta?.wrappedPin,
      };
      const persisted = merged.gistId || merged.wrappedPin ? merged : null;
      setSavedMeta(persisted);
      saveBridgeMeta(persisted);
    }

    setConnection(conn);
  };

  const handleStartDemo = () => {
    pollAbortRef.current?.abort();
    pollingPausedRef.current = false;
    setStoppedCleanlyBanner(null);
    setPollError(null);
    setBridgeError(null);
    setIsCachedOffline(false);
    setRealState(null);
    setRealSettings(null);
    setRealSnapshots([]);
    setRealPlayersOverview(null);
    setRealSpark(null);
    setRealRadar(null);
    setRealLedger(null);
    setRealSchedules(null);
    setModSearchResults([]);
    setInspectorOpen(false);
    setInspectorDetail(null);
    setShowBridgeModal(false);
    setDemoStore(createInitialDemoStore());
    setConnection({ mode: 'demo', apiUrl: 'demo://local', token: 'demo' });
  };

  const handleAction = async (action: ActionName, cmd?: string) => {
    if (!connection) return;
    const role = connection.mode === 'demo' ? demoStore.state.role : realState?.role;
    if (role === 'viewer') {
      showNotice('Read-Only Friend Mode: admin actions are disabled.', '#ef4444');
      return;
    }

    if (connection.mode === 'demo') {
      setBusyAction(action);
      const { store: nextStore, response } = applyDemoAction(demoStore, action, cmd);
      setDemoStore(nextStore);
      if (inspectorOpen && inspectorDetail) {
        try {
          setInspectorDetail(getDemoPlayerDetail(nextStore, { uuid: inspectorDetail.uuid }));
        } catch {
          // ignore if player no longer present
        }
      }
      showNotice(response.msg, response.col);
      if (action === 'stop_sync') {
        setStoppedCleanlyBanner(
          'Stop & Sync completed — world synced to Google Drive and Colab tunnel disconnected cleanly.',
        );
      } else if (action === 'start' || action === 'restart') {
        setStoppedCleanlyBanner(null);
      }
      setBusyAction(null);
      return;
    }

    if (connection.apiUrl === 'offline://cached') {
      showNotice('Viewing offline snapshot — Re-link or connect live bridge to send actions.', '#f59e0b');
      return;
    }

    setBusyAction(action);
    try {
      if (action === 'start' || action === 'restart') {
        pollingPausedRef.current = false;
        setStoppedCleanlyBanner(null);
      }
      const res = await postServerAction(connection.apiUrl, connection.token, action, cmd);
      showNotice(res.msg, res.col);

      const actionFailed =
        res.msg.startsWith('Error:') || res.col === '#f87171' || res.col === '#ef4444';

      if (action === 'stop_sync' && !actionFailed) {
        pollingPausedRef.current = true;
        pollAbortRef.current?.abort();
        setPollError(null);
        const offlineState = (prev: ServerState | null) =>
          prev
            ? {
                ...prev,
                status: 'OFFLINE' as const,
                online: 0,
                players: [],
                ping_ms: null,
                cpu: null,
                playit_state: 'Offline',
                bedrock_state: 'Offline',
                status_msg: res.msg,
                status_col: res.col,
              }
            : prev;
        setRealState((prev) => {
          const next = offlineState(prev);
          if (next) persistSnapshotPatch({ state: next, recordedAt: new Date().toISOString() }, connection.apiUrl);
          return next;
        });
        setIsCachedOffline(true);
        setStoppedCleanlyBanner(
          'Stop & Sync triggered — polling paused so Colab can shut down the tunnel cleanly.',
        );
      } else {
        await pollRealState(connection, false);
        if (action === 'backup' && !actionFailed && activeTab === 'backups') {
          loadSnapshots();
        }
        if (
          action === 'cmd' &&
          cmd &&
          /^(whitelist|fwhitelist|op|deop|kick|ban|pardon)\b/i.test(cmd.trim())
        ) {
          if (activeTab === 'players') {
            loadPlayersOverview();
          }
          if (inspectorOpen && inspectorDetail) {
            try {
              const updated = await fetchPlayerDetail(connection.apiUrl, connection.token, {
                uuid: inspectorDetail.uuid,
                name: inspectorDetail.name,
              });
              setInspectorDetail(updated);
            } catch {
              // ignore transient refresh failure
            }
          }
        }
      }
    } catch (err) {
      if (action === 'stop_sync') {
        pollingPausedRef.current = true;
        pollAbortRef.current?.abort();
        setPollError(null);
        setRealState((prev) =>
          prev
            ? {
                ...prev,
                status: 'OFFLINE',
                online: 0,
                players: [],
                ping_ms: null,
                cpu: null,
                playit_state: 'Offline',
                bedrock_state: 'Offline',
              }
            : prev,
        );
        setStoppedCleanlyBanner(
          'Stop & Sync sent — Colab tunnel closed as expected.',
        );
      } else {
        showNotice(
          err instanceof Error ? err.message : `Action "${action}" failed`,
          '#ef4444',
        );
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveWaypoint = async (payload: {
    action: 'add' | 'delete';
    name: string;
    dimension?: string;
    x?: number;
    y?: number;
    z?: number;
    color?: string;
  }) => {
    if (!connection) return;
    const role = connection.mode === 'demo' ? demoStore.state.role : realState?.role;
    if (role === 'viewer') {
      showNotice('Read-Only Friend Mode: waypoint edits are disabled.', '#ef4444');
      return;
    }
    try {
      if (connection.mode === 'demo') {
        const { store: nextStore, response } = applyDemoWaypoint(demoStore, payload);
        setDemoStore(nextStore);
        showNotice(response.msg, response.col);
        return;
      }
      const res = await postWaypoint(connection.apiUrl, connection.token, payload);
      showNotice(res.msg, res.col);
      await loadRadar(false, { source: mapSource });
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Waypoint update failed', '#ef4444');
    }
  };

  const handleClearTrails = async (player?: string) => {
    if (!connection) return;
    const role = connection.mode === 'demo' ? demoStore.state.role : realState?.role;
    if (role === 'viewer') {
      showNotice('Read-Only Friend Mode: trail edits are disabled.', '#ef4444');
      return;
    }
    try {
      if (connection.mode === 'demo') {
        const { store: nextStore, response } = applyDemoClearTrails(demoStore, player);
        setDemoStore(nextStore);
        showNotice(response.msg, response.col);
        return;
      }
      const res = await postTrailAction(connection.apiUrl, connection.token, {
        action: 'clear',
        player,
      });
      showNotice(res.msg, res.col);
      await loadRadar(false, { source: mapSource });
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to clear trails', '#ef4444');
    }
  };

  const handleSearchMods = async (query: string) => {
    if (!connection) return;
    setSearchingMods(true);
    try {
      if (connection.mode === 'demo') {
        const res = searchDemoMods(demoStore, query);
        setModSearchResults(res.results);
        return;
      }
      const res = await searchModrinthMods(connection.apiUrl, connection.token, query);
      setModSearchResults(res.results ?? []);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Modrinth search failed', '#ef4444');
    } finally {
      setSearchingMods(false);
    }
  };

  const handleModOp = async (op: 'install' | 'toggle' | 'remove', val: string) => {
    if (!connection) return;
    const role = connection.mode === 'demo' ? demoStore.state.role : realState?.role;
    if (role === 'viewer') {
      showNotice('Read-Only Friend Mode: mod changes are disabled.', '#ef4444');
      return;
    }
    setModBusy(true);
    try {
      if (connection.mode === 'demo') {
        const { store: nextStore, response } = applyDemoModOp(demoStore, op, val);
        setDemoStore(nextStore);
        showNotice(response.msg, response.col);
        return;
      }
      const res = await postModAction(
        connection.apiUrl,
        connection.token,
        op,
        op === 'install' ? { slug: val } : { file: val },
      );
      showNotice(res.msg, res.col);
      await pollRealState(connection, false);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Mod operation failed', '#ef4444');
    } finally {
      setModBusy(false);
    }
  };

  const handleSaveSchedules = async (next: ScheduleConfig) => {
    if (!connection) return;
    const role = connection.mode === 'demo' ? demoStore.state.role : realState?.role;
    if (role === 'viewer') {
      showNotice('Read-Only Friend Mode: schedule updates are disabled.', '#ef4444');
      return;
    }
    setSavingSchedules(true);
    try {
      if (connection.mode === 'demo') {
        const { store: nextStore, response } = applyDemoSchedules(demoStore, next);
        setDemoStore(nextStore);
        showNotice(response.msg, response.col);
        return;
      }
      const res = await postSchedules(connection.apiUrl, connection.token, next);
      showNotice(res.msg, res.col);
      await loadSchedules();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to save schedules', '#ef4444');
    } finally {
      setSavingSchedules(false);
    }
  };

  const handleSaveSettings = async (next: ServerSettings, restart: boolean) => {
    if (!connection) return;
    setSavingSettings(true);
    try {
      if (connection.mode === 'demo') {
        const { store: nextStore, response } = applyDemoSettings(demoStore, next, restart);
        setDemoStore(nextStore);
        showNotice(response.msg, response.col);
        return;
      }
      const res = await postServerSettings(connection.apiUrl, connection.token, next, restart);
      showNotice(res.msg, res.col);
      if (restart) {
        setRealSettings(next);
      } else {
        await loadSettings();
      }
      await pollRealState(connection, false);
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : 'Failed to save settings',
        '#ef4444',
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRestoreSnapshot = async (name: string) => {
    if (!connection) return;
    setRestoringSnapshot(true);
    try {
      if (connection.mode === 'demo') {
        const { store: nextStore, response } = restoreDemoSnapshot(demoStore, name);
        setDemoStore(nextStore);
        showNotice(response.msg, response.col);
        return;
      }
      const res = await postRestoreSnapshot(connection.apiUrl, connection.token, name);
      showNotice(res.msg, res.col);
      await pollRealState(connection, false);
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : 'Failed to restore snapshot',
        '#ef4444',
      );
    } finally {
      setRestoringSnapshot(false);
    }
  };

  const handleDownloadSnapshot = async (name: string) => {
    if (!connection) return;
    const role = connection.mode === 'demo' ? demoStore.state.role : realState?.role;
    if (role === 'viewer') {
      showNotice('Read-Only Friend Mode: backup downloads are disabled.', '#ef4444');
      return;
    }

    setDownloadingSnapshot(name);
    try {
      if (connection.mode === 'demo') {
        const { blob, filename } = await buildDemoSnapshotArchive(demoStore, name);
        triggerBlobDownload(blob, filename);
        showNotice(`Downloaded demo world archive (${filename})`, '#10b981');
        return;
      }

      if (connection.apiUrl === 'offline://cached') {
        showNotice(
          'Viewing offline snapshot — Re-link or connect live bridge to download backups.',
          '#f59e0b',
        );
        return;
      }

      const meta = await checkSnapshotDownload(connection.apiUrl, connection.token, name);
      const downloadUrl = buildSnapshotDownloadUrl(connection.apiUrl, connection.token, name);
      triggerBrowserDownload(downloadUrl, meta.name || name);
      showNotice(`Downloading ${meta.name || name}...`, '#10b981');
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : 'Failed to download backup',
        '#ef4444',
      );
    } finally {
      setDownloadingSnapshot(null);
    }
  };

  const handleInspectSnapshot = useCallback(
    async (snap: SnapshotInfo) => {
      if (!connection) return;
      setBackupInspectorSnap(snap);
      setBackupInspectorOpen(true);
      setBackupInspectorError(null);
      setBackupInspectorBundle(null);

      if (connection.mode === 'demo') {
        setBackupInspectorBundle(buildDemoBackupInspection(demoStore, snap));
        return;
      }

      if (connection.apiUrl === 'offline://cached') {
        setBackupInspectorError('Connect live bridge to inspect historical backup archives.');
        return;
      }

      setBackupInspectorLoading(true);
      try {
        const [playersRes, radarRes, ledgerRes] = await Promise.all([
          fetchPlayersOverview(connection.apiUrl, connection.token, { backup: snap.name }).catch(() =>
            fetchPlayersOverview(connection.apiUrl, connection.token),
          ),
          fetchWorldMap(connection.apiUrl, connection.token, { source: 'backup', backup: snap.name }).catch(() =>
            fetchWorldMap(connection.apiUrl, connection.token, { source: 'backup' }),
          ),
          fetchLedger(connection.apiUrl, connection.token, {
            windowMin: LEDGER_WINDOW_MINUTES,
            backup: snap.name,
            limit: 120,
          }).catch(() =>
            fetchLedger(connection.apiUrl, connection.token, {
              windowMin: LEDGER_WINDOW_MINUTES,
              limit: 120,
            }),
          ),
        ]);

        const perBackupSupported = Boolean(
          radarRes.source_label?.includes(snap.name) ||
            ledgerRes.db_path?.includes(snap.name),
        );

        setBackupInspectorBundle({
          snapshot: snap,
          players: playersRes,
          playerDetails: {},
          radar: {
            ...radarRes,
            active_source: 'backup',
            source_label: radarRes.source_label || `Archive · ${snap.name}`,
          },
          ledger: ledgerRes,
          perBackupSupported,
          note: perBackupSupported
            ? undefined
            : 'Current bridge serves the latest archive snapshot; upgrade your launcher to expose per-snapshot diffs.',
        });
      } catch (err) {
        setBackupInspectorError(
          err instanceof Error ? err.message : 'Unable to load backup archive data.',
        );
      } finally {
        setBackupInspectorLoading(false);
      }
    },
    [connection, demoStore],
  );

  const handleLoadBackupPlayerDetail = useCallback(
    async (
      snapshotName: string,
      player: { uuid?: string; name?: string },
    ): Promise<PlayerDetailResponse | null> => {
      if (!connection) return null;
      if (connection.mode === 'demo') {
        const targetSnap = demoStore.snapshots.find((s) => s.name === snapshotName) ?? backupInspectorSnap;
        if (targetSnap) {
          const bundle = buildDemoBackupInspection(demoStore, targetSnap);
          if (player.uuid && bundle.playerDetails[player.uuid]) {
            return bundle.playerDetails[player.uuid];
          }
          const byName = Object.values(bundle.playerDetails).find(
            (p) => player.name && p.name.toLowerCase() === player.name.toLowerCase(),
          );
          if (byName) return byName;
        }
        return null;
      }
      try {
        return await fetchPlayerDetail(connection.apiUrl, connection.token, {
          ...player,
          backup: snapshotName,
        });
      } catch {
        try {
          return await fetchPlayerDetail(connection.apiUrl, connection.token, player);
        } catch {
          return null;
        }
      }
    },
    [connection, demoStore, backupInspectorSnap],
  );

  // When connected to a live bridge, quietly cache the public landing summary
  // and known player roster locally so cover stats & registration checks stay fresh.
  useEffect(() => {
    if (!connection || connection.mode !== 'real' || connection.apiUrl === 'offline://cached') {
      return;
    }
    const now = Date.now();
    if (realPlayersOverview?.known?.length) {
      saveLocalKnownPlayers(realPlayersOverview.known.map((p) => p.name));
    }
    if (!realState) return;
    const summaryPatch = {
      status: realState.status,
      online: realState.online,
      max: realState.max,
      players: realState.players,
      tps: realState.tps,
    };
    const knownNames = realPlayersOverview?.known?.map((p) => p.name);
    const sig = buildServerSummarySignature(summaryPatch, knownNames);
    const elapsed = now - lastSummarySyncRef.current;
    const changed = sig !== lastSummarySigRef.current;

    // Local cache stays snappy (15s), while remote Cloudflare writes are deduplicated
    // and throttled (60s on change, 5m heartbeat when unchanged) to protect Worker quota.
    if (elapsed >= 15000) {
      saveLocalServerSummary(summaryPatch);
      if (cloudStatus?.backend !== 'cloudflare' || authUser?.role !== 'admin') {
        lastSummarySyncRef.current = now;
        lastSummarySigRef.current = sig;
        setPublicInfo(getLocalPublicServerInfo(true));
        return;
      }
    }

    if (cloudStatus?.backend !== 'cloudflare' || authUser?.role !== 'admin') return;
    if (document.hidden || isCloudRateLimited()) return;
    const minIntervalMs = changed ? 60_000 : 300_000;
    if (lastSummarySyncRef.current > 0 && elapsed < minIntervalMs) return;

    lastSummarySyncRef.current = now;
    void syncCloudServerMetadata({
      summary: summaryPatch,
      knownPlayers: knownNames,
    }).then((ok) => {
      if (ok) {
        lastSummarySigRef.current = sig;
        if (changed) {
          void fetchCloudPublicServerInfo({ force: true }).then((info) => {
            if (info) setPublicInfo(info);
          });
        }
      }
    });
  }, [connection, realState, realPlayersOverview, cloudStatus?.backend, authUser?.role]);

  const handleRelink = async () => {
    const gistId = connection?.gistId || savedMeta?.gistId;
    if (!gistId) {
      setShowBridgeModal(true);
      return;
    }

    if (!sessionPinRef.current) {
      setBridgeError('Enter your Master PIN to re-fetch and decrypt the latest Gist endpoint.');
      setShowBridgeModal(true);
      return;
    }

    setRelinking(true);
    try {
      const { endpoint, snapshot } = await fetchGistAndDecrypt(gistId, sessionPinRef.current);
      pollingPausedRef.current = endpoint.url === 'offline://cached';
      setStoppedCleanlyBanner(null);
      setPollError(null);
      const bestSnap = pickNewerSnapshot(cachedSnapshotRef.current, snapshot);
      if (bestSnap?.state) {
        if (snapshot && bestSnap === snapshot) {
          persistSnapshotPatch(snapshot, endpoint.url !== 'offline://cached' ? endpoint.url : snapshot.apiUrl);
        }
        hydrateFromCachedSnapshot(bestSnap);
      }
      const nextConn: ActiveConnection = {
        mode: 'real',
        apiUrl: endpoint.url,
        token: endpoint.k,
        gistId,
      };
      setConnection(nextConn);
      if (savedMeta && endpoint.url !== 'offline://cached') {
        const updated = {
          ...savedMeta,
          lastHostLabel: extractHostLabel(endpoint.url) ?? savedMeta.lastHostLabel,
        };
        setSavedMeta(updated);
        saveBridgeMeta(updated);
      }
      showNotice(
        endpoint.url === 'offline://cached'
          ? 'Loaded offline snapshot from Secret Gist'
          : 'Bridge endpoint refreshed from Secret Gist',
        '#10b981',
      );
    } catch (err) {
      setBridgeError(err instanceof Error ? err.message : 'Re-link failed.');
      setShowBridgeModal(true);
    } finally {
      setRelinking(false);
    }
  };

  const activeState: ServerState | null =
    connection ? (connection.mode === 'demo' ? demoStore.state : realState) : null;

  const visibleTabIds = getVisibleNavItems(activeState?.role).map((t) => t.id);

  // Track genuine in-game chat message count for the mobile unread badge
  const totalChatCount = (() => {
    const lines = activeState?.logs?.lines ?? [];
    let count = 0;
    for (let i = 0; i < lines.length; i++) {
      if (parseChatLogLine(lines[i], i)) count += 1;
    }
    return count;
  })();

  useEffect(() => {
    if (!activeState) {
      chatBaselineInitRef.current = false;
      return;
    }
    if (!chatBaselineInitRef.current) {
      chatBaselineInitRef.current = true;
      setSeenChatCount(totalChatCount);
      return;
    }
    if (mobileChatOpen || totalChatCount < seenChatCount) {
      setSeenChatCount(totalChatCount);
    }
  }, [activeState, totalChatCount, mobileChatOpen, seenChatCount]);

  const unreadChatCount = mobileChatOpen ? 0 : Math.max(0, totalChatCount - seenChatCount);

  // Unified live event detection (chat, presence, health thresholds, backups, errors)
  useEffect(() => {
    if (!activeState) {
      alertBaselineRef.current = createAlertBaseline();
      return;
    }
    const { nextBaseline, events } = detectNewAlertEvents(alertBaselineRef.current, activeState);
    alertBaselineRef.current = nextBaseline;
    if (!events.length) return;

    const enabledEvents = events.filter((ev) => alertPrefs.categories[ev.category]);
    if (!enabledEvents.length) return;

    setAlertEvents((prev) => {
      const merged = [...enabledEvents.slice().reverse(), ...prev].slice(0, 60);
      saveAlertHistory(merged);
      return merged;
    });

    const top = enabledEvents[enabledEvents.length - 1];
    if (alertPrefs.soundEnabled) {
      playAlertTone(top.category, top.severity, alertPrefs.volume);
    }
    if (alertPrefs.hapticsEnabled) {
      triggerAlertHaptic(top.severity);
    }
    if (alertPrefs.browserAlertsEnabled && typeof document !== 'undefined' && document.hidden) {
      fireBrowserNotification(top, (tab) => selectTab(tab));
    }
  }, [activeState, alertPrefs, selectTab]);

  const unreadAlertEventsCount = alertEvents.filter(
    (e) => !e.read && alertPrefs.categories[e.category],
  ).length;
  const totalUnreadAlerts =
    unreadAlertEventsCount +
    (authUser?.role === 'admin' ? pendingNameRequests.filter((r) => r.status === 'pending').length : 0);

  // Keep browser tab title synced with unread alerts
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const baseTitle = 'MC 26.3 Server Panel';
    document.title = totalUnreadAlerts > 0 ? `(${totalUnreadAlerts}) ${baseTitle}` : baseTitle;
  }, [totalUnreadAlerts]);

  const handleUpdateAlertPrefs = useCallback((next: AlertPreferences) => {
    setAlertPrefs(next);
    saveAlertPreferences(next);
    // Drop unread badges immediately for any category the user just muted.
    setAlertEvents((prev) => {
      const changed = prev.some((e) => !e.read && !next.categories[e.category]);
      if (!changed) return prev;
      const updated = prev.map((e) =>
        !next.categories[e.category] && !e.read ? { ...e, read: true } : e,
      );
      saveAlertHistory(updated);
      return updated;
    });
  }, []);

  const handleToggleChatMute = useCallback(() => {
    setAlertPrefs((prev) => {
      const next: AlertPreferences = {
        ...prev,
        categories: { ...prev.categories, chat: !prev.categories.chat },
      };
      saveAlertPreferences(next);
      return next;
    });
  }, []);

  const handleMarkAlertRead = useCallback((id: string) => {
    setAlertEvents((prev) => {
      const next = prev.map((e) => (e.id === id ? { ...e, read: true } : e));
      saveAlertHistory(next);
      return next;
    });
  }, []);

  const handleMarkAllAlertsRead = useCallback(() => {
    setAlertEvents((prev) => {
      const next = prev.map((e) => ({ ...e, read: true }));
      saveAlertHistory(next);
      return next;
    });
  }, []);

  const handleClearAllAlerts = useCallback(() => {
    setAlertEvents([]);
    saveAlertHistory([]);
  }, []);

  const handleFocusMapCoords = useCallback(
    (target: Omit<MapFocusTarget, 'nonce'>) => {
      setMapFocusTarget({ ...target, nonce: Date.now() });
      selectTab('map');
    },
    [selectTab],
  );

  const activeOverview =
    connection?.mode === 'demo' ? getDemoPlayersOverview(demoStore) : realPlayersOverview;

  const refreshAdminNotifications = useCallback(async () => {
    if (cloudStatus?.backend !== 'cloudflare' || !authUser) return;
    const tasks: Promise<unknown>[] = [
      fetchNameChangeRequests().then((reqData) => {
        if (!reqData) return;
        setMyPendingNameRequest(reqData.myPendingRequest);
        setMyLatestNameRequest(reqData.myLatestRequest);
        setPendingNameRequests(reqData.pendingRequests);
      }),
    ];
    if (authUser.role === 'admin') {
      tasks.push(
        fetchAdminNotifications().then((res) => {
          if (!res) return;
          setAdminNotifications(res.notifications);
          setUnreadNotifCount(res.unreadCount);
        }),
        fetchCloudPublicServerInfo().then((info) => {
          if (info) setPublicInfo(info);
        }),
      );
    }
    await Promise.all(tasks);
  }, [cloudStatus?.backend, authUser]);

  useEffect(() => {
    if (cloudStatus?.backend !== 'cloudflare' || !authUser) return;
    if (!isCloudRateLimited()) {
      void refreshAdminNotifications();
    }
    const id = window.setInterval(() => {
      if (!document.hidden && !isCloudRateLimited()) {
        void refreshAdminNotifications();
      }
    }, 60000);
    return () => window.clearInterval(id);
  }, [cloudStatus?.backend, authUser, refreshAdminNotifications]);

  // If a viewer ever lands on an admin-only tab (e.g. demo role toggle), move them safely away
  useEffect(() => {
    if (activeState?.role === 'viewer' && activeTab === 'backups') {
      setActiveTab('console');
    }
  }, [activeState?.role, activeTab]);

  const handleMarkNotificationsRead = useCallback(async () => {
    const ok = await markAdminNotificationsRead();
    if (ok) {
      setAdminNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadNotifCount(0);
    }
  }, []);

  const handleDecideNameRequest = useCallback(
    async (
      id: string,
      decision: 'approve' | 'reject',
    ): Promise<{ ok: true } | { ok: false; error: string }> => {
      if (cloudStatus?.backend !== 'cloudflare') {
        setPendingNameRequests((prev) => prev.filter((r) => r.id !== id));
        showNotice(
          decision === 'approve' ? 'Request approved (Demo)' : 'Request rejected (Demo)',
          decision === 'approve' ? '#10b981' : '#f59e0b',
        );
        return { ok: true };
      }
      const res = await decideAdminNameRequest({ id, decision });
      if (!res.ok) return res;
      showNotice(
        decision === 'approve'
          ? `Approved ${res.request.discordName} → ${res.request.newName}`
          : `Rejected ${res.request.discordName}'s rename request`,
        decision === 'approve' ? '#10b981' : '#f59e0b',
      );
      await refreshAdminNotifications();
      return { ok: true };
    },
    [cloudStatus?.backend, refreshAdminNotifications, showNotice],
  );

  const handleCancelMyNameRequest = useCallback(
    async (id?: string) => {
      if (cloudStatus?.backend !== 'cloudflare') {
        setMyPendingNameRequest(null);
        showNotice('Pending rename request cancelled', '#f59e0b');
        return;
      }
      const ok = await cancelNameChangeRequest(id);
      if (ok) {
        setMyPendingNameRequest(null);
        showNotice('Pending rename request cancelled', '#f59e0b');
        await refreshAdminNotifications();
      }
    },
    [cloudStatus?.backend, refreshAdminNotifications, showNotice],
  );

  const handleReconnectAutoBridge = useCallback(async () => {
    if (cloudStatus?.backend !== 'cloudflare') return;
    const [bridge, info, status] = await Promise.all([
      fetchCloudBridgeConnection(),
      fetchCloudPublicServerInfo(),
      fetchCloudAuthStatus(),
    ]);
    if (info) setPublicInfo(info);
    if (status) setCloudStatus(status);
    if (bridge && bridge.configured && bridge.mode === 'direct') {
      pollingPausedRef.current = false;
      setConnection({
        mode: 'real',
        apiUrl: bridge.apiUrl,
        token: bridge.token,
      });
      showNotice('Synced live Colab Cloudflare tunnel!', '#10b981');
      return;
    }
    if (status && status.botSyncConfigured === false) {
      showNotice('Add BOT_SYNC_SECRET in Cloudflare Worker settings first.', '#f59e0b');
      return;
    }
    showNotice('No active Colab tunnel reported yet. Paste the instant sync snippet in Colab.', '#f59e0b');
  }, [cloudStatus?.backend, showNotice]);

  const handleUpdateProfile = useCallback(
    async (input: {
      edition: MinecraftEdition;
      username: string;
      reason?: string;
    }): Promise<UpdateProfileResult> => {
      if (cloudStatus?.backend === 'cloudflare') {
        const res = await updateCloudProfile(input);
        if (res.ok) {
          if (res.pendingApproval) {
            setMyPendingNameRequest(res.request);
            setMyLatestNameRequest(res.request);
            showNotice(`Rename request sent for admin approval (${res.request.newName}).`, '#f59e0b');
          } else {
            setAuthUser(res.user);
            setIgnBannerDismissed(false);
            setCloudStatus((prev) => (prev ? { ...prev, user: res.user } : prev));
            showNotice(`Minecraft name synced as ${res.user.inGameName}`, '#10b981');
          }
          void refreshAdminNotifications();
        }
        return res;
      }
      // Local preview fallback mirrors the same admin-approval rule
      const norm = normalizeMinecraftUsername(input.username, input.edition);
      if (!norm.ok) return { ok: false, error: norm.error };
      if (!authUser) return { ok: false, error: 'Sign in first.' };
      if (authUser.role !== 'admin' && authUser.ignLinked !== false) {
        const req: UsernameChangeRequest = {
          id: `demo-${Date.now()}`,
          accountId: authUser.id,
          discordId: authUser.discordId,
          discordName: authUser.discordUsername || authUser.inGameName,
          oldEdition: authUser.edition,
          oldName: authUser.inGameName,
          newEdition: input.edition,
          newName: norm.value.inputName,
          source: 'web',
          status: 'pending',
          reason: input.reason,
          createdAt: new Date().toISOString(),
        };
        setMyPendingNameRequest(req);
        setMyLatestNameRequest(req);
        showNotice(`Rename request sent for admin approval (${req.newName}).`, '#f59e0b');
        return { ok: true, user: authUser, pendingApproval: true, request: req };
      }
      const updated: AuthUserProfile = {
        ...authUser,
        edition: input.edition,
        inGameName: norm.value.inputName,
        ignLinked: true,
      };
      setAuthUser(updated);
      setIgnBannerDismissed(false);
      showNotice(`Minecraft name updated to ${updated.inGameName}`, '#10b981');
      return { ok: true, user: updated, pendingApproval: false };
    },
    [cloudStatus?.backend, authUser, refreshAdminNotifications, showNotice],
  );

  const enterWorkspaceForUser = useCallback(
    (user: AuthUserProfile) => {
      invalidateCloudClientCache();
      setAuthUser(user);
      setAuthModalOpen(false);
      setIgnBannerDismissed(false);

      const applyRoute = (route: ReturnType<typeof resolveConsoleEntryRoute>) => {
        if (route.action === 'enter_direct') {
          pollingPausedRef.current = false;
          setConnection({
            mode: 'real',
            apiUrl: route.apiUrl,
            token: route.token,
          });
          setActiveTab('console');
          showNotice(
            user.ignLinked === false
              ? 'Signed in with Discord! Link your Minecraft name above.'
              : `Welcome ${user.inGameName}! Connected to live server.`,
            '#10b981',
          );
          return;
        }
        if (route.action === 'prompt_passkey_direct') {
          setPasskeyTarget({
            kind: 'direct',
            apiUrl: route.apiUrl,
            token: route.token,
          });
          return;
        }
        if (route.action === 'prompt_gist_unlock') {
          setPasskeyTarget({
            kind: 'gist',
            gistId: route.gistId,
            hasPasskeyVault: route.hasPasskeyVault,
          });
          return;
        }
        if (route.action === 'prompt_bridge_setup') {
          setBridgeError(null);
          setShowBridgeModal(true);
          showNotice(
            'Link your Secret Gist or run the Colab sync snippet once to open the live console directly.',
            '#f59e0b',
          );
          return;
        }
        const init = createInitialDemoStore();
        setDemoStore({
          ...init,
          state: {
            ...init.state,
            role: 'viewer',
          },
        });
        setConnection({ mode: 'demo', apiUrl: 'demo://local', token: 'demo' });
        setActiveTab('home');
        showNotice(
          user.ignLinked === false
            ? 'Signed in with Discord! Link your Minecraft name above.'
            : `Welcome back, ${user.inGameName}!`,
          '#10b981',
        );
      };

      if (cloudStatus?.backend === 'cloudflare') {
        setCloudStatus((prev) =>
          prev ? { ...prev, authenticated: true, user, pendingDiscord: null } : prev,
        );
        void fetchCloudBridgeConnection().then((bridge) => {
          const route = resolveConsoleEntryRoute({
            userRole: user.role,
            passkeyVerifiedThisSession: passkeyVerifiedRef.current,
            cloudBridge: bridge,
            savedMeta,
          });
          applyRoute(route);
        });
        return;
      }

      // Non-cloud preview: still honor remembered Gist Vault + Passkey before falling back!
      const route = resolveConsoleEntryRoute({
        userRole: user.role,
        passkeyVerifiedThisSession: passkeyVerifiedRef.current,
        cloudBridge: { configured: false },
        savedMeta,
      });
      if (route.action === 'prompt_bridge_setup') {
        const init = createInitialDemoStore();
        setDemoStore({
          ...init,
          state: {
            ...init.state,
            role: user.role === 'admin' ? 'admin' : 'viewer',
          },
        });
        setConnection({ mode: 'demo', apiUrl: 'demo://local', token: 'demo' });
        setActiveTab('home');
        showNotice(
          user.role === 'admin'
            ? `Welcome ${user.inGameName}! Open Bridge Settings anytime to link your live server.`
            : `Welcome back, ${user.inGameName}!`,
          '#10b981',
        );
        return;
      }
      applyRoute(route);
    },
    [cloudStatus?.backend, savedMeta, showNotice],
  );

  const renderProfileMenu = (compact = false) =>
    authUser ? (
      <UserProfileMenu
        user={authUser}
        isCloud={cloudStatus?.backend === 'cloudflare'}
        notifications={adminNotifications}
        unreadCount={unreadNotifCount}
        pendingRequests={pendingNameRequests}
        myPendingRequest={myPendingNameRequest}
        myLatestRequest={myLatestNameRequest}
        bridgeLinked={publicInfo.bridgeLinked}
        bridgeUpdatedAt={publicInfo.bridgeUpdatedAt ?? null}
        botSyncConfigured={cloudStatus?.botSyncConfigured}
        onReconnectBridge={
          cloudStatus?.backend === 'cloudflare' && authUser.role === 'admin'
            ? () => void handleReconnectAutoBridge()
            : undefined
        }
        onRefreshNotifications={() => void refreshAdminNotifications()}
        onMarkNotificationsRead={() => void handleMarkNotificationsRead()}
        onDecideRequest={handleDecideNameRequest}
        onCancelMyRequest={handleCancelMyNameRequest}
        onUpdateProfile={handleUpdateProfile}
        onOpenHome={
          connection && activeTab !== 'home' ? () => selectTab('home') : undefined
        }
        onSignOut={handleLockToPortal}
        compact={compact}
      />
    ) : null;

  const paletteCommands: PaletteCommand[] = activeState
    ? buildPaletteCommands({
        role: activeState.role,
        status: activeState.status,
        theme,
        hasGist: Boolean(connection?.gistId || savedMeta?.gistId),
        players: activeOverview?.known
          ? activeOverview.known.map((p) => ({
              name: p.name,
              uuid: p.uuid,
              online: p.online,
              bedrock: p.bedrock,
            }))
          : activeState.players.map((name) => ({
              name,
              online: true,
              bedrock: name.startsWith('.'),
            })),
      })
    : [];

  const handleExecutePaletteCommand = (cmd: PaletteCommand) => {
    const { payload } = cmd;
    if (payload.kind === 'tab') {
      selectTab(payload.tab);
      if (payload.serverSubTab) {
        setServerSubTab(payload.serverSubTab);
      }
    } else if (payload.kind === 'action') {
      void handleAction(payload.action);
    } else if (payload.kind === 'console') {
      selectTab('console');
      void handleAction('cmd', payload.cmd);
    } else if (payload.kind === 'player') {
      selectTab('players');
      void handleInspectPlayer({ uuid: payload.uuid, name: payload.name, sync: activeState?.status === 'ONLINE' });
    } else if (payload.kind === 'theme') {
      toggleTheme();
    } else if (payload.kind === 'bridge') {
      setBridgeError(null);
      setShowBridgeModal(true);
    } else if (payload.kind === 'relink') {
      void handleRelink();
    } else if (payload.kind === 'lock') {
      handleLockToPortal();
    }
  };

  return (
    <ErrorBoundary
      onRetry={() => {
        setPaletteOpen(false);
        setInspectorOpen(false);
        setInspectorError(null);
        setMobileDrawerOpen(false);
        setShowBridgeModal(false);
        setActiveTab('console');
      }}
      onResetBridge={() => {
        setPaletteOpen(false);
        setInspectorOpen(false);
        setInspectorError(null);
        setMobileDrawerOpen(false);
        setBridgeError(null);
        setShowBridgeModal(true);
      }}
    >
      {/* Production Cover / Server Landing Page (initial unauthenticated screen — no console/archive/Gist clutter) */}
      {!connection && !showBridgeModal && (
        <ServerLandingPage
          serverInfo={publicInfo.server}
          user={authUser}
          bridgeLinked={publicInfo.bridgeLinked}
          ledgerWindowMinutes={publicInfo.ledgerWindowMinutes || LEDGER_WINDOW_MINUTES}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenAuth={(nextMode) => {
            setAuthModalMode(nextMode);
            setAuthModalOpen(true);
          }}
          onOpenOwnerBridge={() => {
            setBridgeError(null);
            setShowBridgeModal(true);
          }}
          onEnterConsole={authUser ? () => enterWorkspaceForUser(authUser) : undefined}
          profileMenuSlot={renderProfileMenu()}
        />
      )}

      {/* Player Login / Register Modal (Cloudflare Discord OAuth + D1, local fallback in static preview) */}
      <AuthPortalModal
        open={authModalOpen && !showBridgeModal}
        initialMode={authModalMode}
        cloudStatus={cloudStatus}
        onCloudStatusRecovered={setCloudStatus}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={enterWorkspaceForUser}
        onOpenOwnerBridge={() => {
          setAuthModalOpen(false);
          setBridgeError(null);
          setShowBridgeModal(true);
        }}
      />

      {/* Device Passkey / Master PIN Unlock Gate (triggers on Open Console after reload even when Discord remembers you) */}
      {authUser && (
        <PasskeyUnlockModal
          open={Boolean(passkeyTarget) && !showBridgeModal}
          user={authUser}
          target={passkeyTarget}
          savedMeta={savedMeta}
          onClose={() => setPasskeyTarget(null)}
          onOpenBridgeSettings={() => {
            setPasskeyTarget(null);
            setBridgeError(null);
            setShowBridgeModal(true);
          }}
          onUnlockedDirect={(conn, liveState) => {
            passkeyVerifiedRef.current = true;
            setPasskeyTarget(null);
            handleConnect(conn, undefined, undefined, liveState, null);
            setActiveTab('console');
            showNotice('Passkey verified — live console unlocked!', '#10b981');
          }}
          onUnlockedGist={(conn, metaUpdate, sessionPin, liveState, snapshot) => {
            passkeyVerifiedRef.current = true;
            setPasskeyTarget(null);
            handleConnect(conn, metaUpdate, sessionPin, liveState, snapshot);
            if (conn.apiUrl !== 'offline://cached') {
              setPublicInfo(getLocalPublicServerInfo(true));
            }
            setActiveTab('console');
            showNotice('Live server console unlocked!', '#10b981');
          }}
        />
      )}

      {/* Hidden Owner-Only Bridge Drawer (keeps Gist ID, tunnel URL, and friend links under the hood) */}
      {(showBridgeModal || verifyingHash || Boolean(pendingHashChallenge)) && (
        <ConnectBridgeCard
          savedMeta={savedMeta}
          initialError={bridgeError}
          verifyingHash={verifyingHash}
          pendingHashChallenge={pendingHashChallenge}
          onDismissHashChallenge={() => setPendingHashChallenge(null)}
          onForgetDevice={handleForgetDevice}
          theme={theme}
          onToggleTheme={toggleTheme}
          onConnect={(conn, metaUpdate, sessionPin, verifiedState, gistSnapshot) => {
            handleConnect(conn, metaUpdate, sessionPin, verifiedState, gistSnapshot);
            if (conn.mode === 'real' && conn.apiUrl !== 'offline://cached') {
              setPublicInfo(getLocalPublicServerInfo(true));
            }
          }}
          onSyncOfflineSnapshot={handleSyncOfflineSnapshot}
          onStartDemo={handleStartDemo}
          cachedSnapshot={cachedSnapshotState}
          onViewCached={() => {
            if (!cachedSnapshotState?.state) return;
            hydrateFromCachedSnapshot(cachedSnapshotState);
            setShowBridgeModal(false);
            pollingPausedRef.current = true;
            setConnection({
              mode: 'real',
              apiUrl: 'offline://cached',
              token: '',
              gistId: savedMeta?.gistId,
            });
          }}
          onCancel={() => {
            setShowBridgeModal(false);
            setPendingHashChallenge(null);
          }}
        />
      )}

      {connection && !showBridgeModal && (
        <div
          className={`${
            activeTab === 'console' && activeState
              ? 'h-[100dvh] overflow-hidden'
              : 'min-h-[100dvh] min-[841px]:h-[100dvh] min-[841px]:overflow-hidden'
          } w-full bg-[#f4f5f2] dark:bg-[#0b0e0d] text-[#141816] dark:text-[#eef2f0] relative overflow-x-clip transition-colors flex`}
        >
      {/* Desktop Sidebar */}
      {activeState && (
        <Sidebar
          activeTab={activeTab}
          onSelectTab={selectTab}
          state={activeState}
          mode={connection.mode}
          theme={theme}
          onToggleTheme={toggleTheme}
          hasGist={Boolean(connection.gistId || savedMeta?.gistId)}
          relinking={relinking}
          onRelink={handleRelink}
          onOpenBridge={() => {
            setBridgeError(null);
            setShowBridgeModal(true);
          }}
          onLockConsole={handleLockToPortal}
        />
      )}

      {/* Main Content Shell (with Phone Left-Edge Drawer Pull + Horizontal Tab Swipe) */}
      <div
        onTouchStart={(e) => {
          if (
            typeof window === 'undefined' ||
            window.innerWidth >= 841 ||
            e.touches.length !== 1 ||
            mobileDrawerOpen ||
            mobileChatOpen ||
            mobilePowerOpen ||
            consoleExpanded ||
            inspectorOpen ||
            showBridgeModal ||
            !activeState
          ) {
            return;
          }
          const t = e.touches[0];
          const vw = window.innerWidth;
          const targetEl = e.target instanceof Element ? e.target : null;
          if (targetEl?.closest('[role="dialog"]')) {
            return;
          }
          const isLeftEdge = t.clientX <= 24;
          if (!isLeftEdge && shouldIgnoreSwipeTarget(e.target, t.clientX, vw, 0)) {
            return;
          }
          viewportSwipeRef.current = {
            startX: t.clientX,
            startY: t.clientY,
            lastX: t.clientX,
            lastTime: performance.now(),
            velX: 0,
            isLeftEdge,
            target: e.target,
            kind: 'pending',
          };
        }}
        onTouchMove={(e) => {
          const st = viewportSwipeRef.current;
          if (!st || e.touches.length !== 1) return;
          const t = e.touches[0];
          const dx = t.clientX - st.startX;
          const dy = t.clientY - st.startY;
          const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
          if (st.kind === 'pending') {
            const lock = detectSwipeAxisLock(dx, dy, 10);
            if (lock === 'pending') return;
            if (lock === 'vertical') {
              st.kind = 'vertical';
              return;
            }
            if (!st.isLeftEdge && shouldIgnoreSwipeTarget(st.target, st.startX, vw, dx)) {
              st.kind = 'vertical';
              return;
            }
            st.kind = st.isLeftEdge && dx > 0 ? 'drawer-edge' : 'tab';
          }
          if (st.kind === 'vertical') return;
          const now = performance.now();
          const dt = Math.max(8, now - st.lastTime);
          st.velX = (t.clientX - st.lastX) / dt;
          st.lastX = t.clientX;
          st.lastTime = now;

          if (st.kind === 'drawer-edge') {
            setDrawerEdgeDragPx(Math.max(0, Math.min(340, dx)));
            return;
          }

          const res = evaluateTabSwipe({
            deltaX: dx,
            velocityX: st.velX,
            viewportWidth: vw,
            canGoPrev: Boolean(getAdjacentTab(activeTab, 'prev', visibleTabIds)),
            canGoNext: Boolean(getAdjacentTab(activeTab, 'next', visibleTabIds)),
          });
          setTabSwipeDrag({
            offsetX: res.offsetX,
            dir: dx > 0 ? 'prev' : dx < 0 ? 'next' : null,
            progress: res.progress,
          });
        }}
        onTouchEnd={() => {
          const st = viewportSwipeRef.current;
          viewportSwipeRef.current = null;
          if (!st) return;
          const dx = st.lastX - st.startX;
          if (st.kind === 'drawer-edge') {
            const res = evaluateDrawerGesture({
              mode: 'opening',
              deltaX: dx,
              velocityX: st.velX,
              drawerWidth: 310,
            });
            setDrawerEdgeDragPx(null);
            if (res.commit) setMobileDrawerOpen(true);
            return;
          }
          if (st.kind === 'tab') {
            const res = evaluateTabSwipe({
              deltaX: dx,
              velocityX: st.velX,
              viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 390,
              canGoPrev: Boolean(getAdjacentTab(activeTab, 'prev', visibleTabIds)),
              canGoNext: Boolean(getAdjacentTab(activeTab, 'next', visibleTabIds)),
            });
            setTabSwipeDrag(null);
            if (res.snap) {
              const nextTab = getAdjacentTab(activeTab, res.snap, visibleTabIds);
              if (nextTab) selectTab(nextTab);
            }
          }
        }}
        onTouchCancel={() => {
          const st = viewportSwipeRef.current;
          viewportSwipeRef.current = null;
          setDrawerEdgeDragPx(null);
          setTabSwipeDrag(null);
          if (st && st.kind === 'tab') {
            const dx = st.lastX - st.startX;
            const res = evaluateTabSwipe({
              deltaX: dx,
              velocityX: st.velX,
              viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 390,
              canGoPrev: Boolean(getAdjacentTab(activeTab, 'prev', visibleTabIds)),
              canGoNext: Boolean(getAdjacentTab(activeTab, 'next', visibleTabIds)),
            });
            if (res.snap) {
              const nextTab = getAdjacentTab(activeTab, res.snap, visibleTabIds);
              if (nextTab) selectTab(nextTab);
            }
          }
        }}
        className={`flex-1 min-w-0 flex flex-col touch-pan-y ${
          activeTab === 'console' && activeState
            ? 'h-full overflow-hidden'
            : 'min-[841px]:h-full min-[841px]:overflow-hidden'
        }`}
      >
        {activeState && activeTab !== 'home' && (
          <TopActionBar
            state={activeState}
            mode={connection.mode}
            theme={theme}
            onToggleTheme={toggleTheme}
            busyAction={busyAction}
            onAction={handleAction}
            activeTab={activeTab}
            onSelectTab={selectTab}
            hasGist={Boolean(connection.gistId || savedMeta?.gistId)}
            relinking={relinking}
            onRelink={handleRelink}
            drawerOpen={mobileDrawerOpen}
            onDrawerOpenChange={setMobileDrawerOpen}
            edgeDragPx={drawerEdgeDragPx}
            onOpenBridge={() => {
              setBridgeError(null);
              setShowBridgeModal(true);
            }}
            onLockConsole={handleLockToPortal}
            profileMenu={renderProfileMenu(true)}
            onOpenPalette={(rect) => {
              setPaletteOrigin(
                rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null,
              );
              setPaletteOpen(true);
            }}
            onOpenPowerHub={() => setMobilePowerOpen(true)}
            onOpenChat={() => setMobileChatOpen(true)}
            onOpenNotifications={() => setNotifCenterOpen(true)}
            unreadAlertCount={totalUnreadAlerts}
          />
        )}

        {/* Always-visible top-right profile bar when viewing Server Overview inside workspace */}
        {activeState && activeTab === 'home' && authUser && (
          <div className="sticky top-0 z-30 flex items-center justify-end gap-2 px-3 sm:px-5 h-12 bg-[#f4f5f2]/90 dark:bg-[#0b0e0d]/90 backdrop-blur-md border-b border-[#e2e5df]/70 dark:border-[#232c28]/70 shrink-0">
            {renderProfileMenu()}
          </div>
        )}

        {/* Phone Horizontal Swipe Peek Pill Indicator */}
        {tabSwipeDrag && tabSwipeDrag.dir && tabSwipeDrag.progress > 0.14 && (() => {
          const targetTab = getAdjacentTab(activeTab, tabSwipeDrag.dir, visibleTabIds);
          if (!targetTab) return null;
          const isPrev = tabSwipeDrag.dir === 'prev';
          const ready = tabSwipeDrag.progress >= 1;
          return (
            <div
              aria-hidden="true"
              className={`min-[841px]:hidden pointer-events-none fixed top-1/2 -translate-y-1/2 z-40 inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-bold shadow-lg backdrop-blur-md transition-all duration-150 ${
                isPrev ? 'left-2.5' : 'right-2.5'
              } ${
                ready
                  ? 'border-teal-400 bg-teal-600 text-white scale-105'
                  : 'border-[#d6dad2] dark:border-[#2a3530] bg-white/90 dark:bg-[#151b19]/90 text-[#141816] dark:text-[#eef2f0]'
              }`}
              style={{ opacity: Math.min(1, 0.35 + tabSwipeDrag.progress * 0.65) }}
            >
              {isPrev && <ChevronLeft className="h-3.5 w-3.5" />}
              <span>{TAB_LABELS[targetTab]}</span>
              {!isPrev && <ChevronRight className="h-3.5 w-3.5" />}
            </div>
          );
        })()}

        {/* Outdated Colab Backend Warning */}
        {connection.mode === 'real' && activeState && (activeState.api_version ?? 0) < 11 && (
          <div
            role="status"
            className="mx-3 sm:mx-6 mt-3 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-amber-700/30 dark:border-amber-400/35 bg-amber-50 dark:bg-amber-500/15 px-4 py-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
              <span>
                Your running Google Colab backend is reporting API v{activeState.api_version ?? 0} (latest is v11) — replace &amp; re-run{' '}
                <code className="font-mono font-semibold">UI_Minecraft_Server_Launcher.py</code> in Colab to enable 5m/1h rolling snapshots and the permanent Discord <code className="font-mono">/chatarchive</code> channel.
              </span>
            </div>
            <a
              href="./UI_Minecraft_Server_Launcher.py"
              download="UI_Minecraft_Server_Launcher.py"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-amber-700/30 dark:border-amber-400/40 bg-white/80 dark:bg-[#151b19] px-2.5 py-1 text-xs font-bold text-amber-900 dark:text-amber-200 hover:bg-white dark:hover:bg-[#1b2320] transition-colors"
            >
              Download .py
            </a>
          </div>
        )}

        {/* Prompt Discord-synced users to link their Minecraft in-game name if not yet set */}
        {authUser && authUser.ignLinked === false && !ignBannerDismissed && (
          <LinkIgnBanner
            user={authUser}
            onSave={handleUpdateProfile}
            onDismiss={() => setIgnBannerDismissed(true)}
          />
        )}

        {/* Read-Only Friend Mode Banner & Demo Role Toggle */}
        {activeState?.role === 'viewer' && (
          <div
            role="status"
            className="mx-3 sm:mx-6 mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-700/25 dark:border-sky-400/35 bg-sky-50 dark:bg-sky-500/15 px-4 py-2.5 text-xs sm:text-sm text-sky-900 dark:text-sky-200"
          >
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-300" />
              <span className="font-semibold">
                Member View — View status, TPS, players, inventory &amp; world map.
              </span>
            </div>
            {connection.mode === 'demo' && (
              <button
                type="button"
                onClick={() =>
                  setDemoStore((prev) => ({
                    ...prev,
                    state: { ...prev.state, role: 'admin' },
                  }))
                }
                className="min-h-[34px] rounded-lg border border-sky-700/30 bg-white dark:bg-[#151b19] px-3 py-1 text-xs font-bold text-sky-800 dark:text-sky-200 hover:bg-sky-100"
              >
                Switch to Admin View (Demo)
              </button>
            )}
          </div>
        )}

        {connection.mode === 'demo' && activeState?.role !== 'viewer' && (
          <div className="mx-2.5 sm:mx-6 mt-2 sm:mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-teal-700/20 dark:border-teal-400/25 bg-teal-50/75 dark:bg-teal-500/10 px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs text-teal-900 dark:text-teal-200 shrink-0">
            <span className="truncate font-medium">
              <span className="sm:hidden">UI Sandbox · Simulated</span>
              <span className="hidden sm:inline">UI Sandbox — Interactive simulated telemetry (no real server connected).</span>
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setDemoStore((prev) => ({
                    ...prev,
                    state: { ...prev.state, role: 'viewer' },
                  }))
                }
                className="min-h-[28px] sm:min-h-[30px] rounded-lg border border-teal-700/25 bg-white dark:bg-[#151b19] px-2 sm:px-2.5 py-0.5 text-[11px] sm:text-xs font-bold text-teal-800 dark:text-teal-200 hover:bg-teal-100 whitespace-nowrap"
              >
                <span className="sm:hidden">Friend</span>
                <span className="hidden sm:inline">Friend View</span>
              </button>
              <button
                type="button"
                onClick={handleLockToPortal}
                className="min-h-[28px] sm:min-h-[30px] rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-2 sm:px-2.5 py-0.5 text-[11px] sm:text-xs font-semibold text-[#141816] dark:text-[#eef2f0] whitespace-nowrap"
              >
                <span className="sm:hidden">Exit</span>
                <span className="hidden sm:inline">Exit Sandbox</span>
              </button>
            </div>
          </div>
        )}

        {/* Offline PWA Banner */}
        {!isBrowserOnline && (
          <div
            role="status"
            className="mx-3 sm:mx-6 mt-3 flex items-center gap-2.5 rounded-xl border border-amber-700/30 dark:border-amber-400/35 bg-amber-50 dark:bg-amber-500/15 px-4 py-2.5 text-xs sm:text-sm font-medium text-amber-900 dark:text-amber-200"
          >
            <WifiOff className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
            <span>
              You are currently offline. Live bridge requests will resume once network connectivity returns.
            </span>
          </div>
        )}

        {/* Clean Stop & Sync Banner */}
        {stoppedCleanlyBanner && (
          <div
            role="status"
            className="mx-3 sm:mx-6 mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-700/25 dark:border-emerald-400/35 bg-emerald-50 dark:bg-emerald-500/15 px-4 py-3 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <span className="font-medium">{stoppedCleanlyBanner}</span>
            </div>
            <div className="flex items-center gap-2">
              {connection.mode === 'real' && (
                <button
                  type="button"
                  onClick={() => {
                    pollingPausedRef.current = false;
                    setStoppedCleanlyBanner(null);
                    pollRealState(connection, true);
                  }}
                  className="min-h-[36px] rounded-lg border border-emerald-700/30 dark:border-emerald-400/35 bg-white dark:bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-100 hover:bg-emerald-100 dark:hover:bg-emerald-500/30"
                >
                  Resume Polling
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowBridgeModal(true)}
                className="min-h-[36px] rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-3 py-1 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#f4f5f2] dark:hover:bg-[#1b2320]"
              >
                Bridge Settings
              </button>
            </div>
          </div>
        )}

        {/* Offline Snapshot or Connection Error Banner */}
        {(isCachedOffline || pollError) && !stoppedCleanlyBanner && (
          <div
            role={isCachedOffline ? 'status' : 'alert'}
            className={`shrink-0 mx-2.5 sm:mx-4 mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs ${
              isCachedOffline
                ? 'border-amber-700/30 dark:border-amber-400/35 bg-amber-50 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200'
                : 'border-rose-700/30 dark:border-rose-400/35 bg-rose-50 dark:bg-rose-500/15 text-rose-900 dark:text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {isCachedOffline ? (
                <History className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-700 dark:text-rose-400" />
              )}
              <span className="font-medium truncate">
                {isCachedOffline
                  ? `Colab / Cloudflare Offline · Hosting snapshot recorded ${
                      lastLiveAt
                        ? `${formatSnapshotAge(lastLiveAt)} (${formatIstDateTime(lastLiveAt, { includeSeconds: false })})`
                        : 'before disconnect'
                    }`
                  : pollError}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {connection.apiUrl !== 'offline://cached' && (
                <button
                  type="button"
                  onClick={() => pollRealState(connection, true)}
                  className="min-h-[32px] inline-flex items-center gap-1 rounded-lg border border-amber-700/30 dark:border-amber-400/35 bg-white dark:bg-[#1b2320] px-2.5 py-1 text-xs font-bold text-[#141816] dark:text-[#eef2f0]"
                >
                  <RefreshCw className={`h-3 w-3 ${refreshingState ? 'animate-spin' : ''}`} />
                  <span>Retry</span>
                </button>
              )}
              {(connection.gistId || savedMeta?.gistId) && (
                <button
                  type="button"
                  onClick={handleRelink}
                  disabled={relinking}
                  className="min-h-[32px] inline-flex items-center gap-1 rounded-lg border border-teal-700/30 dark:border-teal-400/35 bg-white dark:bg-[#1b2320] px-2.5 py-1 text-xs font-bold text-teal-800 dark:text-teal-300"
                >
                  <RefreshCw className={`h-3 w-3 ${relinking ? 'animate-spin' : ''}`} />
                  <span>Re-link</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowBridgeModal(true)}
                className="min-h-[32px] inline-flex items-center gap-1 rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-2.5 py-1 text-xs font-semibold text-[#141816] dark:text-[#eef2f0]"
              >
                <Link2 className="h-3 w-3" />
                <span>Bridge</span>
              </button>
              <button
                type="button"
                onClick={handleLockToPortal}
                className="min-h-[32px] inline-flex items-center gap-1 rounded-lg border border-amber-700/30 dark:border-amber-400/35 bg-white dark:bg-[#1b2320] px-2.5 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300"
              >
                <span>Exit Archive</span>
              </button>
            </div>
          </div>
        )}

        {/* Action Feedback Toast (floating cleanly above dock/nav, swipe to dismiss on phone) */}
        {toast && (
          <div
            key={toast.id}
            role="status"
            data-swipe-ignore="true"
            onTouchStart={(e) => {
              if (e.touches.length !== 1) return;
              toastDragRef.current = { startX: e.touches[0].clientX, lastX: e.touches[0].clientX };
            }}
            onTouchMove={(e) => {
              if (!toastDragRef.current || e.touches.length !== 1) return;
              const x = e.touches[0].clientX;
              toastDragRef.current.lastX = x;
              setToastOffsetX(Math.round(x - toastDragRef.current.startX));
            }}
            onTouchEnd={() => {
              const cur = toastDragRef.current;
              toastDragRef.current = null;
              if (cur && Math.abs(cur.lastX - cur.startX) > 72) {
                setToastOffsetX(0);
                dismissToast();
              } else {
                setToastOffsetX(0);
              }
            }}
            onTouchCancel={() => {
              toastDragRef.current = null;
              setToastOffsetX(0);
            }}
            style={
              toastOffsetX !== 0
                ? {
                    transform: `translate3d(${toastOffsetX}px, 0, 0) rotate(${Math.max(-5, Math.min(5, toastOffsetX / 22)).toFixed(2)}deg)`,
                    opacity: Math.max(0.2, 1 - Math.abs(toastOffsetX) / 160),
                  }
                : undefined
            }
            className={`fixed z-[110] max-w-sm overflow-hidden flex items-center justify-between gap-3 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white/95 dark:bg-[#151b19]/95 backdrop-blur-md px-4 py-2.5 text-xs sm:text-sm font-medium shadow-xl ${
              toastOffsetX !== 0
                ? 'transition-none'
                : toastClosing
                  ? 'mc-anim-toast-exit'
                  : 'mc-anim-toast transition-transform duration-200 mc-spring-transition'
            } ${
              mobileChatOpen || mobilePowerOpen
                ? 'top-3 left-3 right-3 mx-auto min-[841px]:top-auto min-[841px]:left-auto min-[841px]:right-4 min-[841px]:bottom-5'
                : consoleExpanded
                  ? 'right-4 bottom-20'
                  : 'right-4 bottom-20 min-[841px]:bottom-5'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: toast.col || '#10b981' }}
              />
              <span className="text-[#141816] dark:text-[#eef2f0] truncate">{toast.msg}</span>
            </div>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss status message"
              className="text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
            <span
              aria-hidden="true"
              className="mc-toast-progress pointer-events-none absolute inset-x-0 bottom-0 h-[2px] opacity-65"
              style={{ backgroundColor: toast.col || '#10b981' }}
            />
          </div>
        )}

        {/* Main Viewport */}
        <main
          className={
            activeTab === 'console' && activeState
              ? 'flex-1 min-h-0 overflow-hidden flex flex-col p-2 sm:p-3.5 pb-[84px] min-[841px]:pb-3.5 max-w-[1440px] w-full mx-auto'
              : 'flex-1 min-[841px]:overflow-y-auto p-2.5 sm:p-5 pb-28 min-[841px]:pb-6 max-w-[1440px] w-full mx-auto'
          }
        >
          <div
            style={
              tabSwipeDrag
                ? { transform: `translate3d(${tabSwipeDrag.offsetX}px, 0, 0)` }
                : undefined
            }
            className={`${
              activeTab === 'console' && activeState ? 'flex-1 min-h-0 flex flex-col' : ''
            } ${
              tabSwipeDrag
                ? 'transition-none will-change-transform'
                : 'transition-transform duration-200 mc-spring-transition'
            }`}
          >
          {!activeState ? (
            <div className="rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] p-10 text-center space-y-3">
              {pollError ? (
                <AlertCircle className="h-6 w-6 text-rose-700 dark:text-rose-400 mx-auto" />
              ) : (
                <RefreshCw className="h-6 w-6 text-teal-700 dark:text-teal-400 animate-spin mx-auto" />
              )}
              <p className="text-sm text-[#525c57] dark:text-[#94a39c]">
                {pollError ? (
                  <>Could not load telemetry from </>
                ) : (
                  <>Connecting to MC 26.3 bridge at </>
                )}
                <code className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                  {connection.apiUrl}
                </code>
                {pollError ? '.' : '...'}
              </p>
              {pollError && (
                <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => pollRealState(connection, true)}
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f4f5f2] dark:bg-[#1b2320] px-4 py-2 text-xs font-bold text-[#141816] dark:text-[#eef2f0]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Retry</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBridgeModal(true)}
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-600 px-4 py-2 text-xs font-bold text-white"
                  >
                    <span>Open Bridge Settings</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div
              key={activeTab}
              className={`${
                activeTab === 'console' ? 'flex-1 min-h-0 flex flex-col' : ''
              } ${
                tabDir === 'next'
                  ? 'mc-anim-tab-next'
                  : tabDir === 'prev'
                    ? 'mc-anim-tab-prev'
                    : 'mc-anim-fade-up'
              }`}
            >
              <ErrorBoundary
                resetKey={activeTab}
                compact
                onRetry={() => {
                  setInspectorOpen(false);
                  setInspectorError(null);
                  setPaletteOpen(false);
                }}
                onResetBridge={() => {
                  setInspectorOpen(false);
                  setInspectorError(null);
                  setPaletteOpen(false);
                  setBridgeError(null);
                  setShowBridgeModal(true);
                }}
              >
              {activeTab === 'home' && (
                <ServerLandingPage
                  embedded
                  serverInfo={{
                    status: activeState.status,
                    online: activeState.online,
                    max: activeState.max,
                    players: activeState.players,
                    tps: activeState.tps,
                    version: publicInfo.server.version || '26.3 Fabric · Crossplay',
                    motd: publicInfo.server.motd || 'Crossplay Survival SMP for Java & Bedrock friends.',
                    updatedAt: activeState.last_sync || publicInfo.server.updatedAt,
                  }}
                  user={authUser}
                  bridgeLinked={connection.mode === 'real'}
                  ledgerWindowMinutes={LEDGER_WINDOW_MINUTES}
                  theme={theme}
                  onToggleTheme={toggleTheme}
                  onOpenAuth={(nextMode) => {
                    setAuthModalMode(nextMode);
                    setAuthModalOpen(true);
                  }}
                  onEnterConsole={() => selectTab('console')}
                  onOpenMap={() => selectTab('map')}
                />
              )}

              {activeTab === 'console' && (
                <ConsoleTab
                  state={activeState}
                  onAction={handleAction}
                  expanded={consoleExpanded}
                  onExpandedChange={setConsoleExpanded}
                  onRefresh={() => {
                    if (connection.mode === 'demo') {
                      setDemoStore((prev) => tickDemoStore(prev));
                      showNotice('Telemetry refreshed', '#0284c7');
                    } else {
                      pollRealState(connection, true);
                    }
                  }}
                  refreshing={refreshingState}
                  logLinesLimit={consoleLinesLimit}
                  onChangeLogLinesLimit={(n) => {
                    consoleLinesRef.current = n;
                    setConsoleLinesLimit(n);
                    if (connection.mode === 'real') {
                      pollRealState(connection, true);
                    } else {
                      showNotice(`Console tail depth set to ${n} lines`, '#0284c7');
                    }
                  }}
                  chatMuted={!alertPrefs.categories.chat}
                  onToggleChatMute={handleToggleChatMute}
                />
              )}

              {activeTab === 'health' && (
                <HealthTab
                  state={activeState}
                  spark={
                    connection.mode === 'demo' ? getDemoSparkReport(demoStore) : realSpark
                  }
                  loadingSpark={connection.mode === 'real' && loadingSpark}
                  onRefreshSpark={(live) => {
                    if (connection.mode === 'demo') {
                      if (live) {
                        handleAction('spark_report');
                      } else {
                        showNotice('Demo Spark metrics refreshed', '#0284c7');
                      }
                    } else if (live) {
                      handleAction('spark_report').then(() => loadSpark(false));
                    } else {
                      loadSpark(false);
                    }
                  }}
                />
              )}

              {activeTab === 'players' && (
                <PlayersTab
                  state={activeState}
                  currentUserIgn={authUser?.ignLinked !== false ? authUser?.inGameName : undefined}
                  overview={
                    connection.mode === 'demo'
                      ? getDemoPlayersOverview(demoStore)
                      : realPlayersOverview
                  }
                  loadingOverview={connection.mode === 'real' && loadingPlayersOverview}
                  onRefreshOverview={() => {
                    if (connection.mode === 'demo') {
                      showNotice('Player lists refreshed', '#0284c7');
                    } else {
                      loadPlayersOverview();
                    }
                  }}
                  onInspectPlayer={handleInspectPlayer}
                  inspectorOpen={inspectorOpen}
                  inspectorLoading={inspectorLoading}
                  inspectorError={inspectorError}
                  inspectorDetail={inspectorDetail}
                  onCloseInspector={() => setInspectorOpen(false)}
                  onAction={handleAction}
                  ledger={
                    connection.mode === 'demo'
                      ? getDemoLedger(
                          demoStore,
                          demoLedgerFilter.player,
                          demoLedgerFilter.action,
                          demoLedgerFilter.playersOnly,
                        )
                      : realLedger
                  }
                  loadingLedger={connection.mode === 'real' && loadingLedger}
                  onQueryLedger={(player, action, playersOnly = false) => {
                    if (connection.mode === 'demo') {
                      setDemoLedgerFilter({ player, action, playersOnly });
                    } else {
                      loadLedger(player, action, playersOnly);
                    }
                  }}
                  onFocusMapCoords={handleFocusMapCoords}
                />
              )}

              {activeTab === 'map' && (
                <WorldMapTab
                  radar={
                    connection.mode === 'demo'
                      ? getDemoRadar(demoStore, mapSource)
                      : realRadar
                  }
                  ledger={
                    connection.mode === 'demo'
                      ? getDemoLedger(demoStore, '', 'all', false)
                      : realLedger
                  }
                  loading={connection.mode === 'real' && loadingRadar}
                  serverOnline={activeState.status !== 'OFFLINE'}
                  isViewer={activeState.role === 'viewer'}
                  mode={connection.mode}
                  apiUrl={connection.apiUrl}
                  token={connection.token}
                  source={mapSource}
                  onChangeSource={(nextSrc) => {
                    setMapSource(nextSrc);
                    if (connection.mode === 'real') {
                      void loadRadar(false, { source: nextSrc });
                    }
                  }}
                  onRefresh={({ syncLive, flush, silent, source: reqSrc }) => {
                    const useSrc = reqSrc ?? mapSource;
                    if (connection.mode === 'demo') {
                      if (syncLive) {
                        setDemoStore((prev) => tickDemoStore(prev));
                      }
                      if (!silent) {
                        showNotice(
                          flush
                            ? 'Demo chunks flushed & tiles updated'
                            : syncLive
                              ? 'Demo player positions & trails synced'
                              : 'Demo map refreshed',
                          '#0284c7',
                        );
                      }
                    } else {
                      void loadRadar(syncLive, { flush, source: useSrc });
                    }
                  }}
                  onInspectBlock={async ({ dim, x, y, z, source: reqSrc }) => {
                    if (connection.mode === 'demo' || connection.apiUrl === 'offline://cached') {
                      return getDemoMapBlock(dim, x, z, reqSrc);
                    }
                    return fetchMapBlock(connection.apiUrl, connection.token, {
                      dim,
                      x,
                      y,
                      z,
                      source: reqSrc,
                    });
                  }}
                  onSaveWaypoint={handleSaveWaypoint}
                  onClearTrails={handleClearTrails}
                  onInspectPlayer={(pl) => {
                    void handleInspectPlayer(pl);
                    selectTab('players');
                  }}
                  onAction={handleAction}
                  focusTarget={mapFocusTarget}
                  onConsumeFocusTarget={() => setMapFocusTarget(null)}
                />
              )}

              {activeTab === 'server' && (
                <ServerTab
                  subTab={serverSubTab}
                  onChangeSubTab={setServerSubTab}
                  state={activeState}
                  settings={connection.mode === 'demo' ? demoStore.settings : realSettings}
                  schedules={connection.mode === 'demo' ? demoStore.schedules : realSchedules}
                  loadingSettings={connection.mode === 'real' && loadingSettings}
                  savingSettings={savingSettings}
                  savingSchedules={savingSchedules}
                  modResults={modSearchResults}
                  searchingMods={searchingMods}
                  modBusy={modBusy}
                  onSearchMods={handleSearchMods}
                  onModOp={handleModOp}
                  onReloadSettings={() => {
                    if (connection.mode === 'demo') {
                      showNotice('Demo settings synced', '#0284c7');
                    } else {
                      loadSettings();
                    }
                  }}
                  onSaveSettings={handleSaveSettings}
                  onSaveSchedules={handleSaveSchedules}
                  onAction={handleAction}
                />
              )}

              {activeState.role !== 'viewer' && activeTab === 'backups' && (
                <BackupsTab
                  state={activeState}
                  snapshots={connection.mode === 'demo' ? demoStore.snapshots : realSnapshots}
                  loading={connection.mode === 'real' && loadingSnapshots}
                  restoring={restoringSnapshot}
                  downloadingName={downloadingSnapshot}
                  onRefresh={() => {
                    if (connection.mode === 'demo') {
                      showNotice('Snapshot list refreshed', '#0284c7');
                    } else {
                      loadSnapshots();
                    }
                  }}
                  onInspectSnapshot={handleInspectSnapshot}
                  onDownload={handleDownloadSnapshot}
                  onRestore={handleRestoreSnapshot}
                  onSaveFast={() => void handleAction('backup')}
                  onSaveHourly={() => void handleAction('backup_hourly')}
                  busySave={busyAction === 'backup' || busyAction === 'backup_hourly'}
                />
              )}
              </ErrorBoundary>
            </div>
          )}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Nav (hidden in full-screen console mode) */}
      {activeState && !consoleExpanded && (
        <MobileNav
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setMobileChatOpen(false);
            setMobilePowerOpen(false);
            selectTab(tab);
          }}
          role={activeState.role}
          unreadChatCount={unreadChatCount}
          chatOpen={mobileChatOpen}
          moreOpen={mobilePowerOpen}
          onOpenChat={() => {
            setMobilePowerOpen(false);
            setMobileChatOpen(true);
            setSeenChatCount(totalChatCount);
          }}
          onOpenMore={() => {
            setMobileChatOpen(false);
            setMobilePowerOpen(true);
          }}
        />
      )}

      {/* Always-Accessible Mobile Slide-Up Server Chat Sheet */}
      {activeState && (
        <MobileChatSheet
          open={mobileChatOpen && !showBridgeModal}
          onClose={() => setMobileChatOpen(false)}
          state={activeState}
          onAction={handleAction}
          onOpenFullConsole={() => {
            selectTab('console');
            setConsoleExpanded(true);
          }}
          onInspectPlayer={(name) => {
            setMobileChatOpen(false);
            void handleInspectPlayer({ name, sync: activeState.status === 'ONLINE' });
            selectTab('players');
          }}
          chatMuted={!alertPrefs.categories.chat}
          onToggleChatMute={handleToggleChatMute}
        />
      )}

      {/* Mobile Quick Power & All Tools Sheet */}
      {activeState && (
        <MobileQuickPowerSheet
          open={mobilePowerOpen && !showBridgeModal}
          onClose={() => setMobilePowerOpen(false)}
          state={activeState}
          mode={connection.mode}
          theme={theme}
          onToggleTheme={toggleTheme}
          busyAction={busyAction}
          onAction={handleAction}
          activeTab={activeTab}
          onSelectTab={selectTab}
          onOpenChat={() => {
            setMobileChatOpen(true);
            setSeenChatCount(totalChatCount);
          }}
          onOpenNotifications={() => setNotifCenterOpen(true)}
          unreadAlertCount={totalUnreadAlerts}
          onOpenPalette={() => setPaletteOpen(true)}
          hasGist={Boolean(connection.gistId || savedMeta?.gistId)}
          relinking={relinking}
          onRelink={handleRelink}
          onOpenBridge={() => {
            setBridgeError(null);
            setShowBridgeModal(true);
          }}
          onLockConsole={handleLockToPortal}
        />
      )}

      {/* Unified Notification & Alert Center Modal / Mobile Sheet */}
      {activeState && (
        <NotificationCenterModal
          open={notifCenterOpen}
          onClose={() => setNotifCenterOpen(false)}
          events={alertEvents}
          prefs={alertPrefs}
          onUpdatePrefs={handleUpdateAlertPrefs}
          onMarkAllRead={handleMarkAllAlertsRead}
          onMarkRead={handleMarkAlertRead}
          onClearAll={handleClearAllAlerts}
          onNavigateTab={(tab) => selectTab(tab)}
          nameRequests={pendingNameRequests}
          isAdmin={authUser?.role === 'admin' || activeState.role === 'admin'}
          onApproveRequest={(id) => void handleDecideNameRequest(id, 'approve')}
          onRejectRequest={(id) => void handleDecideNameRequest(id, 'reject')}
        />
      )}

      {/* Global Quick Command Palette (Cmd+K / Ctrl+K) */}
      <CommandPaletteModal
        open={paletteOpen && Boolean(activeState) && !showBridgeModal}
        commands={paletteCommands}
        theme={theme}
        originRect={paletteOrigin}
        onClose={() => {
          setPaletteOpen(false);
          window.setTimeout(() => setPaletteOrigin(null), 180);
        }}
        onExecute={handleExecutePaletteCommand}
      />

      {/* Per-Backup Archive Data Inspector Modal (Inventories + Location Map + 15m Ledger Logs) */}
      <BackupInspectorModal
        open={backupInspectorOpen}
        snapshot={backupInspectorSnap}
        bundle={backupInspectorBundle}
        loading={backupInspectorLoading}
        error={backupInspectorError}
        mode={connection.mode}
        apiUrl={connection.apiUrl}
        token={connection.token}
        onClose={() => setBackupInspectorOpen(false)}
        onLoadPlayerDetail={handleLoadBackupPlayerDetail}
      />
        </div>
      )}
    </ErrorBoundary>
  );
}
