/**
 * Putting the shell back as it was, and the activity bar's items into docks.
 *
 * The bar's own order, its two ends and the items a person took away are kept
 * in the layout, under the `activitybar` surface's `rail`; the docks are kept
 * in the browser, beside the tabs and the layout itself. A reset writes the
 * rail back to nothing, which is what a bar that was never arranged holds, and
 * the whole interface's reset forgets each of those keys and loads the page
 * again, since what is drawn was built from them.
 */

import { combineDisposables, translate } from '@softov/scena';
import type { Disposable, Scena, SurfaceLayoutState } from '@softov/scena/types';
import { confirm } from './notify/index.js';
import { english } from '../i18n/locales.js';
import { hostKey } from '../lib/storage-keys.js';
import { EMOJIcon } from '../resources/emojis.js';
import { PALETTE_SLOT } from './CommandPalette.js';
import { laidOut, setDocks } from './dock/actions.js';
import { DOCKS_KEY } from './dock/docks.js';
import { inBottom } from './dock/bar.js';
import { navItem, navJoinDock, navToDock, navAllToBar } from './dock/nav.js';
import { resetActions } from './dock/moves.js';
import { forgetSetUp } from './setup/setup.js';

const RAIL = 'activitybar';

/** Where the two docks made of the bar rest: down the left edge, where the bar itself stands. */
const TOP_DOCK = { edge: 'left', at: 0.3 } as const;
const BOTTOM_DOCK = { edge: 'left', at: 0.7 } as const;

/** Every key the interface was arranged under: the layout, the tabs, the docks and the pucks they came from. */
const SHELL_KEYS = ['ahpd-web.layout.v2', 'ahpd-web.session.v1', 'ahpd-web.docks', 'ahpd-web.bot-pucks'];

function rail(scena: Scena): NonNullable<SurfaceLayoutState['rail']> | undefined {
  return scena.layout.get().surfaces[RAIL]?.rail;
}

/**
 * The bar's items as it draws them, in its two ends: the order a person left
 * them in, less the ones away in a dock, split by the end each sits at. An
 * item neither end names sits where it was mounted, which is what the bar
 * itself draws, so a bar nobody arranged still has its two groups.
 */
export function barEnds(scena: Scena): { top: string[]; bottom: string[] } {
  const held = rail(scena);
  const mounted = scena.surfaces.listAt(RAIL).map((one) => one.key);
  const order = [...(held?.order ?? []), ...mounted].filter((key, at, all) => mounted.includes(key) && all.indexOf(key) === at);
  const away = new Set(held?.away ?? []);
  const there = order.filter((key) => !away.has(key) && navItem(scena, key) !== undefined);
  const below = (key: string): boolean => inBottom(scena, scena.layout.get().surfaces[RAIL], key);
  return { top: there.filter((key) => !below(key)), bottom: there.filter(below) };
}

/**
 * The bar as it is when it was never arranged: every item back from the docks,
 * in the order the sections were registered, at the end each was given and
 * with none hidden. The bar itself is shown, since a reset of what it holds
 * would otherwise leave nothing to see.
 */
export function resetActivityBar(scena: Scena): void {
  navAllToBar(scena);
  scena.layout.setSurface(RAIL, { ...scena.layout.get().surfaces[RAIL], visible: true, rail: {} });
}

/**
 * The bar's items in two docks: the top end in one, the bottom end in the
 * other, each in the order the bar drew them. The bar keeps the items that
 * only run a command, since those have no section or menu a dock can open.
 */
export function dockActivityBar(scena: Scena): void {
  const { top, bottom } = barEnds(scena);
  for (const [items, place] of [[top, TOP_DOCK], [bottom, BOTTOM_DOCK]] as const) {
    const [first, ...rest] = items;
    if (first === undefined) continue;
    navToDock(scena, first, place);
    const dock = laidOut(scena.store).find((one) => one.items.includes(`nav:${first}`));
    if (dock === undefined) continue;
    for (const key of rest) navJoinDock(scena, key, dock.id);
  }
}

/**
 * Forgets how the interface was arranged and loads the page again: the layout,
 * the tabs, the docks and the bar. What a person signed in with, which hosts
 * they trust and what they pinned are theirs, not the arrangement, so those
 * stay.
 */
export function resetInterface(scena: Scena): void {
  // The window was set up once; it is set up again when the page comes back.
  forgetSetUp();
  resetActions(scena.store);
  setDocks(scena.store, []);
  resetActivityBar(scena);
  for (const key of SHELL_KEYS) {
    try { localStorage.removeItem(hostKey(key)); } catch { /* a browser that keeps nothing has nothing to forget */ }
  }
  try { localStorage.removeItem(DOCKS_KEY); } catch { /* as above */ }
  window.location.reload();
}

/** The three commands, which the palette lists and the layout menu's own group offers. */
export function registerArrange(scena: Scena): Disposable {
  return combineDisposables(
    scena.commands.register({
      id: 'workbench.dockActivityBar',
      title: () => translate('shell/arrange/dockBar'),
      keywords: [english('shell/arrange/dockBar')],
      icon: EMOJIcon.layoutGroups,
      category: 'View',
      slots: [PALETTE_SLOT],
      run: (ctx) => dockActivityBar(ctx.scena),
    }),
    scena.commands.register({
      id: 'workbench.resetActivityBar',
      title: () => translate('shell/arrange/resetBar'),
      keywords: [english('shell/arrange/resetBar')],
      icon: '☰',
      category: 'View',
      slots: [PALETTE_SLOT],
      run: (ctx) => resetActivityBar(ctx.scena),
    }),
    scena.commands.register({
      id: 'workbench.resetInterface',
      title: () => translate('shell/arrange/resetAll'),
      keywords: [english('shell/arrange/resetAll')],
      icon: '↺',
      category: 'View',
      slots: [PALETTE_SLOT],
      // The page loads again, so it is asked for first, as a delete is.
      run: async (ctx) => {
        if (!(await confirm({
          title: translate('shell/arrange/resetAllTitle'),
          body: translate('shell/arrange/resetAllBody'),
          confirmLabel: translate('shell/arrange/resetAll'),
          tone: 'danger',
        }))) return;
        resetInterface(ctx.scena);
      },
    }),
  );
}
