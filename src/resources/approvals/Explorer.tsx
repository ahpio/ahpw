import { useEffect, useId, useRef, useState, type ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Alert, Button, Note, Spinner } from '../../ui/index.js';
import { titlePath } from '../../bridges/data.js';
import { useHostNames } from '../../bridges/hosts.js';
import { embedMode } from '../../shell/embed/index.js';
import { failed } from '../../shell/notify/index.js';
import { dateFormat } from '../../i18n/locales.js';
import type { ChatInputRequest, StateAction } from '@microsoft/agent-host-protocol';
import { forgetSent, InputRequest } from '../sessions/Question.js';
import { SessionHostContext } from '../sessions/workspace.js';
import {
  allItems, answerApproval, answerQuestion, APPROVALS_STATE, connectorName,
  type Answered, type ApprovalItem, type ApprovalOption, type ApprovalsState,
} from './approvals.js';
import './explorer.css';

const when = dateFormat({ dateStyle: 'medium', timeStyle: 'short' });

/** An ISO time as a person reads it, or the text as given. */
function timeOf(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : when.format(date);
}

/** How long a note about an item that no longer waits stays. */
const NOTE_MS = 6000;

/** The list of what waits for the person on every host that offers it, each with the buttons its options give. */
export default function ApprovalsExplorer(): ReactElement {
  const { t } = useI18n();
  const state = useStore<ApprovalsState>(APPROVALS_STATE);
  const [note, setNote] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const say = (words: string): void => {
    window.clearTimeout(timer.current);
    setNote(words);
    timer.current = window.setTimeout(() => setNote(null), NOTE_MS);
  };

  const hosts = Object.values(state?.hosts ?? {});
  const items = allItems(state);
  const reading = hosts.length === 0 || hosts.every((one) => one.reading);
  const errors = hosts.map((one) => one.error).filter((one): one is string => one !== null);

  const notice = items.length > 0
    ? null
    : errors.length > 0
      ? <Alert tone="danger" title={t('approvals/explorer/none')} message={errors.join('\n')} />
      : reading
        ? <Spinner label={t('approvals/explorer/reading')} />
        : <Note inset>{t('approvals/explorer/empty')}</Note>;

  return (
    <div className="web-approvals">
      {/* Always in the page, so a screen reader hears a note as it comes. */}
      <div className="web-approvals__note" role="status" aria-live="polite">
        {note === null ? null : <Note small>{note}</Note>}
      </div>
      {notice}
      {items.length === 0 ? null : (
        <ul className="web-approvals__list" aria-label={t('approvals/explorer/label')}>
          {items.map(({ host, item }) => (
            <li key={`${host}\u0000${item.id}`}>
              <ApprovalCard host={host} item={item} onGone={say} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** One item: what it runs and on what, where it comes from, since when, its input as the host gave it, and its options. */
function ApprovalCard({ host, item, onGone }: { host: string; item: ApprovalItem; onGone: (words: string) => void }): ReactElement {
  const { t } = useI18n();
  const scena = useScena();
  const headingId = useId();
  const hostName = useHostNames();
  const multi = embedMode() === 'multi';
  const [busy, setBusy] = useState(false);
  const connector = connectorName(item);
  const name = item.kind === 'question' ? item.title ?? t('approvals/item/question') : item.tool ?? item.title ?? item.id;

  /** Sends an answer; a refusal leaves the item to answer again, and an item no longer waiting leaves with a note. */
  const settle = async (sending: () => Promise<Answered>, refused?: () => void): Promise<void> => {
    setBusy(true);
    let answered: Answered;
    try {
      answered = await sending();
    } catch (error) {
      setBusy(false);
      refused?.();
      failed(t('approvals/actions/failed'), error);
      return;
    }
    if (!answered.done) onGone(t(`approvals/notes/${answered.why}`, { name }));
  };
  const answer = (option: ApprovalOption): Promise<void> => settle(() => answerApproval(scena, host, item, option));

  return (
    <article className="web-approval" aria-labelledby={headingId} aria-busy={busy || undefined}>
      <h3 className="web-approval__head" id={headingId}>
        <span className="web-approval__tool">{name}</span>
        {connector === undefined ? null : <span className="web-approval__connector">{connector}</span>}
      </h3>
      {item.kind === 'tool' && item.title !== undefined && item.title !== '' && item.title !== name
        ? <p className="web-approval__title">{item.title}</p>
        : null}
      <dl className="web-approval__facts">
        <dt>{t(`approvals/source/${item.source}`)}</dt>
        <dd><Origin host={host} item={item} /></dd>
        <dt>{t('approvals/item/since')}</dt>
        <dd><time dateTime={item.since}>{timeOf(item.since)}</time></dd>
        {item.until === undefined ? null : (
          <>
            <dt>{t('approvals/item/until')}</dt>
            <dd><time dateTime={item.until}>{timeOf(item.until)}</time></dd>
          </>
        )}
        {multi ? (
          <>
            <dt>{t('approvals/item/host')}</dt>
            <dd>{hostName(host)}</dd>
          </>
        ) : null}
      </dl>
      {item.input === undefined ? null : (
        <div className="web-approval__input">
          <span className="web-approval__label">{t('approvals/item/input')}</span>
          {/* The input as the host sent it, never rewritten. */}
          <pre tabIndex={0} aria-label={t('approvals/item/input')}><code>{item.input}</code></pre>
        </div>
      )}
      {item.kind === 'question' ? (
        <QuestionAnswer host={host} item={item} settle={settle} />
      ) : (
        <div className="web-approval__actions" role="group" aria-label={t('approvals/item/answer', { name })}>
          {(item.options ?? []).map((option) => (
            <Button
              key={option.id}
              label={option.label}
              size="sm"
              variant={option.kind === 'approve' ? 'primary' : 'default'}
              disabled={busy}
              onClick={() => answer(option)}
            />
          ))}
        </div>
      )}
    </article>
  );
}

/** Where an item comes from: a link that opens its session or its automation, or its plugin's name. */
function Origin({ host, item }: { host: string; item: ApprovalItem }): ReactElement {
  const { t } = useI18n();
  const scena = useScena();
  const title = useStore<string>(titlePath(host, item.session ?? ''));
  if (item.source === 'session' && item.session !== undefined) {
    const session = item.session;
    return (
      <Button
        variant="link"
        label={title ?? session}
        title={t('approvals/item/openSession')}
        onClick={() => void scena.commands.execute('ahp.openSession', { host, resource: session, ...(item.chat === undefined ? {} : { chat: item.chat }) })}
      />
    );
  }
  if (item.source === 'scheduled' && item.automation !== undefined) {
    const automation = item.automation;
    return (
      <Button
        variant="link"
        label={automation}
        title={t('approvals/item/openAutomation')}
        onClick={() => void scena.commands.execute('ahp.openAutomation', { host, resource: automation })}
      />
    );
  }
  return <span>{item.plugin ?? item.automation ?? item.session ?? '—'}</span>;
}

/** A question's request as its chat holds it, or nothing for one without its id and questions. */
function requestOf(item: ApprovalItem): ChatInputRequest | undefined {
  const request = item.request;
  return typeof request?.['id'] === 'string' && Array.isArray(request['questions']) ? request as unknown as ChatInputRequest : undefined;
}

/**
 * A question, answered with the chat's own form: the same pages, choices and
 * fields, and the same Answer and Decline. What it sends goes to the host as
 * this item's answer, which the host hands on as the chat's own.
 */
function QuestionAnswer({ host, item, settle }: {
  host: string;
  item: ApprovalItem;
  settle: (sending: () => Promise<Answered>, refused?: () => void) => Promise<void>;
}): ReactElement {
  const { t } = useI18n();
  const scena = useScena();
  // Drawn again after a refusal, so the form is there to answer once more.
  const [round, setRound] = useState(0);
  const request = requestOf(item);
  if (request === undefined) return <Note small>{t('approvals/item/answerInChat')}</Note>;
  const send = (action: StateAction): void => {
    const said = action as unknown as { type: string; response?: unknown; answers?: Record<string, unknown> };
    if (said.type !== 'chat/inputCompleted' || (said.response !== 'accept' && said.response !== 'decline')) return;
    const response = said.response;
    void settle(() => answerQuestion(scena, host, item, response, said.answers), () => {
      forgetSent(host, request.id);
      setRound((one) => one + 1);
    });
  };
  return (
    <SessionHostContext.Provider value={host}>
      <InputRequest key={round} request={request} send={send} live response={undefined} />
    </SessionHostContext.Provider>
  );
}
