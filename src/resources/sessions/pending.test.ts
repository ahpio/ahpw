import { describe, expect, it } from 'vitest';
import type { PendingMessage } from '@microsoft/agent-host-protocol';
import { pendingOf } from './pending.js';

const pending = (id: string, kind?: 'queued' | 'steering'): PendingMessage =>
  ({ id, kind, message: { text: id } }) as unknown as PendingMessage;

describe('pendingOf', () => {
  it('splits a 1.0.0 state: queued entries stay queued and the steering message stays steering', () => {
    const queued = [pending('one'), pending('two')];
    const steering = pending('steer');
    expect(pendingOf(queued, steering)).toEqual({ queued, steering });
  });

  it('splits a 1.1.0 state: the queuedMessages list holds one queued and one steering entry', () => {
    const queuedEntry = pending('one', 'queued');
    const steeringEntry = pending('steer', 'steering');
    const split = pendingOf([queuedEntry, steeringEntry], steeringEntry);
    expect(split.queued).toEqual([queuedEntry]);
    expect(split.steering).toBe(steeringEntry);
  });

  it('counts an entry with no kind as queued', () => {
    const plain = pending('one');
    expect(pendingOf([plain], undefined)).toEqual({ queued: [plain], steering: undefined });
  });

  it('takes the first steering entry and the given steering when no entry has that kind', () => {
    const first = pending('steer-a', 'steering');
    const second = pending('steer-b', 'steering');
    const given = pending('given');
    expect(pendingOf([first, second], given).steering).toBe(first);
    expect(pendingOf([pending('one', 'queued')], given).steering).toBe(given);
  });
});
