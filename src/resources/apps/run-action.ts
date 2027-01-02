import type { Scena } from '@softov/scena/types';
import { askBefore, invokeOperation, sayRefused, type Operation } from '../../bridges/operations.js';
import { runOperation } from '../operations/run.js';
import type { AppAction } from './apps.js';

/**
 * Run the operation an application's action names, through the same path any
 * operation runs: a form when the operation takes input the action does not
 * give, else a question and `x-ahpd/invokeOperation`. The input the action
 * gives is sent as it is. Answers what the host answered, or undefined when
 * nothing ran here.
 */
export async function runAppAction(scena: Scena, host: string, action: AppAction, found: { operation: Operation; channel: string }): Promise<unknown> {
  const { operation, channel } = found;
  const input = action.operation.input;
  if (input === undefined) return await runOperation(scena, { host, channel }, operation);
  if (!(await askBefore(operation, undefined))) return undefined;
  try {
    return await invokeOperation(host, channel, operation, undefined, input);
  } catch (error) {
    sayRefused(operation, error);
    return undefined;
  }
}
