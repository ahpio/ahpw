/**
 * One notification for each `root/progress` token a host sends, as VS Code
 * draws its download progress. It is titled from `_meta["x-ahpd.title"]`, else
 * the frame's `message`, and says the latest `message`. A frame that names a
 * terminal in `_meta["x-ahpd.terminal"]` offers to open it. The last frame,
 * where `progress >= total`, ends its wait: it says the last message, keeps
 * its terminal button, and goes by itself after the slow time.
 *
 * A frame is never shown outside the page: the notification carries no
 * `alert`, so neither the browser nor an embedder is handed it.
 */

import { translate } from '@softov/scena';
import type { Disposable } from '@softov/scena/types';
import { isLastFrame, metaText, onProgress, type ProgressFrame } from '../../bridges/progress.js';
import { EMOJIcon } from '../../resources/emojis.js';
import { tryNotify } from './context.js';
import { DISMISS_SLOW_MS, type NotificationAction, type NotificationInput } from './types.js';

/** The `_meta` key that names a frame's title. */
export const TITLE_META = 'x-ahpd.title';
/** The `_meta` key that names the terminal a frame's work runs in. */
export const TERMINAL_META = 'x-ahpd.terminal';

/** The id of a token's notification, one for each host and token. */
export const progressId = (host: string, token: string): string => `progress:${host}\u{0000}${token}`;

/** The button that opens a terminal of host `host`, which leaves the notification up. */
export const openTerminalAction = (host: string, uri: string): NotificationAction => ({
  label: translate('shell/notify/progress/openTerminal'),
  command: 'ahp.openTerminal',
  args: { host, uri },
  dismisses: false,
});

/**
 * What a frame's message says, fit for a toast: a host may send the raw output
 * of a terminal, with its colour codes and braille spinner frames, and only the
 * last readable line of it is words. Empty when none is.
 */
export function readableMessage(message: string | undefined): string | undefined {
  if (message === undefined) return undefined;
  const lines = message
    // eslint-disable-next-line no-control-regex
    .replace(/\u{1B}\[[0-9;?]*[A-Za-z]/gu, '')
    .replace(/[\u{2800}-\u{28FF}]/gu, '')
    .split(/[\r\n]+/u)
    .map((line) => line.trim())
    .filter((line) => line !== '');
  const last = lines[lines.length - 1];
  return last === undefined ? undefined : last.length > 120 ? `${last.slice(0, 119)}\u{2026}` : last;
}

/** The notification one frame draws, with its id. */
export function progressNotice(host: string, frame: ProgressFrame): NotificationInput & { id: string } {
  const last = isLastFrame(frame);
  const terminal = metaText(frame, TERMINAL_META);
  const message = readableMessage(frame.message);
  const title = metaText(frame, TITLE_META) ?? message ?? translate('shell/notify/progress/working');
  return {
    id: progressId(host, frame.progressToken),
    type: 'progress',
    tone: 'info',
    icon: last ? EMOJIcon.terminal : EMOJIcon.waiting,
    title,
    // The first frame's message is its title, which is said once.
    ...(message === undefined || message === title ? {} : { description: message }),
    ...(terminal === undefined ? {} : { actions: [openTerminalAction(host, terminal)] }),
    dismissAuto: last,
    ...(last ? { dismissTime: DISMISS_SLOW_MS } : {}),
  };
}

/** The tokens whose notification is up, so a next frame updates it rather than raising another. */
const shown = new Set<string>();

/**
 * Draw one frame: the token's first publishes its notification, a next one
 * updates it, and one whose notification a person closed draws nothing.
 */
export function drawProgress(host: string, frame: ProgressFrame): void {
  const { id, ...notice } = progressNotice(host, frame);
  tryNotify((notifications) => {
    if (!shown.has(id)) {
      notifications.publish({ id, ...notice });
      shown.add(id);
    } else {
      notifications.update(id, notice);
    }
  });
  if (isLastFrame(frame)) shown.delete(id);
}

/**
 * Say how the work of a token ended, from the answer of the request that
 * started it, on its notification while it is up: done, or failed with what
 * the work wrote folded under it.
 */
export function settleProgress(host: string, token: string, ok: boolean, output?: string): void {
  const id = progressId(host, token);
  tryNotify((notifications) => {
    if (!notifications.list().some((entry) => entry.id === id)) return;
    notifications.update(id, {
      tone: ok ? 'success' : 'danger',
      icon: ok ? EMOJIcon.check : EMOJIcon.warning,
      ...(ok || output === undefined || output === '' ? {} : { detail: output }),
    });
  });
}

/** Draw every host's progress while the page lives. */
export function registerProgress(): Disposable {
  const stop = onProgress(drawProgress);
  return { dispose: () => { stop(); shown.clear(); } };
}
