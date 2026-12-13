// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { copyFromWindows, copyText } from './CopyButton.js';

/** A window as far as a copy reaches into it: its focus, its clipboard and its document. */
function fakeWindow(focused: boolean, clipboard?: { writeText: (text: string) => Promise<void> }): Window {
  return {
    closed: false,
    document: { hasFocus: () => focused },
    navigator: clipboard === undefined ? {} : { clipboard },
  } as unknown as Window;
}

let forget: { dispose(): void } | undefined;

afterEach(() => {
  forget?.dispose();
  forget = undefined;
  vi.restoreAllMocks();
});

test('a copy in a second window that has focus goes through its clipboard, not the page', async () => {
  const there = vi.fn(async () => {});
  const page = vi.fn(async () => { throw new Error('Document is not focused'); });
  Object.defineProperty(window.navigator, 'clipboard', { value: { writeText: page }, configurable: true });
  forget = copyFromWindows(() => [fakeWindow(true, { writeText: there })]);
  expect(await copyText('/github/a.md')).toBe(true);
  expect(there).toHaveBeenCalledWith('/github/a.md');
  expect(page).not.toHaveBeenCalled();
});

test('a copy goes through the page when no other window has focus', async () => {
  const there = vi.fn(async () => {});
  const page = vi.fn(async () => {});
  Object.defineProperty(window.navigator, 'clipboard', { value: { writeText: page }, configurable: true });
  forget = copyFromWindows(() => [fakeWindow(false, { writeText: there })]);
  expect(await copyText('x')).toBe(true);
  expect(page).toHaveBeenCalledWith('x');
  expect(there).not.toHaveBeenCalled();
});

test('a window that throws on its document, as one closing does, is passed over', async () => {
  const page = vi.fn(async () => {});
  Object.defineProperty(window.navigator, 'clipboard', { value: { writeText: page }, configurable: true });
  const closing = { closed: false, get document(): Document { throw new Error('gone'); } } as unknown as Window;
  forget = copyFromWindows(() => [closing]);
  expect(await copyText('y')).toBe(true);
  expect(page).toHaveBeenCalledWith('y');
});
