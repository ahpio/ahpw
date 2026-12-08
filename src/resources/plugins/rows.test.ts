import { describe, expect, it } from 'vitest';
import type { ListedPlugin, PluginRow } from '../../bridges/plugins.js';
import { entryKeyOf, listedRows, pluginRows, type PluginEntry, type RowWords } from './rows.js';

const entry = (id: string, row: Partial<PluginRow>): PluginEntry => ({ host: 'h', hostName: 'dev', id, row: { spec: id, name: id, state: 'ready', ...row } });

const WORDS: RowWords = {
  multi: false,
  state: (state) => state,
  loadFailed: 'Did not load',
  failing: 'Has errors',
  category: (category) => (category === '' ? 'Other' : category),
  waiting: 'Waiting for a grant',
  asks: (one) => `Asks for: ${(one.row.ungranted ?? []).join(', ')}`,
  menu: () => [],
};

describe('pluginRows', () => {
  it('lists a ready plugin that waits for a grant under its own group, before Ready, without ahpd\'s long line', () => {
    const line = { level: 'error' as const, text: 'plugin webhook: its manifest asks for session:create, which its entry does not grant; allow them' };
    const rows = pluginRows([
      entry('fine', {}),
      entry('webhook', { ungranted: ['session:create'], alerts: [line] }),
      entry('off', { state: 'disabled' }),
    ], 'state', WORDS);
    expect(rows.map((one) => `${one.group?.label}:${one.title}`)).toEqual(['Waiting for a grant:webhook', 'ready:fine', 'disabled:off']);
    const [waiting] = rows;
    expect(waiting?.dot).toBe('attention');
    expect(waiting?.dotLabel).toBe('Waiting for a grant');
    expect(waiting?.lines).toEqual(['Asks for: session:create']);
    expect(waiting?.tip).toBeUndefined();
  });

  it('marks a row whose list holds a newer version that fits, on its first line', () => {
    const words = { ...WORDS, newer: (one: PluginEntry) => (one.id === 'web' ? '0.10.2 available' : undefined) };
    const rows = pluginRows([entry('web', { version: '0.9.0' }), entry('bot', { version: '1.0.0' })], 'state', words);
    expect(rows.map((one) => one.lines[0])).toEqual(['1.0.0', '0.9.0 \u{00B7} 0.10.2 available']);
  });

  it('keeps a plugin with a problem of its own in its state, and still names what it asks for', () => {
    const [row] = pluginRows([entry('webhook', { state: 'unconfigured', ungranted: ['session:create'] })], 'state', WORDS);
    expect(row?.group?.key).toBe('unconfigured');
    expect(row?.dot).toBe('attention');
    expect(row?.lines).toEqual(['Asks for: session:create']);
  });

  it('carries the manifest\'s icons on its row', () => {
    const icons = [{ src: 'data:image/png;base64,AAAA' }];
    const rows = pluginRows([entry('drawn', { manifest: { icons } }), entry('plain', {})], 'state', WORDS);
    expect(rows.map((one) => one.icons)).toEqual([icons, undefined]);
    expect(rows.every((one) => one.emoji !== undefined)).toBe(true);
  });

  it('puts problems first and disabled plugins last, by state', () => {
    const rows = pluginRows([
      entry('off', { state: 'disabled' }),
      entry('fine', { state: 'ready' }),
      entry('gone', { state: 'missing' }),
      entry('needs', { state: 'unconfigured' }),
      entry('broken', { state: 'error' }),
    ], 'state', WORDS);
    expect(rows.map((one) => one.title)).toEqual(['broken', 'gone', 'needs', 'fine', 'off']);
    expect(rows.map((one) => one.dot)).toEqual(['failed', 'failed', 'attention', 'ok', 'off']);
  });

  it('shows a plugin under each of its categories, and one with none under Other', () => {
    const rows = pluginRows([
      entry('bot', { manifest: { categories: ['channel', 'agent'] } }),
      entry('plain', {}),
      entry('odd', { manifest: { categories: ['zeta'] } }),
    ], 'category', WORDS);
    expect(rows.map((one) => `${one.group?.label}:${one.title}`)).toEqual(['agent:bot', 'channel:bot', 'zeta:odd', 'Other:plain']);
    expect(new Set(rows.map((one) => one.key)).size).toBe(rows.length);
    expect(rows.map((one) => entryKeyOf(one.key))).toEqual(['h\u0000bot', 'h\u0000bot', 'h\u0000odd', 'h\u0000plain']);
  });

  it('names the id under a title, and the problem on its own line', () => {
    const [row] = pluginRows([entry('webhook', { title: 'Webhooks', state: 'error', problem: 'cannot read', manifest: { categories: ['connector'] } })], 'state', WORDS);
    expect(row?.title).toBe('Webhooks');
    expect(row?.lines).toEqual(['webhook \u{00B7} connector', 'cannot read']);
  });

  it('shows the version, and a failed load over the configured state', () => {
    const alerts = [{ level: 'warning' as const, text: 'no logo' }, { level: 'error' as const, text: 'apply threw' }];
    const [row] = pluginRows([entry('bot', { version: '0.14.0', loaded: false, alerts })], 'state', WORDS);
    expect(row?.lines).toEqual(['0.14.0', 'apply threw', 'no logo']);
    expect(row?.dot).toBe('failed');
    expect(row?.dotLabel).toBe('Did not load');
  });

  it('marks a running plugin with an error, and not one with warnings alone', () => {
    const [failing, warned] = pluginRows([
      entry('a', { loaded: true, alerts: [{ level: 'error', text: 'lost the database' }] }),
      entry('b', { loaded: true, alerts: [{ level: 'warning', text: 'no logo' }] }),
    ], 'state', WORDS);
    expect([failing?.dot, failing?.dotLabel]).toEqual(['failed', 'Has errors']);
    expect([warned?.dot, warned?.lines]).toEqual(['ok', ['no logo']]);
  });

  it('starts a row with the host name in a window with every host', () => {
    const [row] = pluginRows([entry('bot', {})], 'state', { ...WORDS, multi: true });
    expect(row?.lines[0]).toBe('dev');
  });
});

describe('listedRows', () => {
  const OURS = 'https://plugins.ahpio.com/v1/plugins.json';
  const THEIRS = 'https://plugins.example.com/v1/plugins.json';
  const words = { multi: false, notInstalled: 'Not installed', install: (): string | undefined => 'Install', busy: () => false, run: () => undefined, menu: () => [] };
  const listed = (more: Partial<ListedPlugin> = {}): ListedPlugin => ({ id: 'webhook', name: 'Webhook', description: 'A URL that talks to a bot.', source: '@ahpd/webhook', marketplace: OURS, versions: [{ version: '0.14.0' }], ...more });

  it('draws each listed plugin with its description, its list and its newest version, and Install', () => {
    const [row] = listedRows([{ host: 'h', hostName: 'Home', plugin: listed() }], words);
    expect(row).toMatchObject({ key: `listed|h|${OURS}|webhook`, title: 'Webhook', lines: ['A URL that talks to a bot.', 'plugins.ahpio.com · 0.14.0'], button: { label: 'Install', busy: false } });
  });

  it('keeps two lists with one id as two rows', () => {
    const rows = listedRows([{ host: 'h', hostName: 'Home', plugin: listed() }, { host: 'h', hostName: 'Home', plugin: listed({ marketplace: THEIRS }) }], words);
    expect(rows.map((row) => row.lines[1])).toEqual(['plugins.ahpio.com · 0.14.0', 'plugins.example.com · 0.14.0']);
  });

  it('leaves out an entry installed from its own list or from none, and keeps one installed from another list', () => {
    const rows = listedRows([
      { host: 'h', hostName: 'Home', plugin: listed({ installed: { id: 'ahpd-webhook', marketplace: OURS } }) },
      { host: 'h', hostName: 'Home', plugin: listed({ id: 'bot', installed: { id: 'ahpd-bot' } }) },
      { host: 'h', hostName: 'Home', plugin: listed({ marketplace: THEIRS, installed: { id: 'ahpd-webhook', marketplace: OURS } }) },
    ], words);
    expect(rows.map((row) => row.key)).toEqual([`listed|h|${THEIRS}|webhook`]);
  });

  it('draws no Install when the host does not install for this reader, and names the host when there are several', () => {
    const [row] = listedRows([{ host: 'h', hostName: 'Home', plugin: listed() }], { ...words, install: () => undefined, multi: true });
    expect(row?.button).toBeUndefined();
    expect(row?.lines[1]).toBe('Home · plugins.ahpio.com · 0.14.0');
  });
});
