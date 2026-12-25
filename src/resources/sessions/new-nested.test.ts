import { describe, expect, it } from 'vitest';
import type { AgentInfo } from '@microsoft/agent-host-protocol';
import { canNest } from './new-nested.js';

const agent = (provider: string, capabilities?: AgentInfo['capabilities']): AgentInfo =>
  ({ provider, displayName: provider, ...(capabilities === undefined ? {} : { capabilities }) }) as AgentInfo;

describe('canNest', () => {
  const agents = [agent('claude', { multipleChats: {} }), agent('forker', { multipleChats: { fork: true } }), agent('lonely', {}), agent('silent')];

  it('nests in an agent that advertises multiple chats, however it does', () => {
    expect(canNest(agents, 'claude')).toBe(true);
    expect(canNest(agents, 'forker')).toBe(true);
  });

  it('does not nest in an agent that advertises none', () => {
    expect(canNest(agents, 'lonely')).toBe(false);
    expect(canNest(agents, 'silent')).toBe(false);
  });

  it('does not nest while the agents are unread or the provider is unknown', () => {
    expect(canNest(undefined, 'claude')).toBe(false);
    expect(canNest(agents, 'stranger')).toBe(false);
  });
});
