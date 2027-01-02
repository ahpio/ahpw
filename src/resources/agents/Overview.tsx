import type { ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Blocks, Button, type DetailItem, DetailList, Listable, Text } from '../../ui/index.js';
import { Markdown } from '../../shell/markdown/Markdown.js';
import type { AgentInfo, SessionSummary } from '@microsoft/agent-host-protocol';
import type { EngineRow, AgentRow } from '../../bridges/agents.js';
import { ahpPaths } from '../../bridges/data.js';
import { PLUGINS } from '../../bridges/plugins.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { embedMode } from '../../shell/embed/index.js';
import { HostTag } from '../../shell/explorer/HostLines.js';
import { AlertList } from '../../shell/view/AlertList.js';
import { meOn, ownerWord } from '../connectors/actions.js';
import { HostIcon } from '../../shell/HostIcon.js';
import { PluginViewPanel } from '../plugins/PluginViewPanel.js';
import { customizationKinds, emptyKinds } from './kinds.js';
import { capabilitiesOf, signInOf } from './words.js';

/**
 * One agent's Overview: what it is, the problems the host found on it, its
 * facts, the view its plugin draws for it, and how to sign in to it. Its
 * models and customizations have tabs of their own; the facts name only the
 * kinds it has none of. An agent the host does not serve has its record's
 * facts only.
 */
export function Overview({ host, info, record, engine }: { host: string; info?: AgentInfo; record?: AgentRow; engine?: EngineRow }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const sessions = useStore<SessionSummary[]>(ahpPaths(host).sessions) ?? [];
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const id = info?.provider ?? record?.id ?? '';
  const capabilities = info === undefined ? [] : capabilitiesOf(info);
  const signIn = info === undefined ? [] : signInOf(info);
  const count = sessions.filter((one) => one.provider === id).length;
  // The kinds the tabs have none of; an agent that lists no customizations at all says nothing of them.
  const missing = (info?.customizations ?? []).length === 0 ? [] : emptyKinds(customizationKinds(info?.customizations).filter((tab) => tab.count > 0));
  const facts: DetailItem[] = [
    ...(embedMode() === 'multi' ? [{ label: t('common/host'), value: <HostTag host={host} /> }] : []),
    // A record's ID is in the page head, in its address.
    ...(record === undefined ? [{ label: t('agents/page/facts/provider'), value: <code>{id}</code> }] : []),
    ...(record === undefined ? [] : [
      { label: t('agents/page/facts/owner'), value: ownerWord(t, record.owner, meOn(offers)) },
      // The engine with the plugin that registered it; a person who may read the host's plugins opens the plugin's page from here.
      {
        label: t('agents/page/facts/engine'),
        value: engine === undefined ? record.engine : (
          <span className="web-host-label">
            <HostIcon icons={engine.icons} size={16} />
            {engine.title}
            {' \u{00B7} '}
            {engine.plugin !== 'host' && offers.channels.includes(PLUGINS.scheme)
              ? <Button variant="link" title={t('agents/page/openPlugin', { id: engine.plugin })} onClick={() => void scena.commands.execute('ahp.openPlugin', { host, id: engine.plugin })}>{engine.plugin}</Button>
              : engine.plugin}
          </span>
        ),
      },
      { label: t('agents/page/facts/state'), value: t(`connectors/states/${record.state}`) },
    ]),
    ...(info === undefined ? [] : [
      {
        label: t('agents/page/facts/sessions'),
        value: <Button variant="link" title={t('agents/page/showSessions')} onClick={() => void scena.commands.execute('ahp.showSessionsOf', { provider: id })}>{String(count)}</Button>,
      },
      { label: t('agents/page/facts/can'), value: capabilities.length === 0 ? t('agents/page/oneChat') : capabilities.join('; ') },
      ...(missing.length === 0 ? [] : [{ label: t('agents/page/customizations'), value: t('agents/customizations/noneOf', { kinds: missing.join(', ') }) }]),
    ]),
  ];
  const description = info?.description || record?.description || '';

  return (
    <Blocks>
      {description === '' ? null : <Markdown text={description} />}
      <AlertList alerts={record?.alerts ?? []} />
      <DetailList items={facts} columns={2} />
      {record?.views?.main === undefined || engine === undefined ? null : <PluginViewPanel host={host} plugin={engine.plugin} at={`agent:${record.id}`} view={record.views.main} />}
      <Served signIn={signIn} />
    </Blocks>
  );
}

/** How a person signs in to what the agent serves. */
function Served({ signIn }: { signIn: ReturnType<typeof signInOf> }): ReactElement | null {
  const { t } = useI18n();
  if (signIn.length === 0) return null;
  return (
    <>
      <Text variant="h3" text={t('agents/page/signIn')} />
      <Listable<(typeof signIn)[number]>
        items={signIn}
        getKey={(one) => one.name}
        columns={[
          { key: 'name', label: t('agents/page/columns/resource'), sortable: true, render: (one) => one.name },
          { key: 'scopes', label: t('agents/page/columns/scopes'), render: (one) => one.scopes },
          { key: 'required', label: '', render: (one) => t(one.required ? 'agents/page/required' : 'agents/page/optional') },
        ]}
      />
    </>
  );
}
