/**
 * The chats a session holds besides the one its row stands for: its nested
 * sessions, as VS Code's sessions list calls them. The list draws one row per
 * nested chat under the session's own row, and each opens the session on that
 * chat.
 */

import type { ChangesSummary, SessionStatus } from '@microsoft/agent-host-protocol';
import { refKey } from '../../bridges/hosts.js';

/**
 * What a nested row needs of a chat. `SessionSummary.chats` and
 * `SessionState.chats` carry different shapes of the same catalog, so this
 * takes what both have.
 */
export interface NestedChat {
  resource: string;
  title: string;
  origin?: { kind?: unknown } | undefined;
  interactivity?: unknown;
  status?: SessionStatus | undefined;
  changes?: ChangesSummary | undefined;
}

/** A chat a person can open: not hidden, and not one a tool call spawned for a subagent. */
const own = (chat: NestedChat): boolean =>
  String(chat.origin?.kind) !== 'tool' && String(chat.interactivity ?? 'full') !== 'hidden';

/**
 * The chat a session's own row stands for: the one the host sends input to
 * with none chosen, else the first the catalog lists. Undefined when the
 * session says no chat a person can open.
 */
export function mainChat(chats: readonly NestedChat[] | undefined, defaultChat: string | undefined): NestedChat | undefined {
  const opens = (chats ?? []).filter(own);
  return opens.find((chat) => chat.resource === defaultChat) ?? opens[0];
}

/**
 * The session's nested chats, in the catalog's order: the ones a person can
 * open, less the one the session's own row already stands for. Empty for a
 * session with one chat, which then nests nothing.
 */
export function nestedChats(chats: readonly NestedChat[] | undefined, defaultChat: string | undefined): NestedChat[] {
  const main = mainChat(chats, defaultChat);
  return (chats ?? []).filter((chat) => own(chat) && chat.resource !== main?.resource);
}

/**
 * A nested row's key: the session's `refKey` with the chat's URI after it, so
 * one key says which chat of which session on which host a row opens.
 */
export const chatRowKey = (host: string, session: string, chat: string): string => `${refKey(host, session)}\u0000${chat}`;

/** The session and chat a nested row's key names, or null for a key that names no chat. */
export function chatOfRowKey(key: string): { host: string; session: string; chat: string } | null {
  const first = key.indexOf('\u0000');
  if (first < 0) return null;
  const second = key.indexOf('\u0000', first + 1);
  if (second < 0) return null;
  return { host: key.slice(0, first), session: key.slice(first + 1, second), chat: key.slice(second + 1) };
}
