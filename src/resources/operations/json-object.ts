/**
 * An operation's input field that is a JSON object naming no fields of its
 * own, such as a definition's `document`. SchemaForm draws such a field as
 * "No parameters defined.", so the form marks it with a format its renderer
 * draws as JSON text.
 */

type Bag = Record<string, unknown>;

/** The `format` a free object field is given, which `JsonObjectField` draws. */
export const JSON_OBJECT_FORMAT = 'x-json-object';

const bagOf = (value: unknown): Bag => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Bag) : {});

/** Whether a field is an object that names no fields and no map of values: any JSON object fits it. */
export function isFreeObject(field: unknown): boolean {
  const held = bagOf(field);
  if (held.type !== 'object' || held.format !== undefined) return false;
  if (Object.keys(bagOf(held.properties)).length > 0) return false;
  if (typeof held.additionalProperties === 'object' && held.additionalProperties !== null) return false;
  if (Object.keys(bagOf(held.patternProperties)).length > 0) return false;
  return !['enum', 'oneOf', 'anyOf', 'allOf', 'x-enumOptions'].some((keyword) => held[keyword] !== undefined);
}

/** The schema with each free object field, at any depth of named fields, marked for the JSON text renderer. */
export function withJsonObjectFields<T extends object>(schema: T): T {
  const properties = bagOf((schema as Bag).properties);
  const names = Object.keys(properties);
  if (names.length === 0) return schema;
  const next: Bag = {};
  for (const name of names) {
    const field = properties[name];
    next[name] = isFreeObject(field)
      ? { ...bagOf(field), format: JSON_OBJECT_FORMAT }
      : bagOf(field).type === 'object' ? withJsonObjectFields(bagOf(field)) as Bag : field;
  }
  return { ...schema, properties: next } as T;
}

/** The object some JSON text holds, or the reason it is not one: empty text is `{}`, and it must be an object. */
export function parseJsonObject(text: string): { value: Bag; error: null } | { value: undefined; error: string } {
  if (text.trim() === '') return { value: {}, error: null };
  try {
    const parsed = JSON.parse(text) as unknown;
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) return { value: parsed as Bag, error: null };
    return { value: undefined, error: 'The JSON must be an object.' };
  } catch (error) {
    return { value: undefined, error: error instanceof Error ? error.message : String(error) };
  }
}

/** An object as the JSON text a person edits; an empty one is empty text. */
export const jsonTextOf = (value: unknown): string =>
  value === undefined || value === null || (typeof value === 'object' && Object.keys(value).length === 0) ? '' : JSON.stringify(value, null, 2);
