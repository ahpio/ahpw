/**
 * The notifications of a plugin of the host that the protocol client drops,
 * such as ahpd's `x-ahpd/approvals/changed`. The transport reads them on the
 * way in, as it reads `root/progress`, and hands the params of each to whoever
 * listens for its method. Only a method somebody listens for is parsed.
 */

import type { AhpTransport } from '@microsoft/agent-host-protocol/client';

type Bag = Record<string, unknown>;
type Listener = (host: string, params: Bag) => void;

const listeners = new Map<string, Set<Listener>>();

function bag(value: unknown): Bag | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Bag : null;
}

/** Hear the notification `method` from every host; answers the way to stop. */
export function onNotice(method: string, listen: Listener): () => void {
  let held = listeners.get(method);
  if (held === undefined) {
    held = new Set();
    listeners.set(method, held);
  }
  held.add(listen);
  return () => {
    held.delete(listen);
    if (held.size === 0 && listeners.get(method) === held) listeners.delete(method);
  };
}

/** Hand one notification of host `host` to its method's listeners; a listener's fault is its own. */
export function hearNotice(host: string, method: string, params: Bag): void {
  for (const listen of [...listeners.get(method) ?? []]) {
    try { listen(host, params); } catch { /* the next listener still hears it */ }
  }
}

/** The method and params of a notification somebody listens for, or null for any other message. */
export function noticeOf(message: unknown): { method: string; params: Bag } | null {
  if (listeners.size === 0) return null;
  let body: unknown = message;
  if (typeof message === 'string') {
    // Only a frame that names a method somebody listens for is parsed twice.
    if (![...listeners.keys()].some((method) => message.includes(method))) return null;
    try { body = JSON.parse(message); } catch { return null; }
  }
  const frame = bag(body);
  if (frame === null || frame.id !== undefined || typeof frame.method !== 'string' || !listeners.has(frame.method)) return null;
  return { method: frame.method, params: bag(frame.params) ?? {} };
}

/** The same transport, handing each notification somebody listens for to `onNotice` and passing every frame on untouched. */
export function readingNotices(inner: AhpTransport, heard: (method: string, params: Bag) => void): AhpTransport {
  return {
    send: (message) => inner.send(message),
    close: () => inner.close(),
    async recv() {
      const frame = await inner.recv();
      const message = frame?.kind === 'text' ? frame.text : frame?.kind === 'parsed' ? frame.message : null;
      const notice = message === null ? null : noticeOf(message);
      if (notice !== null) {
        try { heard(notice.method, notice.params); } catch { /* a reader's fault never loses the connection */ }
      }
      return frame;
    },
  };
}
