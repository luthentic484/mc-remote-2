import { LEDGER_WINDOW_MINUTES } from '../../../src/utils/authValidation';
import { jsonResponse } from '../../_lib/auth';
import {
  DEFAULT_SERVER_SUMMARY,
  readBridgeConnection,
  readServerSummary,
  requireDb,
} from '../../_lib/db';
import type { PagesHandler } from '../../_lib/types';

export const onRequestGet: PagesHandler = async ({ env }) => {
  const staticBridgeLinked = Boolean(
    (env.BRIDGE_API_URL && env.BRIDGE_API_TOKEN) || env.BRIDGE_GIST_ID,
  );
  if (!env.DB) {
    return jsonResponse({
      server: { ...DEFAULT_SERVER_SUMMARY, updatedAt: new Date().toISOString() },
      knownPlayersCount: 0,
      accountsCount: 0,
      bridgeLinked: staticBridgeLinked,
      bridgeUpdatedAt: null,
      ledgerWindowMinutes: LEDGER_WINDOW_MINUTES,
      d1Configured: false,
    });
  }
  try {
    const db = requireDb(env);
    const [summary, knownRow, accRow, dynamicBridge] = await Promise.all([
      readServerSummary(db),
      db.prepare('SELECT COUNT(*) AS cnt FROM known_players').first<{ cnt: number }>(),
      db.prepare('SELECT COUNT(*) AS cnt FROM accounts').first<{ cnt: number }>(),
      readBridgeConnection(db),
    ]);
    return jsonResponse(
      {
        server: summary,
        knownPlayersCount: Number(knownRow?.cnt ?? 0),
        accountsCount: Number(accRow?.cnt ?? 0),
        bridgeLinked: staticBridgeLinked || Boolean(dynamicBridge),
        bridgeUpdatedAt: dynamicBridge?.updatedAt ?? null,
        ledgerWindowMinutes: LEDGER_WINDOW_MINUTES,
      },
      200,
      {
        'Cache-Control': 'public, max-age=15, s-maxage=30, stale-while-revalidate=60',
      },
    );
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to load server summary.' },
      500,
    );
  }
};

