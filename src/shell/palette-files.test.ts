import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DirectoryEntry } from '@microsoft/agent-host-protocol';
import type { PickerAction, ReactiveStore, Scena } from '@softov/scena/types';

const request = vi.fn();
vi.mock('../bridges/data.js', () => ({
  ROOT: 'ahp-root:/',
  hostBridge: () => ({ request }),
  summaryPath: (host: string, resource: string) => `$/ahp/hosts/${host}/summaries/${encodeURIComponent(resource)}`,
  windowHost: () => 'daemon',
}));
vi.mock('../bridges/hosts.js', () => ({ everyHost: () => ['daemon'] }));
let recent: { host: string; uri: string }[] = [];
vi.mock('../resources/files/recent-files.js', () => ({ recentFiles: () => recent }));

const { fileFinder, fileQuery, fileScope, matchWalked, SKIPPED_FOLDERS, walkFolders } = await import('./palette-files.js');
const { selectedFolder } = await import('../resources/folders/selected.js');

/** A host whose folders are `tree`: each folder URI to its entries. */
function treeList(tree: Record<string, DirectoryEntry[]>): (uri: string) => Promise<DirectoryEntry[]> {
  return async (uri) => {
    const entries = tree[uri];
    if (entries === undefined) throw new Error(`not a folder: ${uri}`);
    return entries;
  };
}

const dir = (name: string): DirectoryEntry => ({ name, type: 'directory' });
const file = (name: string): DirectoryEntry => ({ name, type: 'file' });

/** A store that holds `values`. */
function storeOf(values: Record<string, unknown>): ReactiveStore {
  return { get: (path: string) => values[path] } as unknown as ReactiveStore;
}

const SESSION = { '$/ahp/activeSession': { host: 'daemon', resource: 'copilot:/s1' }, '$/ahp/hosts/daemon/summaries/copilot%3A%2Fs1': { resource: 'copilot:/s1', workingDirectories: ['file:///work'], defaultChat: 'copilot:/s1/chat' } };
const SELECTED_FILE = { '$/ahp/folders/selected': { host: 'other', key: 'file:///work/src/a.ts', uri: 'file:///work/src/a.ts', directory: false } };

beforeEach(() => {
  request.mockReset();
});

describe('fileQuery', () => {
  it('reads a word as a search, and a path or nothing as a folder to list', () => {
    expect(fileQuery('main')).toEqual({ kind: 'search', word: 'main' });
    expect(fileQuery('')).toEqual({ kind: 'path', path: '', absolute: false });
    expect(fileQuery('src/ma')).toEqual({ kind: 'path', path: 'src/ma', absolute: false });
    expect(fileQuery('/home/me/notes.md')).toEqual({ kind: 'path', path: '/home/me/notes.md', absolute: true });
    expect(fileQuery('C:\\Users\\me\\')).toEqual({ kind: 'path', path: 'C:/Users/me/', absolute: true });
  });
});

describe('fileScope', () => {
  it("takes the focused session's folder and chat first", () => {
    expect(fileScope(storeOf({ ...SESSION, ...SELECTED_FILE }))).toEqual({ host: 'daemon', folder: 'file:///work', chat: 'copilot:/s1/chat' });
  });

  it("takes the explorer's selected row with no session: a folder itself, a file's folder", () => {
    expect(fileScope(storeOf(SELECTED_FILE))).toEqual({ host: 'other', folder: 'file:///work/src' });
    expect(fileScope(storeOf({ '$/ahp/folders/selected': { host: 'other', key: 'k', uri: 'file:///work/src', directory: true } }))).toEqual({ host: 'other', folder: 'file:///work/src' });
  });

  it('is null with neither', () => {
    expect(fileScope(storeOf({}))).toBeNull();
  });
});

describe('selectedFolder', () => {
  it('keeps a root file in its root', () => {
    expect(selectedFolder({ host: 'h', key: 'k', uri: 'file:///a.md', directory: false })).toBe('file:///a.md');
    expect(selectedFolder({ host: 'h', key: 'k', uri: 'file:///w/a.md', directory: false })).toBe('file:///w');
  });
});

describe('walkFolders', () => {
  const tree = {
    'file:///w': [dir('src'), dir('node_modules'), dir('.git'), file('README.md')],
    'file:///w/src': [dir('deep'), file('main.ts')],
    'file:///w/src/deep': [dir('deeper'), file('a.ts')],
    'file:///w/src/deep/deeper': [file('b.ts')],
    'file:///w/node_modules': [file('never.js')],
  };

  it('lists breadth first, folders first, and never enters the skipped folders', async () => {
    const list = vi.fn(treeList(tree));
    const found = await walkFolders(list, 'file:///w');
    expect(found.map((one) => one.path)).toEqual(['src', 'README.md', 'src/deep', 'src/main.ts', 'src/deep/deeper', 'src/deep/a.ts', 'src/deep/deeper/b.ts']);
    expect(list).not.toHaveBeenCalledWith('file:///w/node_modules');
    expect(list).not.toHaveBeenCalledWith('file:///w/.git');
    expect(SKIPPED_FOLDERS.has('node_modules')).toBe(true);
  });

  it('stops at the depth and the entry limits', async () => {
    expect((await walkFolders(treeList(tree), 'file:///w', { depth: 2, entries: 100 })).map((one) => one.path)).toEqual(['src', 'README.md', 'src/deep', 'src/main.ts']);
    expect(await walkFolders(treeList(tree), 'file:///w', { depth: 9, entries: 3 })).toHaveLength(3);
  });

  it('leaves out a folder the host cannot read', async () => {
    const found = await walkFolders(treeList({ 'file:///w': [dir('locked'), file('a.md')] }), 'file:///w');
    expect(found.map((one) => one.path)).toEqual(['locked', 'a.md']);
  });
});

describe('matchWalked', () => {
  const entries = [
    { name: 'domain.ts', uri: 'u1', path: 'src/domain.ts', folder: false },
    { name: 'main.ts', uri: 'u2', path: 'src/deep/main.ts', folder: false },
    { name: 'main.ts', uri: 'u3', path: 'main.ts', folder: false },
    { name: 'x.ts', uri: 'u4', path: 'mains/x.ts', folder: false },
    { name: 'Main', uri: 'u5', path: 'Main', folder: true },
  ];

  it('ranks the whole name, then its start, then a name holding it, then a path holding it', () => {
    expect(matchWalked(entries, 'main').map((one) => one.uri)).toEqual(['u5', 'u3', 'u2', 'u1', 'u4']);
    expect(matchWalked(entries, 'MAIN.ts').map((one) => one.uri)).toEqual(['u3', 'u2', 'u1']);
    expect(matchWalked(entries, 'zzz')).toEqual([]);
  });
});

describe('fileFinder', () => {
  const execute = vi.fn();
  const scenaWith = (values: Record<string, unknown>): Scena => ({ store: storeOf(values), commands: { execute } }) as unknown as Scena;
  const live = (): AbortSignal => new AbortController().signal;
  const pick = (row: PickerAction | undefined): { keepOpen: ReturnType<typeof vi.fn>; closeMenu: ReturnType<typeof vi.fn> } => {
    const ctx = { keepOpen: vi.fn(), closeMenu: vi.fn() };
    if (row !== undefined && 'onSelect' in row) void row.onSelect(ctx as never);
    return ctx;
  };
  const titles = (rows: PickerAction[] | null): string[] => (rows ?? []).map((row) => ('title' in row ? row.title : row.commandId));

  beforeEach(() => {
    execute.mockReset();
    recent = [];
  });

  it('puts the recent files that match first, once, and opens a file at the line after its name', async () => {
    recent = [{ host: 'daemon', uri: 'file:///work/src/main.ts' }, { host: 'daemon', uri: 'file:///work/other.ts' }];
    request.mockResolvedValue({ items: [
      { insertText: '@src/main.css', attachment: { type: 'resource', uri: 'file:///work/src/main.css' } },
      { insertText: '@src/main.ts', attachment: { type: 'resource', uri: 'file:///work/src/main.ts' } },
    ] });
    const rows = await fileFinder(scenaWith(SESSION), { setSearch: vi.fn() }).rows('main:42', live());
    expect(request).toHaveBeenCalledWith('completions', { kind: 'userMessage', channel: 'copilot:/s1/chat', text: '@main', offset: 5 });
    expect(titles(rows)).toEqual(['main.ts', 'main.css']);
    pick(rows?.[0]);
    expect(execute).toHaveBeenCalledWith('ahp.openFile', { host: 'daemon', uri: 'file:///work/src/main.ts', line: 42 });
    pick(rows?.[1]);
    expect(execute).toHaveBeenCalledWith('ahp.openFile', { host: 'daemon', uri: 'file:///work/src/main.css', line: 42 });
  });

  it("asks the session's chat for a word, and opens a picked file on the session's host", async () => {
    request.mockResolvedValue({ items: [{ insertText: '@src/main.ts', attachment: { type: 'resource', uri: 'file:///work/src/main.ts' } }] });
    const rows = await fileFinder(scenaWith(SESSION), { setSearch: vi.fn() }).rows('main', live());
    expect(request).toHaveBeenCalledWith('completions', { kind: 'userMessage', channel: 'copilot:/s1/chat', text: '@main', offset: 5 });
    expect(titles(rows)).toEqual(['main.ts']);
    const ctx = pick(rows?.[0]);
    expect(ctx.closeMenu).toHaveBeenCalled();
    expect(execute).toHaveBeenCalledWith('ahp.openFile', { host: 'daemon', uri: 'file:///work/src/main.ts' });
  });

  it('walks the folder once when the host has no completions, and filters each keystroke', async () => {
    request.mockImplementation(async (method: string, params: { uri: string }) => {
      if (method === 'completions') throw new Error('no completions');
      if (params.uri === 'file:///work') return { entries: [dir('src'), file('readme.md')] };
      if (params.uri === 'file:///work/src') return { entries: [file('main.ts')] };
      throw new Error('not a folder');
    });
    const finder = fileFinder(scenaWith(SESSION), { setSearch: vi.fn() });
    expect(titles(await finder.rows('main', live()))).toEqual(['main.ts']);
    expect(titles(await finder.rows('read', live()))).toEqual(['readme.md']);
    expect(request.mock.calls.filter(([method]) => method === 'completions')).toHaveLength(1);
    expect(request.mock.calls.filter(([method]) => method === 'resourceList')).toHaveLength(2);
  });

  it('walks a folder that a row names, by writing its path into the field', async () => {
    request.mockResolvedValue({ entries: [dir('src'), file('a.md')] });
    const setSearch = vi.fn();
    const rows = await fileFinder(scenaWith(SELECTED_FILE), { setSearch }).rows('', live());
    expect(request).toHaveBeenCalledWith('resourceList', { channel: 'ahp-root:/', uri: 'file:///work/src' });
    expect(titles(rows)).toEqual(['src/', 'a.md']);
    const ctx = pick(rows?.[0]);
    expect(ctx.keepOpen).toHaveBeenCalled();
    expect(setSearch).toHaveBeenCalledWith('/work/src/src/');
    pick(rows?.[1]);
    expect(execute).toHaveBeenCalledWith('ahp.openFile', { host: 'other', uri: 'file:///work/src/a.md' });
  });

  it('opens a typed path on the window host with nothing in scope, the file named in full first', async () => {
    request.mockResolvedValue({ entries: [dir('notes.md.d'), file('notes.md')] });
    const rows = await fileFinder(scenaWith({}), { setSearch: vi.fn() }).rows('/home/me/notes.md', live());
    expect(request).toHaveBeenCalledWith('resourceList', { channel: 'ahp-root:/', uri: 'file:///home/me/' });
    expect(titles(rows)).toEqual(['notes.md', 'notes.md.d/']);
    pick(rows?.[0]);
    expect(execute).toHaveBeenCalledWith('ahp.openFile', { host: 'daemon', uri: 'file:///home/me/notes.md' });
  });

  it('asks for a path when nothing is in scope', async () => {
    const rows = await fileFinder(scenaWith({}), { setSearch: vi.fn() }).rows('main', live());
    expect(rows).toHaveLength(1);
    expect(rows?.[0]).toMatchObject({ disabled: true });
    expect(request).not.toHaveBeenCalled();
  });

  it('gives nothing for a word whose keystroke was overtaken', async () => {
    const stop = new AbortController();
    const pending = fileFinder(scenaWith(SESSION), { setSearch: vi.fn() }).rows('main', stop.signal);
    stop.abort();
    expect(await pending).toBeNull();
    expect(request).not.toHaveBeenCalled();
  });
});
