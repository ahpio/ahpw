import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactElement } from 'react';
import { useScena, useStore } from '@softov/scena/react';
import type { PickerAction } from '@softov/scena/types';
import { Alert, Badge, Button, ContextMenu, Note, ToEnd } from '../../ui/index.js';
import { ConversationComposer, type PendingAttachment } from '../../ui/chat/ConversationComposer.js';
import { MessageBubble, type BubbleActionItem } from '../../ui/chat/MessageBubble.js';
import { useChannel } from '../../bridges/channel.js';
import { ahpPaths, hostBridge } from '../../bridges/data.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { runnableBy, useOwnGrants } from '../../bridges/own-grants.js';
import { failed } from '../../shell/notify/say.js';
import { PageAlert } from '../../ui/display/PageAlert.js';
import { PageSpinner } from '../../ui/display/PageSpinner.js';
import { copyText } from '../../ui/control/CopyButton.js';
import { EMOJIcon } from '../emojis.js';
import { isDanger } from '../../bridges/operations.js';
import { operationItems, runOperation } from '../operations/run.js';
import { FileUrls } from '../files/media.js';
import { Bood } from '../bots/Bood.js';
import { BOTS, botsIn, botsReducer, type BotsState } from '../bots/catalogue.js';
import { Gallery } from '../sessions/Gallery.js';
import type { Picture } from '../sessions/pictures.js';
import { rowScopeOperations, shortTime } from '../lists/lists.js';
import {
  INBOX_SCHEME, INBOX_URI, MESSAGES_SCHEME, inboxReducer, modeLabel, modeTone,
  platformLabel, threadReducer, windowRemainingText,
  type InboxConversation, type InboxMessage, type InboxState, type MessageActionDecl, type ThreadState,
} from './inbox.js';
import { RawDialog } from './RawDialog.js';
import './page.css';

const mediaUrlCache = new Map<string, string>();
const mediaInflight = new Map<string, Promise<string>>();

async function loadMediaObjectUrl(host: string, mediaId: string): Promise<string> {
  const key = `${host}\u0000${mediaId}`;
  const cached = mediaUrlCache.get(key);
  if (cached !== undefined) return cached;
  const pending = mediaInflight.get(key);
  if (pending !== undefined) return pending;

  const task = (async () => {
    const res = await hostBridge(host).request('x-ahpd/messaging/media' as never, { id: mediaId } as never) as { data: string; mime: string };
    const binary = atob(res.data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type: res.mime || 'application/octet-stream' }));
    mediaUrlCache.set(key, url);
    return url;
  })().finally(() => {
    mediaInflight.delete(key);
  });

  mediaInflight.set(key, task);
  return task;
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function authorNameOf(msg: InboxMessage, conv: InboxConversation): string {
  if (msg.senderName && msg.senderName.trim() !== '') return msg.senderName.trim();
  if (msg.direction === 'inbound' && !conv.isGroup && conv.title) return conv.title;
  return msg.sender.replace(/^(user:|contact:|flow:|bot:)/, '');
}

const menuIconOf = (decl: MessageActionDecl): string => {
  if (decl.id === 'conversation/reply') return '↩';
  if (decl.id === 'conversation/favorite') return '★';
  if (decl.id === 'conversation/pin') return '📌';
  if (decl.id === 'messaging/retry') return '↻';
  return '•';
};

/**
 * Dedicated Inbox Conversation Chat page built on reusable `MessageBubble` and `ConversationComposer`:
 * - Reads flat conversation + messages + media + declarative messageActions from `x-ahpd-messages://<convId>`.
 * - Sends text via `x-ahpd/messaging/send` and media via `x-ahpd/messaging/sendMedia`.
 */
export default function InboxChatPage({ host, conversationId }: { host: string; conversationId?: string }): ReactElement {
  const scena = useScena();
  const threadUri = conversationId === undefined ? undefined : `${MESSAGES_SCHEME}://${conversationId}`;
  const { state: thread, error } = useChannel<ThreadState>(host, threadUri, threadReducer);
  const { state: inboxState } = useChannel<InboxState>(host, INBOX_URI, inboxReducer);
  // The bots of this host, so a bot that wrote is drawn as its own figure.
  const { state: botsState } = useChannel<BotsState>(host, BOTS, botsReducer);
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const grants = useOwnGrants(host, offers);
  const me = offers.principal;

  const conv = thread?.conversation ?? null;
  const sessionUri = conv?.sessionUri;

  const [sending, setSending] = useState(false);
  const [replyingTo, setReplyingTo] = useState<InboxMessage | null>(null);
  const [mediaUrls, setMediaUrls] = useState<Record<string, string>>({});
  const [galleryAt, setGalleryAt] = useState<number | null>(null);
  // The message whose raw payloads are open; the host answers them only to a reader of the conversation.
  const [rawOf, setRawOf] = useState<string | null>(null);
  const [headerMenu, setHeaderMenu] = useState<{ x: number; y: number; items: PickerAction[] } | null>(null);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const fileUrls = useMemo(() => new FileUrls(), []);

  useEffect(() => () => fileUrls.release(), [fileUrls]);

  // All image/sticker messages as `Picture[]` for the shared Session `Gallery` visualizer.
  const pictures = useMemo<Picture[]>(() => (thread?.messages ?? [])
    .filter((m) => m.media !== undefined && (m.media.type === 'image' || m.media.type === 'sticker'))
    .map((m) => {
      const media = m.media!;
      return {
        key: m.id,
        label: media.filename ?? media.caption ?? `${media.type}.${media.id}`,
        contentType: media.mime || 'image/jpeg',
        ...(media.uri !== undefined ? { uri: media.uri } : {}),
      };
    }),
  [thread?.messages]);
  const pictureIndexById = useMemo(() => new Map(pictures.map((p, idx) => [p.key, idx])), [pictures]);
  const botBySlug = useMemo(() => new Map(botsIn(botsState).map((one) => [one.id, one])), [botsState]);

  // Mark conversation read when opened or when unread count increases while viewing.
  useEffect(() => {
    if (conv === null || conv.unreadCount <= 0) return;
    void hostBridge(host).request('x-ahpd/messaging/read' as never, { conversation: conv.id } as never).catch(() => {});
  }, [host, conv?.id, conv?.unreadCount]);

  // Fetch local media blobs for any message with stored `media.id` and no direct URL.
  const mediaIdsKey = useMemo(() => (thread?.messages ?? [])
    .map((m) => (m.media !== undefined && m.media.url === undefined ? m.media.id : ''))
    .filter((id) => id !== '')
    .join(','), [thread?.messages]);

  useEffect(() => {
    if (mediaIdsKey === '') return;
    let alive = true;
    const ids = mediaIdsKey.split(',');
    for (const id of ids) {
      if (mediaUrls[id] !== undefined) continue;
      void loadMediaObjectUrl(host, id)
        .then((url) => {
          if (alive) setMediaUrls((prev) => (prev[id] === url ? prev : { ...prev, [id]: url }));
        })
        .catch(() => {});
    }
    return () => { alive = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host, mediaIdsKey]);

  // Auto-scroll to latest message when near bottom or on new message.
  useEffect(() => {
    if (!showScrollDown) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [thread?.messages.length, showScrollDown]);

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
    } catch (err) {
      failed('Message action failed', err);
    }
  };

  const sendText = async (text: string): Promise<void> => {
    setSending(true);
    try {
      await hostBridge(host).request('x-ahpd/messaging/send' as never, {
        conversation: conv.id,
        text,
        ...(replyingTo === null ? {} : { replyTo: replyingTo.id }),
      } as never);
      setReplyingTo(null);
    } catch (err) {
      failed('Could not send message', err);
    } finally {
      setSending(false);
    }
  };

  const sendAttachment = async (att: PendingAttachment, caption: string): Promise<void> => {
    setSending(true);
    try {
      const data = await blobToBase64(att.blob);
      await hostBridge(host).request('x-ahpd/messaging/sendMedia' as never, {
        conversation: conv.id,
        type: att.type,
        mime: att.mime,
        filename: att.filename,
        ...(caption === '' ? {} : { caption }),
        ...(replyingTo === null ? {} : { replyTo: replyingTo.id }),
        data,
      } as never);
      setReplyingTo(null);
    } catch (err) {
      failed('Could not send attachment', err);
    } finally {
      setSending(false);
    }
  };

  const onScroll = (): void => {
    const el = scrollRef.current;
    if (el === null) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollDown(distanceFromBottom > 120);
  };

  const windowText = windowRemainingText(conv);

  const buildHeaderMenuItems = (): PickerAction[] => {
    const plainOps = operationItems(scena, place, operations.filter((one) => !isDanger(one)));
    const dangerOps = operationItems(scena, place, operations.filter(isDanger));
    const navItems: PickerAction[] = [
      ...(conv.contactId ? [{
        title: 'Contact',
        icon: EMOJIcon.users,
        group: 'Open',
        onSelect: (picked) => {
          picked.closeMenu();
          void scena.commands.execute('ahp.openListRecord', { host, scheme: 'x-ahpd-contacts', id: conv.contactId });
        },
      } satisfies PickerAction] : []),
      ...(sessionUri ? [{
        title: 'AHP Session',
        icon: EMOJIcon.sessions,
        group: 'Open',
        onSelect: (picked) => {
          picked.closeMenu();
          void scena.commands.execute('ahp.openSession', { host, resource: sessionUri });
        },
      } satisfies PickerAction] : []),
    ];
    const copyId: PickerAction = {
      title: 'Copy ID',
      icon: EMOJIcon.copy,
      group: 'more',
      onSelect: (picked) => {
        picked.closeMenu();
        void copyText(conv.id);
      },
    };
    return [...plainOps, ...navItems, copyId, ...dangerOps];
  };

  const openHeaderMenu = (event: MouseEvent<HTMLButtonElement>): void => {
    const items = buildHeaderMenuItems();
    const box = event.currentTarget.getBoundingClientRect();
    setHeaderMenu({ x: box.left, y: box.bottom, items });
  };

  return (
    <div className="web-inbox-page">
      {headerMenu === null ? null : (
        <ContextMenu
          spec={{ items: headerMenu.items }}
          x={headerMenu.x}
          y={headerMenu.y}
          onClose={() => setHeaderMenu(null)}
        />
      )}

      <div className="web-inbox-page__scroll-wrap">
        <div ref={scrollRef} className="web-inbox-page__messages" onScroll={onScroll}>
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
              <Button variant="tool" title="Conversation actions" hasPopup="menu" onClick={openHeaderMenu}>
                {EMOJIcon.more}
              </Button>
            </div>
          </header>

          <div className="web-inbox-page__messages-inner">
            {messages.length === 0 ? (
              <Note inset>No messages recorded in this conversation yet.</Note>
            ) : messages.map((msg, index) => {
            const prev = index > 0 ? messages[index - 1] : undefined;
            const author = authorNameOf(msg, conv);
            const sameAuthorAsPrev = prev !== undefined
              && prev.direction === msg.direction
              && prev.sender === msg.sender
              && Math.abs(Date.parse(msg.timestamp) - Date.parse(prev.timestamp)) < 5 * 60_000;
            const quoted = msg.replyTo ? msgByTurnOrId.get(msg.replyTo) : undefined;
            const isFav = me !== undefined ? msg.favorites.includes(me) : msg.favorites.length > 0;
            const canReact = conv.capabilities.reactions && (msg.actions ?? []).includes('conversation/react');

            const bubbleActions: BubbleActionItem[] = (msg.actions ?? [])
              .filter((id) => id !== 'conversation/react')
              .map((id) => actionsById.get(id))
              .filter((decl): decl is MessageActionDecl => decl !== undefined)
              .map((decl) => {
                const active = (decl.id === 'conversation/favorite' && isFav) || (decl.id === 'conversation/pin' && msg.pinned);
                const label = decl.id === 'conversation/favorite' && isFav
                  ? 'Remove favorite'
                  : decl.id === 'conversation/pin' && msg.pinned
                    ? 'Unpin'
                    : decl.label;
                return {
                  id: decl.id,
                  label,
                  icon: menuIconOf(decl),
                  active,
                  onSelect: () => {
                    if (decl.clientAction === 'quoteReply') {
                      setReplyingTo(msg);
                      return;
                    }
                    void runMessageAction(msg, decl.id);
                  },
                };
              });
            bubbleActions.push({ id: '_raw', label: 'Raw', icon: '{}', onSelect: () => setRawOf(msg.id) });

            // A bot that wrote stands by its message as its own body, still: the chat is read, not watched.
            const bot = msg.sender.startsWith('bot:') ? botBySlug.get(msg.sender.slice('bot:'.length)) : undefined;
            const mediaUrl = msg.media !== undefined ? (msg.media.url ?? mediaUrls[msg.media.id]) : undefined;
            const picIdx = pictureIndexById.get(msg.id);

            return (
              <MessageBubble
                key={msg.id}
                id={msg.id}
                direction={msg.direction}
                authorName={author}
                showAuthor={!sameAuthorAsPrev}
                {...(bot === undefined ? {} : { avatar: <Bood body={bot.body} color={bot.color} width={26} still /> })}
                text={msg.text}
                timestamp={shortTime(msg.timestamp) ?? msg.timestamp}
                status={msg.status}
                {...(msg.error === undefined ? {} : { error: msg.error })}
                {...(quoted === undefined ? {} : { quote: { author: authorNameOf(quoted, conv), text: quoted.text || `[${quoted.messageType}]` } })}
                {...(msg.media === undefined ? {} : { media: msg.media })}
                {...(mediaUrl === undefined ? {} : { mediaUrl })}
                mediaLoading={msg.media !== undefined && mediaUrl === undefined}
                reactions={msg.reactions}
                favorited={isFav}
                pinned={msg.pinned}
                canReact={canReact}
                actions={bubbleActions}
                onReact={(emoji) => void runMessageAction(msg, 'conversation/react', { emoji })}
                {...(picIdx === undefined ? {} : { onOpenImage: () => setGalleryAt(picIdx) })}
              />
            );
          })}
            <div ref={endRef} />
          </div>
        </div>

        {showScrollDown ? (
          <ToEnd
            label="Scroll to latest"
            onClick={() => {
              setShowScrollDown(false);
              endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
            }}
          />
        ) : null}
      </div>

      {conv.mode === 'closed' ? (
        <div className="web-inbox-page__closed-bar">
          <Alert tone="info" title="Conversation closed" message="Send a message or take over to reopen." />
        </div>
      ) : null}

      <ConversationComposer
        placeholder={`Reply to ${conv.title}…`}
        disabled={false}
        sending={sending}
        windowOpen={conv.windowOpen}
        capabilities={conv.capabilities}
        replyingTo={replyingTo === null ? null : { author: authorNameOf(replyingTo, conv), text: replyingTo.text || `[${replyingTo.messageType}]` }}
        onClearReply={() => setReplyingTo(null)}
        onSendText={sendText}
        onSendAttachment={sendAttachment}
        {...(templateOp === undefined ? {} : { onOpenTemplate: () => void runOperation(scena, place, templateOp) })}
        onError={(msg) => failed('Composer error', msg)}
      />

      {rawOf === null ? null : (
        <RawDialog host={host} conversation={conv.id} messageId={rawOf} onClose={() => setRawOf(null)} />
      )}

      {galleryAt === null ? null : (
        <Gallery
          pictures={pictures}
          at={galleryAt}
          host={host}
          urls={fileUrls}
          onClose={() => setGalleryAt(null)}
        />
      )}
    </div>
  );
}
