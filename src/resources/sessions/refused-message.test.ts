import { describe, expect, it } from 'vitest';
import type { Refusal } from '../../bridges/refusals.js';
import { againOf, refusedMessageOf, splitRefusals } from './refused-message.js';

const chat = 'ahp-chat://default/s1';
const message = { text: 'deploy it', model: { id: 'm1' } };
const refusal = (clientSeq: number, action: Record<string, unknown>): Refusal => ({ channel: chat, clientSeq, type: String(action.type), reason: 'There is no bot .', action });
const ids = () => {
  let n = 0;
  return () => `id${String(++n)}`;
};
const now = new Date('2026-12-31T12:00:00.000Z');

describe('refusedMessageOf', () => {
  it('reads the message of a refused turn, queued or steering message', () => {
    expect(refusedMessageOf(refusal(1, { type: 'chat/turnStarted', turnId: 't', message }))).toMatchObject({ kind: 'turn', message });
    expect(refusedMessageOf(refusal(2, { type: 'chat/pendingMessageSet', kind: 'queued', id: 'q', message }))).toMatchObject({ kind: 'queued', message });
    expect(refusedMessageOf(refusal(3, { type: 'chat/pendingMessageSet', kind: 'steering', id: 's', message }))).toMatchObject({ kind: 'steering', message });
  });

  it('reads none from another action, or a pending message taken back, which carries no message', () => {
    expect(refusedMessageOf(refusal(1, { type: 'session/configChanged', config: {} }))).toBeUndefined();
    expect(refusedMessageOf(refusal(2, { type: 'chat/pendingMessageSet', kind: 'queued', id: 'q' }))).toBeUndefined();
  });
});

describe('splitRefusals', () => {
  it('puts messages in the transcript and the rest above the composer, the chat\'s before the session\'s', () => {
    const turn = refusal(1, { type: 'chat/turnStarted', turnId: 't', message });
    const confirm = refusal(2, { type: 'chat/toolCallConfirmed', toolCallId: 'c' });
    const config = { ...refusal(3, { type: 'session/configChanged', config: {} }), channel: 'ahp-session:/s1' };
    const split = splitRefusals([turn, confirm], [config]);
    expect(split.messages.map((one) => one.refusal)).toEqual([turn]);
    expect(split.others).toEqual([confirm, config]);
  });

  it('gives the same empty lists when there is nothing', () => {
    const a = splitRefusals(undefined, undefined);
    const b = splitRefusals([], undefined);
    expect(a.messages).toBe(b.messages);
    expect(a.others).toBe(b.others);
  });
});

describe('againOf', () => {
  const turn = refusedMessageOf(refusal(1, { type: 'chat/turnStarted', turnId: 't', message }))!;
  const steering = refusedMessageOf(refusal(2, { type: 'chat/pendingMessageSet', kind: 'steering', id: 's', message }))!;

  it('starts a turn with new ids while nothing runs, whatever it was', () => {
    expect(againOf(turn, false, ids(), now)).toEqual({ type: 'chat/turnStarted', turnId: 'id1', startedAt: now.toISOString(), message });
    expect(againOf(steering, false, ids(), now)).toMatchObject({ type: 'chat/turnStarted', message });
  });

  it('queues a refused turn while a turn now runs, and steers a refused steering message', () => {
    expect(againOf(turn, true, ids(), now)).toEqual({ type: 'chat/pendingMessageSet', kind: 'queued', id: 'id1', message });
    expect(againOf(steering, true, ids(), now)).toEqual({ type: 'chat/pendingMessageSet', kind: 'steering', id: 'id1', message });
  });
});
