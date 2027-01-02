import { expect, it } from 'vitest';
import { channelsRevisionReducer } from './channels-watch.js';

it('folds each changed revision, and nothing else', () => {
  expect(channelsRevisionReducer(undefined, { type: 'x-ahpd-channels/changed', revision: 3 })).toEqual({ revision: 3 });
  expect(channelsRevisionReducer({ revision: 3 }, { type: 'x-ahpd-channels/changed', revision: 'x' })).toEqual({ revision: 3 });
  expect(channelsRevisionReducer({ revision: 3 }, { type: 'other', revision: 9 })).toEqual({ revision: 3 });
});
