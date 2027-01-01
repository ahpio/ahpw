/**
 * Generic data model and reducer for any plugin list declared with `registerList` / `registerKind`.
 *
 * A list channel (`x-ahpd-<name>://`) emits `ServedRow` records (`{ id, kind, owner?, record, operations, operation? }`)
 * and `<scheme>/added`, `/changed`, `/removed`, `/operations` actions.
 */

import type { BindingPath } from '@softov/scena/types';
import type { AdvertisedListChannel, ListDisplayHint } from '../../bridges/offers.js';
import type { Operation, OperationStatus } from '../../bridges/operations-state.js';
import { EMOJIcon } from '../emojis.js';
import { oneEmoji } from '../one-emoji.js';

type Bag = Record<string, unknown>;

/** Channels that already have a dedicated built-in explorer in ahpw. */
export const BUILT_IN_LIST_SCHEMES: ReadonlySet<string> = new Set([
  'x-ahpd-tunnels',
  'x-ahpd-bots',
  'x-ahpd-computers',
  'x-ahpd-agents',
  'x-ahpd-connectors',
  'x-ahpd-plugins',
  'x-ahpd-policies',
  'x-ahpd-users',
  'x-ahpd-teams',
  'x-ahpd-projects',
  'x-ahpd-roles',
  'x-ahpd-clients',
  'x-ahpd-conversations',
]);

/** One row as served by `listChannel` in `@ahpd/sdk`. */
export interface PluginListRow {
  id: string;
  kind?: string;
  owner?: string;
  instance?: string;
  record: Bag;
  operations?: string[];
  operation?: { id: string; status: OperationStatus; error?: string };
}

export interface PluginListState {
  records: PluginListRow[];
  operations?: { id: string; status: OperationStatus; error?: string }[];
}

/** Whether a list gets an activity-bar item or a Manage command of its own: a `hidden` one shows only inside an application. */
export const isMountedByNav = (list: Pick<AdvertisedListChannel, 'display'>): boolean => list.display?.placement !== 'hidden';

export const activeListRecordPath = (scheme: string): BindingPath => `$/ahp/lists/${scheme}/active` as BindingPath;
export const listSectionOf = (scheme: string): string => `ahp:list:${scheme}`;

const rowKeyOf = (row: { id: string; instance?: string }): string =>
  row.instance !== undefined && row.instance !== '' ? `${row.instance}/${row.id}` : row.id;

/** Reducer for any `registerList` channel (`x-ahpd-<name>://`). */
const REDUCERS = new Map<string, (state: PluginListState, action: Bag) => PluginListState>();

export function pluginListReducer(scheme: string): (state: PluginListState, action: Bag) => PluginListState {
  const existing = REDUCERS.get(scheme);
  if (existing !== undefined) return existing;
  const reducer = (state: PluginListState, action: Bag): PluginListState => {
    const type = typeof action.type === 'string' ? action.type : '';
    const records = Array.isArray(state?.records) ? state.records : [];
    if (type === `${scheme}/operations`) {
      return Array.isArray(action.operations)
        ? { ...state, records, operations: action.operations as NonNullable<PluginListState['operations']> }
        : state;
    }
    if (type === `${scheme}/added` || type === `${scheme}/changed`) {
      const id = typeof action.id === 'string' ? action.id : '';
      if (id === '') return state;
      const instance = typeof action.instance === 'string' ? action.instance : undefined;
      const opObj = typeof action.operation === 'object' && action.operation !== null
        ? action.operation as NonNullable<PluginListRow['operation']>
        : undefined;
      const nextRow: PluginListRow = {
        id,
        ...(instance === undefined ? {} : { instance }),
        ...(typeof action.kind === 'string' ? { kind: action.kind } : {}),
        ...(typeof action.owner === 'string' ? { owner: action.owner } : {}),
        record: typeof action.record === 'object' && action.record !== null && !Array.isArray(action.record)
          ? action.record as Bag
          : {},
        ...(Array.isArray(action.operations) ? { operations: action.operations.filter((one): one is string => typeof one === 'string') } : {}),
        ...(opObj === undefined ? {} : { operation: opObj }),
      };
      const key = rowKeyOf(nextRow);
      const idx = records.findIndex((one) => rowKeyOf(one) === key);
      const nextRecords = idx >= 0
        ? records.map((one, i) => (i === idx ? nextRow : one))
        : [...records, nextRow];
      return { ...state, records: nextRecords };
    }
    if (type === `${scheme}/removed`) {
      const id = typeof action.id === 'string' ? action.id : '';
      if (id === '') return state;
      const instance = typeof action.instance === 'string' ? action.instance : undefined;
      const key = rowKeyOf({ id, ...(instance === undefined ? {} : { instance }) });
      const nextRecords = records.filter((one) => rowKeyOf(one) !== key);
      return nextRecords.length === records.length ? state : { ...state, records: nextRecords };
    }
    return state;
  };
  REDUCERS.set(scheme, reducer);
  return reducer;
}

/** Merge advertised kind/list operation schemas with live list operation statuses. */
export function fullOperationsOf(list: AdvertisedListChannel | undefined, state: PluginListState | undefined): Operation[] {
  if (list === undefined) return [];
  const liveById = new Map((state?.operations ?? []).map((one) => [one.id, one]));
  const all: Operation[] = [];
  for (const [kindName, kind] of Object.entries(list.kinds)) {
    for (const op of kind.operations) {
      const live = liveById.get(op.id);
      all.push({
        ...op,
        kind: op.kind || kindName,
        ...(live === undefined ? {} : { status: live.status, ...(live.error === undefined ? {} : { error: live.error }) }),
      });
    }
  }
  for (const op of list.operations) {
    const live = liveById.get(op.id);
    all.push({
      ...op,
      ...(live === undefined ? {} : { status: live.status, ...(live.error === undefined ? {} : { error: live.error }) }),
    });
  }
  return all;
}

/** Operations offered on the list as a whole (such as `<kind>/create`). */
export function listScopeOperations(list: AdvertisedListChannel | undefined, state: PluginListState | undefined): Operation[] {
  return fullOperationsOf(list, state).filter((one) => one.scopes.includes('list'));
}

/** Operations offered on one row, respecting `row.kind` and `row.operations`. */
export function rowScopeOperations(list: AdvertisedListChannel | undefined, state: PluginListState | undefined, row: PluginListRow): Operation[] {
  const offered = row.operations;
  const busyId = row.operation?.status === 'running' ? row.operation.id : undefined;
  return fullOperationsOf(list, state)
    .filter((one) =>
      one.scopes.some((scope) => scope !== 'list')
      && (row.kind === undefined || one.kind === '' || one.kind === row.kind)
      && (offered === undefined || offered.includes(one.id)))
    .map((one) => (one.id === busyId ? { ...one, status: 'running' as const } : one));
}

/** Map a list icon hint string to a monochrome glyph. */
export function iconForList(icon: string | undefined, scheme: string, emoji?: string): string {
  // The host's own emoji comes first; an icon name, then the scheme, are the fallback.
  const own = oneEmoji(emoji);
  if (own !== undefined) return own;
  const key = (icon ?? scheme).toLowerCase();
  if (key.includes('contact')) return EMOJIcon.users;
  if (key.includes('flow')) return EMOJIcon.flows;
  if (key.includes('inbox') || key.includes('message') || key.includes('conversation')) return EMOJIcon.sessions;
  if (key.includes('ticket') || key.includes('issue') || key.includes('task')) return EMOJIcon.records;
  return EMOJIcon.records;
}

/** Format a field value as concise text for a list subtitle or detail cell. */
export function formatFieldValue(value: unknown, fieldSchema?: Bag): string {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'string') {
    const enumLabels = fieldSchema?.enumLabels;
    if (typeof enumLabels === 'object' && enumLabels !== null && !Array.isArray(enumLabels)) {
      const mapped = (enumLabels as Record<string, unknown>)[value];
      if (typeof mapped === 'string' && mapped !== '') return mapped;
    }
    return value;
  }
  if (typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map((one) => (typeof one === 'string' || typeof one === 'number' ? String(one) : JSON.stringify(one))).join(', ');
  return JSON.stringify(value);
}

/** Pick a human-friendly title for a list row using `display.title` or common fallbacks. */
export function titleOfRow(row: PluginListRow, display?: ListDisplayHint): string {
  const candidates = [display?.title, 'title', 'name', 'displayName', 'label'].filter((one): one is string => typeof one === 'string' && one !== '');
  for (const field of candidates) {
    const val = row.record[field];
    if (typeof val === 'string' && val.trim() !== '') return val.trim();
  }
  return row.id;
}

/** Format an ISO timestamp compactly for list rows. */
export function shortTime(iso: unknown): string | undefined {
  if (typeof iso !== 'string' || iso === '') return undefined;
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return undefined;
  const d = new Date(ms);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

/** Build display lines for a list row using `display` hints. */
export function subtitleOfRow(row: PluginListRow, display?: ListDisplayHint, schema?: Bag): string[] {
  const props = typeof schema?.properties === 'object' && schema?.properties !== null
    ? schema.properties as Record<string, Bag>
    : {};
  const lines: string[] = [];
  const topBits: string[] = [];
  if (display?.badge) {
    const val = formatFieldValue(row.record[display.badge], props[display.badge]);
    if (val !== '') topBits.push(val);
  }
  if (display?.subtitle) {
    const val = formatFieldValue(row.record[display.subtitle], props[display.subtitle]);
    if (val !== '') topBits.push(val);
  }
  if (topBits.length > 0) lines.push(topBits.join(' \u{00B7} '));

  const metaBits = (display?.meta ?? [])
    .map((field) => formatFieldValue(row.record[field], props[field]))
    .filter((val) => val !== '');
  if (metaBits.length > 0) lines.push(metaBits.join(' \u{00B7} '));

  if (lines.length === 0 && row.kind !== undefined) {
    lines.push(row.kind);
  }
  return lines;
}
