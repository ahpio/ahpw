// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgentInfo } from '@microsoft/agent-host-protocol';
import { createScena } from '@softov/scena/core';
import { ScenaProvider, useStore } from '@softov/scena/react';
import type { Scena } from '@softov/scena/types';
import type { AgentRow } from '../../bridges/agents.js';
import type { Operation, OperationsState } from '../../bridges/operations.js';

/*
 * An agent page whose host keeps the sign-in as a flow: the box shows the page
 * and the one-time code, a reload asks the host for its own and starts none,
 * and Sign in takes the place of Log in.
 */

const request = vi.hoisted(() => vi.fn());

vi.mock('../../bridges/channel.js', async () => {
  const { channelPath } = await import('../../bridges/data.js');
  return {
    useChannel: (host: string, uri: string | undefined) => ({ state: useStore(channelPath(host, uri ?? '')) ?? undefined, error: null }),
  };
});
vi.mock('../../bridges/data.js', async (original) => ({ ...(await original<typeof import('../../bridges/data.js')>()), hostBridge: () => ({ request }) }));

const { ahpPaths, channelPath } = await import('../../bridges/data.js');
const { NO_OFFERS } = await import('../../bridges/offers.js');
const { default: AgentPage } = await import('./Page.js');
const { noteSignInFlow } = await import('./sign-in.js');

const HOST = 'h';
const AGENTS = 'x-ahpd-agents://';
const op = (id: string, more: Partial<Operation> = {}): Operation => ({ id, kind: 'host', label: id, scopes: ['agent'], grant: 'config:change', status: 'idle', ...more });
const OPERATIONS: Operation[] = [
  op('check', { label: 'Check' }),
  op('login', { label: 'Log in', confirmation: 'Log in?' }),
  op('signin', { label: 'Sign in', confirmation: 'Sign in?' }),
  op('remove', { label: 'Remove', confirmation: 'Remove this agent?' }),
];
const info = { provider: 'codex', displayName: 'Codex', description: '', models: [] } as unknown as AgentInfo;
const row = (more: Partial<AgentRow>): AgentRow => ({
  id: 'codex', engine: 'acp', owner: 'host', name: 'Codex', config: {}, state: 'ready', operations: ['check', 'login', 'signin', 'remove'], ...more,
});
const DEVICE = { state: 's1', kind: 'wait', url: 'https://auth.openai.com/codex/device', code: 'ABCD-1234', expires: 540 };

let scena: Scena;
let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

const writeRow = async (record: AgentRow): Promise<void> => {
  await act(async () => scena.store.set(channelPath(HOST, AGENTS), { records: [{ id: record.id, record }], operations: OPERATIONS } satisfies OperationsState<AgentRow>));
};
/** A button's words, without its icon, which is hidden from a reader. */
const wordsOf = (button: Element): string => [...button.childNodes].filter((node) => !(node instanceof Element && node.getAttribute('aria-hidden') === 'true')).map((node) => node.textContent ?? '').join('');
const buttons = (): string[] => [...container.querySelectorAll('button')].map(wordsOf);
const render = async (): Promise<void> => {
  await act(async () => root.render(createElement(ScenaProvider, { scena, children: createElement(AgentPage, { host: HOST, provider: 'codex' }) })));
};

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  request.mockReset();
  request.mockReturnValue(new Promise(() => {}));
  scena = createScena();
  scena.store.set(ahpPaths(HOST).offers, { ...NO_OFFERS, channels: ['x-ahpd-agents'] });
  scena.store.set(ahpPaths(HOST).agents, [info]);
  container = document.createElement('div');
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('the agent page with a flow sign-in', () => {
  it('draws Sign in and never Log in beside it', async () => {
    await writeRow(row({ signIn: 'required' }));
    await render();
    expect(buttons()).toContain('Sign in');
    expect(buttons()).not.toContain('Log in');
  });

  it('shows the page address and the code the host kept, with a copy button each', async () => {
    await writeRow(row({ signIn: 'required', operation: { id: 'signin', status: 'running' } }));
    noteSignInFlow(scena.store, HOST, 'codex', DEVICE);
    await render();
    expect(container.textContent).toContain('ABCD-1234');
    expect(container.querySelector('a[href="https://auth.openai.com/codex/device"]')).not.toBeNull();
    expect(container.querySelector('code')?.textContent).toBe('ABCD-1234');
  });

  it('asks the host for its own sign-in after a reload, with resume, and shows it', async () => {
    request.mockImplementation((method: string, params: Record<string, unknown>) =>
      method === 'x-ahpd/agents/signin' && params.resume === true ? Promise.resolve(DEVICE) : new Promise(() => {}));
    await writeRow(row({ signIn: 'required', operation: { id: 'signin', status: 'running' } }));
    await render();
    await act(async () => { await Promise.resolve(); });
    expect(request).toHaveBeenCalledWith('x-ahpd/agents/signin', { id: 'codex', resume: true });
    expect(container.textContent).toContain('ABCD-1234');
  });

  it('starts nothing when the row shows no sign-in running', async () => {
    await writeRow(row({ signIn: 'required' }));
    await render();
    expect(request).not.toHaveBeenCalled();
  });

  it('keeps the old message when a sign-in runs that this person did not start', async () => {
    request.mockRejectedValue(new Error('No sign-in of codex that you started is waiting.'));
    await writeRow(row({ signIn: 'required', operation: { id: 'signin', status: 'running' } }));
    await render();
    await act(async () => { await Promise.resolve(); });
    expect(container.textContent).toContain('A sign-in of Codex is running.');
  });
});
