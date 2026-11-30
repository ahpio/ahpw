import { translate } from '@softov/scena';
import { ask } from '../notify/confirm.js';
import { copyText } from '../../ui/control/CopyButton.js';
import { isTrusted, siteOf, trustSite } from './trusted.js';

/** The page's own origin, whose links never leave ahpw. */
const pageOrigin = (): string | undefined => globalThis.location?.origin;

/** Whether a URL opens without a question: no site to ask about, the page's own, or a trusted one. */
export function opensAtOnce(url: string): boolean {
  const site = siteOf(url);
  return site === undefined || site === pageOrigin() || isTrusted(url);
}

const openNow = (url: string, features: string): void => {
  globalThis.window?.open(url, '_blank', features);
};

/**
 * Open a URL outside the page, in a new tab, once the person agrees.
 *
 * A site the browser trusts opens at once. Any other `http` or `https` URL is
 * asked about with the URL shown whole, as VS Code's link protection asks:
 * No opens nothing, Copy puts the URL on the clipboard, Trust site trusts its
 * site and opens it, and Open opens it this once. The Open click is a gesture
 * of its own, so a popup blocker lets the tab open after the question.
 * https://github.com/microsoft/vscode/blob/661626d0e72f/src/vs/workbench/contrib/url/browser/trustedDomainsValidator.ts
 */
export async function openSite(url: string, features = 'noopener,noreferrer'): Promise<void> {
  const site = siteOf(url);
  if (site === undefined || opensAtOnce(url)) {
    openNow(url, features);
    return;
  }
  const answer = await ask({
    title: translate('shell/sites/ask/title', { site }),
    body: translate('shell/sites/ask/body'),
    link: url,
    buttons: [
      { id: 'no', label: translate('shell/sites/ask/no') },
      { id: 'copy', label: translate('shell/sites/ask/copy') },
      { id: 'trust', label: translate('shell/sites/ask/trust') },
      { id: 'open', label: translate('shell/sites/ask/open'), tone: 'primary' },
    ],
  });
  if (answer === 'copy') {
    await copyText(url);
    return;
  }
  if (answer === 'trust') trustSite(site);
  if (answer === 'trust' || answer === 'open') openNow(url, features);
}
