import { onRequestPost as adminNameRequestsPost } from './functions/api/admin/name-requests';
import { onRequestGet as adminNotificationsGet, onRequestPost as adminNotificationsPost } from './functions/api/admin/notifications';
import { onRequestPost as adminSyncPost } from './functions/api/admin/sync-server';
import { onRequestGet as discordCallbackGet } from './functions/api/auth/discord/callback';
import { onRequestGet as discordPendingGet } from './functions/api/auth/discord/pending';
import { onRequestGet as discordUrlGet } from './functions/api/auth/discord/url';
import { onRequestPost as loginPost } from './functions/api/auth/login';
import { onRequestPost as logoutPost } from './functions/api/auth/logout';
import { onRequestGet as authNameRequestsGet, onRequestPost as authNameRequestsPost } from './functions/api/auth/name-requests';
import { onRequestGet as playerCheckGet } from './functions/api/auth/player-check';
import { onRequestPost as profilePost } from './functions/api/auth/profile';
import { onRequestPost as registerPost } from './functions/api/auth/register';
import { onRequestGet as authStatusGet } from './functions/api/auth/status';
import { onRequestPost as botApproveRequestPost } from './functions/api/bot/approve-request';
import { onRequestPost as botChangeUsernamePost } from './functions/api/bot/change-username';
import { onRequestPost as botSyncBridgePost } from './functions/api/bot/sync-bridge';
import { onRequestGet as bridgeConnectGet } from './functions/api/bridge/connect';
import { onRequestPost as discordInteractionsPost } from './functions/api/discord/interactions';
import { onRequestGet as healthGet } from './functions/api/health';
import { onRequestGet as publicServerInfoGet } from './functions/api/public/server-info';
import { jsonResponse } from './functions/_lib/auth';
import {
  createFixedWindowLimiter,
  getPublicCacheTtlSeconds,
  getRateLimitPolicy,
} from './functions/_lib/rateLimit';
import type { CloudflareEnv, PagesContext, PagesHandler } from './functions/_lib/types';

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

interface CfCacheStorage {
  default?: {
    match(req: Request): Promise<Response | undefined>;
    put(req: Request, res: Response): Promise<void>;
  };
}

const ROUTES: Record<string, Partial<Record<string, PagesHandler>>> = {
  '/api/health': { GET: healthGet },
  '/api/public/server-info': { GET: publicServerInfoGet },
  '/api/auth/status': { GET: authStatusGet },
  '/api/auth/url': { GET: discordUrlGet },
  '/api/auth/discord/url': { GET: discordUrlGet },
  '/api/auth/discord/callback': { GET: discordCallbackGet },
  '/api/auth/discord/pending': { GET: discordPendingGet },
  '/auth/callback': { GET: discordCallbackGet },
  '/api/auth/player-check': { GET: playerCheckGet },
  '/api/auth/register': { POST: registerPost },
  '/api/auth/login': { POST: loginPost },
  '/api/auth/logout': { POST: logoutPost },
  '/api/auth/profile': { POST: profilePost },
  '/api/auth/name-requests': { GET: authNameRequestsGet, POST: authNameRequestsPost },
  '/api/admin/sync-server': { POST: adminSyncPost },
  '/api/admin/notifications': { GET: adminNotificationsGet, POST: adminNotificationsPost },
  '/api/admin/name-requests': { POST: adminNameRequestsPost },
  '/api/bot/change-username': { POST: botChangeUsernamePost },
  '/api/bot/approve-request': { POST: botApproveRequestPost },
  '/api/bot/sync-bridge': { POST: botSyncBridgePost },
  '/api/bridge/connect': { GET: bridgeConnectGet },
  '/api/discord/interactions': { POST: discordInteractionsPost },
};

const apiLimiter = createFixedWindowLimiter(2500);

function getClientIp(request: Request): string {
  return (
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

function makeContext(request: Request, env: CloudflareEnv, ctx: ExecutionContext): PagesContext {
  return {
    request,
    env,
    params: {},
    next: (input?: Request | string, init?: RequestInit) => {
      if (!env.ASSETS) return Promise.resolve(new Response('Not found', { status: 404 }));
      return env.ASSETS.fetch(input ?? request, init);
    },
    waitUntil: (promise: Promise<unknown>) => ctx.waitUntil(promise),
  };
}

export default {
  async fetch(request: Request, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const normalizedPath =
      url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;

    const handlers = ROUTES[normalizedPath];
    if (handlers) {
      const handler = handlers[request.method];
      if (!handler) {
        return jsonResponse({ error: `Method ${request.method} not allowed.` }, 405);
      }

      const policy = getRateLimitPolicy(normalizedPath, request.method);
      if (policy) {
        const key = `${policy.bucket}:${getClientIp(request)}`;
        const decision = apiLimiter.check(key, policy.maxRequests, policy.windowMs);
        if (!decision.allowed) {
          return new Response(
            JSON.stringify({
              backend: 'cloudflare',
              error: `Too many requests to ${normalizedPath}. Please retry in ${decision.retryAfterSec}s.`,
              retryAfter: decision.retryAfterSec,
            }),
            {
              status: 429,
              headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Retry-After': String(decision.retryAfterSec),
                'Cache-Control': 'no-store',
              },
            },
          );
        }
      }

      const cacheTtl = getPublicCacheTtlSeconds(normalizedPath, request.method);
      const edgeCache =
        cacheTtl && typeof caches !== 'undefined'
          ? (caches as unknown as CfCacheStorage).default
          : undefined;
      const cacheKey = edgeCache ? new Request(`${url.origin}${normalizedPath}`, { method: 'GET' }) : null;

      if (edgeCache && cacheKey) {
        try {
          const hit = await edgeCache.match(cacheKey);
          if (hit) return hit;
        } catch {
          // ignore edge cache read failures
        }
      }

      try {
        const response = await handler(makeContext(request, env, ctx));
        if (edgeCache && cacheKey && cacheTtl && response.ok) {
          const cacheable = new Response(response.clone().body, response);
          cacheable.headers.set(
            'Cache-Control',
            `public, max-age=${Math.min(15, cacheTtl)}, s-maxage=${cacheTtl}, stale-while-revalidate=60`,
          );
          ctx.waitUntil(edgeCache.put(cacheKey, cacheable.clone()).catch(() => {}));
          return cacheable;
        }
        return response;
      } catch (err) {
        return jsonResponse(
          {
            backend: 'cloudflare',
            error: err instanceof Error ? err.message : 'Unexpected server error.',
          },
          500,
        );
      }
    }

    if (normalizedPath.startsWith('/api/')) {
      return jsonResponse({ error: 'API route not found.' }, 404);
    }

    if (env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);
      if (normalizedPath.startsWith('/assets/')) {
        const contentType = (assetRes.headers.get('content-type') || '').toLowerCase();
        // Guard against SPA fallback returning index.html (200 text/html) for missing hashed CSS/JS bundles.
        if (assetRes.status === 404 || contentType.includes('text/html')) {
          return new Response('Asset not found', {
            status: 404,
            headers: {
              'Content-Type': 'text/plain; charset=utf-8',
              'Cache-Control': 'no-store, no-cache, must-revalidate',
              'X-Content-Type-Options': 'nosniff',
            },
          });
        }
        const hashedRes = new Response(assetRes.body, assetRes);
        hashedRes.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
        hashedRes.headers.set('X-Content-Type-Options', 'nosniff');
        return hashedRes;
      }
      if (
        normalizedPath === '/' ||
        normalizedPath === '/index.html' ||
        normalizedPath === '/sw.js' ||
        normalizedPath === '/registerSW.js' ||
        normalizedPath === '/manifest.webmanifest' ||
        normalizedPath === '/UI_Minecraft_Server_Launcher.py'
      ) {
        const freshRes = new Response(assetRes.body, assetRes);
        if (normalizedPath === '/UI_Minecraft_Server_Launcher.py') {
          freshRes.headers.set('Content-Type', 'text/plain; charset=utf-8');
        }
        freshRes.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
        freshRes.headers.set('Pragma', 'no-cache');
        freshRes.headers.set('Expires', '0');
        return freshRes;
      }
      return assetRes;
    }
    return new Response('Static assets binding missing.', { status: 404 });
  },
};
