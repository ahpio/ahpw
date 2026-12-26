import { registerComposerCommands } from './composer-commands.js';
import { watchSessions } from './alerts.js';
import type { BindingPath, Disposable, ListSpec, Scena } from '@softov/scena/types';
import { combineDisposables, isOverlaid, resolveSurfacePresentation, translate, type ModusClass } from '@softov/scena';
import { bound, english } from '../../i18n/locales.js';
import { PRESENTATION } from '../../shell/presentation.js';
import type { AgentInfo, SessionSummary } from '@microsoft/agent-host-protocol';
import { ahpPaths, chatPickPath, hostBridge, summaryPath, titlePath, windowHost } from '../../bridges/data.js';
import { canNest, newNestedSession } from './new-nested.js';
import { HOST_FILTER_ACTION, shownHosts } from '../../bridges/hosts.js';
import { embedMode } from '../../shell/embed/index.js';
import { ACTIVE_SESSION, SESSIONS_AGENT, SESSIONS_ARCHIVED, SESSIONS_GROUPING, SESSIONS_RELOADING, SESSIONS_SHOW, SESSIONS_SORTED, SESSIONS_SORTING, SESSIONS_THEN_BY, type ActiveSession } from './state.js';
import { SESSION_SHOWS } from './status.js';
import { registerChoice } from '../../shell/explorer/choice.js';
import { AGENT_SLOT, registerAgentChoice, setAgentChoice } from './agent-choice.js';
import { DEFAULT_SORTING, isDefaultSorting, readSorting, SORT_BYS, writeSorting, type Sorting } from './sorting.js';
import { readPins, SESSIONS_PINS } from './pins.js';
import { GROUPINGS, groupingLabel, readGrouping, readThenBy, writeGrouping, writeThenBy, type Grouping } from './grouping.js';
import { PALETTE_SLOT, openPalette } from '../../shell/CommandPalette.js';
import { EMOJIcon } from '../emojis.js';
import { mountRight, RIGHT_SIDEBAR } from '../../shell/right-sidebar.js';
import { followFocus, sessionKey } from './focus.js';
import { SESSION_OPENS } from './view-settings.js';
import { surfaceOf } from './beside.js';
import { serveAsTool } from '../agent-tools/registry.js';
import { LIST_PLACES } from '../../shell/places.js';
import { PAGE_PLACES } from '../../shell/places.js';

/** The display size class the modus backend publishes. */
const MODUS_CLASS = '$/modus/class' as BindingPath;

/** The sidebar section the sessions list shows in. */
export const SESSIONS_SECTION = 'ahp:sessions';

/** A sidebar lifted over the page is put away once it has done its job. */
export function hideOverlaidSidebar(scena: Scena, modus: ModusClass, surface: 'sidebar:left' | 'sidebar:right' = 'sidebar:left'): void {
  if (!isOverlaid(resolveSurfacePresentation(surface, modus, PRESENTATION))) return;
  const current = scena.layout.get().surfaces[surface];
  if (current?.visible === false) return;
  scena.layout.setSurface(surface, { ...current, visible: false });
}

/** Arguments of `ahp.openSession`. */
export interface OpenSessionArgs {
  resource: string;
  /** The session's host; the window's host by default. */
  host?: string;
  /** `right` opens it in the right sidebar, beside the focused session; by default, where `ui.sessionOpens` says. An open session is focused where it is. */
  place?: 'main' | 'right';
  /** One of the session's chats to show, such as a nested session the list opened; by default the session's own default chat. */
  chat?: string;
  /** With a `chat`, opens it as a page of its own, beside the session's, so the two are read together. */
  detach?: boolean;
  /** The tab's name, for a chat opened as a page of its own; the session's title otherwise. */
  title?: string;
}

serveAsTool({
  id: 'ahp.openSession',
  order: 1,
  text: 'Open a session.',
  input: () => ({ type: 'object', properties: { resource: { type: 'string', description: 'Session URI' }, chat: { type: 'string', description: 'Chat URI in that session; its default chat otherwise' }, detach: { type: 'boolean', description: 'With a chat, opens it as a page of its own beside the session\'s' }, title: { type: 'string', description: 'The tab\'s name, for a detached chat' }, place: { type: 'string', enum: ['main', 'right'] }, host: { type: 'string', description: 'Host id; this session\'s by default' } }, required: ['resource'] }),
});
serveAsTool({
  id: 'ahp.newSession',
  order: 2,
  text: 'Open the New session page.',
  input: () => ({ type: 'object', properties: { provider: { type: 'string', description: 'Agent id' }, place: { type: 'string', enum: ['main', 'right'] }, host: { type: 'string', description: 'Host id; this session\'s by default' } } }),
});

/** The groupings, one command each: the header's Group menu and the palette's list; the current one is ticked. */
const GROUPING_SLOT = 'sessions:grouping';

/** The orders, one command each, in the header's Sort menu. */
const SORTING_SLOT = 'sessions:sorting';
/** The menu of the list's Show button: every session, unread, read, or at work. */
const SHOW_SLOT = 'sessions:show';

/**
 * Whether a nested session can be started in `target`: the session is known
 * and its agent holds more than one chat. The palette and the shortcut both
 * ask, so neither offers what the host would refuse.
 */
function nestable(scena: Scena, target: ActiveSession | undefined): boolean {
  if (target === undefined) return false;
  const summary = scena.store.get<SessionSummary>(summaryPath(target.host, target.resource));
  if (summary === undefined) return false;
  return canNest(scena.store.get<AgentInfo[]>(ahpPaths(target.host).agents), summary.provider);
}

/** The groupings as a palette list. */
function groupingList(): ListSpec {
  return { title: translate('sessions/explorer/group'), query: { slot: GROUPING_SLOT } };
}

/** The sessions list and the session page. */
export function registerSessions(scena: Scena): Disposable {
  const grouping = readGrouping();
  scena.store.set(SESSIONS_GROUPING, grouping === 'none' ? null : grouping);
  const thenBy = readThenBy();
  scena.store.set(SESSIONS_THEN_BY, thenBy === 'none' ? null : thenBy);
  const sorting = readSorting();
  scena.store.set(SESSIONS_SORTING, sorting);
  scena.store.set(SESSIONS_SORTED, !isDefaultSorting(sorting));
  scena.store.set(SESSIONS_PINS, readPins());
  const sortBy = (change: Partial<Sorting>): void => {
    const next = { ...(scena.store.get<Sorting>(SESSIONS_SORTING) ?? DEFAULT_SORTING), ...change };
    scena.store.set(SESSIONS_SORTING, next);
    scena.store.set(SESSIONS_SORTED, !isDefaultSorting(next));
    writeSorting(next);
  };
  const sortingNow = (): Sorting => scena.store.get<Sorting>(SESSIONS_SORTING) ?? DEFAULT_SORTING;
  return combineDisposables(
    registerChoice(scena, { resource: 'sessions', name: 'show', slot: SHOW_SLOT, path: SESSIONS_SHOW, values: SESSION_SHOWS, usual: 'all', key: 'ahpd-web.session-show' }),
    registerAgentChoice(scena),
    // An agent page's session count: the list, with only that agent's sessions.
    scena.commands.register({
      id: 'ahp.showSessionsOf',
      title: () => translate('sessions/commands/showSessions'),
      run: (ctx, args) => {
        const provider = (args as { provider?: string } | undefined)?.provider;
        if (provider === undefined) return;
        setAgentChoice(ctx.store, provider);
        return ctx.commands.execute('sidebar.activate', { section: SESSIONS_SECTION });
      },
    }),
    registerComposerCommands(scena),
    watchSessions(scena),
    followFocus(scena),
    scena.components.register({
      component: 'SessionExplorer',
      category: 'page',
      renderer: { kind: 'react', load: () => import('./Explorer.js') },
      // scena draws the section's header from these.
      props: {
        title: { t: 'sessions/explorer/title' },
        actions: [
          { command: 'ahp.newSession', icon: '+', label: { t: 'sessions/commands/newSession' } },
          { command: 'sessions.reload', icon: EMOJIcon.reload, label: { t: 'sessions/explorer/reload' }, busy: `${SESSIONS_RELOADING} == true` },
          { command: 'sessions.show', menu: SHOW_SLOT, icon: EMOJIcon.filter, label: { t: 'sessions/explorer/show' }, active: `${SESSIONS_SHOW} != null` },
          { command: 'sessions.agent', menu: AGENT_SLOT, icon: EMOJIcon.agents, label: { t: 'sessions/explorer/agent' }, active: `${SESSIONS_AGENT} != null` },
          { command: 'sessions.toggleArchived', icon: EMOJIcon.archived, label: { t: 'sessions/explorer/showArchived' }, active: `${SESSIONS_ARCHIVED} == true` },
          { command: 'sessions.group', menu: GROUPING_SLOT, icon: EMOJIcon.group, label: { t: 'sessions/explorer/group' }, active: `${SESSIONS_GROUPING} != null` },
          { command: 'sessions.sort', menu: SORTING_SLOT, icon: EMOJIcon.sort, label: { t: 'sessions/explorer/sort' }, active: `${SESSIONS_SORTED} == true` },
          HOST_FILTER_ACTION,
        ],
      },
    }),
    scena.commands.register({
      id: 'sessions.reload',
      title: () => translate('sessions/explorer/reload'),
      run: async (ctx) => {
        ctx.store.set(SESSIONS_RELOADING, true);
        try {
          await Promise.all(shownHosts(ctx.store).map((host) => hostBridge(host).reloadSessions()));
        } catch {
          // The connection reports its own failure; the list stays as it was.
        } finally {
          ctx.store.set(SESSIONS_RELOADING, false);
        }
      },
    }),
    scena.commands.register({
      id: 'sessions.toggleArchived',
      title: () => translate(scena.store.get<boolean>(SESSIONS_ARCHIVED) === true ? 'sessions/explorer/hideArchived' : 'sessions/explorer/showArchived'),
      run: (ctx) => ctx.store.set(SESSIONS_ARCHIVED, ctx.store.get<boolean>(SESSIONS_ARCHIVED) !== true),
    }),
    scena.commands.register({
      id: 'sessions.group',
      title: () => translate('sessions/explorer/group'),
      run: (ctx) => {
        if (ctx.host !== undefined) ctx.host.pushList(groupingList());
        else openPalette(ctx.scena, groupingList());
      },
    }),
    ...GROUPINGS.map((one) => scena.commands.register({
      id: `sessions.groupBy.${one}`,
      title: () => groupingLabel(one),
      category: translate('sessions/explorer/groupBy'),
      slots: [GROUPING_SLOT],
      // Every session is on the one host in mono, so grouping by host is offered with every host only.
      ...(one === 'host' ? { when: () => embedMode() === 'multi' } : {}),
      active: (ctx) => (ctx.store.get<Grouping | null>(SESSIONS_GROUPING) ?? 'none') === one,
      run: (ctx) => {
        ctx.store.set(SESSIONS_GROUPING, one === 'none' ? null : one);
        writeGrouping(one);
      },
    })),
    // Then by: the second key, offered while the list is grouped, never the first key again.
    ...GROUPINGS.map((one) => scena.commands.register({
      id: `sessions.thenBy.${one}`,
      title: () => (one === 'none' ? translate('sessions/grouping/thenNone') : groupingLabel(one)),
      category: translate('sessions/explorer/thenBy'),
      slots: [GROUPING_SLOT],
      when: () => {
        const first = scena.store.get<Grouping | null>(SESSIONS_GROUPING) ?? 'none';
        return first !== 'none' && first !== one && (one !== 'host' || embedMode() === 'multi');
      },
      active: (ctx) => (ctx.store.get<Grouping | null>(SESSIONS_THEN_BY) ?? 'none') === one,
      run: (ctx) => {
        ctx.store.set(SESSIONS_THEN_BY, one === 'none' ? null : one);
        writeThenBy(one);
      },
    })),
    scena.commands.register({
      id: 'sessions.sort',
      title: () => translate('sessions/explorer/sort'),
      run: (ctx) => {
        const list: ListSpec = { title: translate('sessions/explorer/sort'), query: { slot: SORTING_SLOT } };
        if (ctx.host !== undefined) ctx.host.pushList(list);
        else openPalette(ctx.scena, list);
      },
    }),
    ...SORT_BYS.map((one) => scena.commands.register({
      id: `sessions.sortBy.${one}`,
      title: () => translate(`sessions/sorting/${one}`),
      category: translate('sessions/explorer/sortBy'),
      slots: [SORTING_SLOT],
      active: () => sortingNow().by === one,
      run: () => sortBy({ by: one }),
    })),
    ...([true, false] as const).map((newest) => scena.commands.register({
      id: `sessions.sortOrder.${newest ? 'newest' : 'oldest'}`,
      title: () => translate(newest ? 'sessions/sorting/newest' : 'sessions/sorting/oldest'),
      category: translate('sessions/explorer/order'),
      slots: [SORTING_SLOT],
      // A name sorts A to Z; the order is for the dates.
      when: () => sortingNow().by !== 'name',
      active: () => sortingNow().newest === newest,
      run: () => sortBy({ newest }),
    })),
    scena.commands.register({
      id: 'sessions.sortUrgent',
      title: () => translate('sessions/sorting/urgent'),
      category: translate('sessions/explorer/flags'),
      slots: [SORTING_SLOT],
      active: () => sortingNow().urgent,
      run: () => sortBy({ urgent: !sortingNow().urgent }),
    }),
    scena.components.register({
      component: 'SessionPage',
      category: 'page',
      props: { icon: EMOJIcon.sessions },
      renderer: { kind: 'react', load: () => import('./Page.js') },
    }),

    scena.components.register({
      component: 'NewSessionPage',
      category: 'page',
      props: { icon: EMOJIcon.sessions },
      renderer: { kind: 'react', load: () => import('./New.js') },
    }),
    scena.components.register({
      component: 'StartPage',
      category: 'page',
      renderer: { kind: 'react', load: () => import('./Start.js') },
    }),
    // Nothing open in main: the start page, not an empty area.
    scena.surfaces.setEmpty('main', { component: 'StartPage' }),
    scena.components.register({
      component: 'SessionDetails',
      category: 'page',
      renderer: { kind: 'react', load: () => import('./Details.js') },
    }),
    scena.commands.register({
      id: 'ahp.showSessions',
      title: () => translate('sessions/commands/showSessions'),
      keywords: [english('sessions/commands/showSessions')],
      icon: EMOJIcon.sessions,
      category: 'Sessions',
      slots: [PALETTE_SLOT],
      run: (ctx) => ctx.commands.execute('sidebar.activate', { section: SESSIONS_SECTION }),
    }),
    scena.commands.register({
      id: 'ahp.newNestedSession',
      title: () => translate('sessions/explorer/newNested'),
      keywords: [english('sessions/explorer/newNested')],
      icon: '+',
      category: 'Sessions',
      slots: [PALETTE_SLOT],
      // A browser keeps Ctrl+T for a new tab, so Alt+T is there too, as Ctrl+N and Alt+N are for a new session.
      keys: ['ctrl+t', 'alt+t'],
      // Without a session named, the one whose tab was focused last, as the session views follow.
      when: () => nestable(scena, scena.store.get<ActiveSession>(ACTIVE_SESSION)),
      run: (ctx, args) => {
        const asked = args as { host?: string; resource?: string } | undefined;
        const target = asked?.resource === undefined
          ? ctx.store.get<ActiveSession>(ACTIVE_SESSION)
          : { host: asked.host ?? windowHost(), resource: asked.resource };
        if (target === undefined || !nestable(ctx.scena, target)) return;
        return newNestedSession(ctx.scena, target.host, target.resource);
      },
    }),
    scena.commands.register({
      id: 'ahp.newSession',
      title: () => translate('sessions/commands/newSession'),
      keywords: [english('sessions/commands/newSession')],
      icon: '+',
      category: 'Sessions',
      slots: [PALETTE_SLOT],
      // A browser keeps Ctrl+N for a new window, so Alt+N is there too.
      keys: ['ctrl+n', 'alt+n'],
      run: (ctx, args) => {
        const { provider, host, place: asked } = (args as { provider?: string; host?: string; place?: 'main' | 'right' } | undefined) ?? {};
        // Not asked for a place: where the page is open already, wherever a person moved it, else where `ui.sessionOpens` says.
        const at = surfaceOf(ctx.scena, 'session:new');
        // A page already open keeps its own choices, so one asked for an agent or a host starts afresh.
        if (provider !== undefined || host !== undefined) ctx.scena.surfaces.close('session:new');
        const place = asked ?? (at !== undefined ? (at === RIGHT_SIDEBAR ? 'right' : 'main') : SESSION_OPENS.read(ctx.store) === 'right' ? 'right' : 'main');
        // One New session page: opening it in one place takes it from the other.
        const other = place === 'main' ? RIGHT_SIDEBAR : 'main';
        if (ctx.surfaces.listAt(other).some((mount) => mount.key === 'session:new')) ctx.surfaces.close('session:new');
        const resource = { component: 'NewSessionPage', ...(provider === undefined ? {} : { provider }), ...(host === undefined ? {} : { host }) };
        const props = { title: bound('sessions/commands/newSession') };
        if (place === 'right') {
          ctx.surfaces.open({ surface: RIGHT_SIDEBAR, key: 'session:new', resource, props, policy: { places: PAGE_PLACES } });
          const right = ctx.scena.layout.get().surfaces[RIGHT_SIDEBAR];
          ctx.scena.layout.setSurface(RIGHT_SIDEBAR, { ...right, visible: true, activeContainerKey: 'session:new' });
          hideOverlaidSidebar(ctx.scena, ctx.store.get<ModusClass>(MODUS_CLASS) ?? 'large');
          return;
        }
        ctx.surfaces.open({ surface: 'main', key: 'session:new', resource, props, policy: { places: PAGE_PLACES } });
        hideOverlaidSidebar(ctx.scena, ctx.store.get<ModusClass>(MODUS_CLASS) ?? 'large');
      },
    }),
    scena.commands.register({
      id: 'ahp.openSession',
      title: () => translate('sessions/commands/openSession'),
      run: (ctx, args) => {
        const target = args as OpenSessionArgs | undefined;
        if (target?.resource === undefined) return;
        const { resource, host = windowHost(), chat } = target;
        // A detached chat is a page of its own, keyed by that chat, which it reads from its mount rather than from the store.
        const apart = target.detach === true && chat !== undefined && chat !== '' ? chat : undefined;
        const key = sessionKey(host, resource, apart);
        // The session's own page reads its chat from the store, so a session open already shows the chat this asked for.
        if (chat !== undefined && apart === undefined) ctx.store.set(chatPickPath(host, resource), chat);
        // Open already: focus it where it is, wherever a person moved it.
        const at = ctx.surfaces.listSurfaces().find((surface) => ctx.surfaces.listAt(surface).some((mount) => mount.key === key));
        if (at !== undefined) {
          if (at === 'main') ctx.store.set(ACTIVE_SESSION, { host, resource } satisfies ActiveSession);
          const shown = ctx.scena.layout.get().surfaces[at];
          if (at === RIGHT_SIDEBAR && shown?.visible === false) ctx.scena.layout.setSurface(at, { ...shown, visible: true });
          ctx.surfaces.focus(key);
          return;
        }
        const place = target.place ?? (SESSION_OPENS.read(ctx.store) === 'right' ? 'right' : 'main');
        // A detached page is named by what it holds, since the session's own title is on the session's own tab.
        const named = apart === undefined || target.title === undefined || target.title === '' ? undefined : target.title;
        const props = { title: named ?? { path: titlePath(host, resource) } };
        const page = { component: 'SessionPage', host, resource, ...(apart === undefined ? {} : { chat: apart }) };
        if (place === 'right') {
          // Drawn beside the session in main; its tab takes the focus, so the session panels follow it.
          ctx.surfaces.open({ surface: RIGHT_SIDEBAR, key, resource: page, props, policy: { places: PAGE_PLACES } });
          const right = ctx.scena.layout.get().surfaces[RIGHT_SIDEBAR];
          ctx.scena.layout.setSurface(RIGHT_SIDEBAR, { ...right, visible: true, activeContainerKey: key });
          hideOverlaidSidebar(ctx.scena, ctx.store.get<ModusClass>(MODUS_CLASS) ?? 'large');
          return;
        }
        ctx.store.set(ACTIVE_SESSION, { host, resource } satisfies ActiveSession);
        ctx.surfaces.open({ surface: 'main', key, resource: page, props, policy: { places: PAGE_PLACES } });
        hideOverlaidSidebar(ctx.scena, ctx.store.get<ModusClass>(MODUS_CLASS) ?? 'large');
        hideOverlaidSidebar(ctx.scena, ctx.store.get<ModusClass>(MODUS_CLASS) ?? 'large', 'sidebar:right');
      },
    }),

    // mountRight takes the title as text, so the tab is named in the language the page opened in.
    mountRight(scena, { key: 'session:details', resource: { component: 'SessionDetails' }, props: { title: { t: 'sessions/details/tab' } } }, EMOJIcon.info, { title: { t: 'sessions/details/command' } }),
    scena.surfaces.mount({
      surface: SESSIONS_SECTION,
      key: 'sessions:explorer',
      resource: { component: 'SessionExplorer' },
      // A view hides from its menu; it never closes, as in VS Code.
      policy: { closable: false, places: LIST_PLACES },
    }),
  );
}

/** The focused session's folder, a tab in the right sidebar after Changes. */
export function registerSessionFiles(scena: Scena): Disposable {
  return combineDisposables(
    scena.components.register({
      component: 'SessionFiles',
      category: 'page',
      renderer: { kind: 'react', load: () => import('./Files.js') },
    }),
    mountRight(scena, { key: 'session:files', resource: { component: 'SessionFiles' }, props: { title: { t: 'sessions/files/tab' } } }, EMOJIcon.folder, { keys: 'ctrl+shift+e' }),
  );
}

/** The focused session's tools, MCP servers, plugins, skills and subagents: tabs in the right sidebar before Files, placed with Session Info. */
export function registerSessionTooling(scena: Scena): Disposable {
  return combineDisposables(
    scena.components.register({ component: 'SessionTools', category: 'page', renderer: { kind: 'react', load: () => import('./ToolsView.js') } }),
    scena.components.register({ component: 'SessionMcpServers', category: 'page', renderer: { kind: 'react', load: () => import('./McpView.js') } }),
    scena.components.register({ component: 'SessionPlugins', category: 'page', renderer: { kind: 'react', load: () => import('./PluginsView.js') } }),
    scena.components.register({ component: 'SessionSkills', category: 'page', renderer: { kind: 'react', load: () => import('./SkillsView.js') } }),
    scena.components.register({ component: 'SessionSubagents', category: 'page', renderer: { kind: 'react', load: () => import('./SubagentsView.js') } }),
    mountRight(scena, { key: 'session:tools', resource: { component: 'SessionTools' }, props: { title: { t: 'sessions/tooling/tools' } } }, EMOJIcon.tools),
    mountRight(scena, { key: 'session:mcp', resource: { component: 'SessionMcpServers' }, props: { title: { t: 'sessions/tooling/servers' } } }, EMOJIcon.mcpServer),
    mountRight(scena, { key: 'session:plugins', resource: { component: 'SessionPlugins' }, props: { title: { t: 'sessions/tooling/plugins' } } }, EMOJIcon.plugin),
    mountRight(scena, { key: 'session:skills', resource: { component: 'SessionSkills' }, props: { title: { t: 'sessions/tooling/skills' } } }, EMOJIcon.skill),
    mountRight(scena, { key: 'session:subagents', resource: { component: 'SessionSubagents' }, props: { title: { t: 'sessions/tooling/subagents' } } }, EMOJIcon.subagent),
  );
}
