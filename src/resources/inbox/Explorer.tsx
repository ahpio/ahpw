import { useMemo, useState, type ReactElement } from 'react';
import { useScena, useStore } from '@softov/scena/react';
import type { PickerAction } from '@softov/scena/types';
import type { SessionSummary } from '@microsoft/agent-host-protocol';
import { Alert, Note, Spinner } from '../../ui/index.js';
import { useChannelOnEach } from '../../bridges/channel.js';
import { ahpPaths } from '../../bridges/data.js';
import { refKey, refOf, useEach, useHostNames, useShownHosts } from '../../bridges/hosts.js';
import type { Offers } from '../../bridges/offers.js';
import { runnableBy, useOwnGrantsOnEach } from '../../bridges/own-grants.js';
import { useServingHosts } from '../../bridges/served.js';
import { embedMode } from '../../shell/embed/index.js';
import { ExplorerList, type Row } from '../../shell/explorer/ExplorerList.js';
import { copyText } from '../../ui/control/CopyButton.js';
import { EMOJIcon } from '../emojis.js';
import { activityOf } from '../sessions/status.js';
import { operationItems } from '../operations/run.js';
import { rowScopeOperations, shortTime } from '../lists/lists.js';
import {
  ACTIVE_CONVERSATION, INBOX_SCHEME, INBOX_URI, conversationOfRow, inboxReducer,
  modeBadge, modeDot, modeLabel, platformLabel, windowRemainingText,
  type ConversationMode, type InboxState,
} from './inbox.js';
import './explorer.css';

type FilterTab = 'all' | ConversationMode;

/** Whether the AHP session at `uri`, in a host's session list, is working now. */
function isRunning(sessions: readonly SessionSummary[] | undefined, uri: string | undefined): boolean {
  if (uri === undefined || sessions === undefined) return false;
  const found = sessions.find((one) => one.resource === uri);
  return found !== undefined && activityOf(found.status) === 'running';
}

const TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'waiting', label: 'Waiting' },
  { id: 'person', label: 'Assigned' },
  { id: 'flow', label: 'Flow' },
  { id: 'bot', label: 'Bot' },
  { id: 'closed', label: 'Closed' },
];

/** Dedicated Conversations Inbox sidebar explorer with queue tabs, unread state, and takeover menu. */
export default function InboxExplorer(): ReactElement {
  const scena = useScena();
  const [tab, setTab] = useState<FilterTab>('all');
  const shown = useShownHosts();
  const hosts = useServingHosts(shown, INBOX_SCHEME);
  const hostName = useHostNames();
  const multi = embedMode() === 'multi';
  const { states, errors } = useChannelOnEach<InboxState>(hosts, INBOX_URI, inboxReducer);
  const offers = useEach<Offers>(hosts.map((host) => ahpPaths(host).offers));
  const grants = useOwnGrantsOnEach(hosts, offers);
  // Each host's AHP sessions, so a bot or flow conversation walks only while its session is working.
  const sessionLists = useEach<SessionSummary[]>(hosts.map((host) => ahpPaths(host).sessions));
  const active = useStore<{ host: string; id: string }>(ACTIVE_CONVERSATION);

  const items = useMemo(() => hosts
    .flatMap((host, at) => (states[at]?.records ?? []).map((row) => ({
      host,
      row,
      conv: conversationOfRow(row),
      state: states[at],
      listMeta: offers[at]?.listChannels?.[INBOX_SCHEME],
      mine: grants[at] ?? null,
      running: isRunning(sessionLists[at], conversationOfRow(row).sessionUri),
    })))
    .sort((a, b) => (b.conv.lastMessageAt ?? b.conv.updatedAt).localeCompare(a.conv.lastMessageAt ?? a.conv.updatedAt)),
  [hosts, states, offers, grants, sessionLists]);

  const counts = useMemo(() => {
    const map: Record<FilterTab, number> = { all: items.length, waiting: 0, person: 0, flow: 0, bot: 0, closed: 0 };
    for (const one of items) map[one.conv.mode] += 1;
    return map;
  }, [items]);

  const open = (key: string): void => {
    const { host, id } = refOf(key);
    const found = items.find((one) => one.host === host && one.conv.id === id);
    void scena.commands.execute('ahp.openConversation', {
      host,
      id,
      ...(found === undefined ? {} : {
        title: found.conv.title,
        ...(found.conv.sessionUri === undefined ? {} : { sessionUri: found.conv.sessionUri }),
      }),
    });
  };

  const rows = useMemo<Row[]>(() => items
    .filter((one) => tab === 'all' || one.conv.mode === tab)
    .map(({ host, row, conv, state, listMeta, mine, running }) => {
      const badge = modeBadge(conv.mode, conv.unreadCount, running);
      const ops = runnableBy(rowScopeOperations(listMeta, state, row), mine);
      const place = { host, channel: INBOX_URI, target: row.id, held: row.record };
      const item = (label: string, run: () => void, extra: Partial<PickerAction> = {}): PickerAction => ({
        title: label,
        onSelect: (menu) => { menu.closeMenu(); run(); },
        ...extra,
      });
      const menu: PickerAction[] = [
        item('Open conversation', () => open(refKey(host, conv.id)), { icon: EMOJIcon.inbox }),
        ...(conv.sessionUri === undefined ? [] : [item('Open AHP session', () => void scena.commands.execute('ahp.openSession', { host, resource: conv.sessionUri }), { icon: EMOJIcon.sessions })]),
        ...operationItems(scena, place, ops),
        item('Copy ID', () => void copyText(conv.id), { icon: EMOJIcon.copy, group: 'more' }),
      ];
      const windowBit = !conv.windowOpen ? 'Window expired' : windowRemainingText(conv);
      const metaLine = [
        multi ? hostName(host) : undefined,
        platformLabel(conv.platform),
        modeLabel(conv.mode),
        conv.assignee ? conv.assignee.replace(/^user:/, '@') : conv.waitingTeam ? conv.waitingTeam.replace(/^team:/, '#') : undefined,
        windowBit,
      ].filter((bit): bit is string => bit !== undefined && bit !== '').join(' \u{00B7} ');
      const lines: string[] = [metaLine];
      if (conv.lastMessageText) lines.push(conv.lastMessageText);
      const time = shortTime(conv.lastMessageAt ?? conv.updatedAt);
      return {
        key: refKey(host, conv.id),
        dot: modeDot(conv.mode, conv.unreadCount, running),
        ...(badge === undefined ? {} : { badge }),
        dotLabel: running ? `${modeLabel(conv.mode)} \u{00B7} Working` : modeLabel(conv.mode),
        initials: conv.title,
        title: conv.unreadCount > 0 ? `${conv.title} (${String(conv.unreadCount)})` : conv.title,
        ...(time === undefined ? {} : { time }),
        lines,
        strong: conv.unreadCount > 0 || conv.mode === 'waiting',
        menu,
      };
    }),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [items, tab, hostName, multi]);

  const error = multi ? null : errors[0] ?? null;
  const state = multi ? states.find((one) => one !== undefined) : states[0];
  const notice = hosts.length === 0
    ? <Note inset>No connected host serves Messaging Conversations.</Note>
    : error !== null
      ? <Alert tone="danger" title="Could not load Inbox" message={error} />
      : state === undefined
        ? <Spinner label="Loading conversations…" />
        : rows.length === 0
          ? <Note inset>{tab === 'all' ? 'No conversations yet. Send a WhatsApp message or call simulate_inbound.' : `No ${tab} conversations.`}</Note>
          : null;

  return (
    <div className="web-inbox-explorer">
      <div className="web-inbox-explorer__tabs" role="tablist" aria-label="Filter conversations by mode">
        {TABS.map((one) => (
          <button
            key={one.id}
            type="button"
            className="web-inbox-explorer__tab"
            aria-pressed={tab === one.id}
            onClick={() => setTab(one.id)}
          >
            <span>{one.label}</span>
            {counts[one.id] > 0 ? <span className="web-inbox-explorer__count">{counts[one.id]}</span> : null}
          </button>
        ))}
      </div>
      <div className="web-inbox-explorer__list">
        <ExplorerList
          label="Inbox conversations"
          rows={rows}
          selected={active === undefined ? null : refKey(active.host, active.id)}
          onOpen={open}
          notice={notice}
          filterLabel="Search conversations"
          hostLines={multi}
        />
      </div>
    </div>
  );
}
