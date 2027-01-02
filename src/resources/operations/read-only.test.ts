import { describe, expect, it } from 'vitest';
import { readOnlyNames, savedValues, withoutReadOnlyFields, withoutReadOnlyValues } from './read-only.js';

const SCHEMA = {
  type: 'object',
  properties: {
    document: { type: 'object' },
    name: { type: 'string', title: 'Name', readOnly: true },
    listCount: { type: 'number', title: 'Lists', readOnly: true },
    note: { type: 'string' },
  },
  required: ['document', 'name'],
};

describe('read-only properties', () => {
  it('names them, and takes them and their requirement out of the schema', () => {
    expect(readOnlyNames(SCHEMA)).toEqual(['name', 'listCount']);
    const drawn = withoutReadOnlyFields(SCHEMA);
    expect(Object.keys(drawn.properties)).toEqual(['document', 'note']);
    expect(drawn.required).toEqual(['document']);
    expect(Object.keys(SCHEMA.properties)).toContain('name');
  });

  it('leaves a schema with none as it is', () => {
    const plain = { type: 'object', properties: { a: { type: 'string' } } };
    expect(withoutReadOnlyFields(plain)).toBe(plain);
  });

  it('takes them out of a value', () => {
    expect(withoutReadOnlyValues({ document: {}, name: 'x', note: 'n' }, SCHEMA)).toEqual({ document: {}, note: 'n' });
  });

  it('lists those that hold a value, with their titles', () => {
    expect(savedValues(SCHEMA, { name: 'todos', listCount: 0, document: {} })).toEqual([
      { key: 'name', label: 'Name', field: SCHEMA.properties.name, value: 'todos' },
      { key: 'listCount', label: 'Lists', field: SCHEMA.properties.listCount, value: 0 },
    ]);
    expect(savedValues(SCHEMA, { name: '', document: {} })).toEqual([]);
  });
});
