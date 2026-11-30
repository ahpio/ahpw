/**
 * What a host's plugins offer beyond AHP, as the `_meta` of its `initialize`
 * answer names them: methods, channels, and resource providers with their
 * create schema. A host that is not ahpd names none.
 */

import { ahpdKey } from './ahpd-meta.js';
import { grantCatalog, type GrantCatalog } from './grants.js';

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
}

export interface Offers {
  methods: string[];
  /** What the host says each method does, by its name; a method that says nothing is absent. */
  described: Record<string, string>;
  channels: string[];
  /** What the host says each channel is, by its scheme; a channel that says nothing is absent. */
  channelWords: Record<string, ChannelWords>;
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
  const catalog = grantCatalog(meta);
  return {
    methods: namesOf(ahpdKey(meta, 'methods'), 'method'),
    described: descriptionsOf(ahpdKey(meta, 'methods')),
    channels: namesOf(ahpdKey(meta, 'channels'), 'scheme'),
    channelWords: channelWordsOf(ahpdKey(meta, 'channels')),
    providers,
    ...(Object.keys(channelGrants).length === 0 ? {} : { channelGrants }),
    ...(Object.keys(methodGrants).length === 0 ? {} : { methodGrants }),
    ...(Object.keys(catalog).length === 0 ? {} : { catalog }),
    ...(typeof principal === 'string' && principal !== '' ? { principal } : {}),
    ...(bag(meta)?.['vscode.removeSessionArtifact'] === true ? { removesArtifacts: true as const } : {}),
    ...(bag(ahpdKey(meta, 'tags')) === null ? {} : { tags: true as const }),
  };
}

/** Whether a provider allows an operation, under either spelling. */
export function allows(provider: Provider, operation: 'list' | 'read' | 'write' | 'delete' | 'watch'): boolean {
  const also = operation === 'read' ? 'get' : operation === 'write' ? 'put' : operation;
  return provider.operations.includes(operation) || provider.operations.includes(also);
}
