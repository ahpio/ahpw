// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { barEnds, dockActivityBar, resetActivityBar } from './arrange.js';
import { laidOut } from './dock/actions.js';
import { awayItems, navKey, navToDock } from './dock/nav.js';

const held = new Map<string, string>();
beforeEach(() => {
  held.clear();
  vi.stubGlobal('localStorage', { getItem: (key: string) => held.get(key) ?? null, setItem: (key: string, value: string) => { held.set(key, value); }, removeItem: (key: string) => { held.delete(key); } });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

function setup() {
  const scena = createScena();
  scena.surfaces.mount({ surface: 'activitybar', key: 'sessions:nav', resource: { component: 'ActivityBarItem', label: 'Sessions', section: 'ahp:sessions' } });
  scena.surfaces.mount({ surface: 'activitybar', key: 'folders:nav', resource: { component: 'ActivityBarItem', label: 'Explorer', section: 'ahp:folders' } });
  scena.surfaces.mount({ surface: 'activitybar', key: 'agents:nav', resource: { component: 'ActivityBarItem', label: 'Agents', section: 'ahp:agents', pos: 'bottom' } });
  scena.surfaces.mount({ surface: 'activitybar', key: 'manage:nav', resource: { component: 'ActivityBarItem', label: 'Manage', menu: 'manage', pos: 'bottom' } });
  scena.surfaces.mount({ surface: 'activitybar', key: 'palette:nav', resource: { component: 'ActivityBarItem', label: 'Palette', command: 'palette.open' } });
  return scena;
}

describe('the activity bar put into docks', () => {
  it('reads its two ends from where each item was mounted, with the ones that only run a command left out', () => {
    expect(barEnds(setup())).toEqual({ top: ['sessions:nav', 'folders:nav'], bottom: ['agents:nav', 'manage:nav'] });
  });

  it('reads them from the ends a person moved items to, and leaves out the ones already in a dock', () => {
    const scena = setup();
    navToDock(scena, 'folders:nav', { edge: 'left', at: 0.4 });
    scena.layout.setSurface('activitybar', { ...scena.layout.get().surfaces.activitybar, rail: { ...scena.layout.get().surfaces.activitybar?.rail, bottom: ['sessions:nav'], top: ['agents:nav'] } });
    expect(barEnds(scena)).toEqual({ top: ['agents:nav'], bottom: ['sessions:nav', 'manage:nav'] });
  });

  it('makes one dock of each end, holding that end\'s items in the bar\'s own order', () => {
    const scena = setup();
    dockActivityBar(scena);
    // Beside the dock the bar's own shortcuts live in, which was there already.
    const docks = laidOut(scena.store).filter((one) => one.items.some((item) => item.startsWith('nav:')));
    expect(docks).toHaveLength(2);
    expect(docks.map((one) => one.items)).toEqual([
      [navKey('sessions:nav'), navKey('folders:nav')],
      [navKey('agents:nav'), navKey('manage:nav')],
    ]);
    expect(docks.map((one) => one.place)).toEqual([{ edge: 'left', at: 0.3 }, { edge: 'left', at: 0.7 }]);
    // The one that only runs a command stays where it is.
    expect(awayItems(scena)).not.toContain('palette:nav');
  });

  it('comes back whole from them, with the bar shown and nothing kept of how it was arranged', () => {
    const scena = setup();
    scena.layout.setSurface('activitybar', { ...scena.layout.get().surfaces.activitybar, visible: false, rail: { hidden: ['folders:nav'], bottom: ['sessions:nav'] } });
    dockActivityBar(scena);
    resetActivityBar(scena);
    expect(awayItems(scena)).toEqual([]);
    expect(scena.layout.get().surfaces.activitybar?.rail).toEqual({});
    expect(scena.layout.get().surfaces.activitybar?.visible).toBe(true);
    expect(barEnds(scena)).toEqual({ top: ['sessions:nav', 'folders:nav'], bottom: ['agents:nav', 'manage:nav'] });
  });
});
