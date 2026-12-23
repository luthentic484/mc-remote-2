import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEDGER_WINDOW_MINUTES,
  filterEventsInWindow,
  matchKnownServerPlayer,
  normalizeMinecraftUsername,
  validateDiscordId,
  validateWebsitePassword,
} from './authValidation';

test('normalizes Java usernames cleanly and rejects Floodgate dots', () => {
  const ok = normalizeMinecraftUsername('  Luth_MC  ', 'java');
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.value.inputName, 'Luth_MC');
    assert.equal(ok.value.serverName, 'Luth_MC');
    assert.equal(ok.value.lookupKey, 'luth_mc');
  }

  const badDot = normalizeMinecraftUsername('.Nav_desu', 'java');
  assert.equal(badDot.ok, false);

  const badShort = normalizeMinecraftUsername('ab', 'java');
  assert.equal(badShort.ok, false);
});

test('normalizes Bedrock usernames without leading dot and matches Floodgate records', () => {
  const ok = normalizeMinecraftUsername('Nav_desu', 'bedrock');
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.value.inputName, 'Nav_desu');
    assert.equal(ok.value.serverName, '.Nav_desu');
    assert.equal(ok.value.strippedLeadingDot, false);
  }

  const withDot = normalizeMinecraftUsername('.Nav_desu', 'bedrock');
  assert.equal(withDot.ok, true);
  if (withDot.ok) {
    assert.equal(withDot.value.inputName, 'Nav_desu');
    assert.equal(withDot.value.serverName, '.Nav_desu');
    assert.equal(withDot.value.strippedLeadingDot, true);
  }

  const matched = ok.ok
    ? matchKnownServerPlayer(ok.value, ['Luth', '.Nav_desu', 'Arnav'])
    : null;
  assert.equal(matched, '.Nav_desu');

  const stranger = normalizeMinecraftUsername('UnknownGuy', 'bedrock');
  assert.equal(
    stranger.ok ? matchKnownServerPlayer(stranger.value, ['Luth', '.Nav_desu']) : null,
    null,
  );
});

test('matches Bedrock gamertags across space vs underscore Floodgate formatting', () => {
  const id = normalizeMinecraftUsername('Cool Player', 'bedrock');
  assert.equal(id.ok, true);
  if (id.ok) {
    assert.equal(matchKnownServerPlayer(id.value, ['.Cool_Player']), '.Cool_Player');
  }
});

test('validates Discord user IDs and website passwords', () => {
  assert.equal(validateDiscordId('123456789012345678').ok, true);
  assert.equal(validateDiscordId('12345').ok, false);
  assert.equal(validateDiscordId('not-a-number').ok, false);

  assert.equal(validateWebsitePassword('short').ok, false);
  assert.equal(validateWebsitePassword('StrongPass!23').ok, true);
});

test('filters ledger events to the 15-minute rolling window', () => {
  assert.equal(LEDGER_WINDOW_MINUTES, 15);
  const events = [
    { id: 1, time: '2026-12-14 14:40:00' }, // 20m earlier -> outside
    { id: 2, time: '2026-12-14 14:46:00' }, // 14m earlier -> inside
    { id: 3, time: '2026-12-14 14:59:30' }, // 30s earlier -> inside
    { id: 4, time: '2026-12-14 15:05:00' }, // 5m later -> outside
  ];
  const filtered = filterEventsInWindow(events, '2026-12-14 15:00:00');
  assert.deepEqual(filtered.map((e) => e.id), [2, 3]);
});
