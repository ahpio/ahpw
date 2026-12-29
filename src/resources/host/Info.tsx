import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Alert, Badge, Button, DangerZone, type DetailItem, DetailList, ItemList, ItemRow, Listable, Note, Page, PageActions, PageHead, Row, Section, Text } from '../../ui/index.js';
import { automationReducer, type AgentInfo, type AutomationCapabilities, type AutomationState } from '@microsoft/agent-host-protocol';
// import { call } from '../../lib/api.js';
import { AUTOMATIONS, ROOT, ahpPaths, hostBridge, type Connection, type HostFacts } from '../../bridges/data.js';
import { useChannel } from '../../bridges/channel.js';
import { elapsed, folderLabel } from '../../bridges/words.js';
import { when } from '../sessions/turn.js';
import { AGENTS_SECTION } from '../agents/index.js';
import { plural } from '../../i18n/locales.js';
import { TrustedFolders } from './Trusted.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { mayRestart } from '../../bridges/restart.js';
import { RESTART_HOST } from './restart.js';
import { mayUpdateHost, UPDATE_COMMAND, UPDATE_HOST, type HostVersion } from '../../bridges/update.js';
import { AUTOMATIONS_SECTION } from '../automations/index.js';
import { SESSIONS_SECTION } from '../sessions/index.js';
import { useAgentIcons } from '../agents/icons.js';
import { EMOJIcon } from '../emojis.js';
import { HostIcon, PageTitle } from '../../shell/HostIcon.js';
import { embedMode } from '../../shell/embed/index.js';
import { HOST_LIST, hostNameOf } from '../../bridges/hosts.js';
import type { ServerInfo } from '../../bridges/server-info.js';
import { memoryWords, NO_ABOUT, type HostAbout } from '../../bridges/host-about.js';
import './info.css';
import { runFacts, runsByTime } from '../automations/words.js';
import '../automations/page.css';

/** What `GET /api/status` says about the daemon process. */
interface DaemonStatus {
  pid?: number;
  url?: string;
  paths?: string[];
  startedAt?: string;
  automations?: string;
}

type Tone = 'default' | 'success' | 'warning' | 'danger' | 'info';

/** Each connection state's tone, and its word under `bridges/state`. */
const CONNECTION: Record<string, { tone: Tone; word: string }> = {
  connected: { tone: 'success', word: 'connected' },
  connecting: { tone: 'info', word: 'connecting' },
  reconnecting: { tone: 'warning', word: 'reconnecting' },
  disconnected: { tone: 'default', word: 'disconnected' },
  failed: { tone: 'danger', word: 'failed' },
};

/** The daemon's status, asked again on every new connection. */
function useDaemonStatus(generation: number): { status: DaemonStatus | null; error: string | null } {
  const [status, setStatus] = useState<DaemonStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    // ahpd's GET /api/status; off while ahpw is AHP only.
    setStatus(null);
    setError(null);
    // let alive = true;
    // call({ method: 'GET', path: '/status' })
    //   .then((answer) => { if (alive) { setStatus(answer as DaemonStatus); setError(null); } })
    //   .catch((caught: unknown) => { if (alive) setError(caught instanceof Error ? caught.message : String(caught)); });
    // return () => { alive = false; };
  }, [generation]);
  return { status, error };
}

/** A clock that moves once a second. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

/** The host's automations: how many, and when one last ran; with none, a button that creates one. */
function AutomationsFact({ host, caps }: { host: string; caps: AutomationCapabilities | null }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const { state } = useChannel<AutomationState>(host, caps === null ? undefined : AUTOMATIONS, automationReducer);
  if (caps === null) return <>{t('host/info/automationsNotOffered')}</>;
  if (state === undefined) return <>{t('common/loading')}</>;
  const entries = state.entries;
  if (entries.length === 0) {
    return caps.create === undefined
      ? <>{t('host/info/none')}</>
      : <Button label={t('automations/commands/new')} onClick={() => void scena.commands.execute('ahp.newAutomation', { host })} />;
  }
  const last = entries.flatMap((entry) => runsByTime(entry).slice(0, 1).map((run) => runFacts(run).at)).sort().at(-1);
  return (
    <Button variant="link" onClick={() => void scena.commands.execute('sidebar.activate', { section: AUTOMATIONS_SECTION })}>
      {plural('host/info/automationsCount', entries.length)}
      {' \u{00B7} '}
      {last === undefined ? t('host/info/automationsNeverRan') : t('host/info/automationsLastRan', { when: when(last) })}
    </Button>
  );
}

/** The host's agents, one row each: the name opens the agent, and the chat button starts a session with it. */
function AgentRows({ host, agents }: { host: string; agents: readonly AgentInfo[] }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const hosts = useMemo(() => [host], [host]);
  const iconsOf = useAgentIcons(hosts);
  if (agents.length === 0) return <Note>{t('host/info/none')}</Note>;
  return (
    <ItemList boxed>
      {agents.map((agent) => {
        const open = (): void => void scena.commands.execute('ahp.openAgent', { host, provider: agent.provider, title: agent.displayName });
        const line = [agent.description, agent.models.length === 0 ? '' : plural('host/info/models', agent.models.length)].filter((one) => one !== '').join(' \u{00B7} ');
        return (
          <ItemRow
            key={agent.provider}
            lead={<HostIcon icons={iconsOf(host, agent.provider)} size={24} fallback={<span aria-hidden="true">{EMOJIcon.agents}</span>} />}
            title={agent.displayName}
            meta={agent.provider}
            line={line}
            onClick={open}
            trail={(
              <Button title={t('host/info/agentChatWith', { agent: agent.displayName })} ariaLabel={t('host/info/agentChatWith', { agent: agent.displayName })} onClick={() => void scena.commands.execute('ahp.newSession', { host, provider: agent.provider })}>
                <span aria-hidden="true">{EMOJIcon.sessions}</span>
              </Button>
            )}
          />
        );
      })}
    </ItemList>
  );
}

/** The host: the connection to it, the software and machine behind it, its agents, and what it keeps. */
export default function HostInfoPage({ host }: { host: string }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const connection = useStore<Connection>(ahpPaths(host).connection);
  const facts = useStore<HostFacts | null>(ahpPaths(host).host);
  const serverSeq = useStore<number | null>(ahpPaths(host).serverSeq) ?? 0;
  const agents = useStore<AgentInfo[]>(ahpPaths(host).agents) ?? [];
  const home = useStore<string | null>(ahpPaths(host).defaultDirectory);
  const caps = useStore<AutomationCapabilities | null>(ahpPaths(host).automationCaps);
  const hostOffers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const server = useStore<ServerInfo>(ahpPaths(host).server);
  const version = useStore<HostVersion | null>(ahpPaths(host).version) ?? null;
  const mayUpdate = mayUpdateHost(hostOffers, version);
  const about = useStore<HostAbout>(ahpPaths(host).about) ?? NO_ABOUT;
  const sessions = useStore<readonly unknown[]>(ahpPaths(host).sessions) ?? [];
  // Read so the title follows a rename the embedder sends.
  useStore<unknown>(HOST_LIST);
  const { status, error } = useDaemonStatus(connection?.generation ?? 0);
  const now = useNow();
  const shown = CONNECTION[connection?.status ?? 'disconnected'] ?? CONNECTION['disconnected']!;
  const shownText = t(`bridges/state/${shown.word}`);
  const started = status?.startedAt === undefined ? NaN : Date.parse(status.startedAt);
  const principal = hostOffers.principal;
  const title = embedMode() === 'multi'
    ? hostNameOf(scena.store, host)
    : principal?.startsWith('root:') === true ? principal.slice('root:'.length) : facts?.label ?? t('host/title');

  const link: DetailItem[] = [];
  if (facts !== null && facts !== undefined) {
    link.push({ label: t('host/info/address'), value: facts.label });
    if (facts.protocolVersion !== null) link.push({ label: t('host/info/protocol'), value: facts.protocolVersion });
    if (facts.connectedAt !== null) link.push({ label: t('host/info/connected'), value: t('host/info/connectedValue', { when: when(facts.connectedAt), elapsed: elapsed(now - facts.connectedAt) }) });
    link.push({ label: t('host/info/client'), value: <code>{facts.clientId}</code> });
    if (principal !== undefined) link.push({ label: t('host/info/signedInAs'), value: principal });
    link.push({ label: t('host/info/following'), value: t('host/info/followingValue', { channels: plural('host/info/channels', facts.subscriptions), seq: serverSeq }) });
  }
  if (connection?.error !== null && connection?.error !== undefined) link.push({ label: t('host/info/lastError'), value: connection.error });

  const software: DetailItem[] = [];
  if (server !== undefined) {
    software.push({ label: t('host/info/software'), value: server.name });
    if (server.version !== null) software.push({ label: t('host/info/version'), value: server.version });
  }
  if (version?.latest !== undefined) {
    const checked = version.checkedAt === undefined ? NaN : Date.parse(version.checkedAt);
    software.push({
      label: t('host/update/latest'),
      value: version.newer
        ? t('host/update/available', { latest: version.latest })
        : Number.isNaN(checked) ? t('host/update/upToDate') : t('host/update/upToDateChecked', { when: when(checked) }),
    });
  }
  if (about.build !== undefined) software.push({ label: t('host/info/build'), value: about.build });
  software.push({
    label: t('host/info/defaultFolder'),
    value: home === null || home === undefined ? t('host/info/none') : (
      <Button variant="link" title={t('sessions/details/revealFolder')} onClick={() => void scena.commands.execute('ahp.revealFolder', { host, uri: home })}>
        <code>{folderLabel(home)}</code>
      </Button>
    ),
  });
  if (facts?.activeSessions !== null && facts?.activeSessions !== undefined) {
    software.push({
      label: t('host/info/activeSessions'),
      value: (
        <Button variant="link" onClick={() => void scena.commands.execute('sidebar.activate', { section: SESSIONS_SECTION })}>
          {`${String(facts.activeSessions)} / ${String(sessions.length)}`}
        </Button>
      ),
    });
  }

  const machine: DetailItem[] = [];
  const box = about.machine;
  if (box !== undefined) {
    const platform = [box.platform, box.architecture].filter((one) => one !== undefined).join(' \u{00B7} ');
    if (platform !== '') machine.push({ label: t('host/info/platform'), value: platform });
    if (box.cpus !== undefined) machine.push({ label: t('host/info/cpus'), value: String(box.cpus) });
    if (box.memoryBytes !== undefined) machine.push({ label: t('host/info/memory'), value: memoryWords(box.memoryBytes) });
  }

  const daemon: DetailItem[] = [];
  if (status !== null) {
    if (!Number.isNaN(started)) daemon.push({ label: t('host/info/started'), value: t('host/info/startedValue', { when: when(started), elapsed: elapsed(now - started) }) });
    if (status.pid !== undefined) daemon.push({ label: t('host/info/process'), value: String(status.pid) });
    if (status.url !== undefined) daemon.push({ label: t('host/info/address'), value: <code>{status.url}</code> });
    if (status.automations !== undefined) daemon.push({ label: t('host/info/automationsKeptIn'), value: status.automations });
    if ((status.paths ?? []).length > 0) daemon.push({ label: t('host/info/sessionsKeptIn'), value: <span className="web-lines">{status.paths!.map((one) => <code key={one}>{one}</code>)}</span> });
  }

  const terminals = facts?.terminals ?? [];
  return (
    <Page>
      <PageHead>
        <PageTitle emoji={EMOJIcon.host} title={title} uri={ROOT} state={<Badge tone={shown.tone} text={shownText} />} />
        <PageActions>
          {connection?.status === 'connected' ? null : <Button label={t('bridges/reconnectNow')} variant="primary" onClick={() => void hostBridge(host).reconnect()} />}
          <Button label={t('host/info/settings')} onClick={() => void scena.commands.execute('ahp.openSettings', { host })} />
        </PageActions>
      </PageHead>

      <Section icon={EMOJIcon.link} title={t('host/info/connection')} />
      <DetailList items={link} columns={2} />

      <Section icon={EMOJIcon.archive} title={t('host/info/server')} />
      {version?.newer === true && version.latest !== undefined ? (
        <Alert tone="info">
          {mayUpdate
            ? t('host/update/pageMay', { latest: version.latest, current: version.current })
            : t('host/update/pageRun', { latest: version.latest, current: version.current })}
          {mayUpdate
            ? <> <Button size="sm" variant="primary" label={t('host/update/button')} onClick={() => void scena.commands.execute(UPDATE_HOST, { host })} /></>
            : <> <code>{UPDATE_COMMAND}</code></>}
        </Alert>
      ) : null}
      <DetailList items={software} columns={2} />

      {machine.length === 0 ? null : (
        <>
          <Section icon={EMOJIcon.computers} title={t('host/info/machine')} />
          <DetailList items={machine} columns={2} />
        </>
      )}

      {status === null && error === null ? null : <Section icon={EMOJIcon.settings} title={t('host/info/daemon')} />}
      {error === null ? null : <Alert tone="warning" message={t('host/info/statusUnreadable', { error })} />}
      {daemon.length === 0 ? null : <DetailList items={daemon} columns={2} />}

      <Section icon={EMOJIcon.automations} title={t('host/info/automations')} />
      <Row align="start" gap={0}><AutomationsFact host={host} caps={caps ?? null} /></Row>

      <Section icon={EMOJIcon.agents} title={t('host/info/agents')} count={agents.length} />
      <AgentRows host={host} agents={agents} />

      {about.settings.length === 0 ? null : (
        <>
          <Section icon={EMOJIcon.settings} title={t('host/info/agentSettings')} />
          <ItemList boxed>
            {about.settings.map((page) => (
              <ItemRow
                key={page.provider}
                title={page.title}
                meta={page.provider}
                text={page.description}
                line={page.keys.length === 0 ? null : <span className="web-host-settings__keys">{page.keys.map((key) => <code key={key}>{key}</code>)}</span>}
              />
            ))}
          </ItemList>
        </>
      )}

      <TrustedFolders host={host} heading={<Section icon={EMOJIcon.folder} title={t('trust/host/title')} />} />

      <Section icon={EMOJIcon.terminal} title={t('host/info/terminals')} />
      {terminals.length === 0 ? <Note>{t('host/info/noTerminals')}</Note> : (
        <Listable<(typeof terminals)[number]>
          items={[...terminals]}
          getKey={(one) => one.resource}
          columns={[
            { key: 'title', label: t('host/info/terminalTitle'), sortable: true, render: (one) => one.title },
            {
              key: 'state',
              label: t('host/info/terminalState'),
              render: (one) => {
                const life = one.lifecycle as { status?: string; exitCode?: number };
                return life.status !== 'exited' ? t('host/info/running') : life.exitCode === undefined ? t('host/info/exited') : t('host/info/exitedCode', { code: life.exitCode });
              },
            },
          ]}
        />
      )}

      {mayRestart(hostOffers) ? <DangerZone label={t('host/restart/button')} description={t('host/restart/note')} onConfirm={() => void scena.commands.execute(RESTART_HOST, { host })} /> : null}
    </Page>
  );
}
