import { describe, expect, it } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ahpPaths, windowHost } from '../../bridges/data.js';
import { NO_OFFERS } from '../../bridges/offers.js';
import { registerUsage } from './index.js';

/** The Group menu's values, as it lists them on a host with the offers given. */
function groupsOn(tags: boolean): string[] {
  const scena = createScena();
  scena.store.set(ahpPaths(windowHost()).offers, { ...NO_OFFERS, ...(tags ? { tags: true as const } : {}) });
  registerUsage(scena);
  return scena.commands.list({ slot: 'usage:group', enabled: true }).map((one) => one.id.replace('usage.group.', ''));
}

describe('the Group menu', () => {
  it('offers By tag on a host that keeps tags', () => {
    expect(groupsOn(true)).toEqual(['user', 'team', 'project', 'tag']);
  });

  it('leaves By tag out on a host without tags', () => {
    expect(groupsOn(false)).toEqual(['user', 'team', 'project']);
  });
});
