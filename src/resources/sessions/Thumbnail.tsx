import { createContext, useContext, useState, type MouseEvent, type ReactElement } from 'react';
import { useScena, useI18n } from '@softov/scena/react';
import { folderLabel } from '../../bridges/words.js';
import { ContextMenu } from '../../ui/index.js';
import { useFileUrl, type FileUrls } from '../files/media.js';
import { pictureMenu } from './picture-menu.js';
import { dataUrlOf, type Picture } from './pictures.js';
import './pictures.css';

/** What a chat's thumbnails share: the host, the page's reads, and the gallery they open. */
export interface PicturesShared {
  host: string;
  urls: FileUrls;
  /** Opens the gallery of the chat's pictures at the one with `key`. */
  open: (key: string) => void;
}

export const PicturesContext = createContext<PicturesShared | null>(null);

/** A picture as a URL an `<img>` draws: its bytes, or its file read through the host once for the page; null while it reads or when it cannot. */
export function usePictureUrl(host: string | undefined, picture: Picture, urls?: FileUrls): { url: string } | { failed: true } | null {
  const file = useFileUrl(host ?? '', picture.data === undefined && host !== undefined ? picture.uri : undefined, urls);
  const own = dataUrlOf(picture);
  if (own !== undefined) return { url: own };
  if (file === null) return null;
  return 'url' in file ? { url: file.url } : { failed: true };
}

/** The menu of a picture, opened at a point, as its thumbnail and the gallery open it. */
export function PictureMenu({ host, picture, at, onClose }: { host: string; picture: Picture; at: { x: number; y: number }; onClose: () => void }): ReactElement {
  const scena = useScena();
  return <ContextMenu spec={{ items: pictureMenu(scena, host, picture) }} x={at.x} y={at.y} onClose={onClose} />;
}

/** A sent picture over its message: a click opens the gallery at it, a right click its menu, a hover shows its path. */
export function Thumbnail({ picture, shared }: { picture: Picture; shared: PicturesShared }): ReactElement {
  const { t } = useI18n();
  const shown = usePictureUrl(shared.host, picture, shared.urls);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const onContextMenu = (event: MouseEvent<HTMLButtonElement>): void => {
    event.preventDefault();
    setMenu({ x: event.clientX, y: event.clientY });
  };
  return (
    <>
      <button
        type="button"
        className="web-thumb"
        data-state={shown === null ? 'reading' : 'url' in shown ? 'shown' : 'failed'}
        title={picture.uri === undefined ? picture.label : folderLabel(picture.uri)}
        aria-label={t('sessions/pictures/see', { name: picture.label })}
        onClick={() => shared.open(picture.key)}
        onContextMenu={onContextMenu}
      >
        {shown !== null && 'url' in shown ? <img src={shown.url} alt={picture.label} draggable={false} /> : <span aria-hidden="true">{shown === null ? '…' : '⚠︎'}</span>}
      </button>
      {menu === null ? null : <PictureMenu host={shared.host} picture={picture} at={menu} onClose={() => setMenu(null)} />}
    </>
  );
}

/** The shared parts of a chat's pictures, where a thumbnail is drawn. */
export const usePictures = (): PicturesShared | null => useContext(PicturesContext);
