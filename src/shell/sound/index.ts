import type { Disposable, Scena } from '@softov/scena/types';
import { play, resetSound } from './play.js';
import type { SoundKind } from './themes.js';
import type { Notification } from '../notify/types.js';
import { getNotifications } from '../notify/context.js';
import { SOUND_THEME } from './settings.js';

/** The sound a notification makes: its tone says whether it worked, failed, or only arrived. */
export const soundOf = (notification: Pick<Notification, 'tone'>): SoundKind =>
  notification.tone === 'success' ? 'confirm' : notification.tone === 'danger' ? 'error' : 'notify';

/** The switches: a press on one toggles, and it ticks on hover as a button does. */
const TOGGLE = 'input[type="checkbox"], input[type="radio"], [role="switch"], [role="checkbox"]';
/** The fields one types in or picks from: they tick on hover and on focus, and a select sounds when its value changes. */
const FIELD = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), textarea, select, [contenteditable="true"]';
/** What a press clicks: buttons, links, and the rows, tabs and items of lists and bars. */
const CLICKABLE = [
  'button', '[role="button"]', '[role="menuitem"]', '[role="tab"]', '[role="option"]', '[role="treeitem"]', 'a[href]', 'summary', '.web-row',
  // scena's two bars draw their tabs as plain divs: the tab strip's and the sidebar bar's.
  '.tab-bar__tab', '.oo-bar__entry',
].join(', ');
/** What a pointer resting on makes a tick. */
const HOVERABLE = `${CLICKABLE}, ${TOGGLE}, ${FIELD}`;
/** Ticks closer together than this are one: a pointer crossing a dense list does not buzz. */
const HOVER_GAP_MS = 45;



/**
 * Plays a tick when the pointer reaches a button, row or tab, the click of a press on a button, the toggle of a switch or checkbox,
 * the sound of each notification (as a channel of the registry, so it needs
 * `registerNotifications` first), and a confirm when the theme changes, so a
 * choice is heard at once.
 */
export function registerSound(scena: Scena): Disposable {
  const onClick = (event: MouseEvent): void => {
    const target = event.target instanceof Element ? event.target : null;
    if (target === null || target.closest('[disabled], [aria-disabled="true"]') !== null) return;
    if (target.closest(TOGGLE) !== null) play(scena.store, 'toggle');
    else if (target.closest(CLICKABLE) !== null) play(scena.store, 'click');
  };
  document.addEventListener('click', onClick, true);
  let resting: Element | null = null;
  let last = 0;
  const onOver = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse' || event.buttons !== 0) return;
    const target = event.target instanceof Element ? event.target.closest(HOVERABLE) : null;
    if (target === resting) return;
    resting = target;
    if (target === null || target.closest('[disabled], [aria-disabled="true"]') !== null) return;
    const now = performance.now();
    if (now - last < HOVER_GAP_MS) return;
    last = now;
    play(scena.store, 'hover');
  };
  document.addEventListener('pointerover', onOver, true);
  // A field taking the cursor ticks; typing in it stays silent.
  const onFocus = (event: FocusEvent): void => {
    if (event.target instanceof Element && event.target.matches(FIELD) && event.target.closest('[disabled]') === null) play(scena.store, 'focus');
  };
  document.addEventListener('focusin', onFocus, true);
  // A dropdown's value changing is a choice made.
  const onChange = (event: Event): void => {
    if (event.target instanceof HTMLSelectElement) play(scena.store, 'select');
  };
  document.addEventListener('change', onChange, true);
  const channel = getNotifications().channels.register({
    id: 'sound',
    available: () => true,
    present: (notification) => play(scena.store, soundOf(notification)),
  });
  const theme = scena.store.subscribe(SOUND_THEME.path, () => play(scena.store, 'confirm'));
  return {
    dispose: () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('pointerover', onOver, true);
      document.removeEventListener('focusin', onFocus, true);
      document.removeEventListener('change', onChange, true);
      channel.dispose();
      theme.dispose();
      resetSound();
    },
  };
}
