import { describe, expect, it } from 'vitest';
import { chatOfRowKey, chatRowKey, mainChat, nestedChats, type NestedChat } from './nested.js';

const chat = (resource: string, title: string, extra: Partial<NestedChat> = {}): NestedChat => ({ resource, title, ...extra });

describe('nestedChats', () => {
  const inbox = chat('ahp-chat:/1', 'Inbox chat');
  const second = chat('ahp-chat:/2', 'New session');
  const subagent = chat('ahp-chat:/3', 'Explore', { origin: { kind: 'tool' } });
  const hidden = chat('ahp-chat:/4', 'Bookkeeping', { interactivity: 'hidden' });

  it('nests nothing for a session with one chat', () => {
    expect(nestedChats([inbox], inbox.resource)).toEqual([]);
  });

  it('nests every chat but the default one', () => {
    expect(nestedChats([inbox, second], inbox.resource).map((one) => one.title)).toEqual(['New session']);
  });

  it('stands on the first chat when the session names no default', () => {
    expect(mainChat([inbox, second], undefined)).toBe(inbox);
    expect(nestedChats([inbox, second], undefined).map((one) => one.title)).toEqual(['New session']);
  });

  it('stands on the default chat wherever the catalog lists it', () => {
    expect(mainChat([inbox, second], second.resource)).toBe(second);
    expect(nestedChats([inbox, second], second.resource).map((one) => one.title)).toEqual(['Inbox chat']);
  });

  it('leaves out the chats a tool call spawned and the hidden ones', () => {
    expect(nestedChats([inbox, subagent, hidden, second], inbox.resource).map((one) => one.title)).toEqual(['New session']);
  });

  it('stands on no chat for a session that says none a person can open', () => {
    expect(mainChat([subagent, hidden], undefined)).toBeUndefined();
    expect(nestedChats(undefined, undefined)).toEqual([]);
  });
});

describe('a nested row key', () => {
  it('says the host, the session and the chat', () => {
    const key = chatRowKey('dev81', 'ahp-session:/s', 'ahp-chat:/c');
    expect(chatOfRowKey(key)).toEqual({ host: 'dev81', session: 'ahp-session:/s', chat: 'ahp-chat:/c' });
  });

  it('names no chat on a session row key', () => {
    expect(chatOfRowKey('dev81\u0000ahp-session:/s')).toBeNull();
    expect(chatOfRowKey('ahp-session:/s')).toBeNull();
  });
});
