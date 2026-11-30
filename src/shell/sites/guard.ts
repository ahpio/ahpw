import type { Disposable } from '@softov/scena/types';
import { openSite, opensAtOnce } from './open.js';

/**
 * Send every link out of the page through `openSite`.
 *
 * A capturing listener on the document, so it sees a link before the browser
 * follows it, whoever drew the link: ahpw's `Link`, scena's Markdown, or
 * anything a plugin draws. A plain click and a middle click both leave the
 * page, so both are caught. A link the browser may follow at once is left to
 * it, and so is one something already handled.
 */
export function guardLinks(doc: Document): Disposable {
  const caught = (event: MouseEvent): void => {
    if (event.defaultPrevented) return;
    if (event.type === 'click' ? event.button !== 0 : event.button !== 1) return;
    const target = event.target as Element | null;
    const anchor = typeof target?.closest === 'function' ? target.closest('a[href]') : null;
    if (anchor === null || anchor.hasAttribute('download')) return;
    const url = (anchor as HTMLAnchorElement).href;
    if (opensAtOnce(url)) return;
    event.preventDefault();
    const rel = anchor.getAttribute('rel') ?? '';
    void openSite(url, rel.split(/\s+/).includes('noreferrer') ? 'noopener,noreferrer' : 'noopener');
  };
  doc.addEventListener('click', caught, true);
  doc.addEventListener('auxclick', caught, true);
  return {
    dispose: () => {
      doc.removeEventListener('click', caught, true);
      doc.removeEventListener('auxclick', caught, true);
    },
  };
}
