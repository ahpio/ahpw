import { describe, expect, it } from 'vitest';
import type { ChatConfigState, SessionConfigState } from '@microsoft/agent-host-protocol';
import { backOf, chatProviderOf, chatSettings, settingAction } from './chat-provider.js';

const session = {
  schema: { type: 'object', properties: {
    reach: { type: 'string', title: 'Reach', sessionMutable: true },
    fixed: { type: 'string', title: 'Fixed', sessionMutable: true, readOnly: true },
  } },
  values: { reach: 'owner' },
} as unknown as SessionConfigState;

const back = {
  schema: { type: 'object', properties: {
    permissionMode: { type: 'string', title: 'Mode', enum: ['default', 'plan'], chatMutable: true },
    locked: { type: 'string', title: 'Locked', chatMutable: true, readOnly: true },
    sessionOnly: { type: 'string', title: 'Session only', sessionMutable: true },
  } },
  values: { permissionMode: 'plan' },
} as unknown as ChatConfigState;

describe('chatProviderOf', () => {
  it('is the chat\'s own provider where the host names one, else its session\'s', () => {
    expect(chatProviderOf('claude', 'bot-chat')).toBe('claude');
    expect(chatProviderOf(undefined, 'bot-chat')).toBe('bot-chat');
    expect(chatProviderOf('', 'bot-chat')).toBe('bot-chat');
  });
});

describe('chatSettings', () => {
  it('offers a chat with its own schema its chat-settable properties, with its own values, set on the chat', () => {
    const settings = chatSettings(session, back);
    expect(settings.target).toBe('chat');
    expect(settings.options.map((one) => [one.key, one.value])).toEqual([['permissionMode', 'plan']]);
  });

  it('offers a chat on its session\'s provider the session\'s settings, as before', () => {
    const settings = chatSettings(session, { values: { reach: 'mine' } } as ChatConfigState);
    expect(settings.target).toBe('session');
    expect(settings.options.map((one) => [one.key, one.value])).toEqual([['reach', 'owner']]);
    expect(chatSettings(undefined, undefined)).toEqual({ target: 'session', options: [] });
  });

  it('sends a change to the chat as chat/configChanged, and to the session as before', () => {
    expect(settingAction('chat', 'permissionMode', 'default')).toEqual({ type: 'chat/configChanged', config: { permissionMode: 'default' } });
    expect(settingAction('session', 'reach', 'owner')).toEqual({ type: 'session/configChanged', config: { reach: 'owner' } });
  });
});

describe('backOf', () => {
  const meta = { 'ahpd.bot': { id: 'ember', name: 'Ember', color: 'orange', body: 'round' } };
  const front = 'ahp-chat:/front';

  it('names the bot of a chat its Front started', () => {
    expect(backOf(meta, front, 'ahp-chat:/back', { kind: 'tool', chat: front })).toMatchObject({ bot: 'ember', name: 'Ember' });
  });

  it('names none for the Front, another chat, or a session with no bot', () => {
    expect(backOf(meta, front, front, { kind: 'tool', chat: front })).toBeUndefined();
    expect(backOf(meta, front, 'ahp-chat:/side', { kind: 'user' })).toBeUndefined();
    expect(backOf(meta, front, 'ahp-chat:/sub', { kind: 'tool', chat: 'ahp-chat:/other' })).toBeUndefined();
    expect(backOf({}, front, 'ahp-chat:/back', { kind: 'tool', chat: front })).toBeUndefined();
  });
});
