/**
 * Dynamic Plugin List Explorers: automatically mounts an activity-bar item,
 * sidebar explorer, detail page, and create/reload commands for every
 * `registerList` channel advertised by any connected host (excluding built-ins).
 */

import type { BindingPath, Disposable, Scena } from '@softov/scena/types';
import { combineDisposables, type ModusClass } from '@softov/scena';
import { PALETTE_SLOT, openPalette } from '../../shell/CommandPalette.js';
import { MANAGE_SLOT } from '../../shell/manage.js';
import { LIST_PLACES } from '../../shell/places.js';
import { ahpPaths, channelPath, hostBridge } from '../../bridges/data.js';
import { HOST_FILTER_ACTION, hostNameOf, onEachHost, shownHosts } from '../../bridges/hosts.js';
import type { AdvertisedListChannel, Offers } from '../../bridges/offers.js';
import { ownGrantsOf, runnableBy } from '../../bridges/own-grants.js';
import { embedMode } from '../../shell/embed/index.js';
import { EMOJIcon } from '../emojis.js';
import { hideOverlaidSidebar } from '../sessions/index.js';
import { listChoices, runOperation } from '../operations/run.js';
import {
  BUILT_IN_LIST_SCHEMES, activeListRecordPath, iconForList,
  listScopeOperations, listSectionOf, type PluginListState,
} from './lists.js';

const MODUS_CLASS = '$/modus/class' as BindingPath;
const TOGGLE = { toggle: true };

export interface OpenListRecordArgs {
  host: string;
  scheme: string;
  id: string;
}

/** Mounts dynamic explorers for every plugin `registerList` channel across connected hosts. */
export function registerPluginLists(scena: Scena): Disposable {
  const mounted = new Map<string, { disp: Disposable; signature: string }>();
  const hostSchemes = new Map<string, Map<string, AdvertisedListChannel>>();

  const servingHosts = (scheme: string): string[] =>
    shownHosts(scena.store).filter((host) => scena.store.get<Offers>(ahpPaths(host).offers)?.listChannels?.[scheme] !== undefined);

  const placementOf = (meta: AdvertisedListChannel): 'primary' | 'secondary' | 'manage' =>
    meta.display?.placement ?? 'secondary';

  const mountSignature = (meta: AdvertisedListChannel): string =>
    `${placementOf(meta)}\u0000${meta.title}\u0000${meta.icon ?? ''}`;

  const mountScheme = (scheme: string, meta: AdvertisedListChannel): Disposable => {
    const section = listSectionOf(scheme);
    const channelUri = `${scheme}://`;
    const icon = iconForList(meta.icon, scheme);
    const placement = placementOf(meta);
    const componentName = `PluginListExplorer:${scheme}`;
    const newCmd = `list.${scheme}.new`;
    const reloadCmd = `list.${scheme}.reload`;
    const showCmd = `ahp.showList.${scheme}`;
    const manageCmd = `ahp.manage.list.${scheme}`;
    const hasCreate = Object.values(meta.kinds).some((k) => k.operations.some((op) => op.scopes.includes('list')))
      || meta.operations.some((op) => op.scopes.includes('list'));

    const navDisposable = placement === 'manage'
      ? scena.commands.register({
          id: manageCmd,
          title: () => meta.title,
          icon,
          category: 'host',
          slots: [MANAGE_SLOT],
          run: (ctx) => {
            ctx.host?.closeMenu();
            void ctx.scena.commands.execute('sidebar.activate', { section });
          },
        })
      : scena.surfaces.mount({
          surface: 'activitybar',
          key: `list:${scheme}:nav`,
          resource: {
            component: 'ActivityBarItem',
            icon,
            label: meta.title,
            ...(placement === 'secondary' ? { pos: 'bottom' } : {}),
            section,
            args: TOGGLE,
          },
        });

    return combineDisposables(
      scena.components.register({
        component: componentName,
        category: 'page',
        renderer: {
          kind: 'react',
          load: async () => {
            const { default: Explorer } = await import('./Explorer.js');
            return { default: (() => <Explorer scheme={scheme} />) as unknown };
          },
        },
        props: {
          title: meta.title,
          actions: [
            ...(hasCreate ? [{ command: newCmd, icon: '+', label: `New ${meta.title}` }] : []),
            { command: reloadCmd, icon: EMOJIcon.reload, label: 'Reload' },
            HOST_FILTER_ACTION,
          ],
        },
      }),
      scena.commands.register({
        id: reloadCmd,
        title: () => `Reload ${meta.title}`,
        run: (ctx) => Promise.all(servingHosts(scheme).map((host) => hostBridge(host).refresh(channelUri))),
      }),
      scena.commands.register({
        id: newCmd,
        title: () => `New ${meta.title}`,
        icon: '+',
        category: meta.title,
        slots: [PALETTE_SLOT],
        run: (ctx) => {
          const multi = embedMode() === 'multi';
          const choices = servingHosts(scheme).flatMap((host) => {
            const list = ctx.store.get<Offers>(ahpPaths(host).offers)?.listChannels?.[scheme];
            const state = ctx.store.get<PluginListState>(channelPath(host, channelUri));
            return runnableBy(listScopeOperations(list, state), ownGrantsOf(ctx.scena, host)).map((operation) => ({
              place: { host, channel: channelUri, opens: 'ahp.openListRecord' },
              operation,
              ...(multi ? { hostName: hostNameOf(ctx.store, host) } : {}),
            }));
          });
          const [only] = choices;
          if (only === undefined) return;
          if (choices.length === 1) {
            void runOperation(ctx.scena, only.place, only.operation);
            return;
          }
          openPalette(ctx.scena, listChoices(ctx.scena, `Create ${meta.title}`, choices));
        },
      }),
      scena.commands.register({
        id: showCmd,
        title: () => `Show ${meta.title}`,
        icon: icon,
        category: meta.title,
        slots: [PALETTE_SLOT],
        run: (ctx) => ctx.commands.execute('sidebar.activate', { section }),
      }),
      scena.surfaces.mount({
        surface: section,
        key: `list:${scheme}:explorer`,
        resource: { component: componentName },
        policy: { closable: false, places: LIST_PLACES },
      }),
      navDisposable,
    );
  };

  const reconcile = (): void => {
    const active = new Map<string, AdvertisedListChannel>();
    for (const map of hostSchemes.values()) {
      for (const [scheme, meta] of map) {
        if (!active.has(scheme)) active.set(scheme, meta);
      }
    }
    for (const [scheme, entry] of [...mounted.entries()]) {
      const next = active.get(scheme);
      if (next === undefined || mountSignature(next) !== entry.signature) {
        entry.disp.dispose();
        mounted.delete(scheme);
      }
    }
    for (const [scheme, meta] of active) {
      if (!mounted.has(scheme)) {
        mounted.set(scheme, { disp: mountScheme(scheme, meta), signature: mountSignature(meta) });
      }
    }
  };

  const watching = onEachHost(scena, (host) => {
    const offersPath = ahpPaths(host).offers;
    const sync = (): void => {
      const offers = scena.store.get<Offers>(offersPath);
      const next = new Map<string, AdvertisedListChannel>();
      for (const [scheme, meta] of Object.entries(offers?.listChannels ?? {})) {
        if (BUILT_IN_LIST_SCHEMES.has(scheme)) continue;
        next.set(scheme, meta);
      }
      hostSchemes.set(host, next);
      reconcile();
    };
    sync();
    const sub = scena.store.subscribe(offersPath, sync);
    return {
      dispose: () => {
        sub.dispose();
        hostSchemes.delete(host);
        reconcile();
      },
    };
  });

  return combineDisposables(
    scena.components.register({
      component: 'PluginListPage',
      category: 'page',
      renderer: { kind: 'react', load: () => import('./Page.js') },
    }),
    scena.commands.register({
      id: 'ahp.openListRecord',
      title: () => 'Open plugin list record',
      run: (ctx, args) => {
        const target = args as OpenListRecordArgs | undefined;
        if (target?.id === undefined || target?.scheme === undefined) return;
        ctx.store.set(activeListRecordPath(target.scheme), { host: target.host, id: target.id });
        ctx.surfaces.open({
          surface: 'main',
          key: `list:${target.scheme}:${target.host}:${target.id}`,
          resource: { component: 'PluginListPage', host: target.host, scheme: target.scheme, recordId: target.id },
          props: { title: target.id },
        });
        hideOverlaidSidebar(ctx.scena, ctx.store.get<ModusClass>(MODUS_CLASS) ?? 'large');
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
