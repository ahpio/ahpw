// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import type { Notification, NotificationChannel, Notifications } from './types.js';

const gates = vi.hoisted(() => ({ canAsk: true, pushSupported: true, pushOn: false }));
vi.mock('./browser-channel.js', async (original) => ({
  ...(await original<typeof import('./browser-channel.js')>()),
  canAsk: () => gates.canAsk,
}));
vi.mock('./push.js', () => ({ pushSupported: () => gates.pushSupported, pushOn: () => gates.pushOn }));

const { WANTS_ALERTS, WANTS_PUSH, offerWish, wish } = await import('./wish.js');

const held = new Map<string, string>();
beforeEach(() => {
  held.clear();
  Object.assign(gates, { canAsk: true, pushSupported: true, pushOn: false });
  vi.stubGlobal('localStorage', { getItem: (key: string) => held.get(key) ?? null, setItem: (key: string, value: string) => { held.set(key, value); }, removeItem: (key: string) => { held.delete(key); } });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/** A window with notifications whose channel registry and publications are watched. */
function window_() {
  const scena = createScena();
  const channels: NotificationChannel[] = [];
  const published: Notification[] = [];
  const notifications = {
    channels: { register: (channel: NotificationChannel) => { channels.push(channel); return { dispose: () => undefined }; } },
    publish: (one: Notification) => { published.push(one); return { dispose: () => undefined }; },
  } as unknown as Notifications;
  const held = offerWish(scena, notifications);
  return { scena, channel: channels[0]!, published, held };
}

/** A notification an alert channel shows, to wake the offer. */
const alert: Notification = { type: 'attention', title: 'A session wants you', alert: { title: 'A session wants you' } } as Notification;

describe('the wish a person made in the wizard', () => {
  it('is nothing until one is wanted', () => {
    const { scena } = window_();
    expect(wish(scena)).toBeUndefined();
  });

  it('is push before alerts, since granting push grants alerts on the way', () => {
    const { scena } = window_();
    WANTS_ALERTS.set(scena.store, 'yes');
    WANTS_PUSH.set(scena.store, 'yes');
    expect(wish(scena)).toBe('push');
  });

  it('is alerts where push is not on offer', () => {
    const { scena } = window_();
    gates.pushSupported = false;
    WANTS_ALERTS.set(scena.store, 'yes');
    WANTS_PUSH.set(scena.store, 'yes');
    expect(wish(scena)).toBe('alerts');
  });

  it('is nothing once the browser has answered, either way', () => {
    const { scena } = window_();
    WANTS_ALERTS.set(scena.store, 'yes');
    gates.canAsk = false;
    gates.pushSupported = false;
    expect(wish(scena)).toBeUndefined();
  });
});

describe('the offer to allow it', () => {
  it('waits for a notification worth an alert, and holds nothing back when there is no wish', () => {
    const { channel } = window_();
    expect(channel.handles?.(alert)).toBe(true);
    expect(channel.handles?.({ type: 'attention', title: alert.title } as Notification)).toBe(false);
    expect(channel.available?.()).toBe(false);
  });

  it('asks once, with a button that runs the command the wish needs', () => {
    const { scena, channel, published } = window_();
    WANTS_ALERTS.set(scena.store, 'yes');
    expect(channel.available?.()).toBe(true);
    channel.present?.(alert);
    expect(published).toHaveLength(1);
    expect(published[0]?.actions?.[0]?.command).toBe('notifications.enableAlerts');
    expect(published[0]?.dismissAuto).toBe(false);
    expect(channel.available?.()).toBe(false);
    channel.present?.(alert);
    expect(published).toHaveLength(1);
  });

  it('runs the push command where push is the wish', () => {
    const { scena, channel, published } = window_();
    WANTS_PUSH.set(scena.store, 'yes');
    channel.present?.(alert);
    expect(published[0]?.actions?.[0]?.command).toBe('notifications.enablePush');
  });
});
