import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { useI18n } from '@softov/scena/react';
import { Alert, Button, ChatView, Note, Row, Spinner, Text } from '../../../ui/index.js';
import { Markdown } from '../../../shell/markdown/Markdown.js';
import type { ChatState, SessionState, SessionSummary } from '@microsoft/agent-host-protocol';
import { hostBridge } from '../../../bridges/data.js';
import { saveFile } from '../../../lib/save-file.js';
import { CopyButton } from '../../../ui/control/CopyButton.js';
import { EMOJIcon } from '../../emojis.js';
import { Composer } from '../../sessions/Composer.js';
import { OlderTurns } from '../../sessions/OlderTurns.js';
import { Part, type Send } from '../../sessions/Parts.js';
import { SentAttachments } from '../../sessions/SentAttachments.js';
import { activityLabel, activityOf } from '../../sessions/status.js';
import { ChatContext } from '../../sessions/workspace.js';
import { Bood } from '../Bood.js';
import { colorOf } from '../look.js';
import { chatItems, sessionAsks, type BotMark, type ChatFile, type ChatItem } from './mark.js';
import '../../../shell/markdown/markdown.css';
import './bot-chat.css';

/** A file in a bot's reply: a row that saves it on this computer. */
function FileRow({ host, file }: { host: string; file: ChatFile }): ReactElement {
  const { t } = useI18n();
  const [failure, setFailure] = useState<string | null>(null);
  const download = (): void => {
    setFailure(null);
    void hostBridge(host).readBlob(file.uri, file.contentType ?? 'application/octet-stream').then(
      (blob) => saveFile(file.name, blob),
      (error: unknown) => setFailure(error instanceof Error ? error.message : String(error)),
    );
  };
  return (
    <>
      <Button title={t('bots/chat/download', { name: file.name })} onClick={download}>
        <span aria-hidden="true">{EMOJIcon.download}</span>
        <span className="web-botchat__file-name">{file.name}</span>
      </Button>
      {failure === null ? null : <Note tone="danger" small>{failure}</Note>}
    </>
  );
}

/** One thing a turn shows: the person's bubble, the bot's bubble, or a grey line. */
function Item({ host, mark, item, send, live, turnId }: { host: string; mark: BotMark; item: ChatItem; send: Send; live: boolean; turnId: string }): ReactElement {
  const { t } = useI18n();
  switch (item.kind) {
    case 'said':
      return (
        <>
          {item.text === '' ? null : (
            <div className="web-botchat__said">
              {item.text}
              <span className="web-botchat__copy"><CopyButton text={item.text} /></span>
            </div>
          )}
          {item.attachments.length === 0 ? null : (
            <div className="web-botchat__sent"><SentAttachments attachments={item.attachments} turn={turnId} /></div>
          )}
        </>
      );
    case 'reply': {
      const said = item.texts.join('\n\n');
      // No figure beside each bubble: the head already shows whose chat this is.
      return (
        <div className="web-botchat__reply">
          <div className="web-botchat__bubble">
            <span className="web-botchat__name" style={{ color: colorOf(mark.color) }}>{mark.name}</span>
            {item.texts.map((text, at) => <div key={at} className="web-md"><Markdown text={text} /></div>)}
            {item.files.map((file) => <FileRow key={file.uri} host={host} file={file} />)}
            {item.asks.map((part, at) => <Part key={at} part={part} send={send} live={live} turnId={turnId} />)}
            {said === '' ? null : <span className="web-botchat__copy"><CopyButton text={said} label={t('sessions/turn/copyReply')} /></span>}
          </div>
        </div>
      );
    }
    case 'notice':
      return <p className="web-botchat__notice" data-tone={item.tone}>{item.text}</p>;
    case 'noReply':
      return <p className="web-botchat__notice" data-tone="quiet">{t('bots/chat/noReply', { name: mark.name })}</p>;
  }
}

/**
 * A chat with a bot: the person's messages on the right, the bot's replies on
 * the left with its name and figure, notices as grey lines, and one line over
 * the composer while the bot works. A question or an approval the bot waits on
 * is drawn in its bubble; its other tools and thinking are its own work, which
 * the chat does not show. The header has the session's buttons, and its Raw
 * view shows every step in place of the bubbles.
 */
export function BotChat({ host, mark, summary, session, chat, chatUri, send, tools, rawView, refused = null, notice = null, blocked = false }: {
  host: string;
  mark: BotMark;
  summary: SessionSummary;
  session: { state: SessionState | undefined; error: string | null };
  chat: { state: ChatState | undefined; error: string | null };
  chatUri: string | undefined;
  send: Send;
  /** The session header's buttons. */
  tools: ReactNode;
  /** The Raw view while it is on, drawn in place of the bubbles. */
  rawView: ReactNode;
  /** The messages the host refused of this page, where they would have been. */
  refused?: ReactNode;
  /** What is said over the composer: the session deleted, an action refused, the agent off. */
  notice?: ReactNode;
  /** Whether the composer takes no message now. */
  blocked?: boolean;
}): ReactElement {
  const { t } = useI18n();
  const end = useRef<HTMLDivElement>(null);
  // Following the newest message, until a person scrolls up to read an older one.
  const following = useRef(true);
  // Whether the person has scrolled up, which shows the button back to the newest message.
  const [scrolledUp, setScrolledUp] = useState(false);
  const turns = chat.state?.turns ?? [];
  const active = chat.state?.activeTurn;
  const extraAsks = sessionAsks(session.state?.inputNeeded, active);
  const pendingFront = (active?.responseParts ?? []).filter((part) => (
    String(part.kind) === 'inputRequest'
    || (String(part.kind) === 'toolCall' && 'toolCall' in part
      && (part.toolCall.status === 'pending-confirmation' || part.toolCall.status === 'pending-result-confirmation'))
  )).length;
  const shown = (active?.responseParts.length ?? 0) + turns.length + pendingFront + extraAsks.length;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (following.current) end.current?.scrollIntoView({ block: 'end' });
  }, [shown]);
  // A tab drawn while hidden cannot scroll; when it shows, and whenever its box or any child changes size (e.g. an approval card opens), it goes to the newest message.
  useEffect(() => {
    const held = box.current;
    if (held === null || typeof ResizeObserver === 'undefined') return;
    const follow = (): void => {
      if (following.current) end.current?.scrollIntoView({ block: 'end' });
    };
    const watch = new ResizeObserver(follow);
    watch.observe(held);
    for (const child of held.children) watch.observe(child);
    const added = new MutationObserver((changes) => {
      for (const change of changes) for (const node of change.addedNodes) if (node instanceof Element) watch.observe(node);
    });
    added.observe(held, { childList: true });
    return () => {
      added.disconnect();
      watch.disconnect();
    };
  }, []);

  const activity = activityOf(summary.status);
  const needsInput = activity === 'input' || pendingFront > 0 || extraAsks.length > 0;
  const working = activity === 'running' || needsInput;
  const doing = chat.state?.activity ?? summary.activity;

  return (
    <ChatView
      compact
      scrollRef={box}
      onScroll={(event) => {
        const box = event.currentTarget;
        following.current = box.scrollHeight - box.scrollTop - box.clientHeight < 48;
        setScrolledUp(!following.current);
      }}
      head={(
        <Row justify="spaceBetween" align="center" gap="var(--oo-spacing-sm)">
          <Row align="center" gap="var(--oo-spacing-sm)">
            <Bood body={mark.body} color={mark.color} width={36} />
            <Text variant="h2" text={mark.name} />
          </Row>
          {tools}
        </Row>
      )}
      below={(
        <>
          {scrolledUp ? (
            <div className="web-chat__to-end">
              <Button
                variant="tool"
                shape="round"
                size="md"
                ariaLabel={t('sessions/chat/toEnd')}
                title={t('sessions/chat/toEnd')}
                onClick={() => {
                  following.current = true;
                  setScrolledUp(false);
                  end.current?.scrollIntoView({ block: 'end' });
                }}
              >{EMOJIcon.toEnd}</Button>
            </div>
          ) : null}
          {working ? (
            <p className="web-botchat__status" {...(needsInput ? { 'data-tone': 'input' } : {})}>
              <span className="web-botchat__pulse" aria-hidden="true" />
              {needsInput ? `${mark.name} \u{00B7} ${activityLabel('input')}` : t('bots/chat/working', { name: mark.name })}
              {!needsInput && doing !== undefined && doing !== null && doing !== '' ? <Note inline>{` \u{00B7} ${doing}`}</Note> : null}
            </p>
          ) : null}
        </>
      )}
      composer={chat.state === undefined || chatUri === undefined ? null : (
        <Composer
          host={host}
          chatUri={chatUri}
          activeId={active?.id}
          activeStart={active?.startedAt}
          queued={chat.state.queuedMessages}
          steering={chat.state.steeringMessage}
          draft={chat.state.draft}
          lastModel={turns.at(-1)?.message.model?.id}
          lastUsage={turns.at(-1)?.usage}
          config={session.state?.config}
          changesets={session.state?.changesets}
          backgroundWork={chat.state.backgroundWork}
          summary={summary}
          send={send}
          placeholder={t('bots/chat/message', { name: mark.name })}
          steers
          blocked={blocked}
          {...(notice === null ? {} : { notice })}
        />
      )}
    >
      {session.error === null ? null : <Alert tone="danger" message={session.error} />}
      {chat.error === null ? null : <Alert tone="danger" message={chat.error} />}
      {chatUri !== undefined && chat.state === undefined && chat.error === null ? <Spinner label={t('bots/chat/reading')} /> : null}
      {rawView ?? (
        <>
          {chatUri === undefined || chat.state?.turnsNextCursor === undefined ? null : (
            <OlderTurns host={host} chatUri={chatUri} cursor={chat.state.turnsNextCursor} />
          )}
          {turns.map((turn) => chatItems(turn, false).map((item, at) => <Item key={`${turn.id}:${at}`} host={host} mark={mark} item={item} send={send} live={false} turnId={turn.id} />))}
          {active === undefined ? null : chatItems(active, true).map((item, at) => <Item key={`${active.id}:${at}`} host={host} mark={mark} item={item} send={send} live turnId={active.id} />)}
          {extraAsks.length === 0 ? null : (
            <div className="web-botchat__reply">
              <div className="web-botchat__bubble">
                <span className="web-botchat__name" style={{ color: colorOf(mark.color) }}>{mark.name}</span>
                {extraAsks.map((ask) => (
                  <ChatContext.Provider key={ask.id} value={ask.chat}>
                    <Part
                      part={ask.part}
                      send={(action) => hostBridge(host).dispatch(ask.chat, action)}
                      live
                      turnId={ask.turnId}
                    />
                  </ChatContext.Provider>
                ))}
              </div>
            </div>
          )}
          {refused}
        </>
      )}
      {chat.state !== undefined && turns.length === 0 && active === undefined && refused === null ? <p className="web-botchat__notice" data-tone="quiet">{t('bots/chat/empty', { name: mark.name })}</p> : null}
      <div ref={end} />
    </ChatView>
  );
}
