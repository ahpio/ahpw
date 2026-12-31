import { describe, expect, it } from 'vitest';
import { channelsOfSession, goneBy, noAgentSession } from './gone.js';

describe('a deleted session', () => {
  it('is this page\'s delete once this page deleted it, whatever the host says after', () => {
    expect(goneBy(undefined, 'elsewhere')).toBe('elsewhere');
    expect(goneBy('elsewhere', 'here')).toBe('here');
    expect(goneBy('here', 'elsewhere')).toBe('here');
  });

  it('has its own channel, its default chat\'s and each chat it lists', () => {
    expect(channelsOfSession('ahp-session:/s', undefined)).toEqual(['ahp-session:/s']);
    expect(channelsOfSession('ahp-session:/s', { defaultChat: 'ahp-chat:/a', chats: [{ resource: 'ahp-chat:/a' }, { resource: 'ahp-chat:/b' }] }))
      .toEqual(['ahp-session:/s', 'ahp-chat:/a', 'ahp-chat:/b']);
  });

  it('reads the session a "No agent for session" refusal names, and no other reason', () => {
    expect(noAgentSession('No agent for session: ahp-session:/d92a7e52-1')).toBe('ahp-session:/d92a7e52-1');
    expect(noAgentSession('There is no bot .')).toBeNull();
    expect(noAgentSession('No agent for session: ')).toBeNull();
  });
});
