import { translate } from '@softov/scena';
import type { Disposable, Scena } from '@softov/scena/types';
import { windowHost } from '../../bridges/data.js';
import { perHostKey } from '../../lib/storage-keys.js';
import { ACTIVE_SESSION, type ActiveSession } from '../sessions/state.js';

/** The page of a file not yet on the host. */
export const UNTITLED_PAGE = 'UntitledPage';

/** What an untitled tab's mount carries: its host and its number. */
export interface UntitledTab {
  host: string;
  n: number;
}

/** An untitled tab's mount key. */
export const untitledTabKey = (host: string, n: number): string => `untitled:${host}:${n}`;

/** The host and number of an untitled tab's key; undefined for any other tab. */
export function untitledTabOf(key: string | undefined): UntitledTab | undefined {
  const match = key === undefined ? null : /^untitled:(.+):(\d+)$/.exec(key);
  return match === null ? undefined : { host: match[1]!, n: Number(match[2]) };
}

/** The name a tab shows: `Untitled-<n>`, as VS Code's. */
export const untitledName = (n: number): string => `${translate('files/untitled/name')}-${n}`;

/** The browser key of one host's untitled texts. */
const keyOf = (host: string): string => perHostKey('ahpw.untitled', host);

/** One host's kept texts, by tab number. Nothing kept, or storage that cannot be read, is none. */
function readAll(host: string): Record<string, string> {
  try {
    const raw = globalThis.localStorage?.getItem(keyOf(host));
    const parsed: unknown = raw === null || raw === undefined ? null : JSON.parse(raw);
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, string> : {};
  } catch {
    return {};
  }
}

/** Writes one host's kept texts; false when the browser refuses them, as over its quota. */
function writeAll(host: string, texts: Record<string, string>): boolean {
  try {
    if (Object.keys(texts).length === 0) globalThis.localStorage?.removeItem(keyOf(host));
    else globalThis.localStorage?.setItem(keyOf(host), JSON.stringify(texts));
    return true;
  } catch {
    return false;
  }
}

/**
 * The text of each open tab as it is now, by mount key. A tab that moves to
 * another surface is drawn again before its old page lets go; it reads its
 * text here, so a write that waits for a rest is not lost on the way.
 */
const held = new Map<string, string>();

/** Tabs closed since this page loaded: a late write of their text keeps nothing. */
const gone = new Set<string>();

/** The text of a tab: as it is now, else as the browser kept it, else ''. */
export const readUntitled = (host: string, n: number): string => held.get(untitledTabKey(host, n)) ?? readAll(host)[String(n)] ?? '';

/** Holds a tab's text as it is now, for its page drawn again; `keepUntitled` writes it to the browser. */
export function holdUntitled(host: string, n: number, text: string): void {
  if (!gone.has(untitledTabKey(host, n))) held.set(untitledTabKey(host, n), text);
}

/** Keeps a tab's text across a reload; false when the browser would not keep it. */
export function keepUntitled(host: string, n: number, text: string): boolean {
  if (gone.has(untitledTabKey(host, n))) return true;
  held.set(untitledTabKey(host, n), text);
  return writeAll(host, { ...readAll(host), [String(n)]: text });
}

/** Forgets a tab's text: it was saved, or closed without a save. */
export function dropUntitled(host: string, n: number): void {
  const key = untitledTabKey(host, n);
  gone.add(key);
  held.delete(key);
  const texts = readAll(host);
  if (!(String(n) in texts)) return;
  delete texts[String(n)];
  writeAll(host, texts);
}

/** The number of the next tab: one more than the highest kept for the host. */
export function nextUntitled(host: string): number {
  return Object.keys(readAll(host)).map(Number).filter(Number.isInteger).reduce((top, n) => Math.max(top, n), 0) + 1;
}

/** The focused session, when there is one. */
export const focused = (scena: Scena): ActiveSession | undefined => scena.store.get<ActiveSession | undefined>(ACTIVE_SESSION) ?? undefined;

/** The host a new file belongs to: the focused session's, else the window's. */
export const untitledHost = (scena: Scena): string => focused(scena)?.host ?? windowHost();

/** Opens a new untitled tab in `main`, and keeps its empty text so its number is taken. */
export function openUntitled(scena: Scena, host = untitledHost(scena)): void {
  const n = nextUntitled(host);
  gone.delete(untitledTabKey(host, n));
  keepUntitled(host, n, '');
  scena.surfaces.open({
    surface: 'main',
    key: untitledTabKey(host, n),
    resource: { component: UNTITLED_PAGE, host, n },
    props: { title: untitledName(n) },
  });
}

/** Whether a double click landed on the empty part of the main area's tab strip, not on a tab or a button. */
export function onMainStrip(target: EventTarget | null): boolean {
  if (!(target instanceof Element) || !target.classList.contains('tab-bar__strip')) return false;
  return target.closest('[data-surface]')?.getAttribute('data-surface') === 'main';
}

/** Whether a surface still shows the mount `key`. */
const isOpen = (scena: Scena, key: string): boolean =>
  scena.surfaces.listSurfaces().some((surface) => scena.surfaces.listAt(surface).some((mount) => mount.key === key));

/**
 * Forgets an untitled tab's text once the tab is closed: Don't save, a close
 * from code after a save, or Close all. A tab that moves to another surface is
 * closed and opened again in one go, so the check waits for that to settle. A
 * reload or a sign-out closes nothing, so the text stays.
 */
export function forgetClosedUntitled(scena: Scena): Disposable {
  return scena.events.on('scena:mount:closed', (payload) => {
    const { key, reason } = payload as { key: string; reason?: string };
    const tab = untitledTabOf(key);
    if (tab === undefined || reason?.startsWith('move:') === true) return;
    setTimeout(() => {
      if (!isOpen(scena, key)) dropUntitled(tab.host, tab.n);
    }, 0);
  });
}

/** A double click on the empty part of the main area's tab strip opens a new file, as in VS Code. */
export function openUntitledOnStrip(scena: Scena): Disposable {
  if (typeof document === 'undefined') return { dispose: () => undefined };
  const listen = (event: MouseEvent): void => {
    if (onMainStrip(event.target)) openUntitled(scena);
  };
  document.addEventListener('dblclick', listen);
  return { dispose: () => document.removeEventListener('dblclick', listen) };
}
