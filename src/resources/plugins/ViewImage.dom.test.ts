// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import ViewImage from './ViewImage.js';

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
});

const draw = async (props: Record<string, unknown>): Promise<void> => {
  await act(async () => root.render(createElement(ScenaProvider, { scena: createScena(), children: createElement(ViewImage, props) })));
};

describe('a view\'s Image', () => {
  it('draws the picture at its URL, at its variant, with its label as its text', async () => {
    await draw({ url: 'https://cdn.example/me.jpg', variant: 'avatar', label: 'me' });
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe('https://cdn.example/me.jpg');
    expect(img?.getAttribute('alt')).toBe('me');
    expect(img?.dataset['variant']).toBe('avatar');
  });

  it('says there is no picture when its URL is missing', async () => {
    await draw({ variant: 'avatar' });
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toBe('No picture');
  });

  it('does not draw a URL ahpd would refuse, and shows it as it came', async () => {
    await draw({ url: 'javascript:alert(1)' });
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('javascript:alert(1)');
  });

  it('says so with its URL when the picture does not load', async () => {
    await draw({ url: 'https://cdn.example/gone.jpg' });
    await act(async () => container.querySelector('img')?.dispatchEvent(new Event('error')));
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('https://cdn.example/gone.jpg');
  });
});
