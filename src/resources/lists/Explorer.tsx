import { useMemo, type ReactElement } from 'react';
import { useScena, useStore } from '@softov/scena/react';
import type { PickerAction } from '@softov/scena/types';
import { Alert, Note, Spinner } from '../../ui/index.js';
import { useChannelOnEach } from '../../bridges/channel.js';
import { ahpPaths } from '../../bridges/data.js';
import { refKey, refOf, useEach, useHostNames, useShownHosts } from '../../bridges/hosts.js';
import type { AdvertisedListChannel, Offers } from '../../bridges/offers.js';
import { runnableBy, useOwnGrantsOnEach } from '../../bridges/own-grants.js';
import { useServingHosts } from '../../bridges/served.js';
import { copyText } from '../../ui/control/CopyButton.js';
import { embedMode } from '../../shell/embed/index.js';
import { ExplorerList, type Row } from '../../shell/explorer/ExplorerList.js';
import { operationItems } from '../operations/run.js';
import {
  activeListRecordPath, pluginListReducer, rowScopeOperations, shortTime,
  subtitleOfRow, titleOfRow, type PluginListState,
} from './lists.js';

/** Generic dynamic sidebar explorer for any plugin `registerList` channel. */
export default function PluginListExplorer({ scheme }: { scheme: string }): ReactElement {
  const scena = useScena();
  const channelUri = `${scheme}://`;
  const reducer = useMemo(() => pluginListReducer(scheme), [scheme]);
  const shown = useShownHosts();
  const hosts = useServingHosts(shown, scheme);
  const hostName = useHostNames();
  const multi = embedMode() === 'multi';
  const { states, errors } = useChannelOnEach<PluginListState>(hosts, channelUri, reducer);
  const offers = useEach<Offers>(hosts.map((host) => ahpPaths(host).offers));
  const grants = useOwnGrantsOnEach(hosts, offers);
  const active = useStore<{ host: string; id: string }>(activeListRecordPath(scheme));

  const listMeta: AdvertisedListChannel | undefined = useMemo(
    () => offers.map((one) => one?.listChannels?.[scheme]).find((one) => one !== undefined),
    [offers, scheme],
  );

  const open = (key: string): void => {
    const { host, id } = refOf(key);
    const hostIdx = hosts.indexOf(host);
    const row = hostIdx >= 0 ? states[hostIdx]?.records.find((one) => one.id === id) : undefined;
    const openHint = listMeta?.open;
    if (openHint?.kind === 'session' && row !== undefined) {
      const field = openHint.field ?? 'sessionUri';
      const sessionUri = row.record[field];
      if (typeof sessionUri === 'string' && sessionUri !== '') {
        void scena.commands.execute('ahp.openSession', { host, resource: sessionUri });
        return;
      }
    }
    void scena.commands.execute('ahp.openListRecord', { host, scheme, id });
  };

  const rows = useMemo<Row[]>(() => hosts
    .flatMap((host, at) => (states[at]?.records ?? []).map((row) => ({
      host,
      row,
      state: states[at],
      meta: offers[at]?.listChannels?.[scheme] ?? listMeta,
      mine: grants[at] ?? null,
    })))
    .map(({ host, row, state, meta, mine }) => {
      const kindMeta = row.kind !== undefined ? meta?.kinds[row.kind] : Object.values(meta?.kinds ?? {})[0];
      const title = titleOfRow(row, meta?.display);
      const lines = subtitleOfRow(row, meta?.display, kindMeta?.schema);
      if (multi) lines.unshift(hostName(host));
      const time = meta?.display?.timestamp ? shortTime(row.record[meta.display.timestamp]) : undefined;
      const counterVal = meta?.display?.counter ? row.record[meta.display.counter] : undefined;
      const counter = typeof counterVal === 'number' && counterVal > 0 ? counterVal : 0;
      const busy = row.operation?.status === 'running';
      const errored = row.operation?.status === 'error';
      const ops = runnableBy(rowScopeOperations(meta, state, row), mine);
      const place = { host, channel: channelUri, target: row.id, held: row.record };
      const item = (label: string, run: () => void, extra: Partial<PickerAction> = {}): PickerAction => ({
        title: label,
        onSelect: (menu) => { menu.closeMenu(); run(); },
        ...extra,
      });
      const menu: PickerAction[] = [
        item('Open', () => open(refKey(host, row.id))),
        ...operationItems(scena, place, ops),
        item('Copy ID', () => void copyText(row.id), { group: 'more' }),
      ];
      return {
        key: refKey(host, row.id),
        dot: busy ? 'working' : errored ? 'failed' : counter > 0 ? 'attention' : 'quiet',
        dotLabel: busy ? 'Running' : errored ? 'Error' : kindMeta?.title ?? meta?.title ?? scheme,
        title: counter > 0 ? `${title} (${String(counter)})` : title,
        ...(time === undefined ? {} : { time }),
        lines,
        strong: counter > 0,
        menu,
      };
    }),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [hosts, states, offers, grants, listMeta, hostName, multi, scheme, channelUri]);

  const title = listMeta?.title ?? scheme;
  const error = multi ? null : errors[0] ?? null;
  const state = multi ? states.find((one) => one !== undefined) : states[0];
  const notice = hosts.length === 0
    ? <Note inset>{`No connected host serves ${title}.`}</Note>
    : error !== null
      ? <Alert tone="danger" title={`Could not read ${title}`} message={error} />
      : state === undefined
        ? <Spinner label={`Loading ${title}…`} />
        : rows.length === 0
          ? <Note inset>{`No ${title.toLowerCase()} yet.`}</Note>
          : null;

  return (
    <ExplorerList
      label={title}
      rows={rows}
      selected={active === undefined ? null : refKey(active.host, active.id)}
      onOpen={open}
      notice={notice}
      filterLabel={`Filter ${title.toLowerCase()}`}
      hostLines={multi}
    />
  );
}
