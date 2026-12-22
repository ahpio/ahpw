import type { MouseEvent, ReactElement } from 'react';
import { useI18n, useScena } from '@softov/scena/react';
import { Pill } from '../../ui/index.js';
import { AudioPlayer } from '../../ui/chat/AudioPlayer.js';
import { useFileUrl } from '../files/media.js';
import { EMOJIcon } from '../emojis.js';
import { mediaDataUrlOf, type MediaAttachment } from './media-attachments.js';
import type { PicturesShared } from './Thumbnail.js';

/**
 * Renders an audio or video `MessageAttachment` inline inside a Session turn,
 * reusing `FileUrls` (for host/plugin resource URIs such as `messaging-media://`
 * or `file://`) and the shared `AudioPlayer` component from Inbox.
 */
export function MediaAttachmentView({
  media,
  shared,
  onContextMenu,
}: {
  media: MediaAttachment;
  shared: PicturesShared;
  onContextMenu: (event: MouseEvent) => void;
}): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const file = useFileUrl(shared.host, media.data === undefined ? media.uri : undefined, shared.urls, media.contentType);
  const embedded = mediaDataUrlOf(media);
  const url = embedded ?? (file !== null && 'url' in file ? file.url : undefined);
  const failed = embedded === undefined && file !== null && !('url' in file);
  const icon = media.kind === 'audio' ? EMOJIcon.audio : EMOJIcon.video;

  if (failed) {
    return (
      <span className="web-turn__chip" onContextMenu={onContextMenu}>
        <Pill
          label={media.label}
          lead={<span aria-hidden="true">{icon}</span>}
          {...(media.uri === undefined ? {} : {
            title: t('sessions/attachments/open', { name: media.label }),
            onClick: () => void scena.commands.execute('ahp.openFile', { uri: media.uri }),
          })}
        />
      </span>
    );
  }

  if (url === undefined) {
    return (
      <span className="web-turn__media-loading" onContextMenu={onContextMenu}>
        <span aria-hidden="true">{icon}</span>
        <span>{media.label}…</span>
      </span>
    );
  }

  if (media.kind === 'audio') {
    return (
      <div className="web-turn__audio" onContextMenu={onContextMenu}>
        <AudioPlayer src={url} name={media.label} seedKey={media.key} />
      </div>
    );
  }

  return (
    <div className="web-turn__video-wrap" onContextMenu={onContextMenu}>
      <video className="web-turn__video" controls preload="metadata" src={url} />
    </div>
  );
}
