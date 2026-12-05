import { describe, expect, it } from 'vitest';
import { createScena } from '@softov/scena/core';
import { RIGHT_SIDEBAR, mountRight, showView, viewEntries } from './right-sidebar.js';

describe('a view of the right sidebar', () => {
  const setup = () => {
    const scena = createScena();
    const asked: unknown[] = [];
    scena.commands.register({ id: 'sidebar.activate', title: 'Activate', run: (_ctx, args) => { asked.push(args); } });
    const tab = (key: string) => ({ key, resource: { component: 'Page' }, props: { title: key } });
    const mounted = [mountRight(scena, tab('a'), '·'), mountRight(scena, tab('b'), '·', { keys: 'ctrl+shift+g' })];
    return { scena, asked, dispose: () => mounted.forEach((one) => one.dispose()) };
  };

  it('is declared in a container of its own, which the right sidebar hosts, with its icon', () => {
    const { scena, dispose } = setup();
    const a = scena.surfaces.listAt('view:a')[0];
    expect(a?.policy).toMatchObject({ defaultPlace: RIGHT_SIDEBAR });
    expect(a?.props?.icon).toBe('·');
    dispose();
  });

  it('shows its container, and mounts again after a close', async () => {
    const { scena, asked, dispose } = setup();
    scena.surfaces.close('a');
    expect(scena.surfaces.listAt('view:a')).toEqual([]);
    showView(scena, 'a');
    await Promise.resolve();
    expect(scena.surfaces.listAt('view:a').map((one) => one.key)).toEqual(['a']);
    expect(asked).toEqual([{ section: 'view:a' }]);
    dispose();
  });

  it('shows in the container a person moved it to', async () => {
    const { scena, asked, dispose } = setup();
    scena.surfaces.place('b', 'view:a');
    showView(scena, 'b');
    await Promise.resolve();
    expect(asked).toEqual([{ section: 'view:a' }]);
    dispose();
  });

  it('lists each view with its title and icon, and drops a disposed one', () => {
    const scena = createScena();
    const tab = (key: string) => ({ key, resource: { component: 'Page' }, props: { title: key.toUpperCase() } });
    const a = mountRight(scena, tab('a'), '1');
    const b = mountRight(scena, tab('b'), '2');
    expect(viewEntries(scena)).toEqual([{ key: 'a', title: 'A', icon: '1' }, { key: 'b', title: 'B', icon: '2' }]);
    a.dispose();
    expect(viewEntries(scena).map((one) => one.key)).toEqual(['b']);
    b.dispose();
  });

  it('puts each view in the palette, with its keys', () => {
    const { scena, dispose } = setup();
    expect(scena.commands.get('ahp.view.a')).toBeDefined();
    expect(scena.keybindings.resolve({ key: 'G', ctrlKey: true, shiftKey: true, altKey: false, metaKey: false })).toMatchObject({ kind: 'fire', commandId: 'ahp.view.b' });
    dispose();
  });
});
