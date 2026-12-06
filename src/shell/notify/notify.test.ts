import { afterEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { NOTIFICATIONS, NOTIFICATION_HISTORY, createNotifications } from './registry.js';
import { CONFIRM_REQUEST, ask, choose, confirm, initConfirm, resetConfirm, settle } from './confirm.js';
import type { Notification } from './types.js';
import { STICKY_HIDE } from './settings.js';

afterEach(() => {
  vi.useRealTimers();
  resetConfirm();
});

describe('notifications', () => {
  it('lists newest first and dismisses after its time', () => {
    vi.useFakeTimers();
    const { store } = createScena();
    const notifications = createNotifications(store);
    notifications.publish({ type: 'default', tone: 'info', title: 'one' });
    notifications.publish({ type: 'default', tone: 'info', title: 'two', dismissTime: 5_000 });
    expect(store.get<Notification[]>(NOTIFICATIONS)?.map((one) => one.title)).toEqual(['two', 'one']);
    vi.advanceTimersByTime(2_000);
    expect(store.get<Notification[]>(NOTIFICATIONS)?.map((one) => one.title)).toEqual(['two']);
    expect(store.get<Notification[]>(NOTIFICATION_HISTORY)).toHaveLength(2);
  });

  it('counts a repeat instead of stacking it', () => {
    const { store } = createScena();
    const notifications = createNotifications(store);
    notifications.publish({ type: 'default', tone: 'danger', title: 'down', source: 'host', dismissAuto: false });
    notifications.publish({ type: 'default', tone: 'danger', title: 'down', source: 'host', dismissAuto: false });
    expect(notifications.list()).toHaveLength(1);
    expect(notifications.list()[0]?.count).toBe(2);
  });

  it('keeps one that is held until it is released', () => {
    vi.useFakeTimers();
    const { store } = createScena();
    const notifications = createNotifications(store);
    const id = notifications.publish({ type: 'default', tone: 'info', title: 'read me' });
    notifications.hold(id);
    vi.advanceTimersByTime(10_000);
    expect(notifications.list()).toHaveLength(1);
    notifications.release(id);
    vi.advanceTimersByTime(2_000);
    expect(notifications.list()).toHaveLength(0);
  });

  it("hides one that waits for somebody after the person's time, 30 seconds at first, and keeps it with 0", () => {
    vi.useFakeTimers();
    const { store } = createScena();
    const notifications = createNotifications(store);
    notifications.publish({ type: 'default', tone: 'danger', title: 'down', dismissAuto: false });
    vi.advanceTimersByTime(29_000);
    expect(notifications.list()).toHaveLength(1);
    vi.advanceTimersByTime(1_000);
    expect(notifications.list()).toHaveLength(0);
    STICKY_HIDE.set(store, '0');
    notifications.publish({ type: 'default', tone: 'danger', title: 'still down', dismissAuto: false });
    vi.advanceTimersByTime(600_000);
    expect(notifications.list()).toHaveLength(1);
  });

  it('shows a channel only what it handles', () => {
    const { store } = createScena();
    const notifications = createNotifications(store);
    const present = vi.fn();
    notifications.channels.register({ id: 'x', handles: (one) => one.type === 'attention', available: () => true, present });
    notifications.publish({ type: 'default', tone: 'info', title: 'no' });
    notifications.publish({ type: 'attention', tone: 'warning', title: 'yes' });
    expect(present).toHaveBeenCalledTimes(1);
  });
});

describe('confirm', () => {
  it('asks in the dialog and answers with the button pressed', async () => {
    const { store } = createScena();
    initConfirm(store, 'modal');
    const answer = confirm({ title: 'Delete?', confirmLabel: 'Delete', tone: 'danger' });
    expect(store.get<{ title: string }>(CONFIRM_REQUEST)?.title).toBe('Delete?');
    settle(true);
    await expect(answer).resolves.toBe(true);
    expect(store.get(CONFIRM_REQUEST)).toBeNull();
  });

  it('answers an open question with no when a new one is asked', async () => {
    const { store } = createScena();
    initConfirm(store, 'modal');
    const first = confirm({ title: 'One?' });
    const second = confirm({ title: 'Two?' });
    await expect(first).resolves.toBe(false);
    settle(true);
    await expect(second).resolves.toBe(true);
  });
});

describe('ask', () => {
  const buttons = [{ id: 'no', label: 'No' }, { id: 'open', label: 'Open', tone: 'primary' as const }];

  it('draws its buttons and its link, and answers the id pressed', async () => {
    const { store } = createScena();
    initConfirm(store, 'modal');
    const answer = ask({ title: 'Open?', link: 'https://example.com/a', buttons });
    const request = store.get<{ buttons?: unknown; link?: string }>(CONFIRM_REQUEST);
    expect(request?.buttons).toEqual(buttons);
    expect(request?.link).toBe('https://example.com/a');
    settle('open');
    await expect(answer).resolves.toBe('open');
    expect(store.get(CONFIRM_REQUEST)).toBeNull();
  });

  it('answers null when the question is closed', async () => {
    const { store } = createScena();
    initConfirm(store, 'modal');
    const answer = ask({ title: 'Open?', buttons });
    settle(null);
    await expect(answer).resolves.toBeNull();
  });

  it('asks in the page\'s dialog in the native style too', async () => {
    const { store } = createScena();
    initConfirm(store, 'native');
    const native = vi.fn(() => true);
    vi.stubGlobal('window', { confirm: native });
    const answer = ask({ title: 'Open?', buttons });
    expect(native).not.toHaveBeenCalled();
    expect(store.get<{ title: string }>(CONFIRM_REQUEST)?.title).toBe('Open?');
    settle('no');
    await expect(answer).resolves.toBe('no');
    vi.unstubAllGlobals();
  });

  it('closes an open two-button question unanswered', async () => {
    const { store } = createScena();
    initConfirm(store, 'modal');
    const first = choose({ title: 'One?' });
    const second = ask({ title: 'Two?', buttons });
    await expect(first).resolves.toBeNull();
    settle('no');
    await expect(second).resolves.toBe('no');
  });
});
