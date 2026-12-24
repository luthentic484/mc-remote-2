import {
  DISCORD_PROOF_COOKIE,
  SESSION_COOKIE,
  clearCookie,
  jsonResponse,
  verifySameOriginMutation,
} from '../../_lib/auth';
import { deleteSessionFromRequest, readDiscordProof, requireDb } from '../../_lib/db';
import type { PagesHandler } from '../../_lib/types';

export const onRequestPost: PagesHandler = async ({ request, env }) => {
  if (!verifySameOriginMutation(request, env)) {
    return jsonResponse({ error: 'Cross-origin request rejected.' }, 403);
  }
  if (env.DB) {
    try {
      const db = requireDb(env);
      await Promise.all([
        deleteSessionFromRequest(request, db),
        readDiscordProof(request, db, true),
      ]);
    } catch {
      // Clear cookies even if session row is already gone
    }
  }
  return jsonResponse({ ok: true }, 200, {
    'Set-Cookie': [
      clearCookie(SESSION_COOKIE, '/'),
      clearCookie(DISCORD_PROOF_COOKIE, '/'),
    ],
  });
};
