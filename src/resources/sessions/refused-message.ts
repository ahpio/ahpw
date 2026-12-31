import type { Message, StateAction } from '@microsoft/agent-host-protocol';
import { isMessageRefusal, type Refusal } from '../../bridges/refusals.js';

/** A refused message as the chat shows it: what the person wrote, and how it was to go. */
export interface RefusedMessage {
  readonly refusal: Refusal;
  readonly message: Message;
  /** A turn of its own, or a message queued or steering a running turn. */
  readonly kind: 'turn' | 'queued' | 'steering';
}

const NONE: readonly never[] = [];

/** The message a refusal carries, or undefined when it carries none the chat can show again. */
export function refusedMessageOf(refusal: Refusal): RefusedMessage | undefined {
  if (!isMessageRefusal(refusal)) return undefined;
  const message = refusal.action.message as Message | undefined;
  if (message === undefined || message === null || typeof message.text !== 'string') return undefined;
  if (refusal.type === 'chat/turnStarted') return { refusal, message, kind: 'turn' };
  return { refusal, message, kind: refusal.action.kind === 'steering' ? 'steering' : 'queued' };
}

/** A chat's and its session's refusals split the way the chat shows them: messages in the transcript, the rest above the composer. */
export function splitRefusals(chat: readonly Refusal[] | undefined, session: readonly Refusal[] | undefined): { messages: readonly RefusedMessage[]; others: readonly Refusal[] } {
  const messages: RefusedMessage[] = [];
  const others: Refusal[] = [];
  for (const refusal of [...(chat ?? NONE), ...(session ?? NONE)]) {
    const shown = refusedMessageOf(refusal);
    if (shown !== undefined) messages.push(shown);
    else others.push(refusal);
  }
  return { messages: messages.length === 0 ? NONE : messages, others: others.length === 0 ? NONE : others };
}

/**
 * The action that sends a refused message again, as the composer would send
 * it now: a turn of its own while nothing runs, else queued, or steering when
 * it was steering. New ids, since the host saw the old ones.
 */
export function againOf(shown: RefusedMessage, running: boolean, newId: () => string, now: Date): StateAction {
  const { message } = shown;
  if (!running) return { type: 'chat/turnStarted', turnId: newId(), startedAt: now.toISOString(), message } as StateAction;
  return { type: 'chat/pendingMessageSet', kind: shown.kind === 'steering' ? 'steering' : 'queued', id: newId(), message } as StateAction;
}
