import type { ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Blocks, Button, type DetailItem, DetailList, Note, ParamList, Text } from '../../ui/index.js';
import { receiveUrl, type AdapterRow, type Capability, type ConnectorRow } from '../../bridges/connectors.js';
import { ahpPaths, httpRoot } from '../../bridges/data.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { EMOJIcon } from '../emojis.js';
import { embedMode } from '../../shell/embed/index.js';
import { HostIcon } from '../../shell/HostIcon.js';
import { HostTag } from '../../shell/explorer/HostLines.js';
import { AlertList } from '../../shell/view/AlertList.js';
import { copyText } from '../../ui/control/CopyButton.js';
import { done } from '../../shell/notify/index.js';
import { PluginViewPanel } from '../plugins/PluginViewPanel.js';
import { meOn, ownerWord } from './actions.js';
import { inputsOf } from './inputs.js';
import { viewRows, type ViewRow } from './view-rows.js';
import './overview.css';

/** What the host names as the plugin of what it serves itself; it is no plugin to open. */
const HOST_PLUGIN = 'host';

/** The capability types ahpd names, in the order their groups show, with each one's icon. Another type is shown by its name, last. */
const KNOWN_TYPES = new Map([
  ['receive', EMOJIcon.receive],
  ['command', EMOJIcon.terminal],
  ['action', EMOJIcon.action],
  ['view', EMOJIcon.interface],
  ['models', EMOJIcon.model],
]);

/** Capabilities grouped by type: the known types in their order, then the others in the order they come. */
function byType(capabilities: readonly Capability[]): { type: string; items: Capability[] }[] {
  const types = [...new Set(capabilities.map((one) => one.type))];
  const order = [...KNOWN_TYPES.keys()];
  const rank = (type: string): number => (order.includes(type) ? order.indexOf(type) : order.length);
  return types
    .sort((a, b) => rank(a) - rank(b))
    .map((type) => ({ type, items: capabilities.filter((one) => one.type === type) }));
}

/** A type's icon; a type ahpd does not name gets the connector's. */
function iconOf(type: string): string {
  return KNOWN_TYPES.get(type) ?? EMOJIcon.connectors;
}

/**
 * One capability as a row: its type's icon, its title over its description,
 * and its name. Open, the description wraps, and below it come the URL its
 * calls go to, when it receives, and the values it takes.
 */
function CapabilityRow({ capability, url }: { capability: Capability; url: string | undefined }): ReactElement {
  const { t } = useI18n();
  const inputs = inputsOf(capability.input);
  const copy = (text: string): void => {
    void copyText(text).then((copied) => { if (copied) done(t('connectors/page/copied')); });
  };
  return (
    <details className="web-connector__capability">
      <summary>
        <span className="web-connector__capability-icon" aria-hidden="true">{iconOf(capability.type)}</span>
        <span className="web-connector__capability-head">
          <span className="web-connector__capability-title">{capability.title}</span>
          {capability.description === '' ? null : <span className="web-connector__capability-text">{capability.description}</span>}
        </span>
        <code className="web-connector__capability-name">{capability.name}</code>
        <span className="web-connector__caret web-connector__caret--closed" aria-hidden="true">{EMOJIcon.caretRight}</span>
        <span className="web-connector__caret web-connector__caret--open" aria-hidden="true">{EMOJIcon.caretDown}</span>
      </summary>
      {url === undefined ? null : (
        <div className="web-connector__url">
          <code aria-label={t('connectors/page/url')}>{url}</code>
          <Button size="sm" label={t('connectors/page/copy')} onClick={() => copy(url)} />
        </div>
      )}
      {inputs.length === 0 ? null : (
        <ParamList label={t('connectors/page/input')} params={inputs.map((input) => ({ name: input.name, type: input.type, required: input.required, description: input.description }))} requiredLabel={t('connectors/page/required')} />
      )}
    </details>
  );
}

/**
 * One of the connector's views: the title of the capability that declares it
 * over its description, and the view its plugin draws. A surface no capability
 * declares is named by its surface. A view the plugin has not sent says so.
 */
function ViewBlock({ host, plugin, id, row }: { host: string; plugin: string | undefined; id: string; row: ViewRow }): ReactElement {
  const { t } = useI18n();
  return (
    <section className="web-connector__view" aria-label={row.title ?? row.surface}>
      <div className="web-connector__view-head">
        <span className="web-connector__capability-icon" aria-hidden="true">{EMOJIcon.interface}</span>
        <span className="web-connector__capability-head">
          <span className="web-connector__capability-title">{row.title ?? row.surface}</span>
          {row.description === undefined || row.description === '' ? null : <span className="web-connector__capability-text">{row.description}</span>}
        </span>
        <code className="web-connector__capability-name">{row.surface}</code>
      </div>
      <div className="web-connector__view-body">
        {row.view === undefined || plugin === undefined
          ? <Note>{t('connectors/page/viewNotSent')}</Note>
          : <PluginViewPanel host={host} plugin={plugin} at={row.surface === 'main' ? `connector:${id}` : `connector:${id}:${row.surface}`} view={row.view} />}
      </div>
    </section>
  );
}

/**
 * What a connector is: the problems the host found on it, its adapter with the
 * plugin that offers it, whose it is, the views its plugin draws
 * for it, and what its adapter declares it does. The views come before the
 * capabilities, which do not repeat them, and a connector with no view has no views section. An
 * adapter no plugin registers now is named by its name. Capabilities are
 * grouped by type.
 */
export function Overview({ host, row, adapter }: { host: string; row: ConnectorRow; adapter: AdapterRow | undefined }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const plugin = adapter?.plugin;
  const facts: DetailItem[] = [
    ...(embedMode() === 'multi' ? [{ label: t('common/host'), value: <HostTag host={host} />, span: true }] : []),
    // The ID and the state are in the page head, in its address and its badge.
    {
      label: t('connectors/page/adapter'),
      value: adapter === undefined
        ? (row.adapter === undefined ? t('connectors/page/noAdapterShort') : t('connectors/page/unknownAdapter', { adapter: row.adapter }))
        : (
          <span className="web-host-label">
            <HostIcon icons={adapter.icons} size={16} />
            {adapter.title}
            {plugin === undefined ? null : (
              <>
                {' \u{00B7} '}
                {plugin === HOST_PLUGIN ? plugin : <Button variant="link" onClick={() => void scena.commands.execute('ahp.openPlugin', { host, id: plugin })}>{plugin}</Button>}
              </>
            )}
          </span>
        ),
    },
    { label: t('connectors/page/owner'), value: ownerWord(t, row.owner, meOn(offers)) },
  ];
  // A view shows in Views above with what its plugin drew; it is not listed again here.
  const capabilities = (adapter?.capabilities ?? []).filter((one) => one.type !== 'view');
  const root = httpRoot(host);
  const views = viewRows(adapter?.capabilities ?? [], row.views);

  return (
    <Blocks>
      {adapter === undefined || adapter.description === '' ? null : <p>{adapter.description}</p>}
      <AlertList alerts={row.alerts ?? []} />
      <DetailList items={facts} columns={2} />
      {views.length === 0 ? null : (
        <>
          <Text variant="h3" text={t('connectors/page/views', { count: views.length })} />
          <div className="web-connector__views">
            {views.map((one) => <ViewBlock key={one.surface} host={host} plugin={plugin} id={row.id} row={one} />)}
          </div>
        </>
      )}
      <Text variant="h3" text={t('connectors/page/capabilities', { count: capabilities.length })} />
      {capabilities.length === 0 ? <Note>{t('connectors/page/noCapabilities')}</Note> : (
        byType(capabilities).map((group) => (
          <section key={group.type} className="web-connector__group">
            <div className="web-connector__group-head">
              <span aria-hidden="true">{iconOf(group.type)}</span>
              {KNOWN_TYPES.has(group.type) ? t(`connectors/capabilities/${group.type}`) : group.type}
              {` \u{00B7} ${group.items.length}`}
            </div>
            <div className="web-connector__capabilities">
              {group.items.map((one) => (
                <CapabilityRow
                  key={`${one.type}:${one.name}`}
                  capability={one}
                  url={root === undefined ? undefined : receiveUrl(root, one, row.id)}
                />
              ))}
            </div>
          </section>
        ))
      )}
    </Blocks>
  );
}
