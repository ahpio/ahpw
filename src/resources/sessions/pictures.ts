import type { MessageAttachment } from '@microsoft/agent-host-protocol';
import { attachmentLabel } from './attachments.js';

/**
 * The pictures of a chat, as its thumbnails and its gallery show them: each
 * sent attachment whose type is an image, whether a file on the host or bytes
 * the message carries.
 */

type Bag = Record<string, unknown>;
const bagOf = (value: unknown): Bag => (typeof value === 'object' && value !== null ? value as Bag : {});
const textOf = (value: unknown): string | undefined => (typeof value === 'string' && value !== '' ? value : undefined);

/** The tag under which ahpd keeps the type of an attachment it wrote to a file. */
const SNAPSHOT = 'vscode.agentHost.snapshotAttachment';

const IMAGE_TYPES: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp',
  svg: 'image/svg+xml', avif: 'image/avif', ico: 'image/x-icon', heic: 'image/heic', heif: 'image/heif', tif: 'image/tiff', tiff: 'image/tiff',
};

export interface Picture {
  /** Its place in the chat: the turn and the attachment's index. */
  key: string;
  label: string;
  contentType: string;
  /** The file on the host, for a picture a host keeps. */
  uri?: string;
  /** The base64 bytes, for a picture the message carries. */
  data?: string;
}

/** An image type of an attachment: its own type, its kind, ahpd's snapshot tag, then its file's extension. */
function imageTypeOf(held: Bag): string | undefined {
  const own = textOf(held.contentType) ?? textOf(bagOf(bagOf(held._meta)[SNAPSHOT]).contentType);
  if (own !== undefined) return own.startsWith('image/') ? own : undefined;
  const uri = textOf(held.uri) ?? textOf(held.label) ?? '';
  const byName = IMAGE_TYPES[uri.split(/[?#]/)[0]!.split('.').pop()?.toLowerCase() ?? ''];
  if (byName !== undefined) return byName;
  return held.displayKind === 'image' ? 'image/png' : undefined;
}

/** The picture an attachment is, or undefined for any other attachment. */
export function pictureOf(attachment: MessageAttachment, key: string): Picture | undefined {
  const held = bagOf(attachment);
  if (held.displayKind === 'directory') return undefined;
  const contentType = imageTypeOf(held);
  if (contentType === undefined) return undefined;
  const data = held.type === 'embeddedResource' ? textOf(held.data) : undefined;
  const uri = data === undefined ? textOf(held.uri) : undefined;
  if (data === undefined && uri === undefined) return undefined;
  return { key, label: attachmentLabel(attachment), contentType, ...(uri === undefined ? {} : { uri }), ...(data === undefined ? {} : { data }) };
}

/** The key of the attachment at `index` of the turn `turn`. */
export const pictureKey = (turn: string, index: number): string => `${turn}:${index}`;

/** Every picture of a chat's turns, in order. */
export function picturesOf(turns: readonly { id: string; message: { attachments?: readonly MessageAttachment[] } }[]): Picture[] {
  return turns.flatMap((turn) => (turn.message.attachments ?? []).flatMap((attachment, index) => {
    const one = pictureOf(attachment, pictureKey(turn.id, index));
    return one === undefined ? [] : [one];
  }));
}

/** A picture the message carries, as a URL an `<img>` draws. */
export const dataUrlOf = (picture: Picture): string | undefined => (picture.data === undefined ? undefined : `data:${picture.contentType};base64,${picture.data}`);
