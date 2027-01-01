/**
 * An agent's sign-in as its page draws it, from ahpd's `login` operation.
 *
 * The host answers `login` with the terminal the sign-in runs in, its
 * progress token and, once the program printed it, the sign-in link; each
 * frame of that token names the same in `_meta`. Both fill one entry for each
 * host and agent, kept in the store for the page and never written to disk:
 * the link, the terminal and the token. Nothing secret is in it.
 *
 * A code the program shows for the person to enter on the page (`x-ahpd.userCode`)
 * is kept too: it is one-time, and is of no use without their own account.
 *
 * The code the sign-in page shows and the person pastes back is never kept. The page's field holds it,
 * `sendCode` reads it once, sends it with `loginCode` and empties the field,
 * whatever the host answers.
 */

import type { BindingPath, ReactiveStore } from '@softov/scena/types';
import { AGENTS } from '../../bridges/agents.js';
import { invokeOperation, type Operation } from '../../bridges/operations.js';
import { isLastFrame, metaText, type ProgressFrame } from '../../bridges/progress.js';
import { hostSaid } from '../../bridges/said.js';
import { TERMINAL_META } from '../../shell/notify/progress.js';
import { openSite } from '../../shell/sites/open.js';

/** One agent's last sign-in on this page. */
export interface SignIn {
  /** The progress token of the sign-in, which tells a new one from the last. */
  token: string;
  /** The page to sign in on, `https:` only. */
  link?: string;
  /** The one-time code to enter on that page, when the host sends one. */
  userCode?: string;
  /** The terminal the sign-in runs in, kept after it ends to read what went wrong. */
  terminal?: string;
  /** Whether its last frame came. */
  ended?: boolean;
}

/** Each agent's last sign-in, by `signInKey`. */
export type SignIns = Readonly<Record<string, SignIn>>;

/** Where the sign-ins are kept, in memory. */
export const SIGN_INS = '$/ahp/agents/signIns' as BindingPath;

/** The tokens ahpd gives a sign-in: `x-ahpd-agents/login/<id>/<uuid>`. */
const LOGIN_TOKEN = 'x-ahpd-agents/login/';

/** The key of one agent's sign-in. */
export const signInKey = (host: string, id: string): string => `${host}\u{0000}${id}`;

/** A link the page may open: an `https:` URL, whole; anything else is no link. */
export function signInLink(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Open a sign-in or a verification link in the person's own browser, in a new tab that cannot
 * reach back to this page or learn it from the referrer, through `openSite`,
 * as every page outside ahpw opens: a site the browser does not trust yet is
 * asked about first. A link that is not `https:` opens nothing. Answers
 * whether it went to be opened.
 */
export function openSignInPage(link: unknown, open: (url: string, features: string) => unknown = (url, features) => openSite(url, features)): boolean {
  const kept = signInLink(link);
  if (kept === undefined) return false;
  void open(kept, 'noopener,noreferrer');
  return true;
}

/** What a `verify` answer says: whether the account is verified, and the page to verify it on, `https:` only. */
export interface VerifyAnswer {
  verified: boolean;
  link?: string;
}

/**
 * Read a `verify` answer, `{ verified, link?, row }`. A link that is not
 * `https:` is no link. A verified account has no page to open.
 */
export function verifyAnswer(answer: unknown): VerifyAnswer {
  const said = typeof answer === 'object' && answer !== null ? answer as Record<string, unknown> : {};
  if (said.verified === true) return { verified: true };
  const link = signInLink(said.link);
  return { verified: false, ...(link === undefined ? {} : { link }) };
}

/** The sign-ins with what one frame says; the same object when the frame is not a sign-in's. */
export function withFrame(held: SignIns, host: string, frame: ProgressFrame): SignIns {
  if (!frame.progressToken.startsWith(LOGIN_TOKEN)) return held;
  const id = metaText(frame, 'x-ahpd.agent') ?? frame.progressToken.slice(LOGIN_TOKEN.length).split('/')[0];
  if (id === undefined || id === '') return held;
  const key = signInKey(host, id);
  const before = held[key]?.token === frame.progressToken ? held[key] : undefined;
  const link = signInLink(frame._meta?.['x-ahpd.link']) ?? before?.link;
  const terminal = metaText(frame, TERMINAL_META) ?? before?.terminal;
  const userCode = metaText(frame, 'x-ahpd.userCode') ?? before?.userCode;
  const next: SignIn = {
    token: frame.progressToken,
    ...(link === undefined ? {} : { link }),
    ...(userCode === undefined ? {} : { userCode }),
    ...(terminal === undefined ? {} : { terminal }),
    ...(isLastFrame(frame) || before?.ended === true ? { ended: true } : {}),
  };
  return { ...held, [key]: next };
}

/** The sign-ins with what a `login` answer says; the same object for an answer with no token. */
export function withAnswer(held: SignIns, host: string, id: string, answer: unknown): SignIns {
  const said = typeof answer === 'object' && answer !== null ? answer as Record<string, unknown> : {};
  const token = said.progressToken;
  if (typeof token !== 'string') return held;
  const key = signInKey(host, id);
  const before = held[key]?.token === token ? held[key] : undefined;
  const link = signInLink(said.link) ?? before?.link;
  const terminal = typeof said.terminal === 'string' && said.terminal !== '' ? said.terminal : before?.terminal;
  return {
    ...held,
    [key]: {
      token,
      ...(link === undefined ? {} : { link }),
      ...(before?.userCode === undefined ? {} : { userCode: before.userCode }),
      ...(terminal === undefined ? {} : { terminal }),
      ...(said.running === false || before?.ended === true ? { ended: true } : {}),
    },
  };
}

/** Keep what a frame says of a sign-in. */
export function noteSignInFrame(store: ReactiveStore, host: string, frame: ProgressFrame): void {
  const held = store.get<SignIns>(SIGN_INS) ?? {};
  const next = withFrame(held, host, frame);
  if (next !== held) store.set(SIGN_INS, next);
}

/** Keep what a `login` answer says of a sign-in. */
export function noteSignInAnswer(store: ReactiveStore, host: string, id: string, answer: unknown): void {
  const held = store.get<SignIns>(SIGN_INS) ?? {};
  const next = withAnswer(held, host, id, answer);
  if (next !== held) store.set(SIGN_INS, next);
}

/** What holds the code until it is sent: the page's input, or anything with a `value`. */
export interface CodeHolder {
  value: string;
}

/**
 * Send the code a person pasted into `field` with `loginCode`, and empty the
 * field once the host answered, whatever it answered. Answers null when the
 * host took it, else the host's refusal in its words, with the code taken
 * out should the words hold it. The code goes only into the request's body.
 */
export async function sendCode(host: string, id: string, operation: Operation, field: CodeHolder): Promise<string | null> {
  const code = field.value.trim();
  try {
    if (code === '') return null;
    await invokeOperation(host, AGENTS.channel, operation, id, { code });
    return null;
  } catch (error) {
    const words = hostSaid(error);
    return words.split(code).join('\u{2022}\u{2022}\u{2022}');
  } finally {
    field.value = '';
  }
}
