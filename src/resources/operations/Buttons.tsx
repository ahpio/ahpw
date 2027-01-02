import type { ReactElement, ReactNode } from 'react';
import { useScena } from '@softov/scena/react';
import { Button, DangerZone, PageActions } from '../../ui/index.js';
import { labelOf, type Operation } from '../../bridges/operations.js';
import { iconForAction } from '../emojis.js';
import { runOperation, running, type OperationPlace } from './run.js';

/** An operation's icon, when it has one, before its label (or `label`, when given). */
export function OperationLabel({ operation, label }: { operation: Operation; label?: string }): ReactElement {
  const icon = iconForAction(operation.id, operation.label, operation.icon);
  return <>{icon === undefined ? null : <span aria-hidden="true">{icon}</span>}{label ?? labelOf(operation)}</>;
}

/** A record's operations as the page's buttons, then the page's own `children`; one that asks first is left to `DangerOperations`. */
export function OperationButtons({ place, operations, children, first, run, icons = false }: {
  place: OperationPlace;
  operations: readonly Operation[];
  children?: ReactNode;
  /** The page's own buttons that come before the operations. */
  first?: ReactNode;
  /** How one runs; `runOperation` by default. */
  run?: (operation: Operation) => unknown;
  /** Draws each one's icon before its label. */
  icons?: boolean;
}): ReactElement | null {
  const scena = useScena();
  const plain = operations.filter((one) => one.confirmation === undefined);
  const none = (node: ReactNode): boolean => node === undefined || node === null || node === false;
  if (plain.length === 0 && none(children) && none(first)) return null;
  return (
    <PageActions>
      {first}
      {plain.map((operation) => (
        <Button
          key={operation.id}
          {...(icons ? {} : { label: labelOf(operation) })}
          disabled={running(operation)}
          {...(operation.description === undefined ? {} : { title: operation.description })}
          onClick={() => void (run === undefined ? runOperation(scena, place, operation) : run(operation))}
        >
          {icons ? <OperationLabel operation={operation} /> : undefined}
        </Button>
      ))}
      {children}
    </PageActions>
  );
}

/**
 * A record's main operations as primary buttons, drawn where a person sees
 * the record's state; one that asks first still asks, through `run`. Each is
 * off while its record runs it.
 */
export function MainOperations({ place, operations, run, icons = false }: {
  place: OperationPlace;
  operations: readonly Operation[];
  /** How one runs; `runOperation` by default. */
  run?: (operation: Operation) => unknown;
  /** Draws each one's icon before its label. */
  icons?: boolean;
}): ReactElement | null {
  const scena = useScena();
  if (operations.length === 0) return null;
  return (
    <>
      {operations.map((operation) => (
        <Button
          key={operation.id}
          variant="primary"
          {...(icons ? {} : { label: labelOf(operation) })}
          disabled={running(operation)}
          {...(operation.description === undefined ? {} : { title: operation.description })}
          onClick={() => void (run === undefined ? runOperation(scena, place, operation) : run(operation))}
        >
          {icons ? <OperationLabel operation={operation} /> : undefined}
        </Button>
      ))}
    </>
  );
}

/** A record's operations that ask first, each in the page's danger zone with the host's question as its note. */
export function DangerOperations({ place, operations }: { place: OperationPlace; operations: readonly Operation[] }): ReactElement | null {
  const scena = useScena();
  const asking = operations.filter((one) => one.confirmation !== undefined);
  if (asking.length === 0) return null;
  return (
    <>
      {asking.map((operation) => (
        <DangerZone
          key={operation.id}
          label={labelOf(operation)}
          {...(operation.description === undefined ? {} : { note: operation.description })}
          onConfirm={() => void runOperation(scena, place, operation)}
        />
      ))}
    </>
  );
}
