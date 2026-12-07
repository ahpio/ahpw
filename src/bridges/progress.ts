/**
 * The `root/progress` frames a host sends, such as ahpd's for an agent's
 * install or sign-in. The protocol client drops the notification, so the
 * transport reads it on the way in, as it reads `serverInfo`, and hands each
 * frame to whoever listens. A frame ends its work when `progress >= total`.
 */

import type { AhpTransport } from '@microsoft/agent-host-protocol/client';

type Bag = Record<string, unknown>;

/** One `root/progress` frame. */
export interface ProgressFrame {
  progressToken: string;
  progress: number;
  /** On the last frame, `progress` or less. */
  total?: number;
  message?: string;
  _meta?: Bag;
}

const PROGRESS = 'root/progress';

function bag(value: unknown): Bag | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Bag : null;
}

/** The frame a `root/progress` notification carries, or null for any other message. */
export function progressFrameOf(message: unknown): ProgressFrame | null {
  let body: unknown = message;
  if (typeof message === 'string') {
    // Only a notification of this method is parsed twice.
    if (!message.includes(PROGRESS)) return null;
    try { body = JSON.parse(message); } catch { return null; }
  }
  const frame = bag(body);
  if (frame?.method !== PROGRESS || frame.id !== undefined) return null;
  const params = bag(frame.params);
  const token = params?.progressToken;
  const progress = params?.progress;
  if (params === null || (typeof token !== 'string' && typeof token !== 'number') || typeof progress !== 'number') return null;
  const meta = bag(params._meta);
  return {
    progressToken: String(token),
    progress,
    ...(typeof params.total === 'number' ? { total: params.total } : {}),
    ...(typeof params.message === 'string' ? { message: params.message } : {}),
    ...(meta === null ? {} : { _meta: meta }),
  };
}

/** Whether a frame is its token's last. */
export const isLastFrame = (frame: ProgressFrame): boolean => frame.total !== undefined && frame.progress >= frame.total;

/** One string of a frame's `_meta`, or undefined. */
export function metaText(frame: ProgressFrame, key: string): string | undefined {
  const value = frame._meta?.[key];
  return typeof value === 'string' && value !== '' ? value : undefined;
}

type Listener = (host: string, frame: ProgressFrame) => void;

const listeners = new Set<Listener>();

/** Hear every frame from every host; answers the way to stop. */
export function onProgress(listen: Listener): () => void {
  listeners.add(listen);
  return () => { listeners.delete(listen); };
}

/** Hand one frame of host `host` to every listener; a listener's fault is its own. */
export function hearProgress(host: string, frame: ProgressFrame): void {
  for (const listen of [...listeners]) {
    try { listen(host, frame); } catch { /* the next listener still hears it */ }
  }
}

/** The same transport, handing each `root/progress` frame to `onFrame` and passing every frame on untouched. */
export function readingProgress(inner: AhpTransport, onFrame: (frame: ProgressFrame) => void): AhpTransport {
  return {
    send: (message) => inner.send(message),
    close: () => inner.close(),
    async recv() {
      const frame = await inner.recv();
      const message = frame?.kind === 'text' ? frame.text : frame?.kind === 'parsed' ? frame.message : null;
      const progress = message === null ? null : progressFrameOf(message);
      if (progress !== null) {
        try { onFrame(progress); } catch { /* a reader's fault never loses the connection */ }
      }
      return frame;
    },
  };
}
