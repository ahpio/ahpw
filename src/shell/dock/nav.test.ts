// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { laidOut } from './actions.js';
import { registerBarShortcuts } from './bar.js';
import { awayItems, dockedNav, navKey, navMenuSlot, navToBar, navToDock, runNav } from './nav.js';

const held = new Map<string, string>();
beforeEach(() => {
  held.clear();
  vi.stubGlobal('localStorage', { getItem: (key: string) => held.get(key) ?? null, setItem: (key: string, value: string) => { held.set(key, value); } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

function setup() {
  const scena = createScena();
  scena.surfaces.mount({ surface: 'activitybar', key: 'sessions:nav', resource: { component: 'ActivityBarItem', label: 'Sessions', icon: 'S', section: 'ahp:sessions', args: { toggle: true } } });
  scena.surfaces.mount({ surface: 'activitybar', key: 'folders:nav', resource: { component: 'ActivityBarItem', label: 'Explorer', icon: 'F', section: 'ahp:folders' } });
  scena.surfaces.mount({ surface: 'activitybar', key: 'agents:nav', resource: { component: 'ActivityBarItem', label: 'Agents', section: 'ahp:agents', pos: 'bottom' } });
  scena.surfaces.mount({ surface: 'activitybar', key: 'manage:nav', resource: { component: 'ActivityBarItem', label: 'Manage', menu: 'manage', pos: 'bottom' } });
  const docked = () => laidOut(scena.store).flatMap((dock) => dock.items);
  const rail = () => scena.layout.get().surfaces.activitybar?.rail;
  return { scena, docked, rail };
}

describe('an activity item in a dock', () => {
  it('leaves the bar for a dock of its own where it is dropped, and comes back with its dock gone', () => {
    const { scena, docked, rail } = setup();
    navToDock(scena, 'folders:nav', { edge: 'left', at: 0.4 });
    expect(awayItems(scena)).toEqual(['folders:nav']);
    expect(dockedNav(scena)).toEqual([navKey('folders:nav')]);
    expect(laidOut(scena.store).find((dock) => dock.items.includes(navKey('folders:nav')))?.place).toEqual({ edge: 'left', at: 0.4 });
    // The person's hidden list is not touched.
    expect(rail()?.hidden).toBeUndefined();
    navToBar(scena, 'folders:nav');
    expect(awayItems(scena)).toEqual([]);
    expect(docked()).not.toContain(navKey('folders:nav'));
  });

  it('for an item that opens a menu too, whose menu the dock opens in place of a section', async () => {
    const { scena } = setup();
    const run = vi.fn();
    scena.commands.register({ id: 'sidebar.activate', title: 'Activate', run: (_ctx, args) => run(args) });
    navToDock(scena, 'manage:nav', { edge: 'left', at: 0.4 });
    expect(awayItems(scena)).toEqual(['manage:nav']);
    expect(dockedNav(scena)).toEqual([navKey('manage:nav')]);
    expect(navMenuSlot(scena, 'manage:nav')).toBe('manage');
    expect(navMenuSlot(scena, 'sessions:nav')).toBeUndefined();
    runNav(scena, 'manage:nav');
    await Promise.resolve();
    expect(run).not.toHaveBeenCalled();
  });

  it('not for an item that only runs a command: it stays in the bar', () => {
    const { scena } = setup();
    scena.surfaces.mount({ surface: 'activitybar', key: 'palette:nav', resource: { component: 'ActivityBarItem', label: 'Palette', command: 'palette.open' } });
    navToDock(scena, 'palette:nav', { edge: 'left', at: 0.4 });
    expect(awayItems(scena)).toEqual([]);
  });

  it('comes back before the item it is dropped on, in that group', () => {
    const { scena, rail } = setup();
    navToDock(scena, 'agents:nav', { edge: 'top', at: 0.5 });
    navToBar(scena, 'agents:nav', 'folders:nav', false);
    const order = rail()?.order ?? [];
    expect(order.indexOf('agents:nav')).toBe(order.indexOf('folders:nav') - 1);
    expect(rail()?.top).toEqual(['agents:nav']);
    expect(rail()?.bottom).toEqual([]);
  });

  it('opens its section as a click in the bar does, with its arguments', async () => {
    const { scena } = setup();
    const run = vi.fn();
    scena.commands.register({ id: 'sidebar.activate', title: 'Activate', run: (_ctx, args) => run(args) });
    runNav(scena, 'sessions:nav');
    await Promise.resolve();
    expect(run).toHaveBeenCalledWith({ toggle: true, section: 'ahp:sessions' });
  });
});

describe('an activity item dragged out of the bar', () => {
  function drag(scena: ReturnType<typeof createScena>, key: string, x: number, y: number, dropEffect: string) {
    document.body.innerHTML = `<div class="oo-layout--rail oo-bar" data-side="left" data-orientation="vertical"><div class="oo-bar__group"><div class="oo-bar__entry" data-rail-key="${key}"></div></div></div>`;
    const rail = document.querySelector('.oo-layout--rail')!;
    vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue({ top: 0, bottom: 700, left: 0, right: 48, width: 48, height: 700, x: 0, y: 0, toJSON: () => ({}) });
    const entry = document.querySelector<HTMLElement>('.oo-bar__entry')!;
    const fire = (type: string, at: [number, number]) => {
      const event = new Event(type, { bubbles: true }) as DragEvent;
      Object.defineProperty(event, 'clientX', { value: at[0] });
      Object.defineProperty(event, 'clientY', { value: at[1] });
      Object.defineProperty(event, 'dataTransfer', { value: { dropEffect } });
      entry.dispatchEvent(event);
    };
    fire('dragstart', [20, 20]);
    fire('dragend', [x, y]);
  }

  it('rests in a dock where nothing took it', () => {
    const { scena } = setup();
    const shortcuts = registerBarShortcuts(scena);
    drag(scena, 'sessions:nav', window.innerWidth - 5, 300, 'none');
    expect(awayItems(scena)).toEqual(['sessions:nav']);
    expect(laidOut(scena.store).find((dock) => dock.items.includes(navKey('sessions:nav')))?.place).toMatchObject({ edge: 'right' });
    shortcuts.dispose();
  });

  it('stays when a place took it, or when it is let go over the bar', () => {
    const { scena } = setup();
    const shortcuts = registerBarShortcuts(scena);
    drag(scena, 'sessions:nav', window.innerWidth - 5, 300, 'move');
    drag(scena, 'sessions:nav', 20, 300, 'none');
    expect(awayItems(scena)).toEqual([]);
    shortcuts.dispose();
  });
});
