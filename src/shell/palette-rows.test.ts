import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PickerAction, Scena } from '@softov/scena/types';

let recent: { host: string; uri: string }[] = [];
vi.mock('../resources/files/recent-files.js', () => ({ recentFiles: () => recent }));

const { modeRows } = await import('./palette-rows.js');
const { paletteMode } = await import('./palette-mode.js');

const execute = vi.fn();
const scena = { commands: { execute } } as unknown as Scena;
const titles = (rows: PickerAction[]): string[] => rows.map((row) => ('title' in row ? row.title : row.commandId));
const pick = (row: PickerAction | undefined): { keepOpen: ReturnType<typeof vi.fn>; closeMenu: ReturnType<typeof vi.fn> } => {
  const ctx = { keepOpen: vi.fn(), closeMenu: vi.fn() };
  if (row !== undefined && 'onSelect' in row) void row.onSelect(ctx as never);
  return ctx;
};

function palette(over: Partial<Parameters<typeof modeRows>[2]> = {}): Parameters<typeof modeRows>[2] {
  return { start: false, found: null, activeFile: undefined, setSearch: vi.fn(), setStart: vi.fn(), ...over };
}

beforeEach(() => {
  execute.mockReset();
  recent = [];
});

describe('modeRows', () => {
  it('shows nothing in the empty files mode the first time', () => {
    expect(modeRows(scena, paletteMode(''), palette())).toEqual([]);
  });

  it('shows the recent files in the empty files mode, and opens one', () => {
    recent = [{ host: 'daemon', uri: 'file:///work/a.ts' }];
    const rows = modeRows(scena, paletteMode(''), palette());
    expect(titles(rows)).toEqual(['a.ts']);
    pick(rows[0]);
    expect(execute).toHaveBeenCalledWith('ahp.openFile', { host: 'daemon', uri: 'file:///work/a.ts' });
  });

  it('shows the modes over the recent files when opened from the search box', () => {
    recent = [{ host: 'daemon', uri: 'file:///work/a.ts' }];
    const rows = modeRows(scena, paletteMode(''), palette({ start: true }));
    expect(rows).toHaveLength(6);
    expect(rows.slice(0, 5).map((row) => ('keys' in row ? row.keys : undefined))).toEqual(['ctrl+p', 'ctrl+shift+p', undefined, undefined, undefined]);
    expect(titles(rows)[5]).toBe('a.ts');
  });

  it('writes a prefix into the box from a mode row and keeps the palette open', () => {
    const one = palette({ start: true });
    const rows = modeRows(scena, paletteMode(''), one);
    const ctx = pick(rows[1]);
    expect(ctx.keepOpen).toHaveBeenCalled();
    expect(one.setSearch).toHaveBeenCalledWith('>');
    expect(one.setStart).toHaveBeenCalledWith(false);
  });

  it('opens a new session from the search box', () => {
    const rows = modeRows(scena, paletteMode(''), palette({ start: true }));
    const ctx = pick(rows[3]);
    expect(ctx.closeMenu).toHaveBeenCalled();
    expect(execute).toHaveBeenCalledWith('ahp.newSession', { place: 'main' });
  });

  it('lists every prefix for ?', () => {
    const rows = modeRows(scena, paletteMode('?'), palette());
    expect(rows.map((row) => ('description' in row ? row.description : ''))).toEqual(['', ':', '@', '%', '>']);
  });

  it('says there are no symbols for @ and no text search for %', () => {
    for (const box of ['@', '@foo', '%', '%needle']) {
      const rows = modeRows(scena, paletteMode(box), palette());
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ disabled: true });
    }
  });

  it('moves the active file to the line after :', () => {
    const rows = modeRows(scena, paletteMode(':42'), palette({ activeFile: { host: 'daemon', uri: 'file:///work/a.ts' } }));
    pick(rows[0]);
    expect(execute).toHaveBeenCalledWith('ahp.openFile', { host: 'daemon', uri: 'file:///work/a.ts', line: 42 });
  });

  it('asks for a file or a number when : has neither', () => {
    expect(modeRows(scena, paletteMode(':42'), palette())[0]).toMatchObject({ disabled: true });
    expect(modeRows(scena, paletteMode(':'), palette({ activeFile: { host: 'daemon', uri: 'file:///a' } }))[0]).toMatchObject({ disabled: true });
  });
});
