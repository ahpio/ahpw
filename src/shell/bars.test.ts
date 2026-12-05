import { describe, expect, it } from 'vitest';
import { createScena } from '@softov/scena/core';
import { barLabels, registerBarCommands } from './bars.js';
import { readUi, writeUi } from './ui-settings/settings.js';

const rows = (scena: ReturnType<typeof createScena>, slot: string, surface: string) => {
  scena.store.set('$/surface/name' as never, surface);
  return scena.commands.list({ slot, enabled: true }).map((command) => command.id);
};

describe('the sidebar bars', () => {
  it('offers the other positions and the labels in each bar menu', () => {
    const scena = createScena();
    registerBarCommands(scena);
    expect(rows(scena, 'rail:context', 'activitybar')).toEqual(['view.bar.left.top', 'view.bar.left.bottom', 'view.bar.left.labels']);
    expect(rows(scena, 'tab-group:context', 'sidebar:right')).toEqual(['view.bar.right.bottom', 'view.bar.right.vertical', 'view.bar.right.labels']);
    expect(rows(scena, 'tab-group:context', 'main')).toEqual([]);
  });

  it('moves a bar and turns its labels, as the settings read them', async () => {
    const scena = createScena();
    registerBarCommands(scena);
    await scena.commands.execute('view.bar.left.top');
    expect(scena.layout.get().surfaces['sidebar:left']?.strip?.position).toBe('top');
    expect(readUi(scena)['ui.leftBar']).toBe('top');
    await scena.commands.execute('view.bar.right.labels');
    expect(barLabels(scena, 'sidebar:right')).toBe(false);
    expect(readUi(scena)['ui.rightBarLabels']).toBe('hidden');
    writeUi(scena, 'ui.leftBarLabels', 'shown');
    expect(scena.layout.get().surfaces.activitybar?.rail?.labels).toBe(true);
  });
});
