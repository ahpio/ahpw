// @vitest-environment jsdom
import { act, createElement, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import type { Scena } from '@softov/scena/types';

const { follows } = vi.hoisted(() => ({ follows: [] as string[] }));

vi.mock('../../bridges/data.js', async (original) => ({
  ...(await original<typeof import('../../bridges/data.js')>()),
  hostBridge: (host: string) => ({
    follow: (uri: string) => {
      follows.push(`${host}${uri}`);
      return () => undefined;
    },
    refresh: vi.fn(),
  }),
}));

import { ahpPaths, channelPath, windowHost } from '../../bridges/data.js';
import { offersOf } from '../../bridges/offers.js';
import { APPS_URI } from './apps.js';
import AppListView from './ListView.js';

const HOST = windowHost();
const TASKS = 'x-ahpd-col-todos-tasks';

const OFFERS = offersOf({
  'ahpd.channels': [{
    scheme: TASKS,
    title: 'Tasks',
    display: { placement: 'hidden', title: 'title' },
    kinds: { task: { title: 'Task', schema: { properties: { title: { type: 'string' } } }, operations: [{ id: 'task/create', label: 'New task', scopes: ['list'], input: { type: 'object' } }] } },
  }, { scheme: 'x-ahpd-apps', title: 'Apps', kinds: {} }],
});

const app = (channel: string, query?: string): unknown => ({
  id: 'todos',
  kind: 'application',
  record: { id: 'todos', descriptor: { id: 'todos', title: 'Todos', views: [{ id: 'open', title: 'Open', type: 'list', source: { channel, ...(query === undefined ? {} : { query }) } }] } },
});

// The explorer loads lazily, and takes a while the first time.
beforeAll(async () => { await import('../lists/Explorer.js'); }, 60_000);

let root: Root | undefined;
let scena: Scena;
beforeEach(() => {
  follows.length = 0;
  scena = createScena();
});
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

/** Draws the element, and waits for the lazy explorer. */
async function draw(element: ReactElement): Promise<void> {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root!.render(createElement(ScenaProvider, { scena, children: element }));
    // The explorer is loaded lazily, which takes a moment the first time.
    for (let at = 0; at < 60 && follows.length < 2 && !/serve the resource|may not read|no longer|Buy milk/.test(document.body.textContent ?? ""); at += 1) await new Promise((done) => setTimeout(done, 50));
    await new Promise((done) => setTimeout(done, 100));
  });
}

const view = (): ReactElement => createElement(AppListView, { host: HOST, app: 'todos', view: 'open' });

describe('a list view', () => {
  it('follows the view\'s channel with its query on the application\'s host and lists its rows', async () => {
    scena.store.set(ahpPaths(HOST).offers, OFFERS);
    scena.store.set(channelPath(HOST, APPS_URI), { records: [app(`${TASKS}://`, '?done=false')] });
    scena.store.set(channelPath(HOST, `${TASKS}://?done=false`), { records: [{ id: '1', record: { title: 'Buy milk' } }, { id: '2', record: { title: 'Call mum' } }] });
    await draw(view());
    expect(follows).toContain(`${HOST}${TASKS}://?done=false`);
    expect(follows).not.toContain(`${HOST}${TASKS}://`);
    expect(document.body.textContent).toContain('Buy milk');
    expect(document.body.textContent).toContain('Call mum');
    // The list's own operations are offered on the view.
    expect(document.body.textContent).toContain('New Tasks');
  });

  it('takes the query from the channel URI too', async () => {
    scena.store.set(ahpPaths(HOST).offers, OFFERS);
    scena.store.set(channelPath(HOST, APPS_URI), { records: [app(`${TASKS}://?done=true`)] });
    await draw(view());
    expect(follows).toContain(`${HOST}${TASKS}://?done=true`);
  });

  it('says so, and follows nothing, when the host does not advertise the channel', async () => {
    scena.store.set(ahpPaths(HOST).offers, OFFERS);
    scena.store.set(channelPath(HOST, APPS_URI), { records: [app('x-ahpd-col-gone://')] });
    await draw(view());
    expect(document.body.textContent).toContain('does not serve the resource');
    expect(follows.filter((one) => one.includes('col-gone'))).toEqual([]);
  });

  it('says so, and follows nothing, when the reader may not read the channel', async () => {
    scena.store.set(ahpPaths(HOST).offers, { ...OFFERS, principal: 'user:bob', channelGrants: { [TASKS]: 'tasks:read' } });
    scena.store.set(ahpPaths(HOST).me, { grants: ['other:read'] });
    scena.store.set(channelPath(HOST, APPS_URI), { records: [app(`${TASKS}://`)] });
    await draw(view());
    expect(document.body.textContent).toContain('may not read');
    expect(follows.filter((one) => one.includes(TASKS))).toEqual([]);
  });

  it('says the view is gone when the application no longer holds it', async () => {
    scena.store.set(ahpPaths(HOST).offers, OFFERS);
    scena.store.set(channelPath(HOST, APPS_URI), { records: [] });
    await draw(view());
    expect(document.body.textContent).toContain('no longer part of the application');
  });
});
