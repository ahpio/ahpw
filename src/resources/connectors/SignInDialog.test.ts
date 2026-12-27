import { describe, expect, it } from 'vitest';
import { startedOf } from './SignInDialog.js';

describe('startedOf', () => {
  it('reads a device start with its code and expiry', () => {
    expect(startedOf({ flow: 'device', url: 'https://github.com/login/device', state: 's', code: 'ABCD-1234', expires: 900 }))
      .toEqual({ flow: 'device', url: 'https://github.com/login/device', state: 's', code: 'ABCD-1234', expires: 900 });
  });

  it('reads a pasted code\'s start as a page to open', () => {
    expect(startedOf({ flow: 'code', url: 'https://claude.ai/oauth', state: 's' })).toEqual({ flow: 'code', url: 'https://claude.ai/oauth', state: 's' });
  });

  it('refuses an answer with no page or no state', () => {
    expect(() => startedOf({ flow: 'code', state: 's' })).toThrow('connector/signin answered no sign-in');
    expect(() => startedOf(null)).toThrow('connector/signin answered no sign-in');
  });
});
