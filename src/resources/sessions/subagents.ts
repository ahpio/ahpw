/**
 * The rows of a session's Subagents view: each subagent of the chat on screen,
 * with what the session's own catalogue already says about its chat.
 */

import type { ChangesSummary, ChatSummary } from '@microsoft/agent-host-protocol';
import type { Subagent } from './header.js';

/** One row: the subagent, its place in the list, and the facts its chat carries. */
export interface SubagentRow extends Subagent {
  /** Its place from 1, which names a subagent whose chat has no title yet. */
  at: number;
  /** What it is doing now, as its chat says; absent while the host sends none. */
  doing?: string;
  /** What its chat changed, where the host counts it. */
  changes?: ChangesSummary;
  /** When its chat last changed. */
  modifiedAt?: string;
}

/**
 * The rows the view draws, in the order the subagents were found: the ones a
 * call named first, then the spawned chats none of them does. Each row takes
 * the facts of its chat from the catalogue, so a row costs no request.
 */
export function subagentRows(subagents: readonly Subagent[], chats: readonly ChatSummary[]): SubagentRow[] {
  const byChat = new Map(chats.map((one) => [one.resource, one]));
  return subagents.map((one, at) => {
    const chat = byChat.get(one.chat);
    const doing = chat?.activity;
    return {
      ...one,
      at: at + 1,
      ...(doing === undefined || doing === '' ? {} : { doing }),
      ...(chat?.changes === undefined ? {} : { changes: chat.changes }),
      ...(chat?.modifiedAt === undefined ? {} : { modifiedAt: chat.modifiedAt }),
    };
  });
}

/** How many lines a chat changed, as its row counts them, or undefined when the host counts none. */
export function changedLines(changes: ChangesSummary | undefined): { added: number; removed: number } | undefined {
  if (changes === undefined) return undefined;
  const added = changes.additions ?? 0;
  const removed = changes.deletions ?? 0;
  return added + removed === 0 ? undefined : { added, removed };
}
