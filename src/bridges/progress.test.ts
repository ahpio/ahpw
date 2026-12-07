import { describe, expect, it, vi } from 'vitest';
import type { AhpTransport } from '@microsoft/agent-host-protocol/client';
import { hearProgress, isLastFrame, metaText, onProgress, progressFrameOf, readingProgress } from './progress.js';

const frame = {
  jsonrpc: '2.0',
  method: 'root/progress',
  params: {
    channel: 'ahp-root://',
    progressToken: 'x-ahpd-agents/install/mine/1',
    progress: 2,
    message: 'Downloading',
    _meta: { 'x-ahpd.title': 'Installing Mine', 'x-ahpd.terminal': 'ahp-terminal://t1' },
  },
};

describe('progressFrameOf', () => {
  it('reads a frame, as an object or as text', () => {
    const read = { progressToken: 'x-ahpd-agents/install/mine/1', progress: 2, message: 'Downloading', _meta: frame.params._meta };
    expect(progressFrameOf(frame)).toEqual(read);
    expect(progressFrameOf(JSON.stringify(frame))).toEqual(read);
  });

  it('reads no other message, an answer or a frame with no token', () => {
    expect(progressFrameOf({ jsonrpc: '2.0', method: 'action', params: { progressToken: 'a', progress: 1 } })).toBeNull();
    expect(progressFrameOf({ jsonrpc: '2.0', id: 3, method: 'root/progress', params: { progressToken: 'a', progress: 1 } })).toBeNull();
    expect(progressFrameOf({ jsonrpc: '2.0', method: 'root/progress', params: { progress: 1 } })).toBeNull();
    expect(progressFrameOf('{"method":"root/progress"')).toBeNull();
    expect(progressFrameOf('{"method":"action"}')).toBeNull();
  });

  it('ends its token on the frame where progress reaches total', () => {
    expect(isLastFrame({ progressToken: 'a', progress: 3 })).toBe(false);
    expect(isLastFrame({ progressToken: 'a', progress: 3, total: 3 })).toBe(true);
    expect(isLastFrame({ progressToken: 'a', progress: 4, total: 3 })).toBe(true);
  });

  it('reads a string of its _meta, and nothing else', () => {
    const read = progressFrameOf(frame)!;
    expect(metaText(read, 'x-ahpd.terminal')).toBe('ahp-terminal://t1');
    expect(metaText({ ...read, _meta: { 'x-ahpd.code': true } }, 'x-ahpd.code')).toBeUndefined();
  });
});

describe('readingProgress', () => {
  it('hands a frame to its reader and passes every frame on untouched', async () => {
    const frames = [{ kind: 'text', text: JSON.stringify(frame) }, { kind: 'parsed', message: { jsonrpc: '2.0', id: 1, result: {} } }];
    const inner = { send: vi.fn(), close: vi.fn(), recv: vi.fn(async () => frames.shift() ?? null) } as unknown as AhpTransport;
    const heard = vi.fn();
    const reading = readingProgress(inner, heard);
    expect(await reading.recv()).toEqual({ kind: 'text', text: JSON.stringify(frame) });
    expect(await reading.recv()).toEqual({ kind: 'parsed', message: { jsonrpc: '2.0', id: 1, result: {} } });
    expect(heard).toHaveBeenCalledOnce();
    expect(heard.mock.calls[0]?.[0]).toMatchObject({ progressToken: 'x-ahpd-agents/install/mine/1' });
  });

  it('keeps the connection when its reader throws', async () => {
    const inner = { send: vi.fn(), close: vi.fn(), recv: vi.fn(async () => ({ kind: 'parsed', message: frame })) } as unknown as AhpTransport;
    const reading = readingProgress(inner, () => { throw new Error('mine'); });
    await expect(reading.recv()).resolves.toMatchObject({ kind: 'parsed' });
  });
});

describe('onProgress', () => {
  it('tells each listener the host, past one that throws, until it stops', () => {
    const heard = vi.fn();
    const stopBad = onProgress(() => { throw new Error('bad'); });
    const stop = onProgress(heard);
    const read = progressFrameOf(frame)!;
    hearProgress('h', read);
    expect(heard).toHaveBeenCalledWith('h', read);
    stop();
    stopBad();
    hearProgress('h', read);
    expect(heard).toHaveBeenCalledOnce();
  });
});
