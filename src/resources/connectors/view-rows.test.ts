import { describe, expect, it } from 'vitest';
import type { Capability } from '../../bridges/connectors.js';
import { viewRows } from './view-rows.js';

const VIEW = { root: 'root', components: { root: { id: 'root', component: 'Text', text: 'hi' } } };
const cap = (type: string, name: string, title = name): Capability => ({ type, name, title, description: `${title}.` });

describe('viewRows', () => {
  it('is empty when the adapter declares no view and the row holds none', () => {
    expect(viewRows([cap('receive', 'webhook')], undefined)).toEqual([]);
    expect(viewRows([], {})).toEqual([]);
  });

  it('lists the declared views in their order, each with the view sent for it', () => {
    expect(viewRows([cap('receive', 'webhook'), cap('view', 'main', 'Activity'), cap('view', 'profile', 'Account')], { main: VIEW })).toEqual([
      { surface: 'main', title: 'Activity', description: 'Activity.', view: VIEW },
      { surface: 'profile', title: 'Account', description: 'Account.' },
    ]);
  });

  it('lists a surface sent with no capability declaring it last, by its surface', () => {
    expect(viewRows([cap('view', 'main')], { other: VIEW })).toEqual([
      { surface: 'main', title: 'main', description: 'main.' },
      { surface: 'other', view: VIEW },
    ]);
  });
});
