import { describe, expect, it } from 'vitest';
import type { ConfigSchema } from '@microsoft/agent-host-protocol';
import { modelConfig, modelOptions, picksOfDraft } from './model-options.js';

const schema: ConfigSchema = {
  type: 'object',
  properties: {
    thinkingLevel: { type: 'string', title: 'Effort', enum: ['low', 'medium', 'high'], enumLabels: ['Low', 'Medium', 'High'], default: 'medium' },
    fast: { type: 'boolean', title: 'Fast' },
    note: { type: 'string', title: 'Note' },
    empty: { type: 'string', title: 'Empty', enum: [] },
    locked: { type: 'string', title: 'Locked', enum: ['a'], readOnly: true },
  },
};

describe('modelOptions', () => {
  it('offers the options with values to pick, marked as the model\'s, holding the pick or nothing', () => {
    const got = modelOptions(schema, { thinkingLevel: 'high' });
    expect(got.map((one) => one.key)).toEqual(['thinkingLevel', 'fast']);
    expect(got[0]).toMatchObject({ key: 'thinkingLevel', value: 'high', model: true });
    expect(got[1]?.value).toBeUndefined();
  });

  it('leaves the default to the schema until something is picked', () => {
    const [effort] = modelOptions(schema, undefined);
    expect(effort?.value).toBeUndefined();
    expect(effort?.schema.default).toBe('medium');
  });

  it('skips a key the session already draws', () => {
    expect(modelOptions(schema, undefined, new Set(['thinkingLevel'])).map((one) => one.key)).toEqual(['fast']);
  });

  it('offers nothing for a model with no schema', () => {
    expect(modelOptions(undefined, { thinkingLevel: 'high' })).toEqual([]);
  });
});

describe('modelConfig', () => {
  it('carries only the picks for options the model declares', () => {
    const options = modelOptions(schema, undefined);
    expect(modelConfig(options, { thinkingLevel: 'low', fast: false, gone: 'x' })).toEqual({ thinkingLevel: 'low', fast: false });
  });

  it('is undefined when nothing is picked', () => {
    expect(modelConfig(modelOptions(schema, undefined), {})).toBeUndefined();
    expect(modelConfig(modelOptions(schema, undefined), undefined)).toBeUndefined();
  });

  it('ignores the session\'s own settings', () => {
    const session = { key: 'thinkingLevel', schema: { type: 'string' as const, title: 'Effort' }, value: 'x' };
    expect(modelConfig([session], { thinkingLevel: 'high' })).toBeUndefined();
  });
});

describe('picksOfDraft', () => {
  it('restores a draft\'s options under its model', () => {
    expect(picksOfDraft({ id: 'opus', config: { thinkingLevel: 'high' } })).toEqual({ opus: { thinkingLevel: 'high' } });
  });

  it('holds nothing for a draft with no options', () => {
    expect(picksOfDraft(undefined)).toEqual({});
    expect(picksOfDraft({ id: 'opus' })).toEqual({});
  });
});
