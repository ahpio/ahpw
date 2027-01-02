import { expect, it } from 'vitest';
import { isDanger } from './operations.js';

it('reads danger from the flag, and from a question only when the flag is absent', () => {
  expect(isDanger({ confirmation: 'Sure?' })).toBe(true);
  expect(isDanger({ confirmation: 'Sure?', danger: false })).toBe(false);
  expect(isDanger({ danger: true })).toBe(true);
  expect(isDanger({})).toBe(false);
});
