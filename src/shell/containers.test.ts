import { describe, expect, it } from 'vitest';
import { createScena } from '@softov/scena/core';
import { holdContainer, holderOf, moveSidebarState, registerContainers } from './containers.js';
import { registerShellCommands } from './commands.js';

const view = (key: string, surface: string) => ({ surface, key, resource: { component: 'X' } });

describe('containers', () => {
  it('holderOf is the section while it has a view, and the container its view was placed in after', () => {
    const scena = createScena();
    scena.surfaces.mount(view('sessions:explorer', 'ahp:sessions'));
    scena.surfaces.mount(view('folders:explorer', 'ahp:folders'));
    expect(holderOf(scena, 'ahp:sessions')).toBe('ahp:sessions');

    scena.surfaces.place('sessions:explorer', 'ahp:folders');
    expect(holderOf(scena, 'ahp:sessions')).toBe('ahp:folders');
  });

  it('lays a container out as a stack that takes no dropped tab, keeping its other state', () => {
    const scena = createScena();
    scena.layout.setSurface('ahp:sessions', { visible: true, stack: { hidden: ['x'] } });
    holdContainer(scena, 'ahp:sessions');
    expect(scena.layout.get().surfaces['ahp:sessions']).toMatchObject({ layout: 'stack', drops: false, stack: { hidden: ['x'] } });
  });

  it('makes the left sidebar a host of containers, over a layout saved before them, and lays out the shown one', async () => {
    const scena = createScena();
    scena.layout.setSurface('sidebar:left', { visible: true, layout: 'single', section: 'ahp:folders' });
    registerContainers(scena);
    expect(scena.layout.get().surfaces['sidebar:left']?.layout).toBe('containers');
    expect(scena.layout.get().surfaces['ahp:folders']).toMatchObject({ layout: 'stack', drops: false });
    // Only the Explorer names itself on its strip.
    expect(scena.layout.get().surfaces['ahp:folders']?.stack?.container?.icon).toBeDefined();

    scena.layout.setSurface('sidebar:left', { section: 'ahp:sessions' });
    // The store tells its subscribers after the change, not during it.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(scena.layout.get().surfaces['ahp:sessions']).toMatchObject({ layout: 'stack', drops: false });
    expect(scena.layout.get().surfaces['ahp:sessions']?.stack?.container).toBeUndefined();
  });

  it('sidebar.activate shows the container that holds a moved section', async () => {
    const scena = createScena();
    registerShellCommands(scena);
    scena.surfaces.mount(view('sessions:explorer', 'ahp:sessions'));
    scena.surfaces.mount(view('folders:explorer', 'ahp:folders'));
    scena.surfaces.place('sessions:explorer', 'ahp:folders');
    await scena.commands.execute('sidebar.activate', { section: 'ahp:sessions' });
    expect(scena.layout.get().surfaces['sidebar:left']?.section).toBe('ahp:folders');
  });

  it('offers "Hide left sidebar" in the menu of the container the left sidebar shows', () => {
    const scena = createScena();
    registerShellCommands(scena);
    scena.layout.setSurface('sidebar:left', { visible: true, section: 'ahp:folders' });
    const ids = (surface: string) => {
      scena.store.set('$/surface/name' as never, surface);
      return scena.commands.list({ slot: 'pane:context', enabled: true }).map((command) => command.id);
    };
    expect(ids('ahp:folders')).toContain('sidebar.hideLeft');
    expect(ids('ahp:sessions')).not.toContain('sidebar.hideLeft');
  });

  it("moves the left sidebar's saved stack and split to the Explorer, once", () => {
    const scena = createScena();
    scena.layout.setSurface('sidebar:left', { visible: true, section: 'ahp:folders', stack: { hidden: ['folders:open-editors'], sizes: { 'folders:explorer': 300 } }, split: { order: ['folders:explorer', 'folders:open-editors'] } });
    moveSidebarState(scena);
    const left = scena.layout.get().surfaces['sidebar:left'];
    expect(left?.stack).toBeUndefined();
    expect(left?.split).toBeUndefined();
    expect(left?.section).toBe('ahp:folders');
    expect(scena.layout.get().surfaces['ahp:folders']).toMatchObject({ stack: { hidden: ['folders:open-editors'] }, split: { order: ['folders:explorer', 'folders:open-editors'] } });

    const before = scena.layout.get();
    moveSidebarState(scena);
    expect(scena.layout.get()).toBe(before);
  });

  it("keeps the Explorer's own saved state over the old one", () => {
    const scena = createScena();
    scena.layout.setSurface('ahp:folders', { visible: true, stack: { hidden: ['mine'] } });
    scena.layout.setSurface('sidebar:left', { visible: true, stack: { hidden: ['old'] } });
    moveSidebarState(scena);
    expect(scena.layout.get().surfaces['ahp:folders']?.stack?.hidden).toEqual(['mine']);
    expect(scena.layout.get().surfaces['sidebar:left']?.stack).toBeUndefined();
  });

  it('sidebar.activate shows a container moved to the right sidebar there, and leaves the left sidebar', async () => {
    const scena = createScena();
    registerShellCommands(scena);
    scena.surfaces.mount(view('sessions:explorer', 'ahp:sessions'));
    scena.layout.setSurface('sidebar:left', { visible: true, section: 'ahp:folders' });
    scena.layout.set({ ...scena.layout.get(), hosted: { 'ahp:sessions': 'sidebar:right' } });
    scena.layout.setSurface('sidebar:right', { visible: false });
    await scena.commands.execute('sidebar.activate', { section: 'ahp:sessions' });
    expect(scena.layout.get().surfaces['sidebar:right']?.visible).toBe(true);
    expect(scena.layout.get().surfaces['sidebar:left']?.section).toBe('ahp:folders');
  });
});
