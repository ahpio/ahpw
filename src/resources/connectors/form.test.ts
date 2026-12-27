import { describe, expect, it } from 'vitest';
import type { AdapterRow } from '../../bridges/connectors.js';
import type { ListedUser } from '../../bridges/people.js';
import { adapterGroups, adapterSchema, capabilityGroups, configForPut, configForSignIn, foreignSecrets, holds, ID_PATTERN, inputForPut, inputSchema, idFor, ownerChoices, secretFields, signedInOf, signInFills, slugOf, SECRET_FORMAT, SECRET_HELD, SECRET_OTHERS, tagsForPut, topSchema } from './form.js';
import { yamlOf, yamlProblem } from '../editor/yamlView.js';

const SCHEMA = { type: 'object', properties: { bot: { type: 'string' }, secret: { type: 'string', writeOnly: true } }, required: ['secret'] };
const WEBHOOK: AdapterRow = { name: 'webhook', title: 'Webhook', description: 'Calls in.', schema: SCHEMA, capabilities: [], plugin: 'webhook' };
const OWNER_WORDS = { me: 'Me', team: (team: string) => `Team ${team}`, user: (user: string) => `User ${user}`, host: 'The host' };
const TOP_WORDS = { id: 'Id', idHint: '', title: 'Title', titleHint: '', owner: 'Owner', tags: 'Tags', tagsHint: '' };

const user = (grants: string[], memberships: string[] = []): ListedUser => ({ id: 'ana', grants, memberships } as unknown as ListedUser);
const values = (grants: string[], memberships: string[] = []): string[] =>
  ownerChoices('user:ana', user(grants, memberships), OWNER_WORDS).map((one) => one.value);

describe('topSchema', () => {
  it('draws the title before the id on a new connector', () => {
    const schema = topSchema([{ value: 'host', label: 'The host' }], false, TOP_WORDS);
    expect(Object.keys(schema.properties ?? {})).toEqual(['title', 'id', 'owner']);
    expect(schema.required).toEqual(['id', 'owner']);
  });

  it('leaves the id out once made', () => {
    const schema = topSchema([], true, TOP_WORDS);
    expect(Object.keys(schema.properties ?? {})).toEqual(['title', 'owner']);
  });

  it('draws Tags after the owner only on a host that keeps them', () => {
    expect(Object.keys(topSchema([], true, TOP_WORDS, true).properties ?? {})).toEqual(['title', 'owner', 'tags']);
    expect(Object.keys(topSchema([], false, TOP_WORDS, true).properties ?? {})).toEqual(['title', 'id', 'owner', 'tags']);
  });
});

describe('tagsForPut', () => {
  it('trims each tag and drops the empty ones and the repeats', () => {
    expect(tagsForPut([' ops ', '', 'eu', 'ops', '  '])).toEqual(['ops', 'eu']);
  });
});

describe('idFor', () => {
  it('makes a slug of the title, without accents, starting with a letter', () => {
    expect(slugOf('Vendas GPT')).toBe('vendas-gpt');
    expect(slugOf('  Atenção ao Cliente! ')).toBe('atencao-ao-cliente');
    expect(slugOf('2026 Bot')).toBe('bot');
    expect(slugOf('🤖')).toBe('');
  });

  it('takes the adapter name while the title gives none, and skips a taken id', () => {
    expect(idFor('', 'openai', [])).toBe('openai');
    expect(idFor('Vendas GPT', 'openai', ['vendas-gpt'])).toBe('vendas-gpt-2');
    expect(idFor('Vendas', '', [])).toBe('');
  });

  it('keeps every id it makes within the id pattern', () => {
    expect(ID_PATTERN.test(idFor('A'.repeat(80), 'openai', []))).toBe(true);
    expect(ID_PATTERN.test(idFor('x'.repeat(80), 'openai', ['x'.repeat(36)]))).toBe(true);
  });
});

describe('adapterGroups', () => {
  const ai = (name: string, title: string, plugin: string, description = ''): AdapterRow => ({ ...WEBHOOK, name, title, plugin, description });
  const label = (plugin: string): string => ({ host: 'The host', activepieces: 'Activepieces', webhook: 'Webhook' })[plugin] ?? plugin;
  const all = [ai('slack', 'Slack', 'activepieces'), WEBHOOK, ai('openai', 'OpenAI', 'host', 'An OpenAI account.'), ai('airtable', 'Airtable', 'activepieces'), ai('anthropic', 'Anthropic', 'host')];

  it('puts the host first, then plugins by title, each by title', () => {
    expect(adapterGroups(all, label).map((group) => [group.label, group.adapters.map((one) => one.name)])).toEqual([
      ['The host', ['anthropic', 'openai']],
      ['Activepieces', ['airtable', 'slack']],
      ['Webhook', ['webhook']],
    ]);
  });

  it('keeps the adapters whose title, description or plugin holds the search', () => {
    expect(adapterGroups(all, label, 'op').flatMap((group) => group.adapters.map((one) => one.name))).toEqual(['anthropic', 'openai']);
    expect(adapterGroups(all, label, 'account').flatMap((group) => group.adapters.map((one) => one.name))).toEqual(['openai']);
    expect(adapterGroups(all, label, 'ACTIVE').flatMap((group) => group.adapters.map((one) => one.name))).toEqual(['airtable', 'slack']);
  });
});

describe('capabilityGroups', () => {
  const cap = (type: string, title = type): AdapterRow['capabilities'][number] => ({ type, name: type, title, description: '' });
  const ai = (name: string, title: string, plugin: string, capabilities: AdapterRow['capabilities']): AdapterRow => ({ ...WEBHOOK, name, title, plugin, description: '', capabilities });
  const all = [
    ai('openai', 'OpenAI', 'host', [cap('models', 'Serves models')]),
    ai('anthropic', 'Anthropic', 'host', [cap('models', 'Serves models')]),
    ai('slack', 'Slack', 'activepieces', [cap('action'), cap('action'), cap('receive')]),
    ai('hook', 'Hook', 'webhook', [cap('receive')]),
    ai('bare', 'Bare', 'activepieces', []),
  ];
  const words: Record<string, string> = { action: 'Actions', receive: 'Receives' };
  const typeLabel = (type: string, title: string): string => words[type] ?? title;
  const plugin = (one: string): string => ({ host: 'The host', activepieces: 'Activepieces' })[one] ?? one;

  it('puts an adapter under each type it declares, once each, heads an unknown type by the host\'s title, and closes with those that declare none', () => {
    expect(capabilityGroups(all, typeLabel, plugin, 'No capability').map((group) => [group.label, group.adapters.map((one) => one.name)])).toEqual([
      ['Actions', ['slack']],
      ['Receives', ['hook', 'slack']],
      ['Serves models', ['anthropic', 'openai']],
      ['No capability', ['bare']],
    ]);
  });

  it('keeps the adapters whose title, description or plugin holds the search', () => {
    expect(capabilityGroups(all, typeLabel, plugin, 'No capability', 'host').flatMap((group) => group.adapters.map((one) => one.name))).toEqual(['anthropic', 'openai']);
  });

  it('keeps every adapter of a group whose heading or type holds the search, under that group only', () => {
    expect(capabilityGroups(all, typeLabel, plugin, 'No capability', 'models').map((group) => [group.label, group.adapters.map((one) => one.name)])).toEqual([['Serves models', ['anthropic', 'openai']]]);
    expect(capabilityGroups(all, typeLabel, plugin, 'No capability', 'receive').map((group) => [group.label, group.adapters.map((one) => one.name)])).toEqual([['Receives', ['hook', 'slack']]]);
  });
});

describe('ownerChoices', () => {
  it('offers a person with connector:put themself and each team they are on', () => {
    expect(values(['connector:put'], ['ops:*', 'dev', 'ops'])).toEqual(['user:ana', 'team:dev', 'team:ops']);
  });

  it('offers the host only beside connector:host', () => {
    expect(values(['connector:put', 'connector:host'])).toEqual(['user:ana', 'host']);
    expect(values(['connector:host'])).toEqual([]);
  });

  it('offers a person without connector:put nothing, their own included', () => {
    expect(values([], ['ops'])).toEqual([]);
  });

  it('reads `*:*`, `*:<operation>` and `<subject>:*` as holding a grant', () => {
    expect(values(['*:*'])).toEqual(['user:ana', 'host']);
    expect(values(['connector:*'])).toEqual(['user:ana', 'host']);
    expect(values(['*:put'])).toEqual(['user:ana']);
  });

  it('offers a root connection the host, then every user and every team', () => {
    expect(ownerChoices(undefined, undefined, OWNER_WORDS).map((one) => one.value)).toEqual(['host']);
    expect(ownerChoices(undefined, undefined, OWNER_WORDS, undefined, { users: ['softov', 'ana'], teams: ['vendas'] })).toEqual([
      { value: 'host', label: 'The host' },
      { value: 'user:ana', label: 'User ana' },
      { value: 'user:softov', label: 'User softov' },
      { value: 'team:vendas', label: 'Team vendas' },
    ]);
  });

  it('keeps the current owner among them', () => {
    expect(ownerChoices('user:ana', user(['connector:put']), OWNER_WORDS, 'user:bo')).toEqual([{ value: 'user:ana', label: 'Me' }, { value: 'user:bo', label: 'User bo' }]);
  });
});

describe('holds', () => {
  it('is ahpd\'s rule: the grant, or a wildcard in either place', () => {
    expect(holds(['connector:list'], 'connector:list')).toBe(true);
    expect(holds(['connector:all'], 'connector:list')).toBe(false);
  });
});

describe('secrets', () => {
  const OWN = { $secret: 'host:connector/hook/secret' };

  it('finds writeOnly fields and draws them in the secret format, naming the reference a held one keeps', () => {
    expect(secretFields(SCHEMA)).toEqual(['secret']);
    const drawn = adapterSchema(SCHEMA, { secret: OWN });
    expect(drawn.properties?.secret).toMatchObject({ format: SECRET_FORMAT, [SECRET_HELD]: 'host:connector/hook/secret' });
    expect(adapterSchema(SCHEMA, {}).properties?.secret).toEqual({ type: 'string', writeOnly: true, format: SECRET_FORMAT, [SECRET_OTHERS]: 'refused' });
    // An operation's form leaves to the host which other references a field may name.
    expect(adapterSchema(SCHEMA, {}, [], false).properties?.secret).toEqual({ type: 'string', writeOnly: true, format: SECRET_FORMAT });
  });

  it('keeps a secret field\'s own description', () => {
    const schema = { type: 'object', properties: { token: { type: 'string', secret: true, description: 'From the bot\'s settings.' } } };
    expect(adapterSchema(schema, { token: OWN }).properties?.token?.description).toBe('From the bot\'s settings.');
  });

  it('leaves out the schema\'s own description, which the heading replaces', () => {
    expect(adapterSchema({ ...SCHEMA, description: 'Calls in.' }, {}).description).toBeUndefined();
    expect(adapterSchema({ type: 'object', description: 'Calls in.', properties: { bot: { type: 'string' } } }, {})).toEqual({ type: 'object', properties: { bot: { type: 'string' } } });
  });

  it('round-trips a held reference through the yaml and json views', () => {
    const held = { bot: 'bot://a', secret: OWN };
    const yaml = yamlOf(held);
    expect(yaml).toContain('$secret: host:connector/hook/secret');
    const fromYaml = yamlProblem(yaml).parsed!;
    expect(fromYaml).toEqual(held);
    const fromJson = JSON.parse(JSON.stringify(held, null, 2)) as Record<string, unknown>;
    expect(configForPut(fromYaml, SCHEMA, held)).toEqual({ bot: 'bot://a', secret: '' });
    expect(configForPut(fromJson, SCHEMA, held)).toEqual({ bot: 'bot://a', secret: '' });
  });

  it('sends an unchanged reference and an empty field as "", which keeps the secret', () => {
    expect(configForPut({ bot: 'bot://a', secret: OWN }, SCHEMA, { secret: OWN })).toEqual({ bot: 'bot://a', secret: '' });
    expect(configForPut({ secret: '' }, SCHEMA, { secret: OWN })).toEqual({ secret: '' });
  });

  it('sends typed text as the new secret', () => {
    expect(configForPut({ secret: 'new' }, SCHEMA, { secret: OWN })).toEqual({ secret: 'new' });
    expect(configForPut({ secret: 'new' }, SCHEMA)).toEqual({ secret: 'new' });
  });

  it('leaves out a held secret taken out of the form, so the host drops it', () => {
    expect(configForPut({ bot: 'bot://a' }, SCHEMA, { secret: OWN })).toEqual({ bot: 'bot://a' });
    expect(configForPut({ secret: null }, SCHEMA, { secret: OWN })).toEqual({});
  });

  it('sends a secret nothing holds as "" when it is left out', () => {
    expect(configForPut({ bot: 'bot://a' }, SCHEMA)).toEqual({ bot: 'bot://a', secret: '' });
  });

  it('finds a reference to another vault secret, which the form does not send', () => {
    const other = { $secret: 'host:connector/other/secret' };
    expect(foreignSecrets({ secret: other }, { secret: OWN }, SCHEMA)).toEqual([{ field: 'secret', name: 'host:connector/other/secret' }]);
    expect(foreignSecrets({ secret: other }, {}, SCHEMA)).toEqual([{ field: 'secret', name: 'host:connector/other/secret' }]);
    expect(foreignSecrets({ secret: OWN }, { secret: OWN }, SCHEMA)).toEqual([]);
    expect(foreignSecrets({ secret: 'new' }, { secret: OWN }, SCHEMA)).toEqual([]);
  });

  it('sends a sign-in\'s held secrets as "" too, without the field it fills', () => {
    const schema = { type: 'object', properties: { token: { type: 'string', secret: true }, refresh: { type: 'string', secret: true } } };
    const held = { token: { $secret: 'host:connector/t/token' }, refresh: { $secret: 'host:connector/t/refresh' } };
    expect(configForSignIn(held, schema, 'token', held)).toEqual({ refresh: '' });
  });
});

describe('secretFields', () => {
  it('takes the host\'s rule: secret, or writeOnly with nothing said about secret', () => {
    const schema = { type: 'object', properties: {
      token: { type: 'string', secret: true },
      key: { type: 'string', writeOnly: true },
      shown: { type: 'string', writeOnly: true, secret: false },
      account: { type: 'string' },
    } };
    expect(secretFields(schema)).toEqual(['token', 'key']);
  });
});

describe('the fields a sign-in fills', () => {
  const DEVICE = { type: 'object', required: ['token', 'refresh', 'account', 'region'], properties: {
    token: { type: 'string', secret: true },
    refresh: { type: 'string', secret: true },
    account: { type: 'string' },
    region: { type: 'string' },
  } };

  it('are every secret and the account for a device sign-in, and none for a pasted code', () => {
    expect(signInFills(DEVICE, { title: 'Sign in', field: 'token', flow: 'device', account: 'account' })).toEqual(['token', 'refresh', 'account']);
    expect(signInFills(DEVICE, { title: 'Sign in', field: 'token', flow: 'device' })).toEqual(['token', 'refresh']);
    expect(signInFills(DEVICE, { title: 'Sign in', field: 'token', flow: 'code' })).toEqual([]);
    expect(signInFills(DEVICE, { title: 'Sign in', field: 'token' })).toEqual([]);
  });

  it('are left out of the drawn schema and its required list', () => {
    const drawn = adapterSchema(DEVICE, {}, ['token', 'refresh', 'account']) as { properties: Record<string, unknown>; required: string[] };
    expect(Object.keys(drawn.properties)).toEqual(['region']);
    expect(drawn.required).toEqual(['region']);
  });
});

describe('signedInOf', () => {
  const DEVICE = { title: 'Sign in', field: 'token', flow: 'device' as const, account: 'account' };

  it('names the account once the field holds a value, and nothing before', () => {
    expect(signedInOf({ token: { $secret: 'host:connector/t/token' }, account: 'octocat' }, DEVICE)).toEqual({ account: 'octocat' });
    expect(signedInOf({ token: { $secret: 'host:connector/t/token' } }, DEVICE)).toEqual({});
    expect(signedInOf({ account: 'octocat' }, DEVICE)).toBeUndefined();
  });

  it('reads nothing for a pasted code, whose field a person may type', () => {
    expect(signedInOf({ token: { $secret: 'host:connector/t/token' } }, { title: 'Sign in', field: 'token', flow: 'code' })).toBeUndefined();
  });
});

describe('configForSignIn', () => {
  const KEYED = { type: 'object', properties: { endpoint: { type: 'string' }, key: { type: 'string', writeOnly: true }, secret: { type: 'string', writeOnly: true } } };

  it('drops the field the sign-in fills, sends another empty secret as "", and keeps the plain fields', () => {
    expect(configForSignIn({ endpoint: 'https://x', key: 'typed' }, KEYED, 'key')).toEqual({ endpoint: 'https://x', secret: '' });
  });
});

describe('ID_PATTERN', () => {
  it('takes ahpd\'s slugs', () => {
    expect(ID_PATTERN.test('ci-deploys')).toBe(true);
    expect(ID_PATTERN.test('1ci')).toBe(false);
    expect(ID_PATTERN.test('Ci')).toBe(false);
    expect(ID_PATTERN.test('kind:x')).toBe(false);
  });
});

describe('an operation input with an object field of its own', () => {
  const schema = {
    type: 'object',
    properties: {
      owner: { type: 'string' },
      config: { type: 'object', description: 'its settings', properties: { token: { type: 'string', secret: true }, appId: { type: 'string' } } },
    },
  };
  const held = { owner: 'host', config: { token: { $secret: 'host:connector/ig/token' }, appId: '3' } };

  it('draws a secret one level down as saved', () => {
    const drawn = inputSchema(schema, held) as Record<string, any>;
    expect(drawn.properties.config.properties.token.format).toBe(SECRET_FORMAT);
    expect(drawn.properties.config.properties.token[SECRET_HELD]).toBe('host:connector/ig/token');
    expect(drawn.properties.config.description).toBe('its settings');
    expect(drawn.properties.config.properties.appId.format).toBeUndefined();
  });

  it('sends a kept secret one level down as empty, which keeps it', () => {
    expect(inputForPut(held, schema, held)).toEqual({ owner: 'host', config: { token: '', appId: '3' } });
    expect(inputForPut({ ...held, config: { token: 'new', appId: '3' } }, schema, held)).toEqual({ owner: 'host', config: { token: 'new', appId: '3' } });
  });
});
