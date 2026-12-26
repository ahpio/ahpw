import { useState, type ReactElement } from 'react';
import { useI18n } from '@softov/scena/react';
import { Note } from '../../ui/index.js';
import { isImageUrl } from './view.js';
import './view-image.css';

/** How big a view's `Image` is drawn, by A2UI's names, as ahpd checks its `variant`. */
const VARIANTS: ReadonlySet<string> = new Set(['icon', 'avatar', 'smallFeature', 'mediumFeature', 'largeFeature', 'header']);

/**
 * A view's `Image`: the picture at `url`, at the size its `variant` names,
 * with `label` as its text for a reader who cannot see it. A picture is drawn
 * only from a URL ahpd takes, an absolute http(s) one or a raster `data:` one.
 * A missing URL says there is no picture, and a URL that cannot be drawn or
 * did not load says so with the URL as it came.
 */
export default function ViewImage({ url, variant, label }: { url?: unknown; variant?: unknown; label?: unknown }): ReactElement {
  const { t } = useI18n();
  const [failed, setFailed] = useState<string | undefined>(undefined);
  const size = typeof variant === 'string' && VARIANTS.has(variant) ? variant : undefined;
  const alt = typeof label === 'string' ? label : '';
  if (url === undefined || url === null || url === '') return <Note inline>{t('plugins/view/imageMissing')}</Note>;
  if (!isImageUrl(url)) return <Note inline>{t('plugins/view/imageRefused', { url: String(url) })}</Note>;
  if (failed === url) return <Note inline>{t('plugins/view/imageFailed', { url })}</Note>;
  return (
    <img
      className="web-view-image"
      data-variant={size}
      src={url}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(url)}
    />
  );
}
