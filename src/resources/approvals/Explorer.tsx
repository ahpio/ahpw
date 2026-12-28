import { useEffect, useId, useRef, useState, type ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Alert, Button, Note, Spinner } from '../../ui/index.js';
import { titlePath } from '../../bridges/data.js';
import { useHostNames } from '../../bridges/hosts.js';
import { embedMode } from '../../shell/embed/index.js';
import { failed } from '../../shell/notify/index.js';
import { dateFormat } from '../../i18n/locales.js';
import {
  allItems, answerApproval, APPROVALS_STATE, connectorName,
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

  const answer = async (option: ApprovalOption): Promise<void> => {
    setBusy(true);
    let answered: Answered;
    try {
      answered = await answerApproval(scena, host, item, option);
    } catch (error) {
      setBusy(false);
      failed(t('approvals/actions/failed'), error);
      return;
    }
    if (!answered.done) onGone(t(`approvals/notes/${answered.why}`, { name }));
  };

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
        <Note small>{t('approvals/item/answerInChat')}</Note>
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
