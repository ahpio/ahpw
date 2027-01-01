/**
 * An agent's sign-in as its page draws it, from ahpd's `signin` operation.
 *
 * A sign-in the host keeps as a flow is kept for the page, in memory and never
 * written to disk, with the page and the one-time code it shows. The host
 * holds the rest, so a page that reloaded asks for it back with `signin` and
 * `resume`. The code a person pastes back is never kept: the step's field
 * holds it until `finishAgentSignIn` sends it once.
 */

import type { BindingPath, ReactiveStore } from '@softov/scena/types';
import { AGENTS } from '../../bridges/agents.js';
import { RpcTimeoutError } from '@microsoft/agent-host-protocol/client';
import { hostBridge } from '../../bridges/data.js';
import { openSite } from '../../shell/sites/open.js';

/** A sign-in the host keeps as a flow, as its `signin` answered it. */
export interface AgentFlow {
  /** `wait` and `poll` end by themselves, as a device sign-in does; `code` takes a pasted code. */
  kind: 'wait' | 'poll' | 'code';
  /** The page to sign in on, `https:` only; empty when the agent is signed in already. */
  url: string;
  /** What the host's finish names. */
  state: string;
  /** The one-time code to type on the page. */
  code?: string;
  /** What the vendor said to do. */
  message?: string;
  /** When the sign-in ends, in milliseconds. */
  until: number;
}

/** One agent's sign-in on this page, the flow the host keeps for this person. */
export interface SignIn {
  flow: AgentFlow;
}

/** Each agent's last sign-in, by `signInKey`. */
export type SignIns = Readonly<Record<string, SignIn>>;

/** Where the sign-ins are kept, in memory. */
export const SIGN_INS = '$/ahp/agents/signIns' as BindingPath;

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

/** Read a `signin` answer, `{ state, kind, url, code?, message?, expires, row }`; nothing for one that is not a sign-in. */
export function flowOf(answer: unknown, now: number = Date.now()): AgentFlow | undefined {
  const said = typeof answer === 'object' && answer !== null ? answer as Record<string, unknown> : {};
  const kind = said.kind;
  if ((kind !== 'wait' && kind !== 'poll' && kind !== 'code') || typeof said.state !== 'string' || said.state === '') return undefined;
  const url = said.url === '' ? '' : signInLink(said.url);
  if (url === undefined) return undefined;
  const expires = typeof said.expires === 'number' && said.expires > 0 ? said.expires : 0;
  return {
    kind,
    url,
    state: said.state,
    ...(typeof said.code === 'string' && said.code !== '' ? { code: said.code } : {}),
    ...(typeof said.message === 'string' && said.message !== '' ? { message: said.message } : {}),
    until: now + expires * 1000,
  };
}

/** The sign-ins with the flow a `signin` answer names, under the flow's own token; the same object for an answer that is no flow. */
export function withFlow(held: SignIns, host: string, id: string, answer: unknown, now: number = Date.now()): SignIns {
  const flow = flowOf(answer, now);
  if (flow === undefined) return held;
  const key = signInKey(host, id);
  return { ...held, [key]: { flow } };
}

/** Keep the flow a `signin` answer names. */
export function noteSignInFlow(store: ReactiveStore, host: string, id: string, answer: unknown): void {
  const held = store.get<SignIns>(SIGN_INS) ?? {};
  const next = withFlow(held, host, id, answer);
  if (next !== held) store.set(SIGN_INS, next);
}

/** Forget one agent's flow, when it ended or was given up. */
export function dropSignInFlow(store: ReactiveStore, host: string, id: string): void {
  const held = store.get<SignIns>(SIGN_INS) ?? {};
  const key = signInKey(host, id);
  if (held[key] === undefined) return;
  const { [key]: _gone, ...rest } = held;
  store.set(SIGN_INS, rest);
}

/** Ask for the caller's own waiting sign-in back, as a page does after a reload. It starts none. */
export async function resumeAgentSignIn(host: string, id: string): Promise<unknown> {
  return await hostBridge(host).request(AGENTS.signin as never, { id, resume: true } as never) as unknown;
}

/** Finish a flow: send the pasted code to a `code` flow, or wait for the approval of the others. */
export async function finishAgentSignIn(host: string, id: string, state: string, code?: string): Promise<void> {
  const params = code === undefined ? { id, state } : { id, state, code };
  await hostBridge(host).request(AGENTS.signinFinish as never, params as never);
}

/**
 * Wait for a flow that ends by itself. The host holds the finish until the
 * person is done, which may outlast the client's request timeout, and answers
 * the same outcome to each finish until the sign-in ends, so a finish that
 * timed out is sent again.
 */
export async function awaitAgentSignIn(host: string, id: string, state: string, until: number, now: () => number = Date.now): Promise<void> {
  for (;;) {
    try {
      await finishAgentSignIn(host, id, state);
      return;
    } catch (caught) {
      if (!(caught instanceof RpcTimeoutError) || now() >= until) throw caught;
    }
  }
}
