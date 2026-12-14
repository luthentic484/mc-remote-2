import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Link2,
  RefreshCw,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  ActionName,
  ActiveConnection,
  PlayerDetailResponse,
  PlayersOverviewResponse,
  SavedBridgeMeta,
  ServerSettings,
  ServerState,
  SnapshotInfo,
  TabId,
} from './types/server';
import { fetchGistAndDecrypt, parseDirectHash } from './utils/cryptoBridge';
import {
  fetchPlayerDetail,
  fetchPlayersOverview,
  fetchServerSettings,
  fetchServerState,
  fetchSnapshots,
  postRestoreSnapshot,
  postServerAction,
  postServerSettings,
} from './utils/apiClient';
import {
  applyDemoAction,
  applyDemoSettings,
  createInitialDemoStore,
  getDemoPlayerDetail,
  getDemoPlayersOverview,
  restoreDemoSnapshot,
  tickDemoStore,
  type DemoStore,
} from './utils/demoSimulation';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useTheme } from './hooks/useTheme';
import { ConnectBridgeCard } from './components/ConnectBridgeCard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Sidebar } from './components/Sidebar';
import { MobileNav } from './components/MobileNav';
import { TopActionBar } from './components/TopActionBar';
import { ConsoleTab } from './components/ConsoleTab';
import { HealthTab } from './components/HealthTab';
import { PlayersTab } from './components/PlayersTab';
import { ModsTab } from './components/ModsTab';
import { SettingsTab } from './components/SettingsTab';
import { BackupsTab } from './components/BackupsTab';

const BRIDGE_STORAGE_KEY = 'mc263_bridge_meta_v1';

function loadSavedBridgeMeta(): SavedBridgeMeta | null {
  try {
    const raw = localStorage.getItem(BRIDGE_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedBridgeMeta;
  } catch {
    return null;
  }
}

function saveBridgeMeta(meta: SavedBridgeMeta) {
  try {
    localStorage.setItem(BRIDGE_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  const isBrowserOnline = useOnlineStatus();
  const { theme, toggleTheme } = useTheme();

  const [savedMeta, setSavedMeta] = useState<SavedBridgeMeta | null>(() => loadSavedBridgeMeta());
  const [connection, setConnection] = useState<ActiveConnection | null>(null);
  const [showBridgeModal, setShowBridgeModal] = useState(false);
  const [bridgeError, setBridgeError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('console');

  // Demo state store
  const [demoStore, setDemoStore] = useState<DemoStore>(() => createInitialDemoStore());

  // Real backend state
  const [realState, setRealState] = useState<ServerState | null>(null);
  const [realSettings, setRealSettings] = useState<ServerSettings | null>(null);
  const [realSnapshots, setRealSnapshots] = useState<SnapshotInfo[]>([]);
  const [realPlayersOverview, setRealPlayersOverview] = useState<PlayersOverviewResponse | null>(null);

  const [pollError, setPollError] = useState<string | null>(null);
  const [stoppedCleanlyBanner, setStoppedCleanlyBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; col: string } | null>(null);

  const [busyAction, setBusyAction] = useState<ActionName | null>(null);
  const [refreshingState, setRefreshingState] = useState(false);
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [loadingSnapshots, setLoadingSnapshots] = useState(false);
  const [loadingPlayersOverview, setLoadingPlayersOverview] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorLoading, setInspectorLoading] = useState(false);
  const [inspectorError, setInspectorError] = useState<string | null>(null);
  const [inspectorDetail, setInspectorDetail] = useState<PlayerDetailResponse | null>(null);
  const [restoringSnapshot, setRestoringSnapshot] = useState(false);
  const [relinking, setRelinking] = useState(false);

  const pollingPausedRef = useRef(false);
  const sessionPinRef = useRef<string | null>(null);
  const pollAbortRef = useRef<AbortController | null>(null);
  const pollSeqRef = useRef(0);

  const showNotice = useCallback((msg: string, col = '#10b981') => {
    setToast({ msg, col });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  // Direct URL hash auto-connect (#api=<url>&k=<token>) or ?autostart=1 demo mode
  useEffect(() => {
    const hashParsed = parseDirectHash(window.location.hash);
    if (hashParsed) {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search,
      );
      pollingPausedRef.current = false;
      setStoppedCleanlyBanner(null);
      setConnection({
        mode: 'real',
        apiUrl: hashParsed.apiUrl,
        token: hashParsed.token,
        gistId: savedMeta?.gistId,
      });
      const updatedMeta: SavedBridgeMeta = {
        gistId: savedMeta?.gistId ?? '',
        apiUrl: hashParsed.apiUrl,
        token: hashParsed.token,
        webAuthnEnabled: savedMeta?.webAuthnEnabled,
        webAuthnCredentialId: savedMeta?.webAuthnCredentialId,
      };
      setSavedMeta(updatedMeta);
      saveBridgeMeta(updatedMeta);
      return;
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      setDemoStore(createInitialDemoStore());
      setConnection({ mode: 'demo', apiUrl: 'demo://local', token: 'demo' });
    }
  }, []);

  const pollRealState = useCallback(async (conn: ActiveConnection, isManual = false) => {
    if (conn.mode !== 'real' || pollingPausedRef.current) return;
    pollAbortRef.current?.abort();
    const ctrl = new AbortController();
    pollAbortRef.current = ctrl;
    const seq = ++pollSeqRef.current;

    if (isManual) setRefreshingState(true);
    try {
      const next = await fetchServerState(conn.apiUrl, conn.token, ctrl.signal);
      if (seq !== pollSeqRef.current) return;
      setRealState(next);
      setPollError(null);
    } catch (err) {
      if (ctrl.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
        return;
      }
      if (seq !== pollSeqRef.current) return;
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
  }, []);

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
    if (!connection || connection.mode === 'demo') return;
    setLoadingSettings(true);
    try {
      const data = await fetchServerSettings(connection.apiUrl, connection.token);
      setRealSettings(data);
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : 'Failed to load server settings',
        '#ef4444',
      );
    } finally {
      setLoadingSettings(false);
    }
  }, [connection, showNotice]);

  const loadSnapshots = useCallback(async () => {
    if (!connection || connection.mode === 'demo') return;
    setLoadingSnapshots(true);
    try {
      const data = await fetchSnapshots(connection.apiUrl, connection.token);
      setRealSnapshots(data.snapshots ?? []);
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : 'Failed to load Drive snapshots',
        '#ef4444',
      );
    } finally {
      setLoadingSnapshots(false);
    }
  }, [connection, showNotice]);

  const loadPlayersOverview = useCallback(async () => {
    if (!connection || connection.mode === 'demo') return;
    setLoadingPlayersOverview(true);
    try {
      const data = await fetchPlayersOverview(connection.apiUrl, connection.token);
      setRealPlayersOverview(data);
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : 'Failed to load player directory',
        '#ef4444',
      );
    } finally {
      setLoadingPlayersOverview(false);
    }
  }, [connection, showNotice]);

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
      setInspectorLoading(true);
      try {
        const detail = await fetchPlayerDetail(connection.apiUrl, connection.token, player);
        setInspectorDetail(detail);
      } catch (err) {
        setInspectorDetail(null);
        setInspectorError(err instanceof Error ? err.message : 'Failed to read player data');
      } finally {
        setInspectorLoading(false);
      }
    },
    [connection, demoStore],
  );

  // Fetch tab-specific data on tab visit when connected to real backend
  useEffect(() => {
    if (!connection || connection.mode !== 'real') return;
    if (activeTab === 'settings') {
      loadSettings();
    } else if (activeTab === 'backups') {
      loadSnapshots();
    } else if (activeTab === 'players') {
      loadPlayersOverview();
    }
  }, [activeTab, connection, loadSettings, loadSnapshots, loadPlayersOverview]);

  const handleConnect = (
    conn: ActiveConnection,
    metaUpdate?: Partial<SavedBridgeMeta>,
    sessionPin?: string,
  ) => {
    if (sessionPin) {
      sessionPinRef.current = sessionPin;
    }
    pollAbortRef.current?.abort();
    pollingPausedRef.current = false;
    setStoppedCleanlyBanner(null);
    setPollError(null);
    setBridgeError(null);
    setRealState(null);
    setRealSettings(null);
    setRealSnapshots([]);
    setRealPlayersOverview(null);
    setInspectorOpen(false);
    setInspectorDetail(null);
    setShowBridgeModal(false);

    if (metaUpdate) {
      const merged: SavedBridgeMeta = {
        gistId: metaUpdate.gistId ?? savedMeta?.gistId ?? '',
        apiUrl: metaUpdate.apiUrl ?? savedMeta?.apiUrl,
        token: metaUpdate.token ?? savedMeta?.token,
        webAuthnEnabled:
          'webAuthnEnabled' in metaUpdate ? metaUpdate.webAuthnEnabled : savedMeta?.webAuthnEnabled,
        webAuthnCredentialId:
          'webAuthnCredentialId' in metaUpdate
            ? metaUpdate.webAuthnCredentialId
            : savedMeta?.webAuthnCredentialId,
        wrappedPin: 'wrappedPin' in metaUpdate ? metaUpdate.wrappedPin : savedMeta?.wrappedPin,
      };
      setSavedMeta(merged);
      saveBridgeMeta(merged);
    }

    setConnection(conn);
  };

  const handleStartDemo = () => {
    pollAbortRef.current?.abort();
    pollingPausedRef.current = false;
    setStoppedCleanlyBanner(null);
    setPollError(null);
    setBridgeError(null);
    setRealState(null);
    setRealSettings(null);
    setRealSnapshots([]);
    setRealPlayersOverview(null);
    setInspectorOpen(false);
    setInspectorDetail(null);
    setShowBridgeModal(false);
    setDemoStore(createInitialDemoStore());
    setConnection({ mode: 'demo', apiUrl: 'demo://local', token: 'demo' });
  };

  const handleAction = async (action: ActionName, cmd?: string) => {
    if (!connection) return;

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
                status_msg: res.msg,
                status_col: res.col,
              }
            : prev,
        );
        setStoppedCleanlyBanner(
          'Stop & Sync triggered — polling paused so Colab can shut down the tunnel cleanly.',
        );
      } else {
        await pollRealState(connection, false);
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
      const { endpoint } = await fetchGistAndDecrypt(gistId, sessionPinRef.current);
      pollingPausedRef.current = false;
      setStoppedCleanlyBanner(null);
      setPollError(null);
      const nextConn: ActiveConnection = {
        mode: 'real',
        apiUrl: endpoint.url,
        token: endpoint.k,
        gistId,
      };
      setConnection(nextConn);
      if (savedMeta) {
        const updated = { ...savedMeta, apiUrl: endpoint.url, token: endpoint.k };
        setSavedMeta(updated);
        saveBridgeMeta(updated);
      }
      showNotice('Bridge endpoint refreshed from Secret Gist', '#10b981');
    } catch (err) {
      setBridgeError(err instanceof Error ? err.message : 'Re-link failed.');
      setShowBridgeModal(true);
    } finally {
      setRelinking(false);
    }
  };

  const activeState: ServerState | null =
    connection ? (connection.mode === 'demo' ? demoStore.state : realState) : null;

  return (
    <ErrorBoundary
      onResetBridge={() => {
        setBridgeError(null);
        setShowBridgeModal(true);
      }}
    >
      {(!connection || showBridgeModal) && (
        <ConnectBridgeCard
          savedMeta={savedMeta}
          initialError={bridgeError}
          theme={theme}
          onToggleTheme={toggleTheme}
          onConnect={handleConnect}
          onStartDemo={handleStartDemo}
          onCancel={connection ? () => setShowBridgeModal(false) : undefined}
        />
      )}

      {connection && (
        <div
          className={`min-h-screen w-full bg-[#f4f5f2] dark:bg-[#0b0e0d] text-[#141816] dark:text-[#eef2f0] relative overflow-x-hidden transition-colors ${
            showBridgeModal ? 'hidden' : 'flex'
          }`}
        >
      {/* Desktop Sidebar */}
      {activeState && (
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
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
        />
      )}

      {/* Main Content Shell */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col pb-20 min-[841px]:pb-6">
        {activeState && (
          <TopActionBar
            state={activeState}
            mode={connection.mode}
            theme={theme}
            onToggleTheme={toggleTheme}
            busyAction={busyAction}
            onAction={handleAction}
            onOpenBridge={() => {
              setBridgeError(null);
              setShowBridgeModal(true);
            }}
          />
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

        {/* Polling / Connection Error Banner */}
        {pollError && !stoppedCleanlyBanner && (
          <div
            role="alert"
            className="mx-3 sm:mx-6 mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-700/30 dark:border-rose-400/35 bg-rose-50 dark:bg-rose-500/15 px-4 py-3 text-xs sm:text-sm text-rose-900 dark:text-rose-200"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-700 dark:text-rose-400" />
              <span className="font-medium">{pollError}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => pollRealState(connection, true)}
                className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-rose-700/30 dark:border-rose-400/35 bg-white dark:bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-800 dark:text-rose-100 hover:bg-rose-100 dark:hover:bg-rose-500/30"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
              <button
                type="button"
                onClick={() => setShowBridgeModal(true)}
                className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-[#d6dad2] dark:border-[#2a3530] bg-white dark:bg-[#151b19] px-3 py-1 text-xs font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#f4f5f2] dark:hover:bg-[#1b2320]"
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>Bridge</span>
              </button>
            </div>
          </div>
        )}

        {/* Action Feedback Toast (floating to avoid layout shift) */}
        {toast && (
          <div
            role="status"
            className="fixed right-4 bottom-20 min-[841px]:bottom-5 z-50 max-w-sm flex items-center justify-between gap-3 rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-white/95 dark:bg-[#151b19]/95 backdrop-blur-md px-4 py-2.5 text-xs sm:text-sm font-medium shadow-xl"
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
              onClick={() => setToast(null)}
              aria-label="Dismiss status message"
              className="text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 p-3 sm:p-6 max-w-[1400px] w-full mx-auto">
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
            <>
              {activeTab === 'console' && (
                <ConsoleTab
                  state={activeState}
                  onAction={handleAction}
                  onRefresh={() => {
                    if (connection.mode === 'demo') {
                      setDemoStore((prev) => tickDemoStore(prev));
                      showNotice('Telemetry refreshed', '#0284c7');
                    } else {
                      pollRealState(connection, true);
                    }
                  }}
                  refreshing={refreshingState}
                />
              )}

              {activeTab === 'health' && <HealthTab state={activeState} />}

              {activeTab === 'players' && (
                <PlayersTab
                  state={activeState}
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
                />
              )}

              {activeTab === 'mods' && (
                <ModsTab state={activeState} onAction={handleAction} />
              )}

              {activeTab === 'settings' && (
                <SettingsTab
                  settings={connection.mode === 'demo' ? demoStore.settings : realSettings}
                  loading={connection.mode === 'real' && loadingSettings}
                  saving={savingSettings}
                  serverStatus={activeState.status}
                  onReload={() => {
                    if (connection.mode === 'demo') {
                      showNotice('Demo settings synced', '#0284c7');
                    } else {
                      loadSettings();
                    }
                  }}
                  onSave={handleSaveSettings}
                  onTestDiscord={() => handleAction('discord_test')}
                />
              )}

              {activeTab === 'backups' && (
                <BackupsTab
                  state={activeState}
                  snapshots={connection.mode === 'demo' ? demoStore.snapshots : realSnapshots}
                  loading={connection.mode === 'real' && loadingSnapshots}
                  restoring={restoringSnapshot}
                  onRefresh={() => {
                    if (connection.mode === 'demo') {
                      showNotice('Snapshot list refreshed', '#0284c7');
                    } else {
                      loadSnapshots();
                    }
                  }}
                  onRestore={handleRestoreSnapshot}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      {activeState && <MobileNav activeTab={activeTab} onSelectTab={setActiveTab} />}
        </div>
      )}
    </ErrorBoundary>
  );
}
