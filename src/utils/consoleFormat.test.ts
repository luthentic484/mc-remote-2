import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyLogLine,
  sanitizeCommand,
  isBedrockPlayer,
  filterLogLines,
  parseLogLineParts,
  getRamBarTone,
  formatMetric,
  getTpsColorClass,
  getMsptColorClass,
  getCommandSuggestions,
  parseChatLogLine,
} from './consoleFormat';

test('classifyLogLine detects error, warn, success, chat, and info lines', () => {
  assert.equal(classifyLogLine('[21:00:00] [Server thread/ERROR]: Crash'), 'error');
  assert.equal(classifyLogLine('java.lang.RuntimeException: Boom'), 'error');
  assert.equal(classifyLogLine('[21:00:00] [Server thread/FATAL]: Stopped'), 'error');
  assert.equal(classifyLogLine('[21:00:00] [Server thread/WARN]: Overloaded'), 'warn');
  assert.equal(classifyLogLine('[21:00:00] [Server thread/INFO]: Luth joined the game'), 'success');
  assert.equal(classifyLogLine('[21:00:00] [Server thread/INFO]: Done (4.2s)!'), 'success');
  assert.equal(
    classifyLogLine('[21:00:00] [Geyser/INFO]: Registered with the external signaling service'),
    'success',
  );
  assert.equal(classifyLogLine('[21:00:00] [Server thread/INFO]: [CHAT] <Luth> hi'), 'chat');
  assert.equal(classifyLogLine('[21:00:00] [Server thread/INFO]: Preparing level'), 'info');
});

test('sanitizeCommand strips leading slashes', () => {
  assert.equal(sanitizeCommand('/whitelist add Luth'), 'whitelist add Luth');
  assert.equal(sanitizeCommand('  ///tps  '), 'tps');
  assert.equal(sanitizeCommand('list'), 'list');
});

test('isBedrockPlayer identifies dot-prefixed Floodgate names', () => {
  assert.equal(isBedrockPlayer('.Nav_desu'), true);
  assert.equal(isBedrockPlayer('Luth'), false);
});

test('filterLogLines filters by level and search query', () => {
  const lines = [
    '[21:00:01] [Server thread/INFO]: Done (3.0s)!',
    '[21:00:02] [Server thread/WARN]: Can\'t keep up!',
    '[21:00:03] [Server thread/ERROR]: Failed to bind port',
  ];
  assert.equal(filterLogLines(lines, '', 'all').length, 3);
  assert.equal(filterLogLines(lines, '', 'error').length, 1);
  assert.equal(filterLogLines(lines, '', 'warn').length, 1);
  assert.equal(filterLogLines(lines, 'bind', 'all').length, 1);
  assert.equal(
    filterLogLines(['[21:00:04] [Server thread/INFO]: <Luth> hello world', lines[1]], '', 'chat').length,
    1,
  );
  const parsed = parseLogLineParts('[21:00:04] [Server thread/INFO]: Luth joined the game');
  assert.equal(parsed.timestamp, '[21:00:04]');
  assert.equal(parsed.source, '[Server thread/INFO]');
  assert.equal(parsed.message, 'Luth joined the game');
});

test('getRamBarTone warns at >=70% and alerts at >=85%', () => {
  assert.equal(getRamBarTone(55).label, 'Healthy Headroom');
  assert.equal(getRamBarTone(72).label, 'Elevated Memory');
  assert.equal(getRamBarTone(88).label, 'Critical OOM Risk');
});

test('formatMetric and TPS/MSPT classes handle null and undefined telemetry safely', () => {
  assert.equal(formatMetric(null, 1), '—');
  assert.equal(formatMetric(undefined, 1, '%'), '—');
  assert.equal(formatMetric(19.96, 1), '20.0');
  assert.equal(formatMetric(42.5, 1, '%'), '42.5%');
  assert.match(getTpsColorClass(null), /text-\[#525c57\]/);
  assert.match(getMsptColorClass(null), /text-\[#525c57\]/);
});

test('getCommandSuggestions returns prefix and substring command matches cleanly', () => {
  assert.deepEqual(getCommandSuggestions(''), []);
  const wl = getCommandSuggestions('/whi');
  assert.equal(wl.includes('whitelist add '), true);
  assert.equal(wl.includes('whitelist list'), true);
  const geyser = getCommandSuggestions('geyser');
  assert.deepEqual(geyser, ['geyser version', 'geyser reload']);
});

test('parseChatLogLine isolates only in-game player chat and server /say lines', () => {
  const incoming = parseChatLogLine('[21:05:18] [Server thread/INFO]: [CHAT] <Luth> hello everyone');
  assert.ok(incoming);
  assert.equal(incoming!.sender, 'Luth');
  assert.equal(incoming!.text, 'hello everyone');
  assert.equal(incoming!.isSelf, false);
  assert.equal(incoming!.bedrock, false);

  const bedrockMsg = parseChatLogLine('[21:07:22] [Server thread/INFO]: [Not Secure] <.Nav_desu> joining from phone');
  assert.ok(bedrockMsg);
  assert.equal(bedrockMsg!.sender, '.Nav_desu');
  assert.equal(bedrockMsg!.bedrock, true);

  const serverSay = parseChatLogLine('[21:08:00] [Server thread/INFO]: [Server] Meet at spawn');
  assert.ok(serverSay);
  assert.equal(serverSay!.isSelf, true);
  assert.equal(serverSay!.text, 'Meet at spawn');

  assert.equal(parseChatLogLine('[21:11:30] [Server thread/WARN]: Can\'t keep up!'), null);
  assert.equal(parseChatLogLine('[21:15:00] [AutoBackup/INFO]: Saved the game'), null);
  assert.equal(parseChatLogLine('[21:16:00] [Panel/INFO]: > say hi'), null);
});
