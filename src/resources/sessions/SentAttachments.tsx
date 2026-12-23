import { useState, type MouseEvent, type ReactElement } from 'react';
import { useI18n, useScena } from '@softov/scena/react';
import type { MessageAttachment } from '@microsoft/agent-host-protocol';
import { ContextMenu, Pill } from '../../ui/index.js';
import { attachmentIcon, attachmentLabel, hasPreview, previewOf, type AttachmentPreviewOf } from './attachments.js';
import { AttachmentPreview } from './Attached.js';
import { pictureKey, pictureOf } from './pictures.js';
import { mediaAttachmentOf } from './media-attachments.js';
import { MediaAttachmentView } from './MediaAttachmentView.js';
import { Thumbnail, usePictures } from './Thumbnail.js';
import { attachmentMenu, type MenuItem } from './picture-menu.js';

/** What a message carried along with its text: a file opens where it is one, what the message holds opens a preview. */
export function SentAttachments({ attachments, turn }: { attachments: readonly MessageAttachment[]; turn: string }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const pictures = usePictures();
  const [preview, setPreview] = useState<AttachmentPreviewOf | null>(null);
  // Every attachment's menu, a chip's as a thumbnail's: its file, its bytes, and where it was opened.
  const [menu, setMenu] = useState<{ item: MenuItem; x: number; y: number } | null>(null);
  const menuOf = (attachment: MessageAttachment, uri: string | undefined) => (event: MouseEvent): void => {
    if (pictures === null) return;
    event.preventDefault();
    const held = attachment as { data?: unknown; contentType?: unknown; type?: unknown };
    const data = held.type === 'embeddedResource' && typeof held.data === 'string' ? held.data : undefined;
    const contentType = typeof held.contentType === 'string' ? held.contentType : 'application/octet-stream';
    setMenu({ item: { label: attachmentLabel(attachment), contentType, picture: false, ...(uri === undefined ? {} : { uri }), ...(data === undefined ? {} : { data }) }, x: event.clientX, y: event.clientY });
  };
  return (
    <div className="web-turn__attached">
      {attachments.map((attachment, index) => {
        // A picture is a thumbnail that opens the chat's gallery.
        const picture = pictures === null ? undefined : pictureOf(attachment, pictureKey(turn, index));
        if (picture !== undefined && pictures !== null) return <Thumbnail key={index} picture={picture} shared={pictures} />;
        // Audio and video attachments render inline (AudioPlayer / HTML5 video) using the shared FileUrls cache.
        const media = pictures === null ? undefined : mediaAttachmentOf(attachment, pictureKey(turn, index));
        if (media !== undefined && pictures !== null) {
          return <MediaAttachmentView key={index} media={media} shared={pictures} onContextMenu={menuOf(attachment, media.uri)} />;
        }
        const held = attachment as { uri?: unknown; displayKind?: unknown };
        const uri = typeof held.uri === 'string' && held.displayKind !== 'directory' ? held.uri : undefined;
        const label = attachmentLabel(attachment);
        const lead = <span aria-hidden="true">{attachmentIcon(attachment)}</span>;
        const chip = hasPreview(attachment)
          ? <Pill label={label} lead={lead} title={t('sessions/attachments/see', { name: label })} onClick={() => setPreview(previewOf(attachment))} />
          : uri === undefined
            ? <Pill label={label} lead={lead} />
            : <Pill label={label} lead={lead} title={t('sessions/attachments/open', { name: label })} onClick={() => void scena.commands.execute('ahp.openFile', { uri })} />;
        return <span key={index} className="web-turn__chip" onContextMenu={menuOf(attachment, uri)}>{chip}</span>;
      })}
      {preview === null ? null : <AttachmentPreview preview={preview} onClose={() => setPreview(null)} />}
      {menu === null || pictures === null ? null : (
        <ContextMenu spec={{ items: attachmentMenu(scena, pictures.host, menu.item) }} x={menu.x} y={menu.y} onClose={() => setMenu(null)} />
      )}
    </div>
  );
}
