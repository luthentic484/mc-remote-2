import { matchKnownServerPlayer, normalizeMinecraftUsername, type MinecraftEdition } from '../../../src/utils/authValidation';
import { jsonResponse } from '../../_lib/auth';
import { listKnownPlayerNames, requireDb } from '../../_lib/db';
import type { PagesHandler } from '../../_lib/types';

export const onRequestGet: PagesHandler = async ({ request, env }) => {
  const url = new URL(request.url);
  const editionRaw = (url.searchParams.get('edition') || 'java').toLowerCase();
  const edition: MinecraftEdition = editionRaw === 'bedrock' ? 'bedrock' : 'java';
  const username = url.searchParams.get('username') || '';

  const norm = normalizeMinecraftUsername(username, edition);
  if (!norm.ok) {
    return jsonResponse({
      rosterLoaded: false,
      joinedServer: false,
      matchedName: null,
      alreadyRegistered: false,
      error: norm.error,
    });
  }

  if (!env.DB) {
    return jsonResponse({
      rosterLoaded: false,
      joinedServer: false,
      matchedName: null,
      alreadyRegistered: false,
      error: 'Database binding "DB" is not configured yet.',
    });
  }

  try {
    const db = requireDb(env);
    const [existing, knownPlayers] = await Promise.all([
      db
        .prepare('SELECT id FROM accounts WHERE lookup_key = ? LIMIT 1')
        .bind(norm.value.lookupKey)
        .first<{ id: string }>(),
      listKnownPlayerNames(db),
    ]);
    const rosterLoaded = knownPlayers.length > 0;
    const matchedName = rosterLoaded ? matchKnownServerPlayer(norm.value, knownPlayers) : null;
    return jsonResponse({
      rosterLoaded,
      joinedServer: Boolean(matchedName),
      matchedName,
      alreadyRegistered: Boolean(existing),
    });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to check player eligibility.' },
      500,
    );
  }
};
