import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPaletteCommands,
  filterPaletteCommands,
  stepSelectionIndex,
  type PaletteContext,
} from './commandPalette';

const adminCtx: PaletteContext = {
  role: 'admin',
  status: 'ONLINE',
  theme: 'dark',
  hasGist: true,
  players: [
    { name: 'Luth', uuid: 'u1', online: true, bedrock: false },
    { name: '.Nav_desu', uuid: 'u2', online: true, bedrock: true },
    { name: 'playitprobe', uuid: 'probe', online: false, bedrock: false },
    { name: 'Luth', uuid: 'u1-dup', online: false, bedrock: false },
  ],
};

const viewerCtx: PaletteContext = {
  role: 'viewer',
  status: 'ONLINE',
  theme: 'light',
  hasGist: false,
  players: [{ name: 'Luth', uuid: 'u1', online: true, bedrock: false }],
};

describe('commandPalette', () => {
  it('omits admin tabs, sub-tabs, server controls, and bridge settings for viewer role', () => {
    const cmds = buildPaletteCommands(viewerCtx);
    assert.equal(cmds.some((c) => c.category === 'action'), false);
    assert.equal(cmds.some((c) => c.category === 'command'), false);
    assert.equal(cmds.some((c) => c.id === 'ws-relink'), false);
    assert.equal(cmds.some((c) => c.id === 'ws-bridge'), false);
    assert.equal(cmds.some((c) => c.id === 'nav-backups'), false);
    assert.equal(cmds.some((c) => c.id === 'nav-server-world'), false);
    assert.equal(cmds.some((c) => c.id === 'nav-server-runtime'), false);
    assert.equal(cmds.some((c) => c.id === 'nav-server-schedules'), false);
    assert.equal(cmds.some((c) => c.id === 'nav-server-discord'), false);
    assert.equal(cmds.find((c) => c.id === 'ws-theme')?.title, 'Switch to Dark Mode');
  });

  it('deduplicates players and omits playitprobe', () => {
    const cmds = buildPaletteCommands(adminCtx);
    const playerCmds = cmds.filter((c) => c.category === 'player');
    assert.deepEqual(
      playerCmds.map((c) => c.title),
      ['Inspect Luth', 'Inspect .Nav_desu'],
    );
  });

  it('marks console commands disabled when server is offline', () => {
    const cmds = buildPaletteCommands({ ...adminCtx, status: 'OFFLINE' });
    assert.equal(cmds.find((c) => c.id === 'cmd-tps')?.disabled, true);
    assert.equal(cmds.find((c) => c.id === 'act-start')?.subtitle, 'Launch Fabric 26.3 runtime');
  });

  it('ranks exact/prefix/keyword matches accurately and supports subsequence matching', () => {
    const cmds = buildPaletteCommands(adminCtx);
    const tpsMatches = filterPaletteCommands(cmds, 'tps');
    assert.ok(tpsMatches.length > 0);
    assert.ok(
      tpsMatches.slice(0, 2).some((c) => c.id === 'cmd-tps' || c.id === 'nav-health'),
      'Expected TPS command or Health tab at top of results',
    );

    const fuzzy = filterPaletteCommands(cmds, 'bkps');
    assert.ok(fuzzy.some((c) => c.id === 'nav-backups'));

    assert.equal(filterPaletteCommands(cmds, '   ').length, cmds.length);
  });

  it('wraps keyboard selection index cleanly', () => {
    assert.equal(stepSelectionIndex(0, -1, 5), 4);
    assert.equal(stepSelectionIndex(4, 1, 5), 0);
    assert.equal(stepSelectionIndex(2, 1, 5), 3);
    assert.equal(stepSelectionIndex(0, 1, 0), 0);
  });
});
