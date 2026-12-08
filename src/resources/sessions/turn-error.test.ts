import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { verificationLinkOf } from './turn-error.js';
import { TurnError } from './TurnError.js';

const LINK = 'https://accounts.google.com/v3/signin/continue?plt=AL-fake&continue=x';
const waiting = (link: unknown, errorType = 'authRequired') => ({ errorType, message: 'Verify your account on its verification page.', _meta: { 'x-ahpd.link': link } });

describe('verificationLinkOf', () => {
  it("offers an authRequired error's https: page", () => {
    expect(verificationLinkOf(waiting(LINK))).toBe(LINK);
  });

  it('offers nothing for another error type, a link that is not https:, or no _meta', () => {
    expect(verificationLinkOf(waiting(LINK, 'rateLimited'))).toBeUndefined();
    for (const bad of ['http://accounts.google.com/v3', 'javascript:alert(1)', 'data:text/html,hi', 42, undefined]) {
      expect(verificationLinkOf(waiting(bad))).toBeUndefined();
    }
    expect(verificationLinkOf({ errorType: 'authRequired', message: 'x' })).toBeUndefined();
    expect(verificationLinkOf(undefined)).toBeUndefined();
  });
});

describe('TurnError', () => {
  const markup = (error?: { message?: string }): string => renderToStaticMarkup(createElement(TurnError, error === undefined ? {} : { error }));

  it('draws the message and Open verification page, with no address in the markup', () => {
    const html = markup(waiting(LINK));
    expect(html).toContain('Verify your account on its verification page.');
    expect(html).toContain('Open verification page');
    expect(html).not.toContain('accounts.google.com');
    expect(html).not.toContain('href');
  });

  it('draws any other error as its message alone', () => {
    const html = markup({ message: 'Rate limited' });
    expect(html).toContain('Rate limited');
    expect(html).not.toContain('Open verification page');
    expect(markup(waiting('http://accounts.google.com/v3'))).not.toContain('Open verification page');
  });

  it('says the agent reported an error when the message is empty', () => {
    expect(markup({ message: '' })).toContain('The agent reported an error.');
  });
});
