import { useEffect, useState, type ReactElement } from 'react';
import { useI18n } from '@softov/scena/react';
import { Note } from '../../ui/index.js';
import { hostBridge } from '../../bridges/data.js';
import { isImageUrl, isResourceImageUri } from './view.js';
import './view-image.css';

/** How big a view's `Image` is drawn, by A2UI's names, as ahpd checks its `variant`. */
const VARIANTS: ReadonlySet<string> = new Set(['icon', 'avatar', 'smallFeature', 'mediumFeature', 'largeFeature', 'header']);

/** The content types a picture read from the host may have: raster ones, never an SVG. */
const RASTER: ReadonlySet<string> = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);

/** A resource read through the host: null while it reads, then a blob URL, or why it is not drawn. */
type ResourceImage = { url: string } | { refused: true } | { failed: true } | null;

/** The picture's bytes as a blob URL, or undefined when the host's answer is not a raster image. */
const blobUrlOf = (answer: { data: string; encoding: string; contentType?: string }): string | undefined => {
  const type = (answer.contentType ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
  if (!RASTER.has(type) || String(answer.encoding) !== 'base64') return undefined;
  const binary = atob(answer.data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return URL.createObjectURL(new Blob([bytes], { type }));
};

/**
 * Reads a resource URI through `host` into a blob URL, revoked when the URI
 * changes or the view closes. It is one read and no resolve first: the host
 * lets a reader read a picture without letting them resolve it, and it caps
 * its size. The type is the one the host answers with, so a picture is drawn
 * only when the host says it is a PNG, JPEG, GIF or WebP.
 */
function useResourceImage(host: string | undefined, uri: string | undefined): ResourceImage {
  // Each read keeps the URI it is for, so a new URI never shows the last one's picture.
  const [state, setState] = useState<{ uri: string; image: ResourceImage } | null>(null);
  useEffect(() => {
    if (host === undefined || uri === undefined) return;
    let alive = true;
    let url: string | undefined;
    hostBridge(host).readBase64(uri)
      .then((answer) => {
        url = blobUrlOf(answer);
        if (!alive) {
          if (url !== undefined) URL.revokeObjectURL(url);
          return;
        }
        setState({ uri, image: url === undefined ? { refused: true } : { url } });
      })
      .catch(() => { if (alive) setState({ uri, image: { failed: true } }); });
    return () => {
      alive = false;
      if (url !== undefined) URL.revokeObjectURL(url);
    };
  }, [host, uri]);
  return state !== null && state.uri === uri ? state.image : null;
}

/**
 * A view's `Image`: the picture at `url`, at the size its `variant` names,
 * with `label` as its text for a reader who cannot see it. A picture is drawn
 * only from a URL ahpd takes: an absolute http(s) one, a raster `data:` one,
 * or a resource URI read through `host`, the host the view came from. A
 * missing URL says there is no picture, and a URL that cannot be drawn or did
 * not load says so with the URL as it came.
 */
export default function ViewImage({ url, variant, label, host }: { url?: unknown; variant?: unknown; label?: unknown; host?: unknown }): ReactElement {
  const { t } = useI18n();
  const [failed, setFailed] = useState<string | undefined>(undefined);
  const from = typeof host === 'string' && host !== '' ? host : undefined;
  const resource = isResourceImageUri(url) ? url : undefined;
  const read = useResourceImage(from, resource);
  const size = typeof variant === 'string' && VARIANTS.has(variant) ? variant : undefined;
  const alt = typeof label === 'string' ? label : '';
  if (url === undefined || url === null || url === '') return <Note inline>{t('plugins/view/imageMissing')}</Note>;
  if (!isImageUrl(url) || (resource !== undefined && from === undefined)) return <Note inline>{t('plugins/view/imageRefused', { url: String(url) })}</Note>;
  if (failed === url) return <Note inline>{t('plugins/view/imageFailed', { url })}</Note>;
  let src = url;
  if (resource !== undefined) {
    // While it reads, a place the size of the picture, with its label for a reader.
    if (read === null) return <span className="web-view-image web-view-image--reading" data-variant={size} role="img" aria-label={alt} aria-busy="true" />;
    if ('refused' in read) return <Note inline>{t('plugins/view/imageRefused', { url })}</Note>;
    if ('failed' in read) return <Note inline>{t('plugins/view/imageFailed', { url })}</Note>;
    src = read.url;
  }
  return (
    <img
      className="web-view-image"
      data-variant={size}
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(url)}
    />
  );
}
