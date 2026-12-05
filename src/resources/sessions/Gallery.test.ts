// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import { Gallery } from './Gallery.js';

const picture = (n: number) => ({ key: `t:${n}`, label: `p${n}.png`, contentType: 'image/png', data: 'AAAA' });
const pictures = [picture(1), picture(2), picture(3)];

let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

function open(at = 0) {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const onClose = vi.fn();
  const host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(createElement(ScenaProvider, { scena: createScena(), children: createElement(Gallery, { pictures, at, onClose }) })));
  const count = () => document.querySelector('.web-gallery__count')?.textContent;
  const name = () => document.querySelector('.web-gallery__name')?.textContent;
  const key = (value: string) => act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true })); });
  const click = (el: Element | null | undefined) => act(() => { (el as HTMLElement).click(); });
  return { onClose, count, name, key, click };
}

describe('the gallery', () => {
  it('opens at the picture clicked, and moves with the arrows and the keys, round the ends', () => {
    const { count, name, key, click } = open(1);
    expect(count()).toBe('2 / 3');
    expect(name()).toBe('p2.png');
    key('ArrowRight');
    expect(count()).toBe('3 / 3');
    key('ArrowRight');
    expect(count()).toBe('1 / 3');
    click(document.querySelector('.web-gallery__arrow[data-side="previous"]'));
    expect(count()).toBe('3 / 3');
  });

  it('shows the picture picked in the strip', () => {
    const { count, click } = open(0);
    click(document.querySelectorAll('.web-gallery__thumb')[1]);
    expect(count()).toBe('2 / 3');
    expect(document.querySelectorAll('.web-gallery__thumb')[1]!.getAttribute('data-current')).toBe('true');
  });

  it('closes with Escape', () => {
    const { onClose, key } = open(0);
    key('Escape');
    expect(onClose).toHaveBeenCalled();
  });

  it('warns of a picture the browser cannot draw', () => {
    open(0);
    act(() => { document.querySelector('.web-gallery__body img')!.dispatchEvent(new Event('error')); });
    expect(document.querySelector('.web-gallery__warning')?.textContent).toContain('cannot show p1.png');
  });

  it('opens the picture menu on a right click', () => {
    open(0);
    act(() => { document.querySelector('.web-gallery__body')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 10, clientY: 10 })); });
    expect(document.body.textContent).toContain('Copy image');
  });
});
