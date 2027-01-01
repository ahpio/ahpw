import { useMemo, useState, type ReactElement } from 'react';
import { useScena, useStore } from '@softov/scena/react';
import type { PickerAction } from '@softov/scena/types';
import { Alert, Chip, ChoicePicker, Note, Spinner } from '../../ui/index.js';
import { useChannelOnEach } from '../../bridges/channel.js';
import { ahpPaths } from '../../bridges/data.js';
import { refKey, refOf, useEach, useHostNames, useShownHosts } from '../../bridges/hosts.js';
import type { AdvertisedListChannel, Offers } from '../../bridges/offers.js';
import { mayReadChannel, runnableBy, useOwnGrantsOnEach } from '../../bridges/own-grants.js';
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

/** What an explorer shows: a list channel, and optionally a query of it on one host. */
export interface PluginListExplorerProps {
  scheme: string;
  /** The channel's query with its `?`, such as `?done=false`; the explorer then follows that channel, not the whole list. */
  query?: string;
  /** Shows the list of this host alone, and says so when the host does not serve it or the reader may not read it; without it, every shown host. */
  host?: string;
}

/**
 * Generic dynamic sidebar explorer for any plugin `registerList` channel, with host-declared filters & sorts.
 * Given `query` and `host`, it is one application view's list: the same rows, filters, sorts, open and row
 * operations, over that query of the channel.
 */
export default function PluginListExplorer({ scheme, query = '', host: pinned }: PluginListExplorerProps): ReactElement {
  const scena = useScena();
  // Row operations and a record's page run on the list as a whole; only the rows followed carry the query.
  const baseUri = `${scheme}://`;
  const channelUri = `${baseUri}${query}`;
  const reducer = useMemo(() => pluginListReducer(scheme), [scheme]);
  const shownAll = useShownHosts();
  const shown = useMemo(() => (pinned === undefined ? shownAll : [pinned]), [pinned, shownAll]);
  const served = useServingHosts(shown, scheme);
  const servedOffers = useEach<Offers>(served.map((one) => ahpPaths(one).offers));
  const servedGrants = useOwnGrantsOnEach(served, servedOffers);
  // A pinned host that the reader may not read the list on is followed no further.
  const hosts = useMemo(
    () => (pinned === undefined ? served : served.filter((_, at) => {
      const held = servedOffers[at];
      return held !== undefined && mayReadChannel(held, servedGrants[at] ?? null, scheme);
    })),
    [pinned, served, servedOffers, servedGrants, scheme],
  );
  const hostName = useHostNames();
  const multi = embedMode() === 'multi' && pinned === undefined;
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
    void scena.commands.execute('ahp.openListRecord', { host, scheme, id, ...(row === undefined ? {} : { title: titleOfRow(row, listMeta?.display) }) });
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
      const place = { host, channel: baseUri, target: row.id, held: row.record };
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
  }, [hosts, states, offers, grants, listMeta, hostName, multi, scheme, baseUri, filterValues, effectiveSort]);

  const declaredFilters = listMeta?.filters ?? [];
  const declaredSorts = listMeta?.sorts ?? [];
  const hasControls = declaredFilters.length > 0 || declaredSorts.length > 1;

  const title = listMeta?.title ?? scheme;
  const error = multi ? null : errors[0] ?? null;
  const state = multi ? states.find((one) => one !== undefined) : states[0];
  const notice = hosts.length === 0
    ? <Note inset>{pinned === undefined ? `No connected host serves ${title}.` : `${title} is not available on this host.`}</Note>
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
                <Chip
                  key={f.field}
                  label={label}
                  state={activeBool ? 'on' : 'off'}
                  onClick={() => setFilterValues((prev) => ({ ...prev, [f.field]: activeBool ? '' : 'true' }))}
                />
              );
            }
            const enumVals = Array.isArray(def?.enum) ? def.enum.filter((one): one is string => typeof one === 'string') : [];
            const enumLabels = typeof def?.enumLabels === 'object' && def.enumLabels !== null ? def.enumLabels as Record<string, string> : {};
            if (f.type === 'enum' && enumVals.length > 0) {
              return (
                <ChoicePicker
                  key={f.field}
                  variant="select"
                  ariaLabel={label}
                  value={current}
                  options={[
                    { value: '', label: `All ${label.toLowerCase()}` },
                    ...enumVals.map((val) => ({ value: val, label: enumLabels[val] ?? val })),
                  ]}
                  onChange={(next) => setFilterValues((prev) => ({ ...prev, [f.field]: next }))}
                />
              );
            }
            return null;
          })}
          {declaredSorts.length > 1 ? (
            <ChoicePicker
              variant="select"
              ariaLabel="Sort by"
              value={effectiveSort}
              options={declaredSorts.map((field) => {
                const def = primarySchemaProps[field];
                const label = typeof def?.title === 'string' && def.title !== '' ? def.title : field;
                return { value: listMeta?.defaultSort === `-${field}` ? `-${field}` : field, label: `Sort: ${label}` };
              })}
              onChange={setSortBy}
            />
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
