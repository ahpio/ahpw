import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BindingPath } from '@softov/scena/types';
import type { ListedPlugin, PluginRow } from '../../bridges/plugins.js';
import { grantOne, installListed, mayGrant, mayToggle, reloadOne, togglePlugin } from './actions.js';
import { NO_OFFERS } from '../../bridges/offers.js';
import { INSTALLING } from './state.js';

const { confirm, failed, enablePlugin, disablePlugin, reloadPlugin, installPlugin, grantPlugin, refresh } = vi.hoisted(() => ({
  confirm: vi.fn(),
  failed: vi.fn(),
  enablePlugin: vi.fn(),
  disablePlugin: vi.fn(),
  reloadPlugin: vi.fn(),
  installPlugin: vi.fn(),
  grantPlugin: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock('../../shell/notify/index.js', () => ({ confirm, failed }));
vi.mock('../../bridges/data.js', () => ({ hostBridge: () => ({ refresh }), ROOT: 'ahp-root://' }));
vi.mock('../../bridges/plugins.js', async (actual) => ({ ...(await actual<object>()), enablePlugin, disablePlugin, reloadPlugin, installPlugin, grantPlugin }));

const row = (enabled: boolean): PluginRow => ({ spec: { source: './bot', enabled }, state: 'ready' }) as unknown as PluginRow;
const listed: ListedPlugin = { id: 'bot', name: 'Bot', source: '@ahpd/bot', marketplace: 'https://example.com/plugins.json' } as ListedPlugin;

/** A store for the install marks, as the page's scena store holds them. */
const marks = () => {
  const held = new Map<BindingPath, unknown>();
  const seen: unknown[] = [];
  return {
    seen,
    get: <T>(path: BindingPath) => held.get(path) as T | undefined,
    set: (path: BindingPath, value: unknown) => { held.set(path, value); if (path === INSTALLING) seen.push(value); },
  };
};

beforeEach(() => {
  for (const mock of [confirm, failed, enablePlugin, disablePlugin, reloadPlugin, installPlugin, grantPlugin, refresh]) mock.mockReset();
  refresh.mockResolvedValue(undefined);
  installPlugin.mockResolvedValue({ id: 'bot', restart: false, ungranted: [] });
  reloadPlugin.mockResolvedValue({ ungranted: [] });
  grantPlugin.mockResolvedValue({ id: 'bot', granted: [], restart: false });
});

describe('togglePlugin', () => {
  it('sends nothing on a no', async () => {
    confirm.mockResolvedValue(false);
    await togglePlugin('h', 'bot', row(true));
    await togglePlugin('h', 'bot', row(false));
    expect(disablePlugin).not.toHaveBeenCalled();
    expect(enablePlugin).not.toHaveBeenCalled();
  });

  it('asks to disable in the danger tone, and disables on a yes', async () => {
    confirm.mockResolvedValue(true);
    await togglePlugin('h', 'bot', row(true));
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ tone: 'danger' }));
    expect(disablePlugin).toHaveBeenCalledWith('h', 'bot');
  });

  it('asks to enable in the default tone, and enables on a yes', async () => {
    confirm.mockResolvedValue(true);
    await togglePlugin('h', 'bot', row(false));
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ tone: 'default' }));
    expect(enablePlugin).toHaveBeenCalledWith('h', 'bot');
  });
});

describe('reloadOne', () => {
  it('sends nothing on a no, and reimports on a yes', async () => {
    confirm.mockResolvedValue(false);
    await reloadOne('h', 'bot');
    expect(reloadPlugin).not.toHaveBeenCalled();
    confirm.mockResolvedValue(true);
    await reloadOne('h', 'bot');
    expect(reloadPlugin).toHaveBeenCalledWith('h', 'bot');
  });
});

describe('installListed', () => {
  it('sends nothing and marks nothing on a no', async () => {
    confirm.mockResolvedValue(false);
    const store = marks();
    expect(await installListed(store, 'h', listed)).toBeUndefined();
    expect(installPlugin).not.toHaveBeenCalled();
    expect(store.seen).toEqual([]);
  });

  it('installs the version it names on a yes, and answers the new id', async () => {
    confirm.mockResolvedValue(true);
    const store = marks();
    expect(await installListed(store, 'h', listed, '1.2.0')).toBe('bot');
    expect(installPlugin).toHaveBeenCalledWith('h', '@ahpd/bot@1.2.0', listed.marketplace);
    expect(store.seen).toHaveLength(2);
  });
});

describe('mayToggle', () => {
  const offers = { ...NO_OFFERS, methods: ['x-ahpd/plugins/enable', 'x-ahpd/plugins/disable'], methodGrants: { 'x-ahpd/plugins/enable': 'plugin:enable', 'x-ahpd/plugins/disable': 'plugin:disable' } };

  it('needs the grant of the method that turns the plugin the other way', () => {
    expect(mayToggle(offers, ['plugin:disable'], row(true))).toBe(true);
    expect(mayToggle(offers, ['plugin:disable'], row(false))).toBe(false);
    expect(mayToggle(offers, ['plugin:list'], row(true))).toBe(false);
  });

  it('lets every grant through when nothing is held back, and needs the method offered', () => {
    expect(mayToggle(offers, null, row(false))).toBe(true);
    expect(mayToggle({ ...offers, methods: [] }, null, row(false))).toBe(false);
  });
});

describe('mayGrant', () => {
  const offers = { ...NO_OFFERS, methods: ['x-ahpd/plugins/grant'], methodGrants: { 'x-ahpd/plugins/grant': 'plugin:install' } };

  it('needs the method offered and plugin:install held', () => {
    expect(mayGrant(offers, ['plugin:install'])).toBe(true);
    expect(mayGrant(offers, ['plugin:list', 'plugin:enable'])).toBe(false);
    expect(mayGrant(offers, null)).toBe(true);
    expect(mayGrant({ ...offers, methods: [] }, null)).toBe(false);
  });

  it('needs plugin:install even where the host names no grant for the method', () => {
    const open = { ...offers, methodGrants: {} };
    expect(mayGrant(open, ['plugin:list'])).toBe(false);
    expect(mayGrant(open, ['plugin:*'])).toBe(true);
  });
});

describe('grantOne', () => {
  it('names every grant it asks for, and grants and reads again on a yes', async () => {
    confirm.mockResolvedValue(true);
    expect(await grantOne('h', 'webhook', 'Webhook', ['session:create', 'chat:send'])).toBe(true);
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ body: expect.stringContaining('session:create, chat:send') }));
    expect(grantPlugin).toHaveBeenCalledWith('h', 'webhook');
    expect(refresh).toHaveBeenCalled();
  });

  it('sends nothing on a no', async () => {
    confirm.mockResolvedValue(false);
    expect(await grantOne('h', 'webhook', 'Webhook', ['chat:send'])).toBe(false);
    expect(grantPlugin).not.toHaveBeenCalled();
  });

  it('says the host\'s refusal, and answers that it did not grant', async () => {
    confirm.mockResolvedValue(true);
    grantPlugin.mockRejectedValue(new Error('Nothing was granted: the caller does not hold chat:send'));
    expect(await grantOne('h', 'webhook', 'Webhook', ['chat:send'])).toBe(false);
    expect(failed).toHaveBeenCalledOnce();
  });
});

describe('asking for grants after an install and a reimport', () => {
  it('asks for what an install says the plugin lacks, once the install is done', async () => {
    confirm.mockResolvedValue(true);
    installPlugin.mockResolvedValue({ id: 'bot', restart: false, ungranted: ['session:write'] });
    expect(await installListed(marks(), 'h', listed)).toBe('bot');
    // The install's question, then the grant's.
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(grantPlugin).toHaveBeenCalledWith('h', 'bot');
  });

  it('asks nothing more when an install lacks nothing', async () => {
    confirm.mockResolvedValue(true);
    await installListed(marks(), 'h', listed);
    expect(confirm).toHaveBeenCalledOnce();
    expect(grantPlugin).not.toHaveBeenCalled();
  });

  it('asks for what new code asks for after a reimport', async () => {
    confirm.mockResolvedValue(true);
    reloadPlugin.mockResolvedValue({ ungranted: ['chat:send'] });
    await reloadOne('h', 'bot');
    expect(grantPlugin).toHaveBeenCalledWith('h', 'bot');
  });
});

describe('mayGrant', () => {
  it('is false on a host that does not offer the command', () => {
    expect(mayGrant(NO_OFFERS, { granted: [] } as never)).toBe(false);
  });
});
