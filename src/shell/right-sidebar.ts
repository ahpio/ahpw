import type { BindingPath, ComponentNode, Disposable, Label, MountDisplay, Scena } from '@softov/scena/types';
import { combineDisposables, isWindowSurface, resolveLabel, translate } from '@softov/scena';
import { english } from '../i18n/locales.js';
import { PALETTE_SLOT } from './CommandPalette.js';
import { ANYWHERE } from './places.js';

/** The sidebar beside the page: the open session's views, each in a container, and the sessions opened there. */
export const RIGHT_SIDEBAR = 'sidebar:right';

/** The command slot of a tab strip's "..." menu. */
const GROUP_MENU_SLOT = 'tab-group:context';

/** Where a strip's menu names its surface. */
const SURFACE_NAME = '$/surface/name' as BindingPath;

/** The command an activity item runs to show a container, wherever it is. */
const SHOW_CONTAINER = 'sidebar.activate';

/** A view `mountRight` holds, by its key. */
interface View {
  /** Mounts it again, after its close took it away. */
  mount: () => void;
  title: Label;
  icon: string;
}

const views = new Map<string, View>();

/** Whether `key` is a view `mountRight` holds: the shell declares it on each load, so it is not kept as a tab. */
export function isView(key: string): boolean {
  return views.has(key);
}

/** The surface that has `key` open, if any. */
const surfaceOf = (scena: Scena, key: string): string | undefined =>
  scena.surfaces.listSurfaces().find((surface) => scena.surfaces.listAt(surface).some((mount) => mount.key === key));

/** A view as a menu lists it: its key, its tab's title and its icon. */
export interface ViewEntry {
  key: string;
  title: string;
  icon: string;
}

/** The views `mountRight` holds, in the order they were mounted; each opens with `ahp.view.<key>`. */
export function viewEntries(scena: Scena): ViewEntry[] {
  return [...views].map(([key, view]) => ({
    key,
    title: resolveLabel(view.title, { get: (path) => scena.store.get(path as BindingPath), translate }),
    icon: view.icon,
  }));
}

/**
 * Shows the view `key` in the container that holds it, wherever a person put
 * that container: mounts it again when a close took it away.
 */
export function showView(scena: Scena, key: string): void {
  const view = views.get(key);
  if (view === undefined) return;
  if (surfaceOf(scena, key) === undefined) view.mount();
  const at = surfaceOf(scena, key);
  if (at === undefined) return;
  // A view a person dragged to `main` is a tab there.
  if (at === 'main' || isWindowSurface(at)) {
    scena.surfaces.focus(key);
    return;
  }
  void scena.commands.execute(SHOW_CONTAINER, { section: at });
}

/**
 * Declares a view of the right sidebar for as long as the returned disposable
 * lives. It is in a container of its own, `view:<key>`, which the right
 * sidebar hosts until a person moves it; scena draws that container's tab.
 * Closed with its ×, the view is offered again in the sidebar's "..." menu as
 * "Show <title>" with `icon`. A `{ t }` title follows a language switch. The
 * palette has a command that shows the view from any state: `command` gives
 * its title, "Show <title>" when it has none, and its `keys`.
 */
export function mountRight(
  scena: Scena,
  tab: { key: string; resource: ComponentNode; props: MountDisplay & { title: Label } },
  icon: string,
  command: { title?: Label; keys?: string } = {},
): Disposable {
  // A session's view goes anywhere, as Softov's table of 2026-12-05 sets. It
  // carries its icon, which its container's tab and activity item take.
  const declaration = {
    ...tab,
    surface: `view:${tab.key}`,
    props: { icon, ...tab.props },
    policy: { places: ANYWHERE, defaultPlace: RIGHT_SIDEBAR },
  } as const;
  let mounted: Disposable | null = null;
  const view: View = {
    mount: () => {
      mounted?.dispose();
      mounted = scena.surfaces.mount(declaration);
    },
    title: tab.props.title,
    icon,
  };
  views.set(tab.key, view);
  view.mount();
  const resolve = (label: Label): string => resolveLabel(label, { get: (path) => scena.store.get(path as BindingPath), translate });
  const show = (): string => translate('shell/sidebar/show', { title: resolve(tab.props.title) });
  return combineDisposables(
    {
      dispose: () => {
        views.delete(tab.key);
        mounted?.dispose();
        mounted = null;
      },
    },
    scena.commands.register({
      id: `ahp.showRight.${tab.key}`,
      title: show,
      icon,
      slots: [GROUP_MENU_SLOT],
      // The menu puts its strip's surface in the store; a function `when` is asked with no snapshot.
      when: () => scena.store.get(SURFACE_NAME) === RIGHT_SIDEBAR && surfaceOf(scena, tab.key) === undefined,
      run: (ctx) => {
        ctx.host?.closeMenu();
        showView(scena, tab.key);
      },
    }),
    scena.commands.register({
      id: `ahp.view.${tab.key}`,
      title: () => (command.title === undefined ? show() : resolve(command.title)),
      // The English title finds the command in any language.
      keywords: [command.title, tab.props.title].flatMap((label) => (typeof label === 'object' && label !== null && 't' in label ? [english(label.t)] : [])),
      icon,
      category: 'View',
      slots: [PALETTE_SLOT],
      ...(command.keys === undefined ? {} : { keys: command.keys }),
      run: () => showView(scena, tab.key),
    }),
  );
}
