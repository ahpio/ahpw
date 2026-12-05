import { describe, expect, it } from 'vitest';
import { createScena } from '@softov/scena/core';
import { registerShellCommands } from './commands.js';

const left = (scena: ReturnType<typeof createScena>) => scena.layout.get().surfaces['sidebar:left'];

describe('sidebar.activate', () => {
  it('from an activity item (toggle), the section already showing closes the sidebar, as in VS Code', async () => {
    const scena = createScena();
    registerShellCommands(scena);
    scena.layout.setSurface('sidebar:left', { visible: false, section: 'sessions' });

    await scena.commands.execute('sidebar.activate', { section: 'sessions', toggle: true });
    expect(left(scena)).toMatchObject({ visible: true, section: 'sessions' });

    await scena.commands.execute('sidebar.activate', { section: 'sessions', toggle: true });
    expect(left(scena)?.visible).toBe(false);

    // Another section, while one shows, switches to it rather than closing.
    await scena.commands.execute('sidebar.activate', { section: 'sessions', toggle: true });
    await scena.commands.execute('sidebar.activate', { section: 'folders', toggle: true });
    expect(left(scena)).toMatchObject({ visible: true, section: 'folders' });
  });

  it('from anything else (a palette command), the section showing stays shown', async () => {
    const scena = createScena();
    registerShellCommands(scena);
    scena.layout.setSurface('sidebar:left', { visible: true, section: 'sessions' });

    await scena.commands.execute('sidebar.activate', { section: 'sessions' });
    expect(left(scena)).toMatchObject({ visible: true, section: 'sessions' });
  });
});

describe('the hide rows of the menus', () => {
  const titles = (scena: ReturnType<typeof createScena>, slot: string, surface: string) => {
    scena.store.set('$/surface/name' as never, surface);
    return scena.commands.list({ slot, enabled: true }).map((command) => command.id);
  };

  it('offers "Hide left sidebar" in the left sidebar menus and the activity bar menu, while it shows', () => {
    const scena = createScena();
    registerShellCommands(scena);
    scena.layout.setSurface('sidebar:left', { visible: true });
    expect(titles(scena, 'pane:context', 'sidebar:left')).toContain('sidebar.hideLeft');
    expect(titles(scena, 'surface:context', 'sidebar:left')).toContain('sidebar.hideLeft');
    expect(titles(scena, 'rail:context', 'activitybar')).toContain('sidebar.hideLeft');
    expect(titles(scena, 'surface:context', 'sidebar:right')).not.toContain('sidebar.hideLeft');
    expect(titles(scena, 'pane:context', 'sidebar:right')).not.toContain('sidebar.hideLeft');

    scena.layout.setSurface('sidebar:left', { visible: false });
    expect(titles(scena, 'rail:context', 'activitybar')).not.toContain('sidebar.hideLeft');
  });

  it('hides the left sidebar and the activity bar', async () => {
    const scena = createScena();
    registerShellCommands(scena);
    scena.layout.setSurface('sidebar:left', { visible: true });
    scena.layout.setSurface('activitybar', { visible: true });
    expect(titles(scena, 'rail:context', 'activitybar')).toContain('view.hideActivityBar');
    expect(titles(scena, 'pane:context', 'sidebar:left')).not.toContain('view.hideActivityBar');

    await scena.commands.execute('sidebar.hideLeft');
    expect(left(scena)?.visible).toBe(false);
    await scena.commands.execute('view.hideActivityBar');
    expect(scena.layout.get().surfaces.activitybar?.visible).toBe(false);
  });
});

describe('the strip menus of the right sidebar and the panel', () => {
  it('offer to hide their own place, and only there', () => {
    const scena = createScena();
    registerShellCommands(scena);
    const ids = (surface: string) => {
      scena.store.set('$/surface/name' as never, surface);
      return scena.commands.list({ slot: 'tab-group:context', enabled: true }).map((command) => command.id);
    };
    expect(ids('sidebar:right')).toContain('sidebar.hideRight');
    expect(ids('sidebar:right')).not.toContain('panel.hideFromMenu');
    expect(ids('panel:bottom')).toContain('panel.hideFromMenu');
    expect(ids('main')).not.toContain('sidebar.hideRight');
  });
});

