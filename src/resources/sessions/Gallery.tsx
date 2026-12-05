import { useEffect, useState, type MouseEvent, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '@softov/scena/react';
import { Zoomable } from '../files/Zoomable.js';
import type { FileUrls } from '../files/media.js';
import type { Picture } from './pictures.js';
import { PictureMenu, usePictureUrl } from './Thumbnail.js';
import './pictures.css';

/** One picture of the gallery's strip: small, marked when it is the one shown. */
function StripItem({ picture, host, urls, current, onPick }: { picture: Picture; host: string | undefined; urls: FileUrls | undefined; current: boolean; onPick: () => void }): ReactElement {
  const shown = usePictureUrl(host, picture, urls);
  return (
    <button type="button" className="web-gallery__thumb" data-current={current ? 'true' : 'false'} data-state={shown !== null && 'failed' in shown ? 'failed' : undefined} title={picture.label} onClick={onPick}>
      {shown !== null && 'url' in shown ? <img src={shown.url} alt={picture.label} draggable={false} /> : <span aria-hidden="true">{shown === null ? '…' : '⚠︎'}</span>}
    </button>
  );
}

/** The picture shown, with zoom, or a warning when it cannot be drawn. */
function Shown({ picture, host, urls, onFail, failed }: { picture: Picture; host: string | undefined; urls: FileUrls | undefined; onFail: () => void; failed: boolean }): ReactElement {
  const { t } = useI18n();
  const shown = usePictureUrl(host, picture, urls);
  if (failed || (shown !== null && 'failed' in shown)) return <div className="web-gallery__warning">⚠︎ {t('sessions/pictures/cannotShow', { name: picture.label })}</div>;
  if (shown === null) return <div className="web-gallery__warning">…</div>;
  return <Zoomable key={picture.key} url={shown.url} alt={picture.label} onFail={onFail} />;
}

/**
 * The pictures of a chat over the page, as ahpapp and VS Code show them, one
 * flat list as Softov chose on 2026-12-05: the picture with zoom, a counter,
 * arrows, a strip, and the picture's menu. The arrows and the left and right
 * keys move; Escape and the close shut it.
 */
export function Gallery({ pictures, at, host, urls, onClose }: { pictures: readonly Picture[]; at: number; host?: string; urls?: FileUrls; onClose: () => void }): ReactElement | null {
  const { t } = useI18n();
  const [index, setIndex] = useState(Math.min(Math.max(at, 0), pictures.length - 1));
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const count = pictures.length;
  const go = (step: number): void => setIndex((now) => (now + step + count) % count);
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowLeft') go(-1);
      else if (event.key === 'ArrowRight') go(1);
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });
  const picture = pictures[index];
  if (picture === undefined) return null;
  const openMenu = (event: MouseEvent<HTMLElement>): void => {
    event.preventDefault();
    setMenu({ x: event.clientX, y: event.clientY });
  };
  return createPortal(
    <div className="web-gallery" role="dialog" aria-modal="true" aria-label={t('sessions/pictures/gallery')}>
      <div className="web-gallery__head">
        <span className="web-gallery__count">{t('sessions/pictures/count', { at: index + 1, count })}</span>
        <span className="web-gallery__name" title={picture.uri ?? picture.label}>{picture.label}</span>
        <button type="button" className="web-gallery__button" title={t('sessions/pictures/menu')} aria-label={t('sessions/pictures/menu')} onClick={(event) => { const box = event.currentTarget.getBoundingClientRect(); setMenu({ x: box.left, y: box.bottom + 2 }); }}>⋯</button>
        <button type="button" className="web-gallery__button" title={t('sessions/pictures/close')} aria-label={t('sessions/pictures/close')} onClick={onClose}>✕</button>
      </div>
      <div className="web-gallery__body" onContextMenu={openMenu}>
        {count > 1 ? <button type="button" className="web-gallery__arrow" data-side="previous" aria-label={t('sessions/pictures/previous')} onClick={() => go(-1)}>‹</button> : null}
        <Shown picture={picture} host={host} urls={urls} failed={failed.has(picture.key)} onFail={() => setFailed((now) => new Set([...now, picture.key]))} />
        {count > 1 ? <button type="button" className="web-gallery__arrow" data-side="next" aria-label={t('sessions/pictures/next')} onClick={() => go(1)}>›</button> : null}
      </div>
      {count > 1 ? (
        <div className="web-gallery__strip">
          {pictures.map((one, at) => <StripItem key={one.key} picture={one} host={host} urls={urls} current={at === index} onPick={() => setIndex(at)} />)}
        </div>
      ) : null}
      {menu === null ? null : <PictureMenu host={host ?? ''} picture={picture} at={menu} onClose={() => setMenu(null)} />}
    </div>,
    document.body,
  );
}
