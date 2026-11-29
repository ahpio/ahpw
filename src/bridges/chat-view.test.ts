import { expect, test } from 'vitest';

import type { AhpTransport, JsonRpcMessage, TransportFrame } from '@microsoft/agent-host-protocol/client';
import { MultiHostClient } from '@microsoft/agent-host-protocol/hosts';

import { CHAT_VIEW_TURNS, windowing, windowingChats } from './chat-view.js';

const subscribe = (channel: string, params: Record<string, unknown> = {}): object => ({
  jsonrpc: '2.0',
  id: 1,
  method: 'subscribe',
  params: { channel, ...params },
});

test('a chat subscribe gains a view of 20 turns, as an object and as a string', () => {
  const sent = windowingChats(subscribe('ahp-chat:/x')) as { params: Record<string, unknown> };
  expect(sent.params).toEqual({ channel: 'ahp-chat:/x', view: { turns: CHAT_VIEW_TURNS } });

  const text = windowingChats(JSON.stringify(subscribe('ahp-chat:/x')));
  expect(typeof text).toBe('string');
  expect(JSON.parse(text).params.view).toEqual({ turns: CHAT_VIEW_TURNS });
});

test('a session, a root and a terminal subscribe go as they came', () => {
  for (const channel of ['ahp-session:/x', 'ahp-root://', 'ahp-terminal:/a']) {
    const frame = subscribe(channel);
    expect(windowingChats(frame)).toBe(frame);
  }
});

test('a chat subscribe with its own view keeps that view', () => {
  const frame = subscribe('ahp-chat:/x', { view: { turns: 5 } });
  expect(windowingChats(frame)).toBe(frame);
});

test('a chat subscribe with delivery keeps it beside the new view', () => {
  const sent = windowingChats(subscribe('ahp-chat:/x', { delivery: { maxLatencyMs: 10 } })) as { params: Record<string, unknown> };
  expect(sent.params).toEqual({ channel: 'ahp-chat:/x', delivery: { maxLatencyMs: 10 }, view: { turns: CHAT_VIEW_TURNS } });
});

test('a frame that is not JSON, and a response, go as they came', () => {
  expect(windowingChats('not json')).toBe('not json');
  const response = { jsonrpc: '2.0', id: 1, result: {} };
  expect(windowingChats(response)).toBe(response);
});

const initialize = (subscriptions: string[]): object => ({
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: { channel: 'ahp-root://', initialSubscriptions: subscriptions },
});

const reconnect = (subscriptions: string[]): object => ({
  jsonrpc: '2.0',
  id: 2,
  method: 'reconnect',
  params: { channel: 'ahp-root://', subscriptions },
});

test('an initialize with a root, a session and a chat keeps the root and the session', () => {
  const sent = windowingChats(initialize(['ahp-root://', 'ahp-session:/s', 'ahp-chat:/c'])) as { params: { initialSubscriptions: string[] } };
  expect(sent.params.initialSubscriptions).toEqual(['ahp-root://', 'ahp-session:/s']);
});

test('a reconnect with a session and a chat keeps the session', () => {
  const sent = windowingChats(reconnect(['ahp-session:/s', 'ahp-chat:/c'])) as { params: { subscriptions: string[] } };
  expect(sent.params.subscriptions).toEqual(['ahp-session:/s']);
});

test('a handshake list with no chat goes as it came', () => {
  const init = initialize(['ahp-root://', 'ahp-session:/s']);
  const back = reconnect(['ahp-session:/s']);
  expect(windowingChats(init)).toBe(init);
  expect(windowingChats(back)).toBe(back);
});

interface Frame {
  id?: number;
  method?: string;
  params?: Record<string, unknown>;
}

/** A host whose transport records outbound frames and answers the handshake, subscribe and unsubscribe. */
function chatWindowHost(): { factory: () => Promise<AhpTransport>; sent: Frame[]; mode: 'replay' | 'snapshot' | 'refuse' } {
  const sent: Frame[] = [];
  let mode: 'replay' | 'snapshot' | 'refuse' = 'replay';
  const make = (): AhpTransport => {
    const inbound: TransportFrame[] = [];
    let wake: (() => void) | null = null;
    let closed = false;
    const push = (message: object): void => {
      inbound.push({ kind: 'text', text: JSON.stringify(message) });
      wake?.();
    };
    const answer = (message: JsonRpcMessage | string): void => {
      const request = (typeof message === 'string' ? JSON.parse(message) : message) as Frame;
      sent.push(request);
      if (request.id === undefined || request.method === undefined) return;
      if (request.method === 'initialize') {
        push({ jsonrpc: '2.0', id: request.id, result: { protocolVersion: '1.1.0', serverSeq: 5, snapshots: [{ resource: 'ahp-root://', fromSeq: 5, state: { agents: [] } }] } });
        return;
      }
      if (request.method === 'listSessions') {
        push({ jsonrpc: '2.0', id: request.id, result: { items: [] } });
        return;
      }
      if (request.method === 'subscribe') {
        push({ jsonrpc: '2.0', id: request.id, result: { snapshot: { resource: request.params?.channel, fromSeq: 5, state: {} } } });
        return;
      }
      if (request.method === 'reconnect') {
        if (mode === 'refuse') push({ jsonrpc: '2.0', id: request.id, error: { code: -32005, message: 'gap too large' } });
        else if (mode === 'replay') push({ jsonrpc: '2.0', id: request.id, result: { type: 'replay', actions: [], missing: [] } });
        else push({ jsonrpc: '2.0', id: request.id, result: { type: 'snapshot', snapshots: [{ resource: 'ahp-session:/s', fromSeq: 6, state: {} }] } });
        return;
      }
      push({ jsonrpc: '2.0', id: request.id, error: { code: -32601, message: 'not found' } });
    };
    return {
      send: (message) => { answer(message); },
      close: () => { closed = true; wake?.(); },
      async recv() {
        for (;;) {
          const next = inbound.shift();
          if (next !== undefined) return next;
          if (closed) return null;
          await new Promise<void>((resolve) => { wake = resolve; });
          wake = null;
        }
      },
    };
  };
  return {
    factory: async () => make(),
    sent,
    get mode() { return mode; },
    set mode(next) { mode = next; },
  };
}

async function connected(multi: MultiHostClient, id: string): Promise<void> {
  for (let tries = 0; tries < 200; tries += 1) {
    const handle = multi.host(id);
    if (handle?.state.status === 'connected') return;
    if (handle?.state.status === 'failed') throw handle.state.error;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error(`host ${id} did not connect`);
}

async function settled(multi: MultiHostClient, id: string, sent: readonly Frame[], before: number): Promise<void> {
  for (let tries = 0; tries < 400; tries += 1) {
    const handle = multi.host(id);
    if (sent.length > before && handle?.state.status === 'connected') return;
    if (handle?.state.status === 'failed') throw handle.state.error;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error(`host ${id} did not settle`);
}

const lastFrame = (sent: readonly Frame[], method: string): Frame | undefined => [...sent].reverse().find((one) => one.method === method);

async function connectedHost(mode: 'replay' | 'snapshot' | 'refuse'): Promise<{ multi: MultiHostClient; host: { factory: () => Promise<AhpTransport>; sent: Frame[]; mode: 'replay' | 'snapshot' | 'refuse' } }> {
  const host = chatWindowHost();
  host.mode = mode;
  const multi = new MultiHostClient();
  await multi.addHost({ id: 'h', label: 'H', transportFactory: async () => windowing(await host.factory()) });
  await connected(multi, 'h');
  await multi.subscribe('h', 'ahp-session:/s');
  await multi.subscribe('h', 'ahp-chat:/c');
  return { multi, host };
}

test('a replay reconnect names the session and not the chat, and a later chat subscribe carries the view', async () => {
  const { multi, host } = await connectedHost('replay');
  try {
    const chatSubscribe = host.sent.find((one) => one.method === 'subscribe' && one.params?.channel === 'ahp-chat:/c');
    expect(chatSubscribe?.params?.view).toEqual({ turns: CHAT_VIEW_TURNS });

    const before = host.sent.length;
    await multi.reconnectHost('h');
    await settled(multi, 'h', host.sent, before);
    expect(lastFrame(host.sent, 'reconnect')?.params?.subscriptions).toEqual(['ahp-root://', 'ahp-session:/s']);

    await multi.subscribe('h', 'ahp-chat:/c');
    expect(lastFrame(host.sent, 'subscribe')?.params?.view).toEqual({ turns: CHAT_VIEW_TURNS });

    await multi.unsubscribe('h', 'ahp-chat:/c');
    expect(lastFrame(host.sent, 'unsubscribe')?.params?.channel).toBe('ahp-chat:/c');
  } finally {
    await multi.shutdown();
  }
});

test('a snapshot reconnect names the session and not the chat, and prunes the chat', async () => {
  const { multi, host } = await connectedHost('snapshot');
  try {
    const before = host.sent.length;
    await multi.reconnectHost('h');
    await settled(multi, 'h', host.sent, before);
    expect(lastFrame(host.sent, 'reconnect')?.params?.subscriptions).toEqual(['ahp-root://', 'ahp-session:/s']);
    expect(multi.host('h')?.subscriptions).toEqual(['ahp-session:/s']);
  } finally {
    await multi.shutdown();
  }
});

test('a refused reconnect falls back to an initialize that leaves the chat out', async () => {
  const { multi, host } = await connectedHost('refuse');
  try {
    const before = host.sent.length;
    await multi.reconnectHost('h');
    await settled(multi, 'h', host.sent, before);
    expect(lastFrame(host.sent, 'reconnect')?.params?.subscriptions).toEqual(['ahp-root://', 'ahp-session:/s']);
    expect(lastFrame(host.sent, 'initialize')?.params?.initialSubscriptions).toEqual(['ahp-root://', 'ahp-session:/s']);
  } finally {
    await multi.shutdown();
  }
});
