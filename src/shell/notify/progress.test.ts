import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { hearProgress, type ProgressFrame } from '../../bridges/progress.js';
import { initNotifications, resetNotifications } from './context.js';
import { progressId, progressNotice, registerProgress, settleProgress } from './progress.js';
import { DISMISS_SLOW_MS, type Notifications } from './types.js';

const TOKEN = 'x-ahpd-agents/install/mine/1';
const meta = { 'x-ahpd.title': 'Installing Mine', 'x-ahpd.terminal': 'ahp-terminal://t1', 'x-ahpd.agent': 'mine' };
const first: ProgressFrame = { progressToken: TOKEN, progress: 1, message: 'Installing Mine', _meta: meta };
const line: ProgressFrame = { progressToken: TOKEN, progress: 2, message: 'Downloading 40%', _meta: meta };
const last: ProgressFrame = { progressToken: TOKEN, progress: 3, total: 3, message: 'The install of Mine failed', _meta: meta };

let notifications: Notifications;
let stop: { dispose: () => void };

beforeEach(() => {
  vi.useFakeTimers();
  notifications = initNotifications(createScena().store);
  stop = registerProgress();
});

afterEach(() => {
  stop.dispose();
  resetNotifications();
  vi.useRealTimers();
});

describe('progressNotice', () => {
  it('is titled from _meta, and says the latest message', () => {
    expect(progressNotice('h', line)).toMatchObject({ id: progressId('h', TOKEN), title: 'Installing Mine', description: 'Downloading 40%', dismissAuto: false });
  });

  it('says a first message that is its title once', () => {
    expect(progressNotice('h', first).description).toBeUndefined();
  });

  it('is titled from the message when _meta names no title', () => {
    expect(progressNotice('h', { progressToken: 'a', progress: 1, message: 'Pulling node:22' })).toMatchObject({ title: 'Pulling node:22' });
  });

  it('offers to open the terminal a frame names, on its host, and stays up when it does', () => {
    expect(progressNotice('h', line).actions).toEqual([{ label: 'Open terminal', command: 'ahp.openTerminal', args: { host: 'h', uri: 'ahp-terminal://t1' }, dismisses: false }]);
    expect(progressNotice('h', { progressToken: 'a', progress: 1, message: 'x' }).actions).toBeUndefined();
  });

  it('is never shown outside the page', () => {
    expect(progressNotice('h', line)).not.toHaveProperty('alert');
  });
});

describe('drawProgress', () => {
  it('draws one notification for a token, updated by each frame', () => {
    hearProgress('h', first);
    hearProgress('h', line);
    expect(notifications.list()).toHaveLength(1);
    expect(notifications.list()[0]).toMatchObject({ title: 'Installing Mine', description: 'Downloading 40%', count: 1 });
  });

  it('draws two tokens, or two hosts, as two notifications', () => {
    hearProgress('h', first);
    hearProgress('h', { ...first, progressToken: 'x-ahpd-agents/login/mine/2' });
    hearProgress('g', first);
    expect(notifications.list()).toHaveLength(3);
  });

  it('ends on the last frame: the last message stays a while with its terminal, then goes', () => {
    hearProgress('h', first);
    hearProgress('h', last);
    expect(notifications.list()[0]).toMatchObject({ description: 'The install of Mine failed', dismissAuto: true, dismissTime: DISMISS_SLOW_MS });
    expect(notifications.list()[0]?.actions).toHaveLength(1);
    vi.advanceTimersByTime(DISMISS_SLOW_MS);
    expect(notifications.list()).toHaveLength(0);
  });

  it('raises nothing again for a token a person closed', () => {
    hearProgress('h', first);
    notifications.dismiss(progressId('h', TOKEN));
    hearProgress('h', line);
    expect(notifications.list()).toHaveLength(0);
  });
});

describe('settleProgress', () => {
  it('marks a failure, with what the work wrote folded under it', () => {
    hearProgress('h', first);
    hearProgress('h', last);
    settleProgress('h', TOKEN, false, 'curl: (6) Could not resolve host');
    expect(notifications.list()[0]).toMatchObject({ tone: 'danger', detail: 'curl: (6) Could not resolve host' });
  });

  it('marks a success, with no detail', () => {
    hearProgress('h', first);
    settleProgress('h', TOKEN, true, 'all fine');
    expect(notifications.list()[0]).toMatchObject({ tone: 'success' });
    expect(notifications.list()[0]?.detail).toBeUndefined();
  });

  it('raises nothing for a notification that is gone', () => {
    settleProgress('h', TOKEN, false, 'x');
    expect(notifications.list()).toHaveLength(0);
  });
});
