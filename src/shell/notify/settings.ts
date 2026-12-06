/**
 * How the toasts behave, as the UI settings set them: how long a notification
 * that waits for somebody stays, and which corner of the window they stack in.
 */

import type { BindingPath } from '@softov/scena/types';
import { chatChoice } from '../../resources/sessions/view-settings.js';

/**
 * Seconds a notification that does not take itself away stays before it
 * hides, as a question or a lost connection: `0` keeps it until somebody
 * closes it. Hidden, it stays in the history. Softov chose 30 on 2026-12-05.
 */
export const STICKY_HIDE = chatChoice('$/notify/stickyHide' as BindingPath, 'ahpw.notify.stickyHide', ['0', '10', '30', '60', '120', '300'], '30');

/** The corner the toasts stack in, the newest nearest it. Bottom right, as Softov kept it on 2026-12-05. */
export const TOAST_CORNER = chatChoice('$/notify/corner' as BindingPath, 'ahpw.notify.corner', ['bottom-right', 'top-right', 'bottom-left', 'top-left'], 'bottom-right');
