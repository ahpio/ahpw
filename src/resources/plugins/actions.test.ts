import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BindingPath } from '@softov/scena/types';
import type { ListedPlugin, PluginRow } from '../../bridges/plugins.js';
import { changeVersion, grantOne, installListed, mayChangeVersion, mayGrant, mayRevoke, mayToggle, mayUpdate, reloadOne, revokeOne, togglePlugin, updateOne, versionsByPath } from './actions.js';
import { grantNotice } from './permissions.js';
import { NO_OFFERS } from '../../bridges/offers.js';
import { INSTALLING } from './state.js';

const { confirm, failed, done, warn, enablePlugin, disablePlugin, reloadPlugin, installPlugin, grantPlugin, revokePlugin, updatePlugin, refresh } = vi.hoisted(() => ({
  confirm: vi.fn(),
  failed: vi.fn(),
  done: vi.fn(),
  warn: vi.fn(),
  revokePlugin: vi.fn(),
  updatePlugin: vi.fn(),
  enablePlugin: vi.fn(),
  disablePlugin: vi.fn(),
  reloadPlugin: vi.fn(),
  installPlugin: vi.fn(),
  grantPlugin: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock('../../shell/notify/index.js', () => ({ confirm, failed, done, warn }));
vi.mock('../../bridges/data.js', () => ({ hostBridge: () => ({ refresh }), ROOT: 'ahp-root://' }));
vi.mock('../../bridges/plugins.js', async (actual) => ({ ...(await actual<object>()), enablePlugin, disablePlugin, reloadPlugin, installPlugin, grantPlugin, revokePlugin, updatePlugin }));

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
  for (const mock of [confirm, failed, done, warn, enablePlugin, disablePlugin, reloadPlugin, installPlugin, grantPlugin, revokePlugin, updatePlugin, refresh]) mock.mockReset();
  refresh.mockResolvedValue(undefined);
  installPlugin.mockResolvedValue({ id: 'bot', restart: false, ungranted: [] });
  reloadPlugin.mockResolvedValue({ ungranted: [] });
  grantPlugin.mockResolvedValue({ id: 'bot', granted: [], restart: false });
  revokePlugin.mockResolvedValue({ id: 'webhook', revoked: [], restart: false, ungranted: [] });
  updatePlugin.mockResolvedValue({ id: 'web', restart: false });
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

describe('revokeOne', () => {
  it('sends nothing on a no', async () => {
    confirm.mockResolvedValue(false);
    expect(await revokeOne('h', 'webhook', 'Webhook', 'session:create', true)).toBe(false);
    expect(revokePlugin).not.toHaveBeenCalled();
  });

  it('asks in the danger tone, saying what stops when the manifest asks for the grant', async () => {
    confirm.mockResolvedValue(false);
    await revokeOne('h', 'webhook', 'Webhook', 'session:create', true);
    expect(confirm).toHaveBeenLastCalledWith(expect.objectContaining({ tone: 'danger', body: expect.stringContaining('stops') }));
    await revokeOne('h', 'webhook', 'Webhook', 'bot:read', false);
    expect(confirm).toHaveBeenLastCalledWith(expect.objectContaining({ body: expect.not.stringContaining('stops') }));
  });

  it('sends the one grant on a yes, reads again and says it', async () => {
    confirm.mockResolvedValue(true);
    revokePlugin.mockResolvedValue({ id: 'webhook', revoked: ['session:create'], restart: false, ungranted: ['session:create'] });
    expect(await revokeOne('h', 'webhook', 'Webhook', 'session:create', true)).toBe(true);
    expect(revokePlugin).toHaveBeenCalledWith('h', 'webhook', ['session:create']);
    expect(refresh).toHaveBeenCalledWith('x-ahpd-plugins://');
    expect(done).toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('says the grant holds until a restart, with Restart only where the host offers it', async () => {
    confirm.mockResolvedValue(true);
    revokePlugin.mockResolvedValue({ id: 'webhook', revoked: ['session:create'], restart: true, ungranted: [] });
    await revokeOne('h', 'webhook', 'Webhook', 'session:create', true, true);
    expect(warn).toHaveBeenLastCalledWith(expect.any(String), expect.objectContaining({ description: expect.stringContaining('restarts'), actions: [expect.objectContaining({ command: 'ahp.restartHost', args: { host: 'h' } })] }));
    await revokeOne('h', 'webhook', 'Webhook', 'session:create', true, false);
    expect(warn.mock.lastCall?.[1]).not.toHaveProperty('actions');
    expect(done).not.toHaveBeenCalled();
  });

  it('says a refusal in the host\'s words', async () => {
    confirm.mockResolvedValue(true);
    const refusal = new Error('webhook holds session:create through session:*; remove session:*');
    revokePlugin.mockRejectedValue(refusal);
    expect(await revokeOne('h', 'webhook', 'Webhook', 'session:create', true)).toBe(false);
    expect(failed).toHaveBeenCalledWith(expect.any(String), refusal);
  });
});

describe('the grant notice after a revoke', () => {
  it('comes back with the row the host sends once a grant the manifest asks for is removed', async () => {
    const before: PluginRow = { spec: { source: 'webhook', grants: ['session:create'] }, name: 'webhook', state: 'ready', title: 'Webhook', manifest: { grants: ['session:create'] } } as unknown as PluginRow;
    expect(grantNotice('webhook', before, {})).toBeUndefined();
    confirm.mockResolvedValue(true);
    revokePlugin.mockResolvedValue({ id: 'webhook', revoked: ['session:create'], restart: false, ungranted: ['session:create'] });
    await revokeOne('h', 'webhook', 'Webhook', 'session:create', true);
    // The page reads the row again, and the host's row now carries what the manifest asks for.
    expect(refresh).toHaveBeenCalledWith('x-ahpd-plugins://');
    const after: PluginRow = { ...before, spec: { source: 'webhook' }, ungranted: ['session:create'] } as unknown as PluginRow;
    expect(grantNotice('webhook', after, {})).toEqual({ title: 'Webhook', grants: 'session: create' });
  });
});

describe('mayRevoke', () => {
  const offers = { ...NO_OFFERS, methods: ['x-ahpd/plugins/revoke'], methodGrants: { 'x-ahpd/plugins/revoke': 'plugin:install' } };

  it('needs the method offered and plugin:install held', () => {
    expect(mayRevoke(offers, ['plugin:install'])).toBe(true);
    expect(mayRevoke(offers, ['plugin:list'])).toBe(false);
    expect(mayRevoke({ ...offers, methods: [] }, null)).toBe(false);
  });
});

const WEB: ListedPlugin = {
  id: 'web',
  source: '@ahpd/web',
  marketplace: 'https://example.com/plugins.json',
  versions: [{ version: '0.10.2', fits: true }, { version: '0.9.0', fits: false }],
  installed: { id: 'web', version: '0.9.0', marketplace: 'https://example.com/plugins.json' },
};

describe('updateOne', () => {
  it('sends nothing on a no', async () => {
    confirm.mockResolvedValue(false);
    expect(await updateOne('h', 'web', 'ahpd web')).toBe(false);
    expect(updatePlugin).not.toHaveBeenCalled();
  });

  it('sends the id on a yes, reads again, and says where it moved', async () => {
    confirm.mockResolvedValue(true);
    updatePlugin.mockResolvedValue({ id: 'web', from: '0.9.0', to: '0.10.2', restart: false });
    expect(await updateOne('h', 'web', 'ahpd web')).toBe(true);
    expect(updatePlugin).toHaveBeenCalledWith('h', 'web');
    expect(refresh).toHaveBeenCalledWith('x-ahpd-plugins://');
    expect(done).toHaveBeenCalledWith(expect.stringMatching(/0\.9\.0.*0\.10\.2/));
  });

  it('says nothing moved, and a new version that waits for a restart', async () => {
    confirm.mockResolvedValue(true);
    updatePlugin.mockResolvedValue({ id: 'web', restart: false });
    await updateOne('h', 'web', 'ahpd web');
    expect(done).toHaveBeenLastCalledWith(expect.stringContaining('newest'));
    updatePlugin.mockResolvedValue({ id: 'web', from: '0.9.0', to: '0.10.2', restart: true });
    await updateOne('h', 'web', 'ahpd web', true);
    expect(warn).toHaveBeenLastCalledWith(expect.stringMatching(/0\.9\.0.*0\.10\.2/), expect.objectContaining({ description: expect.stringContaining('restarts'), actions: [expect.objectContaining({ command: 'ahp.restartHost' })] }));
  });

  it('says a refusal in the host\'s words', async () => {
    confirm.mockResolvedValue(true);
    const refusal = new Error('web is configured by its path');
    updatePlugin.mockRejectedValue(refusal);
    expect(await updateOne('h', 'web', 'ahpd web')).toBe(false);
    expect(failed).toHaveBeenCalledWith(expect.any(String), refusal);
  });
});

describe('changeVersion', () => {
  it('sends nothing on a no', async () => {
    confirm.mockResolvedValue(false);
    expect(await changeVersion('h', 'web', 'ahpd web', WEB, '0.10.2', '0.9.0')).toBe(false);
    expect(installPlugin).not.toHaveBeenCalled();
  });

  it('installs <source>@<version> from its list on a yes, naming both versions, and says it', async () => {
    confirm.mockResolvedValue(true);
    installPlugin.mockResolvedValue({ id: 'web', restart: false, ungranted: [] });
    expect(await changeVersion('h', 'web', 'ahpd web', WEB, '0.10.2', '0.9.0')).toBe(true);
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ body: expect.stringMatching(/0\.10\.2.*0\.9\.0/) }));
    expect(installPlugin).toHaveBeenCalledWith('h', '@ahpd/web@0.10.2', WEB.marketplace);
    expect(refresh).toHaveBeenCalled();
    expect(done).toHaveBeenCalledWith(expect.stringMatching(/0\.9\.0.*0\.10\.2/));
  });

  it('goes back down the same way', async () => {
    confirm.mockResolvedValue(true);
    installPlugin.mockResolvedValue({ id: 'web', restart: false, ungranted: [] });
    await changeVersion('h', 'web', 'ahpd web', WEB, '0.9.0', '0.10.2');
    expect(installPlugin).toHaveBeenCalledWith('h', '@ahpd/web@0.9.0', WEB.marketplace);
  });

  it('says a restart, asks for a grant the new version lacks, and says a refusal in the host\'s words', async () => {
    confirm.mockResolvedValue(true);
    installPlugin.mockResolvedValue({ id: 'web', restart: true, ungranted: ['session:create'] });
    await changeVersion('h', 'web', 'ahpd web', WEB, '0.10.2', '0.9.0');
    expect(warn).toHaveBeenCalled();
    expect(grantPlugin).toHaveBeenCalledWith('h', 'web');
    const refusal = new Error('@ahpd/web@0.11.0 needs @ahpd/sdk >=0.17.0');
    installPlugin.mockRejectedValue(refusal);
    expect(await changeVersion('h', 'web', 'ahpd web', WEB, '0.11.0', '0.9.0')).toBe(false);
    expect(failed).toHaveBeenCalledWith(expect.any(String), refusal);
  });
});

describe('the version gates', () => {
  const methods = ['x-ahpd/plugins/update', 'x-ahpd/plugins/install', 'x-ahpd/plugins/available'];
  const offers = { ...NO_OFFERS, methods, methodGrants: { 'x-ahpd/plugins/update': 'plugin:install', 'x-ahpd/plugins/install': 'plugin:install', 'x-ahpd/plugins/available': 'plugin:list' } };
  const npm = { spec: '@ahpd/web', name: 'web', state: 'incompatible' } as PluginRow;
  const path = { spec: { source: './web' }, name: 'web', state: 'ready' } as PluginRow;

  it('needs plugin:install and the method offered', () => {
    expect(mayUpdate(offers, ['plugin:install'], npm)).toBe(true);
    expect(mayUpdate(offers, ['plugin:list'], npm)).toBe(false);
    expect(mayUpdate({ ...offers, methods: [] }, null, npm)).toBe(false);
    expect(mayChangeVersion(offers, ['plugin:install', 'plugin:list'], npm, WEB)).toBe(true);
    expect(mayChangeVersion(offers, ['plugin:list'], npm, WEB)).toBe(false);
  });

  it('offers neither for a plugin named by a path, and says why to a reader who could', () => {
    expect(mayUpdate(offers, null, path)).toBe(false);
    expect(mayChangeVersion(offers, null, path, WEB)).toBe(false);
    expect(versionsByPath(offers, null, path)).toBe(true);
    expect(versionsByPath(offers, ['plugin:list'], path)).toBe(false);
    expect(versionsByPath(offers, null, npm)).toBe(false);
  });

  it('offers no Change version for a github: source or a plugin no list has', () => {
    expect(mayChangeVersion(offers, null, npm, { ...WEB, source: 'github:ahpio/ahpw' })).toBe(false);
    expect(mayChangeVersion(offers, null, npm, undefined)).toBe(false);
    expect(mayUpdate(offers, null, { ...npm, spec: 'github:ahpio/ahpw' })).toBe(true);
  });
});
