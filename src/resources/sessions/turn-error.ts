/**
 * The page a turn's error offers to open. ahpd ends a turn whose agent waits
 * on an account's verification with `chat/error`, `errorType: 'authRequired'`,
 * and the page in `_meta["x-ahpd.link"]`; the message names the page and
 * holds no link.
 */

import { signInLink } from '../agents/sign-in.js';

/** The `_meta` key a turn's error names its verification page under. */
export const LINK_META = 'x-ahpd.link';

/** The error type of a turn whose agent waits on a sign-in or a verification. */
export const AUTH_REQUIRED = 'authRequired';

/** The `https:` page an `authRequired` error offers, else nothing. */
export function verificationLinkOf(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const { errorType, _meta: meta } = error as { errorType?: unknown; _meta?: unknown };
  if (errorType !== AUTH_REQUIRED || typeof meta !== 'object' || meta === null) return undefined;
  return signInLink((meta as Record<string, unknown>)[LINK_META]);
}
