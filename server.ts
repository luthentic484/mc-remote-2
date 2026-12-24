import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  buildDiscordAvatarUrl,
  consumeOAuthState,
  createOAuthState,
  deleteSession,
  getRedirectUri,
  getSession,
  isAllowedRequestOrigin,
  isDiscordConfigured,
  renderOAuthCallbackHtml,
  saveSession,
} from './server/oauthHelpers.ts';

const DISCORD_AUTHORIZE_URL = 'https://discord.com/oauth2/authorize';
const DISCORD_TOKEN_URL = 'https://discord.com/api/oauth2/token';
const DISCORD_ME_URL = 'https://discord.com/api/users/@me';
const DISCORD_SCOPE = 'identify';

const app = express();
// Trust Nginx reverse proxy so X-Forwarded-Proto: https enables Secure cookies.
app.set('trust proxy', 1);
app.use(express.json());
app.use(cookieParser());

const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const STATE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

// 1. Return Discord's authorization URL and set browser-bound CSRF nonce cookie
app.get('/api/auth/url', (_req, res) => {
  const clientId = process.env['DISCORD_CLIENT_ID']?.trim();
  const clientSecret = process.env['DISCORD_CLIENT_SECRET']?.trim();

  if (!clientId || !clientSecret) {
    res.status(500).json({
      error:
        'Discord OAuth is not configured yet. Add DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET in Settings > Secrets.',
      notConfigured: true,
    });
    return;
  }

  const { state, nonce } = createOAuthState();
  res.cookie(STATE_COOKIE_NAME, nonce, {
    ...STATE_COOKIE_OPTIONS,
    maxAge: 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri('/auth/callback'),
    response_type: 'code',
    scope: DISCORD_SCOPE,
    state,
    prompt: 'consent',
  });

  res.json({ url: `${DISCORD_AUTHORIZE_URL}?${params.toString()}` });
});

// 2. OAuth callback handler (supports both /auth/callback and /auth/callback/)
app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
  const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
  const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
  const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
  const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

  res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_OPTIONS);

  if (error || !code || !consumeOAuthState(state, stateNonce)) {
    const msg =
      error === 'access_denied'
        ? 'Discord sign-in was cancelled.'
        : error || 'Invalid or expired sign-in state. Please try again.';
    res.status(400).type('html').send(renderOAuthCallbackHtml(false, msg));
    return;
  }

  const clientId = process.env['DISCORD_CLIENT_ID']?.trim() || '';
  const clientSecret = process.env['DISCORD_CLIENT_SECRET']?.trim() || '';
  if (!clientId || !clientSecret) {
    res
      .status(500)
      .type('html')
      .send(renderOAuthCallbackHtml(false, 'Discord OAuth is not configured on the server.'));
    return;
  }

  try {
    const tokenResp = await fetch(DISCORD_TOKEN_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: getRedirectUri('/auth/callback'),
      }),
      signal: AbortSignal.timeout(10_000),
    });

    const tokenData = (await tokenResp.json().catch(() => null)) as {
      access_token?: string;
      error?: string;
      error_description?: string;
    } | null;

    if (!tokenResp.ok || !tokenData?.access_token) {
      throw new Error(tokenData?.error_description || tokenData?.error || 'Token exchange failed');
    }

    const meResp = await fetch(DISCORD_ME_URL, {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(10_000),
    });

    const meData = (await meResp.json().catch(() => null)) as {
      id?: string;
      username?: string;
      global_name?: string | null;
      avatar?: string | null;
    } | null;

    if (!meResp.ok || !meData?.id || !meData?.username || !/^\d{17,20}$/.test(meData.id)) {
      throw new Error('Could not retrieve Discord profile');
    }

    const user = {
      id: meData.id,
      username: meData.username,
      globalName: typeof meData.global_name === 'string' ? meData.global_name : null,
      avatarUrl: buildDiscordAvatarUrl(meData.id, meData.avatar),
    };

    const sessionId = crypto.randomBytes(32).toString('hex');
    saveSession(sessionId, tokenData.access_token, user);

    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      ...SESSION_COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.type('html').send(renderOAuthCallbackHtml(true));
  } catch (err) {
    console.error('Discord OAuth callback error:', err);
    // Avoid 502/503/504 (intercepted by AI Studio Nginx warmup.html)
    res
      .status(500)
      .type('html')
      .send(renderOAuthCallbackHtml(false, 'Unable to complete Discord sign-in.'));
  }
});

// 3. Return current Discord session status and safe user profile (never tokens)
app.get('/api/auth/status', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getSession(sid);
  res.json({
    connected: Boolean(session),
    configured: isDiscordConfigured(),
    user: session ? session.user : null,
  });
});

// 4. Revoke server-side Discord session (exact Origin validation for SameSite=None cookie CSRF defense)
app.post('/api/auth/logout', (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  deleteSession(sid);
  res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS);
  res.json({ ok: true });
});

async function startServer() {
  const port = Number(process.env['PORT'] || 3000);
  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Vite 8 still runs /@vite/client's WebSocket HMR connect even with ws: false + hmr: false.
    // Keep client helpers intact (CSS updates, React refresh) while turning socket connect into a no-op.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code
          .replace('await wsTransport.connect(handlers);', 'return;')
          .replace('await wsTransport.disconnect();', 'return;')
          .replace('wsTransport.send(data);', 'return;');
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
