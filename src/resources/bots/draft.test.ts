import { expect, test } from 'vitest';
import type { BotRecord } from './catalogue.js';
import { allowRules, connectorsValid, countValid, draftOf, freeAlias, managerChoices, mayChangeAllow, recordBody, renamedFor, withAgent } from './draft.js';
import { bodyName } from './look.js';

test('a body offers bood\'s name for it, through an old tag too, and nothing for a body bood does not draw', () => {
  expect(bodyName('robot')).toBe('Boppo');
  expect(bodyName(' Semicircle ')).toBe('Jello');
  expect(bodyName('rectangle')).toBe('Brik');
  expect(bodyName('teapot')).toBe('');
});

test('a new bot starts with its body\'s name', () => {
  const draft = draftOf(undefined, []);
  expect(draft.name).toBe(bodyName(draft.body));
});

test('a changed body takes the name along while it is empty or the old body\'s, and keeps one somebody typed', () => {
  expect(renamedFor('Boppo', 'robot', 'cloud')).toBe('Nimbo');
  expect(renamedFor('  ', 'robot', 'cloud')).toBe('Nimbo');
  expect(renamedFor('Boppo', 'robot', 'teapot')).toBe('');
  expect(renamedFor('Ana', 'robot', 'cloud')).toBe('Ana');
});

const BOT: BotRecord = {
  id: 'goo', name: 'Goo', labels: [], body: 'robot', color: 'blue', owner: 'user:ana', workspace: '/bots/goo',
  createdAt: '2026-11-25T00:00:00Z', updatedAt: '2026-11-25T00:00:00Z',
  provider: 'claude', model: 'sonnet', computer: 'box', template: 'plain', connectors: { mail: 'connectors://resend/team-mail' },
};

test('a bot\'s agent, model, computer, connectors, template and folder read back into the form', () => {
  const draft = draftOf(BOT, []);
  expect(draft).toMatchObject({ agent: 'claude', preset: false, model: 'sonnet', computer: 'box', template: 'plain', workspace: '/bots/goo' });
  expect(draft.connectors).toEqual([{ alias: 'mail', target: 'connectors://resend/team-mail' }]);
  expect(draftOf({ ...BOT, preset: 'claude-review' }, [])).toMatchObject({ agent: 'claude-review', preset: true });
});

test('a new bot sends each field it sets and leaves out the ones left at the default', () => {
  const fresh = draftOf(undefined, []);
  expect(recordBody(fresh, true)).not.toHaveProperty('provider');
  const set = { ...fresh, agent: 'claude', model: 'sonnet', computer: 'box', template: 'plain', workspace: '/bots/goo', connectors: [{ alias: 'mail', target: 'connectors://resend/team-mail' }] };
  expect(recordBody(set, true)).toMatchObject({
    provider: 'claude', model: 'sonnet', computer: 'box', template: 'plain', workspace: '/bots/goo', connectors: { mail: 'connectors://resend/team-mail' },
  });
});

test('an edit sends only the fields that changed, and a blank one clears it', () => {
  const start = draftOf(BOT, []);
  const untouched = recordBody({ ...start, name: 'Goo 2' }, false, start);
  for (const key of ['provider', 'preset', 'model', 'computer', 'connectors', 'template', 'workspace', 'owner']) expect(untouched).not.toHaveProperty(key);
  expect(recordBody({ ...start, agent: '', model: '', computer: '', connectors: [] }, false, start)).toMatchObject({ provider: '', model: '', computer: '', connectors: {} });
});

test('a change of agent starts the model again, and clears a preset the bot had', () => {
  const start = draftOf({ ...BOT, preset: 'claude-review' }, []);
  const moved = withAgent(start, 'codex');
  expect(moved).toMatchObject({ agent: 'codex', model: '' });
  expect(recordBody(moved, false, start)).toMatchObject({ provider: 'codex', preset: '', model: '' });
  expect(withAgent(start, start.agent)).toBe(start);
});

test('a connector gets a free alias from its adapter, and an alias the host refuses or that repeats holds the form', () => {
  expect(freeAlias('connectors://resend/team-mail', [])).toBe('resend');
  expect(freeAlias('connectors://resend/other', ['resend'])).toBe('resend-2');
  expect(connectorsValid([{ alias: 'mail', target: 'connectors://resend/a' }])).toBe(true);
  expect(connectorsValid([{ alias: 'Mail!', target: 'connectors://resend/a' }])).toBe(false);
  expect(connectorsValid([{ alias: 'mail', target: 'connectors://resend/a' }, { alias: 'mail', target: 'connectors://resend/b' }])).toBe(false);
});

const LATER: BotRecord = {
  ...BOT,
  permissionMode: 'acceptEdits', folderOnly: true, machineFolder: 'inside', agentsWaiting: true,
  tools: ['bot_update', 'bot_create'], readsGroups: false, reaches: ['owner', 'bot:exo'],
  allow: ['Read', 'Mcp(host/schedule_wakeup)'], manager: 'boss', wakesManager: false, mentionDelay: 2.5, wakeMessages: 30,
};
const LATER_KEYS = ['permissionMode', 'folderOnly', 'tools', 'readsGroups', 'reaches', 'allow', 'manager', 'wakesManager', 'mentionDelay', 'wakeMessages', 'machineFolder', 'agentsWaiting'];

test('the later fields read back into the form as the host sent them', () => {
  expect(draftOf(LATER, [])).toMatchObject({
    permissionMode: 'acceptEdits', folderOnly: true, tools: ['bot_update', 'bot_create'], readsGroups: false,
    reaches: ['owner', 'bot:exo'], allow: 'Read\nMcp(host/schedule_wakeup)', manager: 'boss', wakesManager: false, mentionDelay: '2.5', wakeMessages: '30',
  });
  expect(draftOf(BOT, [])).toMatchObject({ permissionMode: '', folderOnly: false, tools: [], readsGroups: true, reaches: [], allow: '', manager: '', wakesManager: true, mentionDelay: '', wakeMessages: '' });
});

test('an edit that leaves the later fields alone sends none of them back', () => {
  const start = draftOf(LATER, []);
  const body = recordBody({ ...start, name: 'Goo 2', allow: `${start.allow}\n`, tools: ['bot_create', 'bot_update'] }, false, start);
  for (const key of LATER_KEYS) expect(body).not.toHaveProperty(key);
});

test('an edit sends each later field it changed, and a blank one clears it', () => {
  const start = draftOf(LATER, []);
  expect(recordBody({
    ...start, permissionMode: '', folderOnly: false, tools: [], readsGroups: true, reaches: [], allow: '', manager: '', wakesManager: true, mentionDelay: '', wakeMessages: '',
  }, false, start)).toMatchObject({
    permissionMode: '', folderOnly: false, tools: [], readsGroups: true, reaches: [], allow: [], manager: '', wakesManager: true, mentionDelay: '', wakeMessages: '',
  });
  expect(recordBody({ ...start, tools: ['group_create', 'bot_create'], mentionDelay: ' 4 ', allow: 'Read\n\n Shell(npm test) \nRead' }, false, start)).toMatchObject({
    tools: ['bot_create', 'group_create'], mentionDelay: 4, allow: ['Read', 'Shell(npm test)'],
  });
});

test('a new bot sends the later fields it sets and leaves out the ones at their default', () => {
  const fresh = draftOf(undefined, []);
  const plain = recordBody(fresh, true);
  for (const key of LATER_KEYS) expect(plain).not.toHaveProperty(key);
  expect(recordBody({ ...fresh, permissionMode: 'auto', folderOnly: true, tools: ['post_message'], readsGroups: false, manager: 'boss', wakeMessages: '5' }, true)).toMatchObject({
    permissionMode: 'auto', folderOnly: true, tools: ['post_message'], readsGroups: false, manager: 'boss', wakeMessages: 5,
  });
});

test('a count is blank or at least 1, and a whole one takes no fraction', () => {
  expect(countValid('', true)).toBe(true);
  expect(countValid('2.5', false)).toBe(true);
  expect(countValid('2.5', true)).toBe(false);
  expect(countValid('0', false)).toBe(false);
  expect(countValid('ten', false)).toBe(false);
  expect(allowRules(' Read \n\nRead\nWrite')).toEqual(['Read', 'Write']);
});

test('only the bot\'s owner may change allow: the person, a member of its team or project, or the host', () => {
  const ana = { kind: 'user' as const, principal: 'user:ana', memberships: ['core', 'web:*'] };
  expect(mayChangeAllow('user:ana', ana)).toBe(true);
  expect(mayChangeAllow('', ana)).toBe(true);
  expect(mayChangeAllow('team:core', ana)).toBe(true);
  expect(mayChangeAllow('project:web:site', ana)).toBe(true);
  expect(mayChangeAllow('user:bob', ana)).toBe(false);
  expect(mayChangeAllow('team:web', ana)).toBe(false);
  expect(mayChangeAllow('project:core:site', ana)).toBe(false);
  expect(mayChangeAllow('root:box', ana)).toBe(false);
  expect(mayChangeAllow('user:bob', { kind: 'root', principal: 'root:box' })).toBe(true);
  expect(mayChangeAllow('user:bob', null)).toBe(true);
});

test('a bot works for a bot of its own owner, never itself or one below it', () => {
  const bot = (id: string, owner: string, manager?: string): BotRecord => ({ ...BOT, id, owner, ...(manager === undefined ? {} : { manager }) });
  const bots = [bot('boss', 'user:ana'), bot('goo', 'user:ana', 'boss'), bot('mid', 'user:ana', 'goo'), bot('low', 'user:ana', 'mid'), bot('peer', 'user:ana'), bot('bob', 'user:bob')];
  expect(managerChoices(bots, 'goo', 'user:ana').map((one) => one.id)).toEqual(['boss', 'peer']);
  expect(managerChoices(bots, undefined, 'user:ana').map((one) => one.id)).toEqual(['boss', 'goo', 'mid', 'low', 'peer']);
  const loop = [bot('a', 'user:ana', 'b'), bot('b', 'user:ana', 'a'), bot('c', 'user:ana')];
  expect(managerChoices(loop, 'c', 'user:ana').map((one) => one.id)).toEqual(['a', 'b']);
});
