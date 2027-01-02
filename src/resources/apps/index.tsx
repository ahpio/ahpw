/**
 * Applications: mounts one activity-bar item (or Manage command) for each application row that a connected host
 * serves on `x-ahpd-apps://`, with an explorer pane for each `list` view. An application owns no data; it names
 * channels and operations, and every read and every operation is checked by the host with the reader's grants.
 */

import type { BindingPath, Disposable, Scena } from '@softov/scena/types';
import { combineDisposables, type ModusClass } from '@softov/scena';
import { PALETTE_SLOT } from '../../shell/CommandPalette.js';
import { MANAGE_SLOT } from '../../shell/manage.js';
import { oneEmoji } from '../one-emoji.js';
import { LIST_PLACES } from '../../shell/places.js';
import { ahpPaths, channelPath, hostBridge } from '../../bridges/data.js';
import { hostNameOf, onEachHost } from '../../bridges/hosts.js';
import type { Offers } from '../../bridges/offers.js';
import { mayReadChannel, ownGrantsOf, runnableBy } from '../../bridges/own-grants.js';
import { embedMode } from '../../shell/embed/index.js';
import { hideOverlaidSidebar } from '../sessions/index.js';
import { iconForList, pluginListReducer, type PluginListState } from '../lists/lists.js';
import { runOperation } from '../operations/run.js';
import {
  APPS_SCHEME, APPS_URI, allUnavailable, descriptorOf, entryView, formOperation, listNamed, navViews,
  signatureOf, splitRow, UNAVAILABLE_WORDS, viewAvailability, type AppDescriptor, type AppView,
} from './apps.js';

const MODUS_CLASS = '$/modus/class' as BindingPath;

/** What `ahp.openAppView` takes: a view of an application on a host. */
export interface OpenAppViewArgs {
  host: string;
  app: string;
  view: string;
}

/** The section an application's panes are in. */
export const appSectionOf = (host: string, id: string): string => `ahp:app:${host}:${id}`;

/** The stable key of an application's view mount, which the layout remembers. */
export const appViewKey = (host: string, id: string, view: string): string => `app:${host}:${id}:${view}`;

const HOME_KEY = '~views';

/** A glyph for an application: its icon when it is a glyph, else the list icon its name maps to. */
export const iconForApp = (icon: string | undefined, id: string, emoji?: string): string =>
  oneEmoji(emoji) ?? (icon !== undefined && icon !== '' && !/^[\w.-]+$/u.test(icon) ? icon : iconForList(icon, id));

/** Mounts every application the connected hosts serve, and keeps them as the rows and the hosts change. */
export function registerApplications(scena: Scena): Disposable {
  const mounted = new Map<string, { disp: Disposable; signature: string }>();
  const hostApps = new Map<string, Map<string, AppDescriptor>>();

  const keyOf = (host: string, id: string): string => `${host}\u0000${id}`;

  const open = (args: OpenAppViewArgs): void => {
    const app = hostApps.get(args.host)?.get(args.app);
    const view = app?.views.find((one) => one.id === args.view);
    if (app === undefined || view === undefined) return;
    const offers = scena.store.get<Offers>(ahpPaths(args.host).offers);
    const grants = ownGrantsOf(scena, args.host);
    const availability = viewAvailability(app, view, offers, grants);
    const opened = (component: string, extra: Record<string, unknown>): void => {
      scena.surfaces.open({
        surface: 'main',
        key: appViewKey(args.host, args.app, view.id),
        resource: { component, host: args.host, ...extra },
        props: { title: view.title },
      });
      hideOverlaidSidebar(scena, scena.store.get<ModusClass>(MODUS_CLASS) ?? 'large');
    };
    const refused = (): void => opened('AppPagePlaceholder', {
      title: view.title,
      message: UNAVAILABLE_WORDS[availability === 'ok' ? 'not-advertised' : availability],
    });
    if (view.type === 'list') {
      void scena.commands.execute('sidebar.activate', { section: appSectionOf(args.host, args.app) });
      return;
    }
    if (availability !== 'ok') {
      if ('page' in view.source) opened('AppPagePlaceholder', { title: view.title, page: view.source.page });
      else refused();
      return;
    }
    if (view.type === 'detail' && 'row' in view.source) {
      const row = splitRow(view.source.row);
      const scheme = row === null ? undefined : listNamed(offers, row.scheme)?.scheme ?? row.scheme;
      if (row === null || scheme === undefined) return refused();
      void scena.commands.execute('ahp.openListRecord', { host: args.host, scheme, id: row.id });
      return;
    }
    if (view.type === 'form') {
      const found = formOperation(view, offers);
      if (found === undefined || runnableBy([found.operation], grants).length === 0) return refused();
      void runOperation(scena, { host: args.host, channel: found.channel }, found.operation);
      return;
    }
    opened('AppPagePlaceholder', { title: view.title, ...('page' in view.source ? { page: view.source.page } : {}) });
  };

  const mountApp = (host: string, app: AppDescriptor, greyed: boolean): Disposable => {
    const section = appSectionOf(host, app.id);
    const placement = app.placement ?? 'secondary';
    const icon = iconForApp(app.icon, app.id, app.emoji);
    const label = embedMode() === 'multi' ? `${app.title} (${hostNameOf(scena.store, host)})` : app.title;
    const views = navViews(app);
    const entry = entryView(app);
    const entryArgs = entry !== undefined && entry.type !== 'list' ? { host, app: app.id, view: entry.id } : undefined;
    const manageCmd = `ahp.manage.app.${host}.${app.id}`;
    const showCmd = `ahp.showApp.${host}.${app.id}`;
    const lists = views.filter((one) => one.type === 'list');
    const others = views.filter((one) => one.type !== 'list');

    const activate = (ctx: { commands: Scena['commands'] }): void => {
      void ctx.commands.execute('sidebar.activate', { section });
      if (entryArgs !== undefined) open(entryArgs);
    };

    const nav = placement === 'manage'
      ? scena.commands.register({
          id: manageCmd,
          title: () => label,
          icon,
          category: 'host',
          slots: [MANAGE_SLOT],
          run: (ctx) => {
            ctx.host?.closeMenu();
            activate(ctx);
          },
        })
      : scena.surfaces.mount({
          surface: 'activitybar',
          key: `app:${host}:${app.id}:nav`,
          resource: {
            component: 'ActivityBarItem',
            icon,
            label,
            ...(placement === 'secondary' ? { pos: 'bottom' } : {}),
            section,
            ...(entryArgs === undefined ? { args: { toggle: true } } : { command: 'ahp.openAppView', args: { toggle: true, ...entryArgs } }),
            ...(greyed ? { style: { opacity: 0.45 } } : {}),
          },
        });

    const pane = (view: AppView): Disposable => scena.surfaces.mount({
      surface: section,
      key: appViewKey(host, app.id, view.id),
      ...(view.when === undefined ? {} : { when: view.when }),
      resource: { component: 'AppListView', host, app: app.id, view: view.id },
      props: { title: view.title },
      policy: { closable: false, places: LIST_PLACES },
    });

    return combineDisposables(
      nav,
      scena.commands.register({
        id: showCmd,
        title: () => `Show ${label}`,
        icon,
        category: app.title,
        slots: [PALETTE_SLOT],
        run: (ctx) => activate(ctx),
      }),
      ...lists.map(pane),
      // The views that are not lists open in the main area, from a pane of their own.
      ...(others.length > 0 || lists.length === 0
        ? [scena.surfaces.mount({
            surface: section,
            key: appViewKey(host, app.id, HOME_KEY),
            resource: { component: 'AppHome', host, app: app.id },
            props: { title: lists.length === 0 ? app.title : 'More' },
            policy: { closable: false, places: LIST_PLACES },
          })]
        : []),
    );
  };

  const reconcile = (): void => {
    const wanted = new Map<string, { host: string; app: AppDescriptor; signature: string; greyed: boolean }>();
    for (const [host, apps] of hostApps) {
      const offers = scena.store.get<Offers>(ahpPaths(host).offers);
      const grants = ownGrantsOf(scena, host);
      for (const [id, app] of apps) {
        const greyed = allUnavailable(app, offers, grants);
        const label = embedMode() === 'multi' ? hostNameOf(scena.store, host) : '';
        wanted.set(keyOf(host, id), { host, app, greyed, signature: signatureOf(app, `${greyed ? 'grey' : ''}\u0000${label}`) });
      }
    }
    for (const [key, entry] of [...mounted]) {
      if (wanted.get(key)?.signature === entry.signature) continue;
      entry.disp.dispose();
      mounted.delete(key);
    }
    for (const [key, one] of wanted) {
      if (!mounted.has(key)) mounted.set(key, { disp: mountApp(one.host, one.app, one.greyed), signature: one.signature });
    }
  };

  const watching = onEachHost(scena, (host) => {
    const { offers: offersPath, me: mePath } = ahpPaths(host);
    const rowsPath = channelPath(host, APPS_URI);
    let unfollow: (() => void) | undefined;
    const sync = (): void => {
      const offers = scena.store.get<Offers>(offersPath);
      const serves = offers !== undefined && offers.channels.includes(APPS_SCHEME)
        && mayReadChannel(offers, ownGrantsOf(scena, host), APPS_SCHEME);
      if (serves && unfollow === undefined) unfollow = hostBridge(host).follow(APPS_URI, pluginListReducer(APPS_SCHEME));
      if (!serves && unfollow !== undefined) {
        unfollow();
        unfollow = undefined;
      }
      const apps = new Map<string, AppDescriptor>();
      if (serves) {
        for (const row of scena.store.get<PluginListState>(rowsPath)?.records ?? []) {
          const app = descriptorOf(row);
          if (app !== null) apps.set(app.id, app);
        }
      }
      hostApps.set(host, apps);
      reconcile();
    };
    sync();
    const stops = [offersPath, mePath, rowsPath].map((path) => scena.store.subscribe(path, sync));
    return {
      dispose: () => {
        for (const stop of stops) stop.dispose();
        unfollow?.();
        hostApps.delete(host);
        reconcile();
      },
    };
  });

  return combineDisposables(
    scena.components.register({ component: 'AppListView', category: 'page', renderer: { kind: 'react', load: () => import('./ListView.js') } }),
    scena.components.register({ component: 'AppHome', category: 'page', renderer: { kind: 'react', load: () => import('./Home.js') } }),
    scena.components.register({ component: 'AppPagePlaceholder', category: 'page', renderer: { kind: 'react', load: () => import('./PagePlaceholder.js') } }),
    // One generic command opens a view of any application; an application registers no handler of its own.
    scena.commands.register({
      id: 'ahp.openAppView',
      title: () => 'Open application view',
      run: (_ctx, args) => {
        const target = args as Partial<OpenAppViewArgs> | undefined;
        if (target?.host === undefined || target.app === undefined || target.view === undefined) return;
        open({ host: target.host, app: target.app, view: target.view });
      },
    }),
    watching,
    {
      dispose: () => {
        for (const entry of mounted.values()) entry.disp.dispose();
        mounted.clear();
      },
    },
  );
}
