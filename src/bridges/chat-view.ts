import type { AhpTransport } from '@microsoft/agent-host-protocol/client';

/** How many newest turns a chat subscribe asks for. */
export const CHAT_VIEW_TURNS = 20;

/**
 * The chat view the page adds to a `subscribe`, and when it goes.
 *
 * `MultiHostClient.subscribe(hostId, uri)` and `HostRuntime.subscribe(uri)`
 * take no view, so a subscribe of a long chat pulls its whole history
 * (microsoft/agent-host-protocol#638). PR 639 forwards a view through the
 * runtime. Until a library release carries it, this transport rewrite adds
 * `view: { turns: CHAT_VIEW_TURNS }` to every `subscribe` of an `ahp-chat:`
 * channel, and leaves a subscribe that already names a view as it came.
 */

/**
 * A `subscribe` request for an `ahp-chat:` channel with
 * `view: { turns: CHAT_VIEW_TURNS }` when it has none; any other frame as it
 * came.
 */
export function windowingChats<T>(message: T): T {
  const body = record(typeof message === 'string' ? parsed(message) : message);
  if (body?.method !== 'subscribe') return message;
  const params = record(body.params);
  if (typeof params?.channel !== 'string' || !params.channel.startsWith('ahp-chat:')) return message;
  if (params.view !== undefined) return message;
  const rewritten = { ...body, params: { ...params, view: { turns: CHAT_VIEW_TURNS } } };
  return (typeof message === 'string' ? JSON.stringify(rewritten) : rewritten) as T;
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** The same transport, with a chat `subscribe` naming a view on its way out. */
export function windowing(inner: AhpTransport): AhpTransport {
  return {
    send: (message) => inner.send(windowingChats(message)),
    close: () => inner.close(),
    recv: () => inner.recv(),
  };
}
