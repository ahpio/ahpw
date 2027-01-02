/**
 * A records channel that lists `operations`, as ahpd's tunnels and clients
 * channels do, and the one command that runs them, `x-ahpd/invokeOperation`.
 *
 * The state is `{ records, operations }`: the records fold as any records
 * channel's do, and `<scheme>/operations` replaces the list. Each operation
 * names the scopes it runs on: `list` is the channel as a whole, any other
 * scope is one record, which an invocation names as `target: { id }`. A record
 * operation belongs to a `kind`; a record that has a `kind` takes only that
 * kind's operations, and a record with none takes them all. A record that
 * lists `operations`, the ids it offers now, takes only those, so an enabled
 * record offers Disable and not Enable; a record from an older host lists none
 * and takes every operation of its kind. A record whose `operation` names the
 * call running on it, as `{ id: 'install', status: 'running' }`, makes that
 * operation `running` on it, which turns its button off.
 */

import { translate } from '@softov/scena';
import { confirm } from '../shell/notify/confirm.js';
import { failed } from '../shell/notify/say.js';
import { textOf } from './words.js';
import { hostBridge } from './data.js';
import { isDanger, type Operation, type OperationsState } from './operations-state.js';

export { isDanger, operationsReducer, type Operation, type OperationsState, type OperationStatus } from './operations-state.js';

type Bag = Record<string, unknown>;

/** The command every channel with operations is served by. */
export const INVOKE_OPERATION = 'x-ahpd/invokeOperation';

/** What a person reads for an operation: its label, or its id when it has none. */
export const labelOf = (operation: Operation): string => operation.label ?? operation.id;

/** The operations that run on the channel as a whole. */
export function listOperations(state: OperationsState<unknown> | undefined): Operation[] {
  return (state?.operations ?? []).filter((one) => one.scopes.includes('list'));
}

/** The id of the operation a record says is running on it, from its `operation`, or undefined. */
function runningOn(held: Bag): string | undefined {
  const call = held.operation;
  if (typeof call !== 'object' || call === null) return undefined;
  const { id, status } = call as Bag;
  return typeof id === 'string' && status === 'running' ? id : undefined;
}

/**
 * The operations that run on one record now: those of its `kind`, or every
 * record operation when it has no `kind`, and only the ids its `operations`
 * names when it names them. The one its `operation` says is running is
 * `running`.
 */
export function rowOperations(state: OperationsState<unknown> | undefined, record: unknown): Operation[] {
  const held = typeof record === 'object' && record !== null ? record as Bag : {};
  const kind = held.kind;
  const offered = Array.isArray(held.operations) ? held.operations.filter((one): one is string => typeof one === 'string') : undefined;
  const busy = runningOn(held);
  const own = ownOperations(held);
  return (state?.operations ?? [])
    .filter((one) =>
      one.scopes.some((scope) => scope !== 'list')
      && (typeof kind !== 'string' || one.kind === kind)
      && (offered === undefined || offered.includes(one.id)))
    // A record's own definition wins: its form and its words are the record's, such as an Edit with its adapter's fields.
    .map((one) => {
      const mine = own.get(one.id);
      return mine === undefined ? one : { ...one, ...mine, status: one.status };
    })
    .map((one) => (one.id === busy ? { ...one, status: 'running' } : one));
}

/** The operations a record defines itself in `rowOperations`, by id: a form or a label that is the record's own. */
function ownOperations(held: Bag): Map<string, Partial<Operation>> {
  const listed = Array.isArray(held.rowOperations) ? held.rowOperations : [];
  const out = new Map<string, Partial<Operation>>();
  for (const one of listed) {
    if (typeof one !== 'object' || one === null) continue;
    const id = (one as Bag).id;
    if (typeof id === 'string' && id !== '') out.set(id, one as Partial<Operation>);
  }
  return out;
}


/** The params `x-ahpd/invokeOperation` takes; a target and an input go only when given. */
export function invokeParams(channel: string, operation: Operation, target?: string, input?: Bag): Bag {
  return {
    channel,
    operationId: operation.id,
    ...(target === undefined ? {} : { target: { id: target } }),
    ...(input === undefined ? {} : { input }),
  };
}

/**
 * The input an operation's form starts from: what the record holds, and for
 * each required field it does not hold, the field's `default` or the one value
 * an enum of one allows. A form shows those values, so it sends them too.
 */
export function startingInput(schema: Bag, held: Bag): Bag {
  const fields = schema.properties !== null && typeof schema.properties === 'object' ? schema.properties as Record<string, Bag> : {};
  const required = Array.isArray(schema.required) ? schema.required.filter((name): name is string => typeof name === 'string') : [];
  const out: Bag = { ...held };
  for (const name of required) {
    if (out[name] !== undefined) continue;
    const field = fields[name] ?? {};
    if (field.default !== undefined) out[name] = field.default;
    else if (Array.isArray(field.enum) && field.enum.length === 1) out[name] = field.enum[0];
  }
  return out;
}

/** The id of the record an operation's answer names, or nothing. */
export function madeId(answer: unknown): string | undefined {
  const id = answer !== null && typeof answer === 'object' ? (answer as Bag).id : undefined;
  return typeof id === 'string' && id !== '' ? id : undefined;
}

/** Run one operation on the host; the host's answer, the record or `{}`. A refusal throws. */
export async function invokeOperation(host: string, channel: string, operation: Operation, target?: string, input?: Bag): Promise<unknown> {
  const answer = await hostBridge(host).request(INVOKE_OPERATION as never, invokeParams(channel, operation, target, input) as never);
  // Making, archiving or removing a collection or an application moves the channels the host serves, which the page read at connect.
  if (MOVES_CHANNELS.includes(channel)) void hostBridge(host).refreshOffers().catch(() => undefined);
  return answer;
}

/** The channels whose operations add or remove channels the host serves. */
export const MOVES_CHANNELS: readonly string[] = ['x-ahpd-collections://', 'x-ahpd-apps://'];

/** The host's command that answers an operation's form as the caller would fill it. */
export const OPERATION_FORM = 'x-ahpd/operationForm';

/**
 * One operation's form as the host fills it for this connection, such as the
 * owners a person may name, from `x-ahpd/operationForm`. A host that does not
 * serve it, or refuses, answers the operation as the list gave it.
 */
export async function operationForm(host: string, methods: readonly string[], channel: string, operation: Operation, target?: string): Promise<Operation> {
  if (!methods.includes(OPERATION_FORM)) return operation;
  try {
    const answer = await hostBridge(host).request(OPERATION_FORM as never, invokeParams(channel, operation, target) as never) as { operation?: Operation } | undefined;
    return answer?.operation ?? operation;
  } catch {
    return operation;
  }
}

/**
 * The operations that only read, by channel: running one changes nothing on
 * the host, so ahpw asks nothing before it unless the host gives it a
 * `confirmation`. The wire names no such flag, so ahpw keeps the list; an
 * operation not on it asks first, as every action does.
 */
export const READ_ONLY: Readonly<Record<string, readonly string[]>> = {
  // Reads an agent's verification page again; the answer is the page to open.
  'x-ahpd-agents://': ['verify'],
};

/** Whether an operation on `channel` only reads, as `READ_ONLY` lists it. */
export const readsOnly = (channel: string, operation: Operation): boolean => READ_ONLY[channel]?.includes(operation.id) === true;

/** Ask the operation's own question, when it has one; true when there is none. */
export async function askFirst(operation: Operation): Promise<boolean> {
  if (operation.ask === false) return true;
  const question = textOf(operation.confirmation);
  if (question === '') return true;
  return await confirm({ title: labelOf(operation), body: question, confirmLabel: labelOf(operation), tone: isDanger(operation) || operation.tone === 'danger' ? 'danger' : 'default' });
}

/**
 * Ask before an operation that runs at once, with no form: the operation's own
 * question when it has one, else its label and the record's name as the
 * question and its description as the answer's note.
 */
export async function askBefore(operation: Operation, name: string | undefined): Promise<boolean> {
  if (operation.ask === false) return true;
  if (textOf(operation.confirmation) !== '') return await askFirst(operation);
  const label = labelOf(operation);
  return await confirm({
    title: name === undefined ? translate('operations/askList', { label }) : translate('operations/ask', { label, name }),
    body: operation.description ?? '',
    confirmLabel: label,
    tone: 'default',
  });
}

/** Say a refusal of an operation, with the host's own words. */
export function sayRefused(operation: Operation, error: unknown): void {
  failed(translate('operations/failed', { label: labelOf(operation) }), error);
}
