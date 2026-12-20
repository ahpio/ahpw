// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import { initNotifications, resetNotifications } from './context.js';
import { TOAST_CORNER } from './settings.js';
import { failureText, Toaster } from './Toaster.js';

afterEach(() => {
  resetNotifications();
  document.body.innerHTML = '';
});

async function draw() {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const scena = createScena();
  const notifications = initNotifications(scena.store);
  scena.commands.register({ id: 'x.retry', title: 'Retry', run: () => {} });
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(createElement(ScenaProvider, { scena, children: createElement(Toaster) })));
  return { scena, notifications, host, root };
}
const click = async (el: Element) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });

describe('a toast', () => {
  it('hides on a click, but not on one of its buttons, nor on a click that ends a selection', async () => {
    const { notifications, host } = await draw();
    await act(async () => { notifications.publish({ type: 'default', tone: 'warning', title: 'Lost connection', description: 'websocket failed to open', dismissAuto: false, actions: [{ label: 'Retry now', command: 'x.retry', dismisses: false }] }); });
    const body = () => host.querySelector('.web-toast__body');
    await click([...host.querySelectorAll('.web-toast button')].find((one) => one.textContent === 'Retry now')!);
    expect(body()).not.toBeNull();
    const range = document.createRange();
    range.selectNodeContents(body()!);
    window.getSelection()!.addRange(range);
    await click(body()!);
    expect(body()).not.toBeNull();
    window.getSelection()!.removeAllRanges();
    await click(body()!);
    expect(notifications.list()).toHaveLength(0);
  });

  it('offers to copy a failure whole, details folded or not, and nothing else', async () => {
    const { notifications, host } = await draw();
    await act(async () => {
      notifications.publish({ type: 'default', tone: 'danger', title: 'Could not send attachment', description: 'not a participant', detail: 'RpcError: -32603', dismissAuto: false });
      notifications.publish({ type: 'default', tone: 'info', title: 'Saved', dismissAuto: false });
    });
    const copies = [...host.querySelectorAll('.web-toast')].map((toast) => toast.querySelector('button[aria-label="Copy the error"]') !== null);
    expect(copies.sort()).toEqual([false, true]);
    expect(failureText({ title: 'Could not send attachment', description: 'not a participant', detail: 'RpcError: -32603' })).toBe('Could not send attachment\n\nnot a participant\n\nRpcError: -32603');
    expect(failureText({ title: 'Lost' })).toBe('Lost');
  });

  it("stacks in the person's corner, the newest nearest it", async () => {
    const { scena, notifications, host } = await draw();
    await act(async () => {
      notifications.publish({ type: 'default', tone: 'info', title: 'one', dismissAuto: false });
      notifications.publish({ type: 'default', tone: 'info', title: 'two', dismissAuto: false });
    });
    const titles = () => [...host.querySelectorAll('.web-toast__title')].map((one) => one.textContent);
    expect(host.querySelector('.web-toasts')?.getAttribute('data-corner')).toBe('bottom-right');
    expect(titles()).toEqual(['one', 'two']);
    await act(async () => TOAST_CORNER.set(scena.store, 'top-right'));
    expect(host.querySelector('.web-toasts')?.getAttribute('data-corner')).toBe('top-right');
    expect(titles()).toEqual(['two', 'one']);
  });
});
