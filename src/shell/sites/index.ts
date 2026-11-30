import type { Disposable, Scena } from '@softov/scena/types';
import { combineDisposables } from '@softov/scena';
import { guardLinks } from './guard.js';
import { initSites, resetSites } from './trusted.js';

export { openSite } from './open.js';
export { forgetSite, TRUSTED_SITES, trustedSites } from './trusted.js';

/** The trusted sites, read into the store, and the listener that asks before a link leaves the page. */
export function registerSites(scena: Scena): Disposable {
  initSites(scena.store);
  return combineDisposables(
    { dispose: resetSites },
    ...(typeof document === 'undefined' ? [] : [guardLinks(document)]),
  );
}
