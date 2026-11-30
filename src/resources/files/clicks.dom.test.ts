// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import type { Scena } from '@softov/scena/types';
import { CONFIRM_REQUEST, initConfirm, resetConfirm, settle } from '../../shell/notify/confirm.js';
import { initSites, resetSites, trustSite } from '../../shell/sites/trusted.js';
import { guardLinks } from '../../shell/sites/guard.js';
import { linkClicks } from './clicks.js';

let scena: Scena;
let root: Root;
let box: HTMLElement;
let opened: ReturnType<typeof vi.fn<(...args: unknown[]) => void>>;
let asks: number;

/** Lets the answer reach the code that waited for it. */
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** Draws rendered markdown with one link, as a chat part does, and answers the link. */
async function drawLink(href: string): Promise<HTMLAnchorElement> {
  await act(async () => {
    root.render(createElement('div', { onClick: linkClicks(scena, 'host', null) }, createElement('a', { href, target: '_blank', rel: 'noreferrer noopener' }, href)));
  });
  return box.querySelector('a') as HTMLAnchorElement;
}

const click = (anchor: HTMLAnchorElement): void => {
  anchor.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
};

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  scena = createScena();
  initConfirm(scena.store, 'modal');
  initSites(scena.store);
  asks = 0;
  scena.store.subscribe(CONFIRM_REQUEST, (request) => { if (request) asks += 1; });
  opened = vi.fn<(...args: unknown[]) => void>();
  vi.spyOn(window, 'open').mockImplementation(((...args: unknown[]) => { opened(...args); return null; }) as typeof window.open);
  box = document.createElement('div');
  document.body.append(box);
  root = createRoot(box);
});

afterEach(() => {
  act(() => { root.unmount(); });
  box.remove();
  resetConfirm();
  resetSites();
  vi.restoreAllMocks();
});

describe('a web link in rendered markdown', () => {
  it('asks once with the link guard on, and opens only on Open', async () => {
    const guard = guardLinks(document);
    click(await drawLink('https://example.com/a'));
    await settled();
    expect(asks).toBe(1);
    expect(opened).not.toHaveBeenCalled();
    settle('open');
    await settled();
    expect(opened).toHaveBeenCalledOnce();
    guard.dispose();
  });

  it('opens nothing on No, with the link guard on', async () => {
    const guard = guardLinks(document);
    click(await drawLink('https://example.com/a'));
    settle('no');
    await settled();
    expect(opened).not.toHaveBeenCalled();
    guard.dispose();
  });

  it('opens a trusted site once, at once', async () => {
    const guard = guardLinks(document);
    trustSite('https://example.com');
    click(await drawLink('https://example.com/a'));
    await settled();
    expect(asks).toBe(0);
    expect(opened).toHaveBeenCalledOnce();
    guard.dispose();
  });

  it('asks without the link guard too', async () => {
    click(await drawLink('https://example.com/a'));
    await settled();
    expect(asks).toBe(1);
    expect(opened).not.toHaveBeenCalled();
    settle(null);
  });
});
