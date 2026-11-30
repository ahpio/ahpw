import { describe, expect, it } from 'vitest';

/** Every source file under `src` and its text, tests left out. */
const SOURCES = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], { query: '?raw', import: 'default', eager: true });

describe('opening a page outside ahpw', () => {
  it('goes through openSite, which asks first: no other file calls window.open', () => {
    const callers = Object.entries(SOURCES)
      .filter(([, text]) => /\bwindow\s*\??\.\s*open\s*\(/.test(text))
      .map(([path]) => path);
    expect(callers).toEqual(['/src/shell/sites/open.ts']);
  });
});
