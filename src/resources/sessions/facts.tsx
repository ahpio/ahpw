import type { ReactElement } from 'react';
import type { AgentInfo, ChatState, Customization, SessionActiveClient, SessionState, SessionSummary, TerminalState } from '@microsoft/agent-host-protocol';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Badge, Button, type DetailItem, Row, StatusDot } from '../../ui/index.js';
import type { Scena } from '@softov/scena/types';
import { ahpPaths, hostBridge, type HostFacts } from '../../bridges/data.js';
import { useChannel } from '../../bridges/channel.js';
import { elapsed, folderLabel } from '../../bridges/words.js';
import { plural } from '../../i18n/locales.js';
import { CopyButton } from '../../ui/control/CopyButton.js';
import { embedMode } from '../../shell/embed/index.js';
import { HostTag } from '../../shell/explorer/HostLines.js';
import { foldTerminal, inFolder } from '../terminals/terminal.js';
import { useAgentIconSrc } from '../agents/icons.js';
import { counted } from '../agents/words.js';
import { customizationKinds } from '../agents/kinds.js';
import { EMOJIcon } from '../emojis.js';
import { clientName, clientPlugins } from './tooling.js';
import { tokens, totalsOf, when } from './turn.js';
import './facts.css';
import '../files/diff-page.css';

/** A terminal, as a link that opens it, while its directory is in the session's folder. */
function FolderTerminal({ host, uri, folder }: { host: string; uri: string; folder: string }): ReactElement | null {
  const scena = useScena();
  const { t } = useI18n();
  const { state } = useChannel<TerminalState>(host, uri, foldTerminal);
  if (!inFolder(state?.cwd, folder)) return null;
  return (
    <Button variant="link" title={t('sessions/details/openTerminal')} onClick={() => void scena.commands.execute('ahp.openTerminal', { uri })}>
      {state?.title === '' || state?.title === undefined ? t('sessions/details/terminal') : state.title}
    </Button>
  );
}

/** The session's agent: its own icon, its name, and a click that opens its page. */
function AgentLink({ host, provider }: { host: string; provider: string }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const iconSrc = useAgentIconSrc([host]);
  const src = iconSrc(host, provider);
  const agents = useStore<AgentInfo[]>(ahpPaths(host).agents) ?? [];
  const name = agents.find((one) => one.provider === provider)?.displayName ?? provider;
  return (
    <Button variant="link" title={t('sessions/details/openAgent')} onClick={() => void scena.commands.execute('ahp.openAgent', { host, provider, title: name })}>
      <span className="web-details__agent">
        {src === undefined ? <span aria-hidden="true">{EMOJIcon.agents}</span> : <img src={src} width={14} height={14} alt="" />}
        {name}
      </span>
    </Button>
  );
}

/**
 * A count that opens the view it counts, in the sidebar or wherever that view
 * was put: what the session can use is listed there, with its switches, and
 * said here only in how many.
 */
function ViewCount({ view, text }: { view: string; text: string }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  return (
    <Button variant="link" title={t('sessions/details/showView')} onClick={() => void scena.commands.execute(`ahp.view.${view}`)}>
      {text}
    </Button>
  );
}

/**
 * The session's clients: each one's name, id and, as counts that open the
 * Tools and Plugins views, what it gives the agent; this window's marked.
 */
function ClientList({ clients, own, items }: { clients: readonly SessionActiveClient[]; own: string | undefined; items: readonly Customization[] | undefined }): ReactElement {
  const { t } = useI18n();
  return (
    <span className="web-details__clients">
      {clients.map((client) => (
        <span key={client.clientId} className="web-details__entry">
          <span className="web-details__client">
            <StatusDot tone="success" />
            <strong>{clientName(client)}</strong>
            {client.clientId === own ? <Badge text={t('sessions/clients/thisWindow')} tone="info" /> : null}
            <CopiedId id={client.clientId} />
            <ViewCount view="session:tools" text={plural('sessions/clients/tools', client.tools.length)} />
            <ViewCount view="session:plugins" text={plural('sessions/clients/plugins', clientPlugins(client, items).length)} />
          </span>
        </span>
      ))}
    </span>
  );
}

/** An id as code, with a button that copies it. */
function CopiedId({ id }: { id: string }): ReactElement {
  return (
    <span className="web-details__id">
      <code>{id}</code>
      <CopyButton text={id} />
    </span>
  );
}

/** What the facts of a session are read from. */
export interface FactsOf {
  host: string;
  summary: SessionSummary;
  session: SessionState | undefined;
  chat: ChatState | undefined;
  /** The chat the facts name; the session's default chat when absent. */
  chatUri: string | undefined;
  hostFacts: HostFacts | null | undefined;
  /** Whether the session's title is a fact: the session header already shows it. */
  title: boolean;
  /** Whether turns, working time, tokens and tool calls are facts: the header's KPIs already show them. */
  figures: boolean;
}

/**
 * A session's facts, in the order they are read: the host when there are
 * several, what runs it, its ids, where it works, when, what it did, and who
 * watches it.
 */
export function sessionFacts(scena: Scena, t: (key: string, values?: Record<string, unknown>) => string, of: FactsOf): DetailItem[] {
  const { host, summary, session, chat, hostFacts } = of;
  const totals = totalsOf(chat?.turns ?? []);
  const folder = summary.workingDirectories?.[0];
  const changes = summary.changes;
  const origin = summary.origin;
  const clients = session?.activeClients ?? [];
  const chatUri = of.chatUri ?? session?.defaultChat ?? summary.defaultChat;
  const facts: DetailItem[] = [];
  // With every host, the host first: the rest is that host's.
  if (embedMode() === 'multi') facts.push({ label: t('common/host'), value: <HostTag host={host} />, span: true });
  if (of.title) facts.push({ label: t('sessions/details/session'), value: summary.title === '' ? t('sessions/untitled') : summary.title, span: true });
  facts.push({ label: t('sessions/details/agent'), value: <AgentLink host={host} provider={summary.provider} /> });
  if (totals.models.length > 0) facts.push({ label: t('sessions/details/model'), value: totals.models.join(', ') });
  facts.push({ label: t('sessions/details/sessionId'), value: <CopiedId id={summary.resource} />, span: true });
  if (chatUri !== undefined) facts.push({ label: t('sessions/details/chatId'), value: <CopiedId id={chatUri} />, span: true });
  if (folder !== undefined) {
    facts.push({
      label: t('sessions/details/folder'),
      value: (
        <Button variant="link" title={t('sessions/details/revealFolder')} onClick={() => void scena.commands.execute('ahp.revealFolder', { host, uri: folder })}>
          <code>{folderLabel(folder)}</code>
        </Button>
      ),
    });
  }
  if (summary.project !== undefined) facts.push({ label: t('sessions/details/project'), value: summary.project.displayName });
  facts.push({ label: t('sessions/details/started'), value: when(summary.createdAt) }, { label: t('sessions/details/changed'), value: when(summary.modifiedAt) });
  if (of.figures && totals.turns > 0) {
    const cached = (chat?.turns ?? []).reduce((sum, turn) => sum + (turn.usage?.cacheReadTokens ?? 0), 0);
    facts.push({ label: t('sessions/details/turns'), value: `${totals.turns}${chat?.turnsNextCursor === undefined ? '' : '+'}` });
    facts.push({ label: t('sessions/details/working'), value: elapsed(totals.working) });
    facts.push({
      label: t('sessions/details/tokens'),
      value: `\u{2191}${tokens(totals.input)} \u{2193}${tokens(totals.output)}${cached === 0 ? '' : ` \u{00B7} ${t('sessions/details/cached', { count: tokens(cached) })}`}`,
    });
    if (totals.tools > 0) facts.push({ label: t('sessions/details/toolCalls'), value: String(totals.tools) });
  }
  // What the session can use, as counts that open the view that lists each:
  // the views hold the switches and the detail, so the facts hold neither.
  const kinds = customizationKinds(session?.customizations);
  const held = (kind: string): number => kinds.find((one) => one.kind === kind)?.count ?? 0;
  const counts: Array<[string, string]> = [['session:mcp', 'mcpServer'], ['session:skills', 'skill']];
  const shown = counts.filter(([, kind]) => held(kind) > 0);
  if (shown.length > 0) {
    facts.push({
      label: t('sessions/details/canUse'),
      value: <Row wrap gap="var(--oo-spacing-sm)">{shown.map(([view, kind]) => <ViewCount key={kind} view={view} text={counted(held(kind), kind)} />)}</Row>,
      span: true,
    });
  }
  if (origin !== undefined && String(origin.kind) === 'automation') facts.push({ label: t('sessions/details/from'), value: t('sessions/details/automation') });
  if (clients.length > 0) {
    facts.push({
      label: `${EMOJIcon.clients} ${t('sessions/details/clients', { count: clients.length })}`,
      value: <ClientList clients={clients} own={hostBridge(host).clientId()} items={session?.customizations} />,
      span: true,
    });
  }
  // Last, since it is the one fact a person acts on rather than reads.
  facts.push({
    label: `${EMOJIcon.terminal} ${t('sessions/details/terminal')}`,
    value: (
      <span className="web-details__list">
        {folder === undefined ? null : (hostFacts?.terminals ?? []).map((terminal) => <FolderTerminal key={terminal.resource} host={host} uri={terminal.resource} folder={folder} />)}
        <Button variant="link" title={folder === undefined ? t('sessions/details/newTerminalHint') : t('sessions/details/newTerminalInFolder')} onClick={() => void scena.commands.execute('ahp.newTerminal', { host, ...(folder === undefined ? {} : { cwd: folder }) })}>
          {t('sessions/details/newTerminal')}
        </Button>
      </span>
    ),
  });
  return facts;
}
