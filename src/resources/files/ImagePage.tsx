import type { ReactElement } from 'react';
import { MediaFrame } from './media.js';
import { Zoomable } from './Zoomable.js';

const nameOf = (uri: string): string => decodeURIComponent(uri.split('/').pop() ?? uri);

/** An image file, PNG to SVG, with zoom and pan. */
export default function ImagePage({ host, uri }: { host: string; uri?: string }): ReactElement {
  return <MediaFrame host={host} uri={uri}>{(url) => <Zoomable url={url} alt={nameOf(uri ?? '')} />}</MediaFrame>;
}
