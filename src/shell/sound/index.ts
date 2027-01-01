import type { Disposable, Scena } from '@softov/scena/types';
import { play, resetSound } from './play.js';
import type { SoundKind } from './themes.js';
import type { Notification } from '../notify/types.js';
import { getNotifications } from '../notify/context.js';
import { SOUND_THEME } from './settings.js';

/** The sound a notification makes: its tone says whether it worked, failed, or only arrived. */
export const soundOf = (notification: Pick<Notification, 'tone'>): SoundKind =>
  notification.tone === 'success' ? 'confirm' : notification.tone === 'danger' ? 'error' : 'notify';

const CLICKABLE = 'button, [role="button"], [role="menuitem"], a[href], summary';
const TOGGLE = 'input[type="checkbox"], input[type="radio"], [role="switch"], [role="checkbox"]';

/**
 * Plays the click of a press on a button, the toggle of a switch or checkbox,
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
  const channel = getNotifications().channels.register({
    id: 'sound',
    available: () => true,
    present: (notification) => play(scena.store, soundOf(notification)),
  });
  const theme = scena.store.subscribe(SOUND_THEME.path, () => play(scena.store, 'confirm'));
  return {
    dispose: () => {
      document.removeEventListener('click', onClick, true);
      channel.dispose();
      theme.dispose();
      resetSound();
    },
  };
}
