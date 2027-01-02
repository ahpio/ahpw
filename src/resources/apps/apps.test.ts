import { describe, expect, it } from 'vitest';
import { NO_OFFERS, offersOf, type Offers } from '../../bridges/offers.js';
import type { PluginListRow } from '../lists/lists.js';
import {
  actionOperation, actionsOn, allUnavailable, descriptorOf, entryView, formOperation, listNamed, navViews,
  splitChannel, splitRow, viewAvailability, type AppDescriptor,
} from './apps.js';

const row = (descriptor: unknown, id = 'todos'): PluginListRow => ({ id, kind: 'application', record: { id, descriptor } });

const TASKS = 'x-ahpd-col-todos-tasks';
const list = (scheme: string, name: string, extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  scheme,
  name,
  title: name,
  kinds: { item: { title: 'Item', schema: {}, operations: [{ id: 'item/create', label: 'New', scopes: ['list'], input: { type: 'object' } }, { id: 'item/remove', scopes: ['item'] }] } },
  operations: [{ id: 'clear', label: 'Clear', scopes: ['list'] }],
  ...extra,
});
const OFFERS: Offers = offersOf({
  'ahpd.channels': [
    list(TASKS, 'col-todos-tasks'),
    list('x-ahpd-col-todos-notes', 'col-todos-notes', { grant: 'notes:read' }),
    { scheme: 'x-ahpd-plain', title: 'Plain' },
  ],
});
const GRANTED: Offers = { ...OFFERS, channelGrants: { 'x-ahpd-col-todos-notes': 'notes:read' } };

const APP: AppDescriptor = {
  id: 'todos',
  title: 'Todos',
  views: [
    { id: 'open', title: 'Open', type: 'list', source: { channel: `${TASKS}://`, query: '?done=false' } },
    { id: 'all', title: 'All', type: 'list', source: { channel: `${TASKS}://` } },
    { id: 'one', title: 'One', type: 'detail', source: { row: `${TASKS}://7` } },
    { id: 'new', title: 'New', type: 'form', source: { channel: `${TASKS}://` } },
    { id: 'home', title: 'Home', type: 'page', source: { page: 'ui://todos/home' } },
  ],
};

describe('descriptorOf', () => {
  it('reads the descriptor a row holds', () => {
    const read = descriptorOf(row({
      version: 1,
      id: 'todos',
      title: 'Todos',
      placement: 'primary',
      views: [{ id: 'open', title: 'Open', type: 'list', source: { channel: `${TASKS}://`, query: '?done=false' } }],
      nav: ['open'],
      entry: 'open',
      actions: [{ id: 'clear', label: 'Clear', operation: { channel: `${TASKS}://`, id: 'clear' }, on: ['open'] }],
    }));
    expect(read).toMatchObject({ id: 'todos', title: 'Todos', placement: 'primary', nav: ['open'], entry: 'open' });
    expect(read?.views[0]?.source).toEqual({ channel: `${TASKS}://`, query: '?done=false' });
    expect(read?.actions?.[0]).toEqual({ id: 'clear', label: 'Clear', operation: { channel: `${TASKS}://`, id: 'clear' }, on: ['open'] });
  });

  it('is null for a row with no descriptor, and leaves out a view or an action it cannot read', () => {
    expect(descriptorOf({ id: 'x', record: {} })).toBeNull();
    const read = descriptorOf(row({
      id: 'todos',
      title: 'Todos',
      views: [{ id: 'bad', type: 'dashboard', source: { channel: 'x://' } }, { id: 'nosource', type: 'list' }, { id: 'ok', type: 'list', source: { channel: 'x-a://' } }],
      actions: [{ id: 'noop' }],
    }));
    expect(read?.views.map((one) => one.id)).toEqual(['ok']);
    expect(read?.actions).toBeUndefined();
  });

  it('falls back on the row id and the id as the title', () => {
    expect(descriptorOf(row({ views: [] }, 'mine'))).toMatchObject({ id: 'mine', title: 'mine', views: [] });
  });
});

describe('nav and entry', () => {
  it('shows the views in order when nav names none', () => {
    expect(navViews(APP).map((one) => one.id)).toEqual(['open', 'all', 'one', 'new', 'home']);
    expect(entryView(APP)?.id).toBe('open');
  });

  it('follows nav, skipping ids that name no view and repeats, and opens entry first', () => {
    const app = { ...APP, nav: ['all', 'ghost', 'open', 'all'], entry: 'open' };
    expect(navViews(app).map((one) => one.id)).toEqual(['all', 'open']);
    expect(entryView(app)?.id).toBe('open');
    expect(entryView({ ...app, entry: 'missing' })?.id).toBe('all');
    expect(entryView({ ...APP, views: [] })).toBeUndefined();
  });
});

describe('splitChannel and splitRow', () => {
  it('takes the scheme, and the query from the uri or the source', () => {
    expect(splitChannel('x-ahpd-col-todos://')).toEqual({ scheme: 'x-ahpd-col-todos', query: '' });
    expect(splitChannel('x-ahpd-col-todos://?done=false')).toEqual({ scheme: 'x-ahpd-col-todos', query: '?done=false' });
    expect(splitChannel('x-ahpd-col-todos://', '?done=false').query).toBe('?done=false');
    expect(splitChannel('x-ahpd-col-todos://', 'done=false').query).toBe('?done=false');
    expect(splitChannel('x-ahpd-col-todos://?a=1', '?b=2').query).toBe('?a=1');
  });

  it('takes the scheme and the id of a row', () => {
    expect(splitRow('x-ahpd-col-todos-tasks://42')).toEqual({ scheme: 'x-ahpd-col-todos-tasks', id: '42' });
    expect(splitRow('x-ahpd-col-todos-tasks://')).toBeNull();
    expect(splitRow('nothing')).toBeNull();
  });
});

describe('viewAvailability', () => {
  const view = (id: string): AppDescriptor['views'][number] => APP.views.find((one) => one.id === id)!;

  it('is ok for a list, a detail and a form on a channel the host advertises', () => {
    for (const id of ['open', 'one', 'new']) expect(viewAvailability(APP, view(id), OFFERS, null)).toBe('ok');
  });

  it('is not-advertised for a channel the host does not serve, and with no offers', () => {
    const other = { ...view('open'), source: { channel: 'x-ahpd-col-gone://' } };
    expect(viewAvailability(APP, other, OFFERS, null)).toBe('not-advertised');
    expect(viewAvailability(APP, view('open'), undefined, null)).toBe('not-advertised');
  });

  it('is forbidden for a channel whose grant the reader does not hold', () => {
    const notes = { ...view('open'), source: { channel: 'x-ahpd-col-todos-notes://' } };
    expect(viewAvailability(APP, notes, GRANTED, ['tasks:read'])).toBe('forbidden');
    expect(viewAvailability(APP, notes, GRANTED, ['notes:read'])).toBe('ok');
    expect(viewAvailability(APP, notes, GRANTED, null)).toBe('ok');
  });

  it('is unsupported for a served page, and unmet when a requirement is not', () => {
    expect(viewAvailability(APP, view('home'), OFFERS, null)).toBe('unsupported');
    const needy = { ...APP, requires: { channels: ['x-ahpd-col-gone://'] } };
    expect(viewAvailability(needy, view('open'), OFFERS, null)).toBe('unmet');
    const grants = { ...APP, requires: { grants: ['x:y'] } };
    expect(viewAvailability(grants, view('open'), OFFERS, ['a:b'])).toBe('unmet');
    expect(viewAvailability(grants, view('open'), OFFERS, ['x:y'])).toBe('ok');
  });

  it('never throws on an odd source', () => {
    const odd = { id: 'x', title: 'X', type: 'detail' as const, source: { row: 'nonsense' } };
    expect(viewAvailability(APP, odd, OFFERS, null)).toBe('not-advertised');
  });
});

describe('allUnavailable', () => {
  it('is true only when every view is unavailable, and false with none', () => {
    expect(allUnavailable(APP, NO_OFFERS, null)).toBe(true);
    expect(allUnavailable(APP, OFFERS, null)).toBe(false);
    expect(allUnavailable({ ...APP, views: [] }, NO_OFFERS, null)).toBe(false);
  });
});

describe('actions', () => {
  const app: AppDescriptor = {
    ...APP,
    actions: [
      { id: 'everywhere', label: 'Everywhere', operation: { channel: `${TASKS}://`, id: 'clear' } },
      { id: 'open-only', label: 'Open only', operation: { channel: `${TASKS}://`, id: 'clear' }, on: ['open'] },
    ],
  };

  it('appear on the views they name, or all when they name none', () => {
    expect(actionsOn(app, ['open']).map((one) => one.id)).toEqual(['everywhere', 'open-only']);
    expect(actionsOn(app, ['all']).map((one) => one.id)).toEqual(['everywhere']);
  });

  it('find the list operation the host advertises, and nothing for one it does not offer or that runs on a row', () => {
    const found = actionOperation(app.actions![0]!, OFFERS);
    expect(found?.operation.id).toBe('clear');
    expect(found?.channel).toBe(`${TASKS}://`);
    expect(actionOperation({ ...app.actions![0]!, operation: { channel: `${TASKS}://`, id: 'nope' } }, OFFERS)).toBeUndefined();
    expect(actionOperation({ ...app.actions![0]!, operation: { channel: `${TASKS}://`, id: 'item/remove' } }, OFFERS)).toBeUndefined();
    expect(actionOperation({ ...app.actions![0]!, operation: { channel: 'x-ahpd-gone://', id: 'clear' } }, OFFERS)).toBeUndefined();
  });
});

describe('formOperation', () => {
  const form = APP.views.find((one) => one.id === 'new')!;

  it('runs the operation options name, else the first list operation', () => {
    expect(formOperation(form, OFFERS)?.operation.id).toBe('item/create');
    expect(formOperation({ ...form, options: { operation: 'clear' } }, OFFERS)?.operation.id).toBe('clear');
    expect(formOperation({ ...form, options: { operation: 'gone' } }, OFFERS)).toBeUndefined();
    expect(formOperation({ ...form, source: { row: `${TASKS}://1` } }, OFFERS)).toBeUndefined();
    expect(formOperation(form, NO_OFFERS)).toBeUndefined();
  });
});

describe('listNamed', () => {
  it('finds a list by its scheme or by its name', () => {
    expect(listNamed(OFFERS, TASKS)?.scheme).toBe(TASKS);
    expect(listNamed(OFFERS, 'col-todos-tasks')?.scheme).toBe(TASKS);
    expect(listNamed(OFFERS, 'unknown')).toBeUndefined();
  });
});
