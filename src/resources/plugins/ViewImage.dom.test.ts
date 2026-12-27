// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import ViewImage from './ViewImage.js';

/** What the host answers a `resourceRead` with, and the hosts and URIs it was asked for. */
const readBase64 = vi.fn<(uri: string) => Promise<{ data: string; encoding: string; contentType?: string }>>();
const asked: string[] = [];
vi.mock('../../bridges/data.js', () => ({ hostBridge: (host: string) => ({ readBase64: (uri: string) => { asked.push(`${host} ${uri}`); return readBase64(uri); } }) }));

/** The Instagram connector's picture, as ahpd names it. */
const PICTURE = 'instagram-picture://work%3Aacct/3f2a.jpg';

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
  readBase64.mockReset();
  asked.length = 0;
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

  it('reads a resource URI through the host it came from, and draws it from a blob', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:picture');
    URL.revokeObjectURL = vi.fn();
    readBase64.mockResolvedValue({ data: btoa('jpeg bytes'), encoding: 'base64', contentType: 'image/jpeg' });
    await draw({ url: PICTURE, variant: 'avatar', label: 'me', host: 'local' });
    expect(asked).toEqual([`local ${PICTURE}`]);
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe('blob:picture');
    expect(img?.getAttribute('alt')).toBe('me');
    expect(img?.dataset['variant']).toBe('avatar');
    await act(async () => root.unmount());
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:picture');
    root = createRoot(container);
  });

  it('holds the picture\'s place while it reads', async () => {
    readBase64.mockReturnValue(new Promise(() => {}));
    await draw({ url: PICTURE, variant: 'avatar', label: 'me', host: 'local' });
    expect(container.querySelector('img')).toBeNull();
    const place = container.querySelector('[aria-busy="true"]');
    expect(place?.getAttribute('aria-label')).toBe('me');
    expect((place as HTMLElement | null)?.dataset['variant']).toBe('avatar');
  });

  it('does not draw a resource the host says is an SVG', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:picture');
    readBase64.mockResolvedValue({ data: btoa('<svg/>'), encoding: 'base64', contentType: 'image/svg+xml' });
    await draw({ url: PICTURE, host: 'local' });
    expect(container.querySelector('img')).toBeNull();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(container.textContent).toBe(`A picture that can't be drawn here: ${PICTURE}`);
  });

  it('says so with its URI when the host does not read it', async () => {
    readBase64.mockRejectedValue(new Error('not found'));
    await draw({ url: PICTURE, host: 'local' });
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toBe(`The picture didn't load: ${PICTURE}`);
  });

  it('does not read a resource URI with no host to read it from', async () => {
    await draw({ url: PICTURE });
    expect(asked).toEqual([]);
    expect(container.textContent).toContain(PICTURE);
  });
});
