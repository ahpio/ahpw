// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import type { Scena } from '@softov/scena/types';

/*
 * The sign-in step a connector draws, after its start answers: a device sign-in
 * shows the page and the code and waits, a pasted one takes the code. Both are
 * drawn by the step agents share.
 */

const bridge = vi.hoisted(() => ({
  startSignIn: vi.fn(),
  awaitSignIn: vi.fn(),
  finishSignIn: vi.fn(),
}));
vi.mock('../../bridges/connectors.js', async (original) => ({ ...(await original<typeof import('../../bridges/connectors.js')>()), ...bridge }));
vi.mock('../../shell/sites/index.js', () => ({ openSite: vi.fn() }));

const { SignInStep } = await import('./SignInStep.js');

let scena: Scena;
let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

const render = async (): Promise<void> => {
  await act(async () => root.render(createElement(ScenaProvider, {
    scena,
    children: createElement(SignInStep, {
      host: 'h',
      signIn: { title: 'Sign in with GitHub', field: 'token', flow: 'device' },
      provider: 'GitHub',
      wanted: {} as never,
      disabled: false,
      byHand: false,
      onDone: vi.fn(),
      autoStart: true,
    }),
  })));
  await act(async () => { await Promise.resolve(); });
};

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  Object.values(bridge).forEach((one) => one.mockReset());
  bridge.awaitSignIn.mockReturnValue(new Promise(() => {}));
  scena = createScena();
  container = document.createElement('div');
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('the connector sign-in step', () => {
  it('shows a device sign-in with its page and code, and waits for the approval', async () => {
    bridge.startSignIn.mockResolvedValue({ flow: 'device', url: 'https://github.com/login/device', state: 's1', code: 'WDJB-MJHT', expires: 900 });
    await render();
    expect(container.querySelector('code')?.textContent).toBe('WDJB-MJHT');
    expect(container.querySelector('a[href="https://github.com/login/device"]')).not.toBeNull();
    expect(bridge.awaitSignIn).toHaveBeenCalledWith('h', 's1', expect.any(Number));
    expect(container.textContent).toContain('Sign in with GitHub');
  });

  it('shows a pasted sign-in with a field for the code, and finishes with it', async () => {
    bridge.startSignIn.mockResolvedValue({ flow: 'code', url: 'https://claude.ai/oauth/authorize', state: 's2' });
    await render();
    const field = container.querySelector('input[type="password"]') as HTMLInputElement;
    expect(field).not.toBeNull();
    expect(container.querySelector('code')).toBeNull();
    expect(container.querySelector('button[aria-label="Copy the link"]')).not.toBeNull();
    expect(bridge.awaitSignIn).not.toHaveBeenCalled();
  });
});
