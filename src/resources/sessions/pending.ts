import type { PendingMessage } from '@microsoft/agent-host-protocol';

/** What `pendingOf` returns: the queue split into what waits and what steers. */
export interface PendingSplit {
  queued: PendingMessage[];
  steering: PendingMessage | undefined;
}

/**
 * The chat's pending messages, split into queued and steering.
 *
 * The 1.1.0 `chatReducer` stores steering and queued input in one
 * `queuedMessages` list, marked by `PendingMessage.kind`, and mirrors the
 * steering entry in `steeringMessage`. A 1.0.0 host keeps queued entries in
 * `queuedMessages` with no `kind`, and the steering entry only in
 * `steeringMessage`. The split reads a steering entry by `kind` when one is
 * there, and falls back to the given `steering`, so a steering message shows
 * once from either host.
 */
export function pendingOf(queued: PendingMessage[] | undefined, steering: PendingMessage | undefined): PendingSplit {
  const held = queued ?? [];
  const steered = held.find((one) => one.kind === 'steering') ?? steering;
  const waiting = held.filter((one) => one.kind === undefined || one.kind === 'queued');
  return { queued: waiting, steering: steered };
}
