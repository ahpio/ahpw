import type { BindingPath, Disposable, Scena, SurfaceName } from '@softov/scena/types';
import { combineDisposables, subscribeI18n, translate } from '@softov/scena';
import { FOLDERS_SECTION } from '../resources/folders/index.js';
import { EMOJIcon } from '../resources/emojis.js';

/**
 * Each section of the left sidebar is a container: a scena surface, named by
 * the section id, that holds its views as a stack under a title strip. The
 * left sidebar draws the container its `section` names, with scena's
 * `containers` layout, as VS Code's side bar draws a view container.
 */

/** The left sidebar's active section, as the layout mirrors it into the store. */
const SECTION = '$/layout/surfaces/sidebar:left/section' as BindingPath;

/** A container's titles: only the Explorer names itself; the others show their view's title. */
const TITLES: Record<string, { title: string; icon: string }> = {
  [FOLDERS_SECTION]: { title: 'folders/explorer/title', icon: EMOJIcon.folder },
};

/** Lays a container out as a stack that takes no dropped tab, keeping what a person changed. */
export function holdContainer(scena: Scena, section: SurfaceName): void {
  const current = scena.layout.get().surfaces[section];
  const titled = TITLES[section];
  const container = titled === undefined ? undefined : { ...titled, title: translate(titled.title) };
  const wanted = { layout: 'stack', drops: false, visible: true } as const;
  const same = current?.layout === wanted.layout && current.drops === false && current.visible === true
    && (container === undefined || current.stack?.container?.title === container.title);
  if (same) return;
  scena.layout.setSurface(section, {
    ...current,
    ...wanted,
    ...(container === undefined ? {} : { stack: { ...current?.stack, container } }),
  });
}

/**
 * The container that holds a section's views now: the section itself while it
 * has a view, else the container a person moved its views to.
 */
export function holderOf(scena: Scena, section: SurfaceName): SurfaceName {
  if (scena.surfaces.listAt(section).length > 0) return section;
  const placed = scena.layout.get().placed ?? {};
  for (const [key, surface] of Object.entries(placed)) {
    if (scena.surfaces.homeOf(key) === section) return surface;
  }
  return section;
}

/**
 * Before containers, the left sidebar itself stacked the Explorer's panes, so
 * its saved `stack` and `split` (hidden panes, sizes, order, folds) are the
 * Explorer's. They move once to the Explorer's container, unless it has its own.
 */
export function moveSidebarState(scena: Scena): void {
  const layout = scena.layout.get();
  const left = layout.surfaces['sidebar:left'];
  if (left === undefined || (left.stack === undefined && left.split === undefined)) return;
  const { stack, split, ...rest } = left;
  const explorer = layout.surfaces[FOLDERS_SECTION];
  const keep = explorer?.stack === undefined && explorer?.split === undefined;
  scena.layout.set({
    ...layout,
    surfaces: {
      ...layout.surfaces,
      'sidebar:left': rest,
      ...(keep ? { [FOLDERS_SECTION]: { ...explorer, visible: explorer?.visible ?? true, ...(stack === undefined ? {} : { stack }), ...(split === undefined ? {} : { split }) } } : {}),
    },
  });
}

/** Keeps the left sidebar a host of containers, and each container it shows laid out. */
export function registerContainers(scena: Scena): Disposable {
  moveSidebarState(scena);
  const left = scena.layout.get().surfaces['sidebar:left'];
  // A layout saved before containers says `stack` or `single`; the defaults merge under it.
  if (left?.layout !== 'containers') scena.layout.setSurface('sidebar:left', { ...left, layout: 'containers' });
  const hold = (): void => {
    const section = scena.store.get<string>(SECTION);
    if (section !== undefined && section !== '') holdContainer(scena, section);
  };
  hold();
  return combineDisposables(
    scena.store.subscribe(SECTION, hold),
    // The Explorer's title is stored as text, so it follows the language.
    { dispose: subscribeI18n(() => holdContainer(scena, FOLDERS_SECTION)) },
  );
}
