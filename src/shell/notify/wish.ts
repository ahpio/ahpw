/**
 * What a person said they want from the browser, kept until the browser can be
 * asked for it.
 *
 * The setup wizard asks whether alerts and push are wanted, but a browser
 * grants neither without a gesture, and a refusal is hard to undo. So the
 * answer is kept here, and the offer to allow it is made when the first
 * notification worth an alert arrives (plan: the first window is set up by a
 * wizard, task 03).
 */

import type { BindingPath, Disposable, Scena } from '@softov/scena/types';
import { translate } from '@softov/scena';
import { chatChoice } from '../../resources/sessions/view-settings.js';
import { canAsk, isAlert } from './browser-channel.js';
import { pushOn, pushSupported } from './push.js';
import type { Notifications } from './types.js';

/** Whether alerts outside the window are wanted, as `ui.wantsAlerts` sets it. */
export const WANTS_ALERTS = chatChoice('$/notify/wantsAlerts' as BindingPath, 'ahpw.notify.wantsAlerts', ['yes', 'no'], 'no');

/** Whether push to this device is wanted, as `ui.wantsPush` sets it. */
export const WANTS_PUSH = chatChoice('$/notify/wantsPush' as BindingPath, 'ahpw.notify.wantsPush', ['yes', 'no'], 'no');

/** Whether the wish `choice` is kept as wanted. */
const wanted = (scena: Scena, choice: typeof WANTS_ALERTS): boolean => choice.read(scena.store) === 'yes';

/** Which wish is still to be granted: push first, since it grants alerts on the way. */
export function wish(scena: Scena): 'push' | 'alerts' | undefined {
  if (wanted(scena, WANTS_PUSH) && pushSupported() && !pushOn()) return 'push';
  if (wanted(scena, WANTS_ALERTS) && canAsk()) return 'alerts';
  return undefined;
}

/**
 * Offers the kept wish once, when the first notification worth an alert
 * arrives. The offer is a notification with a button, so the browser is asked
 * from a gesture, as it requires.
 */
export function offerWish(scena: Scena, notifications: Notifications): Disposable {
  let offered = false;
  return notifications.channels.register({
    id: 'wish',
    handles: isAlert,
    available: () => !offered && wish(scena) !== undefined,
    present: () => {
      const wanting = offered ? undefined : wish(scena);
      if (wanting === undefined) return;
      offered = true;
      notifications.publish({
        type: 'default',
        tone: 'info',
        title: translate('shell/notify/wish/title'),
        description: translate(`shell/notify/wish/${wanting}`),
        dismissAuto: false,
        actions: [{ label: translate('shell/notify/wish/allow'), command: wanting === 'push' ? 'notifications.enablePush' : 'notifications.enableAlerts' }],
      });
    },
  });
}
