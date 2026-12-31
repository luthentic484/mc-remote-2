export interface RateLimitPolicy {
  bucket: string;
  maxRequests: number;
  windowMs: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

interface CounterEntry {
  count: number;
  resetAt: number;
}

/**
 * Per-route isolate rate-limit policies tuned so normal player/admin traffic never
 * trips them, while runaway client/bot loops are blocked with HTTP 429 + Retry-After
 * before burning through Cloudflare's 100k/day free-tier Worker quota.
 */
export function getRateLimitPolicy(pathname: string, method: string): RateLimitPolicy | null {
  const upper = method.toUpperCase();
  if (upper === 'OPTIONS') return null;

  if (pathname === '/api/discord/interactions') {
    return { bucket: 'discord_interactions', maxRequests: 120, windowMs: 60_000 };
  }
  if (pathname === '/api/health' || pathname === '/api/public/server-info') {
    return { bucket: 'public', maxRequests: 90, windowMs: 60_000 };
  }
  if (pathname === '/api/auth/status') {
    return { bucket: 'auth_status', maxRequests: 60, windowMs: 60_000 };
  }
  if (pathname.startsWith('/api/bot/')) {
    return { bucket: 'bot', maxRequests: 60, windowMs: 60_000 };
  }
  if (pathname.startsWith('/api/admin/')) {
    return { bucket: 'admin', maxRequests: 60, windowMs: 60_000 };
  }
  if (pathname.startsWith('/api/auth/') || pathname === '/auth/callback') {
    return { bucket: 'auth_flow', maxRequests: 35, windowMs: 60_000 };
  }
  if (pathname.startsWith('/api/bridge/')) {
    return { bucket: 'bridge', maxRequests: 45, windowMs: 60_000 };
  }
  return null;
}

/**
 * Returns edge-cache TTL (in seconds) for public, cookie-free GET endpoints.
 * Returning null ensures private/auth routes are never cached at the edge.
 */
export function getPublicCacheTtlSeconds(pathname: string, method: string): number | null {
  if (method.toUpperCase() !== 'GET') return null;
  if (pathname === '/api/public/server-info') return 30;
  if (pathname === '/api/health') return 15;
  return null;
}

export function createFixedWindowLimiter(maxEntries = 2000) {
  const buckets = new Map<string, CounterEntry>();

  const prune = (nowMs: number) => {
    for (const [k, entry] of buckets) {
      if (entry.resetAt <= nowMs) {
        buckets.delete(k);
      }
    }
    if (buckets.size > maxEntries) {
      const excess = buckets.size - maxEntries;
      let removed = 0;
      for (const k of buckets.keys()) {
        buckets.delete(k);
        removed += 1;
        if (removed >= excess) break;
      }
    }
  };

  return {
    check(key: string, maxRequests: number, windowMs: number, nowMs = Date.now()): RateLimitDecision {
      const existing = buckets.get(key);
      if (!existing && (buckets.size >= maxEntries || (buckets.size > 0 && buckets.size % 250 === 0))) {
        prune(nowMs);
        if (buckets.size >= maxEntries) {
          const oldest = buckets.keys().next().value;
          if (oldest !== undefined) buckets.delete(oldest);
        }
      }
      if (!existing || existing.resetAt <= nowMs) {
        buckets.set(key, { count: 1, resetAt: nowMs + windowMs });
        return { allowed: true, remaining: Math.max(0, maxRequests - 1), retryAfterSec: 0 };
      }
      if (existing.count >= maxRequests) {
        const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - nowMs) / 1000));
        return { allowed: false, remaining: 0, retryAfterSec };
      }
      existing.count += 1;
      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - existing.count),
        retryAfterSec: 0,
      };
    },
    size(): number {
      return buckets.size;
    },
  };
}
