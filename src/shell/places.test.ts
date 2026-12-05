import { describe, expect, it } from 'vitest';
import { ANYWHERE, LIST_PLACES, PAGE_PLACES, PANEL_PLACES, SETTINGS_PLACES } from './places.js';

describe('places', () => {
  it('follows the table: lists never on main, a session view anywhere, pages where they open, terminals in the panel or main', () => {
    expect(LIST_PLACES).not.toContain('main');
    expect([...LIST_PLACES].sort()).toEqual(['panel:bottom', 'sidebar:left', 'sidebar:right']);
    expect([...ANYWHERE].sort()).toEqual(['main', 'panel:bottom', 'sidebar:left', 'sidebar:right']);
    expect([...PAGE_PLACES].sort()).toEqual(['main', 'sidebar:right']);
    expect(SETTINGS_PLACES).toContain('panel:bottom');
    expect([...PANEL_PLACES].sort()).toEqual(['main', 'panel:bottom']);
  });
});
