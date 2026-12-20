import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactElement } from 'react';
import { sessionReducer, type SessionState, type StateAction } from '@microsoft/agent-host-protocol';
import { useScena, useStore } from '@softov/scena/react';
import { Alert, Badge, Button, Note } from '../../ui/index.js';
import { useChannel } from '../../bridges/channel.js';
import { ahpPaths, hostBridge } from '../../bridges/data.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { runnableBy, useOwnGrants } from '../../bridges/own-grants.js';
import { failed } from '../../shell/notify/say.js';
import { PageAlert } from '../../ui/display/PageAlert.js';
import { PageSpinner } from '../../ui/display/PageSpinner.js';
import { OperationButtons } from '../operations/Buttons.js';
import { runOperation } from '../operations/run.js';
import { rowScopeOperations, shortTime } from '../lists/lists.js';
import {
  INBOX_SCHEME, INBOX_URI, MESSAGES_SCHEME, inboxReducer, modeLabel, modeTone,
  platformLabel, threadReducer, windowRemainingText,
  type InboxMessage, type InboxState, type MessageActionDecl, type ThreadState,
} from './inbox.js';
import './page.css';

const QUICK_EMOJIS = ['👍', '❤️', '😂', '🎉', '🙏', '👀'];

const receiptGlyph = (status: string): { glyph: string; label: string; cls: string } => {
  if (status === 'read') return { glyph: '✓✓', label: 'Read', cls: 'web-inbox-msg__receipt--read' };
  if (status === 'delivered') return { glyph: '✓✓', label: 'Delivered', cls: '' };
  if (status === 'sent') return { glyph: '✓', label: 'Sent', cls: '' };
  if (status === 'failed') return { glyph: '⚠', label: 'Failed', cls: 'web-inbox-msg__receipt--failed' };
  return { glyph: '◌', label: status || 'Pending', cls: '' };
};

const actionIcon = (decl: MessageActionDecl): string => {
  if (decl.id === 'conversation/reply') return '↩';
  if (decl.id === 'conversation/react') return '☺';
  if (decl.id === 'conversation/favorite') return '★';
  if (decl.id === 'conversation/pin') return '📌';
  if (decl.id === 'messaging/retry') return '↻';
  return '•';
};

/**
 * Dedicated Inbox Conversation Chat page:
 * - Reads flat conversation + messages + declarative messageActions from `x-ahpd-messages://<convId>`.
 * - Sends replies through the backing host `conversation` session (`sessionUri` -> `defaultChat`).
 */
export default function InboxChatPage({ host, conversationId }: { host: string; conversationId?: string }): ReactElement {
  const scena = useScena();
  const threadUri = conversationId === undefined ? undefined : `${MESSAGES_SCHEME}://${conversationId}`;
  const { state: thread, error } = useChannel<ThreadState>(host, threadUri, threadReducer);
  const { state: inboxState } = useChannel<InboxState>(host, INBOX_URI, inboxReducer);
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const grants = useOwnGrants(host, offers);
  const me = offers.principal;

  const conv = thread?.conversation ?? null;
  const sessionUri = conv?.sessionUri && conv.sessionUri !== '' ? conv.sessionUri : undefined;
  const session = useChannel<SessionState>(host, sessionUri, sessionReducer);
  const chatUri = session.state?.defaultChat;

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [replyingTo, setReplyingTo] = useState<InboxMessage | null>(null);
  const [reactingId, setReactingId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  // Mark conversation read when opened or when unread count increases while viewing.
  useEffect(() => {
    if (conv === null || conv.unreadCount <= 0) return;
    void hostBridge(host).request('x-ahpd/messaging/read' as never, { conversation: conv.id } as never).catch(() => {});
  }, [host, conv?.id, conv?.unreadCount]);

  // Auto-scroll to latest message.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [thread?.messages.length]);

  const listMeta = offers.listChannels?.[INBOX_SCHEME];
  const listRow = inboxState?.records.find((one) => one.id === conversationId);
  const operations = useMemo(
    () => (listRow === undefined ? [] : runnableBy(rowScopeOperations(listMeta, inboxState, listRow), grants)),
    [listMeta, inboxState, listRow, grants],
  );
  const place = {
    host,
    channel: INBOX_URI,
    ...(conversationId === undefined ? {} : { target: conversationId }),
    ...(listRow === undefined ? {} : { held: listRow.record }),
  };
  const templateOp = operations.find((one) => one.id.endsWith('/send-template'));
  const closeOp = operations.find((one) => one.id.endsWith('/close'));

  if (error !== null) return <PageAlert tone="danger" title="Could not load conversation" message={error} />;
  if (thread === undefined) return <PageSpinner label="Loading conversation…" />;
  if (conv === null) return <PageAlert tone="warning" message="This conversation is no longer present." />;

  const messages = thread.messages ?? [];
  const actionsById = new Map((thread.messageActions ?? []).map((one) => [one.id, one]));
  const msgByTurnOrId = new Map<string, InboxMessage>();
  for (const one of messages) {
    msgByTurnOrId.set(one.id, one);
    if (one.turnId) msgByTurnOrId.set(one.turnId, one);
  }

  const runMessageAction = async (msg: InboxMessage, actionId: string, input: Record<string, unknown> = {}): Promise<void> => {
    try {
      await hostBridge(host).request('x-ahpd/messaging/messageAction' as never, {
        conversation: conv.id,
        messageId: msg.id,
        action: actionId,
        input,
      } as never);
      setReactingId(null);
    } catch (err) {
      failed('Message action failed', err);
    }
  };

  const sendMessage = async (): Promise<void> => {
    const text = draft.trim();
    if (text === '' || sending) return;
    if (chatUri === undefined) {
      failed('Could not send message', 'Backing conversation chat is not ready yet.');
      return;
    }
    setSending(true);
    try {
      const turnId = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `turn-${String(Date.now())}`;
      const message = {
        text,
        origin: { kind: 'user' as const },
        ...(replyingTo === null ? {} : { _meta: { replyTo: replyingTo.turnId ?? replyingTo.id } }),
      };
      hostBridge(host).dispatch(chatUri, {
        type: 'chat/turnStarted',
        turnId,
        startedAt: new Date().toISOString(),
        message,
      } as StateAction);
      setDraft('');
      setReplyingTo(null);
    } catch (err) {
      failed('Could not send message', err);
    } finally {
      setSending(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  };

  const windowText = windowRemainingText(conv);

  return (
    <div className="web-inbox-page">
      <header className="web-inbox-page__head">
        <div className="web-inbox-page__identity">
          <h2 className="web-inbox-page__title">{conv.title}</h2>
          <Badge tone="default" text={`${platformLabel(conv.platform)}${conv.connectorId ? ` · ${conv.connectorId}` : ''}`} />
          <Badge tone={modeTone(conv.mode)} text={modeLabel(conv.mode)} />
          {windowText === undefined ? null : (
            <Badge tone={conv.windowOpen ? 'info' : 'warning'} text={windowText} />
          )}
          {conv.contactPhone ? <span className="web-inbox-page__meta">{conv.contactPhone}</span> : null}
          {conv.assignee ? <span className="web-inbox-page__meta">{`Assigned: ${conv.assignee.replace(/^user:/, '@')}`}</span> : null}
          {conv.waitingTeam ? <span className="web-inbox-page__meta">{`Queue: ${conv.waitingTeam.replace(/^team:/, '#')}`}</span> : null}
        </div>

        <div className="web-inbox-page__actions">
          <OperationButtons place={place} operations={operations} />
          {closeOp === undefined ? null : (
            <Button label="Close" onClick={() => void runOperation(scena, place, closeOp)} />
          )}
          {conv.contactId ? (
            <Button
              label="Contact"
              onClick={() => void scena.commands.execute('ahp.openListRecord', { host, scheme: 'x-ahpd-contacts', id: conv.contactId })}
            />
          ) : null}
          {sessionUri ? (
            <Button
              label="AHP Session"
              onClick={() => void scena.commands.execute('ahp.openSession', { host, resource: sessionUri })}
            />
          ) : null}
        </div>
      </header>

      <div className="web-inbox-page__messages">
        {messages.length === 0 ? (
          <Note inset>No messages recorded in this conversation yet.</Note>
        ) : messages.map((msg) => {
          const outbound = msg.direction === 'outbound';
          const receipt = outbound ? receiptGlyph(msg.status) : null;
          const quoted = msg.replyTo ? msgByTurnOrId.get(msg.replyTo) : undefined;
          const isFav = me !== undefined ? msg.favorites.includes(me) : msg.favorites.length > 0;
          const offeredActions = (msg.actions ?? [])
            .map((id) => actionsById.get(id))
            .filter((decl): decl is MessageActionDecl => decl !== undefined);

          return (
            <article
              key={msg.id}
              className={`web-inbox-msg ${outbound ? 'web-inbox-msg--outbound' : 'web-inbox-msg--inbound'} ${msg.pinned ? 'web-inbox-msg--pinned' : ''}`}
            >
              <div className="web-inbox-msg__bubble">
                <div className="web-inbox-msg__sender">
                  {msg.senderName ?? msg.sender.replace(/^(user:|contact:|flow:|bot:)/, '')}
                  {msg.pinned ? ' · 📌 Pinned' : ''}
                </div>
                {quoted ? (
                  <div className="web-inbox-msg__quote">
                    {`${quoted.senderName ?? quoted.sender}: ${quoted.text.slice(0, 90)}`}
                  </div>
                ) : null}
                <div className="web-inbox-msg__text">{msg.text}</div>
                {msg.error ? <div className="web-inbox-msg__error">{msg.error}</div> : null}
                <div className="web-inbox-msg__footer">
                  <span>{shortTime(msg.timestamp) ?? msg.timestamp}</span>
                  <span>
                    {isFav ? '★ ' : ''}
                    {receipt ? (
                      <span className={receipt.cls} title={receipt.label}>{receipt.glyph}</span>
                    ) : null}
                  </span>
                </div>
              </div>

              {msg.reactions.length > 0 ? (
                <div className="web-inbox-msg__chips">
                  {msg.reactions.map((r) => (
                    <button
                      key={r.emoji}
                      type="button"
                      className="web-inbox-msg__chip"
                      title={`Reacted by ${r.by.join(', ')}`}
                      onClick={() => void runMessageAction(msg, 'conversation/react', { emoji: r.emoji })}
                    >
                      <span>{r.emoji}</span>
                      <span>{r.by.length}</span>
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="web-inbox-msg__toolbar">
                {offeredActions.map((decl) => {
                  const active = (decl.id === 'conversation/favorite' && isFav) || (decl.id === 'conversation/pin' && msg.pinned);
                  return (
                    <button
                      key={decl.id}
                      type="button"
                      className={`web-inbox-msg__act ${active ? 'web-inbox-msg__act--active' : ''}`}
                      title={decl.label}
                      onClick={() => {
                        if (decl.clientAction === 'quoteReply') {
                          setReplyingTo(msg);
                          return;
                        }
                        if (decl.id === 'conversation/react') {
                          setReactingId((cur) => (cur === msg.id ? null : msg.id));
                          return;
                        }
                        void runMessageAction(msg, decl.id);
                      }}
                    >
                      {`${actionIcon(decl)} ${decl.label}`}
                    </button>
                  );
                })}
                {reactingId === msg.id ? (
                  <span className="web-inbox-msg__picker" role="group" aria-label="Pick reaction">
                    {QUICK_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        className="web-inbox-msg__act"
                        onClick={() => void runMessageAction(msg, 'conversation/react', { emoji })}
                      >
                        {emoji}
                      </button>
                    ))}
                  </span>
                ) : null}
              </div>
            </article>
          );
        })}
        <div ref={endRef} />
      </div>

      <footer className="web-inbox-page__composer">
        {conv.mode === 'closed' ? (
          <Alert tone="info" title="Conversation closed" message="Send a new message or take over to reopen." />
        ) : null}

        {!conv.windowOpen ? (
          <div className="web-inbox-page__expired">
            <span>The 24-hour customer service window has expired. Send an approved template to re-open the conversation.</span>
            {templateOp === undefined ? null : (
              <Button label="Send template" variant="primary" onClick={() => void runOperation(scena, place, templateOp)} />
            )}
          </div>
        ) : (
          <>
            {replyingTo === null ? null : (
              <div className="web-inbox-page__replying">
                <span>{`Replying to ${replyingTo.senderName ?? replyingTo.sender}: "${replyingTo.text.slice(0, 80)}"`}</span>
                <button type="button" className="web-inbox-msg__act" onClick={() => setReplyingTo(null)}>✕</button>
              </div>
            )}
            <div className="web-inbox-page__input-row">
              <textarea
                className="web-inbox-page__textarea"
                placeholder={chatUri === undefined ? 'Connecting to conversation session…' : `Reply to ${conv.title}… (Enter to send)`}
                value={draft}
                disabled={sending || chatUri === undefined}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKeyDown}
              />
              <Button
                label={sending ? 'Sending…' : 'Send'}
                variant="primary"
                disabled={sending || draft.trim() === '' || chatUri === undefined}
                onClick={() => void sendMessage()}
              />
            </div>
          </>
        )}
      </footer>
    </div>
  );
}
