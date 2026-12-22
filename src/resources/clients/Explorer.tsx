import { useMemo, type ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import type { PickerAction } from '@softov/scena/types';
import { Alert, Note, Spinner } from '../../ui/index.js';
import { useChannelOnEach } from '../../bridges/channel.js';
import { ahpPaths, type HostFacts } from '../../bridges/data.js';
import { refKey, refOf, useEach, useHostNames, useShownHosts } from '../../bridges/hosts.js';
import type { Offers } from '../../bridges/offers.js';
import { rowOperations } from '../../bridges/operations.js';
import { runnableBy, useOwnGrantsOnEach } from '../../bridges/own-grants.js';
import { useServingHosts } from '../../bridges/served.js';
import { copyText } from '../../ui/control/CopyButton.js';
import { embedMode } from '../../shell/embed/index.js';
import { ExplorerList, type Row } from '../../shell/explorer/ExplorerList.js';
import { EMOJIcon } from '../emojis.js';
import { operationItems } from '../operations/run.js';
import { useNow } from '../sessions/clock.js';
import { ACTIVE_CLIENT } from './state.js';
import { CLIENTS, CLIENTS_SCHEME, clientsReducer, factsOf, isIdle, lineOf, titleOf, type ClientsState } from './rows.js';

/** The sidebar: the connections of the shown hosts that list them, in the order they arrived; this page's own is marked. */
export default function ClientExplorer(): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const shown = useShownHosts();
  const hosts = useServingHosts(shown, CLIENTS_SCHEME);
  const hostName = useHostNames();
  const multi = embedMode() === 'multi';
  const { states, errors } = useChannelOnEach<ClientsState>(hosts, CLIENTS, clientsReducer);
  const connections = useEach<HostFacts | null>(hosts.map((host) => ahpPaths(host).host));
  const offers = useEach<Offers>(hosts.map((host) => ahpPaths(host).offers));
  const grants = useOwnGrantsOnEach(hosts, offers);
  const active = useStore<{ host: string; id: string }>(ACTIVE_CLIENT);
  // Read in 5-second steps, the host's own tick, so the list is not drawn again each second.
  const now = Math.floor(useNow(hosts.length > 0) / 5000) * 5000;
  const open = (key: string): void => {
    const { host, id } = refOf(key);
    const record = states[hosts.indexOf(host)]?.records.find((one) => one.id === id)?.record;
    void scena.commands.execute('ahp.openClient', { host, id, ...(record === undefined ? {} : { title: titleOf(factsOf(record)) }) });
  };

  const rows = useMemo<Row[]>(() => hosts.flatMap((host, at) => {
    const state = states[at];
    const mine = connections[at]?.clientId;
    return (state?.records ?? []).map(({ id, record }): Row => {
      const facts = factsOf(record);
      const own = mine !== undefined && facts.clientId === mine;
      const idle = !own && isIdle(facts, now);
      const place = { host, channel: CLIENTS, target: id };
      const item = (title: string, run: () => void, extra: Partial<PickerAction> = {}): PickerAction => ({ title, onSelect: (menu) => { menu.closeMenu(); run(); }, ...extra });
      return {
        key: refKey(host, id),
        dot: own ? 'fresh' : idle ? 'quiet' : 'ok',
        dotLabel: t(own ? 'clients/explorer/thisApp' : idle ? 'clients/explorer/idle' : 'clients/explorer/connected'),
        title: titleOf(facts),
        lines: [[multi ? hostName(host) : undefined, own ? t('clients/explorer/thisApp') : undefined, lineOf(facts, t('clients/facts/hostToken'))].filter((bit) => bit !== undefined && bit !== '').join(' \u{00B7} ')],
        menu: [
          item(t('clients/actions/open'), () => open(refKey(host, id)), { icon: EMOJIcon.open }),
          ...operationItems(scena, place, runnableBy(rowOperations(state, record), grants[at] ?? null)),
          item(t('clients/actions/copyClientId'), () => void copyText(facts.clientId), { icon: EMOJIcon.copy, group: 'more' }),
        ],
      };
    });
  }),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [hosts, states, connections, grants, hostName, multi, now, t]);

  const error = multi ? null : errors[0] ?? null;
  const state = multi ? states.find((one) => one !== undefined) : states[0];
  const notice = hosts.length === 0
    ? <Note inset>{t('clients/explorer/notServed')}</Note>
    : error !== null
      ? <Alert tone="danger" title={t('clients/notices/none')} message={error} />
      : state === undefined
        ? <Spinner label={t('clients/notices/reading')} />
        : rows.length === 0 ? <Note inset>{t('clients/explorer/empty')}</Note> : null;

  return (
    <ExplorerList
      label={t('clients/explorer/title')}
      rows={rows}
      selected={active === undefined ? null : refKey(active.host, active.id)}
      onOpen={open}
      notice={notice}
      filterLabel={t('clients/explorer/filter')}
      hostLines={multi}
    />
  );
}
