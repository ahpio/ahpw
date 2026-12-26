/**
 * What a person came for, and what each answer shows.
 *
 * One entry per answer, each naming activity items by their mount key and
 * views by theirs. Nothing is unmounted: an item no answer names is hidden in
 * the rail, so the palette and Customize layout still reach it (plan: the
 * first window is set up by a wizard, task 04).
 *
 * The table is the brief's draft. It is read in one place, so it is argued
 * with in one place.
 */

/** One answer of "what did you come for". */
export interface Aim {
  id: string;
  /** The activity items it shows, in the order the bar draws them. */
  items: readonly string[];
  /** The views it keeps beside a session. */
  views: readonly string[];
}

export const AIMS: readonly Aim[] = [
  { id: 'sessions', items: ['sessions:nav', 'folders:nav'], views: ['session:details', 'changes:explorer', 'session:files'] },
  { id: 'inbox', items: ['inbox:nav', 'sessions:nav'], views: ['session:details'] },
  { id: 'automations', items: ['automations:nav', 'bots:nav', 'sessions:nav'], views: ['session:details'] },
  { id: 'host', items: ['agents:nav', 'computers:nav', 'plugins:nav', 'connectors:nav'], views: [] },
  { id: 'watch', items: ['usage:nav', 'policies:nav'], views: [] },
  { id: 'files', items: ['folders:nav', 'sessions:nav'], views: ['session:files', 'changes:explorer'] },
];

/** The answer a window starts on, so a person who answers nothing still has a window. */
export const FIRST_AIM = 'sessions';

/** The items the answers `picked` show, each once, in the table's order, which is the bar's. */
export function itemsFor(picked: readonly string[]): string[] {
  const keys = AIMS.filter((one) => picked.includes(one.id)).flatMap((one) => one.items);
  return keys.filter((key, at) => keys.indexOf(key) === at);
}

/** The views the answers `picked` keep, each once. */
export function viewsFor(picked: readonly string[]): string[] {
  const keys = AIMS.filter((one) => picked.includes(one.id)).flatMap((one) => one.views);
  return keys.filter((key, at) => keys.indexOf(key) === at);
}
