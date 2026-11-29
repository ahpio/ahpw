import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NO_OFFERS } from '../../bridges/offers.js';

const usageGroups = vi.hoisted(() => vi.fn());

vi.mock('../../bridges/usage.js', async (actual) => ({ ...await actual<typeof import('../../bridges/usage.js')>(), usageGroups }));

const { itemsOf } = await import('./Explorer.js');

const RANGE = { from: '2026-11-01', until: '2026-11-29' };
const TAGGED = { ...NO_OFFERS, tags: true as const };

beforeEach(() => {
  usageGroups.mockReset();
});

describe('usage by tag', () => {
  it('gives a host without tags one row saying so, and asks it nothing', async () => {
    const items = await itemsOf('h', NO_OFFERS, 'month', RANGE, ['user', 'tag']);
    expect(items).toEqual([{ host: 'h', key: 'untagged', name: 'This host has no tags', kind: 'user+tag', total: {}, untagged: true }]);
    expect(usageGroups).not.toHaveBeenCalled();
  });

  it('lists a row per tag and None for the untagged, none of them opening a pool', async () => {
    usageGroups.mockResolvedValue([
      { keys: { tag: 'work' }, names: {}, total: { usd: 41.2 } },
      { keys: {}, names: {}, total: { usd: 3.05 } },
    ]);
    const items = await itemsOf('h', TAGGED, 'month', RANGE, ['tag']);
    expect(items.map((one) => one.name)).toEqual(['work', 'None']);
    expect(items.every((one) => one.pool === undefined)).toBe(true);
  });

  it('still opens the pool of a row by one other key', async () => {
    usageGroups.mockResolvedValue([{ keys: { user: 'user:ana' }, names: { user: 'ana' }, total: {} }]);
    const items = await itemsOf('h', TAGGED, 'month', RANGE, ['user']);
    expect(items[0]?.pool).toBe('user:ana');
  });
});
