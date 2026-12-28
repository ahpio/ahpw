import { describe, expect, it } from 'vitest';
import type { AhpTransport } from '@microsoft/agent-host-protocol/client';
import { hearNotice, noticeOf, onNotice, readingNotices } from './notices.js';

const CHANGED = 'x-ahpd/approvals/changed';
const frame = (method: string, params: unknown): string => JSON.stringify({ jsonrpc: '2.0', method, params });

describe('a plugin notification', () => {
  it('is read only while somebody listens for its method', () => {
    expect(noticeOf(frame(CHANGED, { item: { id: 'a' } }))).toBeNull();
    const stop = onNotice(CHANGED, () => undefined);
    expect(noticeOf(frame(CHANGED, { item: { id: 'a' } }))).toEqual({ method: CHANGED, params: { item: { id: 'a' } } });
    expect(noticeOf(frame('x-ahpd/other', {}))).toBeNull();
    expect(noticeOf({ jsonrpc: '2.0', id: 1, method: CHANGED, params: {} })).toBeNull();
    stop();
    expect(noticeOf(frame(CHANGED, {}))).toBeNull();
  });

  it('is handed to the listeners of its method, by host, and the frame goes on untouched', async () => {
    const heard: [string, unknown][] = [];
    const stop = onNotice(CHANGED, (host, params) => heard.push([host, params]));
    const text = frame(CHANGED, { removed: { id: 'a', why: 'answered' } });
    const inner = { send: async () => undefined, close: async () => undefined, recv: async () => ({ kind: 'text', text }) } as unknown as AhpTransport;
    const read = readingNotices(inner, (method, params) => hearNotice('daemon', method, params));
    expect(await read.recv()).toEqual({ kind: 'text', text });
    expect(heard).toEqual([['daemon', { removed: { id: 'a', why: 'answered' } }]]);
    stop();
  });
});
