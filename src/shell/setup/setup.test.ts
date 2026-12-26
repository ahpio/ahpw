// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { emptyWindow, forgetSetUp, fullWindow, hideableItems, markSetUp, showOnly, skipSetup, startSetup, wasSetUp } from './setup.js';

const held = new Map<string, string>();
beforeEach(() => {
  held.clear();
  vi.stubGlobal('localStorage', { getItem: (key: string) => held.get(key) ?? null, setItem: (key: string, value: string) => { held.set(key, value); }, removeItem: (key: string) => { held.delete(key); } });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

function window_() {
  const scena = createScena();
  scena.surfaces.mount({ surface: 'activitybar', key: 'sessions:nav', resource: { component: 'ActivityBarItem', label: 'Sessions', section: 'ahp:sessions' } });
  scena.surfaces.mount({ surface: 'activitybar', key: 'folders:nav', resource: { component: 'ActivityBarItem', label: 'Explorer', section: 'ahp:folders' } });
  scena.surfaces.mount({ surface: 'activitybar', key: 'manage:nav', resource: { component: 'ActivityBarItem', label: 'Manage', menu: 'manage', pos: 'bottom', hideable: false } });
  scena.layout.setSurface('sidebar:left', { ...scena.layout.get().surfaces['sidebar:left'], visible: true });
  scena.layout.setSurface('sidebar:right', { ...scena.layout.get().surfaces['sidebar:right'], visible: true });
  return scena;
}

const hidden = (scena: ReturnType<typeof window_>): readonly string[] => scena.layout.get().surfaces.activitybar?.rail?.hidden ?? [];
const shown = (scena: ReturnType<typeof window_>, surface: 'sidebar:left' | 'sidebar:right'): boolean | undefined => scena.layout.get().surfaces[surface]?.visible;

describe('the mark that says this host was set up', () => {
  it('is not there until it is written, and goes when it is forgotten', () => {
    expect(wasSetUp()).toBe(false);
    markSetUp();
    expect(wasSetUp()).toBe(true);
    forgetSetUp();
    expect(wasSetUp()).toBe(false);
  });

  it('answers yes where storage is blocked, so the wizard never asks there', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } });
    expect(wasSetUp()).toBe(true);
    expect(() => { markSetUp(); forgetSetUp(); }).not.toThrow();
  });
});

describe('the window the wizard asks in', () => {
  it('leaves out the items a person may not hide', () => {
    expect(hideableItems(window_())).toEqual(['sessions:nav', 'folders:nav']);
  });

  it('hides every other item a person may hide, and shows the bar', () => {
    const scena = window_();
    showOnly(scena, ['folders:nav']);
    expect(hidden(scena)).toEqual(['sessions:nav']);
    expect(scena.layout.get().surfaces.activitybar?.visible).toBe(true);
  });

  it('empties the bar and closes what is around it', () => {
    const scena = window_();
    emptyWindow(scena);
    expect(hidden(scena)).toEqual(['sessions:nav', 'folders:nav']);
    expect(shown(scena, 'sidebar:left')).toBe(false);
    expect(shown(scena, 'sidebar:right')).toBe(false);
  });

  it('hides an item that mounts while the wizard is open, such as the host\'s own', () => {
    const scena = window_();
    startSetup(scena);
    scena.surfaces.mount({ surface: 'activitybar', key: 'plugins:nav', resource: { component: 'ActivityBarItem', label: 'Plugins', section: 'ahp:plugins' } });
    expect(hidden(scena)).toContain('plugins:nav');
    skipSetup(scena);
    scena.surfaces.mount({ surface: 'activitybar', key: 'usage:nav', resource: { component: 'ActivityBarItem', label: 'Usage', section: 'ahp:usage' } });
    expect(hidden(scena)).toEqual([]);
  });

  it('comes back whole on a skip, with nothing hidden', () => {
    const scena = window_();
    emptyWindow(scena);
    fullWindow(scena);
    expect(hidden(scena)).toEqual([]);
    expect(shown(scena, 'sidebar:left')).toBe(true);
    expect(shown(scena, 'sidebar:right')).toBe(true);
  });
});
