/**
 * The activity bar's items in the docks: a person drags an item that opens a
 * section, such as Sessions or Explorer, or a menu, as Settings does, out of
 * the activity bar, and it rests in a dock as a button that opens its section
 * or its menu, as a click in the bar does.
 * It leaves the bar while it is in a dock, as Softov chose on 2026-12-05, and a
 * drag over the bar or its menu brings it back. The bar keeps which items are
 * away in its own state, `rail.away`, apart from the items a person hides.
 */

import type { BindingPath, Label, ResolvedMount, Scena, SurfaceLayoutState } from '@softov/scena/types';
import { resolveLabel, translate } from '@softov/scena';
import { laidOut, setDocks } from './actions.js';
import { joinDock, takeOut, type DockPlace } from './docks.js';
import { newDockId } from './moves.js';

const RAIL = 'activitybar';

/** An activity item's key in a dock. */
export const navKey = (railKey: string): string => `nav:${railKey}`;
export const isNav = (key: string): boolean => key.startsWith('nav:');
export const railKeyOf = (key: string): string => key.slice('nav:'.length);

type RailState = NonNullable<SurfaceLayoutState['rail']>;

function railOf(scena: Scena): SurfaceLayoutState | undefined {
  return scena.layout.get().surfaces[RAIL];
}

function setRail(scena: Scena, patch: Partial<RailState>): void {
  const rail = railOf(scena);
  scena.layout.setSurface(RAIL, { ...rail, visible: rail?.visible ?? true, rail: { ...rail?.rail, ...patch } });
}

/** The keys of the activity items in the docks. */
export function awayItems(scena: Scena): string[] {
  return railOf(scena)?.rail?.away ?? [];
}

/** The activity item a dock's key names, when it opens a section or a menu; an item that only runs a command stays in the bar. */
export function navItem(scena: Scena, railKey: string): ResolvedMount | undefined {
  const mount = scena.surfaces.listAt(RAIL).find((m) => m.key === railKey);
  const { section, menu } = (mount?.component ?? {}) as { section?: unknown; menu?: unknown };
  return (typeof section === 'string' && section !== '') || (typeof menu === 'string' && menu !== '') ? mount : undefined;
}

/** The slot of the menu the activity item `railKey` opens, when it opens one in place of a section. */
export function navMenuSlot(scena: Scena, railKey: string): string | undefined {
  const menu = navItem(scena, railKey)?.component.menu;
  return typeof menu === 'string' && menu !== '' ? menu : undefined;
}

/** The dock keys of the activity items in the docks whose item is mounted. */
export function dockedNav(scena: Scena): string[] {
  return awayItems(scena).filter((railKey) => navItem(scena, railKey) !== undefined).map(navKey);
}

/** Takes the activity item `railKey` out of the bar, to a dock of its own at `place`. */
export function navToDock(scena: Scena, railKey: string, place: DockPlace): void {
  if (navItem(scena, railKey) === undefined) return;
  setRail(scena, { away: [...awayItems(scena).filter((key) => key !== railKey), railKey] });
  setDocks(scena.store, takeOut(laidOut(scena.store), [navKey(railKey)], newDockId(), place));
}

/** Takes the activity item `railKey` out of the bar into the dock `dock`, before its item at `index`, or at its end. */
export function navJoinDock(scena: Scena, railKey: string, dock: string, index?: number): void {
  if (navItem(scena, railKey) === undefined) return;
  const docks = laidOut(scena.store);
  if (!docks.some((one) => one.id === dock)) return;
  setRail(scena, { away: [...awayItems(scena).filter((key) => key !== railKey), railKey] });
  setDocks(scena.store, joinDock(docks, [navKey(railKey)], dock, index));
}

/** Brings the activity item `railKey` back to the bar, before the item `before`, or where it was. */
export function navToBar(scena: Scena, railKey: string, before: string | null = null, bottom?: boolean): void {
  const rail = railOf(scena)?.rail;
  const shown = scena.surfaces.listAt(RAIL).map((m) => m.key);
  const patch: Partial<RailState> = { away: awayItems(scena).filter((key) => key !== railKey) };
  if (before !== null || bottom !== undefined) {
    const order = [...(rail?.order ?? shown), ...shown].filter((key, at, all) => key !== railKey && all.indexOf(key) === at);
    const at = before === null ? -1 : order.indexOf(before);
    order.splice(at === -1 ? order.length : at, 0, railKey);
    patch.order = order;
    if (bottom !== undefined) {
      patch.top = (rail?.top ?? []).filter((key) => key !== railKey);
      patch.bottom = (rail?.bottom ?? []).filter((key) => key !== railKey);
      (bottom ? patch.bottom : patch.top).push(railKey);
    }
  }
  setRail(scena, patch);
  const key = navKey(railKey);
  setDocks(scena.store, laidOut(scena.store).map((dock) => ({ ...dock, items: dock.items.filter((item) => item !== key) })).filter((dock) => dock.items.length > 0));
}

/** Brings every activity item in the docks back to the bar. */
export function navAllToBar(scena: Scena): void {
  for (const railKey of awayItems(scena)) navToBar(scena, railKey);
}

/** Runs the activity item `railKey`, as a click in the bar does: its command, then its section. An item with a menu is the dock's to open, beside its button. */
export function runNav(scena: Scena, railKey: string): void {
  const item = navItem(scena, railKey);
  if (item === undefined || navMenuSlot(scena, railKey) !== undefined) return;
  const { command, args, section } = item.component as { command?: unknown; args?: Record<string, unknown>; section?: unknown };
  if (typeof command === 'string') void scena.commands.execute(command, args);
  void scena.commands.execute('sidebar.activate', { ...args, section });
}

/** The activity item's name, as the bar's tooltip says it. */
export function navName(scena: Scena, railKey: string): string {
  const label = navItem(scena, railKey)?.component.label as Label | undefined;
  const text = resolveLabel(label, { get: (path) => scena.store.get(path as BindingPath), translate });
  return text === '' ? railKey : text;
}

/** The activity item's icon, when it is text. */
export function navIcon(scena: Scena, railKey: string): string | undefined {
  const icon = navItem(scena, railKey)?.component.icon;
  return typeof icon === 'string' ? icon : undefined;
}
