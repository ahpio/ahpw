/**
 * The first window: whether this host's was set up, the empty window the
 * wizard asks in, and the full window a skip leaves.
 *
 * The mark is one key per host, beside the layout and the tabs, since a second
 * host has its own sections and its own agents. A browser that keeps nothing
 * is a browser the wizard never runs in: an empty window it cannot remember is
 * worse than a full one (plan: the first window is set up by a wizard).
 */

import { combineDisposables, translate } from '@softov/scena';
import type { Disposable, Scena, SurfaceName } from '@softov/scena/types';
import { english } from '../../i18n/locales.js';
import { hostKey } from '../../lib/storage-keys.js';
import { EMOJIcon } from '../../resources/emojis.js';
import { PALETTE_SLOT } from '../CommandPalette.js';
import { embedder } from '../embed/index.js';
import { resetActivityBar } from '../arrange.js';
import { SURFACE_DEFAULTS } from '../surfaces.js';

/** The key that says this host's window was set up, under `hostKey`. */
export const SETUP_KEY = 'ahpd-web.setup.v1';

/** The wizard's tab on the main area. `tabs.ts` does not keep it: the shell opens it. */
export const SETUP_TAB = 'shell:setup';

const RAIL = 'activitybar';

/** The surfaces the empty window closes, and what a full window gives each. */
const AROUND: ReadonlyArray<[SurfaceName, boolean]> = [
  ['sidebar:left', SURFACE_DEFAULTS['sidebar:left']?.visible ?? true],
  ['sidebar:right', SURFACE_DEFAULTS['sidebar:right']?.visible ?? true],
  ['panel:bottom', false],
];

/** Whether this host's window was set up. A browser that keeps nothing answers yes. */
export function wasSetUp(): boolean {
  try {
    return window.localStorage.getItem(hostKey(SETUP_KEY)) !== null;
  } catch {
    return true;
  }
}

/** Writes the mark, with the day it was made, which nothing reads. */
export function markSetUp(): void {
  try {
    window.localStorage.setItem(hostKey(SETUP_KEY), new Date().toISOString());
  } catch {
    // Storage blocked: the wizard does not run again in this browser anyway.
  }
}

/** Takes the mark away, so the next load opens the wizard. */
export function forgetSetUp(): void {
  try {
    window.localStorage.removeItem(hostKey(SETUP_KEY));
  } catch {
    // As above.
  }
}

/** The activity items a person may hide: every one but the Manage gear. */
export function hideableItems(scena: Scena): string[] {
  return scena.surfaces.listAt(RAIL)
    .filter((one) => (one.component as { hideable?: boolean }).hideable !== false)
    .map((one) => one.key);
}

/**
 * What the bar shows while the wizard is open, and the watch that holds it.
 *
 * An item mounts when what it lists arrives, so the host's own items land
 * after the wizard started. The watch hides each one as it mounts, or the
 * empty window fills itself while a person is still answering.
 */
let showing: readonly string[] | undefined;
let watching: Disposable | undefined;

/** Writes `showing` to the bar: everything else a person may hide is hidden. */
function applyShowing(scena: Scena): void {
  const rail = scena.layout.get().surfaces[RAIL];
  const hidden = hideableItems(scena).filter((key) => !(showing ?? []).includes(key));
  scena.layout.setSurface(RAIL, { ...rail, visible: true, rail: { ...rail?.rail, hidden } });
}

/** Shows `keys` in the activity bar and hides every other item a person may hide. */
export function showOnly(scena: Scena, keys: readonly string[]): void {
  showing = keys;
  applyShowing(scena);
}

/** Stops holding the bar to what the wizard shows, and forgets it. */
function stopShowing(): void {
  watching?.dispose();
  watching = undefined;
  showing = undefined;
}

/** The window the wizard asks in: the bar holds the gear alone, and nothing else is open. */
export function emptyWindow(scena: Scena): void {
  showOnly(scena, []);
  for (const [surface] of AROUND) {
    scena.layout.setSurface(surface, { ...scena.layout.get().surfaces[surface], visible: false });
  }
}

/** The window as ahpw starts it, for a skip and for anything that goes wrong. */
export function fullWindow(scena: Scena): void {
  stopShowing();
  resetActivityBar(scena);
  for (const [surface, visible] of AROUND) {
    scena.layout.setSurface(surface, { ...scena.layout.get().surfaces[surface], visible });
  }
}

/** Empties the window and opens the wizard on it. */
export function startSetup(scena: Scena): void {
  emptyWindow(scena);
  watching?.dispose();
  watching = scena.events.on('scena:mount:opened', () => {
    if (showing !== undefined) applyShowing(scena);
  });
  scena.surfaces.open({
    surface: 'main',
    key: SETUP_TAB,
    resource: { component: 'SetupPage' },
    props: { title: { t: 'shell/setup/tab' }, icon: EMOJIcon.interface },
  } as never);
}

/** Closes the wizard, wherever it was dragged to. */
function closeSetup(scena: Scena): void {
  stopShowing();
  scena.surfaces.close(SETUP_TAB);
}

/** A skip: today's full window, and the wizard does not come back by itself. */
export function skipSetup(scena: Scena): void {
  fullWindow(scena);
  markSetUp();
  closeSetup(scena);
}

/** The end: the window stays as it was built, and the sessions open on it. */
export function finishSetup(scena: Scena): void {
  markSetUp();
  closeSetup(scena);
  void scena.commands.execute('ahp.showSessions');
  void scena.commands.execute('ahp.newSession');
}

/**
 * The wizard's page and its command, and the wizard itself on a window this
 * host was never set up in. An embedded window never runs it: the embedder
 * holds the layout there.
 */
export function registerSetup(scena: Scena): Disposable {
  const held = combineDisposables(
    scena.components.register({
      component: 'SetupPage',
      category: 'page',
      props: { icon: EMOJIcon.interface },
      renderer: { kind: 'react', load: () => import('./SetupPage.js') },
    }),
    scena.commands.register({
      id: 'ahp.setup',
      title: () => translate('shell/setup/command'),
      keywords: [english('shell/setup/command'), english('shell/setup/tab')],
      icon: EMOJIcon.interface,
      category: 'Interface',
      slots: [PALETTE_SLOT],
      run: (ctx) => startSetup(ctx.scena),
    }),
  );
  if (!wasSetUp() && embedder === undefined) startSetup(scena);
  return held;
}
