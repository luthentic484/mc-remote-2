import { jsonResponse } from '../../../_lib/auth';
import { readDiscordProof, requireDb } from '../../../_lib/db';
import type { PagesHandler } from '../../../_lib/types';

export const onRequestGet: PagesHandler = async ({ request, env }) => {
  if (!env.DB) {
    return jsonResponse({ pendingDiscord: null });
  }
  try {
    const db = requireDb(env);
    const pendingDiscord = await readDiscordProof(request, db, false);
    return jsonResponse({ pendingDiscord });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Failed to read Discord verification status.' },
      500,
    );
  }
};
