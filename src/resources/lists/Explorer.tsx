import { useMemo, useState, type ReactElement } from 'react';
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
import { EMOJIcon } from '../emojis.js';
import { operationItems } from '../operations/run.js';
import {
  activeListRecordPath, pluginListReducer, rowScopeOperations, shortTime,
  subtitleOfRow, titleOfRow, type PluginListState,
} from './lists.js';
import './explorer.css';

type Bag = Record<string, unknown>;

/** Generic dynamic sidebar explorer for any plugin `registerList` channel, with host-declared filters & sorts. */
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

  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [sortBy, setSortBy] = useState<string>('');

  const primarySchemaProps = useMemo(() => {
    const firstKind = Object.values(listMeta?.kinds ?? {})[0];
    return typeof firstKind?.schema?.properties === 'object' && firstKind.schema.properties !== null
      ? firstKind.schema.properties as Record<string, Bag>
      : {};
  }, [listMeta]);

  const effectiveSort = sortBy || listMeta?.defaultSort || '';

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

  const rows = useMemo<Row[]>(() => {
    const entries = hosts
      .flatMap((host, at) => (states[at]?.records ?? []).map((row) => ({
        host,
        row,
        state: states[at],
        meta: offers[at]?.listChannels?.[scheme] ?? listMeta,
        mine: grants[at] ?? null,
      })))
      .filter(({ row }) => {
        for (const [field, wanted] of Object.entries(filterValues)) {
          if (wanted === '') continue;
          const actual = row.record[field];
          if (String(actual ?? '') !== wanted) return false;
        }
        return true;
      });

    if (effectiveSort !== '') {
      const desc = effectiveSort.startsWith('-');
      const field = desc ? effectiveSort.slice(1) : effectiveSort;
      entries.sort((a, b) => {
        const av = a.row.record[field];
        const bv = b.row.record[field];
        if (typeof av === 'number' && typeof bv === 'number') return desc ? bv - av : av - bv;
        const cmp = String(av ?? '').localeCompare(String(bv ?? ''));
        return desc ? -cmp : cmp;
      });
    }

    return entries.map(({ host, row, state, meta, mine }) => {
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
        item('Open', () => open(refKey(host, row.id)), { icon: EMOJIcon.open }),
        ...operationItems(scena, place, ops),
        item('Copy ID', () => void copyText(row.id), { icon: EMOJIcon.copy, group: 'more' }),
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
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hosts, states, offers, grants, listMeta, hostName, multi, scheme, channelUri, filterValues, effectiveSort]);

  const declaredFilters = listMeta?.filters ?? [];
  const declaredSorts = listMeta?.sorts ?? [];
  const hasControls = declaredFilters.length > 0 || declaredSorts.length > 1;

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
          ? <Note inset>{`No ${title.toLowerCase()} match.`}</Note>
          : null;

  return (
    <div className="web-plugin-list">
      {hasControls ? (
        <div className="web-plugin-list__controls" role="toolbar" aria-label={`${title} filters and sort`}>
          {declaredFilters.map((f) => {
            const def = primarySchemaProps[f.field];
            const label = typeof def?.title === 'string' && def.title !== '' ? def.title : f.field;
            const current = filterValues[f.field] ?? '';
            if (f.type === 'boolean') {
              const activeBool = current === 'true';
              return (
                <button
                  key={f.field}
                  type="button"
                  className="web-plugin-list__chip"
                  aria-pressed={activeBool}
                  onClick={() => setFilterValues((prev) => ({ ...prev, [f.field]: activeBool ? '' : 'true' }))}
                >
                  {label}
                </button>
              );
            }
            const enumVals = Array.isArray(def?.enum) ? def.enum.filter((one): one is string => typeof one === 'string') : [];
            const enumLabels = typeof def?.enumLabels === 'object' && def.enumLabels !== null ? def.enumLabels as Record<string, string> : {};
            if (f.type === 'enum' && enumVals.length > 0) {
              return (
                <select
                  key={f.field}
                  className="web-plugin-list__select"
                  aria-label={label}
                  value={current}
                  onChange={(ev) => setFilterValues((prev) => ({ ...prev, [f.field]: ev.target.value }))}
                >
                  <option value="">{`All ${label.toLowerCase()}`}</option>
                  {enumVals.map((val) => (
                    <option key={val} value={val}>{enumLabels[val] ?? val}</option>
                  ))}
                </select>
              );
            }
            return null;
          })}
          {declaredSorts.length > 1 ? (
            <select
              className="web-plugin-list__select"
              aria-label="Sort by"
              value={effectiveSort}
              onChange={(ev) => setSortBy(ev.target.value)}
            >
              {declaredSorts.map((field) => {
                const def = primarySchemaProps[field];
                const label = typeof def?.title === 'string' && def.title !== '' ? def.title : field;
                return (
                  <option key={field} value={listMeta?.defaultSort === `-${field}` ? `-${field}` : field}>
                    {`Sort: ${label}`}
                  </option>
                );
              })}
            </select>
          ) : null}
        </div>
      ) : null}

      <div className="web-plugin-list__body">
        <ExplorerList
          label={title}
          rows={rows}
          selected={active === undefined ? null : refKey(active.host, active.id)}
          onOpen={open}
          notice={notice}
          filterLabel={`Filter ${title.toLowerCase()}`}
          hostLines={multi}
        />
      </div>
    </div>
  );
}
