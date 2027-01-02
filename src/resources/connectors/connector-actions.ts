/**
 * A connector's operations as its page draws them. Sign in is the head's
 * button while the connector holds no credential; once the host offers Sign
 * out, Sign in moves to the "..." menu as Sign in again, beside Sign out.
 */
import type { Scena } from '@softov/scena/types';
import type { PickerAction } from '@softov/scena/types';
import { type Operation } from '../../bridges/operations.js';
import { operationItems, type OperationPlace } from '../operations/run.js';

const SIGNIN_OPERATION = 'connector/signin';
const SIGNOUT_OPERATION = 'connector/logout';
const UPDATE_OPERATION = 'connector/update';

export interface ConnectorActions {
  /** The head's primary button: Sign in while signed out. */
  main: Operation[];
  /** The menu's operations, in order. */
  menu: Operation[];
  /** The one that asks first, left to the Settings danger zone. */
  danger: Operation[];
  /** Whether the record holds a credential to sign out of. */
  signedIn: boolean;
}

/** Splits a connector's operations between the head, its menu and its danger zone. */
export function connectorActions(operations: readonly Operation[]): ConnectorActions {
  const signedIn = operations.some((one) => one.id === SIGNOUT_OPERATION);
  const signIn = operations.find((one) => one.id === SIGNIN_OPERATION);
  const signOut = operations.find((one) => one.id === SIGNOUT_OPERATION);
  const others = operations.filter((one) => one !== signIn && one !== signOut && one.id !== UPDATE_OPERATION);
  const edit = operations.filter((one) => one.id === UPDATE_OPERATION);
  const plain = others.filter((one) => one.confirmation === undefined);
  return {
    main: signIn === undefined || signedIn ? [] : [signIn],
    menu: [...edit, ...(signIn !== undefined && signedIn ? [signIn] : []), ...plain, ...(signOut === undefined ? [] : [signOut])],
    danger: others.filter((one) => one.confirmation !== undefined),
    signedIn,
  };
}

/** The menu items; Sign in again is titled by `again`, and Sign out asks its host's question first. */
export function connectorMenuItems(
  scena: Scena,
  place: OperationPlace,
  actions: ConnectorActions,
  again: string,
  run: (operation: Operation) => unknown,
): PickerAction[] {
  return operationItems(scena, place, actions.menu, [], run).map((item, index) => {
    const operation = actions.menu[index];
    if (operation?.id === SIGNIN_OPERATION) return { ...item, title: again };
    return item;
  });
}
