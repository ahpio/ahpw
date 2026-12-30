import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_RECENT, recentFiles, recordRecentFile } from './recent-files.js';

const held = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (key: string) => held.get(key) ?? null, setItem: (key: string, value: string) => { held.set(key, value); } });

beforeEach(() => {
  held.clear();
});

describe('recent files', () => {
  it('holds none at first', () => {
    expect(recentFiles()).toEqual([]);
  });

  it('puts the newest first, and moves a file opened again to the front', () => {
    recordRecentFile({ host: 'h', uri: 'file:///a' });
    recordRecentFile({ host: 'h', uri: 'file:///b' });
    recordRecentFile({ host: 'h', uri: 'file:///a' });
    expect(recentFiles()).toEqual([{ host: 'h', uri: 'file:///a' }, { host: 'h', uri: 'file:///b' }]);
  });

  it('keeps the same file on two hosts apart', () => {
    recordRecentFile({ host: 'h1', uri: 'file:///a' });
    recordRecentFile({ host: 'h2', uri: 'file:///a' });
    expect(recentFiles()).toHaveLength(2);
  });

  it('keeps at most MAX_RECENT files', () => {
    for (let i = 0; i < MAX_RECENT + 5; i++) recordRecentFile({ host: 'h', uri: `file:///${i}` });
    const kept = recentFiles();
    expect(kept).toHaveLength(MAX_RECENT);
    expect(kept[0]!.uri).toBe(`file:///${MAX_RECENT + 4}`);
  });

  it('reads a broken entry as no files', () => {
    recordRecentFile({ host: 'h', uri: 'file:///a' });
    const key = [...held.keys()].find((one) => one.includes('ahpw.recentFiles'))!;
    held.set(key, '{broken');
    expect(recentFiles()).toEqual([]);
  });
});
