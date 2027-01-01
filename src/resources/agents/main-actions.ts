/**
 * An agent's operations as its page and its menu draw them. Install and the
 * one sign-in action its state calls for are its main actions, drawn first
 * where a person sees the agent's state, though each asks the host's
 * question first when it has one. `loginCode` is the sign-in's code field,
 * never a button. What else asks first, Remove, stays in the danger zone;
 * the rest are the head's buttons.
 *
 * The row's `signIn` chooses the sign-in action: Log in while it is
 * `required`, Open verification page while it is `verify`, and none once it
 * is `ready`. Signed in, Log in moves to the row's menu as Sign in again. A
 * row that offers `logout` puts Sign out beside it. A row from a host that
 * says no `signIn` draws Install and Log in, as before.
 */

import { translate } from '@softov/scena';
import type { PickerAction, Scena } from '@softov/scena/types';
import type { SignInState } from '../../bridges/agents.js';
import type { Operation } from '../../bridges/operations.js';
import { settleProgress } from '../../shell/notify/progress.js';
import { operationItems, runOperation, type OperationPlace } from '../operations/run.js';
import { done, warn } from '../../shell/notify/say.js';
import { noteSignInAnswer, noteSignInFlow, openSignInPage, verifyAnswer } from './sign-in.js';

/** The operations drawn first by a row that says no sign-in state, in this order. */
export const MAIN_ACTIONS: readonly string[] = ['install', 'login'];

/** The operation that signs an agent in, as a terminal program. */
export const LOGIN_ACTION = 'login';

/** The operation that signs an agent in as a flow the host keeps; a row that offers it is drawn by it, not by `login`. */
export const SIGNIN_ACTION = 'signin';

/** The operation that signs an agent out, offered in the row's menu only. */
export const LOGOUT_ACTION = 'logout';

/** The operation that answers the page an account is verified on. */
export const VERIFY_ACTION = 'verify';

/** The operation that sends a sign-in's code, which the sign-in draws as its field. */
export const CODE_ACTION = 'loginCode';

/** A record's operations, split by where they are drawn. */
export interface AgentActions {
  /** Install and the sign-in action, as primary buttons. */
  main: Operation[];
  /** `loginCode`, when the person may send a code now. */
  code?: Operation;
  /** Log in, for the menu only, while the agent is signed in. */
  again?: Operation;
  /** The head's buttons: what asks nothing first. */
  plain: Operation[];
  /** The danger zone: what asks first and is not a main action. */
  danger: Operation[];
}

/** The ids drawn first for a sign-in state: Install, then the one sign-in action, if any. */
const mainIds = (signIn: SignInState | undefined, login: string = LOGIN_ACTION): readonly string[] => {
  if (signIn === undefined) return login === LOGIN_ACTION ? MAIN_ACTIONS : ['install', login];
  if (signIn === 'required') return ['install', login];
  if (signIn === 'verify') return ['install', VERIFY_ACTION];
  return ['install'];
};

/**
 * Split the operations a person may run on a record, which `runnableBy`
 * already filtered by their grants, by the record's sign-in state. With a
 * state, Log in and Open verification page show only as the main action
 * the state calls for, and Log in is `again` once the agent is signed in.
 * Sign out is never drawn here; the row's menu holds it.
 */
export function agentActions(operations: readonly Operation[], signIn?: SignInState): AgentActions {
  // A row that offers `signin` is drawn by it, and `login` is left out while both are offered.
  const flows = operations.some((one) => one.id === SIGNIN_ACTION);
  const loginId = flows ? SIGNIN_ACTION : LOGIN_ACTION;
  const leading = mainIds(signIn, loginId);
  const main = leading.flatMap((id) => operations.filter((one) => one.id === id));
  const code = operations.find((one) => one.id === CODE_ACTION);
  const login = operations.find((one) => one.id === loginId);
  const again = signIn === 'verify' || signIn === 'ready' ? login : undefined;
  // With a state, the sign-in operations are drawn only where the state puts them.
  const placed = signIn === undefined ? [] : [LOGIN_ACTION, SIGNIN_ACTION, VERIFY_ACTION];
  const rest = operations.filter((one) => !leading.includes(one.id) && one.id !== CODE_ACTION && one.id !== LOGOUT_ACTION && !placed.includes(one.id) && (!flows || one.id !== LOGIN_ACTION));
  return {
    main,
    ...(code === undefined ? {} : { code }),
    ...(again === undefined ? {} : { again }),
    plain: rest.filter((one) => one.confirmation === undefined),
    danger: rest.filter((one) => one.confirmation !== undefined),
  };
}

/** The operations an agent's menu offers: every one but the code, which only its page takes. */
export const menuOperations = (operations: readonly Operation[]): Operation[] => operations.filter((one) => one.id !== CODE_ACTION);

/** An agent's menu, in order: the main actions, then Sign in again, then Sign out, then the rest. */
export interface AgentMenu {
  main: Operation[];
  again?: Operation;
  /** Sign out, for the menu only, when the row offers it and the person may run it. */
  signOut?: Operation;
  rest: Operation[];
}

/** The menu of a row in the agents list, from the operations a person may run and the row's sign-in state. */
export function agentMenu(operations: readonly Operation[], signIn?: SignInState): AgentMenu {
  const split = agentActions(operations, signIn);
  const signOut = operations.find((one) => one.id === LOGOUT_ACTION);
  // A row with no state keeps today's menu: every operation but the code after the main ones.
  const rest = signIn === undefined
    ? menuOperations(operations).filter((one) => !split.main.includes(one) && one.id !== LOGOUT_ACTION)
    : [...split.plain, ...split.danger];
  return {
    main: split.main,
    ...(split.again === undefined ? {} : { again: split.again }),
    ...(signOut === undefined ? {} : { signOut }),
    rest,
  };
}

/**
 * The items of a split agent menu: the main actions lead, Sign in again and
 * Sign out follow, and the rest opens the last group, out of red.
 */
function menuItemsOf(scena: Scena, place: OperationPlace, { main, again, signOut, rest }: AgentMenu): PickerAction[] {
  const first = [...main, ...(again === undefined ? [] : [again]), ...(signOut === undefined ? [] : [signOut])];
  const all = [...first, ...rest];
  return operationItems(scena, place, all, first.map((one) => one.id), (operation) => runAgentOperation(scena, place, operation))
    .map((item, at) => {
      const operation = all[at];
      if (operation === again) return { ...item, title: translate('agents/signIn/again'), group: 'more' };
      if (operation === signOut) return { ...item, title: translate('agents/signIn/signOut'), group: 'more' };
      if (at < main.length) return item;
      return { ...item, group: 'more' };
    });
}

/**
 * The menu items of a row in the agents list. Install and the sign-in action
 * lead; Sign in again opens the last group, out of red, with Sign out beside
 * it, before the rest.
 */
export function agentMenuItems(scena: Scena, place: OperationPlace, operations: readonly Operation[], signIn?: SignInState): PickerAction[] {
  return menuItemsOf(scena, place, agentMenu(operations, signIn));
}

/**
 * The menu items of an agent's page: Sign in again, Sign out and the row
 * menu's plain operations. The main actions stay the head's buttons, and the
 * danger operations stay in the Settings zone, so no operation is drawn twice.
 */
export function agentPageMenuItems(scena: Scena, place: OperationPlace, operations: readonly Operation[], signIn?: SignInState): PickerAction[] {
  const menu = agentMenu(operations, signIn);
  return menuItemsOf(scena, place, {
    main: [],
    ...(menu.again === undefined ? {} : { again: menu.again }),
    ...(menu.signOut === undefined ? {} : { signOut: menu.signOut }),
    rest: menu.rest.filter((one) => one.confirmation === undefined),
  });
}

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

/**
 * Act on a `verify` answer: open its `https:` page in the person's own
 * browser, or say that the account is verified, or that there is no page to
 * open. The link is opened and dropped; nothing keeps it.
 */
export function actOnVerify(answer: unknown, open?: (url: string, features: string) => unknown): void {
  const read = verifyAnswer(answer);
  if (read.verified) {
    done(translate('agents/verify/verified'));
    return;
  }
  if (read.link !== undefined && (open === undefined ? openSignInPage(read.link) : openSignInPage(read.link, open))) return;
  warn(translate('agents/verify/noPage'));
}

/**
 * Run one of an agent's operations through `runOperation`, and act on its
 * answer: a sign-in's link and terminal are kept for its page, and a
 * verification's page is opened.
 */
export async function runAgentOperation(scena: Scena, place: OperationPlace, operation: Operation): Promise<unknown> {
  const answer = await runOperation(scena, place, operation);
  if (answer === undefined) return undefined;
  if (operation.id === VERIFY_ACTION) actOnVerify(answer);
  if (operation.id === LOGIN_ACTION && place.target !== undefined) noteSignInAnswer(scena.store, place.host, place.target, answer);
  if (operation.id === SIGNIN_ACTION && place.target !== undefined) noteSignInFlow(scena.store, place.host, place.target, answer);
  settleAnswer(place.host, answer);
  return answer;
}
