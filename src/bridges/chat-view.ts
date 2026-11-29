import type { AhpTransport } from '@microsoft/agent-host-protocol/client';

/** How many newest turns a chat subscribe asks for. */
export const CHAT_VIEW_TURNS = 20;

/**
 * The chat window the page adds to a `subscribe` and drops from the handshake,
 * and when the rewrite goes.
 *
 * `MultiHostClient.subscribe(hostId, uri)` and `HostRuntime.subscribe(uri)`
 * take no view, so a subscribe of a long chat pulls its whole history
 * (microsoft/agent-host-protocol#638). PR 639 forwards a view through the
 * runtime. Until a library release carries it, this transport rewrite adds
 * `view: { turns: CHAT_VIEW_TURNS }` to every `subscribe` of an `ahp-chat:`
 * channel, and leaves a subscribe that already names a view as it came.
 *
 * The handshake carries only whole URI lists, with no view, so an
 * `initialize` or a `reconnect` that names a chat asks for its whole history.
 * The rewrite leaves `ahp-chat:` URIs out of `initialSubscriptions` and
 * `subscriptions`; the page subscribes each chat again after the connect, with
 * the view. A handshake part stays until AHP gives the handshake a view.
 */

/**
 * A `subscribe` request for an `ahp-chat:` channel with
 * `view: { turns: CHAT_VIEW_TURNS }` when it has none, and an `initialize` or
 * `reconnect` with its `ahp-chat:` URIs left out; any other frame as it came.
 */
export function windowingChats<T>(message: T): T {
  const body = record(typeof message === 'string' ? parsed(message) : message);
  if (body === null) return message;
  const params = record(body.params);
  const rewritten = body.method === 'subscribe'
    ? chatSubscribe(body, params)
    : body.method === 'initialize'
      ? withoutChats(body, params, 'initialSubscriptions')
      : body.method === 'reconnect'
        ? withoutChats(body, params, 'subscriptions')
        : null;
  if (rewritten === null) return message;
  return (typeof message === 'string' ? JSON.stringify(rewritten) : rewritten) as T;
}

/** The chat subscribe with its view, or null when the frame goes as it came. */
function chatSubscribe(body: Record<string, unknown>, params: Record<string, unknown> | null): Record<string, unknown> | null {
  if (typeof params?.channel !== 'string' || !params.channel.startsWith('ahp-chat:')) return null;
  if (params.view !== undefined) return null;
  return { ...body, params: { ...params, view: { turns: CHAT_VIEW_TURNS } } };
}

/** The handshake with its chat URIs left out, or null when it holds no chat. */
function withoutChats(body: Record<string, unknown>, params: Record<string, unknown> | null, key: 'initialSubscriptions' | 'subscriptions'): Record<string, unknown> | null {
  const list = params?.[key];
  if (!Array.isArray(list) || !list.some((uri) => typeof uri === 'string' && uri.startsWith('ahp-chat:'))) return null;
  return { ...body, params: { ...params, [key]: list.filter((uri) => typeof uri !== 'string' || !uri.startsWith('ahp-chat:')) } };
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

/** The same transport, with a chat `subscribe` naming a view and the handshake leaving chats out. */
export function windowing(inner: AhpTransport): AhpTransport {
  return {
    send: (message) => inner.send(windowingChats(message)),
    close: () => inner.close(),
    recv: () => inner.recv(),
  };
}
