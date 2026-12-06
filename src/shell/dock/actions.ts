/**
 * The actions that rest in the docks beside the bots: each is a button that
 * runs a command on a click, and moves, groups, locks and hides as a bot does.
 */

import type { BindingPath, ReactiveStore } from '@softov/scena/types';
import { chatChoice, type ChatChoice } from '../../resources/sessions/view-settings.js';
import { fillDocks, readDocks, writeDocks, type Dock, type Loose } from './docks.js';

export type DockActionId = 'newSession' | 'palette';

export interface DockAction {
  id: DockActionId;
  /** Its item key in a dock. */
  key: `action:${DockActionId}`;
  /** What a click runs. */
  command: string;
  /** The keys of `command`, as its registration has them, for the button's tooltip. */
  keys: string | readonly string[];
  /** `shown` or `hidden`, as `ui.<id>Button` sets it. A hidden action keeps its place in its dock. */
  shown: ChatChoice;
  /** `movable` or `locked`, as `ui.<id>Position` sets it. A locked action does not drag; its menu and the settings still move it. */
  position: ChatChoice;
}

const action = (id: DockActionId, command: string, keys: string | readonly string[]): DockAction => ({
  id,
  key: `action:${id}`,
  command,
  keys,
  shown: chatChoice(`$/dock/${id}/shown` as BindingPath, `ahpw.dock.${id}.shown`, ['shown', 'hidden'], 'shown'),
  position: chatChoice(`$/dock/${id}/position` as BindingPath, `ahpw.dock.${id}.position`, ['movable', 'locked'], 'movable'),
});

export const DOCK_ACTIONS: readonly DockAction[] = [
  action('newSession', 'ahp.newSession', ['ctrl+n', 'alt+n']),
  action('palette', 'workbench.showCommands', 'ctrl+shift+p'),
];

export const actionOf = (key: string): DockAction | undefined => DOCK_ACTIONS.find((one) => one.key === key);
export const isAction = (key: string): boolean => key.startsWith('action:');
/** Whether an item is one of the chrome's, not a bot: an action, or an activity item (`nav:<key>`). */
export const isTool = (key: string): boolean => isAction(key) || key.startsWith('nav:');

/** Where the actions rest at first: together, in the middle of the top edge. */
export const ACTION_HOME: Loose['home'] = { id: 'actions', place: { edge: 'top', at: 0.5 } };

/** How a dock that holds an action and another item draws: `pill` around them, or `apart`, each on its own. */
export const ACTION_GROUPS = chatChoice('$/dock/groups' as BindingPath, 'ahpw.dock.groups', ['pill', 'apart'], 'pill');

/** The docks as laid out, in the store so the layer and the settings follow one another. */
export const DOCKS_PATH = '$/dock/docks' as BindingPath;

export function docksOf(store: ReactiveStore): Dock[] {
  return store.get<Dock[]>(DOCKS_PATH) ?? readDocks();
}

/** Which sidebar's bar holds a shortcut, and on the right, whether in the secondary group. */
export type BarSide = 'left' | 'right';
export interface BarPlace {
  side: BarSide;
  secondary?: boolean;
}

/** The actions a person put in a sidebar's bar, as shortcuts, in the store so the layer and the bars follow one another. */
export const IN_BAR_PATH = '$/dock/inBar' as BindingPath;
const IN_BAR_KEY = 'ahpw.dock.inBar';

/** Where each action in a bar is: the store's, then the kept one. A list, as first kept, is the left bar. */
export function barPlaces(store: ReactiveStore): Partial<Record<DockActionId, BarPlace>> {
  let now = store.get<unknown>(IN_BAR_PATH);
  if (now === undefined) {
    try {
      now = JSON.parse(localStorage.getItem(IN_BAR_KEY) ?? '{}');
    } catch {
      now = {};
    }
  }
  const out: Partial<Record<DockActionId, BarPlace>> = {};
  for (const one of DOCK_ACTIONS) {
    if (Array.isArray(now)) {
      if (now.includes(one.id)) out[one.id] = { side: 'left' };
      continue;
    }
    const place = (now as Record<string, unknown> | null)?.[one.id] as BarPlace | undefined;
    if (place?.side === 'left' || place?.side === 'right') out[one.id] = place.secondary === true ? { side: place.side, secondary: true } : { side: place.side };
  }
  return out;
}

export function setBarPlaces(store: ReactiveStore, places: Partial<Record<DockActionId, BarPlace>>): void {
  try {
    localStorage.setItem(IN_BAR_KEY, JSON.stringify(places));
  } catch {
    // The store still has it for this visit.
  }
  store.set(IN_BAR_PATH, { ...places });
}

/** The actions in a bar, either one. */
export function inBar(store: ReactiveStore): DockActionId[] {
  const places = barPlaces(store);
  return DOCK_ACTIONS.map((one) => one.id).filter((id) => places[id] !== undefined);
}

/** The actions the docks hold: every one but those in the activity bar. */
export function dockedActions(store: ReactiveStore): DockAction[] {
  const bar = inBar(store);
  return DOCK_ACTIONS.filter((one) => !bar.includes(one.id));
}

/** The docks with every docked action placed, keeping every other item they hold, for a change made outside the layer. */
export function laidOut(store: ReactiveStore): Dock[] {
  const docks = docksOf(store);
  const bar = new Set(inBar(store).map((id) => `action:${id}`));
  const items = [...new Set([...docks.flatMap((dock) => dock.items), ...dockedActions(store).map((one) => one.key)])].filter((key) => !bar.has(key));
  return fillDocks(items, () => ACTION_HOME, docks);
}

export function setDocks(store: ReactiveStore, docks: readonly Dock[]): void {
  writeDocks(docks);
  store.set(DOCKS_PATH, [...docks]);
}
