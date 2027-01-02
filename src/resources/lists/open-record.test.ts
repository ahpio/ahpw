import { expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ahpPaths, channelPath } from '../../bridges/data.js';
import { registerPluginLists } from './index.js';

it('opens a record in a tab that wears its list\'s emoji and the row\'s own title', async () => {
  const scena = createScena();
  scena.store.set(ahpPaths('h').offers, {
    methods: [], channels: [], described: {}, listChannels: {
      'x-ahpd-col-ideas': { scheme: 'x-ahpd-col-ideas', title: 'Ideas', emoji: '💡', icon: 'lightbulb', kinds: {}, operations: [] },
      'x-ahpd-col-notes': { scheme: 'x-ahpd-col-notes', title: 'Notes', kinds: {}, operations: [] },
    },
  });
  const opened = vi.spyOn(scena.surfaces, 'open').mockImplementation(() => undefined as never);
  registerPluginLists(scena);
  await scena.commands.execute('ahp.openListRecord', { host: 'h', scheme: 'x-ahpd-col-ideas', id: 'r1', title: 'Just an idea' });
  expect(opened.mock.calls[0]![0]).toMatchObject({ props: { title: 'Just an idea', icon: '💡' } });
  await scena.commands.execute('ahp.openListRecord', { host: 'h', scheme: 'x-ahpd-col-notes', id: 'r2' });
  expect(opened.mock.calls[1]![0]).toMatchObject({ props: { title: 'r2' } });

  // A row the page already holds gives its own title and emoji, whoever opens it.
  scena.store.set(channelPath('h', 'x-ahpd-col-ideas://'), { records: [{ id: 'r3', record: { title: 'Held idea', emoji: '🧪' } }] });
  await scena.commands.execute('ahp.openListRecord', { host: 'h', scheme: 'x-ahpd-col-ideas', id: 'r3' });
  expect(opened.mock.calls[2]![0]).toMatchObject({ props: { title: 'Held idea', icon: '🧪' } });
});
