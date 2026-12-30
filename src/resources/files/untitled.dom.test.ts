// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';

const writeResource = vi.fn();
vi.mock('../../bridges/data.js', () => ({
  ahpPaths: (host: string) => ({ defaultDirectory: `$/hosts/${host}/defaultDirectory` }),
  hostBridge: () => ({ writeResource }),
  summaryPath: (host: string, resource: string) => `$/hosts/${host}/summaries/${encodeURIComponent(resource)}`,
  windowHost: () => 'daemon',
}));
const askFolder = vi.fn();
const askName = vi.fn();
vi.mock('../folders/pick.js', () => ({ askFolder: (options: unknown) => askFolder(options) }));
vi.mock('../folders/ask.js', () => ({ askName: (options: unknown) => askName(options) }));
const failed = vi.fn();
vi.mock('../../shell/notify/index.js', () => ({ failed: (...args: unknown[]) => failed(...args) }));
vi.mock('../folders/actions.js', () => ({ markStale: vi.fn() }));

const untitled = await import('./untitled.js');
const { saveUntitled } = await import('./untitled-save.js');

beforeEach(() => {
  localStorage.clear();
  writeResource.mockReset();
  askFolder.mockReset();
  askName.mockReset();
  failed.mockReset();
});
afterEach(() => {
  document.body.innerHTML = '';
});

describe('an untitled tab', () => {
  it('is named and keyed by a number one more than the highest kept', () => {
    expect(untitled.nextUntitled('daemon')).toBe(1);
    untitled.keepUntitled('daemon', 1, '');
    untitled.keepUntitled('daemon', 4, 'notes');
    expect(untitled.nextUntitled('daemon')).toBe(5);
    expect(untitled.untitledTabOf(untitled.untitledTabKey('my:host', 3))).toEqual({ host: 'my:host', n: 3 });
    expect(untitled.untitledTabOf('file:daemon:FilePage:file:///a')).toBeUndefined();
  });

  it('keeps its text across a reload, and forgets it once dropped', () => {
    untitled.keepUntitled('daemon', 7, 'draft');
    expect(JSON.parse(localStorage.getItem('ahpw.untitled') ?? '{}')).toEqual({ 7: 'draft' });
    expect(untitled.readUntitled('daemon', 7)).toBe('draft');
    untitled.dropUntitled('daemon', 7);
    expect(localStorage.getItem('ahpw.untitled')).toBeNull();
    expect(untitled.readUntitled('daemon', 7)).toBe('');
    // A write that waited for a rest, after the tab closed, keeps nothing.
    untitled.keepUntitled('daemon', 7, 'late');
    expect(localStorage.getItem('ahpw.untitled')).toBeNull();
  });

  it('reads the text it holds now before the browser has it', () => {
    untitled.keepUntitled('daemon', 9, 'a');
    untitled.holdUntitled('daemon', 9, 'ab');
    expect(untitled.readUntitled('daemon', 9)).toBe('ab');
  });

  it('opens in main on the focused session\'s host, else the window\'s', () => {
    const scena = createScena();
    untitled.openUntitled(scena);
    scena.store.set('$/ahp/activeSession' as never, { host: 'other', resource: 'ahp-session:/s' });
    untitled.openUntitled(scena);
    // Outside a window with every host, the browser key is the window's, so the numbers go on.
    expect(scena.surfaces.listAt('main').map((mount) => mount.key)).toEqual(['untitled:daemon:1', 'untitled:other:2']);
  });

  it('forgets the text of a tab that closes, not of one that moves', async () => {
    const scena = createScena();
    const watch = untitled.forgetClosedUntitled(scena);
    untitled.openUntitled(scena, 'daemon');
    untitled.openUntitled(scena, 'daemon');
    untitled.keepUntitled('daemon', 1, 'one');
    untitled.keepUntitled('daemon', 2, 'two');
    scena.surfaces.move({ key: 'untitled:daemon:1', toSurface: 'sidebar:right' });
    scena.surfaces.close('untitled:daemon:2');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(untitled.readUntitled('daemon', 1)).toBe('one');
    expect(JSON.parse(localStorage.getItem('ahpw.untitled') ?? '{}')).toEqual({ 1: 'one' });
    watch.dispose();
  });
});

describe('the main strip', () => {
  it('takes a double click on its empty part only, in main', () => {
    document.body.innerHTML = `
      <div data-surface="main"><div class="tab-bar"><div class="tab-bar__strip" id="main"><div class="tab-bar__tab" id="tab"></div></div></div></div>
      <div data-surface="sidebar:right"><div class="tab-bar__strip" id="side"></div></div>`;
    expect(untitled.onMainStrip(document.getElementById('main'))).toBe(true);
    expect(untitled.onMainStrip(document.getElementById('tab'))).toBe(false);
    expect(untitled.onMainStrip(document.getElementById('side'))).toBe(false);
  });
});

describe('the first save', () => {
  it('asks a folder from the session\'s folder, then a name, and writes only a new file', async () => {
    const scena = createScena();
    scena.store.set('$/hosts/daemon/defaultDirectory' as never, 'file:///home/me');
    scena.store.set('$/ahp/activeSession' as never, { host: 'daemon', resource: 'ahp-session:/s' });
    scena.store.set(`$/hosts/daemon/summaries/${encodeURIComponent('ahp-session:/s')}` as never, { workingDirectories: ['file:///work/app'] });
    askFolder.mockResolvedValue('/work/app/docs');
    askName.mockResolvedValue('notes.md');
    writeResource.mockResolvedValue(undefined);
    expect(await saveUntitled(scena, 'daemon', 'hello')).toBe('file:///work/app/docs/notes.md');
    expect(askFolder.mock.calls[0]![0]).toMatchObject({ host: 'daemon', start: '/work/app/', home: '/home/me' });
    expect(writeResource).toHaveBeenCalledWith('file:///work/app/docs/notes.md', 'hello', 'utf-8', true);
  });

  it('writes nothing when a question is turned down, and says why the host refused', async () => {
    const scena = createScena();
    askFolder.mockResolvedValue(null);
    expect(await saveUntitled(scena, 'daemon', 'x')).toBeNull();
    expect(askName).not.toHaveBeenCalled();

    askFolder.mockResolvedValue('/tmp');
    askName.mockResolvedValue('taken.txt');
    writeResource.mockRejectedValue(new Error('exists'));
    expect(await saveUntitled(scena, 'daemon', 'x')).toBeNull();
    expect(failed).toHaveBeenCalledOnce();
  });
});
