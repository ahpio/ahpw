import { describe, expect, it } from 'vitest';
import { createScena } from '@softov/scena/core';
import { attachmentMenu, pictureMenu } from './picture-menu.js';

/** A row's title and what it does, as the menu draws it. */
const rows = (items: ReturnType<typeof pictureMenu>) => items as { title: string; onSelect?: (menu: never) => void }[];

const onFile = { key: 't:0', label: 'shot.png', contentType: 'image/png', uri: 'file:///tmp/shot.png' };
const carried = { key: 't:1', label: 'pasted.png', contentType: 'image/png', data: 'AAAA' };

describe("a picture's menu", () => {
  it('has Open in a tab, Download, Copy image and Copy path for a picture on the host', () => {
    expect(rows(pictureMenu(createScena(), 'h', onFile)).map((row) => row.title)).toEqual(['Open in a tab', 'Download', 'Copy image', 'Copy path']);
  });

  it('has no Open in a tab and no Copy path for a picture the message carries', () => {
    expect(rows(pictureMenu(createScena(), 'h', carried)).map((row) => row.title)).toEqual(['Download', 'Copy image']);
  });

  it('opens the file in a tab on its host', async () => {
    const scena = createScena();
    const asked: unknown[] = [];
    scena.commands.register({ id: 'ahp.openFile', title: 'Open', run: (_ctx, args) => { asked.push(args); } });
    const open = rows(pictureMenu(scena, 'h', onFile)).find((row) => row.title === 'Open in a tab')!;
    open.onSelect?.({ closeMenu: () => {} } as never);
    await new Promise((done) => setTimeout(done, 0));
    expect(asked).toEqual([{ uri: 'file:///tmp/shot.png', host: 'h' }]);
  });

  it("has a file's Open as rows from its kind's viewers, and no Copy image", () => {
    const scena = createScena();
    for (const [component, title, selector] of [['FilePage', 'Text', undefined], ['MarkdownPage', 'Markdown', "$/resource/ext == 'md'"]] as const) {
      scena.components.register({ component, renderer: { kind: 'react', load: async () => ({ default: () => null }) }, opens: { kind: 'ahp-file', title, ...(selector === undefined ? {} : { selector }) } } as never);
    }
    const titles = rows(attachmentMenu(scena, 'h', { label: 'README.md', contentType: 'text/markdown', uri: 'file:///r/README.md', picture: false })).map((row) => row.title);
    expect(titles[0]).toBe('Open in a tab');
    expect(titles.some((title) => title.includes('Markdown'))).toBe(true);
    expect(titles).toContain('Download');
    expect(titles).toContain('Copy path');
    expect(titles).not.toContain('Copy image');
  });
});
