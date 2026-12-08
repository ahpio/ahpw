import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RootState } from '@microsoft/agent-host-protocol';
import { NO_OFFERS } from './offers.js';
import { availablePlugins, disablePlugin, enablePlugin, grantPlugin, revokePlugin, updatePlugin, sourceOfSpec, installedFiles, installPlugin, PLUGINS, pluginDetails, pluginsReducer, reloadPlugin, removePlugin, restartNeeded, servesPlugins, specEnabled, writePlugin, type PluginRow } from './plugins.js';

const request = vi.hoisted(() => vi.fn());

vi.mock('./data.js', () => ({ hostBridge: () => ({ request }) }));

const BOT: PluginRow = { spec: '@ahpd/bot', name: 'bot', state: 'ready', manifest: { categories: ['channel'] } };

beforeEach(() => {
  request.mockReset();
});

describe('the plugins channel', () => {
  it('folds added, changed and removed rows', () => {
    let state = pluginsReducer({ records: [] }, { type: 'x-ahpd-plugins/added', id: 'bot', record: BOT });
    state = pluginsReducer(state, { type: 'x-ahpd-plugins/changed', id: 'bot', record: { ...BOT, state: 'disabled' } });
    expect(state.records).toEqual([{ id: 'bot', record: { ...BOT, state: 'disabled' } }]);
    state = pluginsReducer(state, { type: 'x-ahpd-plugins/removed', id: 'bot' });
    expect(state.records).toEqual([]);
  });

  it('is served while the host offers it', () => {
    expect(servesPlugins({ ...NO_OFFERS, channels: [PLUGINS.scheme] })).toBe(true);
    expect(servesPlugins(NO_OFFERS)).toBe(false);
  });
});

describe('enable and disable', () => {
  it('send the id and read what the host answers', async () => {
    request.mockResolvedValue({ id: 'bot', enabled: true, restart: true });
    await expect(enablePlugin('h', 'bot')).resolves.toEqual({ id: 'bot', enabled: true, restart: true });
    expect(request).toHaveBeenLastCalledWith(PLUGINS.enable, { id: 'bot' });
    request.mockResolvedValue({ id: 'bot', enabled: false, restart: true });
    await disablePlugin('h', 'bot');
    expect(request).toHaveBeenLastCalledWith(PLUGINS.disable, { id: 'bot' });
  });

  it('refuse an answer that names no plugin', async () => {
    request.mockResolvedValue({});
    await expect(enablePlugin('h', 'bot')).rejects.toThrow('answered no plugin');
  });
});

describe('install, write and remove', () => {
  it('install sends the source and reads the id and the restart', async () => {
    request.mockResolvedValue({ id: 'weather', restart: true });
    await expect(installPlugin('h', 'github:example/weather')).resolves.toEqual({ id: 'weather', restart: true, ungranted: [] });
    expect(request).toHaveBeenLastCalledWith(PLUGINS.install, { source: 'github:example/weather' });
  });

  it('install and reload read the grants the plugin asks for and its entry lacks', async () => {
    request.mockResolvedValue({ id: 'webhook', restart: false, ungranted: ['session:create', 7, 'chat:send'] });
    await expect(installPlugin('h', '@ahpd/webhook')).resolves.toEqual({ id: 'webhook', restart: false, ungranted: ['session:create', 'chat:send'] });
    request.mockResolvedValue({ id: 'webhook', restart: false, ungranted: ['chat:send'] });
    await expect(reloadPlugin('h', 'webhook')).resolves.toEqual({ ungranted: ['chat:send'] });
    request.mockResolvedValue({ id: 'webhook', restart: false });
    await expect(reloadPlugin('h', 'webhook')).resolves.toEqual({ ungranted: [] });
  });

  it('grant sends the id and reads what it wrote', async () => {
    request.mockResolvedValue({ id: 'webhook', granted: ['chat:send'], restart: false });
    await expect(grantPlugin('h', 'webhook')).resolves.toEqual({ id: 'webhook', granted: ['chat:send'], restart: false });
    expect(request).toHaveBeenLastCalledWith(PLUGINS.grant, { id: 'webhook' });
    request.mockResolvedValue(null);
    await expect(grantPlugin('h', 'webhook')).rejects.toThrow(/answered no plugin/);
  });

  it('revokes one grant as the entry writes it, and reads the restart and what the manifest still asks for', async () => {
    request.mockResolvedValue({ id: 'webhook', revoked: ['session:create'], restart: true, ungranted: ['session:create'] });
    await expect(revokePlugin('h', 'webhook', ['session:create'])).resolves.toEqual({ id: 'webhook', revoked: ['session:create'], restart: true, ungranted: ['session:create'] });
    expect(request).toHaveBeenLastCalledWith(PLUGINS.revoke, { id: 'webhook', grants: ['session:create'] });
    request.mockResolvedValue({ id: 'webhook', revoked: ['bot:read'] });
    await expect(revokePlugin('h', 'webhook', ['bot:read'])).resolves.toEqual({ id: 'webhook', revoked: ['bot:read'], restart: false, ungranted: [] });
    request.mockResolvedValue(null);
    await expect(revokePlugin('h', 'webhook', ['bot:read'])).rejects.toThrow(/answered no plugin/);
  });

  it('update sends the id and reads where it moved, or that nothing moved', async () => {
    request.mockResolvedValue({ id: 'web', from: '0.9.0', to: '0.10.2', restart: true });
    await expect(updatePlugin('h', 'web')).resolves.toEqual({ id: 'web', from: '0.9.0', to: '0.10.2', restart: true });
    expect(request).toHaveBeenLastCalledWith(PLUGINS.update, { id: 'web' });
    request.mockResolvedValue({ id: 'web' });
    await expect(updatePlugin('h', 'web')).resolves.toEqual({ id: 'web', restart: false });
    request.mockResolvedValue(null);
    await expect(updatePlugin('h', 'web')).rejects.toThrow(/answered no plugin/);
  });

  it('reads the module an entry names, as source or as an older name', () => {
    expect(sourceOfSpec('@ahpd/web')).toBe('@ahpd/web');
    expect(sourceOfSpec({ source: './bot' })).toBe('./bot');
    expect(sourceOfSpec({ name: '@ahpd/bot' })).toBe('@ahpd/bot');
  });

  it('write sends the id and both files as given', async () => {
    request.mockResolvedValue({ id: 'weather' });
    await expect(writePlugin('h', 'weather', 'export function apply() {}', '{"name":"weather"}')).resolves.toEqual({ id: 'weather', restart: false, ungranted: [] });
    expect(request).toHaveBeenLastCalledWith(PLUGINS.write, { id: 'weather', source: 'export function apply() {}', packageJson: '{"name":"weather"}' });
  });

  it('remove sends keep only when it is asked for', async () => {
    request.mockResolvedValue({ id: 'bot', restart: false });
    await removePlugin('h', 'bot', false);
    expect(request).toHaveBeenLastCalledWith(PLUGINS.remove, { id: 'bot' });
    await removePlugin('h', 'bot', true);
    expect(request).toHaveBeenLastCalledWith(PLUGINS.remove, { id: 'bot', keep: true });
  });

  it('refuse an answer that names no plugin', async () => {
    request.mockResolvedValue({ restart: true });
    await expect(installPlugin('h', 'x')).rejects.toThrow('answered no plugin');
    request.mockResolvedValue(null);
    await expect(removePlugin('h', 'bot', false)).rejects.toThrow('answered no plugin');
  });
});

describe('restartNeeded', () => {
  it('reads the mark in the root config the host changes', () => {
    const schema = { type: 'object', properties: {} };
    expect(restartNeeded({ config: { schema, values: { 'ahpd.restartNeeded': true } } } as unknown as RootState)).toBe(true);
    expect(restartNeeded({ config: { schema, values: {} } } as unknown as RootState)).toBe(false);
    expect(restartNeeded({ _meta: { 'ahpd.restartNeeded': true } } as unknown as RootState)).toBe(false);
    expect(restartNeeded(undefined)).toBe(false);
  });
});

describe('specEnabled', () => {
  it('is on for a bare module and for a spec not turned off', () => {
    expect(specEnabled('@ahpd/bot')).toBe(true);
    expect(specEnabled({ name: '@ahpd/bot' })).toBe(true);
    expect(specEnabled({ name: '@ahpd/bot', enabled: false })).toBe(false);
  });
});

describe('the plugin lists', () => {
  it('install sends a marketplace only when one is given', async () => {
    request.mockResolvedValue({ id: 'bot' });
    await installPlugin('h', '@ahpd/bot');
    expect(request).toHaveBeenLastCalledWith(PLUGINS.install, { source: '@ahpd/bot' });
    await installPlugin('h', '@ahpd/bot', 'https://plugins.example.com/v1/plugins.json');
    expect(request).toHaveBeenLastCalledWith(PLUGINS.install, { source: '@ahpd/bot', marketplace: 'https://plugins.example.com/v1/plugins.json' });
  });

  it('available reads the lists and the plugins, and empty arrays for what the host leaves out', async () => {
    const plugin = { id: 'bot', source: '@ahpd/bot', marketplace: 'https://plugins.example.com/v1/plugins.json', versions: [{ version: '0.14.0' }] };
    request.mockResolvedValue({ marketplaces: [{ url: plugin.marketplace, state: 'on' }], plugins: [plugin] });
    await expect(availablePlugins('h')).resolves.toEqual({ marketplaces: [{ url: plugin.marketplace, state: 'on' }], plugins: [plugin] });
    expect(request).toHaveBeenLastCalledWith(PLUGINS.available, {});
    request.mockResolvedValue({});
    await expect(availablePlugins('h')).resolves.toEqual({ marketplaces: [], plugins: [] });
  });

  it('details sends only the params given, and refuses an answer with no plugin', async () => {
    request.mockResolvedValue({ id: 'bot', marketplace: 'm', version: '0.14.0', versions: ['0.14.0'], readme: '# Bot' });
    await expect(pluginDetails('h', 'bot')).resolves.toMatchObject({ id: 'bot', readme: '# Bot' });
    expect(request).toHaveBeenLastCalledWith(PLUGINS.details, { id: 'bot' });
    await pluginDetails('h', 'bot', 'm', '0.13.0');
    expect(request).toHaveBeenLastCalledWith(PLUGINS.details, { id: 'bot', marketplace: 'm', version: '0.13.0' });
    request.mockResolvedValue({});
    await expect(pluginDetails('h', 'bot')).rejects.toThrow('x-ahpd/plugins/details answered no plugin');
  });
});

describe('an installed plugin\'s files', () => {
  it('asks details for the installed row, and reads its files', async () => {
    request.mockResolvedValue({ id: 'bot', readme: '# Bot' });
    await expect(installedFiles('h', 'bot')).resolves.toEqual({ id: 'bot', readme: '# Bot' });
    expect(request).toHaveBeenLastCalledWith(PLUGINS.details, { id: 'bot', installed: true });
  });
});
