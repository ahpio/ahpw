import { expect, test } from 'vitest';
import type { ChatSummary } from '@microsoft/agent-host-protocol';
import { subagentCount, subagentsOf, type Subagent } from './header.js';
import { changedLines, subagentRows } from './subagents.js';

const chats = [
  { resource: 'c://main', title: 'Main', status: 0, origin: { kind: 'user' } },
  { resource: 'c://worker', title: 'Explore the repo', status: 8, activity: 'Reading files', origin: { kind: 'tool', chat: 'c://main', toolCallId: 't1' }, changes: { additions: 4, deletions: 1 }, modifiedAt: '2026-12-26T09:00:00Z' },
  { resource: 'c://done', title: '', status: 32, origin: { kind: 'tool', chat: 'c://main', toolCallId: 't2' } },
  { resource: 'c://quiet', title: 'Hidden', status: 8, origin: { kind: 'tool', chat: 'c://main', toolCallId: 't3' }, interactivity: 'hidden' },
] as unknown as ChatSummary[];

test('a row takes the facts of its chat from the catalogue, and its place names one with no title', () => {
  const rows = subagentRows(subagentsOf([], undefined, chats), chats);
  expect(rows.map((one) => [one.chat, one.at, one.state, one.running])).toEqual([
    ['c://worker', 1, 'running', true],
    ['c://done', 2, 'idle', false],
  ]);
  expect(rows[0]!.doing).toBe('Reading files');
  expect(rows[0]!.changes).toEqual({ additions: 4, deletions: 1 });
  expect(rows[0]!.modifiedAt).toBe('2026-12-26T09:00:00Z');
  // A chat at rest says nothing of what it is doing, and the host counted no changes.
  expect(rows[1]).not.toHaveProperty('doing');
  expect(rows[1]).not.toHaveProperty('changes');
});

test('a subagent whose chat the catalogue does not hold still makes a row', () => {
  const subagents: Subagent[] = [{ chat: 'ahp-chat://other/back', title: 'Worked', state: 'running', running: true }];
  expect(subagentRows(subagents, chats)).toEqual([{ chat: 'ahp-chat://other/back', title: 'Worked', state: 'running', running: true, at: 1 }]);
});

test('changed lines are left out while the host counts none', () => {
  expect(changedLines(undefined)).toBeUndefined();
  expect(changedLines({ additions: 0, deletions: 0 })).toBeUndefined();
  expect(changedLines({ additions: 3 })).toEqual({ added: 3, removed: 0 });
});

test('a session counts its subagents from its own catalogue, the hidden ones left out', () => {
  expect(subagentCount(chats)).toEqual({ total: 2, running: 1 });
  expect(subagentCount(undefined)).toEqual({ total: 0, running: 0 });
  // A host that sends no status leaves a chat unknown, which counts as at rest.
  expect(subagentCount([{ resource: 'c://a', title: '', origin: { kind: 'tool' } }])).toEqual({ total: 1, running: 0 });
});
