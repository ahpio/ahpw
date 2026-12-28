// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import { AhpErrorCodes } from '@microsoft/agent-host-protocol';
import { RpcError } from '@microsoft/agent-host-protocol/client';

const request = vi.fn<(method: string, params: unknown) => Promise<unknown>>();
vi.mock('../../bridges/data.js', async (original) => ({ ...await original<typeof import('../../bridges/data.js')>(), hostBridge: () => ({ request: (method: string, params: unknown) => request(method, params) }) }));

const { default: ApprovalsExplorer } = await import('./Explorer.js');
const { default: ApprovalsStatus } = await import('./Status.js');
const { APPROVALS_COUNT, APPROVALS_STATE } = await import('./approvals.js');
type ApprovalsState = import('./approvals.js').ApprovalsState;
type Scena = ReturnType<typeof createScena>;

const flow = {
  id: 'approval:1',
  kind: 'tool' as const,
  source: 'plugin' as const,
  plugin: 'flow',
  tool: 'send_message',
  connector: 'wpb',
  connectorLabel: '+55 67 99999-6777 · Shop',
  input: '{"connector":"wpb","token":"$secret:wpb"}',
  options: [{ id: 'allow', label: 'Allow', kind: 'approve' as const }, { id: 'deny', label: 'Deny', kind: 'deny' as const }],
  since: '2026-12-28T10:05:00.000Z',
};
const { plugin: _plugin, connectorLabel: _label, input: _input, ...rest } = flow;
const scheduled = { ...rest, id: 'approval:2', source: 'scheduled' as const, automation: 'ahp-automation://nightly', connector: 'insta' };

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  request.mockReset();
});

const draw = async (component: () => unknown, state?: ApprovalsState): Promise<Scena> => {
  const scena = createScena();
  if (state !== undefined) scena.store.set(APPROVALS_STATE, state);
  await act(async () => root.render(createElement(ScenaProvider, { scena, children: createElement(component as never) })));
  return scena;
};
const button = (label: string): HTMLButtonElement => [...container.querySelectorAll('button')].find((one) => one.textContent === label)!;

describe('the approvals view', () => {
  it('says nothing waits when the list is empty', async () => {
    await draw(ApprovalsExplorer, { hosts: { daemon: { items: [], reading: false, error: null } } });
    expect(container.textContent).toContain('Nothing waits for you.');
    expect(container.querySelector('ul')).toBeNull();
  });

  it('shows each item\'s tool, connector, source, time and input as the host sent it, with its options', async () => {
    await draw(ApprovalsExplorer, { hosts: { daemon: { items: [flow, scheduled], reading: false, error: null } } });
    const cards = [...container.querySelectorAll('article')];
    expect(cards).toHaveLength(2);
    expect(cards[0]?.querySelector('h3')?.textContent).toBe('send_message+55 67 99999-6777 · Shop');
    expect(cards[0]?.textContent).toContain('Plugin');
    expect(cards[0]?.textContent).toContain('flow');
    expect(cards[0]?.querySelector('time')?.getAttribute('datetime')).toBe(flow.since);
    expect(cards[0]?.querySelector('pre')?.textContent).toBe('{"connector":"wpb","token":"$secret:wpb"}');
    expect([...cards[0]!.querySelectorAll('[role="group"] button')].map((one) => one.textContent)).toEqual(['Allow', 'Deny']);
    // No label: the connector's id.
    expect(cards[1]?.querySelector('h3')?.textContent).toBe('send_messageinsta');
    expect(cards[1]?.textContent).toContain('Automation');
    expect(cards[1]?.querySelector('pre')).toBeNull();
  });

  it('answers with the option picked', async () => {
    request.mockResolvedValue({ answered: true });
    const scena = await draw(ApprovalsExplorer, { hosts: { daemon: { items: [flow], reading: false, error: null } } });
    await act(async () => button('Deny').click());
    expect(request).toHaveBeenCalledWith('x-ahpd/approvals/answer', { id: 'approval:1', approved: false, option: 'deny' });
    expect(scena.store.get<ApprovalsState>(APPROVALS_STATE)?.hosts['daemon']?.items).toEqual([]);
  });

  it('takes off an item already answered elsewhere, with a short note', async () => {
    request.mockRejectedValue(new RpcError(AhpErrorCodes.NotFound, 'approval:1 is already answered', { settled: 'answered' }));
    await draw(ApprovalsExplorer, { hosts: { daemon: { items: [flow], reading: false, error: null } } });
    await act(async () => button('Allow').click());
    expect(container.querySelector('article')).toBeNull();
    expect(container.querySelector('[role="status"]')?.textContent).toBe('send_message was already answered.');
  });
});

describe('the footer item', () => {
  it('counts what waits, and writes no 0', async () => {
    const scena = await draw(ApprovalsStatus);
    const item = (): HTMLButtonElement => container.querySelector('button')!;
    expect(item().textContent).not.toContain('0');
    expect(item().getAttribute('aria-label')).toBe('No approvals wait for you');
    await act(async () => scena.store.set(APPROVALS_COUNT, 3));
    expect(item().textContent).toContain('3');
    expect(item().getAttribute('aria-label')).toBe('3 approvals wait for you');
  });

  it('opens the approvals view', async () => {
    const scena = await draw(ApprovalsStatus);
    const shown = vi.fn();
    scena.commands.register({ id: 'ahp.showApprovals', title: 'Show', run: shown });
    await act(async () => container.querySelector('button')!.click());
    expect(shown).toHaveBeenCalledOnce();
  });
});
