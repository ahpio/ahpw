import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CodeInput } from './CodeInput.js';

describe('the code field', () => {
  const markup = renderToStaticMarkup(createElement(CodeInput, { id: 'c', label: 'Code or address', inputRef: { current: null }, disabled: false, onFilled: vi.fn(), onEnter: vi.fn() }));

  it('is a password input', () => {
    expect(markup).toContain('type="password"');
  });

  it('has no value attribute, so the code never sits in the page', () => {
    expect(markup).not.toMatch(/\svalue=/);
  });

  it('asks the browser not to fill, keep, correct or capitalise it', () => {
    // HTML names are not case sensitive, and React writes them as it names them.
    expect(markup).toMatch(/autocomplete="off"/i);
    expect(markup).toMatch(/autocapitalize="none"/i);
    expect(markup).toMatch(/spellcheck="false"/i);
  });
});
