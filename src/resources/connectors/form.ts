/**
 * What the connector form draws and sends. The top is ahpw's own: the
 * adapter, the id, the title and the owner. Below it, the adapter's own
 * schema, as the host lists it.
 *
 * The host never lists a secret back: it lists `{ "$secret": "<name>" }`, the
 * vault name, in its place. The form holds that reference as it came, so the
 * json and yaml views show it, and the fields view draws the field as saved.
 * On a put, by the host's own rule:
 *
 * - the field's own reference, left as it is, goes as `""`, which keeps the
 *   secret; the host refuses a put that names a reference;
 * - `""` keeps the secret too;
 * - text is a new secret, which replaces the saved one;
 * - a field left out, or `null`, drops the secret from the record and the vault;
 * - a reference to any other secret is refused here, before the put, since a
 *   client may not point a field at another vault secret.
 */

import type { EnumOption, JsonSchemaObject } from '../../ui/index.js';
import { isSecret, isSecretRef, sameSecretRef, type AdapterRow, type Capability, type ConnectorOwner, type SignInRow } from '../../bridges/connectors.js';
import { EVERY, grantParts } from '../../bridges/grants.js';
import { membershipParts } from '../users/memberships.js';

type Bag = Record<string, unknown>;

const bagOf = (value: unknown): Bag => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Bag) : {});

/** A connector's id: a slug, as ahpd's records take one. SchemaForm checks no `pattern`, so the form does. */
export const ID_PATTERN = /^[a-z][a-z0-9-]{0,39}$/u;

/** The top of the form: adapter, id, title, owner, tags. */
export interface TopValues {
  adapter: string;
  id: string;
  title: string;
  owner: string;
  /** The tags as typed, one per line of the list; empty lines and repeats are dropped on a put. */
  tags: string[];
}

/** The words the top schema is drawn with. */
export interface TopWords {
  id: string;
  idHint: string;
  title: string;
  titleHint: string;
  owner: string;
  tags: string;
  tagsHint: string;
}

/** A list of strings, drawn by SchemaForm as one line per item with "+ add item". */
export const tagsField = (title: string, hint: string): Bag => ({ type: 'array', title, description: hint, items: { type: 'string' } });

/** The tags a put sends: each trimmed, the empty ones and the repeats dropped. */
export const tagsForPut = (tags: readonly string[]): string[] => [...new Set(tags.map((one) => one.trim()).filter((one) => one !== ''))];

/**
 * The top schema: the title, the id and the owner. The adapter is picked
 * above it; a made connector has its adapter and id fixed, so its form draws
 * only its title and owner. On a host that keeps tags, Tags follows the owner.
 */
export function topSchema(owners: readonly EnumOption[], editing: boolean, words: TopWords, tags = false): JsonSchemaObject {
  const title = { type: 'string', title: words.title, description: words.titleHint };
  const owner = { type: 'string', title: words.owner, enum: owners.map((one) => one.value), 'x-enumOptions': [...owners] };
  const tagged = tags ? { tags: tagsField(words.tags, words.tagsHint) } : {};
  if (editing) return { type: 'object', properties: { title, owner, ...tagged }, required: ['owner'] } as JsonSchemaObject;
  return {
    type: 'object',
    properties: { title, id: { type: 'string', title: words.id, description: words.idHint }, owner, ...tagged },
    required: ['id', 'owner'],
  } as JsonSchemaObject;
}

/** A text as a connector id: lower case, without accents, words joined by `-`, starting with a letter. */
export function slugOf(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^[^a-z]+/u, '')
    .slice(0, 36)
    .replace(/-+$/u, '');
}

/** An id no connector holds yet: the base, then `-2`, `-3`, ... */
export function suggestedId(base: string, taken: readonly string[]): string {
  if (!taken.includes(base)) return base;
  for (let n = 2; ; n += 1) if (!taken.includes(`${base}-${n}`)) return `${base}-${n}`;
}

/** The id a new connector is given: from its title, or from its adapter's name while it has none. */
export const idFor = (title: string, adapter: string, taken: readonly string[]): string =>
  adapter === '' ? '' : suggestedId(slugOf(title) || slugOf(adapter), taken);

/** What the picker lists: an adapter, or an agent kind, which a plugin registers the same way. An agent kind declares no capabilities. */
export type Pickable = Pick<AdapterRow, 'name' | 'title' | 'description' | 'plugin' | 'icons'> & {
  capabilities?: readonly Pick<Capability, 'type' | 'title'>[];
};

/** One group of adapters, as the picker lists them: a plugin's, or a capability type's. */
export interface AdapterGroup<T extends Pickable = AdapterRow> {
  key: string;
  label: string;
  adapters: T[];
}

/** How the picker groups adapters: by the plugin that registers them, or by the types of capability they declare. */
export type AdapterGrouping = 'plugin' | 'type';

export const ADAPTER_GROUPINGS: readonly AdapterGrouping[] = ['plugin', 'type'];

/** The key under which each browser keeps the picker's grouping. */
export const ADAPTER_GROUPING_KEY = 'ahpd-web.adapter-picker-group';

/** Whether an adapter's title, description or plugin title holds `wanted`, which is lowercase. */
const matches = (adapter: Pickable, plugin: string, wanted: string): boolean =>
  wanted === '' || [adapter.title, adapter.description, plugin].join(' ').toLowerCase().includes(wanted);

const byTitle = <T extends Pickable>(group: AdapterGroup<T>): AdapterGroup<T> =>
  ({ ...group, adapters: [...group.adapters].sort((a, b) => a.title.localeCompare(b.title)) });

/**
 * The adapters by the plugin that registers them, each under its plugin's
 * title: the host's own first, then the plugins by title, and each group's
 * adapters by title. `needle` keeps those whose title, description or plugin
 * holds it.
 */
export function adapterGroups<T extends Pickable>(adapters: readonly T[], labelOf: (plugin: string) => string, needle = ''): AdapterGroup<T>[] {
  const wanted = needle.trim().toLowerCase();
  const groups = new Map<string, AdapterGroup<T>>();
  for (const adapter of adapters) {
    const label = labelOf(adapter.plugin);
    if (!matches(adapter, label, wanted)) continue;
    const group = groups.get(adapter.plugin) ?? { key: adapter.plugin, label, adapters: [] };
    group.adapters.push(adapter);
    groups.set(adapter.plugin, group);
  }
  const rank = (group: AdapterGroup<T>): number => (group.key === 'host' ? 0 : 1);
  return [...groups.values()].map(byTitle).sort((a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label));
}

/**
 * The adapters by the types of capability they declare, one under each of its
 * types, and one that declares none under `none`. A type is headed by
 * `typeLabel(type, title)`, where `title` is the host's title for its first
 * capability of that type. The groups are by heading with `none` last, and
 * each group's adapters by title. `needle` keeps adapters as `adapterGroups`
 * does, and every adapter of a group whose heading or type holds it.
 */
export function capabilityGroups<T extends Pickable>(adapters: readonly T[], typeLabel: (type: string, title: string) => string, pluginLabel: (plugin: string) => string, none: string, needle = ''): AdapterGroup<T>[] {
  const wanted = needle.trim().toLowerCase();
  const groups = new Map<string, AdapterGroup<T>>();
  const add = (key: string, label: string, adapter: T): void => {
    const group = groups.get(key) ?? { key, label, adapters: [] };
    if (!group.adapters.includes(adapter)) group.adapters.push(adapter);
    groups.set(key, group);
  };
  // A group's heading also matches: `models` keeps every adapter under "Serves models".
  const heads = (label: string): boolean => label.toLowerCase().includes(wanted);
  for (const adapter of adapters) {
    const own = matches(adapter, pluginLabel(adapter.plugin), wanted);
    const capabilities = adapter.capabilities ?? [];
    if (capabilities.length === 0 && (own || heads(none))) add('', none, adapter);
    for (const capability of capabilities) {
      const key = `type:${capability.type}`;
      const label = groups.get(key)?.label ?? typeLabel(capability.type, capability.title);
      if (own || heads(label) || heads(capability.type)) add(key, label, adapter);
    }
  }
  const rank = (group: AdapterGroup<T>): number => (group.key === '' ? 1 : 0);
  return [...groups.values()].map(byTitle).sort((a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label));
}

/** The words the owner choices are named with. */
export interface OwnerWords {
  me: string;
  team: (team: string) => string;
  user: (user: string) => string;
  host: string;
}

/** Every user and team a host lists, which a root connection may name as an owner. */
export interface Everyone {
  users: readonly string[];
  teams: readonly string[];
}

/** Whether grants hold one, by ahpd's rule for an operation: itself, or a wildcard in either place. */
export const holds = (grants: readonly string[], grant: string): boolean => {
  const { subject, operation } = grantParts(grant);
  return [grant, `${EVERY}:${EVERY}`, `${EVERY}:${operation}`, `${subject}:${EVERY}`].some((one) => grants.includes(one));
};

/** What a person may make and which teams they are on; `null` grants hold nothing back. */
export interface OwnerRights {
  grants?: readonly string[] | null | undefined;
  memberships?: readonly string[] | undefined;
}

/**
 * Whose a connector may be, by ahpd's owner rule. Every owner takes
 * `connector:put`; then the person's own, each team they are on, and the
 * host's while they also hold `connector:host`. An agent's owner follows the
 * same rule under `subject` `agent`. A root connection has no
 * record and, as ahpd lets it, may make the host's, any user's and any team's. `current` is kept among them, so a
 * connector made by someone else still shows whose it is.
 */
export function ownerChoices(me: ConnectorOwner | undefined, user: OwnerRights | undefined, words: OwnerWords, current?: ConnectorOwner, everyone?: Everyone, subject: 'connector' | 'agent' = 'connector'): EnumOption[] {
  const may = (grant: string): boolean => user?.grants === null || holds(user?.grants ?? [], grant);
  const choices: EnumOption[] = [];
  if (me === undefined) {
    choices.push({ value: 'host', label: words.host });
    for (const id of [...(everyone?.users ?? [])].sort()) choices.push({ value: `user:${id}`, label: words.user(id) });
    for (const team of [...(everyone?.teams ?? [])].sort()) choices.push({ value: `team:${team}`, label: words.team(team) });
  }
  else if (may(`${subject}:put`)) {
    choices.push({ value: me, label: words.me });
    const teams = [...new Set((user?.memberships ?? []).map((one) => membershipParts(one).team))].sort();
    for (const team of teams) choices.push({ value: `team:${team}`, label: words.team(team) });
    if (may(`${subject}:host`)) choices.push({ value: 'host', label: words.host });
  }
  if (current !== undefined && !choices.some((one) => one.value === current)) {
    choices.push({ value: current, label: current.startsWith('team:') ? words.team(current.slice('team:'.length)) : current === 'host' ? words.host : words.user(current.slice('user:'.length)) });
  }
  return choices;
}


/** The fields an adapter's schema marks as secrets, as `isSecret` says. */
export function secretFields(schema: Bag): string[] {
  return Object.entries(bagOf(schema.properties))
    .filter(([, field]) => isSecret(field))
    .map(([name]) => name);
}

/** The fields a device sign-in fills: every secret, and the account. A pasted code fills only what a person may also type. */
export function signInFills(schema: Bag, signIn: SignInRow): string[] {
  if (signIn.flow !== 'device') return [];
  return [...secretFields(schema), ...(signIn.account === undefined ? [] : [signIn.account])];
}

/**
 * What a made connector holds of its device sign-in: undefined while the field
 * the sign-in fills is empty, otherwise the account it names when the adapter
 * names one. A pasted code fills a field a person may also type, so only a
 * device sign-in is read this way.
 */
export function signedInOf(config: Bag, signIn: SignInRow): { account?: string } | undefined {
  if (signIn.flow !== 'device') return undefined;
  const held = config[signIn.field];
  if (held === undefined || held === null || held === '') return undefined;
  const account = signIn.account === undefined ? undefined : config[signIn.account];
  return typeof account === 'string' && account !== '' ? { account } : {};
}

/**
 * The `format` a secret field is drawn with, which `SecretInput` draws: a
 * password, and whether the vault holds one. Without that renderer scena
 * would draw it as plain text, so a form that uses `adapterSchema` passes it.
 */
export const SECRET_FORMAT = 'secret';

/** The key a drawn secret field names the reference it holds under, when the connector holds one. */
export const SECRET_HELD = 'x-secretHeld';

/**
 * The key that says a drawn secret field may name no reference but its own:
 * `refused`, as on a connector, whose put refuses any other. Absent, the host
 * decides, as an operation's kind may let a field name a secret it is bound to.
 */
export const SECRET_OTHERS = 'x-secretOthers';

/**
 * An adapter's schema as the form draws it: each secret in `SECRET_FORMAT`,
 * with its own description, and, where the connector holds one, the reference
 * it holds under `SECRET_HELD`. With `refuseOthers`, as on a connector, each
 * also says it takes no other reference. The hidden fields are left out, and
 * are not required. The schema's own description is left out too, since the
 * section's heading names the form.
 */
export function adapterSchema(schema: Bag, held: Bag, hidden: string[] = [], refuseOthers = true): JsonSchemaObject {
  const secrets = secretFields(schema);
  const top: Bag = { ...schema };
  delete top.description;
  if (secrets.length === 0 && hidden.length === 0) return top as JsonSchemaObject;
  const properties = { ...bagOf(schema.properties) };
  for (const name of secrets) {
    const field = bagOf(properties[name]);
    const kept = held[name];
    properties[name] = {
      ...field,
      format: SECRET_FORMAT,
      ...(isSecretRef(kept) ? { [SECRET_HELD]: kept.$secret } : {}),
      ...(refuseOthers ? { [SECRET_OTHERS]: 'refused' } : {}),
    };
  }
  for (const name of hidden) delete properties[name];
  const required = Array.isArray(schema.required) ? schema.required.filter((name) => !hidden.includes(name as string)) : undefined;
  return { ...top, properties, ...(required === undefined ? {} : { required }) } as JsonSchemaObject;
}

/**
 * The secret fields whose value is a reference other than the one `held`
 * keeps there, with the name each one names. A put is not sent while there
 * is one: a client may not point a field at another vault secret.
 */
export function foreignSecrets(config: Bag, held: Bag, schema: Bag): { field: string; name: string }[] {
  return secretFields(schema).flatMap((field) => {
    const value = config[field];
    return isSecretRef(value) && !sameSecretRef(value, held[field]) ? [{ field, name: value.$secret }] : [];
  });
}

/**
 * The config a put sends, from the form's value and the config `held` as the
 * host listed it. A secret that still holds its own reference goes as `""`,
 * which keeps it. A held secret left out goes out, and the host drops it. A
 * secret nothing holds goes as `""` when it is left out, which the host
 * treats as unset. Text goes as it is. Check `foreignSecrets` first: a
 * reference to another secret goes as it is, and the host refuses it.
 */
export function configForPut(config: Bag, schema: Bag, held: Bag = {}): Bag {
  const out: Bag = { ...config };
  for (const name of secretFields(schema)) {
    const value = out[name];
    if (sameSecretRef(value, held[name])) out[name] = '';
    else if (value === undefined || value === null) {
      if (isSecretRef(held[name])) delete out[name];
      else out[name] = '';
    }
  }
  return out;
}

/**
 * The config a sign-in sends: a put's, without the field the sign-in fills,
 * since the host fills it from the provider.
 */
export function configForSignIn(config: Bag, schema: Bag, field: string, held: Bag = {}): Bag {
  const out = configForPut(config, schema, held);
  delete out[field];
  return out;
}

/**
 * An operation's input as the form draws it: `adapterSchema` on its own
 * fields, and on each object field that names fields of its own, such as a
 * connector's `config`, with what `held` keeps there. A secret one level down
 * draws as saved, as it does on top.
 */
export function inputSchema(schema: Bag, held: Bag, refuseOthers = false): JsonSchemaObject {
  const drawn = adapterSchema(schema, held, [], refuseOthers) as Bag;
  const properties = { ...bagOf(drawn.properties) };
  for (const [name, field] of Object.entries(properties)) {
    const inner = bagOf(field);
    if (inner.type === 'object' && Object.keys(bagOf(inner.properties)).length > 0) {
      properties[name] = { ...adapterSchema(inner, bagOf(held[name]), [], refuseOthers), ...(inner.description === undefined ? {} : { description: inner.description }) };
    }
  }
  return { ...drawn, properties } as JsonSchemaObject;
}

/** The input an operation sends: `configForPut` on its own fields and on each object field `inputSchema` drew. */
export function inputForPut(value: Bag, schema: Bag, held: Bag = {}): Bag {
  const out = configForPut(value, schema, held);
  for (const [name, field] of Object.entries(bagOf(schema.properties))) {
    const inner = bagOf(field);
    if (inner.type !== 'object' || Object.keys(bagOf(inner.properties)).length === 0) continue;
    if (out[name] === undefined || out[name] === null) continue;
    out[name] = configForPut(bagOf(out[name]), inner, bagOf(held[name]));
  }
  return out;
}
