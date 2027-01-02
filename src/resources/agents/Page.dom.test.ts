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

// The page reads a channel from the store, as the host's frames write it; nothing is followed.
vi.mock('../../bridges/channel.js', async () => {
  const { channelPath } = await import('../../bridges/data.js');
  return {
    useChannel: (host: string, uri: string | undefined) => ({ state: useStore(channelPath(host, uri ?? '')) ?? undefined, error: null }),
  };
});

const { ahpPaths, channelPath } = await import('../../bridges/data.js');
const { NO_OFFERS } = await import('../../bridges/offers.js');
const { default: AgentPage } = await import('./Page.js');

const HOST = 'h';
const AGENTS = 'x-ahpd-agents://';
const op = (id: string, more: Partial<Operation> = {}): Operation => ({ id, kind: 'host', label: id, scopes: ['agent'], grant: 'config:change', status: 'idle', ...more });
/** The agents channel's operations, as the matching ahpd lists them. */
const OPERATIONS: Operation[] = [
  op('check', { label: 'Check' }),
  op('signin', { label: 'Sign in', confirmation: "Sign this agent's program in on this host?" }),
  op('logout', { label: 'Sign out', confirmation: "Sign this agent's program out on this host?" }),
  op('verify', { label: 'Open verification page' }),
  op('remove', { label: 'Remove', confirmation: 'Remove this agent?' }),
];
const info = (models: number): AgentInfo => ({
  provider: 'agy',
  displayName: 'Antigravity',
  description: '',
  models: Array.from({ length: models }, (_, at) => ({ id: `m${String(at)}`, provider: 'agy', name: `Model ${String(at)}` })),
} as unknown as AgentInfo);
const row = (more: Partial<AgentRow>): AgentRow => ({
  id: 'agy', engine: 'acp', owner: 'host', name: 'Antigravity', config: {}, state: 'ready', operations: ['check', 'signin', 'remove'], ...more,
});

let scena: Scena;
let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

/** Write the agents channel's one row, as a `x-ahpd-agents/changed` frame does. */
const writeRow = async (record: AgentRow): Promise<void> => {
  await act(async () => scena.store.set(channelPath(HOST, AGENTS), { records: [{ id: record.id, record }], operations: OPERATIONS } satisfies OperationsState<AgentRow>));
};
/** Write the host's agents, as `publishHost` does on `root/agentsChanged`. */
const writeAgents = async (agents: AgentInfo[]): Promise<void> => {
  await act(async () => scena.store.set(ahpPaths(HOST).agents, agents));
};
/** A button's words, without its icon, which is hidden from a reader. */
const wordsOf = (button: Element): string => [...button.childNodes].filter((node) => !(node instanceof Element && node.getAttribute('aria-hidden') === 'true')).map((node) => node.textContent ?? '').join('');
const buttons = (): string[] => [...container.querySelectorAll('button')].map(wordsOf);
const tab = (): string | undefined => buttons().find((one) => one.startsWith('Models'));

beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  scena = createScena();
  scena.store.set(ahpPaths(HOST).offers, { ...NO_OFFERS, channels: ['x-ahpd-agents'] });
  container = document.createElement('div');
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
});

const render = async (): Promise<void> => {
  await act(async () => root.render(createElement(ScenaProvider, { scena, children: createElement(AgentPage, { host: HOST, provider: 'agy' }) })));
};

describe('the agent page', () => {
  it('shows Sign in alone while the sign-in is required, and the models a login reads with no reload', async () => {
    scena.store.set(ahpPaths(HOST).agents, [info(0)]);
    await writeRow(row({ signIn: 'required' }));
    await render();
    expect(buttons()).toContain('Sign in');
    expect(buttons()).not.toContain('Open verification page');
    expect(tab()).toBe('Models 0');

    // The login ends well: the host reads the agent again and says so on the root, then on the row.
    await writeAgents([info(3)]);
    expect(tab()).toBe('Models 3');
    await writeRow(row({ signIn: 'ready' }));
    expect(buttons()).not.toContain('Sign in');
    expect(buttons()).not.toContain('Open verification page');
  });

  it('shows Open verification page alone while the account waits, and its alert until the row drops it', async () => {
    scena.store.set(ahpPaths(HOST).agents, [info(2)]);
    await writeRow(row({ signIn: 'verify', operations: ['check', 'signin', 'verify', 'remove'], alerts: [{ level: 'warning', text: 'Verify your account to continue.', ref: 'verify' }] }));
    await render();
    expect(buttons().filter((one) => one === 'Open verification page')).toHaveLength(1);
    expect(buttons()).not.toContain('Sign in');
    expect(container.textContent).toContain('Verify your account to continue.');

    await writeRow(row({ signIn: 'ready' }));
    expect(buttons()).not.toContain('Open verification page');
    expect(container.textContent).not.toContain('Verify your account to continue.');
  });

  it('shows the new state and the agent the root lists once it is served', async () => {
    await writeRow(row({ state: 'unavailable', signIn: 'required' }));
    await render();
    expect(container.textContent).toContain('Unavailable');
    expect(tab()).toBeUndefined();

    await writeRow(row({ state: 'ready', signIn: 'ready' }));
    await writeAgents([info(4)]);
    expect(container.textContent).not.toContain('Unavailable');
    expect(tab()).toBe('Models 4');
  });

  it("keeps today's buttons for a host that sends no signIn", async () => {
    scena.store.set(ahpPaths(HOST).agents, [info(1)]);
    await writeRow(row({ operations: ['check', 'signin', 'verify', 'remove'] }));
    await render();
    expect(buttons()).toContain('Sign in');
    expect(buttons()).toContain('Open verification page');
  });

  it("opens the row's menu from the head, with the secondary items once and no button they replace", async () => {
    scena.store.set(ahpPaths(HOST).agents, [info(1)]);
    await writeRow(row({ signIn: 'ready', operations: ['check', 'signin', 'logout', 'remove'] }));
    await render();
    // Check moved from the head into the menu, so it is drawn once.
    expect(buttons()).not.toContain('Check');
    const more = [...container.querySelectorAll('button')].find((one) => (one.textContent ?? '') === '⋯');
    expect(more).toBeDefined();
    await act(async () => more!.click());
    const items = [...document.querySelectorAll('.oo-action-list__title')].map((one) => one.textContent ?? '');
    expect(items).toEqual(['Sign in again', 'Sign out', 'Check']);
    expect(items).not.toContain('Sign in');
    expect(items).not.toContain('Remove');
  });

  it('shows no Sign out when the row does not offer logout', async () => {
    scena.store.set(ahpPaths(HOST).agents, [info(1)]);
    await writeRow(row({ signIn: 'ready', operations: ['check', 'signin', 'remove'] }));
    await render();
    const more = [...container.querySelectorAll('button')].find((one) => (one.textContent ?? '') === '⋯');
    await act(async () => more!.click());
    const items = [...document.querySelectorAll('.oo-action-list__title')].map((one) => one.textContent ?? '');
    expect(items).not.toContain('Sign out');
  });
});
