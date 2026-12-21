import type { MessageAttachment } from '@microsoft/agent-host-protocol';
import { describe, expect, it } from 'vitest';
import { mediaAttachmentOf, mediaDataUrlOf } from './media-attachments.js';

const as = (value: Record<string, unknown>): MessageAttachment => value as unknown as MessageAttachment;

describe('mediaAttachmentOf', () => {
  it('recognises audio and video attachments by contentType, including codec parameters', () => {
    expect(mediaAttachmentOf(as({
      type: 'resource',
      uri: 'messaging-media://abc/audio.ogg',
      label: 'audio.ogg',
      contentType: 'audio/ogg; codecs=opus',
      displayKind: 'document',
    }), 't1:0')).toEqual({
      key: 't1:0',
      kind: 'audio',
      label: 'audio.ogg',
      contentType: 'audio/ogg; codecs=opus',
      uri: 'messaging-media://abc/audio.ogg',
    });

    expect(mediaAttachmentOf(as({
      type: 'resource',
      uri: 'messaging-media://abc/clip.mp4',
      label: 'clip.mp4',
      contentType: 'video/mp4',
    }), 't1:1')).toEqual({
      key: 't1:1',
      kind: 'video',
      label: 'clip.mp4',
      contentType: 'video/mp4',
      uri: 'messaging-media://abc/clip.mp4',
    });
  });

  it('falls back to file extension when contentType is omitted, and handles embeddedResource data', () => {
    expect(mediaAttachmentOf(as({
      type: 'resource',
      uri: 'file:///tmp/voice.mp3',
      label: 'voice.mp3',
    }), 't2:0')).toMatchObject({ kind: 'audio', contentType: 'audio/mpeg', uri: 'file:///tmp/voice.mp3' });

    const embedded = mediaAttachmentOf(as({
      type: 'embeddedResource',
      label: 'note.wav',
      contentType: 'audio/wav',
      data: 'UklGRg==',
    }), 't2:1');
    expect(embedded).toMatchObject({ kind: 'audio', contentType: 'audio/wav', data: 'UklGRg==' });
    expect(mediaDataUrlOf(embedded!)).toBe('data:audio/wav;base64,UklGRg==');
  });

  it('ignores images, plain documents, and directories', () => {
    expect(mediaAttachmentOf(as({ type: 'resource', uri: 'file:///a.png', contentType: 'image/png' }), 't3:0')).toBeUndefined();
    expect(mediaAttachmentOf(as({ type: 'resource', uri: 'file:///notes.pdf', contentType: 'application/pdf' }), 't3:1')).toBeUndefined();
    expect(mediaAttachmentOf(as({ type: 'resource', uri: 'file:///dir.mp3', displayKind: 'directory' }), 't3:2')).toBeUndefined();
  });
});
