/**
 * The versions the page offers a host in `initialize`.
 *
 * The SDK's host runtime offers only `PROTOCOL_VERSION`, though its own
 * `SUPPORTED_PROTOCOL_VERSIONS` also lists the releases it stays compatible
 * with. That supported list leaves out the library's own `PROTOCOL_VERSION`,
 * so the offer adds it first by hand. A host answers with one version in its
 * caret range or refuses, so a `0.9` host such as VS Code's refused a client
 * offering `1.0.0` alone. The transport rewrites the request on its way out
 * (pure).
 *
 * `0.10.0` is the version VS Code 1.141's host speaks, and that host accepts
 * only `^0.10.0`. It is not a published release: VS Code gives it the wire
 * contract of `1.0.0`, and adds only the canvas actions, which the SDK's
 * reducers already fold. A host that answers `0.10.0` is read as a `1.0.0` host.
 * VS Code 1.148's host accepts `^1.0.0` and answers the highest version
 * offered, so it answers `1.1.0`; `0.10.0` serves only 1.141.
 *
 * The same rewrite adds the page's language, which the SDK's host runtime
 * leaves out: as `locale` on `initialize`, and on `reconnect`, which has no
 * `locale` field, as `_meta["ahpd.locale"]`, where ahpd reads it. A host that
 * reads it answers in that language.
 *
 * It adds the page's `clientInfo` as well, which the SDK's `initialize` drops:
 * what a host's client list shows for this page.
 */

import { getLocale } from '@softov/scena';
import { PROTOCOL_VERSION, SUPPORTED_PROTOCOL_VERSIONS } from '@microsoft/agent-host-protocol';
import type { AhpTransport } from '@microsoft/agent-host-protocol/client';
import { clientInfoOf, type ClientInfo } from './client-info.js';

/** VS Code 1.141's protocol version, offered after `1.0.0`. */
export const VSCODE_1_141_VERSION = '0.10.0';

/** The versions an `initialize` offers, most preferred first. */
export const OFFERED_PROTOCOL_VERSIONS: readonly string[] = Object.freeze([
  ...(SUPPORTED_PROTOCOL_VERSIONS.includes(PROTOCOL_VERSION) ? [] : [PROTOCOL_VERSION]),
  ...SUPPORTED_PROTOCOL_VERSIONS.flatMap((version) =>
    version === '1.0.0' ? [version, VSCODE_1_141_VERSION] : version === VSCODE_1_141_VERSION ? [] : [version],
  ),
]);

/** The `_meta` key a `reconnect` carries the language under. */
export const RECONNECT_LOCALE = 'ahpd.locale';

/**
 * An `initialize` request offering `OFFERED_PROTOCOL_VERSIONS`, and an
 * `initialize` or `reconnect` carrying `locale` when one is given; an
 * `initialize` carries `clientInfo` when one is given; any other frame as it
 * came.
 */
export function offeringEveryVersion<T>(message: T, locale?: string, clientInfo?: ClientInfo): T {
  const body = record(typeof message === 'string' ? parsed(message) : message);
  if (body?.method !== 'initialize' && body?.method !== 'reconnect') return message;
  if (body.method === 'reconnect' && locale === undefined) return message;
  const given = record(body.params);
  const params = body.method === 'initialize'
    ? { ...given, protocolVersions: [...OFFERED_PROTOCOL_VERSIONS], ...(locale === undefined ? {} : { locale }), ...(clientInfo === undefined ? {} : { clientInfo }) }
    : { ...given, _meta: { ...record(given?._meta), [RECONNECT_LOCALE]: locale } };
  const rewritten = { ...body, params };
  return (typeof message === 'string' ? JSON.stringify(rewritten) : rewritten) as T;
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** The same transport, with an `initialize` offering `OFFERED_PROTOCOL_VERSIONS`, the page's `locale` and its `clientInfo` on its way out. */
export function offering(inner: AhpTransport): AhpTransport {
  return {
    send: (message) => inner.send(offeringEveryVersion(message, getLocale(), clientInfoOf())),
    close: () => inner.close(),
    recv: () => inner.recv(),
  };
}
