// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import type { Refusal } from '../../bridges/refusals.js';
import { refusedMessageOf } from './refused-message.js';
import { RefusedActions, RefusedMessageView } from './Refused.js';

let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

function draw(element: ReturnType<typeof createElement>): void {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(createElement(ScenaProvider, { scena: createScena(), children: element })));
}

const chat = 'ahp-chat://default/s1';
const turn: Refusal = { channel: chat, clientSeq: 3, type: 'chat/turnStarted', reason: 'There is no bot .', action: { type: 'chat/turnStarted', turnId: 't', message: { text: 'deploy it' } } };
const button = (name: string): HTMLButtonElement => [...document.querySelectorAll('button')].find((one) => one.textContent === name || one.getAttribute('aria-label') === name)!;

describe('RefusedMessageView', () => {
  it('shows the message and the host\'s reason as it said it, and offers edit, send again and dismiss', () => {
    const onEdit = vi.fn();
    const onAgain = vi.fn();
    const onDismiss = vi.fn();
    draw(createElement(RefusedMessageView, { shown: refusedMessageOf(turn)!, onEdit, onAgain, onDismiss }));
    expect(document.querySelector('.web-turn--refused .web-turn__ask')?.textContent).toBe('deploy it');
    expect(document.querySelector('.oo-alert')?.getAttribute('data-tone')).toBe('danger');
    expect(document.querySelector('.oo-alert__message')?.textContent).toContain('There is no bot .');
    act(() => button('Edit').click());
    act(() => button('Send again').click());
    act(() => button('Dismiss').click());
    expect([onEdit.mock.calls.length, onAgain.mock.calls.length, onDismiss.mock.calls.length]).toEqual([1, 1, 1]);
  });
});

describe('RefusedActions', () => {
  it('names each refused action with the host\'s reason, and dismisses the one closed', () => {
    const config: Refusal = { channel: 'ahp-session:/s1', clientSeq: 4, type: 'session/configChanged', reason: 'mode is read-only', action: { type: 'session/configChanged' } };
    const onDismiss = vi.fn();
    draw(createElement(RefusedActions, { refusals: [config], onDismiss }));
    expect(document.querySelector('.oo-alert__title')?.textContent).toContain('session/configChanged');
    expect(document.querySelector('.oo-alert__message')?.textContent).toBe('mode is read-only');
    act(() => button('Dismiss').click());
    expect(onDismiss).toHaveBeenCalledWith(config);
  });
});
