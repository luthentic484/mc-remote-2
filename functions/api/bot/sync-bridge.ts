import type { PublicServerSummary } from '../../../src/types/server';
import { constantTimeEqual, isValidBridgeTunnelUrl, jsonResponse } from '../../_lib/auth';
import { requireDb, saveBridgeConnection } from '../../_lib/db';
import type { PagesHandler } from '../../_lib/types';

/**
 * Receives automatic updates from Google Colab whenever cloudflared starts or rotates
 * its temporary trycloudflare.com URL, keeping the website linked without manual copying.
 */
export const onRequestPost: PagesHandler = async ({ request, env }) => {
  const configuredSecret = (env.BOT_SYNC_SECRET || '').trim();
  if (!configuredSecret) {
    return jsonResponse(
      { error: 'BOT_SYNC_SECRET is not configured on Cloudflare Worker yet.' },
      503,
    );
  }

  const authHeader = request.headers.get('Authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!bearer || !constantTimeEqual(bearer, configuredSecret)) {
    return jsonResponse({ error: 'Unauthorized bridge sync token.' }, 401);
  }

  let body: {
    apiUrl?: string;
    adminToken?: string;
    viewerToken?: string;
    summary?: Partial<PublicServerSummary>;
    knownPlayers?: string[];
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const apiUrl = String(body.apiUrl || '').trim().replace(/\/+$/, '');
  const adminToken = String(body.adminToken || '').trim();
  const viewerToken = String(body.viewerToken || '').trim();

  if (!apiUrl || !isValidBridgeTunnelUrl(apiUrl)) {
    return jsonResponse(
      { error: 'apiUrl must be a valid public HTTPS tunnel URL (e.g. https://*.trycloudflare.com).' },
      400,
    );
  }
  if (!adminToken || adminToken.length < 8) {
    return jsonResponse({ error: 'A valid adminToken is required.' }, 400);
  }

  try {
    const db = requireDb(env);
    const saved = await saveBridgeConnection(db, {
      apiUrl,
      adminToken,
      viewerToken,
    });

    const nowIso = saved.updatedAt;
    const stmts = [];

    if (body.summary && typeof body.summary === 'object') {
      const cleanSummary: PublicServerSummary = {
        status:
          body.summary.status === 'ONLINE' || body.summary.status === 'BOOTING'
            ? body.summary.status
            : 'OFFLINE',
        online: Math.max(0, Math.min(500, Math.trunc(Number(body.summary.online) || 0))),
        max: Math.max(1, Math.min(500, Math.trunc(Number(body.summary.max) || 20))),
        players: Array.isArray(body.summary.players)
          ? body.summary.players.map((p) => String(p).trim()).filter(Boolean).slice(0, 64)
          : [],
        tps:
          typeof body.summary.tps === 'number' && Number.isFinite(body.summary.tps)
            ? body.summary.tps
            : null,
        version: String(body.summary.version || '26.3 Fabric · Crossplay').slice(0, 64),
        motd: String(body.summary.motd || 'Crossplay Survival SMP for Java & Bedrock friends.').slice(0, 140),
        updatedAt: nowIso,
      };
      stmts.push(
        db
          .prepare(
            `INSERT INTO server_meta (key, value, updated_at)
             VALUES (?, ?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
          )
          .bind('summary', JSON.stringify(cleanSummary), nowIso),
      );
    }

    if (Array.isArray(body.knownPlayers)) {
      const unique = new Map<string, string>();
      for (const raw of body.knownPlayers.slice(0, 500)) {
        const clean = String(raw || '').trim().slice(0, 32);
        if (!clean) continue;
        unique.set(clean.toLowerCase(), clean);
      }
      for (const [lookupKey, name] of unique.entries()) {
        stmts.push(
          db
            .prepare(
              `INSERT INTO known_players (lookup_key, name, updated_at)
               VALUES (?, ?, ?)
               ON CONFLICT(lookup_key) DO UPDATE SET name = excluded.name, updated_at = excluded.updated_at`,
            )
            .bind(lookupKey, name, nowIso),
        );
      }
    }

    if (stmts.length > 0) {
      await db.batch(stmts);
    }

    return jsonResponse({
      ok: true,
      updatedAt: saved.updatedAt,
      host: new URL(saved.apiUrl).hostname,
    });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to save Colab bridge tunnel.' },
      500,
    );
  }
};
