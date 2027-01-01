// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import type { Operation } from '../../bridges/operations.js';
import { DangerOperations } from './Buttons.js';
import type { OperationPlace } from './run.js';

let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

const operation = (id: string, label: string, confirmation?: string): Operation => ({
  id, label, scopes: ['record'], grant: 'x:put', status: 'idle', ...(confirmation === undefined ? {} : { confirmation }),
}) as unknown as Operation;

function draw(operations: Operation[]): void {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  const place = { host: 'h', channel: 'x-ahpd-collections://', target: { id: 'ideas' } } as unknown as OperationPlace;
  act(() => root!.render(createElement(ScenaProvider, { scena: createScena(), children: createElement(DangerOperations, { place, operations }) })));
}

it('draws every operation that asks first as a button in one danger zone', () => {
  draw([operation('remove', 'Remove', 'Remove it?'), operation('purge', 'Delete with its rows', 'Delete every row?'), operation('park', 'Park it')]);
  expect(document.querySelectorAll('.oo-danger-zone')).toHaveLength(1);
  const buttons = [...document.querySelectorAll('.oo-danger-zone button')].map((one) => one.textContent);
  expect(buttons).toEqual(['🗑︎ Remove', '🗑︎ Delete with its rows']);
});

it('draws no zone when nothing asks first', () => {
  draw([operation('park', 'Park it')]);
  expect(document.querySelector('.oo-danger-zone')).toBeNull();
});

it('puts an operation in the zone by `danger`, not by its question', () => {
  const asking = { ...operation('park', 'Park it', 'Park this idea?'), danger: false } as Operation;
  const marked = { ...operation('wipe', 'Wipe'), danger: true } as Operation;
  draw([asking, marked]);
  expect([...document.querySelectorAll('.oo-danger-zone button')].map((one) => one.textContent)).toEqual(['🗑︎ Wipe']);
});
