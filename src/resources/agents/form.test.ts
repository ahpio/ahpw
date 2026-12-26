import { describe, expect, it } from 'vitest';
import type { EngineRow } from '../../bridges/agents.js';
import { idFor, SECRET_FORMAT, SECRET_HELD } from '../connectors/form.js';
import { agentConfigForForm, agentConfigForPut, agentTopSchema, agentWanted, engineSchema, hasSecrets, SECRET_NAME, startOf, topOf } from './form.js';

const ENGINE: EngineRow = {
  name: 'claude',
  title: 'Claude Code',
  description: '',
  plugin: 'agent-claude',
  schema: {
    type: 'object',
    properties: {
      outputStyle: { type: 'string' },
      apiKey: { type: 'string', writeOnly: true },
      env: { type: 'object', properties: { ANTHROPIC_API_KEY: { type: 'string', writeOnly: true } }, additionalProperties: { type: 'string' } },
      extraArgs: { type: 'object' },
    },
  },
  hostOnly: ['extraArgs'],
  keyVariables: ['ANTHROPIC_API_KEY'],
};

const KEPT = { $secret: 'host/agent/claude/env.ANTHROPIC_API_KEY' };

describe('engineSchema', () => {
  it('draws a secret field in the secret format, and leaves one marked secret: false in the record', () => {
    const engine: EngineRow = { ...ENGINE, schema: { type: 'object', properties: { token: { type: 'string', secret: true }, shown: { type: 'string', writeOnly: true, secret: false } } } };
    const drawn = engineSchema(engine, {}, 'host') as { properties: Record<string, Record<string, unknown>> };
    expect(drawn.properties.token?.format).toBe(SECRET_FORMAT);
    expect(drawn.properties.shown?.format).toBeUndefined();
    expect(hasSecrets(engine)).toBe(true);
  });

  it('leaves out the schema\'s own description, which the heading replaces', () => {
    const engine: EngineRow = { ...ENGINE, schema: { type: 'object', description: 'Runs Claude.', properties: { shown: { type: 'string' } } } };
    expect(engineSchema(engine, {}, 'host')).toEqual({ type: 'object', properties: { shown: { type: 'string' } } });
  });

  it('draws the schema in its own shape, each writeOnly field a secret that names the reference it holds, its description its own', () => {
    const drawn = engineSchema(ENGINE, { apiKey: { $secret: 'x' }, env: { ANTHROPIC_API_KEY: KEPT } }, 'host') as { properties: Record<string, Record<string, unknown>> };
    expect(Object.keys(drawn.properties)).toEqual(['outputStyle', 'apiKey', 'env', 'extraArgs']);
    expect(drawn.properties.apiKey).toEqual({ type: 'string', writeOnly: true, format: SECRET_FORMAT, [SECRET_HELD]: 'x' });
    expect(drawn.properties.env).toEqual({
      type: 'object',
      properties: { ANTHROPIC_API_KEY: { type: 'string', writeOnly: true, format: SECRET_FORMAT, [SECRET_HELD]: KEPT.$secret } },
      additionalProperties: { type: 'string' },
      patternProperties: { [SECRET_NAME]: { type: 'string', format: 'password' } },
    });
  });

  it('draws a map of secrets with each value a secret', () => {
    const engine: EngineRow = { ...ENGINE, schema: { type: 'object', properties: { env: { type: 'object', additionalProperties: { type: 'string', writeOnly: true } } } } };
    const drawn = engineSchema(engine, {}, 'host') as { properties: Record<string, Record<string, unknown>> };
    expect(drawn.properties.env?.additionalProperties).toEqual({ type: 'string', writeOnly: true, format: SECRET_FORMAT });
  });

  it('draws a map entry named like a secret as a password, a union\'s text included', () => {
    const engine: EngineRow = { ...ENGINE, schema: { type: 'object', properties: { env: { type: 'object', additionalProperties: { oneOf: [{ type: 'string' }, { type: 'null' }] } } } } };
    const drawn = engineSchema(engine, {}, 'host') as { properties: Record<string, Record<string, unknown>> };
    expect(drawn.properties.env?.patternProperties).toEqual({ [SECRET_NAME]: { oneOf: [{ type: 'string', format: 'password' }, { type: 'null' }] } });
    const secret = new RegExp(SECRET_NAME, 'u');
    expect(['ANTHROPIC_API_KEY', 'GITHUB_TOKEN', 'CLIENT_SECRET', 'DB_PASSWORD', 'api_key', 'TOKEN'].every((name) => secret.test(name))).toBe(true);
    expect(['BASE_URL', 'KEYBOARD', 'TOKENS', 'DEBUG'].some((name) => secret.test(name))).toBe(false);
  });

  it('adds no pattern to a map whose values hold no text', () => {
    const engine: EngineRow = { ...ENGINE, schema: { type: 'object', properties: { flags: { type: 'object', additionalProperties: { type: 'boolean' } } } } };
    const drawn = engineSchema(engine, {}, 'host') as { properties: Record<string, Record<string, unknown>> };
    expect(drawn.properties.flags?.patternProperties).toBeUndefined();
  });

  it('leaves the host-only fields out of a record the host does not own, and keeps env', () => {
    const drawn = engineSchema(ENGINE, {}, 'user:ana') as { properties: Record<string, unknown> };
    expect(Object.keys(drawn.properties)).toEqual(['outputStyle', 'apiKey', 'env']);
  });
});

describe('the config', () => {
  it('shows the held config as the host sent it, each kept secret as its reference', () => {
    const held = { apiKey: { $secret: 'x' }, env: { ANTHROPIC_API_KEY: KEPT, DEBUG: '1' } };
    expect(agentConfigForForm(held)).toEqual(held);
  });

  it('draws an env entry the record keeps as a reference as a secret, though the map\'s values are plain text', () => {
    const held = { env: { ANTHROPIC_API_KEY: KEPT, OTHER: { $secret: 'host:agent/claude/env.OTHER' }, DEBUG: '1' } };
    const drawn = engineSchema(ENGINE, held, 'host') as { properties: { env: { patternProperties: Record<string, unknown> } } };
    expect(drawn.properties.env.patternProperties['^OTHER$']).toEqual({ type: 'string', format: SECRET_FORMAT, [SECRET_HELD]: 'host:agent/claude/env.OTHER' });
    expect(Object.keys(drawn.properties.env.patternProperties)).toEqual(['^OTHER$', SECRET_NAME]);
  });

  it('sends a kept env entry the form still holds as "", and a typed one as it is', () => {
    const held = { env: { ANTHROPIC_API_KEY: KEPT, OTHER: { $secret: 'host:agent/claude/env.OTHER' } } };
    expect(agentConfigForPut(ENGINE, agentConfigForForm(held), held, 'host')).toEqual({ apiKey: '', env: { ANTHROPIC_API_KEY: '', OTHER: '' } });
    expect(agentConfigForPut(ENGINE, { env: { ANTHROPIC_API_KEY: KEPT, OTHER: 'new' } }, held, 'host')).toEqual({ apiKey: '', env: { ANTHROPIC_API_KEY: '', OTHER: 'new' } });
  });

  it('sends an untouched kept secret as "" to keep it', () => {
    const held = { apiKey: { $secret: 'x' }, env: { ANTHROPIC_API_KEY: KEPT } };
    expect(agentConfigForPut(ENGINE, agentConfigForForm(held), held, 'host')).toEqual({ apiKey: '', env: { ANTHROPIC_API_KEY: '' } });
    expect(agentConfigForPut(ENGINE, {}, held, 'host')).toEqual({ apiKey: '', env: { ANTHROPIC_API_KEY: '' } });
  });

  it('sends a typed key where the form holds it', () => {
    expect(agentConfigForPut(ENGINE, { env: { ANTHROPIC_API_KEY: 'sk-new' } }, {}, 'host')).toEqual({ apiKey: '', env: { ANTHROPIC_API_KEY: 'sk-new' } });
  });

  it('leaves out an env entry taken out of the form, and keeps a declared one that is left empty', () => {
    const held = { env: { ANTHROPIC_API_KEY: KEPT, OTHER_KEY: { $secret: 'host/agent/claude/env.OTHER_KEY' } } };
    expect(agentConfigForPut(ENGINE, { env: {} }, held, 'host')).toEqual({ apiKey: '', env: { ANTHROPIC_API_KEY: '' } });
  });

  it('drops the host-only fields from a record the host does not own', () => {
    expect(agentConfigForPut(ENGINE, { extraArgs: { x: null }, env: { ANTHROPIC_API_KEY: 'k' } }, {}, 'user:ana')).toEqual({ apiKey: '', env: { ANTHROPIC_API_KEY: 'k' } });
  });
});

describe('a kept secret where the schema offers a reference', () => {
  const REFERENCE = (keyword: string): Record<string, unknown> => ({ type: 'object', properties: { [keyword]: { type: 'string' } }, required: [keyword], additionalProperties: false });
  const REFS: EngineRow = {
    ...ENGINE,
    schema: { type: 'object', properties: { env: { type: 'object', additionalProperties: { oneOf: [{ type: 'string' }, { type: 'null' }, REFERENCE('fromEnv'), REFERENCE('$secret')] } } } },
  };
  const held = { env: { ANTHROPIC_API_KEY: KEPT, DEBUG: '1' } };

  it('shows the reference itself', () => {
    expect(agentConfigForForm(held)).toEqual({ env: { ANTHROPIC_API_KEY: KEPT, DEBUG: '1' } });
  });

  it('sends the reference left as it is as "", so the host keeps the secret', () => {
    expect(agentConfigForPut(REFS, agentConfigForForm(held), held, 'host')).toEqual({ env: { ANTHROPIC_API_KEY: '', DEBUG: '1' } });
  });

  it('leaves out a kept env entry taken out of the form, so the host drops it and its secret', () => {
    const two = { env: { DEEPSEEK_API_KEY: { $secret: 'host:agent/pi/env.DEEPSEEK_API_KEY' }, OPENROUTER_API_KEY: { $secret: 'host:agent/pi/env.OPENROUTER_API_KEY' } } };
    const form = agentConfigForForm(two) as { env: Record<string, unknown> };
    delete form.env['DEEPSEEK_API_KEY'];
    expect(agentConfigForPut(REFS, form, two, 'host')).toEqual({ env: { OPENROUTER_API_KEY: '' } });
  });

  it('sends a reference changed to another name, or a typed value, as it is', () => {
    const other = { $secret: 'host:anthropic' };
    expect(agentConfigForPut(REFS, { env: { ANTHROPIC_API_KEY: other } }, held, 'host')).toEqual({ env: { ANTHROPIC_API_KEY: other } });
    expect(agentConfigForPut(REFS, { env: { ANTHROPIC_API_KEY: 'sk-new' } }, held, 'host')).toEqual({ env: { ANTHROPIC_API_KEY: 'sk-new' } });
  });
});

describe('a secret in a list entry', () => {
  const REFERENCE = (keyword: string): Record<string, unknown> => ({ type: 'object', properties: { [keyword]: { type: 'string' } }, required: [keyword], additionalProperties: false });
  // As a Claude record's modelSources: each entry's key is a secret, as text or a reference.
  const SOURCES: EngineRow = {
    ...ENGINE,
    schema: {
      type: 'object',
      properties: {
        modelSources: {
          type: 'array',
          items: {
            type: 'object',
            properties: { fetch: { type: 'string' }, key: { secret: true, oneOf: [{ type: 'string' }, REFERENCE('fromEnv'), REFERENCE('$secret')] } },
            required: ['fetch'],
          },
        },
      },
    },
  };
  const OWN = { $secret: 'host:agent/claude/modelSources.0.key' };
  const held = { modelSources: [{ fetch: 'https://a', key: OWN }, { fetch: 'https://b' }] };

  it('draws the key\'s text as a secret, and says the form has a secret', () => {
    const drawn = engineSchema(SOURCES, held, 'host') as { properties: { modelSources: { items: { properties: { key: { oneOf: Record<string, unknown>[] } } } } } };
    expect(drawn.properties.modelSources.items.properties.key.oneOf[0]).toEqual({ type: 'string', format: SECRET_FORMAT });
    expect(hasSecrets(SOURCES)).toBe(true);
  });

  it('sends a kept key left as it is as "", so the host keeps it', () => {
    const form = agentConfigForForm(held);
    expect(form).toEqual(held);
    expect(agentConfigForPut(SOURCES, form, held, 'host')).toEqual({ modelSources: [{ fetch: 'https://a', key: '' }, { fetch: 'https://b' }] });
  });

  it('sends a typed key, and an entry added after, as they are', () => {
    const form = { modelSources: [{ fetch: 'https://a', key: 'sk-new' }, { fetch: 'https://b' }, { fetch: 'https://c', key: 'sk-c' }] };
    expect(agentConfigForPut(SOURCES, form, held, 'host')).toEqual(form);
  });
});

describe('agentWanted', () => {
  it('trims the top and keeps the icon', () => {
    const icon = { src: 'data:image/svg+xml;base64,eA==' };
    expect(agentWanted(ENGINE, { id: 'claude', owner: 'host', name: ' Claude ', description: '', tags: ['work'], model: '' }, {}, {}, icon)).toEqual({
      icon, id: 'claude', engine: 'claude', owner: 'host', name: 'Claude', description: '', model: '', config: { apiKey: '' },
    });
  });

  it('sends the tags on a host that keeps them, trimmed, without empty lines or repeats', () => {
    const top = { id: 'claude', owner: 'host', name: 'Claude', description: '', tags: [' work ', '', 'claude-a', 'work'], model: '' };
    expect(agentWanted(ENGINE, top, {}, {}, undefined, true).tags).toEqual(['work', 'claude-a']);
  });

  it('sends an empty list when every tag goes, so the host clears them', () => {
    const top = { id: 'claude', owner: 'host', name: 'Claude', description: '', tags: ['', ' '], model: '' };
    expect(agentWanted(ENGINE, top, {}, {}, undefined, true).tags).toEqual([]);
  });
});

describe('topOf', () => {
  it('reads the tags of a made agent, and none for a new one', () => {
    const row = { id: 'claude', engine: 'claude', owner: 'host' as const, name: 'Claude', tags: ['work'], config: {}, state: 'ready' as const };
    expect(topOf(row, 'host').tags).toEqual(['work']);
    expect(topOf(undefined, 'host').tags).toEqual([]);
  });
});

describe('a new record', () => {
  const engine: EngineRow = { ...ENGINE, templates: [{ name: 'Claude Code', description: 'As the host runs it.', model: 'opus', icon: { src: 'data:image/png;base64,eA==' }, config: { outputStyle: 'brief' } }] };

  it('starts from a template, as the template holds it', () => {
    expect(startOf(engine, 0)).toEqual({
      top: { name: 'Claude Code', description: 'As the host runs it.', tags: [], model: 'opus' },
      config: { outputStyle: 'brief' },
      icon: { src: 'data:image/png;base64,eA==' },
    });
  });

  it('starts blank, and takes its id from its name', () => {
    expect(startOf(engine, -1)).toEqual({ top: { name: '', description: '', tags: [], model: '' }, config: {} });
    expect(idFor('Claude Code', 'claude', ['claude-code'])).toBe('claude-code-2');
    expect(idFor('', 'claude', [])).toBe('claude');
  });
});

describe('agentTopSchema', () => {
  const words = { name: 'Name', id: 'ID', idHint: '', owner: 'Owner', description: 'Description', tags: 'Tags', tagsHint: 'Usage can be grouped by these.', model: 'Model', modelHint: 'Leave empty to let the agent choose.' };

  it('draws Tags after the description only on a host that keeps them', () => {
    expect(Object.keys(agentTopSchema([], true, words).properties ?? {})).toEqual(['name', 'owner', 'description', 'model']);
    const schema = agentTopSchema([], true, words, [], true);
    expect(Object.keys(schema.properties ?? {})).toEqual(['name', 'owner', 'description', 'tags', 'model']);
    expect((schema.properties as Record<string, unknown>).tags).toEqual({ type: 'array', title: 'Tags', description: 'Usage can be grouped by these.', items: { type: 'string' } });
  });

  it('lists the models with no empty choice, which the form adds itself', () => {
    const schema = agentTopSchema([{ value: 'host', label: 'Host' }], true, words, [{ value: 'opus', label: 'Opus' }, { value: 'sonnet', label: 'Sonnet' }]);
    const model = (schema.properties as Record<string, { enum?: string[]; description?: string }>).model;
    expect(model?.enum).toEqual(['opus', 'sonnet']);
    expect(model?.description).toBe(words.modelHint);
  });
});

describe('a kept secret in a list whose schema offers no reference', () => {
  // A list of plain text and a list of entries, each holding a reference the host moved to the vault.
  const PLAIN: EngineRow = {
    ...ENGINE,
    schema: { type: 'object', properties: {
      tokens: { type: 'array', items: { type: 'string', secret: true } },
      hooks: { type: 'array', items: { type: 'object', properties: { url: { type: 'string' }, key: { type: 'string' } } } },
    } },
  };
  const held = {
    tokens: [{ $secret: 'host:agent/claude/tokens.0' }],
    hooks: [{ url: 'https://a', key: { $secret: 'host:agent/claude/hooks.0.key' } }, { url: 'https://b' }],
  };

  it('shows each reference as it is and draws the field as a secret, naming none for every entry', () => {
    expect(agentConfigForForm(held)).toEqual(held);
    const drawn = engineSchema(PLAIN, held, 'host') as { properties: { tokens: { items: Record<string, unknown> }; hooks: { items: { properties: Record<string, Record<string, unknown>> } } } };
    expect(drawn.properties.tokens.items).toEqual({ type: 'string', secret: true, format: SECRET_FORMAT });
    expect(drawn.properties.hooks.items.properties.key).toEqual({ type: 'string', format: SECRET_FORMAT });
    expect(drawn.properties.hooks.items.properties.url).toEqual({ type: 'string' });
  });

  it('sends each reference left as it is as "", so the host keeps it', () => {
    expect(agentConfigForPut(PLAIN, agentConfigForForm(held), held, 'host')).toEqual({
      tokens: [''],
      hooks: [{ url: 'https://a', key: '' }, { url: 'https://b' }],
    });
  });
});
