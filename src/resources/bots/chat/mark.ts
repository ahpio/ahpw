/**
 * A chat with a bot: a session whose `_meta` carries the bot's mark. A
 * session is a chat because of the mark, whatever its provider. The chat
 * shows only what is said: the person's messages, the bot's text and files,
 * its questions and the approvals it waits on, and notices; the bot's other
 * tools and thinking stay in its own work.
 */

import type { ActiveTurn, MessageAttachment, ResponsePart, SessionInputRequest, Turn } from '@microsoft/agent-host-protocol';

/** Who a chat is with, as the `_meta` of its session and its chat names the bot. */
export interface BotMark {
  /** The bot's slug. */
  bot: string;
  name: string;
  /** A colour name, or `#rrggbb`. */
  color?: string;
  labels: string[];
  body: string;
  /** `direct` for one person and one bot. */
  kind: string;
}

function bag(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}
const text = (value: unknown): string | undefined => (typeof value === 'string' && value !== '' ? value : undefined);

/** The key of `_meta` a host puts a bot's mark under, as `@ahpd/bot` writes it. */
const MARK = 'ahpd.bot';

/** The bot's mark in a session's or a chat's `_meta`, or undefined for one that is not a chat with a bot. */
export function botMarkOf(meta: unknown): BotMark | undefined {
  const held = bag(bag(meta)?.[MARK]);
  const bot = text(held?.id);
  if (held === null || bot === undefined) return undefined;
  const color = text(held.color);
  return {
    bot,
    name: text(held.name) ?? bot,
    ...(color === undefined ? {} : { color }),
    labels: Array.isArray(held.labels) ? held.labels.filter((one): one is string => typeof one === 'string') : [],
    body: text(held.body) ?? 'robot',
    kind: text(held.kind) ?? 'direct',
  };
}

/** A file a bot's reply carries. */
export interface ChatFile {
  uri: string;
  name: string;
  contentType?: string;
}

/** One thing the chat shows for a turn, in order. */
export type ChatItem =
  | { kind: 'said'; text: string; attachments: readonly MessageAttachment[] }
  | { kind: 'reply'; texts: string[]; files: ChatFile[]; asks: ResponsePart[] }
  | { kind: 'notice'; text: string; tone: 'quiet' | 'danger' }
  | { kind: 'noReply' };

const fileName = (uri: string): string => decodeURIComponent(uri.replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop() ?? uri) || uri;

/**
 * A turn as the chat shows it: what the person said, then the bot's text and
 * files in bubbles, broken where a notice comes between them. A turn that
 * ended with nothing for the person says so in a notice.
 */
export function chatItems(turn: Turn | ActiveTurn, live: boolean): ChatItem[] {
  const items: ChatItem[] = [];
  const attachments = turn.message.attachments ?? [];
  if (turn.message.text !== '' || attachments.length > 0) items.push({ kind: 'said', text: turn.message.text, attachments });
  let reply: Extract<ChatItem, { kind: 'reply' }> | null = null;
  const replyNow = (): Extract<ChatItem, { kind: 'reply' }> => {
    if (reply === null) {
      reply = { kind: 'reply', texts: [], files: [], asks: [] };
      items.push(reply);
    }
    return reply;
  };
  for (const part of turn.responseParts as readonly ResponsePart[]) {
    switch (String(part.kind)) {
      case 'markdown': {
        const content = 'content' in part && typeof part.content === 'string' ? part.content : '';
        if (content.trim() !== '') replyNow().texts.push(content);
        break;
      }
      case 'contentRef': {
        const uri = 'uri' in part ? String(part.uri) : '';
        if (uri !== '') replyNow().files.push({ uri, name: fileName(uri), ...('contentType' in part && typeof part.contentType === 'string' ? { contentType: part.contentType } : {}) });
        break;
      }
      case 'inputRequest':
        if ('request' in part) replyNow().asks.push(part);
        break;
      case 'toolCall':
        // Only an approval the person is asked for; the bot's other calls are its own work.
        if ('toolCall' in part && (part.toolCall.status === 'pending-confirmation' || part.toolCall.status === 'pending-result-confirmation')) replyNow().asks.push(part);
        break;
      case 'systemNotification': {
        const content = 'content' in part ? part.content : '';
        const said = typeof content === 'string' ? content : bag(content)?.markdown;
        if (typeof said === 'string' && said !== '') items.push({ kind: 'notice', text: said, tone: 'quiet' });
        reply = null;
        break;
      }
      case 'error': {
        const message = 'error' in part ? part.error.message : '';
        if (message !== '') items.push({ kind: 'notice', text: message, tone: 'danger' });
        reply = null;
        break;
      }
      default:
        // Thinking and the rest are the bot's own work, not the chat.
        break;
    }
  }
  if (!live && !items.some((item) => item.kind === 'reply' || item.kind === 'notice')) items.push({ kind: 'noReply' });
  return items;
}

/** A pending approval or question from the session's `inputNeeded` not already drawn on the Front turn. */
export interface SessionAsk {
  id: string;
  chat: string;
  turnId: string;
  part: ResponsePart;
}

/**
 * Pending approvals and questions on any chat of a bot's session (such as a
 * Back chat or a subagent worker under it) that are not already drawn in the
 * Front's running turn. Deduplicated by tool call or request id so a copy the
 * bot plugin placed on the Front is never shown twice, while an uncopied one
 * (for example under `askIn: 'own'` or after a restart) is still answerable
 * directly from the bot's chat.
 */
export function sessionAsks(inputNeeded: readonly SessionInputRequest[] | undefined, active: ActiveTurn | undefined): SessionAsk[] {
  if (inputNeeded === undefined || inputNeeded.length === 0) return [];
  const shownCalls = new Set<string>();
  const shownQuestions = new Set<string>();
  for (const part of (active?.responseParts ?? []) as readonly ResponsePart[]) {
    if (String(part.kind) === 'toolCall' && 'toolCall' in part
      && (part.toolCall.status === 'pending-confirmation' || part.toolCall.status === 'pending-result-confirmation')) {
      shownCalls.add(part.toolCall.toolCallId);
    } else if (String(part.kind) === 'inputRequest' && 'request' in part) {
      shownQuestions.add(part.request.id);
    }
  }
  const out: SessionAsk[] = [];
  for (const entry of inputNeeded) {
    const kind = String(entry.kind);
    if (kind === 'toolConfirmation' && 'toolCall' in entry && 'turnId' in entry) {
      const toolCallId = entry.toolCall.toolCallId;
      if (shownCalls.has(toolCallId)) continue;
      shownCalls.add(toolCallId);
      out.push({
        id: entry.id,
        chat: entry.chat,
        turnId: entry.turnId,
        part: { kind: 'toolCall', toolCall: entry.toolCall } as unknown as ResponsePart,
      });
    } else if (kind === 'chatInput' && 'request' in entry) {
      const requestId = entry.request.id;
      if (shownQuestions.has(requestId)) continue;
      shownQuestions.add(requestId);
      out.push({
        id: entry.id,
        chat: entry.chat,
        turnId: active?.id ?? '',
        part: { kind: 'inputRequest', request: entry.request } as unknown as ResponsePart,
      });
    }
  }
  return out;
}
