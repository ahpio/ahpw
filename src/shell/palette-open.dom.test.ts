// @vitest-environment jsdom
import { act, createElement, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import CommandPalette, { openPalette } from './CommandPalette.js';
import { localeList } from './commands.js';

let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

async function drawn(strict: boolean): Promise<string> {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const scena = createScena();
  vi.spyOn(scena.surfaces, 'open').mockImplementation(() => undefined as never);
  openPalette(scena, localeList());
  const host = document.createElement('div');
  document.body.appendChild(host);
  const inner = createElement(ScenaProvider, { scena, children: createElement(CommandPalette) });
  root = createRoot(host);
  await act(async () => { root!.render(strict ? createElement(StrictMode, null, inner) : inner); });
  const input = host.querySelector('input') as HTMLInputElement;
  return input.getAttribute('placeholder') ?? '';
}

it('opens a given list, not the file search', async () => {
  expect(await drawn(false)).not.toMatch(/files/i);
});

it('opens a given list in strict mode too', async () => {
  expect(await drawn(true)).not.toMatch(/files/i);
});
