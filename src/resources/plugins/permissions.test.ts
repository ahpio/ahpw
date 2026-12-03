import { describe, expect, it } from 'vitest';
import type { GrantCatalog } from '../../bridges/grants.js';
import { grantsBySubject } from './permissions.js';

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
