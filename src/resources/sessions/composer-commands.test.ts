import { describe, expect, it } from 'vitest';
import type { MessageAttachment } from '@microsoft/agent-host-protocol';
import type { PickerAction } from '@softov/scena/types';
import { artifactItems, artifactRows, contextItems, modelItems, pullRequestItems, pullRequestRows, shellItems, shellRows, showsPill, typeTrigger, valueWords, type ChangedFile, type ComposerApi } from './composer-commands.js';

describe('valueWords', () => {
  it('reads plain values, lists and objects', () => {
    expect(valueWords(undefined)).toBe('default');
    expect(valueWords('ask')).toBe('ask');
    expect(valueWords([])).toBe('none');
    expect(valueWords(['Read', 'Edit'])).toBe('Read, Edit');
    expect(valueWords(['a', 'b', 'c'])).toBe('3 items');
    expect(valueWords({ allow: ['Bash', 'Read', 'Edit'], deny: [] })).toBe('allow 3 items');
    expect(valueWords({})).toBe('none');
  });
});

describe('showsPill', () => {
  it('leaves out a setting that holds nothing and cannot be changed', () => {
    expect(showsPill({ key: 'permissions', schema: { type: 'object', title: 'Permissions' }, value: {} })).toBe(false);
    expect(showsPill({ key: 'permissions', schema: { type: 'object', title: 'Permissions' }, value: { allow: ['Read'] } })).toBe(true);
    expect(showsPill({ key: 'mode', schema: { type: 'string', title: 'Mode', enum: ['ask', 'auto'] }, value: undefined })).toBe(true);
  });
});

describe('modelItems', () => {
  const models = [
    { id: 'pi/openai/gpt-6', name: 'openai/gpt-6' },
    { id: 'pi/anthropic/claude-opus-5.6', name: 'anthropic/claude-opus-5.6' },
    { id: 'pi/anthropic/claude-sonnet-5.6', name: 'anthropic/claude-sonnet-5.6' },
  ];
  const pick = () => () => undefined;
  const rows = (query: string) => (modelItems(models, 'pi/openai/gpt-6', query, pick) as Extract<PickerAction, { title: string }>[]);

  it('puts the agent\'s own default first and sorts the rest by name', () => {
    expect(rows('').map((one) => one.title)).toEqual([
      'Agent default',
      'anthropic/claude-opus-5.6',
      'anthropic/claude-sonnet-5.6',
      'openai/gpt-6',
    ]);
  });

  it('ticks the one the next message uses', () => {
    expect(rows('').filter((one) => one.active).map((one) => one.title)).toEqual(['openai/gpt-6']);
    expect((modelItems(models, undefined, '', pick) as Extract<PickerAction, { title: string }>[])[0]?.active).toBe(true);
  });

  it('keeps the models whose name or id holds the words, and drops the default with them', () => {
    expect(rows('opus').map((one) => one.title)).toEqual(['anthropic/claude-opus-5.6']);
    expect(rows('PI/ANTHROPIC').map((one) => one.title)).toEqual(['anthropic/claude-opus-5.6', 'anthropic/claude-sonnet-5.6']);
    expect(rows('nothing')).toEqual([]);
  });

  it('finds the default by its own words', () => {
    expect(rows('agent').map((one) => one.title)).toEqual(['Agent default']);
  });
});

describe('contextItems', () => {
  const api = (changed: ChangedFile[] = []): ComposerApi => ({
    models: () => [], model: () => undefined, setModel: () => undefined, options: () => [], setOption: () => undefined,
    running: () => false, stop: () => undefined, session: () => 'claude:/one', host: () => 'daemon', attach: () => undefined,
    type: () => undefined, upload: () => undefined, changed: () => changed,
    customAgents: () => [], customAgent: () => undefined, setCustomAgent: () => undefined, provider: () => 'claude',
  });
  // Every item is a row of its own, not a command.
  const rows = (items: PickerAction[]) => items as Extract<PickerAction, { title: string }>[];
  const titles = (items: PickerAction[]) => rows(items).map((one) => one.title.replace(/^\S+\s/, ''));
  const file = (name: string): ChangedFile => ({ title: name, description: 'src', attachment: { type: 'resource', label: name, uri: `file:///r/src/${name}` } as MessageAttachment });

  it('lists the items in order, with no changed file before a session exists', () => {
    expect(titles(contextItems(api(), [], 'No image on the clipboard'))).toEqual(['Files and folders', 'Upload', 'Image from clipboard', 'Sessions', 'Commands']);
  });

  it('greys the clipboard row with the reason, and enables it for an image', () => {
    const greyed = rows(contextItems(api(), [], 'The browser refused'))[2]!;
    expect(greyed.disabled).toBe(true);
    expect(greyed.description).toBe('The browser refused');
    const image = rows(contextItems(api(), [], new File([new Uint8Array(4)], 'clipboard.png', { type: 'image/png' })))[2]!;
    expect(image.disabled).toBeUndefined();
  });

  it('lists the changed files after the items, in their own group', () => {
    const items = rows(contextItems(api([file('a.ts'), file('b.ts')]), [], 'No image on the clipboard'));
    expect(items.slice(5).map((one) => [one.title, one.group])).toEqual([['a.ts', 'changed'], ['b.ts', 'changed']]);
  });
});

describe('typeTrigger', () => {
  it('puts / at the start of an empty box and @ at the caret, spaced from a word', () => {
    expect(typeTrigger('', 0, '/')).toEqual({ text: '/', caret: 1 });
    expect(typeTrigger('fix', 3, '@')).toEqual({ text: 'fix @', caret: 5 });
    expect(typeTrigger('fix ', 4, '@')).toEqual({ text: 'fix @', caret: 5 });
  });

  it('replaces an @ or / already at the caret, so choosing twice leaves one', () => {
    expect(typeTrigger('@', 1, '/')).toEqual({ text: '/', caret: 1 });
    expect(typeTrigger('@', 1, '@')).toEqual({ text: '@', caret: 1 });
    expect(typeTrigger('fix @src', 8, '/')).toEqual({ text: 'fix /', caret: 5 });
  });
});

describe('pullRequestItems', () => {
  const pullRequest = { url: 'https://github.com/example/repo/pull/248', repository: 'example/repo', number: '248' };
  const titles = (items: PickerAction[]): string[] => items.map((one) => ('title' in one ? one.title : one.commandId));

  it('offers Remove only for a recorded pull request on a host that removes artifacts', () => {
    const remove = (): void => undefined;
    expect(titles(pullRequestItems(pullRequest, true, remove))).toEqual(['Open on GitHub', 'Copy URL']);
    expect(titles(pullRequestItems({ ...pullRequest, artifactId: 'a1' }, false, remove))).toEqual(['Open on GitHub', 'Copy URL']);
    expect(titles(pullRequestItems({ ...pullRequest, artifactId: 'a1' }, true, remove))).toEqual(['Open on GitHub', 'Copy URL', 'Remove']);
  });

  it('removes the recorded artifact by its id, and names it for the question', () => {
    const removed: string[][] = [];
    const items = pullRequestItems({ ...pullRequest, artifactId: 'a1' }, true, (id, name) => removed.push([id, name]));
    const host = { closeMenu: () => undefined } as unknown as Parameters<Extract<PickerAction, { onSelect: unknown }>['onSelect']>[0];
    const last = items[2];
    if (last !== undefined && 'onSelect' in last) void last.onSelect(host);
    expect(removed).toEqual([['a1', pullRequest.url]]);
  });
});

describe('shellItems and shellRows', () => {
  const bare = { id: 's1', name: 'Dev server', command: 'pnpm dev', startedAt: Date.parse('2026-11-26T06:00:00Z'), canStop: true };
  const shell = { ...bare, terminal: 'ahp-terminal:/1' };
  const titles = (items: PickerAction[]): string[] => items.map((one) => ('title' in one ? one.title : one.commandId));
  const host = { closeMenu: () => undefined } as unknown as Parameters<Extract<PickerAction, { onSelect: unknown }>['onSelect']>[0];

  it('offers the terminal and Stop only where the shell has them', () => {
    const none = (): void => undefined;
    expect(titles(shellItems(shell, none, none))).toHaveLength(2);
    expect(titles(shellItems(bare, none, none))).toHaveLength(1);
    expect(titles(shellItems({ ...bare, canStop: false }, none, none))).toEqual([]);
  });

  it('opens the shell\'s terminal and stops it', () => {
    const opened: string[] = [];
    let stopped = 0;
    for (const item of shellItems(shell, (uri) => opened.push(uri), () => { stopped += 1; })) if ('onSelect' in item) void item.onSelect(host);
    expect(opened).toEqual(['ahp-terminal:/1']);
    expect(stopped).toBe(1);
  });

  it('names each shell with its command, and opens the one picked', () => {
    const picked: string[] = [];
    const [row] = shellRows([shell], shell.startedAt + 5000, (_host, one) => picked.push(one.id));
    expect(row !== undefined && 'title' in row ? row.title : undefined).toBe('Dev server');
    expect(row !== undefined && 'description' in row ? row.description : '').toContain('pnpm dev');
    if (row !== undefined && 'onSelect' in row) void row.onSelect(host);
    expect(picked).toEqual(['s1']);
  });
});

describe('pullRequestRows', () => {
  it('draws each row with its state\'s icon, and the plain glyph without a state', () => {
    const merged = { url: 'https://github.com/example/repo/pull/2', repository: 'example/repo', number: '2', state: 'merged' as const };
    const draft = { url: 'https://github.com/example/repo/pull/3', repository: 'example/repo', number: '3', state: 'open' as const, isDraft: true };
    const unknown = { url: 'https://github.com/example/repo/pull/1', repository: 'example/repo', number: '1' };
    const rows = pullRequestRows([merged, draft, unknown], () => undefined);
    const src = (one: PickerAction): string => decodeURIComponent('iconSrc' in one ? one.iconSrc ?? '' : '');
    expect(src(rows[0] as PickerAction)).toContain('#8957e5');
    expect(src(rows[1] as PickerAction)).toContain('#8b949e');
    expect(rows[2] !== undefined && 'icon' in rows[2] && rows[2].icon === '⎇').toBe(true);
  });
});

describe('artifactItems', () => {
  const titles = (items: PickerAction[]): string[] => items.map((one) => ('title' in one ? one.title : one.commandId));
  const at = { host: 'h', folder: 'file:///work', removes: true, remove: (): void => undefined, run: (): void => undefined };
  const file = { id: 'f', type: 'file' as const, label: 'Notes', isArtifact: true, uri: 'file:///work/docs/notes.md' };

  it('offers a file its open, both paths, a download and remove', () => {
    expect(titles(artifactItems(file, at))).toEqual(['Open', 'Copy Path', 'Copy Relative Path', 'Download', 'Remove Artifact notes.md from Session']);
  });

  it('leaves out the relative path for a file outside the folder, and remove on a host that cannot', () => {
    expect(titles(artifactItems({ ...file, uri: 'file:///elsewhere/notes.md' }, { ...at, removes: false }))).toEqual(['Open', 'Copy Path', 'Download']);
  });

  it('opens a website in a tab and copies its URL; a reference removes as a reference', () => {
    const site = { id: 's', type: 'website' as const, label: 'Preview', isArtifact: false, link: 'https://example.com/' };
    expect(titles(artifactItems(site, at))).toEqual(['Open in a new tab', 'Copy Website URL', 'Remove Reference Preview from Session']);
  });
});

describe('artifactRows', () => {
  it('puts each entry under its type, named as the list names it', () => {
    const rows = artifactRows([{ id: 'f', type: 'file', label: 'Notes', isArtifact: true, uri: 'file:///work/notes.md' }], () => undefined);
    expect(rows.map((one) => ('title' in one ? [one.title, one.group] : []))).toEqual([['notes.md', 'Files']]);
  });
});
