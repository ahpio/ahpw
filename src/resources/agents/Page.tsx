import { useMemo, useState, type ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import type { PickerAction } from '@softov/scena/types';
import { Alert, Badge, type BadgeTone, Blocks, Button, ContextMenu, DangerZone, Page, PageActions, PageHead, Row } from '../../ui/index.js';
import { KeptTabs } from '../../ui/navigation/KeptTabs.js';
import type { AgentInfo } from '@microsoft/agent-host-protocol';
import { ENGINES, AGENTS, enginesReducer, agentsReducer, servesEngines, servesAgents, type EngineRow, type AgentRow } from '../../bridges/agents.js';
import { useChannel } from '../../bridges/channel.js';
import { ahpPaths } from '../../bridges/data.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import type { PeopleState } from '../../bridges/people.js';
import { PageTitle } from '../../shell/HostIcon.js';
import { PageAlert } from '../../ui/display/PageAlert.js';
import { EMOJIcon } from '../emojis.js';
import { agentModes, checkOne, isAgentOff, deleteAgent, setMode } from './actions.js';
import { useOwnGrants } from '../../bridges/own-grants.js';
import { rowOperations, type OperationsState } from '../../bridges/operations.js';
import { runnableBy } from '../../bridges/own-grants.js';
import { DangerOperations, MainOperations, OperationButtons } from '../operations/Buttons.js';
import { agentActions, agentPageMenuItems, runAgentOperation } from './main-actions.js';
import { SignInPanel } from './SignIn.js';
import './main-actions.css';
import { AgentForm } from './AgentForm.js';
import { agentTitle, mergeAgents, type MergedAgent } from './merge.js';
import { agentIcons } from './icons.js';
import { Overview } from './Overview.js';
import { Models } from './Models.js';
import { AGENT_SECTION, agentTab, agentTabKey, keepAgentTabKey, type SectionAsk } from './state.js';
import { signInOf } from './words.js';
import { KindPanel } from './Customizations.js';
import { customizationKinds, kindTabKey, kindTabTitle } from './kinds.js';

/** A status badge's tone: a served record as a ready connector, a standby one by its state. */
const toneOf = (agent: MergedAgent): BadgeTone => {
  if (agent.status === 'standalone') return 'default';
  if (agent.status === 'configured') return 'success';
  const state = agent.record?.state;
  if (state === 'unavailable' || state === 'failed') return 'danger';
  return state === 'disabled' ? 'default' : 'warning';
};

/** A button's tooltip, when the host says what its command does. */
const said = (text: string | undefined): { title?: string } => (text === undefined ? {} : { title: text });

/** The button that checks a record again; what the check finds shows in its alerts. */
function Check({ host, record }: { host: string; record: AgentRow }): ReactElement {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const check = (): void => {
    setBusy(true);
    void checkOne(host, record).finally(() => setBusy(false));
  };
  return (
    <Row align="center" wrap gap="8px">
      <Button size="sm" label={t('agents/actions/check')} disabled={busy} onClick={check} />
    </Row>
  );
}

/**
 * One agent: its head with its status, over Overview, a tab for each kind of
 * its customizations, and Settings. Settings shows for an agent with a record;
 * an agent with neither shows its Overview alone.
 */
export default function AgentPage({ host, provider }: { host: string; provider?: string }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const [menu, setMenu] = useState<{ x: number; y: number; items: PickerAction[] } | null>(null);
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const infos = useStore<AgentInfo[]>(ahpPaths(host).agents) ?? [];
  const ask = useStore<SectionAsk>(AGENT_SECTION);
  const grants = useOwnGrants(host, offers);
  const records = useChannel<OperationsState<AgentRow>>(host, servesAgents(offers) ? AGENTS.channel : undefined, agentsReducer).state;
  const engines = useChannel<PeopleState<EngineRow>>(host, servesEngines(offers) ? ENGINES.channel : undefined, enginesReducer).state;
  const agent = useMemo(
    () => mergeAgents(infos.filter((one) => one.provider === provider), (records?.records ?? []).map((one) => one.record).filter((one) => one.id === provider))[0],
    [infos, records, provider],
  );
  if (agent === undefined || provider === undefined) return <PageAlert tone="warning" message={t('agents/page/gone')} />;

  const { info, record } = agent;
  const engine = record === undefined ? undefined : engines?.records.find((one) => one.id === record.engine)?.record;
  const signIn = info === undefined ? [] : signInOf(info);
  const icons = agentIcons(record, engines?.records ?? []);
  const overview = <Overview host={host} {...(info === undefined ? {} : { info })} {...(record === undefined ? {} : { record })} {...(engine === undefined ? {} : { engine })} />;

  // A host that lists the agents' operations draws a record's buttons from them; an older host gets ahpw's own.
  const operations = record === undefined || records?.operations === undefined ? undefined : runnableBy(rowOperations(records, record), grants);
  const place = record === undefined ? undefined : { host, channel: AGENTS.channel, target: record.id, held: record as unknown as Record<string, unknown> };
  // The row's sign-in state picks the one sign-in action the page shows; Sign in again is in the row's menu.
  const actions = operations === undefined ? undefined : agentActions(operations, record?.signIn);
  // The head's '⋯' opens the row's menu without its main actions and its danger operations, which the page draws elsewhere.
  // A host that sends no sign-in state keeps today's buttons and places, as plan plugins/20261208-0321 says.
  const pageMenu = record !== undefined && record.signIn !== undefined;
  const menuItems = operations === undefined || place === undefined || !pageMenu ? [] : agentPageMenuItems(scena, place, operations, record.signIn);
  // Install and Log in show once: on the standby notice when the page shows one, else in the head.
  const standby = agent.status === 'standby' && record !== undefined && record.state !== 'failed';
  const main = actions === undefined || place === undefined
    ? null
    : <MainOperations place={place} operations={actions.main} run={(operation) => runAgentOperation(scena, place, operation)} icons />;
  const newSession = isAgentOff(record)
    ? <Button variant="primary" disabled><span aria-hidden="true">{EMOJIcon.add}</span>{t('agents/newSession')}</Button>
    : info === undefined ? null : <Button variant="primary" onClick={() => void scena.commands.execute('ahp.newSession', { host, provider })}><span aria-hidden="true">{EMOJIcon.add}</span>{t('agents/newSession')}</Button>;

  const kinds = customizationKinds(info?.customizations);
  const tabs = [
    { key: 'overview', title: t('agents/page/overview'), child: overview },
    ...(info === undefined ? [] : [{ key: 'models', title: t('agents/page/modelsTab', { count: String(info.models.length) }), child: <Models agent={info} /> }]),
    ...kinds.map((kind) => ({ key: kindTabKey(kind.kind), title: kindTabTitle(kind), child: <KindPanel host={host} tab={kind} /> })),
    ...(record === undefined ? [] : [{
      key: 'settings',
      title: t('agents/page/settings'),
      child: (
        <Blocks>
          {operations !== undefined || isAgentOff(record) ? null : <Check host={host} record={record} />}
          <AgentForm host={host} record={record} />
          {actions !== undefined && place !== undefined ? <DangerOperations place={place} operations={actions.danger} /> : (
            <DangerZone
              label={t('agents/actions/remove')}
              onConfirm={() => void deleteAgent(host, record).then((gone) => { if (gone) scena.surfaces.close(agentTab(host, provider)); })}
            />
          )}
        </Blocks>
      ),
    }]),
  ];
  const chosen = agentTabKey();
  const first = kinds[0];
  const opens = chosen === 'customizations' && first !== undefined ? kindTabKey(first.kind) : chosen;

  return (
    <Page>
      <PageHead>
        <PageTitle
          icons={icons}
          emoji={EMOJIcon.agents}
          title={agentTitle(agent)}
          uri={record === undefined ? provider : `${AGENTS.channel}${provider}`}
          state={(
            <>
              <Badge tone={toneOf(agent)} text={agent.status === 'standby' && record !== undefined ? t(`connectors/states/${record.state}`) : t(`agents/explorer/status/${agent.status}`)} />
              {signIn.some((one) => one.required) ? <Badge tone="warning" text={t('agents/page/needsSignIn')} /> : null}
            </>
          )}
        />
        {actions !== undefined && place !== undefined && pageMenu ? (
          <PageActions>
            {newSession}
            {standby ? null : main}
            {menuItems.length === 0 ? null : (
              <Button variant="tool" title={t('agents/page/menu')} ariaLabel={t('agents/page/menu')} hasPopup="menu" onClick={(event) => {
                const box = event.currentTarget.getBoundingClientRect();
                setMenu({ x: box.left, y: box.bottom, items: menuItems });
              }}>
                {EMOJIcon.more}
              </Button>
            )}
          </PageActions>
        ) : actions !== undefined && place !== undefined ? (
          <OperationButtons place={place} operations={actions.plain} run={(operation) => runAgentOperation(scena, place, operation)} icons first={newSession}>{standby ? null : main}</OperationButtons>
        ) : (
          <PageActions>
            {record === undefined ? null : agentModes(offers, record, grants).map((mode) => (
              <Button key={mode} label={t(`agents/actions/${mode}`)} {...said(offers.described[AGENTS[mode]])} onClick={() => void setMode(host, record, mode)} />
            ))}
            {newSession}
          </PageActions>
        )}
      </PageHead>
      {menu === null ? null : <ContextMenu spec={{ items: menu.items }} x={menu.x} y={menu.y} onClose={() => setMenu(null)} />}
      {!standby || record === undefined ? null : (
        <Alert tone={record.state === 'disabled' ? 'info' : record.state === 'unavailable' ? 'danger' : 'warning'}>
          {/* An agent that offers Install is unavailable because its program is missing, not its engine. */}
          <span>{record.state === 'unavailable' && actions?.main.some((one) => one.id === 'install') === true ? t('agents/page/standby/missing') : t(`agents/page/standby/${record.state}`, { engine: record.engine })}</span>
          {main === null || actions?.main.length === 0 ? null : <span className="web-agent-actions">{main}</span>}
        </Alert>
      )}
      {record === undefined || actions === undefined ? null : <SignInPanel host={host} record={record} />}
      {tabs.length === 1 ? overview : (
        <KeptTabs
          key={ask?.host === host && ask.provider === provider ? ask.at : 0}
          tabs={tabs}
          defaultValue={opens}
          onChange={keepAgentTabKey}
        />
      )}
    </Page>
  );
}
