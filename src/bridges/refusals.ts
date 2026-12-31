/**
 * Actions a host refused this page.
 *
 * A host that will not take a dispatched action says so with the action's own
 * envelope, carrying `rejectionReason`. No state takes such an envelope, here
 * or in any client; the page that sent it is the one that has to tell the
 * person, in the host's words. A host sends the refusal to every client of the
 * channel, and the sender may hear it twice (once with the channel, once under
 * its own name), so only the sender's own is kept, and once.
 * https://github.com/microsoft/agent-host-protocol/blob/v1.0.0/docs/specification/subscriptions.md#L140-L143
 */

/** One action of this page the host refused. */
export interface Refusal {
  /** The channel the action was sent on. */
  readonly channel: string;
  /** The client sequence it was sent with, which names it among this page's. */
  readonly clientSeq: number;
  /** The action's type, as `chat/turnStarted`. */
  readonly type: string;
  /** What the host said, as it said it. */
  readonly reason: string;
  /** The action as the host gave it back. */
  readonly action: Record<string, unknown>;
}

/** The actions that carry a message the person wrote: a turn, a queued or a steering message. */
const MESSAGE_TYPES: ReadonlySet<string> = new Set(['chat/turnStarted', 'chat/pendingMessageSet']);

/** Whether a refusal is of a message the person wrote, which the chat shows where the message would have been. */
export const isMessageRefusal = (refusal: Refusal): boolean => MESSAGE_TYPES.has(refusal.type);

type Envelope = {
  channel?: unknown;
  action?: unknown;
  origin?: { clientId?: unknown; clientSeq?: unknown } | undefined;
  rejectionReason?: unknown;
};

/** Whether an envelope is a refusal, whoever sent the action: no state takes one. */
export const isRefused = (envelope: Envelope): boolean => typeof envelope.rejectionReason === 'string';

/** The refusal an envelope says to this page, or null when it took the action or the action was another client's. */
export function refusalOf(envelope: Envelope, clientId: string | undefined): Refusal | null {
  if (!isRefused(envelope) || clientId === undefined) return null;
  const origin = envelope.origin;
  if (origin?.clientId !== clientId || typeof origin.clientSeq !== 'number') return null;
  if (typeof envelope.channel !== 'string' || typeof envelope.action !== 'object' || envelope.action === null) return null;
  const action = envelope.action as Record<string, unknown>;
  return {
    channel: envelope.channel,
    clientSeq: origin.clientSeq,
    type: typeof action.type === 'string' ? action.type : '',
    reason: envelope.rejectionReason as string,
    action,
  };
}

/** The list with `refusal` at its end, or the same list when it holds that refusal already. */
export function withRefusal(list: readonly Refusal[], refusal: Refusal): readonly Refusal[] {
  return list.some((one) => one.clientSeq === refusal.clientSeq) ? list : [...list, refusal];
}

/**
 * The list once the host took an action of this page's of `type`: a refusal of
 * another kind of action, as a config change, goes, since trying it again
 * worked. A refused message stays until the person deals with it.
 */
export function afterAccepted(list: readonly Refusal[], type: string): readonly Refusal[] {
  if (MESSAGE_TYPES.has(type)) return list;
  const kept = list.filter((one) => one.type !== type);
  return kept.length === list.length ? list : kept;
}

/** The list without the refusal sent as `clientSeq`. */
export function withoutRefusal(list: readonly Refusal[], clientSeq: number): readonly Refusal[] {
  const kept = list.filter((one) => one.clientSeq !== clientSeq);
  return kept.length === list.length ? list : kept;
}
