/**
 * An agent's operations as its page and its menu draw them. Install and Log
 * in are its main actions, drawn first where a person sees the agent's state,
 * though both ask the host's question first. `loginCode` is the sign-in's
 * code field, never a button. What else asks first, Remove, stays in the
 * danger zone; the rest are the head's buttons.
 */

import type { Scena } from '@softov/scena/types';
import type { Operation } from '../../bridges/operations.js';
import { settleProgress } from '../../shell/notify/progress.js';
import { runOperation, type OperationPlace } from '../operations/run.js';
import { noteSignInAnswer } from './sign-in.js';

/** The operations drawn first, in this order. */
export const MAIN_ACTIONS: readonly string[] = ['install', 'login'];

/** The operation that sends a sign-in's code, which the sign-in draws as its field. */
export const CODE_ACTION = 'loginCode';

/** A record's operations, split by where they are drawn. */
export interface AgentActions {
  /** Install and Log in, as primary buttons. */
  main: Operation[];
  /** `loginCode`, when the person may send a code now. */
  code?: Operation;
  /** The head's buttons: what asks nothing first. */
  plain: Operation[];
  /** The danger zone: what asks first and is not a main action. */
  danger: Operation[];
}

/**
 * Split the operations a person may run on a record, which `runnableBy`
 * already filtered by their grants.
 */
export function agentActions(operations: readonly Operation[]): AgentActions {
  const main = MAIN_ACTIONS.flatMap((id) => operations.filter((one) => one.id === id));
  const code = operations.find((one) => one.id === CODE_ACTION);
  const rest = operations.filter((one) => !MAIN_ACTIONS.includes(one.id) && one.id !== CODE_ACTION);
  return {
    main,
    ...(code === undefined ? {} : { code }),
    plain: rest.filter((one) => one.confirmation === undefined),
    danger: rest.filter((one) => one.confirmation !== undefined),
  };
}

/** The operations an agent's menu offers: every one but the code, which only its page takes. */
export const menuOperations = (operations: readonly Operation[]): Operation[] => operations.filter((one) => one.id !== CODE_ACTION);

type Bag = Record<string, unknown>;

/**
 * Mark the notification of a run that has ended, from its answer: an install
 * answers once it ends, a sign-in only when it ended before its link. A run
 * still going says nothing here; its last frame ends it.
 */
export function settleAnswer(host: string, answer: unknown): void {
  const held = typeof answer === 'object' && answer !== null ? answer as Bag : {};
  const token = held.progressToken;
  if (typeof token !== 'string' || typeof held.ok !== 'boolean') return;
  settleProgress(host, token, held.ok, typeof held.output === 'string' ? held.output : undefined);
}

/** Run one of an agent's operations through `runOperation`, and act on its answer: a sign-in's link and terminal are kept for its page. */
export async function runAgentOperation(scena: Scena, place: OperationPlace, operation: Operation): Promise<unknown> {
  const answer = await runOperation(scena, place, operation);
  if (answer === undefined) return undefined;
  if (operation.id === 'login' && place.target !== undefined) noteSignInAnswer(scena.store, place.host, place.target, answer);
  settleAnswer(place.host, answer);
  return answer;
}
