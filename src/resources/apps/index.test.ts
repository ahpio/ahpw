import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import type { Scena } from '@softov/scena/types';

const { follows, unfollows } = vi.hoisted(() => ({ follows: [] as string[], unfollows: [] as string[] }));

vi.mock('../../bridges/data.js', async (original) => ({
  ...(await original<typeof import('../../bridges/data.js')>()),
  hostBridge: (host: string) => ({
    follow: (uri: string) => {
      follows.push(`${host}${uri}`);
      return () => unfollows.push(`${host}${uri}`);
    },
    refresh: vi.fn(),
  }),
}));

import { ahpPaths, channelPath, windowHost } from '../../bridges/data.js';
import { offersOf } from '../../bridges/offers.js';
import { registerPluginLists } from '../lists/index.js';
import { APPS_URI } from './apps.js';
import { appSectionOf, appViewKey, registerApplications } from './index.js';

const HOST = windowHost();
const TASKS = 'x-ahpd-col-todos-tasks';

const advertised = (scheme: string, placement?: string): Record<string, unknown> => ({
  scheme,
  title: scheme,
  ...(placement === undefined ? {} : { display: { placement } }),
  kinds: { item: { title: 'Item', schema: {}, operations: [] } },
});

const appRow = (id: string, descriptor: Record<string, unknown>): Record<string, unknown> => ({ id, kind: 'application', record: { id, descriptor: { version: 1, id, title: id, ...descriptor } } });

let scena: Scena;
let mounts: { surface: string; key: string; resource: Record<string, unknown>; when?: string }[];
let commands: string[];
let disposals: string[];

/** The store tells its subscribers in a later turn. */
const settle = (): Promise<void> => new Promise((done) => setTimeout(done, 0));

const offer = (channels: Record<string, unknown>[]): void => {
  scena.store.set(ahpPaths(HOST).offers, offersOf({ 'ahpd.channels': [advertised('x-ahpd-apps', 'manage'), ...channels] }));
};
const rows = (records: Record<string, unknown>[]): void => {
  scena.store.set(channelPath(HOST, APPS_URI), { records });
};

beforeEach(() => {
  follows.length = 0;
  unfollows.length = 0;
  mounts = [];
  commands = [];
  disposals = [];
  scena = createScena();
  const mount = scena.surfaces.mount.bind(scena.surfaces);
  vi.spyOn(scena.surfaces, 'mount').mockImplementation((declaration) => {
    const entry = declaration as unknown as (typeof mounts)[number];
    mounts.push(entry);
    const one = mount(declaration);
    return { dispose: () => { disposals.push(entry.key); one.dispose(); } };
  });
  const register = scena.commands.register.bind(scena.commands);
  vi.spyOn(scena.commands, 'register').mockImplementation((command) => {
    commands.push(command.id);
    return register(command);
  });
});

afterEach(() => vi.restoreAllMocks());

const TODOS = {
  title: 'Todos',
  views: [
    { id: 'open', title: 'Open', type: 'list', source: { channel: `${TASKS}://`, query: '?done=false' } },
    { id: 'all', title: 'All', type: 'list', source: { channel: `${TASKS}://` } },
    { id: 'gone', title: 'Gone', type: 'list', source: { channel: 'x-ahpd-col-gone://' } },
    { id: 'page', title: 'Page', type: 'page', source: { page: 'ui://todos/home' } },
  ],
  nav: ['all', 'open', 'gone', 'page'],
  entry: 'open',
};

describe('registerApplications', () => {
  it('mounts one activity-bar item and a pane for each list view in nav order, under stable keys', () => {
    offer([advertised(TASKS, 'hidden')]);
    rows([appRow('todos', TODOS)]);
    const disposable = registerApplications(scena);
    expect(follows).toEqual([`${HOST}${APPS_URI}`]);
    const item = mounts.filter((one) => one.surface === 'activitybar');
    expect(item.map((one) => one.key)).toEqual([`app:${HOST}:todos:nav`]);
    expect(item[0]?.resource).toMatchObject({ component: 'ActivityBarItem', label: 'Todos', section: appSectionOf(HOST, 'todos') });
    expect(item[0]?.resource['style']).toBeUndefined();
    const panes = mounts.filter((one) => one.surface === appSectionOf(HOST, 'todos'));
    expect(panes.map((one) => one.key)).toEqual([
      appViewKey(HOST, 'todos', 'all'),
      appViewKey(HOST, 'todos', 'open'),
      appViewKey(HOST, 'todos', 'gone'),
      // The page view, which is not a list, is reached from a pane of its own.
      appViewKey(HOST, 'todos', '~views'),
    ]);
    expect(panes[0]?.resource).toMatchObject({ component: 'AppListView', host: HOST, app: 'todos', view: 'all' });
    expect(panes[3]?.resource).toMatchObject({ component: 'AppHome' });
    expect(appViewKey(HOST, 'todos', 'open')).toBe(`app:${HOST}:todos:open`);
    disposable.dispose();
  });

  it('registers no command of its own for an application that is not in Manage, and no handler for its actions', () => {
    offer([advertised(TASKS, 'hidden')]);
    rows([appRow('todos', { ...TODOS, actions: [{ id: 'clear', label: 'Clear', operation: { channel: `${TASKS}://`, id: 'clear' } }] })]);
    registerApplications(scena);
    expect(commands.filter((id) => id.includes('clear'))).toEqual([]);
    expect(commands).toContain('ahp.openAppView');
    expect(commands.filter((id) => id.startsWith('ahp.manage.app.'))).toEqual([]);
  });

  it('mounts a Manage command in place of the bar item for placement manage', () => {
    offer([advertised(TASKS)]);
    rows([appRow('todos', { ...TODOS, placement: 'manage' })]);
    registerApplications(scena);
    expect(mounts.filter((one) => one.surface === 'activitybar')).toEqual([]);
    expect(commands).toContain(`ahp.manage.app.${HOST}.todos`);
  });

  it('opens the entry view from the bar item when it is not a list', () => {
    offer([advertised(TASKS)]);
    rows([appRow('todos', { ...TODOS, entry: 'page' })]);
    registerApplications(scena);
    const item = mounts.find((one) => one.surface === 'activitybar');
    expect(item?.resource).toMatchObject({ command: 'ahp.openAppView', args: { toggle: true, host: HOST, app: 'todos', view: 'page' } });
  });

  it('shows an application whose views are all unavailable, greyed', () => {
    offer([]);
    rows([appRow('todos', { title: 'Todos', views: [TODOS.views[0]] })]);
    registerApplications(scena);
    const item = mounts.find((one) => one.surface === 'activitybar');
    expect(item).toBeDefined();
    expect(item?.resource['style']).toMatchObject({ opacity: expect.any(Number) });
  });

  it('shows an application with no view, with one pane', () => {
    offer([]);
    rows([appRow('empty', { views: [] })]);
    registerApplications(scena);
    expect(mounts.filter((one) => one.surface === appSectionOf(HOST, 'empty')).map((one) => one.resource['component'])).toEqual(['AppHome']);
  });

  it('passes a view\'s when clause to its pane', () => {
    offer([advertised(TASKS)]);
    rows([appRow('todos', { title: 'T', views: [{ ...TODOS.views[1], when: '$/x == true' }] })]);
    registerApplications(scena);
    expect(mounts.find((one) => one.key === appViewKey(HOST, 'todos', 'all'))?.when).toBe('$/x == true');
  });

  it('reconciles rows as they are added, changed and removed, disposing what it mounted', async () => {
    offer([advertised(TASKS)]);
    rows([]);
    registerApplications(scena);
    expect(mounts).toEqual([]);

    rows([appRow('todos', TODOS)]);
    await settle();
    const first = mounts.length;
    expect(first).toBeGreaterThan(0);

    // The same row again mounts nothing new.
    rows([appRow('todos', TODOS)]);
    await settle();
    expect(mounts.length).toBe(first);

    rows([appRow('todos', { ...TODOS, title: 'Tasks' })]);
    await settle();
    expect(disposals).toContain(`app:${HOST}:todos:nav`);
    expect(mounts.filter((one) => one.surface === 'activitybar').at(-1)?.resource).toMatchObject({ label: 'Tasks' });

    disposals.length = 0;
    rows([]);
    await settle();
    expect(disposals).toEqual(expect.arrayContaining([`app:${HOST}:todos:nav`, appViewKey(HOST, 'todos', 'all')]));
  });

  it('follows the apps channel only while the host serves it, and drops the applications when it stops', async () => {
    offer([advertised(TASKS)]);
    rows([appRow('todos', TODOS)]);
    registerApplications(scena);
    expect(follows).toHaveLength(1);
    scena.store.set(ahpPaths(HOST).offers, offersOf({ 'ahpd.channels': [] }));
    await settle();
    expect(unfollows).toEqual([`${HOST}${APPS_URI}`]);
    expect(disposals).toContain(`app:${HOST}:todos:nav`);
  });

  it('greys an application when the host stops advertising what its views show', async () => {
    offer([advertised(TASKS)]);
    rows([appRow('todos', { title: 'T', views: [TODOS.views[1]] })]);
    registerApplications(scena);
    expect(mounts.find((one) => one.surface === 'activitybar')?.resource['style']).toBeUndefined();
    offer([]);
    await settle();
    expect(mounts.filter((one) => one.surface === 'activitybar').at(-1)?.resource['style']).toBeDefined();
  });

  it('disposes every mount and stops following when disposed', () => {
    offer([advertised(TASKS)]);
    rows([appRow('todos', TODOS)]);
    registerApplications(scena).dispose();
    expect(disposals).toContain(`app:${HOST}:todos:nav`);
    expect(unfollows).toEqual([`${HOST}${APPS_URI}`]);
  });
});

describe('registerPluginLists and hidden lists', () => {
  it('mounts no item or explorer for a hidden list, and does for the others', () => {
    offer([advertised(TASKS, 'hidden'), advertised('x-ahpd-col-todos-notes', 'primary')]);
    registerPluginLists(scena);
    const keys = mounts.map((one) => one.key);
    expect(keys).toContain('list:x-ahpd-col-todos-notes:nav');
    expect(keys).toContain('list:x-ahpd-col-todos-notes:explorer');
    expect(keys.filter((key) => key.includes(TASKS))).toEqual([]);
    expect(commands.filter((id) => id.includes(TASKS))).toEqual([]);
  });

  it('removes a list that becomes hidden, and mounts one that stops being hidden', async () => {
    offer([advertised(TASKS)]);
    registerPluginLists(scena);
    expect(mounts.map((one) => one.key)).toContain(`list:${TASKS}:nav`);
    offer([advertised(TASKS, 'hidden')]);
    await settle();
    expect(disposals).toEqual(expect.arrayContaining([`list:${TASKS}:nav`, `list:${TASKS}:explorer`]));
  });
});
