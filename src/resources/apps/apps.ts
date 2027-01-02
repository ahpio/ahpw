/**
 * Applications, as `x-ahpd-apps://` serves them: a descriptor names views,
 * resources and operations, and owns none of them. This reads a descriptor
 * from a row and says what of it a client can show on a host: a resource the
 * host does not advertise, or the reader may not read, is unavailable, and
 * the rest of the application still shows.
 */

import type { AdvertisedListChannel, Offers } from '../../bridges/offers.js';
import { mayDo, mayReadChannel, type OwnGrants } from '../../bridges/own-grants.js';
import type { Operation } from '../../bridges/operations-state.js';
import { oneEmoji } from '../one-emoji.js';
import { fullOperationsOf, type PluginListRow } from '../lists/lists.js';

type Bag = Record<string, unknown>;

/** The channel that serves the applications. */
export const APPS_SCHEME = 'x-ahpd-apps';
export const APPS_URI = `${APPS_SCHEME}://`;

export type AppViewType = 'list' | 'detail' | 'form' | 'page';
export type AppPlacement = 'primary' | 'secondary' | 'manage';

export type ResourceRef =
  | { channel: string; query?: string }
  | { row: string }
  | { page: string };

export interface AppView {
  id: string;
  title: string;
  icon?: string;
  when?: string;
  type: AppViewType;
  source: ResourceRef;
  options?: Bag;
}

export interface AppAction {
  id: string;
  label: string;
  icon?: string;
  operation: { channel: string; id: string; input?: Bag };
  on?: string[];
}

export interface AppDescriptor {
  id: string;
  title: string;
  /** One emoji, drawn before `icon`. */
  emoji?: string;
  description?: string;
  icon?: string;
  placement?: AppPlacement;
  requires?: { channels?: string[]; grants?: string[] };
  views: AppView[];
  nav?: string[];
  entry?: string;
  actions?: AppAction[];
}

const bagOf = (value: unknown): Bag | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Bag) : null;

const textOf = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() !== '' ? value : undefined);

const stringsOf = (value: unknown): string[] | undefined =>
  Array.isArray(value) ? value.filter((one): one is string => typeof one === 'string') : undefined;

function refOf(value: unknown): ResourceRef | null {
  const held = bagOf(value);
  if (held === null) return null;
  const channel = textOf(held.channel);
  if (channel !== undefined) return { channel, ...(typeof held.query === 'string' && held.query !== '' ? { query: held.query } : {}) };
  const row = textOf(held.row);
  if (row !== undefined) return { row };
  const page = textOf(held.page);
  return page === undefined ? null : { page };
}

function viewOf(value: unknown): AppView | null {
  const held = bagOf(value);
  const id = textOf(held?.id);
  const type = held?.type;
  const source = refOf(held?.source);
  if (held === null || id === undefined || source === null) return null;
  if (type !== 'list' && type !== 'detail' && type !== 'form' && type !== 'page') return null;
  const options = bagOf(held.options);
  return {
    id,
    title: textOf(held.title) ?? id,
    ...(textOf(held.icon) === undefined ? {} : { icon: textOf(held.icon) as string }),
    ...(textOf(held.when) === undefined ? {} : { when: textOf(held.when) as string }),
    type,
    source,
    ...(options === null ? {} : { options }),
  };
}

function actionOf(value: unknown): AppAction | null {
  const held = bagOf(value);
  const id = textOf(held?.id);
  const operation = bagOf(held?.operation);
  const channel = textOf(operation?.channel);
  const operationId = textOf(operation?.id);
  if (held === null || id === undefined || operation === null || channel === undefined || operationId === undefined) return null;
  const input = bagOf(operation.input);
  const on = stringsOf(held.on);
  return {
    id,
    label: textOf(held.label) ?? id,
    ...(textOf(held.icon) === undefined ? {} : { icon: textOf(held.icon) as string }),
    operation: { channel, id: operationId, ...(input === null ? {} : { input }) },
    ...(on === undefined ? {} : { on }),
  };
}

/**
 * The descriptor an `x-ahpd-apps://` row holds, or null when the row holds
 * none this client can read. A view or an action that is malformed is left
 * out, and does not lose the application.
 */
export function descriptorOf(row: PluginListRow): AppDescriptor | null {
  const held = bagOf(row.record.descriptor);
  if (held === null) return null;
  const id = textOf(held.id) ?? row.id;
  const views = (Array.isArray(held.views) ? held.views : []).map(viewOf).filter((one): one is AppView => one !== null);
  const actions = (Array.isArray(held.actions) ? held.actions : []).map(actionOf).filter((one): one is AppAction => one !== null);
  const placement = held.placement === 'primary' || held.placement === 'secondary' || held.placement === 'manage' ? held.placement : undefined;
  const requires = bagOf(held.requires);
  const channels = stringsOf(requires?.channels);
  const grants = stringsOf(requires?.grants);
  const nav = stringsOf(held.nav);
  return {
    id,
    title: textOf(held.title) ?? id,
    ...(textOf(held.description) === undefined ? {} : { description: textOf(held.description) as string }),
    ...(textOf(held.icon) === undefined ? {} : { icon: textOf(held.icon) as string }),
    ...(oneEmoji(held.emoji) === undefined ? {} : { emoji: oneEmoji(held.emoji) as string }),
    ...(placement === undefined ? {} : { placement }),
    ...(channels === undefined && grants === undefined ? {} : { requires: { ...(channels === undefined ? {} : { channels }), ...(grants === undefined ? {} : { grants }) } }),
    views,
    ...(nav === undefined ? {} : { nav }),
    ...(textOf(held.entry) === undefined ? {} : { entry: textOf(held.entry) as string }),
    ...(actions.length === 0 ? {} : { actions }),
  };
}

/** The views in the order `nav` names them, or all of them in order when it names none; an id that names no view is skipped. */
export function navViews(app: AppDescriptor): AppView[] {
  if (app.nav === undefined) return app.views;
  const byId = new Map(app.views.map((one) => [one.id, one]));
  const seen = new Set<string>();
  const ordered: AppView[] = [];
  for (const id of app.nav) {
    const view = byId.get(id);
    if (view === undefined || seen.has(id)) continue;
    seen.add(id);
    ordered.push(view);
  }
  return ordered;
}

/** The view the application opens first: `entry`, else the first in `nav` order. */
export function entryView(app: AppDescriptor): AppView | undefined {
  const views = navViews(app);
  return views.find((one) => one.id === app.entry) ?? views[0];
}

/** A channel URI as its scheme and its query (with its `?`): `x-ahpd-col-todos://?done=false` is `x-ahpd-col-todos` and `?done=false`. The `query` of the source is added when the URI has none. */
export function splitChannel(channel: string, query?: string): { scheme: string; query: string } {
  const at = channel.indexOf('://');
  const scheme = at < 0 ? channel : channel.slice(0, at);
  const rest = at < 0 ? '' : channel.slice(at + 3);
  const fromUri = rest.startsWith('?') ? rest : rest.includes('?') ? rest.slice(rest.indexOf('?')) : '';
  const given = query === undefined || query === '' ? '' : query.startsWith('?') ? query : `?${query}`;
  return { scheme, query: fromUri === '' ? given : fromUri };
}

/** The scheme and the id a row URI such as `x-ahpd-col-todos-tasks://42` names. */
export function splitRow(row: string): { scheme: string; id: string } | null {
  const at = row.indexOf('://');
  if (at <= 0 || at + 3 >= row.length) return null;
  return { scheme: row.slice(0, at), id: decodeURIComponent(row.slice(at + 3)) };
}

/** The advertised list a scheme or a list's own name names, with its scheme. */
export function listNamed(offers: Offers | undefined, name: string): { scheme: string; list: AdvertisedListChannel } | undefined {
  const lists = offers?.listChannels ?? {};
  const direct = lists[name];
  if (direct !== undefined) return { scheme: name, list: direct };
  const found = Object.entries(lists).find(([, one]) => one.name === name);
  return found === undefined ? undefined : { scheme: found[0], list: found[1] };
}

export type Availability = 'ok' | 'not-advertised' | 'forbidden' | 'unmet' | 'unsupported';

/** What a client says of an unavailable view. */
export const UNAVAILABLE_WORDS: Readonly<Record<Exclude<Availability, 'ok'>, string>> = {
  'not-advertised': 'This host does not serve the resource this view shows.',
  forbidden: 'You may not read the resource this view shows.',
  unmet: 'This application needs a channel or a grant this host does not give you.',
  unsupported: 'Served pages are not supported yet.',
};

/** Whether the application's `requires` are met on a host: each channel advertised and each grant held. A soft check: nothing is refused. */
export function requirementsMet(app: AppDescriptor, offers: Offers | undefined, grants: OwnGrants): boolean {
  const channels = app.requires?.channels ?? [];
  const wanted = app.requires?.grants ?? [];
  if (channels.length > 0 && offers === undefined) return false;
  const served = (scheme: string): boolean => offers?.channels.includes(splitChannel(scheme).scheme) === true;
  return channels.every(served) && wanted.every((one) => mayDo(grants, one));
}

/**
 * Whether one view can be shown on a host. A list or form view needs its
 * channel advertised and readable; a detail view needs its row's channel; a
 * page view is not supported yet.
 */
export function viewAvailability(app: AppDescriptor, view: AppView, offers: Offers | undefined, grants: OwnGrants): Availability {
  if (view.type === 'page' || 'page' in view.source) return 'unsupported';
  if (!requirementsMet(app, offers, grants)) return 'unmet';
  if (offers === undefined) return 'not-advertised';
  const source = view.source;
  let scheme: string | undefined;
  if ('channel' in source) scheme = splitChannel(source.channel, source.query).scheme;
  else if ('row' in source) scheme = splitRow(source.row)?.scheme;
  if (scheme === undefined) return 'not-advertised';
  const named = listNamed(offers, scheme);
  const resolved = named?.scheme ?? scheme;
  if (!offers.channels.includes(resolved) && named === undefined) return 'not-advertised';
  return mayReadChannel(offers, grants, resolved) ? 'ok' : 'forbidden';
}

/** Whether every view of an application is unavailable, so its entry is drawn greyed; an application with no view is not. */
export function allUnavailable(app: AppDescriptor, offers: Offers | undefined, grants: OwnGrants): boolean {
  const views = navViews(app);
  return views.length > 0 && views.every((one) => viewAvailability(app, one, offers, grants) !== 'ok');
}

/** The actions that appear on a view: those naming it in `on`, or naming none. */
export function actionsOn(app: AppDescriptor, viewIds: readonly string[]): AppAction[] {
  return (app.actions ?? []).filter((one) => one.on === undefined || one.on.some((id) => viewIds.includes(id)));
}

/**
 * The operation an action names, as the host advertises it on the action's channel, with the channel and the
 * scheme it runs on; undefined when the channel or the operation is not offered, or the operation runs on a
 * record, which an action has no target for.
 */
export function actionOperation(action: AppAction, offers: Offers | undefined): { operation: Operation; channel: string } | undefined {
  const { scheme } = splitChannel(action.operation.channel);
  const named = listNamed(offers, scheme);
  if (named === undefined) return undefined;
  const operation = fullOperationsOf(named.list, undefined).find((one) => one.id === action.operation.id && one.scopes.includes('list'));
  return operation === undefined ? undefined : { operation, channel: `${named.scheme}://` };
}

/**
 * The operation a `form` view runs: the one its `options.operation` names, else the first list operation of its
 * channel, which is a kind's `create`.
 */
export function formOperation(view: AppView, offers: Offers | undefined): { operation: Operation; channel: string } | undefined {
  if (!('channel' in view.source)) return undefined;
  const { scheme } = splitChannel(view.source.channel, view.source.query);
  const named = listNamed(offers, scheme);
  if (named === undefined) return undefined;
  const wanted = typeof view.options?.operation === 'string' ? view.options.operation : undefined;
  const all = fullOperationsOf(named.list, undefined).filter((one) => one.scopes.includes('list'));
  const operation = wanted === undefined ? all[0] : all.find((one) => one.id === wanted);
  return operation === undefined ? undefined : { operation, channel: `${named.scheme}://` };
}

/** What makes two descriptors, with what they may show, need a new mount. */
export const signatureOf = (app: AppDescriptor, extra: string): string => `${JSON.stringify(app)}\u0000${extra}`;
