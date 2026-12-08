import { describe, expect, it, vi } from 'vitest';
import type { ListedPlugin } from '../../bridges/plugins.js';
import { byPath, newerFitting, versionItems, versionsEntry, versionsInstall, type VersionWords } from './versions.js';

const LIST = 'https://example.com/plugins.json';

const listed = (extra: Partial<ListedPlugin> = {}): ListedPlugin => ({
  id: 'web',
  source: '@ahpd/web',
  marketplace: LIST,
  versions: [
    { version: '0.11.0', sdk: '>=0.17.0', fits: false },
    { version: '0.10.2', sdk: '>=0.16.0', fits: true },
    { version: '0.10.1', sdk: '>=0.16.0', fits: true, deprecated: 'breaks the composer' },
    { version: '0.9.0', sdk: '>=0.15.0 <0.16.0-0', fits: false },
  ],
  installed: { id: 'web', version: '0.9.0', marketplace: LIST },
  ...extra,
});

const WORDS: VersionWords = { running: 'Running', fits: 'Fits', notFits: (sdk) => `Needs ${sdk ?? '?'}`, deprecated: (why) => `Deprecated: ${why}` };

describe('byPath', () => {
  it('is a source that names a path', () => {
    for (const source of ['./bot', '../bot', '/opt/bot', '~/bot', 'file:///opt/bot', 'C:\\bot', 'D:/bot']) expect(byPath(source)).toBe(true);
    expect(byPath({ source: './bot', grants: [] })).toBe(true);
  });

  it('is not a package, a git spec or a URL npm installed', () => {
    for (const source of ['@ahpd/web', 'webhook', 'github:example/weather', 'git+ssh://git@host/x.git', 'https://example.com/x.tgz']) expect(byPath(source)).toBe(false);
    expect(byPath({ name: '@ahpd/bot' })).toBe(false);
  });
});

describe('versionsInstall', () => {
  it('takes an npm source and not a github: one', () => {
    expect(versionsInstall(listed())).toBe(true);
    expect(versionsInstall(listed({ source: 'github:example/weather' }))).toBe(false);
  });
});

describe('versionsEntry', () => {
  it('takes the entry the plugin was installed from, else one that lists it while it came from no list', () => {
    const own = listed();
    const other = listed({ marketplace: 'https://other.example/list.json', installed: { id: 'web', version: '0.9.0', marketplace: LIST } });
    const loose = listed({ marketplace: 'https://loose.example/list.json', installed: { id: 'web', version: '0.9.0' } });
    expect(versionsEntry([other, own], 'web')).toBe(own);
    expect(versionsEntry([other, loose], 'web')).toBe(loose);
    expect(versionsEntry([other], 'web')).toBeUndefined();
    expect(versionsEntry([own], 'bot')).toBeUndefined();
  });
});

describe('newerFitting', () => {
  it('is the newest version above the running one that fits and is not deprecated', () => {
    expect(newerFitting(listed())).toBe('0.10.2');
  });

  it('is nothing at the newest that fits, for a running version the list lacks, or with no fits', () => {
    expect(newerFitting(listed({ installed: { id: 'web', version: '0.10.2' } }))).toBeUndefined();
    expect(newerFitting(listed({ installed: { id: 'web', version: '0.8.0' } }))).toBeUndefined();
    expect(newerFitting(listed({ versions: [{ version: '0.10.2' }, { version: '0.9.0' }] }))).toBeUndefined();
  });

  it('reads the row\'s version when the entry does not say it', () => {
    expect(newerFitting(listed({ installed: { id: 'web' } }), '0.9.0')).toBe('0.10.2');
  });
});

describe('versionItems', () => {
  it('lists every version newest first, each marked, with the running one and an unfitting one not to be picked', () => {
    const pick = vi.fn();
    const items = versionItems(listed(), '0.9.0', WORDS, pick);
    expect(items.map((one) => ('title' in one ? [one.title, one.description, one.active, one.disabled] : []))).toEqual([
      ['0.11.0', 'Needs >=0.17.0', false, true],
      ['0.10.2', 'Fits', false, false],
      ['0.10.1', 'Fits \u{00B7} Deprecated: breaks the composer', false, false],
      ['0.9.0', 'Running \u{00B7} Needs >=0.15.0 <0.16.0-0', true, true],
    ]);
    const [, fits] = items;
    const closeMenu = vi.fn();
    if (fits !== undefined && 'onSelect' in fits) void fits.onSelect({ closeMenu } as never);
    expect(closeMenu).toHaveBeenCalled();
    expect(pick).toHaveBeenCalledWith('0.10.2');
  });

  it('marks nothing about fitting where the host sends no fits', () => {
    const [item] = versionItems(listed({ versions: [{ version: '1.0.0' }] }), undefined, WORDS, vi.fn());
    expect(item !== undefined && 'title' in item ? [item.description, item.disabled] : []).toEqual([undefined, false]);
  });
});
