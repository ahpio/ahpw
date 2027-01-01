import { expect, it } from 'vitest';
import { EMOJIcon } from '../emojis.js';
import { iconForList } from './lists.js';

it('draws the emoji first, then the icon name, then the scheme', () => {
  expect(iconForList('contacts', 'x-ahpd-ideas', '💡')).toBe('💡');
  expect(iconForList('contacts', 'x-ahpd-ideas')).toBe(EMOJIcon.users);
  // Not an emoji: the name is used instead.
  expect(iconForList('contacts', 'x-ahpd-ideas', 'bulb')).toBe(EMOJIcon.users);
  expect(iconForList(undefined, 'x-ahpd-ideas')).toBe(EMOJIcon.records);
});
