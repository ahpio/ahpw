import { useMemo, useState, type ReactElement } from 'react';
import { chatReducer, type ChatState } from '@microsoft/agent-host-protocol';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Button, DetailList, ItemRow, Note, StatusDot } from '../../ui/index.js';
import { chatPickPath } from '../../bridges/data.js';
import { useChannel } from '../../bridges/channel.js';
import { elapsed } from '../../bridges/words.js';
import { plural } from '../../i18n/locales.js';
import { sessionOfChannel } from '../log/wire.js';
import { EMOJIcon } from '../emojis.js';
import { useActiveSession } from './active.js';
import { figuresOf } from './figures.js';
import { subagentsOf } from './header.js';
import { ACTIVITY_TONE, activityLabel } from './status.js';
import { changedLines, subagentRows, type SubagentRow } from './subagents.js';
import { useNow } from './clock.js';
import { tokens } from './turn.js';
import './tooling.css';
import { ToolingHead } from './ToolingHead.js';

/** What an open row says of its subagent's chat: the step it is on now, how long it has run, and what its turns add up to. */
function Detail({ host, chat, running }: { host: string; chat: string; running: boolean }): ReactElement {
  const { t } = useI18n();
  const { state } = useChannel<ChatState>(host, chat, chatReducer);
  const active = state?.activeTurn;
  const now = useNow(active !== undefined);
  const figures = useMemo(() => figuresOf(state?.turns ?? [], active), [state?.turns, active]);
  const started = active === undefined ? NaN : Date.parse(active.startedAt);
  const since = Number.isNaN(started) ? undefined : elapsed(now - started);
  const items = [
    ...(state?.activity === undefined || state.activity === '' ? [] : [{ label: t('sessions/subagents/doing'), value: state.activity, span: true }]),
    ...(since === undefined ? [] : [{ label: t('sessions/subagents/since'), value: since }]),
    { label: t('sessions/subagents/turns'), value: plural('sessions/info/turnCount', figures.turns) },
    { label: t('sessions/subagents/working'), value: elapsed(figures.working) },
    { label: t('sessions/subagents/tokens'), value: t('sessions/info/tokenCount', { count: tokens(figures.input + figures.output + figures.cached) }) },
  ];
  return (
    <div className="web-tooling__more">
      {state === undefined ? <Note>{t(running ? 'sessions/subagents/reading' : 'sessions/subagents/noChat')}</Note> : <DetailList inline items={items} />}
    </div>
  );
}

/** One subagent: its state as a dot, its name, what it is doing, and a button that opens its chat. */
function OneRow({ row, open, onOpen, onShow, host }: { row: SubagentRow; open: boolean; onOpen: () => void; onShow: () => void; host: string }): ReactElement {
  const { t } = useI18n();
  const changed = changedLines(row.changes);
  const line = [
    row.doing ?? (row.running ? '' : activityLabel(row.state)),
    changed === undefined ? '' : `+${String(changed.added)} -${String(changed.removed)}`,
  ].filter((part) => part !== '').join(' \u{00B7} ');
  return (
    <ItemRow
      lead={<StatusDot tone={ACTIVITY_TONE[row.state]} working={row.state === 'running'} title={activityLabel(row.state)} />}
      title={row.title === '' ? t('sessions/header/subagentN', { n: row.at }) : row.title}
      line={line}
      hint={t(open ? 'sessions/subagents/fold' : 'sessions/subagents/unfold')}
      expanded={open}
      onClick={onOpen}
      trail={<Button variant="quiet" label={EMOJIcon.external} title={t('sessions/subagents/open')} ariaLabel={t('sessions/subagents/open')} onClick={onShow} />}
    >
      {open ? <Detail host={host} chat={row.chat} running={row.running} /> : null}
    </ItemRow>
  );
}

/**
 * The focused session's subagents: one row a chat its calls hand work to, each
 * with the state of that chat, what it is doing and what it changed. A row
 * opens to the step its subagent is on now and what its turns add up to, read
 * from that chat while the row is open; the button at its end shows the chat
 * itself, here when it is this session's, else in its own session.
 */
export default function SubagentsView(): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const { host, summary, session } = useActiveSession();
  const resource = summary?.resource;
  const picked = useStore<string | null>(resource === undefined ? undefined : chatPickPath(host, resource));
  const chats = session?.chats ?? [];
  // The chat the page shows, read the way the page reads it: the pick while the session still has it, else the default.
  const chosen = picked != null && chats.some((one) => one.resource === picked) ? picked : undefined;
  const chatUri = chosen ?? session?.defaultChat ?? summary?.defaultChat;
  const { state: chat } = useChannel<ChatState>(host, chatUri, chatReducer);
  const rows = useMemo(
    () => subagentRows(subagentsOf(chat?.turns ?? [], chat?.activeTurn, chats, chat?.backgroundWork), chats),
    [chat?.turns, chat?.activeTurn, chat?.backgroundWork, chats],
  );
  const [open, setOpen] = useState<string | null>(null);
  if (summary === undefined) return <Note inset>{t('sessions/tooling/noSession')}</Note>;
  const show = (uri: string): void => {
    // This session's own chat opens on the page; another session's opens as that session.
    const own = chats.some((one) => one.resource === uri);
    const other = own ? null : sessionOfChannel(uri);
    if (own) void scena.commands.execute('ahp.openSession', { host, resource: summary.resource, chat: uri });
    else if (other !== null) void scena.commands.execute('ahp.openSession', { host, resource: other });
  };
  const running = rows.filter((one) => one.running).length;
  return (
    <div className="web-tooling">
      <ToolingHead title={t('sessions/tooling/subagents')} count={rows.length} summary={summary} />
      {rows.length === 0 ? <Note>{t('sessions/tooling/noSubagents')}</Note> : (
        <>
          <Note>{running === 0 ? plural('sessions/header/subagents', rows.length) : t('sessions/header/subagentsRunning', { running, total: rows.length })}</Note>
          {rows.map((row) => (
            <OneRow
              key={row.chat}
              row={row}
              host={host}
              open={open === row.chat}
              onOpen={() => setOpen(open === row.chat ? null : row.chat)}
              onShow={() => show(row.chat)}
            />
          ))}
        </>
      )}
    </div>
  );
}
