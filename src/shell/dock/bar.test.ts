// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { DOCK_ACTIONS, inBar, laidOut } from './actions.js';
import { barSpot, markBarSpot, registerBarShortcuts, shortcutKey, SNAP_PREVIEW_PATH, toBar, toDock } from './bar.js';
import { resetActions } from './moves.js';

const held = new Map<string, string>();
beforeEach(() => {
  held.clear();
  vi.stubGlobal('localStorage', { getItem: (key: string) => held.get(key) ?? null, setItem: (key: string, value: string) => { held.set(key, value); } });
});
afterEach(() => vi.unstubAllGlobals());

function setup() {
  const scena = createScena();
  for (const [key, pos] of [['sessions:nav', 'top'], ['folders:nav', 'top'], ['manage:nav', 'bottom']] as const) {
    scena.surfaces.mount({ surface: 'activitybar', key, resource: { component: 'ActivityBarItem', label: key, pos } });
  }
  const shortcuts = registerBarShortcuts(scena);
  const bar = () => scena.surfaces.listAt('activitybar').map((m) => m.key);
  const docked = () => laidOut(scena.store).flatMap((dock) => dock.items);
  return { scena, bar, docked, dispose: () => shortcuts.dispose() };
}
const settle = () => new Promise((done) => setTimeout(done, 0));

describe('an action in the activity bar', () => {
  it('leaves its dock and is a shortcut that runs its command, before the item it was put before', async () => {
    const { scena, bar, docked, dispose } = setup();
    toBar(scena, 'newSession', { side: 'left', before: 'folders:nav', bottom: false });
    await settle();
    expect(inBar(scena.store)).toEqual(['newSession']);
    expect(docked()).toEqual(['action:palette']);
    const shortcut = scena.surfaces.listAt('activitybar').find((m) => m.key === shortcutKey('newSession'));
    expect(shortcut?.component).toMatchObject({ component: 'ActivityBarItem', command: 'ahp.newSession', hideable: false });
    expect(bar()).toContain(shortcutKey('newSession'));
    const order = scena.layout.get().surfaces.activitybar?.rail?.order ?? [];
    expect(order.indexOf(shortcutKey('newSession'))).toBe(order.indexOf('folders:nav') - 1);
    expect(JSON.parse(held.get('ahpw.dock.inBar') ?? '{}')).toEqual({ newSession: { side: 'left' } });
    dispose();
  });

  it('joins the bottom group when put before an item there', () => {
    const { scena, dispose } = setup();
    toBar(scena, 'palette', { side: 'left', before: 'manage:nav', bottom: false });
    expect(scena.layout.get().surfaces.activitybar?.rail?.bottom).toEqual([shortcutKey('palette')]);
    dispose();
  });

  it('goes back to its first dock, or to a dock of its own at a place', async () => {
    const { scena, bar, docked, dispose } = setup();
    toBar(scena, 'newSession');
    toBar(scena, 'palette');
    toDock(scena, 'newSession');
    await settle();
    expect(bar()).not.toContain(shortcutKey('newSession'));
    expect(docked()).toEqual(['action:newSession']);
    toDock(scena, 'palette', { edge: 'left', at: 0.3 });
    const own = laidOut(scena.store).find((dock) => dock.items.includes('action:palette'));
    expect(own?.place).toEqual({ edge: 'left', at: 0.3 });
    dispose();
  });

  it('is not drawn while hidden, and does not drag while locked', async () => {
    const { scena, bar, dispose } = setup();
    const palette = DOCK_ACTIONS.find((one) => one.id === 'palette')!;
    toBar(scena, 'palette');
    palette.shown.set(scena.store, 'hidden');
    await settle();
    expect(bar()).not.toContain(shortcutKey('palette'));
    palette.shown.set(scena.store, 'shown');
    palette.position.set(scena.store, 'locked');
    await settle();
    expect(scena.surfaces.listAt('activitybar').find((m) => m.key === shortcutKey('palette'))?.policy.movable).toBe(false);
    dispose();
  });

  it("has a row in the activity bar's menu that sends it to a dock, and reset brings it back", async () => {
    const { scena, docked, dispose } = setup();
    toBar(scena, 'palette');
    scena.store.set('$/surface/name' as never, 'activitybar');
    const rows = () => scena.commands.list({ slot: 'rail:context', enabled: true }).map((command) => command.id);
    expect(rows()).toContain('dock.toDock.palette');
    expect(rows()).not.toContain('dock.toDock.newSession');
    toBar(scena, 'newSession');
    resetActions(scena.store);
    await settle();
    expect(inBar(scena.store)).toEqual([]);
    expect(docked().sort()).toEqual(['action:newSession', 'action:palette']);
    dispose();
  });
});

describe('the activity bar under a point', () => {
  // A column at x 0..48: the top group's items at y 0..40 and 40..80, the bottom group's at 600..640.
  function draw(): HTMLElement {
    document.body.innerHTML = `
      <div class="oo-layout--rail oo-bar" data-side="left" data-orientation="vertical">
        <div class="oo-bar__group"><div class="oo-bar__entry" data-rail-key="sessions:nav"></div><div class="oo-bar__entry" data-rail-key="folders:nav"></div></div>
        <div class="oo-bar__group oo-bar__group--secondary"><div class="oo-bar__entry" data-rail-key="manage:nav"></div></div>
      </div>`;
    const box = (el: Element, top: number, height: number) =>
      vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({ top, bottom: top + height, left: 0, right: 48, width: 48, height, x: 0, y: top, toJSON: () => ({}) });
    const rail = document.querySelector('.oo-layout--rail')!;
    box(rail, 0, 700);
    box(document.querySelector('[data-rail-key="sessions:nav"]')!, 0, 40);
    box(document.querySelector('[data-rail-key="folders:nav"]')!, 40, 40);
    box(document.querySelector('[data-rail-key="manage:nav"]')!, 600, 40);
    return rail as HTMLElement;
  }
  afterEach(() => { document.body.innerHTML = ''; });

  it('lands before the item whose middle is past the point, in the nearest group, or at its end', () => {
    draw();
    expect(barSpot(document, 20, 10)).toEqual({ side: 'left', before: 'sessions:nav', bottom: false });
    expect(barSpot(document, 20, 30)).toEqual({ side: 'left', before: 'folders:nav', bottom: false });
    expect(barSpot(document, 20, 90)).toEqual({ side: 'left', before: null, bottom: false });
    expect(barSpot(document, 20, 590)).toEqual({ side: 'left', before: 'manage:nav', bottom: true });
    expect(barSpot(document, 200, 30)).toBeNull();
  });

  it('marks where the drop lands, and clears the mark', () => {
    draw();
    markBarSpot(document, { side: 'left', before: null, bottom: false });
    expect(document.querySelector('[data-rail-key="folders:nav"]')?.getAttribute('data-drop')).toBe('after');
    markBarSpot(document, { side: 'left', before: 'sessions:nav', bottom: false });
    expect(document.querySelector('[data-rail-key="folders:nav"]')?.hasAttribute('data-drop')).toBe(false);
    expect(document.querySelector('[data-rail-key="sessions:nav"]')?.getAttribute('data-drop')).toBe('before');
    markBarSpot(document, null);
    expect(document.querySelectorAll('[data-drop]').length).toBe(0);
  });

  it('a shortcut dragged out of the bar and dropped where nothing took it becomes a dock there', () => {
    const rail = draw();
    const { scena, dispose } = setup();
    toBar(scena, 'palette');
    const entry = document.createElement('div');
    entry.className = 'oo-bar__entry';
    entry.dataset['railKey'] = shortcutKey('palette');
    rail.querySelector('.oo-bar__group')!.append(entry);
    const end = (x: number, y: number) => {
      const event = new Event('dragend', { bubbles: true }) as DragEvent;
      Object.defineProperty(event, 'clientX', { value: x });
      Object.defineProperty(event, 'clientY', { value: y });
      Object.defineProperty(event, 'dataTransfer', { value: { dropEffect: 'none' } });
      entry.dispatchEvent(event);
    };
    // Dropped on the bar itself: it stays there.
    end(20, 30);
    expect(inBar(scena.store)).toEqual(['palette']);
    end(window.innerWidth - 5, 300);
    expect(inBar(scena.store)).toEqual([]);
    expect(laidOut(scena.store).find((dock) => dock.items.includes('action:palette'))?.place).toMatchObject({ edge: 'right' });
    dispose();
  });
});

describe('a shortcut dragged out of its bar', () => {
  it('shows where a drop would rest, as a dock drag does, and clears it at the end', () => {
    const { scena, dispose } = setup();
    toBar(scena, 'palette');
    const entry = document.createElement('div');
    entry.className = 'oo-bar__entry';
    entry.dataset['railKey'] = shortcutKey('palette');
    document.body.append(entry);
    const fire = (type: string, x: number, y: number) => {
      const event = new Event(type, { bubbles: true }) as DragEvent;
      Object.defineProperty(event, 'clientX', { value: x });
      Object.defineProperty(event, 'clientY', { value: y });
      Object.defineProperty(event, 'dataTransfer', { value: { dropEffect: 'move' } });
      entry.dispatchEvent(event);
    };
    fire('dragstart', 20, 20);
    fire('dragover', window.innerWidth - 5, 300);
    expect(scena.store.get(SNAP_PREVIEW_PATH)).toMatchObject({ edge: 'right' });
    fire('dragend', window.innerWidth - 5, 300);
    expect(scena.store.get(SNAP_PREVIEW_PATH)).toBeNull();
    entry.remove();
    dispose();
  });
});

describe("an action in the right sidebar's bar", () => {
  it('is an entry that runs its command, in the group it was put in, and goes back to a dock', async () => {
    const { scena, docked, dispose } = setup();
    scena.surfaces.open({ surface: 'sidebar:right', key: 'session', resource: { component: 'X' } });
    toBar(scena, 'newSession', { side: 'right', before: null, bottom: true });
    await settle();
    const entry = scena.surfaces.listAt('sidebar:right').find((m) => m.key === shortcutKey('newSession'));
    expect(entry?.props).toMatchObject({ command: 'ahp.newSession', group: 'secondary', icon: '+' });
    expect(entry?.policy).toMatchObject({ places: ['sidebar:right'], closable: false });
    expect(docked()).toEqual(['action:palette']);
    // To the activity bar: it leaves the right sidebar.
    toBar(scena, 'newSession');
    await settle();
    expect(scena.surfaces.listAt('sidebar:right').map((m) => m.key)).toEqual(['session']);
    expect(scena.surfaces.listAt('activitybar').map((m) => m.key)).toContain(shortcutKey('newSession'));
    dispose();
  });

  it("has the strip menu's row that sends it to a dock, only on the right sidebar", () => {
    const { scena, dispose } = setup();
    toBar(scena, 'palette', { side: 'right', before: null, bottom: false });
    const rows = () => scena.commands.list({ slot: 'tab-group:context', enabled: true }).map((command) => command.id);
    scena.store.set('$/surface/name' as never, 'sidebar:right');
    expect(rows()).toContain('dock.toDock.palette');
    scena.store.set('$/surface/name' as never, 'main');
    expect(rows()).not.toContain('dock.toDock.palette');
    dispose();
  });

  it('a list kept by the first version is the activity bar', () => {
    held.set('ahpw.dock.inBar', '["palette"]');
    const { scena, dispose } = setup();
    expect(scena.surfaces.listAt('activitybar').map((m) => m.key)).toContain(shortcutKey('palette'));
    dispose();
  });
});

