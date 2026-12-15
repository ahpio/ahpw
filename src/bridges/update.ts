/**
 * Whether a newer ahpd is out, and the update itself.
 *
 * ahpd answers `x-ahpd/version` to any connection, from the file its own
 * background check writes, so asking costs the host no network call. Only the
 * host's own connection may send `x-ahpd/update`, and `mayUpdate` says
 * whether this one is it; everyone else is told the command to run on the host.
 */

import { translate } from '@softov/scena';
import type { ReactiveStore } from '@softov/scena/types';
import { RpcError } from '@microsoft/agent-host-protocol/client';
import { ahpPaths, hostBridge } from './data.js';
import { NO_OFFERS, type Offers } from './offers.js';
import { tryNotify } from '../shell/notify/context.js';
import { EMOJIcon } from '../resources/emojis.js';

/** The method that says the running version and npm's latest. */
export const VERSION = 'x-ahpd/version';
/** The method that installs a newer ahpd and restarts the host. */
export const UPDATE = 'x-ahpd/update';
/** The command that updates a host, from the notice, the host page and the palette. */
export const UPDATE_HOST = 'ahp.updateHost';
/** The command a person runs on the host when this connection may not update it. */
export const UPDATE_COMMAND = 'ahpd update';

/** What `x-ahpd/version` answers. */
export interface HostVersion {
  current: string;
  /** npm's latest, as the host's check last read it; absent when the check is off. */
  latest?: string;
  checkedAt?: string;
  newer: boolean;
  /** Whether this connection may send `x-ahpd/update`. */
  mayUpdate: boolean;
}

/** What `x-ahpd/update` answers to `check`: the versions, and why the update would be refused. */
export interface UpdateCheck {
  current: string;
  latest: string;
  may: boolean;
  why?: string;
}

/** What `x-ahpd/update` answers when it runs: the versions, and that the host restarts. */
export interface UpdateAnswer {
  from: string;
  to: string;
  restarting: boolean;
}

/** The code a host refuses a caller with who may never update it; forcing changes nothing. */
const REFUSED = -32009;

/** How often a host's answer is read again while the page stays open: the host's own check runs every six hours. */
export const REREAD_MS = 60 * 60 * 1000;

/** Whether the host answers `x-ahpd/version`. */
export const mayReadVersion = (offers: Offers): boolean => offers.methods.includes(VERSION);

/** Whether this connection may update the host: it offers the update, and says this connection is its own. */
export const mayUpdateHost = (offers: Offers, version: HostVersion | null | undefined): boolean =>
  offers.methods.includes(UPDATE) && version?.mayUpdate === true;

/** Whether forcing could change a refusal: every refusal but the one of a caller who may never update. */
export const mayForceUpdate = (caught: unknown): boolean => !(caught instanceof RpcError && caught.code === REFUSED);

/** Asks the host whether its update may run, and to what. Asks npm, so it is sent only when a person asks. */
export async function checkUpdate(host: string): Promise<UpdateCheck> {
  return await hostBridge(host).request(UPDATE as never, { check: true } as never) as UpdateCheck;
}

/** Asks the host to update; `force` updates it while a turn is running. */
export async function updateHost(host: string, force = false): Promise<UpdateAnswer> {
  return await hostBridge(host).request(UPDATE as never, (force ? { force: true } : {}) as never) as UpdateAnswer;
}

/** Where this browser keeps the latest version it told a person about, per host, so the notice shows once per version. */
const toldKey = (host: string): string => `ahpw.update.told.${host}`;

/** The version this browser last told a person about for `host`, or null. */
function told(host: string): string | null {
  try { return localStorage.getItem(toldKey(host)); } catch { return null; }
}

function keepTold(host: string, latest: string): void {
  try { localStorage.setItem(toldKey(host), latest); } catch { /* a browser that keeps nothing tells again */ }
}

/**
 * Tells a person once that a newer ahpd is out for `host`: with Update when
 * this connection may update it, and with the command to run on the host when
 * it may not. A version told before is not told again in this browser.
 */
export function tellNewer(host: string, version: HostVersion, offers: Offers, name: string): void {
  if (!version.newer || version.latest === undefined || told(host) === version.latest) return;
  const latest = version.latest;
  const may = mayUpdateHost(offers, version);
  const published = tryNotify((notifications) => {
    notifications.publish({
      type: 'attention',
      tone: 'info',
      icon: EMOJIcon.download,
      title: translate('host/update/out', { latest }),
      description: may
        ? translate('host/update/outBody', { host: name, current: version.current })
        : translate('host/update/outRun', { host: name, current: version.current, command: UPDATE_COMMAND }),
      dismissAuto: false,
      actions: may
        ? [{ label: translate('host/update/button'), command: UPDATE_HOST, args: { host } }]
        : [{ label: translate('host/update/openHost'), command: 'ahp.openHostInfo', args: { host } }],
    });
  });
  if (published) keepTold(host, latest);
}

/** The hosts read so far, which the hourly read reads again. */
const reading = new Map<string, (version: HostVersion) => void>();
let timer: ReturnType<typeof setInterval> | undefined;

/**
 * Reads what `host` says about its version into the store, and calls `heard`
 * with an answer. A host that does not offer it, or fails to answer, is
 * written as null, and nothing is told. The host is read again each hour
 * while the page stays open.
 */
export async function readVersion(store: ReactiveStore, host: string, heard: (version: HostVersion) => void = () => {}): Promise<HostVersion | null> {
  reading.set(host, heard);
  if (timer === undefined && typeof setInterval === 'function') {
    timer = setInterval(() => {
      for (const [one, then] of reading) void readVersion(store, one, then);
    }, REREAD_MS);
  }
  const offers = store.get<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  if (!mayReadVersion(offers)) {
    store.set(ahpPaths(host).version, null);
    return null;
  }
  try {
    const version = await hostBridge(host).request(VERSION as never, {} as never) as HostVersion;
    store.set(ahpPaths(host).version, version);
    heard(version);
    return version;
  } catch {
    store.set(ahpPaths(host).version, null);
    return null;
  }
}
