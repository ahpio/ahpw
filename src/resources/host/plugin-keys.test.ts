import { describe, expect, it } from 'vitest';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { pluginSchema, pluginValues, splitSave } from './plugin-keys.js';

const offers: Offers = {
  ...NO_OFFERS,
  methods: ['x-ahpd/plugins/options', 'x-ahpd/plugins/enable', 'x-ahpd/plugins/disable'],
  channels: ['x-ahpd-plugins'],
  channelGrants: { 'x-ahpd-plugins': 'plugin:list' },
  methodGrants: { 'x-ahpd/plugins/options': 'plugin:options', 'x-ahpd/plugins/enable': 'plugin:enable', 'x-ahpd/plugins/disable': 'plugin:disable' },
};

const schema = {
  type: 'object' as const,
  properties: {
    port: { type: 'number' },
    'plugins.bot': {
      type: 'object',
      title: 'bot',
      description: 'Whether this plugin is loaded.',
      properties: { enabled: { type: 'boolean' }, options: { type: 'object', properties: { root: { type: 'string' } } } },
    },
  },
};
const held = { port: 9187, 'plugins.bot': { enabled: true, options: { root: '~/.bots' } } };

const bot = (grants: readonly string[] | null) => pluginSchema(schema, held, offers, grants).properties?.['plugins.bot'];

describe('pluginSchema', () => {
  it('leaves no plugin key without the plugins list grant', () => {
    expect(Object.keys(pluginSchema(schema, held, offers, ['config:change']).properties ?? {})).toEqual(['port']);
    expect(Object.keys(pluginValues(held, offers, ['config:change']))).toEqual(['port']);
  });

  it('locks options and enabled with the list grant only, and says so', () => {
    const field = bot(['plugin:list']);
    expect(field?.properties?.options?.readOnly).toBe(true);
    expect(field?.properties?.enabled?.readOnly).toBe(true);
    expect(field?.description).toBe("You can see this plugin's settings but not change them.\n\nWhether this plugin is loaded.");
  });

  it('opens options with plugin:options, and enabled only with the grant that turns it the other way', () => {
    expect(bot(['plugin:list', 'plugin:options'])?.properties?.options?.readOnly).toBeUndefined();
    expect(bot(['plugin:list', 'plugin:options'])?.properties?.enabled?.readOnly).toBe(true);
    expect(bot(['plugin:list', 'plugin:enable'])?.properties?.enabled?.readOnly).toBe(true);
    expect(bot(['plugin:list', 'plugin:disable'])?.properties?.enabled?.readOnly).toBeUndefined();
  });

  it('leaves every plugin key open when nothing is held back', () => {
    const field = bot(null);
    expect([field?.properties?.options?.readOnly, field?.properties?.enabled?.readOnly, field?.description]).toEqual([undefined, undefined, 'Whether this plugin is loaded.']);
    expect(pluginValues(held, offers, null)).toBe(held);
  });

  it('follows a host that names no grant: the list is open, and a method needs only to be offered', () => {
    const older: Offers = { ...offers, channelGrants: {}, methodGrants: {}, methods: ['x-ahpd/plugins/disable'] };
    const field = pluginSchema(schema, held, older, []).properties?.['plugins.bot'];
    expect(field?.properties?.options?.readOnly).toBe(true);
    expect(field?.properties?.enabled?.readOnly).toBeUndefined();
  });
});

describe('splitSave', () => {
  it('sends host keys apart from each changed option and a turn on or off', () => {
    const values = { port: 9200, 'plugins.bot': { enabled: false, options: { root: '/srv/bots', askIn: 'own' } } };
    expect(splitSave({ port: 9200, 'plugins.bot': values['plugins.bot'] }, held, values)).toEqual({
      host: { port: 9200 },
      plugins: [{ id: 'bot', options: { root: '/srv/bots', askIn: 'own' }, enabled: false }],
    });
  });

  it('takes an option out with undefined', () => {
    const values = { ...held, 'plugins.bot': { enabled: true, options: {} } };
    expect(splitSave({ 'plugins.bot': values['plugins.bot'] }, held, values).plugins).toEqual([{ id: 'bot', options: { root: undefined } }]);
  });

  it('leaves out a plugin key the edit took out', () => {
    expect(splitSave({ 'plugins.bot': null }, held, { port: 9187 })).toEqual({ host: {}, plugins: [] });
  });
});
