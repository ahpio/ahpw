/**
 * The read-only properties of an operation's input schema, such as the fields a host derives from a saved
 * document. A create form does not draw them; an update form draws those that hold a value in a block of
 * their own, apart from the fields a person edits. Neither sends them.
 */

type Bag = Record<string, unknown>;

const bagOf = (value: unknown): Bag => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Bag) : {});

/** The names of the properties the schema marks `readOnly`. */
export const readOnlyNames = (schema: Bag): string[] =>
  Object.entries(bagOf(schema.properties)).filter(([, field]) => bagOf(field).readOnly === true).map(([name]) => name);

/** The schema without its read-only properties, and without them in `required`. */
export function withoutReadOnlyFields<T extends object>(schema: T): T {
  const names = readOnlyNames(schema as Bag);
  if (names.length === 0) return schema;
  const properties = Object.fromEntries(Object.entries(bagOf((schema as Bag).properties)).filter(([name]) => !names.includes(name)));
  const required = (schema as Bag).required;
  return { ...schema, properties, ...(Array.isArray(required) ? { required: required.filter((name) => !names.includes(name as string)) } : {}) } as T;
}

/** A value with its read-only properties taken out, which is what an operation sends. */
export function withoutReadOnlyValues(value: Bag, schema: Bag): Bag {
  const names = readOnlyNames(schema);
  return Object.fromEntries(Object.entries(value).filter(([name]) => !names.includes(name)));
}

/** The read-only properties that hold a value in `held`, in the schema's order, as the update form's saved values. */
export function savedValues(schema: Bag, held: Bag): { key: string; label: string; field: Bag; value: unknown }[] {
  return Object.entries(bagOf(schema.properties))
    .filter(([name, field]) => bagOf(field).readOnly === true && held[name] !== undefined && held[name] !== null && held[name] !== '')
    .map(([key, field]) => ({ key, label: typeof bagOf(field).title === 'string' ? (bagOf(field).title as string) : key, field: bagOf(field), value: held[key] }));
}
