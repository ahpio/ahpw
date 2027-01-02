import { expect, test } from 'vitest';
import { allows, offersFromRoot, offersOf } from './offers.js';

const manifest = { type: 'object', properties: { image: { type: 'string' } } };

test('the methods, channels and providers ahpd names, as lists', () => {
  const offers = offersOf({
    'ahpd.methods': [
      { method: 'x-ahpd/computers/create', title: 'Create', description: 'Makes a computer.', grant: 'computer:put' },
      { method: 'x-ahpd/computers/start', title: 'Start', grant: 'computer:write' },
    ],
    'ahpd.channels': [
      { scheme: 'x-ahpd-computers', title: 'Computers', description: 'The computers this host keeps.', grant: 'computer:read' },
      { scheme: 'x-ahpd-bots', title: '', grant: 'bot:read' },
    ],
    'ahpd.resourceProviders': { computer: { title: 'Computers', root: 'computer://', operations: ['list', 'read', 'put'], manifest } },
  });
  expect(offers).toEqual({
    methods: ['x-ahpd/computers/create', 'x-ahpd/computers/start'],
    described: { 'x-ahpd/computers/create': 'Makes a computer.' },
    channels: ['x-ahpd-computers', 'x-ahpd-bots'],
    channelWords: { 'x-ahpd-computers': { title: 'Computers', description: 'The computers this host keeps.' } },
    providers: { computer: { title: 'Computers', root: 'computer://', operations: ['list', 'read', 'put'], manifest } },
    channelGrants: { 'x-ahpd-computers': 'computer:read', 'x-ahpd-bots': 'bot:read' },
    methodGrants: { 'x-ahpd/computers/create': 'computer:put', 'x-ahpd/computers/start': 'computer:write' },
  });
  expect(allows(offers.providers.computer!, 'write')).toBe(true);
  expect(allows(offers.providers.computer!, 'delete')).toBe(false);
});

test('methods and channels as maps, under the bare names an older ahpd sent', () => {
  const offers = offersOf({ methods: { 'x-ahpd/computers/start': {} }, channels: { 'x-ahpd-bots': {} } });
  expect(offers.methods).toEqual(['x-ahpd/computers/start']);
  expect(offers.channels).toEqual(['x-ahpd-bots']);
  expect(offers.described).toEqual({});
  expect(offers.channelWords).toEqual({});
});

test('no _meta, or a provider without a root, offers nothing', () => {
  expect(offersOf(undefined)).toEqual({ methods: [], described: {}, channels: [], channelWords: {}, providers: {} });
  expect(offersOf({ 'ahpd.resourceProviders': { bot: { title: 'Bots' } } }).providers).toEqual({});
});

test('who the connection is, when the host names one', () => {
  expect(offersOf({ 'ahpd.principal': 'user:ana' }).principal).toBe('user:ana');
  expect(offersOf({}).principal).toBeUndefined();
  expect('principal' in offersOf({ 'ahpd.principal': '' })).toBe(false);
});

test('whether the host removes a session artifact', () => {
  expect(offersOf({ 'vscode.removeSessionArtifact': true }).removesArtifacts).toBe(true);
  expect('removesArtifacts' in offersOf({ 'vscode.removeSessionArtifact': 'yes' })).toBe(false);
  expect('removesArtifacts' in offersOf({})).toBe(false);
});

test('whether the host keeps tags', () => {
  expect(offersOf({ 'ahpd.tags': {} }).tags).toBe(true);
  expect('tags' in offersOf({ 'ahpd.tags': true })).toBe(false);
  expect('tags' in offersOf({ 'ahpd.tags': ['a'] })).toBe(false);
  expect('tags' in offersOf({})).toBe(false);
});

test('advertised registerList channels preserve valid display placements and ignore unknown ones', () => {
  const offers = offersOf({
    'ahpd.channels': [
      {
        scheme: 'x-ahpd-contacts',
        title: 'Contacts',
        display: { layout: 'compact', placement: 'primary' },
        kinds: { contact: { title: 'Contact', schema: {}, operations: [] } },
      },
      {
        scheme: 'x-ahpd-flows',
        title: 'Flows',
        display: { layout: 'compact', placement: 'manage' },
        kinds: { flow: { title: 'Flow', schema: {}, operations: [] } },
      },
      {
        scheme: 'x-ahpd-col-todos',
        title: 'Todos',
        emoji: '✅',
        display: { placement: 'hidden' },
        kinds: { todo: { title: 'Todo', emoji: '📋', schema: {}, operations: [] } },
      },
      {
        scheme: 'x-ahpd-other',
        title: 'Other',
        emoji: 'other',
        display: { layout: 'compact', placement: 'bogus' },
        kinds: { other: { title: 'Other', schema: {}, operations: [] } },
      },
    ],
  });
  expect(offers.listChannels?.['x-ahpd-contacts']?.display?.placement).toBe('primary');
  expect(offers.listChannels?.['x-ahpd-flows']?.display?.placement).toBe('manage');
  expect(offers.listChannels?.['x-ahpd-col-todos']?.display?.placement).toBe('hidden');
  expect(offers.listChannels?.['x-ahpd-other']?.display?.placement).toBeUndefined();
  // An emoji is kept when it is one, and left out when it is a word.
  expect(offers.listChannels?.['x-ahpd-col-todos']?.emoji).toBe('✅');
  expect(offers.listChannels?.['x-ahpd-col-todos']?.kinds['todo']?.emoji).toBe('📋');
  expect(offers.listChannels?.['x-ahpd-other']?.emoji).toBeUndefined();
});

test('offers read again from the root state keep what only initialize says', () => {
  const before = { ...offersOf({}), principal: 'user:bob', removesArtifacts: true as const };
  const root = { 'ahpd.channels': [{ scheme: 'x-ahpd-col-todos', title: 'Todos', kinds: { item: { title: 'Item', schema: {}, operations: [] } } }] };
  const after = offersFromRoot(before, root);
  expect(Object.keys(after.listChannels ?? {})).toEqual(['x-ahpd-col-todos']);
  expect(after.channels).toEqual(['x-ahpd-col-todos']);
  expect(after.principal).toBe('user:bob');
  expect(after.removesArtifacts).toBe(true);
  expect(offersFromRoot(undefined, root).principal).toBeUndefined();
});
