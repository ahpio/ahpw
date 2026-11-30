import type { BindingPath, ReactiveStore } from '@softov/scena/types';

/**
 * The sites this browser trusts: links to them open without a question.
 *
 * A site is a URL's origin, its scheme, host and port, as VS Code's trusted
 * domains match a scheme and an exact host. One list for the browser, for every
 * host, kept in `localStorage`, and empty until a person trusts a site.
 * https://github.com/microsoft/vscode/blob/661626d0e72f/src/vs/platform/url/common/trustedDomains.ts
 */

/** The trusted sites, as the page follows them. */
export const TRUSTED_SITES = '$/sites/trusted' as BindingPath;

/** The localStorage key the list is kept under; one per browser. */
const SITES_KEY = 'ahpw.trustedSites';

let store: ReactiveStore | undefined;

/** A URL's site, for an `http` or `https` URL; anything else has none, and is never asked about. */
export function siteOf(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.origin : undefined;
  } catch {
    return undefined;
  }
}

/** The list as the browser keeps it; one that cannot be read is empty. */
function keptSites(): string[] {
  try {
    const held = JSON.parse(globalThis.localStorage?.getItem(SITES_KEY) ?? '[]') as unknown;
    return Array.isArray(held) ? held.filter((one): one is string => typeof one === 'string' && siteOf(one) === one) : [];
  } catch {
    return [];
  }
}

function keep(sites: string[]): void {
  store?.set(TRUSTED_SITES, sites);
  try {
    globalThis.localStorage?.setItem(SITES_KEY, JSON.stringify(sites));
  } catch {
    // Storage blocked: the list lasts as long as the page.
  }
}

export function initSites(reactive: ReactiveStore): void {
  store = reactive;
  if (reactive.get(TRUSTED_SITES) === undefined) reactive.set(TRUSTED_SITES, keptSites());
}

/** Forget the store; the list stays kept. */
export function resetSites(): void {
  store = undefined;
}

export function trustedSites(): string[] {
  return store?.get<string[]>(TRUSTED_SITES) ?? keptSites();
}

/** Whether a URL's site is one the browser trusts. */
export function isTrusted(url: string): boolean {
  const site = siteOf(url);
  return site !== undefined && trustedSites().includes(site);
}

export function trustSite(site: string): void {
  const held = trustedSites();
  if (siteOf(site) !== site || held.includes(site)) return;
  keep([...held, site]);
}

export function forgetSite(site: string): void {
  const held = trustedSites();
  if (!held.includes(site)) return;
  keep(held.filter((one) => one !== site));
}
