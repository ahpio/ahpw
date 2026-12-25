/**
 * The dock's actions as shortcuts in a sidebar's bar: a person moves `+` or
 * the command palette there from its dock, by a drag or the action's menu, and
 * back out to a dock or to the other bar. A shortcut runs its action's command
 * on a click; it holds no views, so it merges with nothing. On the left it is
 * an activity item; on the right, an entry of the right sidebar's bar.
 */

import type { BindingPath, Disposable, Scena, SurfaceLayoutState } from '@softov/scena/types';
import { combineDisposables, translate } from '@softov/scena';
import { bound } from '../../i18n/locales.js';
import { EMOJIcon } from '../../resources/emojis.js';
import { barPlaces, DOCK_ACTIONS, IN_BAR_PATH, laidOut, setBarPlaces, setDocks, type BarSide, type DockAction, type DockActionId } from './actions.js';
import { isFloating, joinDock, snapDock, takeOut, type DockPlace } from './docks.js';
import { newDockId } from './moves.js';
import { navItem, navJoinDock, navToDock } from './nav.js';

const RAIL = 'activitybar';
const RIGHT = 'sidebar:right';

/** The slots of the activity bar's menu and of a strip's menu. */
const RAIL_MENU = 'rail:context';
const STRIP_MENU = 'tab-group:context';
const SURFACE_NAME = '$/surface/name' as BindingPath;

/** Where a drag over the chrome would rest, for the dock layer to show it as a dock drag's: an edge's line, or null. */
export const SNAP_PREVIEW_PATH = '$/dock/snapPreview' as BindingPath;

/** A dock a drop joins, before its item at `index`. */
export interface DockSpot {
  dock: string;
  index: number;
}

/** The dock an item dragged out of a bar would join, for the dock layer to mark it as a dock drag's target; or null. */
export const DOCK_TARGET_PATH = '$/dock/barTarget' as BindingPath;

/**
 * The dock drawn under a point, with a margin as a dock drag's, and where
 * among its items a drop there lands: before the first item whose middle is
 * past the point, along the dock's row or column.
 */
export function dockSpot(doc: Document, x: number, y: number): DockSpot | null {
  for (const dock of doc.querySelectorAll<HTMLElement>('[data-dock-id]')) {
    const box = dock.getBoundingClientRect();
    if (x < box.left - 8 || x > box.right + 8 || y < box.top - 8 || y > box.bottom + 8) continue;
    const edge = dock.dataset['edge'];
    const row = edge !== 'left' && edge !== 'right';
    const items = [...dock.querySelectorAll<HTMLElement>('[data-dock-item]')];
    const index = items.findIndex((item) => {
      const one = item.getBoundingClientRect();
      return row ? x < one.left + one.width / 2 : y < one.top + one.height / 2;
    });
    return { dock: dock.dataset['dockId'] ?? '', index: index === -1 ? items.length : index };
  }
  return null;
}

/** A shortcut's key in a bar. */
export const shortcutKey = (id: DockActionId): string => `shortcut:${id}`;

/** The action a shortcut's key names. */
export const shortcutAction = (key: string): DockAction | undefined =>
  key.startsWith('shortcut:') ? DOCK_ACTIONS.find((one) => shortcutKey(one.id) === key) : undefined;

const ICONS: Record<DockActionId, string> = { newSession: '+', palette: EMOJIcon.search };

/** Where a drop lands in a bar: before the entry `before`, or at the end of its group, the second one or the first. */
export interface BarSpot {
  side: BarSide;
  before: string | null;
  bottom: boolean;
}

/** The bar element of a side: the activity bar, or the right sidebar's bar. */
function barOf(doc: Document, side: BarSide): HTMLElement | null {
  return doc.querySelector<HTMLElement>(side === 'left' ? '.oo-layout--rail' : '.oo-bar[data-side="right"]');
}

/** The room an empty group takes along its bar, when the bar has no entry to measure: scena's activity item. */
const EMPTY_ROOM = 44;

/** An entry's key: the activity bar's items carry it as `data-rail-key`, a strip's tabs as `data-key`. */
const keyOf = (entry: HTMLElement): string | undefined => entry.dataset['railKey'] ?? entry.dataset['key'];

/**
 * Where a drop at a point lands in either bar, or null when the point is over
 * neither: in the group nearest the point, before the first entry whose
 * middle is past it. A group with no entries is an entry's room at its end of
 * the bar, the bottom group's at the bar's end, so a person can still drop
 * into a group they emptied.
 */
export function barSpot(doc: Document, x: number, y: number): BarSpot | null {
  for (const side of ['left', 'right'] as const) {
    const bar = barOf(doc, side);
    if (bar === null) continue;
    const box = bar.getBoundingClientRect();
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) continue;
    const vertical = bar.dataset['orientation'] === 'vertical';
    const along = (r: DOMRect): [number, number] => (vertical ? [r.top, r.bottom] : [r.left, r.right]);
    const at = vertical ? y : x;
    const [barStart, barEnd] = along(box);
    const room = bar.querySelector<HTMLElement>('.oo-bar__entry');
    const [roomFrom, roomTo] = room === null ? [0, EMPTY_ROOM] : along(room.getBoundingClientRect());
    const size = roomTo - roomFrom;
    const groups = [...bar.querySelectorAll<HTMLElement>('.oo-bar__group')].map((group) => {
      const bottom = group.classList.contains('oo-bar__group--secondary');
      const entries = [...group.querySelectorAll<HTMLElement>('.oo-bar__entry')];
      const spans = entries.map((entry) => along(entry.getBoundingClientRect()));
      const [start, end] = entries.length > 0
        ? [Math.min(...spans.map(([from]) => from)), Math.max(...spans.map(([, to]) => to))]
        : bottom ? [barEnd - size, barEnd] : [barStart, barStart + size];
      const distance = at < start ? start - at : at > end ? at - end : 0;
      return { bottom, entries, spans, distance };
    });
    const near = groups.reduce<(typeof groups)[number] | undefined>((best, group) => (best === undefined || group.distance < best.distance ? group : best), undefined);
    if (near === undefined) return { side, before: null, bottom: false };
    if (near.entries.length === 0) return { side, before: null, bottom: near.bottom };
    const index = near.spans.findIndex(([from, to]) => at < (from + to) / 2);
    return { side, before: index === -1 ? null : (keyOf(near.entries[index]!) ?? null), bottom: near.bottom };
  }
  return null;
}

/** Marks where a drop would land in a bar, as its own drops mark it, or clears the mark. */
export function markBarSpot(doc: Document, spot: BarSpot | null): void {
  for (const marked of doc.querySelectorAll<HTMLElement>('[data-shortcut-drop]')) {
    marked.removeAttribute('data-drop');
    marked.removeAttribute('data-shortcut-drop');
  }
  if (spot === null) return;
  const group = barOf(doc, spot.side)?.querySelector<HTMLElement>(spot.bottom ? '.oo-bar__group--secondary' : '.oo-bar__group:not(.oo-bar__group--secondary)');
  const entries = [...(group?.querySelectorAll<HTMLElement>('.oo-bar__entry') ?? [])];
  const entry = spot.before === null ? entries.at(-1) : entries.find((one) => keyOf(one) === spot.before);
  if (entry === undefined) {
    // An empty group has no entry to mark: the group itself shows the line, as dock.css draws it.
    group?.setAttribute('data-drop', 'empty');
    group?.setAttribute('data-shortcut-drop', 'true');
    return;
  }
  entry.setAttribute('data-drop', spot.before === null ? 'after' : 'before');
  entry.setAttribute('data-shortcut-drop', 'true');
}

/** Whether an item of the activity bar sits in its bottom group, as `RailLayout` places it. */
export function inBottom(scena: Scena, rail: SurfaceLayoutState | undefined, key: string): boolean {
  if (rail?.rail?.bottom?.includes(key) === true) return true;
  if (rail?.rail?.top?.includes(key) === true) return false;
  return scena.surfaces.listAt(RAIL).find((m) => m.key === key)?.component.pos === 'bottom';
}

/** `keys` with `key` put before `before`, or at the end. */
function placed(keys: readonly string[], key: string, before: string | null): string[] {
  const order = keys.filter((k, at, all) => k !== key && all.indexOf(k) === at);
  const at = before === null ? -1 : order.indexOf(before);
  order.splice(at === -1 ? order.length : at, 0, key);
  return order;
}

/**
 * Puts the action `id` in a sidebar's bar, out of its dock or the other bar,
 * where `spot` says; with no spot, at the end of the activity bar's top group.
 */
export function toBar(scena: Scena, id: DockActionId, spot: BarSpot = { side: 'left', before: null, bottom: false }): void {
  const store = scena.store;
  const key = shortcutKey(id);
  if (spot.side === 'left') {
    const rail = scena.layout.get().surfaces[RAIL];
    const shown = scena.surfaces.listAt(RAIL).map((m) => m.key);
    const below = spot.before === null ? spot.bottom : inBottom(scena, rail, spot.before);
    const top = (rail?.rail?.top ?? []).filter((k) => k !== key);
    const lower = (rail?.rail?.bottom ?? []).filter((k) => k !== key);
    scena.layout.setSurface(RAIL, {
      ...rail,
      visible: rail?.visible ?? true,
      rail: { ...rail?.rail, order: placed([...(rail?.rail?.order ?? shown), ...shown], key, spot.before), top, bottom: below ? [...lower, key] : lower },
    });
    setBarPlaces(store, { ...barPlaces(store), [id]: { side: 'left' } });
  } else {
    const right = scena.layout.get().surfaces[RIGHT];
    const shown = scena.surfaces.listAt(RIGHT).map((m) => m.key);
    const secondary = spot.before === null ? spot.bottom : scena.surfaces.listAt(RIGHT).find((m) => m.key === spot.before)?.props?.group === 'secondary';
    scena.layout.setSurface(RIGHT, { ...right, visible: right?.visible ?? true, split: { ...right?.split, order: placed([...(right?.split?.order ?? shown), ...shown], key, spot.before) } });
    setBarPlaces(store, { ...barPlaces(store), [id]: secondary ? { side: 'right', secondary: true } : { side: 'right' } });
  }
  setDocks(store, laidOut(store));
}

/** Takes the action `id` out of its bar, to its first dock, or to a dock of its own at `place`. */
export function toDock(scena: Scena, id: DockActionId, place?: DockPlace | DockSpot): void {
  const store = scena.store;
  const { [id]: _gone, ...rest } = barPlaces(store);
  void _gone;
  setBarPlaces(store, rest);
  const docks = laidOut(store);
  if (place === undefined) setDocks(store, docks);
  else if ('dock' in place) setDocks(store, joinDock(docks, [`action:${id}`], place.dock, place.index));
  else setDocks(store, takeOut(docks, [`action:${id}`], newDockId(), place));
}

/**
 * The dock an activity item dropped at a point makes, when the point is in the
 * left edge's strip, as a dock snaps there, and past the activity bar. The
 * docks own that strip over what is under it, the left sidebar, which would
 * otherwise take the item as a dragged container: the activity bar covers the
 * rest of the strip, so the left edge had no place of its own. The other
 * edges' strips stay with what is under them, as a sidebar's tab strip.
 */
export function stripDock(doc: Document, x: number, y: number, width: number, height: number): DockPlace | null {
  const place = snapDock(x, y, width, height, true);
  return isFloating(place) || place.edge !== 'left' || barSpot(doc, x, y) !== null ? null : place;
}

/** What the docks do with an activity item dropped at a point: join a dock, or make one at a place. */
type Claim = { join: DockSpot } | { place: DockPlace };

/** The key of the bar entry an event starts from, if it is a shortcut's. */
function shortcutFrom(event: Event): DockAction | undefined {
  const entry = event.target instanceof Element ? event.target.closest<HTMLElement>('.oo-bar__entry') : null;
  return entry === null ? undefined : shortcutAction(keyOf(entry) ?? '');
}

/** The activity item an event starts from, when it opens a section and so may rest in a dock. */
function navFrom(scena: Scena, event: Event): string | undefined {
  const entry = event.target instanceof Element ? event.target.closest<HTMLElement>('.oo-layout--rail .oo-bar__entry') : null;
  const key = entry?.dataset['railKey'];
  return key === undefined || shortcutAction(key) !== undefined || navItem(scena, key) === undefined ? undefined : key;
}

/**
 * Mounts a shortcut for each shown action in a bar, the menu rows that send
 * one to a dock, and the drag of a shortcut out of its bar.
 */
export function registerBarShortcuts(scena: Scena): Disposable {
  const mounted = new Map<DockActionId, { at: string; mount: Disposable }>();
  const sync = (): void => {
    const places = barPlaces(scena.store);
    for (const one of DOCK_ACTIONS) {
      const place = places[one.id];
      const wanted = place !== undefined && one.shown.read(scena.store) === 'shown';
      const locked = one.position.read(scena.store) === 'locked';
      // What the mount is drawn from: a change of any of it mounts it again.
      const at = `${place?.side}:${place?.secondary === true}:${locked}`;
      const held = mounted.get(one.id);
      if (held !== undefined && (!wanted || held.at !== at)) {
        held.mount.dispose();
        mounted.delete(one.id);
      }
      if (!wanted || mounted.has(one.id)) continue;
      const label = `shell/dock/${one.id}`;
      const mount = place.side === 'left'
        ? scena.surfaces.mount({
          surface: RAIL,
          key: shortcutKey(one.id),
          // Hidden and shown by the action's own setting, not the bar's ticks.
          resource: { component: 'ActivityBarItem', icon: ICONS[one.id], label: bound(label), command: one.command, hideable: false },
          // A locked action does not drag, in the bar as in its dock.
          policy: locked ? { movable: false } : {},
        })
        : scena.surfaces.mount({
          surface: RIGHT,
          key: shortcutKey(one.id),
          resource: { component: 'ActivityBarItem' },
          props: { title: { t: label }, icon: ICONS[one.id], command: one.command, ...(place.secondary === true ? { group: 'secondary' as const } : {}) },
          // It stays in the right sidebar's bar; a drag out of it goes to a dock or the activity bar.
          policy: { places: [RIGHT], closable: false, ...(locked ? { movable: false } : {}) },
        });
      mounted.set(one.id, { at, mount });
    }
  };
  sync();

  // A shortcut dragged out of its bar: the other bar shows where it would land,
  // and the page the dock that a drop would make, snapped to an edge or
  // floating, as Softov chose on 2026-12-05. A drop that its own bar takes
  // reorders it there.
  const doc = typeof document === 'undefined' ? undefined : document;
  let dragging: DockAction | undefined;
  // An activity item dragged out of the bar rests in a dock where nothing else
  // takes it: the right sidebar, the panel and the bar itself take it first.
  let draggingNav: string | undefined;
  // Whether the drag is over a place the docks claim now, and what a drop there does, done at the drag's end.
  let inClaim = false;
  let claimed: Claim | undefined;
  /**
   * Tells the places under a claimed point the drag left them, as the browser
   * does when the pointer leaves one: a sidebar that showed it would take the
   * drop clears its overlay. The dock or the strip is over them, so the browser does not.
   */
  const leaveUnder = (target: EventTarget | null): void => {
    if (target instanceof Element) target.dispatchEvent(new Event('dragleave', { bubbles: true }));
  };
  /** What the docks do with an activity item at a point, before what is under it: join the dock there, or dock in the left strip. */
  const claimAt = (x: number, y: number): Claim | null => {
    if (doc === undefined) return null;
    const join = dockSpot(doc, x, y);
    if (join !== null) return { join };
    const place = stripDock(doc, x, y, window.innerWidth, window.innerHeight);
    return place === null ? null : { place };
  };
  const show = (claim: Claim | null): void => {
    scena.store.set(SNAP_PREVIEW_PATH, claim !== null && 'place' in claim ? claim.place : null);
    scena.store.set(DOCK_TARGET_PATH, claim !== null && 'join' in claim ? claim.join : null);
  };
  const onDragStart = (event: DragEvent): void => {
    dragging = shortcutFrom(event);
    draggingNav = dragging === undefined ? navFrom(scena, event) : undefined;
  };
  const onDragOver = (event: DragEvent): void => {
    if (draggingNav !== undefined && doc !== undefined) {
      const { clientX: x, clientY: y } = event;
      // A dock, and the left edge's strip, are the docks': the places under them do not see the drag.
      const claim = claimAt(x, y);
      if (claim !== null) {
        event.preventDefault();
        event.stopPropagation();
        if (!inClaim) leaveUnder(event.target);
        inClaim = true;
        if (event.dataTransfer !== null) event.dataTransfer.dropEffect = 'move';
        show(claim);
        return;
      }
      inClaim = false;
      scena.store.set(DOCK_TARGET_PATH, null);
      // Whether a place takes it is known once the event has gone through them.
      window.setTimeout(() => {
        if (draggingNav === undefined) return;
        const free = !event.defaultPrevented && barSpot(doc, x, y) === null;
        scena.store.set(SNAP_PREVIEW_PATH, free ? snapDock(x, y, window.innerWidth, window.innerHeight, true) : null);
      }, 0);
      return;
    }
    if (dragging === undefined || doc === undefined) return;
    // A dock under the point takes the shortcut before the bar it may sit over.
    const join = dockSpot(doc, event.clientX, event.clientY);
    const spot = join === null ? barSpot(doc, event.clientX, event.clientY) : null;
    const own = barPlaces(scena.store)[dragging.id]?.side;
    // Its own bar marks a reorder itself.
    markBarSpot(doc, spot !== null && spot.side !== own ? spot : null);
    scena.store.set(DOCK_TARGET_PATH, join);
    scena.store.set(SNAP_PREVIEW_PATH, spot === null && join === null ? snapDock(event.clientX, event.clientY, window.innerWidth, window.innerHeight, true) : null);
  };
  const onDragEnd = (event: DragEvent): void => {
    const one = dragging ?? shortcutFrom(event);
    const nav = draggingNav;
    const claim = claimed;
    dragging = undefined;
    draggingNav = undefined;
    inClaim = false;
    claimed = undefined;
    if (doc !== undefined) markBarSpot(doc, null);
    show(null);
    // Only now: taken out of the bar at the drop, the item's entry would leave the page, and the drag's end with it.
    if (nav !== undefined && claim !== undefined) {
      if ('join' in claim) navJoinDock(scena, nav, claim.join.dock, claim.join.index);
      else navToDock(scena, nav, claim.place);
      return;
    }
    if (doc === undefined || event.dataTransfer?.dropEffect !== 'none') return;
    const { clientX: x, clientY: y } = event;
    if (x === 0 && y === 0) return;
    if (nav !== undefined) {
      if (barSpot(doc, x, y) === null) navToDock(scena, nav, snapDock(x, y, window.innerWidth, window.innerHeight, true));
      return;
    }
    if (one === undefined) return;
    const join = dockSpot(doc, x, y);
    const spot = join === null ? barSpot(doc, x, y) : null;
    if (join !== null) toDock(scena, one.id, join);
    else if (spot !== null) toBar(scena, one.id, spot);
    else toDock(scena, one.id, snapDock(x, y, window.innerWidth, window.innerHeight, true));
  };
  // A drop on a dock or in the left edge's strip is the docks', before the places under it see it.
  const onDrop = (event: DragEvent): void => {
    if (draggingNav === undefined) return;
    const claim = claimAt(event.clientX, event.clientY);
    if (claim === null) return;
    event.preventDefault();
    event.stopPropagation();
    leaveUnder(event.target);
    claimed = claim;
  };
  doc?.addEventListener('dragstart', onDragStart, true);
  doc?.addEventListener('drop', onDrop, true);
  doc?.addEventListener('dragover', onDragOver, true);
  doc?.addEventListener('dragend', onDragEnd, true);

  const sideOf = (id: DockActionId): BarSide | undefined => barPlaces(scena.store)[id]?.side;
  return combineDisposables(
    {
      dispose: () => {
        doc?.removeEventListener('dragstart', onDragStart, true);
        doc?.removeEventListener('drop', onDrop, true);
        doc?.removeEventListener('dragover', onDragOver, true);
        doc?.removeEventListener('dragend', onDragEnd, true);
      },
    },
    scena.store.subscribe(IN_BAR_PATH, sync),
    ...DOCK_ACTIONS.flatMap((one) => [scena.store.subscribe(one.shown.path, sync), scena.store.subscribe(one.position.path, sync)]),
    ...DOCK_ACTIONS.map((one) => scena.commands.register({
      id: `dock.toDock.${one.id}`,
      title: () => translate('shell/dock/toDock', { name: translate(`shell/dock/${one.id}`) }),
      icon: ICONS[one.id],
      slots: [RAIL_MENU, STRIP_MENU],
      // A function `when` is asked with no snapshot, so it reads the store: the
      // menu of the bar that holds it.
      when: () => {
        const side = sideOf(one.id);
        const surface = scena.store.get(SURFACE_NAME);
        return side === 'left' ? surface === RAIL || surface === 'sidebar:left' : side === 'right' && surface === RIGHT;
      },
      run: (ctx) => {
        ctx.host?.closeMenu();
        toDock(scena, one.id);
      },
    })),
    {
      dispose: () => {
        for (const held of mounted.values()) held.mount.dispose();
        mounted.clear();
      },
    },
  );
}
