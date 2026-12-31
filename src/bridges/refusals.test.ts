import { describe, expect, it } from 'vitest';
import { afterAccepted, isMessageRefusal, isRefused, refusalOf, withoutRefusal, withRefusal, type Refusal } from './refusals.js';

const chat = 'ahp-chat://default/s1';
const turn = { type: 'chat/turnStarted', turnId: 't1', message: { text: 'hi' } };
const refusal = (clientSeq: number, type = 'chat/turnStarted'): Refusal => ({ channel: chat, clientSeq, type, reason: 'no', action: { type } });

describe('refusalOf', () => {
  it('keeps the host\'s reason as it said it, with the action and its client sequence', () => {
    const envelope = { channel: chat, action: turn, origin: { clientId: 'me', clientSeq: 4 }, rejectionReason: 'There is no bot .' };
    expect(refusalOf(envelope, 'me')).toEqual({ channel: chat, clientSeq: 4, type: 'chat/turnStarted', reason: 'There is no bot .', action: turn });
  });

  it('keeps an empty reason empty, rather than put words in the host\'s mouth', () => {
    expect(refusalOf({ channel: chat, action: turn, origin: { clientId: 'me', clientSeq: 1 }, rejectionReason: '' }, 'me')?.reason).toBe('');
  });

  it('is null for an action taken, another client\'s, or before this page has a client id', () => {
    expect(refusalOf({ channel: chat, action: turn, origin: { clientId: 'me', clientSeq: 1 } }, 'me')).toBeNull();
    expect(refusalOf({ channel: chat, action: turn, origin: { clientId: 'them', clientSeq: 1 }, rejectionReason: 'no' }, 'me')).toBeNull();
    expect(refusalOf({ channel: chat, action: turn, origin: undefined, rejectionReason: 'no' }, 'me')).toBeNull();
    expect(refusalOf({ channel: chat, action: turn, origin: { clientId: 'me', clientSeq: 1 }, rejectionReason: 'no' }, undefined)).toBeNull();
  });

  it('says any refusal is one, whoever sent it', () => {
    expect(isRefused({ rejectionReason: 'no' })).toBe(true);
    expect(isRefused({ rejectionReason: '' })).toBe(true);
    expect(isRefused({})).toBe(false);
  });
});

describe('the list of refusals', () => {
  it('keeps a refusal heard twice once', () => {
    const one = withRefusal([], refusal(1));
    expect(withRefusal(one, refusal(1))).toBe(one);
    expect(withRefusal(one, refusal(2))).toHaveLength(2);
  });

  it('lets go of a refused setting once one of its kind is taken, and keeps a refused message', () => {
    const list = [refusal(1), refusal(2, 'session/configChanged'), refusal(3, 'chat/toolCallConfirmed')];
    expect(afterAccepted(list, 'session/configChanged').map((one) => one.clientSeq)).toEqual([1, 3]);
    expect(afterAccepted(list, 'chat/turnStarted')).toBe(list);
    expect(afterAccepted(list, 'chat/draftChanged')).toBe(list);
  });

  it('dismisses one by its client sequence', () => {
    const list = [refusal(1), refusal(2)];
    expect(withoutRefusal(list, 1).map((one) => one.clientSeq)).toEqual([2]);
    expect(withoutRefusal(list, 9)).toBe(list);
  });

  it('counts a turn, a queued and a steering message as messages', () => {
    expect(isMessageRefusal(refusal(1))).toBe(true);
    expect(isMessageRefusal(refusal(1, 'chat/pendingMessageSet'))).toBe(true);
    expect(isMessageRefusal(refusal(1, 'session/configChanged'))).toBe(false);
  });
});
