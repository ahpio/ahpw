import type { ConfigSchema, JsonPrimitive, SessionConfigPropertySchema } from '@microsoft/agent-host-protocol';
import { pickable, type Option } from './composer-commands.js';

/** What the person picked for each model's own options, keyed by model id and then by option key. */
export type ModelPicks = Record<string, Record<string, JsonPrimitive>>;

/**
 * A model's own options (`SessionModelInfo.configSchema`), as the composer's
 * settings: each one with values to pick from, holding the person's pick for
 * `picks` or nothing, so the pill shows the schema's default until then.
 *
 * A key in `taken`, one the session's own config already draws, is left out
 * so the footer never shows the same setting twice. Marked `model`, so it
 * sits on the right beside the Model pill and its pick stays in the
 * composer rather than going to the session's config.
 */
export function modelOptions(schema: ConfigSchema | undefined, picks: Record<string, JsonPrimitive> | undefined, taken: ReadonlySet<string> = new Set()): Option[] {
  return Object.entries(schema?.properties ?? {})
    .filter(([key, property]) => !taken.has(key) && property.readOnly !== true && pickable(property as SessionConfigPropertySchema))
    .map(([key, property]) => ({ key, schema: property as SessionConfigPropertySchema, value: picks?.[key], model: true }));
}

/**
 * What a message's `ModelSelection.config` carries: the picks for the options
 * the model declares, and nothing else. A pick remembered for a key the
 * model no longer offers is dropped; undefined when nothing is picked.
 */
export function modelConfig(options: readonly Option[], picks: Record<string, JsonPrimitive> | undefined): Record<string, JsonPrimitive> | undefined {
  const config: Record<string, JsonPrimitive> = {};
  for (const option of options) {
    if (option.model !== true) continue;
    const value = picks?.[option.key];
    if (value !== undefined) config[option.key] = value;
  }
  return Object.keys(config).length === 0 ? undefined : config;
}

/** The picks a chat's saved draft held, so a chat that mounts again shows them. */
export function picksOfDraft(model: { id: string; config?: Record<string, JsonPrimitive> } | undefined): ModelPicks {
  return model?.config === undefined || Object.keys(model.config).length === 0 ? {} : { [model.id]: { ...model.config } };
}
