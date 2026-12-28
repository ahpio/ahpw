import { describe, expect, it } from 'vitest';
import { offersOf } from '../../bridges/offers.js';
import { pluginListReducer, rowScopeOperations, subtitleOfRow, titleOfRow } from '../lists/lists.js';
import { INBOX_SCHEME, MESSAGES_SCHEME, conversationOfRow, modeBadge, modeDot, rawEntriesOf, rawTextOf, threadReducer, type ThreadState } from './inbox.js';
import { EMOJIcon } from '../emojis.js';

describe('advertised listChannels and dynamic plugin explorers', () => {
  it('parses display, open, kinds, and operations from ahpd.channels', () => {
    const offers = offersOf({
      'ahpd.channels': [
        {
          scheme: INBOX_SCHEME,
          name: 'conversation',
          title: 'Conversations',
          icon: 'inbox',
          grant: 'conversation:get',
          display: { layout: 'inbox', title: 'title', subtitle: 'lastMessageText', badge: 'mode', counter: 'unreadCount' },
          open: { kind: 'session', field: 'sessionUri' },
          kinds: {
            bridged: {
              title: 'Bridged conversation',
              schema: { type: 'object', properties: { mode: { type: 'string', enum: ['waiting', 'person'], enumLabels: { waiting: 'Waiting', person: 'Assigned' } } } },
              operations: [
                { id: 'bridged/take', label: 'Take over', scopes: ['conversation'], grant: 'conversation:put' },
              ],
            },
          },
        },
      ],
    });
    const list = offers.listChannels?.[INBOX_SCHEME];
    expect(list).toBeDefined();
    expect(list?.display?.layout).toBe('inbox');
    expect(list?.open).toEqual({ kind: 'session', field: 'sessionUri' });
    expect(list?.kinds.bridged?.operations[0]?.id).toBe('bridged/take');

    const reducer = pluginListReducer(INBOX_SCHEME);
    const state = reducer({ records: [] }, {
      type: `${INBOX_SCHEME}/added`,
      id: 'conv-1',
      kind: 'bridged',
      operations: ['bridged/take'],
      record: {
        sessionUri: 'ahp-session:/1',
        platform: 'whatsapp',
        connectorId: 'wpb',
        title: 'Maria Silva',
        mode: 'waiting',
        unreadCount: 2,
        lastMessageText: 'Oi!',
        window: { open: true },
        capabilities: { reply: true, reactions: true, templates: true },
      },
    });
    expect(state.records).toHaveLength(1);
    const row = state.records[0]!;
    expect(titleOfRow(row, list?.display)).toBe('Maria Silva');
    expect(subtitleOfRow(row, list?.display, list?.kinds.bridged?.schema)).toEqual(['Waiting · Oi!']);
    expect(rowScopeOperations(list, state, row).map((op) => op.id)).toEqual(['bridged/take']);
    expect(conversationOfRow(row)).toMatchObject({ id: 'conv-1', title: 'Maria Silva', mode: 'waiting', unreadCount: 2 });
  });

  it('folds flat x-ahpd-messages updates for receipts, reactions, favorites, and pins', () => {
    const initial: ThreadState = { conversation: null, messages: [], messageActions: [] };
    const s1 = threadReducer(initial, {
      type: `${MESSAGES_SCHEME}/conversationUpdated`,
      conversation: { id: 'conv-1', sessionUri: 'ahp-session:/1', platform: 'whatsapp', connectorId: 'wpb', title: 'Maria', mode: 'waiting', unreadCount: 1 },
    });
    expect(s1.conversation?.title).toBe('Maria');

    const s2 = threadReducer(s1, {
      type: `${MESSAGES_SCHEME}/messageUpdated`,
      message: {
        id: 'm-1',
        conversationId: 'conv-1',
        externalId: 'wamid.1',
        direction: 'inbound',
        sender: 'contact:c-1',
        text: 'Hello',
        messageType: 'text',
        status: 'delivered',
        reactions: [{ emoji: '👍', by: ['user:ana'] }],
        favorites: ['user:ana'],
        pinned: true,
        actions: ['conversation/reply', 'conversation/react', 'conversation/favorite', 'conversation/pin'],
        timestamp: '2026-12-19T21:00:00.000Z',
      },
    });
    expect(s2.messages).toHaveLength(1);
    expect(s2.messages[0]?.pinned).toBe(true);
    expect(s2.messages[0]?.favorites).toEqual(['user:ana']);
    expect(s2.messages[0]?.reactions).toEqual([{ emoji: '👍', by: ['user:ana'] }]);
  });
});

describe('conversation row mark', () => {
  it('walks only while a bot or flow session is running', () => {
    expect(modeDot('bot', 0, true)).toBe('working');
    expect(modeDot('flow', 0, true)).toBe('working');
    expect(modeDot('bot', 0, false)).toBe('quiet');
    expect(modeBadge('bot', 0, true)).toBeUndefined();
  });

  it('draws the owner figure when a bot or flow owns it but is idle', () => {
    expect(modeBadge('bot', 0, false)).toBe(EMOJIcon.bots);
    expect(modeBadge('flow', 0, false)).toBe(EMOJIcon.flows);
    expect(modeBadge('person', 0, false)).toBeUndefined();
  });

  it('keeps unread and waiting ahead of the owner figure', () => {
    expect(modeDot('bot', 2, false)).toBe('fresh');
    expect(modeBadge('bot', 2, false)).toBeUndefined();
    expect(modeDot('waiting', 0, true)).toBe('attention');
  });
});

describe('the raw payloads of a message', () => {
  it('keeps each entry as the host sent it, and leaves out what is not one', () => {
    const payload = { object: 'whatsapp_business_account', entry: [{ id: 'waba-1' }] };
    expect(rawEntriesOf({ messageId: 'm-1', entries: [
      { at: '2026-12-28T10:00:00.000Z', direction: 'incoming', event: 'message', payload, bytes: 60 },
      { at: '2026-12-28T10:00:01.000Z', direction: 'outgoing', event: 'send', text: '{"messages":[{"id', cut: true, bytes: 20_000 },
      'not an entry',
      null,
    ] })).toEqual([
      { at: '2026-12-28T10:00:00.000Z', direction: 'incoming', event: 'message', payload, cut: false, bytes: 60 },
      { at: '2026-12-28T10:00:01.000Z', direction: 'outgoing', event: 'send', text: '{"messages":[{"id', cut: true, bytes: 20_000 },
    ]);
    expect(rawEntriesOf({ messageId: 'm-1', entries: [] })).toEqual([]);
    expect(rawEntriesOf(undefined)).toEqual([]);
  });

  it('shows a whole payload as indented JSON, and a cut one as the text the host kept', () => {
    const payload = { id: '111', messaging: [{ message: { mid: 'mid.1' } }] };
    expect(rawTextOf({ at: '', direction: 'incoming', event: 'message', payload, cut: false })).toBe(JSON.stringify(payload, null, 2));
    expect(rawTextOf({ at: '', direction: 'incoming', event: 'message', text: '{"id":"11', cut: true })).toBe('{"id":"11');
  });
});
