import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveConsoleEntryRoute } from './passkeyGate.ts';

test('admin with live direct bridge MUST pass passkey gate after reload', () => {
  const route = resolveConsoleEntryRoute({
    userRole: 'admin',
    passkeyVerifiedThisSession: false,
    cloudBridge: {
      configured: true,
      mode: 'direct',
      source: 'colab_auto',
      apiUrl: 'https://live-tunnel.trycloudflare.com',
      token: 'adm-tok',
      role: 'admin',
    },
    savedMeta: null,
  });
  assert.equal(route.action, 'prompt_passkey_direct');
});

test('admin with live direct bridge enters console immediately once passkey verified', () => {
  const route = resolveConsoleEntryRoute({
    userRole: 'admin',
    passkeyVerifiedThisSession: true,
    cloudBridge: {
      configured: true,
      mode: 'direct',
      source: 'colab_auto',
      apiUrl: 'https://live-tunnel.trycloudflare.com',
      token: 'adm-tok',
      role: 'admin',
    },
    savedMeta: null,
  });
  assert.deepEqual(route, {
    action: 'enter_direct',
    apiUrl: 'https://live-tunnel.trycloudflare.com',
    token: 'adm-tok',
    role: 'admin',
  });
});

test('admin with remembered local Gist ID is NOT dumped into Sandbox View when cloud bridge is unconfigured', () => {
  const route = resolveConsoleEntryRoute({
    userRole: 'admin',
    passkeyVerifiedThisSession: false,
    cloudBridge: { configured: false },
    savedMeta: {
      gistId: 'abcd1234',
      webAuthnEnabled: true,
      webAuthnCredentialId: 'cred-1',
      wrappedPin: 'wrapped-1',
    },
  });
  assert.deepEqual(route, {
    action: 'prompt_gist_unlock',
    gistId: 'abcd1234',
    hasPasskeyVault: true,
  });
});

test('admin with Cloudflare BRIDGE_GIST_ID opens Gist unlock without re-typing Gist ID', () => {
  const route = resolveConsoleEntryRoute({
    userRole: 'admin',
    passkeyVerifiedThisSession: false,
    cloudBridge: {
      configured: true,
      mode: 'gist',
      gistId: 'cf-gist-99',
      requiresPin: true,
      role: 'admin',
    },
    savedMeta: null,
  });
  assert.deepEqual(route, {
    action: 'prompt_gist_unlock',
    gistId: 'cf-gist-99',
    hasPasskeyVault: false,
  });
});

test('admin with no direct bridge and no Gist ID opens Bridge Setup instead of Sandbox View', () => {
  const route = resolveConsoleEntryRoute({
    userRole: 'admin',
    passkeyVerifiedThisSession: false,
    cloudBridge: { configured: false },
    savedMeta: null,
  });
  assert.equal(route.action, 'prompt_bridge_setup');
});

test('viewer with direct bridge enters read-only view directly without admin passkey gate', () => {
  const route = resolveConsoleEntryRoute({
    userRole: 'member',
    passkeyVerifiedThisSession: false,
    cloudBridge: {
      configured: true,
      mode: 'direct',
      apiUrl: 'https://live-tunnel.trycloudflare.com',
      token: 'viewer-tok',
      role: 'viewer',
    },
    savedMeta: null,
  });
  assert.deepEqual(route, {
    action: 'enter_direct',
    apiUrl: 'https://live-tunnel.trycloudflare.com',
    token: 'viewer-tok',
    role: 'viewer',
  });
});
