// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import type { Scena } from '@softov/scena/types';

const { request } = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock('../../bridges/data.js', async (original) => ({
  ...(await original<typeof import('../../bridges/data.js')>()),
  hostBridge: () => ({ request }),
}));

import OperationDialog from './Dialog.js';
import { OPERATION_DIALOG } from './run.js';

const INPUT = {
  type: 'object',
  properties: {
    document: { type: 'object', title: 'Document' },
    name: { type: 'string', title: 'Name', readOnly: true },
    listCount: { type: 'number', title: 'Lists', readOnly: true },
  },
  required: ['document'],
};
const operation = (id: string): unknown => ({ id, kind: 'definition', label: id, scopes: ['list'], grant: '', status: 'idle', input: INPUT });

let root: Root | undefined;
let scena: Scena;
beforeEach(() => {
  request.mockReset();
  request.mockResolvedValue({});
  scena = createScena();
});
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

async function open(dialog: Record<string, unknown>): Promise<void> {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  scena.store.set(OPERATION_DIALOG, dialog);
  const container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root!.render(createElement(ScenaProvider, { scena, children: createElement(OperationDialog) }));
    await new Promise((done) => setTimeout(done, 50));
  });
}

const text = (): string => document.body.textContent ?? '';
const send = async (label: string): Promise<void> => {
  const button = [...document.querySelectorAll('button')].find((one) => one.textContent === label)!;
  await act(async () => { button.click(); });
};

describe('an operation form with read-only properties', () => {
  it('draws none of them on a create, and sends none', async () => {
    await open({ host: 'h', channel: 'x-ahpd-collections://', operation: operation('definition/create') });
    expect(text()).toContain('Document');
    expect(text()).not.toContain('Name');
    expect(text()).not.toContain('Lists');
    expect(text()).not.toContain('Saved values');
    const area = document.querySelector('textarea') as HTMLTextAreaElement;
    const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
    await act(async () => { set.call(area, '{"name":"todos"}'); area.dispatchEvent(new Event('input', { bubbles: true })); });
    await send('definition/create');
    expect(request).toHaveBeenCalledOnce();
    expect((request.mock.calls[0]![1] as { input: unknown }).input).toEqual({ document: { name: 'todos' } });
  });

  it('draws those that hold a value apart on an update, and sends none', async () => {
    await open({
      host: 'h', channel: 'x-ahpd-collections://', target: 'todos', operation: operation('definition/update'),
      held: { name: 'todos', listCount: 2, document: { name: 'todos' } },
    });
    expect(text()).toContain('Saved values');
    expect(text()).toContain('todos');
    expect(text()).toContain('x-ahpd-collections://todos'.replace('x-ahpd-', ''));
    expect(text()).not.toContain('do not follow');
    expect(text()).toContain('Lists');
    expect(document.querySelectorAll('input')).toHaveLength(0);
    await send('definition/update');
    expect((request.mock.calls[0]![1] as { input: unknown }).input).toEqual({ document: { name: 'todos' } });
  });

  it('draws no saved values on an update that holds none', async () => {
    await open({ host: 'h', channel: 'x-ahpd-collections://', target: 'todos', operation: operation('definition/update'), held: { document: {} } });
    expect(text()).not.toContain('Saved values');
  });
});

describe('an operation form with its own parameters', () => {
  const recover = {
    id: 'idea/recover', kind: 'idea', label: 'Recover', scopes: ['idea'], grant: '', status: 'idle',
    input: { 'x-prefill': false, type: 'object', required: ['status'], properties: { status: { type: 'string', title: 'Back to', enum: ['parked', 'exploring'], default: 'exploring' } } },
  };

  it('starts from its defaults, not from a row field of the same name', async () => {
    await open({ host: 'h', channel: 'x-ahpd-col-ideas://', target: 'a', operation: recover, held: { status: 'dropped' } });
    await send('Recover');
    expect((request.mock.calls[0]![1] as { input: unknown }).input).toEqual({ status: 'exploring' });
  });

  it('is drawn before the host answers', async () => {
    request.mockReturnValue(new Promise(() => undefined));
    await open({ host: 'h', channel: 'x-ahpd-col-ideas://', target: 'a', operation: recover, held: {} });
    expect(text()).toContain('Back to');
  });
});

describe('a maximized form', () => {
  it('marks the dialog so the editor can take the room', async () => {
    await open({ host: 'h', channel: 'x-ahpd-collections://', operation: operation('definition/create') });
    expect(document.querySelector('.oo-modal--maximized')).toBeNull();
    const maximize = document.querySelector('button[aria-label="Maximize"]') as HTMLButtonElement;
    await act(async () => { maximize.click(); });
    expect(document.querySelector('.oo-modal--maximized > .oo-col')).not.toBeNull();
  });
});
