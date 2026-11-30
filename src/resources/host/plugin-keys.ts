import { translate } from '@softov/scena';
import type { JsonSchemaField, JsonSchemaObject } from '../../ui/index.js';
import type { Offers } from '../../bridges/offers.js';
import { mayCall, mayReadChannel, type OwnGrants } from '../../bridges/own-grants.js';
import { PLUGINS } from '../../bridges/plugins.js';

/** A plugin's root key: one per plugin, `plugins.<plugin id>`, the id the plugin methods take. */
const PLUGIN = 'plugins.';

type Bag = Record<string, unknown>;

const bagOf = (value: unknown): Bag => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Bag) : {});

export const isPluginKey = (key: string): boolean => key.startsWith(PLUGIN);

/** What one plugin's part of a save changes: each option set or taken out, and whether it turns on or off. */
export interface PluginChange {
  id: string;
  /** Each changed option and its new value; `undefined` takes the option out. */
  options: Bag;
  enabled?: boolean;
}

/** A save in its parts: the host keys, for one `root/configChanged`, and each plugin's changes, for the plugin methods. */
export interface SplitSave {
  host: Bag;
  plugins: PluginChange[];
}

/** Whether the reader sees the plugins' keys: they may list plugins. */
export const showsPlugins = (offers: Offers, grants: OwnGrants): boolean => mayReadChannel(offers, grants, PLUGINS.scheme);

const locked = (field: JsonSchemaField | undefined): JsonSchemaField | undefined => (field === undefined ? undefined : { ...field, readOnly: true });

/**
 * The host's schema as the reader may use it. Without the plugins list grant,
 * no `plugins.<id>` key is left. Otherwise a plugin's `options` is read-only
 * unless the reader may call `x-ahpd/plugins/options`, and its `enabled`
 * unless they may call the method that turns it the other way.
 */
export function pluginSchema(schema: JsonSchemaObject, held: Bag, offers: Offers, grants: OwnGrants): JsonSchemaObject {
  const shown = showsPlugins(offers, grants);
  const writesOptions = mayCall(offers, grants, PLUGINS.options);
  const properties = Object.fromEntries(Object.entries(schema.properties ?? {}).flatMap(([key, field]): [string, JsonSchemaField][] => {
    if (!isPluginKey(key)) return [[key, field]];
    if (!shown) return [];
    const on = bagOf(held[key]).enabled !== false;
    const toggles = mayCall(offers, grants, on ? PLUGINS.disable : PLUGINS.enable);
    const inner = field.properties ?? {};
    const options = writesOptions ? inner.options : locked(inner.options);
    const enabled = toggles ? inner.enabled : locked(inner.enabled);
    // A plugin whose options are locked says so under its title.
    const said = writesOptions ? field.description : [translate('host/settings/pluginLocked'), field.description].filter(Boolean).join('\n\n');
    return [[key, {
      ...field,
      ...(said === undefined ? {} : { description: said }),
      properties: {
        ...inner,
        ...(options === undefined ? {} : { options }),
        ...(enabled === undefined ? {} : { enabled }),
      },
    }]];
  }));
  return { ...schema, properties };
}

/** The values the form shows: without the plugins list grant, no `plugins.<id>` key. */
export function pluginValues(values: Bag, offers: Offers, grants: OwnGrants): Bag {
  if (showsPlugins(offers, grants)) return values;
  return Object.fromEntries(Object.entries(values).filter(([key]) => !isPluginKey(key)));
}

/**
 * Splits the changed keys of a save. A host key goes in `root/configChanged`.
 * A `plugins.<id>` key goes to the plugin methods, which check the plugin
 * grants: each changed option, and `enabled` when it changed. A plugin key the
 * edit took out is left out; the plugin page's Remove takes a plugin out.
 */
export function splitSave(changed: Bag, held: Bag, values: Bag): SplitSave {
  const host: Bag = {};
  const plugins: PluginChange[] = [];
  for (const [key, value] of Object.entries(changed)) {
    if (!isPluginKey(key)) {
      host[key] = value;
      continue;
    }
    if (value === null || value === undefined) continue;
    const before = bagOf(held[key]);
    const after = bagOf(values[key]);
    const was = bagOf(before.options);
    const now = bagOf(after.options);
    const options = Object.fromEntries([...new Set([...Object.keys(was), ...Object.keys(now)])]
      .filter((option) => JSON.stringify(was[option]) !== JSON.stringify(now[option]))
      .map((option) => [option, now[option]]));
    const turned = typeof after.enabled === 'boolean' && after.enabled !== (before.enabled !== false);
    if (Object.keys(options).length === 0 && !turned) continue;
    plugins.push({ id: key.slice(PLUGIN.length), options, ...(turned ? { enabled: after.enabled as boolean } : {}) });
  }
  return { host, plugins };
}
