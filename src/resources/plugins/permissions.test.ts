import { describe, expect, it } from 'vitest';
import type { GrantCatalog } from '../../bridges/grants.js';
import type { PluginRow } from '../../bridges/plugins.js';
import { grantsBySubject, grantsInWords, waitsForGrant, withoutGrantLine } from './permissions.js';

const catalog: GrantCatalog = {
  session: { title: 'Sessions', description: 'Workspaces and their chats.', operations: ['state', 'create', 'write'], groups: { read: ['state'], write: ['create', 'write'] } },
  chat: { title: 'Chats', description: 'Turns in a session.', operations: ['turns', 'create', 'send'], groups: { read: ['turns'], write: ['create', 'send'] } },
};

describe('grantsBySubject', () => {
  it('names each subject with the catalog\'s words, in the catalog\'s order, its operations as written', () => {
    const groups = grantsBySubject(['chat:send', 'session:create', 'chat:turns', 'session:state'], catalog);
    expect(groups).toEqual([
      { subject: 'session', title: 'Sessions', description: 'Workspaces and their chats.', operations: ['create', 'state'] },
      { subject: 'chat', title: 'Chats', description: 'Turns in a session.', operations: ['send', 'turns'] },
    ]);
  });

  it('puts a wildcard subject first and names a subject the catalog lacks as written', () => {
    const groups = grantsBySubject(['bot:read', '*:read', 'session:*'], catalog);
    expect(groups.map((one) => [one.subject, one.title, one.operations])).toEqual([
      ['*', '*', ['read']],
      ['session', 'Sessions', ['*']],
      ['bot', 'bot', ['read']],
    ]);
  });

  it('is nothing for no grants', () => {
    expect(grantsBySubject(undefined, catalog)).toEqual([]);
    expect(grantsBySubject([], catalog)).toEqual([]);
  });
});

describe('grantsInWords', () => {
  it('says each subject in the host\'s words with its operations', () => {
    expect(grantsInWords(['chat:send', 'session:create'], catalog)).toBe('Sessions: create; Chats: send');
    expect(grantsInWords([], catalog)).toBe('');
  });
});

const row = (extra: Partial<PluginRow>): PluginRow => ({ spec: 'webhook', name: 'webhook', state: 'ready', ...extra });
const LINE = { level: 'error' as const, text: 'plugin webhook: its manifest asks for session:create, which its entry does not grant; allow them on the plugin\'s page in a client' };
const OTHER = { level: 'warning' as const, text: 'no logo' };

describe('waitsForGrant', () => {
  it('is a ready plugin whose entry lacks a grant its manifest asks for', () => {
    expect(waitsForGrant(row({ ungranted: ['session:create'] }))).toBe(true);
    expect(waitsForGrant(row({}))).toBe(false);
    expect(waitsForGrant(row({ ungranted: [] }))).toBe(false);
    // A plugin with a problem of its own keeps saying it.
    expect(waitsForGrant(row({ state: 'error', ungranted: ['session:create'] }))).toBe(false);
  });
});

describe('withoutGrantLine', () => {
  it('drops ahpd\'s grant line while the row says the grants itself, and keeps every other alert', () => {
    expect(withoutGrantLine([LINE, OTHER], row({ ungranted: ['session:create'] }))).toEqual([OTHER]);
  });

  it('keeps every alert once nothing is ungranted', () => {
    expect(withoutGrantLine([LINE, OTHER], row({}))).toEqual([LINE, OTHER]);
    expect(withoutGrantLine(undefined, row({}))).toEqual([]);
  });
});
