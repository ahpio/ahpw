// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import type { ReactiveStore } from '@softov/scena/types';
import { CONFIRM_REQUEST, initConfirm, resetConfirm, settle } from '../notify/confirm.js';
import { forgetSite, initSites, isTrusted, resetSites, siteOf, TRUSTED_SITES, trustedSites, trustSite } from './trusted.js';
import { openSite } from './open.js';
import { guardLinks } from './guard.js';

let store: ReactiveStore;
let opened: ReturnType<typeof vi.fn<(...args: unknown[]) => void>>;

const asked = (): { title: string; link?: string; buttons?: { id: string }[] } | null | undefined => store.get(CONFIRM_REQUEST);
/** Lets the answer reach the code that waited for it. */
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  localStorage.clear();
  store = createScena().store;
  initConfirm(store, 'modal');
  initSites(store);
  opened = vi.fn<(...args: unknown[]) => void>();
  vi.spyOn(window, 'open').mockImplementation(((...args: unknown[]) => { opened(...args); return null; }) as typeof window.open);
});

afterEach(() => {
  resetConfirm();
  resetSites();
  vi.restoreAllMocks();
});

describe('siteOf', () => {
  it('answers the origin of an http or https URL', () => {
    expect(siteOf('https://github.com/ahpio/ahpw/pull/163')).toBe('https://github.com');
    expect(siteOf('http://localhost:8080/a?b#c')).toBe('http://localhost:8080');
  });

  it('answers nothing for another scheme or a bad URL', () => {
    expect(siteOf('mailto:someone@example.com')).toBeUndefined();
    expect(siteOf('not a url')).toBeUndefined();
  });
});

describe('the trusted sites', () => {
  it('start empty', () => {
    expect(trustedSites()).toEqual([]);
  });

  it('are kept in the store and the browser, once each', () => {
    trustSite('https://github.com');
    trustSite('https://github.com');
    expect(store.get(TRUSTED_SITES)).toEqual(['https://github.com']);
    expect(JSON.parse(localStorage.getItem('ahpw.trustedSites') ?? '[]')).toEqual(['https://github.com']);
    expect(isTrusted('https://github.com/ahpio')).toBe(true);
    expect(isTrusted('https://gist.github.com/x')).toBe(false);
  });

  it('take no URL that is not a site', () => {
    trustSite('https://github.com/ahpio');
    trustSite('mailto:someone@example.com');
    expect(trustedSites()).toEqual([]);
  });

  it('forget a site', () => {
    trustSite('https://github.com');
    forgetSite('https://github.com');
    expect(trustedSites()).toEqual([]);
    expect(localStorage.getItem('ahpw.trustedSites')).toBe('[]');
  });

  it('are read back from the browser', () => {
    localStorage.setItem('ahpw.trustedSites', JSON.stringify(['https://github.com', 42, 'nonsense']));
    const other = createScena().store;
    initSites(other);
    expect(other.get(TRUSTED_SITES)).toEqual(['https://github.com']);
  });
});

describe('openSite', () => {
  it('opens a trusted site at once', async () => {
    trustSite('https://github.com');
    await openSite('https://github.com/ahpio');
    expect(asked()).toBeFalsy();
    expect(opened).toHaveBeenCalledWith('https://github.com/ahpio', '_blank', 'noopener,noreferrer');
  });

  it('opens a link on the page\'s own origin at once', async () => {
    await openSite(`${location.origin}/somewhere`);
    expect(asked()).toBeFalsy();
    expect(opened).toHaveBeenCalledOnce();
  });

  it('asks about another site, with the URL and four buttons', async () => {
    const done = openSite('https://example.com/a');
    expect(asked()?.title).toContain('https://example.com');
    expect(asked()?.link).toBe('https://example.com/a');
    expect(asked()?.buttons?.map((one) => one.id)).toEqual(['no', 'copy', 'trust', 'open']);
    settle('no');
    await done;
  });

  it('opens nothing on No or a close', async () => {
    const no = openSite('https://example.com/a');
    settle('no');
    await no;
    const closed = openSite('https://example.com/a');
    settle(null);
    await closed;
    expect(opened).not.toHaveBeenCalled();
    expect(trustedSites()).toEqual([]);
  });

  it('opens once on Open, and trusts nothing', async () => {
    const done = openSite('https://example.com/a');
    settle('open');
    await done;
    expect(opened).toHaveBeenCalledWith('https://example.com/a', '_blank', 'noopener,noreferrer');
    expect(trustedSites()).toEqual([]);
  });

  it('trusts the site and opens on Trust site', async () => {
    const done = openSite('https://example.com/a');
    settle('trust');
    await done;
    expect(trustedSites()).toEqual(['https://example.com']);
    expect(opened).toHaveBeenCalledOnce();
  });

  it('copies the URL and opens nothing on Copy', async () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const done = openSite('https://example.com/a');
    settle('copy');
    await done;
    expect(writeText).toHaveBeenCalledWith('https://example.com/a');
    expect(opened).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe('guardLinks', () => {
  const linkTo = (href: string): HTMLAnchorElement => {
    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.target = '_blank';
    anchor.rel = 'noreferrer noopener';
    anchor.textContent = href;
    document.body.append(anchor);
    return anchor;
  };
  const click = (anchor: HTMLAnchorElement, init: MouseEventInit = {}, type = 'click'): MouseEvent => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, ...init });
    // jsdom does not follow links; the test reads whether the guard stopped it.
    anchor.dispatchEvent(event);
    return event;
  };

  it('stops a link to another site and asks', async () => {
    const guard = guardLinks(document);
    const event = click(linkTo('https://example.com/a'));
    expect(event.defaultPrevented).toBe(true);
    expect(asked()?.link).toBe('https://example.com/a');
    settle('open');
    await settled();
    expect(opened).toHaveBeenCalledWith('https://example.com/a', '_blank', 'noopener,noreferrer');
    guard.dispose();
  });

  it('catches a middle click, and leaves a right click', () => {
    const guard = guardLinks(document);
    expect(click(linkTo('https://example.com/a'), { button: 1 }, 'auxclick').defaultPrevented).toBe(true);
    settle(null);
    expect(click(linkTo('https://example.com/a'), { button: 2 }, 'auxclick').defaultPrevented).toBe(false);
    guard.dispose();
  });

  it('leaves a trusted site, the page\'s own links and a download', () => {
    const guard = guardLinks(document);
    trustSite('https://github.com');
    expect(click(linkTo('https://github.com/ahpio')).defaultPrevented).toBe(false);
    expect(click(linkTo(`${location.origin}/x`)).defaultPrevented).toBe(false);
    const download = linkTo('https://example.com/file.zip');
    download.setAttribute('download', '');
    expect(click(download).defaultPrevented).toBe(false);
    expect(asked()).toBeFalsy();
    guard.dispose();
  });

  it('catches a click on something inside the link', () => {
    const guard = guardLinks(document);
    const anchor = linkTo('https://example.com/a');
    const inner = document.createElement('code');
    anchor.append(inner);
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    inner.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    settle(null);
    guard.dispose();
  });

  it('stops listening once disposed', () => {
    guardLinks(document).dispose();
    expect(click(linkTo('https://example.com/a')).defaultPrevented).toBe(false);
  });
});
