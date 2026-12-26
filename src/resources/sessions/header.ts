/**
 * What the session header counts: the session's terminals and its subagents.
 */

import type { ActiveTurn, BackgroundWork, TerminalInfo, ToolCallState, Turn } from '@microsoft/agent-host-protocol';
import { activityOf, type Activity } from './status.js';
import { durationOf, lineOf, outcomeOf, startedOf } from './tool.js';

/** The terminals a session holds by its claim; the ones only in its folder are found by their directory. */
export function claimedTerminals(terminals: readonly TerminalInfo[], session: string): string[] {
  return terminals.filter((info) => String(info.claim.kind) === 'session' && (info.claim as { session?: string }).session === session).map((info) => info.resource);
}

/**
 * What reading a catalogue of chats needs of one. `SessionSummary.chats` and
 * `SessionState.chats` carry different shapes of the same catalogue, so this
 * takes what both have; a host that sends no status leaves it unknown, which
 * reads as idle.
 */
export interface CatalogChat {
  resource: string;
  title: string;
  origin?: { kind?: unknown } | undefined;
  interactivity?: unknown;
  status?: number | undefined;
}

/** The session's chats a tool call spawned, as their origin says, less the ones the host keeps hidden. */
export function subagentChats<T extends CatalogChat>(chats: readonly T[]): T[] {
  return chats.filter((one) => String(one.origin?.kind) === 'tool' && String(one.interactivity ?? 'full') !== 'hidden');
}

/** Whether a chat is still at work: running, or waiting for an answer. */
export function chatRunning(chat: CatalogChat): boolean {
  const activity = activityOf(chat.status ?? 0);
  return activity === 'running' || activity === 'input';
}

/**
 * The chat a tool call hands work to: its `subagent` content's resource, or
 * the `subagentChatUri` a host puts in its `_meta` when that chat is another
 * session's, as a bot chat's call to its back session is.
 */
export function linkOf(call: ToolCallState): string | undefined {
  const content = 'content' in call && Array.isArray(call.content) ? call.content as unknown as { type?: string; resource?: unknown }[] : [];
  const linked = content.find((item) => item.type === 'subagent' && typeof item.resource === 'string')?.resource;
  if (typeof linked === 'string') return linked;
  const meta = (call._meta as Record<string, unknown> | undefined)?.['subagentChatUri'];
  return typeof meta === 'string' && meta !== '' ? meta : undefined;
}

/**
 * One subagent, as the chat it was spawned from already says: the chat its
 * work is in, what it is called, the state that chat is in, whether it still
 * runs, and what its call tells without that chat being read.
 */
export interface Subagent {
  chat: string;
  title: string;
  /** The state of its chat, as the sessions list reads a status; a subagent only a call names is read from the call. */
  state: Activity;
  running: boolean;
  /** The one line its call shows: what it was asked, or what it did. */
  note?: string;
  /** When it started, in epoch milliseconds, from its call or from the background row that lists it. */
  since?: number;
  /** How long its call took, in milliseconds, when the host says. */
  took?: number;
}

/** A chat at rest that a call or a background row says is at work still reads as running. */
const lift = (state: Activity, running: boolean): Activity => (running && state === 'idle' ? 'running' : state);

const RUNNING = ['preparing', 'running', 'approval', 'sign-in', 'review'];

/** Every tool call of the loaded turns and the one in flight, with whether it is in the turn in flight. */
function callsOf(turns: readonly Turn[], active: ActiveTurn | undefined): { call: ToolCallState; live: boolean }[] {
  return (active === undefined ? turns : [...turns, active]).flatMap((turn) => turn.responseParts.flatMap((part) => (
    String(part.kind) === 'toolCall' && 'toolCall' in part ? [{ call: part.toolCall, live: turn === active }] : []
  )));
}

/**
 * The chat's subagents, one per chat: each chat its tool calls hand work to,
 * then the session's spawned chats none of them names. A chat woken by
 * several calls, as a bot's back session is once a turn, is one subagent; it
 * runs while a call to it runs in the turn in flight, while its chat says so,
 * or while the chat's `backgroundWork` lists it. A row of another kind, or one
 * without a chat, is skipped.
 */
export function subagentsOf(turns: readonly Turn[], active: ActiveTurn | undefined, chats: readonly CatalogChat[], work?: readonly BackgroundWork[]): Subagent[] {
  const found = new Map<string, Subagent>();
  for (const { call, live } of callsOf(turns, active)) {
    const chat = linkOf(call);
    if (chat === undefined) continue;
    const held = found.get(chat);
    const running = (held?.running ?? false) || (live && RUNNING.includes(outcomeOf(call)));
    // The newest call of a chat says what it is at: a bot's back session is woken once a turn.
    const note = lineOf(call);
    const since = startedOf(call) ?? held?.since;
    const took = durationOf(call) ?? held?.took;
    found.set(chat, {
      chat,
      title: held?.title ?? call.displayName ?? call.toolName,
      state: lift(held?.state ?? 'idle', running),
      running,
      ...(note === '' ? held?.note === undefined ? {} : { note: held.note } : { note }),
      ...(since === undefined ? {} : { since }),
      ...(took === undefined ? {} : { took }),
    });
  }
  for (const one of subagentChats(chats)) {
    const held = found.get(one.resource);
    const running = (held?.running ?? false) || chatRunning(one);
    found.set(one.resource, { ...held, chat: one.resource, title: one.title === '' ? held?.title ?? '' : one.title, state: lift(activityOf(one.status ?? 0), running), running });
  }
  for (const row of work ?? []) {
    const chat = String(row.kind) === 'subagent' && 'chat' in row && typeof row.chat === 'string' && row.chat !== '' ? row.chat : undefined;
    if (chat === undefined) continue;
    const held = found.get(chat);
    const title = held?.title ?? '';
    const started = Date.parse(row.startedAt);
    found.set(chat, {
      ...held,
      chat,
      title: title === '' ? row.label : title,
      state: lift(held?.state ?? 'idle', true),
      running: true,
      ...(Number.isNaN(started) ? {} : { since: held?.since ?? started }),
    });
  }
  return [...found.values()];
}

/**
 * The tool calls of `chat` that hand work to a subagent, each with the
 * subagent's chat: the call's own link, or the spawned chat whose origin names it.
 */
export function subagentCalls(turns: readonly Turn[], active: ActiveTurn | undefined, chats: readonly CatalogChat[], chat: string | undefined): Map<string, string> {
  const out = new Map<string, string>();
  for (const { call } of callsOf(turns, active)) {
    const linked = linkOf(call);
    if (linked !== undefined) out.set(call.toolCallId, linked);
  }
  for (const one of subagentChats(chats)) {
    const origin = one.origin as { chat?: string; toolCallId?: string } | undefined;
    if (origin?.chat === chat && origin?.toolCallId !== undefined && !out.has(origin.toolCallId)) out.set(origin.toolCallId, one.resource);
  }
  return out;
}
