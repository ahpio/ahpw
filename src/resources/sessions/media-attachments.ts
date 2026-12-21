import type { MessageAttachment } from '@microsoft/agent-host-protocol';
import { AUDIO, VIDEOS } from '../files/icons.js';
import { attachmentLabel } from './attachments.js';

type Bag = Record<string, unknown>;
const bagOf = (value: unknown): Bag => (typeof value === 'object' && value !== null ? value as Bag : {});
const textOf = (value: unknown): string | undefined => (typeof value === 'string' && value !== '' ? value : undefined);

/** The tag under which ahpd keeps the type of an attachment it wrote to a file. */
const SNAPSHOT = 'vscode.agentHost.snapshotAttachment';

export interface MediaAttachment {
  /** Its place in the chat: the turn and the attachment's index. */
  key: string;
  kind: 'audio' | 'video';
  label: string;
  contentType: string;
  /** The file or plugin resource URI on the host. */
  uri?: string;
  /** The base64 bytes, for an `embeddedResource` attachment. */
  data?: string;
}

function extOfName(name: string): string {
  const clean = name.split(/[?#]/)[0] ?? '';
  const dot = clean.lastIndexOf('.');
  return dot < 0 ? '' : clean.slice(dot + 1).toLowerCase();
}

/** Detect an audio or video attachment's kind and MIME type from metadata or extension. */
function mediaKindOf(held: Bag): { kind: 'audio' | 'video'; contentType: string } | undefined {
  const rawType = textOf(held.contentType) ?? textOf(bagOf(bagOf(held._meta)[SNAPSHOT]).contentType);
  if (rawType !== undefined) {
    const base = rawType.split(';')[0]!.trim().toLowerCase();
    if (base.startsWith('audio/')) return { kind: 'audio', contentType: rawType };
    if (base.startsWith('video/')) return { kind: 'video', contentType: rawType };
    return undefined;
  }
  const candidate = textOf(held.uri) ?? textOf(held.label) ?? '';
  const ext = extOfName(candidate);
  if (AUDIO[ext] !== undefined) return { kind: 'audio', contentType: AUDIO[ext]! };
  if (VIDEOS[ext] !== undefined) return { kind: 'video', contentType: VIDEOS[ext]! };
  return undefined;
}

/** The inline audio or video attachment a `MessageAttachment` represents, or undefined for images/docs. */
export function mediaAttachmentOf(attachment: MessageAttachment, key: string): MediaAttachment | undefined {
  const held = bagOf(attachment);
  if (held.displayKind === 'directory') return undefined;
  const detected = mediaKindOf(held);
  if (detected === undefined) return undefined;
  const data = held.type === 'embeddedResource' ? textOf(held.data) : undefined;
  const uri = data === undefined ? textOf(held.uri) : undefined;
  if (data === undefined && uri === undefined) return undefined;
  return {
    key,
    kind: detected.kind,
    label: attachmentLabel(attachment),
    contentType: detected.contentType,
    ...(uri === undefined ? {} : { uri }),
    ...(data === undefined ? {} : { data }),
  };
}

/** A data URL for an embedded media attachment. */
export const mediaDataUrlOf = (media: MediaAttachment): string | undefined =>
  (media.data === undefined ? undefined : `data:${media.contentType};base64,${media.data}`);
