import { describe, expect, it } from 'vitest';
import type { MessageAttachment } from '@microsoft/agent-host-protocol';
import { pictureOf, picturesOf } from './pictures.js';

const as = (value: object): MessageAttachment => value as MessageAttachment;

describe('pictureOf', () => {
  it('takes a picture by its own type, ahpd\'s snapshot tag, or its extension', () => {
    expect(pictureOf(as({ type: 'embeddedResource', label: 'a.png', data: 'AAAA', contentType: 'image/png' }), 'k')).toEqual({ key: 'k', label: 'a.png', contentType: 'image/png', data: 'AAAA' });
    expect(pictureOf(as({ type: 'resource', label: 'shot', uri: 'file:///tmp/x', _meta: { 'vscode.agentHost.snapshotAttachment': { contentType: 'image/jpeg' } } }), 'k')).toMatchObject({ contentType: 'image/jpeg', uri: 'file:///tmp/x' });
    expect(pictureOf(as({ type: 'resource', label: 'b', uri: 'file:///tmp/b.WEBP' }), 'k')).toMatchObject({ contentType: 'image/webp' });
  });

  it('takes nothing else: a document, a folder, a text type', () => {
    expect(pictureOf(as({ type: 'resource', label: 'r', uri: 'file:///tmp/readme.md' }), 'k')).toBeUndefined();
    expect(pictureOf(as({ type: 'resource', label: 'd', uri: 'file:///tmp/pics.png', displayKind: 'directory' }), 'k')).toBeUndefined();
    expect(pictureOf(as({ type: 'embeddedResource', label: 'n.png', data: 'AAAA', contentType: 'text/plain' }), 'k')).toBeUndefined();
  });
});

describe('picturesOf', () => {
  it('lists a chat\'s pictures in order, each keyed by its turn and place', () => {
    const turns = [
      { id: 't1', message: { attachments: [as({ type: 'resource', label: 'doc', uri: 'file:///a.md' }), as({ type: 'resource', label: 'one', uri: 'file:///one.png' })] } },
      { id: 't2', message: {} },
      { id: 't3', message: { attachments: [as({ type: 'resource', label: 'two', uri: 'file:///two.gif' })] } },
    ];
    expect(picturesOf(turns).map((one) => [one.key, one.label])).toEqual([['t1:1', 'one'], ['t3:0', 'two']]);
  });
});
