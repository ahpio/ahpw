import { expect, test } from 'vitest';

import { CHAT_VIEW_TURNS, windowingChats } from './chat-view.js';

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
