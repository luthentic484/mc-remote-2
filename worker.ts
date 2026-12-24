import { onRequestGet as handleAuthUrl } from './functions/api/auth/url.ts';
import { onRequestGet as handleAuthStatus } from './functions/api/auth/status.ts';
import { onRequestPost as handleAuthLogout } from './functions/api/auth/logout.ts';
import { onRequestGet as handleAuthCallback } from './functions/auth/callback.ts';
import type { Env } from './functions/_utils/discordAuth.ts';

interface WorkerEnv extends Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();

    if (pathname === '/api/auth/url') {
      if (method !== 'GET') return new Response('Method Not Allowed', { status: 405 });
      return handleAuthUrl({ request, env });
    }

    if (pathname === '/api/auth/status') {
      if (method !== 'GET') return new Response('Method Not Allowed', { status: 405 });
      return handleAuthStatus({ request, env });
    }

    if (pathname === '/api/auth/logout') {
      if (method !== 'POST') return new Response('Method Not Allowed', { status: 405 });
      return handleAuthLogout({ request, env });
    }

    if (pathname === '/auth/callback' || pathname === '/auth/callback/') {
      if (method !== 'GET') return new Response('Method Not Allowed', { status: 405 });
      return handleAuthCallback({ request, env });
    }

    return env.ASSETS.fetch(request);
  },
};
