/**
 * What a host's plugins offer beyond AHP, as the `_meta` of its `initialize`
 * answer names them: methods, channels, and resource providers with their
 * create schema. A host that is not ahpd names none.
 */

import { oneEmoji } from '../resources/one-emoji.js';
import { ahpdKey } from './ahpd-meta.js';
import { grantCatalog, type GrantCatalog } from './grants.js';
import type { Operation } from './operations-state.js';

/** A resource scheme a plugin serves, such as `computer` or `bot`. */
export interface Provider {
  title: string;
  /** Where its resources start, such as `computer://`. */
  root: string;
  /** What a client may do: `list`, `read`, `write`, `delete`, `watch`; older hosts spell them `get` and `put`. */
  operations: string[];
  /** The JSON schema of what a new resource is made from, when the provider takes one. */
  manifest?: Record<string, unknown>;
}

/** What the host says a channel is. */
export interface ChannelWords {
  title: string;
  description?: string;
  icon?: string;
}

/**
 * Where a dynamic plugin list's default navigation shortcut lives. A `hidden`
 * list is served and granted like any other, but a client mounts no item of
 * its own for it: it shows only where an application brings it in.
 */
export type ListPlacement = 'primary' | 'secondary' | 'manage' | 'hidden';

/** Whether a value is a placement a list may name. */
export const isListPlacement = (value: unknown): value is ListPlacement =>
  value === 'primary' || value === 'secondary' || value === 'manage' || value === 'hidden';

/** Display hints advertised by a `registerList` channel. */
export interface ListDisplayHint {
  layout?: string;
  title?: string;
  subtitle?: string;
  timestamp?: string;
  badge?: string;
  counter?: string;
  icon?: string;
  meta?: string[];
  placement?: ListPlacement;
}

/** Open target advertised by a `registerList` channel. */
export interface ListOpenHint {
  kind: 'detail' | 'session';
  field?: string;
}

/** One kind inside an advertised `registerList` channel. */
export interface AdvertisedListKind {
  title: string;
  description?: string;
  icon?: string;
  emoji?: string;
  schema: Record<string, unknown>;
  operations: Operation[];
}

/** One `registerList` channel advertised on `ahpd.channels`. */
export interface AdvertisedListChannel {
  scheme: string;
  name?: string;
  title: string;
  description?: string;
  icon?: string;
  emoji?: string;
  grant?: string;
  filters?: { field: string; type: string; channel?: string }[];
  search?: string[];
  sorts?: string[];
  defaultSort?: string;
  display?: ListDisplayHint;
  open?: ListOpenHint;
  kinds: Record<string, AdvertisedListKind>;
  operations: Operation[];
}

export interface Offers {
  methods: string[];
  /** What the host says each method does, by its name; a method that says nothing is absent. */
  described: Record<string, string>;
  channels: string[];
  /** What the host says each channel is, by its scheme; a channel that says nothing is absent. */
  channelWords: Record<string, ChannelWords>;
  /** Plugin list channels (`registerList` / `registerKind`) advertised with their schemas, operations, and display hints. */
  listChannels?: Record<string, AdvertisedListChannel>;
  providers: Record<string, Provider>;
  /** The grant each channel's list asks, by its scheme; absent from a host that names none. */
  channelGrants?: Record<string, string>;
  /** The grant each method asks, by its name; absent from a host that names none. */
  methodGrants?: Record<string, string>;
  /** Every subject a grant may name, with its operations and groups; absent from a host that sends none. */
  catalog?: GrantCatalog;
  /** Who this connection is, `user:<id>` or `root:<host>`; absent on a host with no users. */
  principal?: string;
  /** `true` when the host serves `vscode/removeSessionArtifact`, as its `vscode.removeSessionArtifact` flag says. */
  removesArtifacts?: true;
  /** `true` when the host keeps tags on agents, connectors and usage, as its `ahpd.tags` object says. */
  tags?: true;
}

export const NO_OFFERS: Offers = { methods: [], described: {}, channels: [], channelWords: {}, providers: {} };

function bag(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

/** The names in a list of `{ <key> }` entries, or in a map keyed by them, as ahpd has sent both. */
function namesOf(value: unknown, key: string): string[] {
  if (Array.isArray(value)) return value.map((one) => bag(one)?.[key]).filter((one): one is string => typeof one === 'string');
  const map = bag(value);
  return map === null ? [] : Object.keys(map);
}

function providerOf(value: unknown): Provider | null {
  const held = bag(value);
  if (held === null || typeof held.root !== 'string') return null;
  const manifest = bag(held.manifest);
  return {
    title: typeof held.title === 'string' ? held.title : '',
    root: held.root,
    operations: Array.isArray(held.operations) ? held.operations.filter((one): one is string => typeof one === 'string') : [],
    ...(manifest === null ? {} : { manifest }),
  };
}

/** Each method's description, from a list of `{ method, description }` entries; a map, as an older ahpd sent, has none. */
function descriptionsOf(value: unknown): Record<string, string> {
  if (!Array.isArray(value)) return {};
  const described: Record<string, string> = {};
  for (const one of value) {
    const entry = bag(one);
    if (typeof entry?.method === 'string' && typeof entry.description === 'string' && entry.description !== '') described[entry.method] = entry.description;
  }
  return described;
}

/** Each channel's title and description, from a list of `{ scheme, title, description }` entries; a map, as an older ahpd sent, has none. */
function channelWordsOf(value: unknown): Record<string, ChannelWords> {
  if (!Array.isArray(value)) return {};
  const words: Record<string, ChannelWords> = {};
  for (const one of value) {
    const entry = bag(one);
    if (typeof entry?.scheme !== 'string' || typeof entry.title !== 'string' || entry.title === '') continue;
    words[entry.scheme] = {
      title: entry.title,
      ...(typeof entry.description === 'string' && entry.description !== '' ? { description: entry.description } : {}),
    };
  }
  return words;
}

/** Each method's grant, from a list of `{ method, grant }` entries; a map, as an older ahpd sent, has none. */
function methodGrantsOf(value: unknown): Record<string, string> {
  const grants: Record<string, string> = {};
  for (const one of Array.isArray(value) ? value : []) {
    const entry = bag(one);
    if (typeof entry?.method === 'string' && typeof entry.grant === 'string' && entry.grant !== '') grants[entry.method] = entry.grant;
  }
  return grants;
}

/** Each channel's grant, from a list of `{ scheme, grant }` entries. */
function channelGrantsOf(value: unknown): Record<string, string> {
  const grants: Record<string, string> = {};
  for (const one of Array.isArray(value) ? value : []) {
    const entry = bag(one);
    if (typeof entry?.scheme === 'string' && typeof entry.grant === 'string') grants[entry.scheme] = entry.grant;
  }
  return grants;
}

/** Normalize an advertised operation into ahpw's `Operation` shape. */
function operationOf(raw: unknown, fallbackKind: string): Operation | null {
  const held = bag(raw);
  if (held === null || typeof held.id !== 'string' || held.id === '') return null;
  const kind = typeof held.kind === 'string' && held.kind !== '' ? held.kind : fallbackKind;
  const scopes = Array.isArray(held.scopes) ? held.scopes.filter((one): one is string => typeof one === 'string') : [];
  const grant = typeof held.grant === 'string' ? held.grant : '';
  const status = held.status === 'running' || held.status === 'error' ? held.status : 'idle';
  return {
    id: held.id,
    kind,
    ...(typeof held.label === 'string' ? { label: held.label } : {}),
    ...(typeof held.description === 'string' ? { description: held.description } : {}),
    ...(typeof held.icon === 'string' ? { icon: held.icon } : {}),
    ...(bag(held.input) === null ? {} : { input: bag(held.input)! }),
    ...(typeof held.confirmation === 'string' ? { confirmation: held.confirmation } : {}),
    ...(typeof held.ask === 'boolean' ? { ask: held.ask } : {}),
    ...(held.tone === 'danger' ? { tone: 'danger' as const } : {}),
    ...(typeof held.danger === 'boolean' ? { danger: held.danger } : {}),
    scopes,
    grant,
    status,
    ...(typeof held.error === 'string' ? { error: held.error } : {}),
  };
}

/** Each `registerList` channel advertised on `ahpd.channels`, with its kinds, schemas, operations, and display hints. */
function listChannelsOf(value: unknown): Record<string, AdvertisedListChannel> {
  if (!Array.isArray(value)) return {};
  const out: Record<string, AdvertisedListChannel> = {};
  for (const one of value) {
    const entry = bag(one);
    if (entry === null || typeof entry.scheme !== 'string' || entry.scheme === '') continue;
    const rawKinds = bag(entry.kinds);
    if (rawKinds === null) continue;
    const kinds: Record<string, AdvertisedListKind> = {};
    for (const [kindName, rawKind] of Object.entries(rawKinds)) {
      const k = bag(rawKind);
      if (k === null) continue;
      const ops = Array.isArray(k.operations)
        ? k.operations.map((op) => operationOf(op, kindName)).filter((op): op is Operation => op !== null)
        : [];
      kinds[kindName] = {
        title: typeof k.title === 'string' && k.title !== '' ? k.title : kindName,
        ...(typeof k.description === 'string' && k.description !== '' ? { description: k.description } : {}),
        ...(typeof k.icon === 'string' && k.icon !== '' ? { icon: k.icon } : {}),
        ...(oneEmoji(k.emoji) === undefined ? {} : { emoji: oneEmoji(k.emoji) as string }),
        schema: bag(k.schema) ?? {},
        operations: ops,
      };
    }
    const listOps = Array.isArray(entry.operations)
      ? entry.operations.map((op) => operationOf(op, '')).filter((op): op is Operation => op !== null)
      : [];
    const display = bag(entry.display);
    const open = bag(entry.open);
    const filters = Array.isArray(entry.filters)
      ? entry.filters
          .map((f) => bag(f))
          .filter((f): f is Record<string, unknown> => f !== null && typeof f.field === 'string' && typeof f.type === 'string')
          .map((f) => ({
            field: f.field as string,
            type: f.type as string,
            ...(typeof f.channel === 'string' ? { channel: f.channel } : {}),
          }))
      : undefined;
    out[entry.scheme] = {
      scheme: entry.scheme,
      ...(typeof entry.name === 'string' ? { name: entry.name } : {}),
      title: typeof entry.title === 'string' && entry.title !== '' ? entry.title : entry.scheme,
      ...(typeof entry.description === 'string' && entry.description !== '' ? { description: entry.description } : {}),
      ...(typeof entry.icon === 'string' && entry.icon !== '' ? { icon: entry.icon } : {}),
      ...(oneEmoji(entry.emoji) === undefined ? {} : { emoji: oneEmoji(entry.emoji) as string }),
      ...(typeof entry.grant === 'string' ? { grant: entry.grant } : {}),
      ...(filters !== undefined && filters.length > 0 ? { filters } : {}),
      ...(Array.isArray(entry.search) ? { search: entry.search.filter((s): s is string => typeof s === 'string') } : {}),
      ...(Array.isArray(entry.sorts) ? { sorts: entry.sorts.filter((s): s is string => typeof s === 'string') } : {}),
      ...(typeof entry.defaultSort === 'string' ? { defaultSort: entry.defaultSort } : {}),
      ...(display === null ? {} : {
        display: {
          ...(typeof display.layout === 'string' ? { layout: display.layout } : {}),
          ...(typeof display.title === 'string' ? { title: display.title } : {}),
          ...(typeof display.subtitle === 'string' ? { subtitle: display.subtitle } : {}),
          ...(typeof display.timestamp === 'string' ? { timestamp: display.timestamp } : {}),
          ...(typeof display.badge === 'string' ? { badge: display.badge } : {}),
          ...(typeof display.counter === 'string' ? { counter: display.counter } : {}),
          ...(typeof display.icon === 'string' ? { icon: display.icon } : {}),
          ...(Array.isArray(display.meta) ? { meta: display.meta.filter((m): m is string => typeof m === 'string') } : {}),
          ...(isListPlacement(display.placement) ? { placement: display.placement } : {}),
        },
      }),
      ...(open !== null && (open.kind === 'detail' || open.kind === 'session') ? {
        open: {
          kind: open.kind,
          ...(typeof open.field === 'string' ? { field: open.field } : {}),
        },
      } : {}),
      kinds,
      operations: listOps,
    };
  }
  return out;
}

/** The offers in an `initialize` answer's `_meta`. */
export function offersOf(meta: unknown): Offers {
  const providers: Record<string, Provider> = {};
  for (const [scheme, value] of Object.entries(bag(ahpdKey(meta, 'resourceProviders')) ?? {})) {
    const provider = providerOf(value);
    if (provider !== null) providers[scheme] = provider;
  }
  const principal = ahpdKey(meta, 'principal');
  const channelGrants = channelGrantsOf(ahpdKey(meta, 'channels'));
  const methodGrants = methodGrantsOf(ahpdKey(meta, 'methods'));
  const listChannels = listChannelsOf(ahpdKey(meta, 'channels'));
  const catalog = grantCatalog(meta);
  return {
    methods: namesOf(ahpdKey(meta, 'methods'), 'method'),
    described: descriptionsOf(ahpdKey(meta, 'methods')),
    channels: namesOf(ahpdKey(meta, 'channels'), 'scheme'),
    channelWords: channelWordsOf(ahpdKey(meta, 'channels')),
    ...(Object.keys(listChannels).length === 0 ? {} : { listChannels }),
    providers,
    ...(Object.keys(channelGrants).length === 0 ? {} : { channelGrants }),
    ...(Object.keys(methodGrants).length === 0 ? {} : { methodGrants }),
    ...(Object.keys(catalog).length === 0 ? {} : { catalog }),
    ...(typeof principal === 'string' && principal !== '' ? { principal } : {}),
    ...(bag(meta)?.['vscode.removeSessionArtifact'] === true ? { removesArtifacts: true as const } : {}),
    ...(bag(ahpdKey(meta, 'tags')) === null ? {} : { tags: true as const }),
  };
}

/**
 * The offers after the host's channels moved, read from its root state's `_meta`, which carries what `initialize`
 * did about channels, methods, providers and grants. What only `initialize` says, who the connection is and the
 * artifact flag, stays as it was.
 */
export function offersFromRoot(before: Offers | undefined, rootMeta: unknown): Offers {
  const next = offersOf(rootMeta);
  return {
    ...next,
    ...(before?.principal === undefined ? {} : { principal: before.principal }),
    ...(before?.removesArtifacts === undefined ? {} : { removesArtifacts: before.removesArtifacts }),
  };
}

/** Whether a provider allows an operation, under either spelling. */
export function allows(provider: Provider, operation: 'list' | 'read' | 'write' | 'delete' | 'watch'): boolean {
  const also = operation === 'read' ? 'get' : operation === 'write' ? 'put' : operation;
  return provider.operations.includes(operation) || provider.operations.includes(also);
}
