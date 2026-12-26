import type { Disposable, Scena } from '@softov/scena/types';
import { RIGHT_SIDEBAR } from '../../shell/right-sidebar.js';
import { ACTIVE_SESSION, type ActiveSession } from './state.js';

/** What a page opened for one chat of a session leads its key with. */
const APART = 'session~';

/**
 * The mount key of a session's tab: `session:<host>:<resource>`. A page opened
 * for one chat of the session, as a subagent read beside its parent is, names
 * that chat as well: `session~<chat>:<host>:<resource>`, the chat escaped, so
 * it holds no colon of its own and the rest reads as it always did.
 */
export const sessionKey = (host: string, resource: string, chat?: string): string =>
  (chat === undefined || chat === '' ? `session:${host}:${resource}` : `${APART}${encodeURIComponent(chat)}:${host}:${resource}`);

/** The key's part after its lead, for a key of either shape; null for any other tab. */
function restOf(key: string | undefined): string | null {
  if (key === undefined) return null;
  if (key.startsWith('session:')) return key.slice('session:'.length);
  if (!key.startsWith(APART)) return null;
  const colon = key.indexOf(':');
  return colon < 0 ? null : key.slice(colon + 1);
}

/**
 * The session a tab's mount key names, or null for any other tab. A host id
 * holds no `:`, and a resource is a URI that does, so the key splits at its
 * first two colons only. A page opened for one chat names the same session.
 */
export function sessionOfKey(key: string | undefined): ActiveSession | null {
  const rest = restOf(key);
  if (rest === null) return null;
  const colon = rest.indexOf(':');
  if (colon <= 0 || colon === rest.length - 1) return null;
  return { host: rest.slice(0, colon), resource: rest.slice(colon + 1) };
}

/** The chat a page was opened for, or undefined for a page that shows the session's own chat. */
export function chatOfKey(key: string | undefined): string | undefined {
  if (key === undefined || !key.startsWith(APART) || sessionOfKey(key) === null) return undefined;
  const chat = decodeURIComponent(key.slice(APART.length, key.indexOf(':')));
  return chat === '' ? undefined : chat;
}

/** How many pages of one chat of `resource` a surface holds, the session's own page left out. */
function apartAt(scena: Scena, surface: string, resource: string): number {
  return scena.surfaces.listAt(surface).filter((mount) => chatOfKey(mount.key) !== undefined && sessionOfKey(mount.key)?.resource === resource).length;
}

/**
 * Where a page opened for one chat goes: the place that holds the fewest of
 * the session's chats already, and of two that hold as many, the one the
 * session's own page is not on. So the first chat opens beside the session,
 * the second opposite the first, and the two are read side by side.
 */
export function besidePlace(scena: Scena, host: string, resource: string): 'main' | 'right' {
  const key = sessionKey(host, resource);
  const home = scena.surfaces.listSurfaces().find((surface) => scena.surfaces.listAt(surface).some((mount) => mount.key === key));
  const main = apartAt(scena, 'main', resource);
  const right = apartAt(scena, RIGHT_SIDEBAR, resource);
  if (main !== right) return main < right ? 'main' : 'right';
  return home === RIGHT_SIDEBAR ? 'main' : 'right';
}

/**
 * Keeps `ACTIVE_SESSION` on the session whose tab took the focus last, in any
 * surface, the right sidebar included. A focused tab that is not a session
 * leaves the last session in place, as VS Code's session view does.
 */
export function followFocus(scena: Scena): Disposable {
  const follow = (key: string | undefined): void => {
    const focused = sessionOfKey(key);
    if (focused === null) return;
    const now = scena.store.get<ActiveSession>(ACTIVE_SESSION);
    if (now?.host === focused.host && now.resource === focused.resource) return;
    scena.store.set(ACTIVE_SESSION, focused);
  };
  // Before a tab takes the focus, the session in main is the active one, as a reload finds it.
  follow(scena.layout.get().surfaces.main?.activeContainerKey);
  return scena.events.on('scena:mount:focused', ({ key }) => {
    follow(key);
  });
}
