import { type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { Modal } from '../../ui/index.js';
import { CONNECTORS, type AdapterRow, type ConnectorRow, type SignInStarted } from '../../bridges/connectors.js';
import { invokeOperation, labelOf, type Operation } from '../../bridges/operations.js';
import { SignInStep } from './SignInStep.js';

type Bag = Record<string, unknown>;

const nonEmpty = (value: unknown): value is string => typeof value === 'string' && value !== '';

/**
 * The start `connector/signin` answered, as the sign-in step reads it: a device
 * code with its page and expiry, or a page to sign in on and paste a code from.
 */
export function startedOf(answer: unknown): SignInStarted {
  const held = (typeof answer === 'object' && answer !== null ? answer : {}) as Bag;
  if (!nonEmpty(held.url) || !nonEmpty(held.state)) throw new Error('connector/signin answered no sign-in');
  if (held.flow === 'device' && nonEmpty(held.code) && typeof held.expires === 'number') {
    return { flow: 'device', url: held.url, state: held.state, code: held.code, expires: held.expires };
  }
  return { flow: 'code', url: held.url, state: held.state };
}

/**
 * A connector's own Sign in, from the button its record offers: the host starts
 * it from the record through `connector/signin`, and the step shows the page or
 * the code and finishes it. The dialog closes once it is signed in.
 */
export function SignInDialog({ host, row, adapter, operation, onClose }: {
  host: string;
  row: ConnectorRow;
  adapter: AdapterRow;
  operation: Operation;
  onClose: () => void;
}): ReactElement | null {
  const signIn = adapter.signIn;
  if (signIn === undefined) return null;
  // Over the whole window, as the page's pane may be narrower than the card.
  return createPortal(
    <Modal open width={520} title={labelOf(operation)} onClose={onClose}>
      <SignInStep
        host={host}
        signIn={signIn}
        held={row}
        provider={adapter.title}
        begin={async () => startedOf(await invokeOperation(host, CONNECTORS.channel, operation, row.id))}
        disabled={false}
        byHand={false}
        autoStart
        onDone={onClose}
      />
    </Modal>,
    document.body,
  );
}
