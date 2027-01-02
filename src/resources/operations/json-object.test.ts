import { describe, expect, it } from 'vitest';
import { isFreeObject, JSON_OBJECT_FORMAT, jsonTextOf, parseJsonObject, withJsonObjectFields } from './json-object.js';

describe('isFreeObject', () => {
  it('is an object that names no fields and no map of values', () => {
    expect(isFreeObject({ type: 'object' })).toBe(true);
    expect(isFreeObject({ type: 'object', title: 'Document', description: 'The definition.' })).toBe(true);
    expect(isFreeObject({ type: 'object', properties: {} })).toBe(true);
  });

  it('is not an object with fields, a map, a choice, a format or another type', () => {
    expect(isFreeObject({ type: 'object', properties: { a: { type: 'string' } } })).toBe(false);
    expect(isFreeObject({ type: 'object', additionalProperties: { type: 'string' } })).toBe(false);
    expect(isFreeObject({ type: 'object', patternProperties: { '^a': { type: 'string' } } })).toBe(false);
    expect(isFreeObject({ type: 'object', oneOf: [{ type: 'object' }] })).toBe(false);
    expect(isFreeObject({ type: 'object', format: 'secret' })).toBe(false);
    expect(isFreeObject({ type: 'string' })).toBe(false);
    expect(isFreeObject(undefined)).toBe(false);
  });
});

describe('withJsonObjectFields', () => {
  it('marks a free object field and leaves the others as they are', () => {
    const schema = {
      type: 'object',
      properties: {
        name: { type: 'string' },
        document: { type: 'object', title: 'Document' },
        config: { type: 'object', properties: { inner: { type: 'object' }, n: { type: 'number' } } },
      },
      required: ['document'],
    };
    const drawn = withJsonObjectFields(schema) as typeof schema & { properties: Record<string, Record<string, unknown>> };
    expect(drawn.properties['document']).toEqual({ type: 'object', title: 'Document', format: JSON_OBJECT_FORMAT });
    expect(drawn.properties['name']).toBe(schema.properties.name);
    expect((drawn.properties['config']!['properties'] as Record<string, unknown>)['inner']).toEqual({ type: 'object', format: JSON_OBJECT_FORMAT });
    expect(drawn.required).toEqual(['document']);
    // The schema the host sent is not changed.
    expect(schema.properties.document).toEqual({ type: 'object', title: 'Document' });
  });

  it('answers a schema with no fields as it is', () => {
    const schema = { type: 'object' };
    expect(withJsonObjectFields(schema)).toBe(schema);
  });
});

describe('parseJsonObject', () => {
  it('reads an object, and empty text as {}', () => {
    expect(parseJsonObject('{"a":[1,2]}')).toEqual({ value: { a: [1, 2] }, error: null });
    expect(parseJsonObject('  ')).toEqual({ value: {}, error: null });
  });

  it('says why text is not an object', () => {
    expect(parseJsonObject('[1]')).toEqual({ value: undefined, error: 'The JSON must be an object.' });
    expect(parseJsonObject('3').error).toBe('The JSON must be an object.');
    const broken = parseJsonObject('{"a":');
    expect(broken.value).toBeUndefined();
    expect(broken.error).toEqual(expect.any(String));
  });
});

describe('jsonTextOf', () => {
  it('writes an object as indented JSON and nothing as empty text', () => {
    expect(jsonTextOf({ a: 1 })).toBe('{\n  "a": 1\n}');
    expect(jsonTextOf({})).toBe('');
    expect(jsonTextOf(undefined)).toBe('');
  });
});
