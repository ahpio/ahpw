import { useEffect, useState, type ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Alert, Button, Column, Modal, Note, Row, SchemaForm } from '../../ui/index.js';
import { askFirst, invokeOperation, labelOf, operationForm, startingInput, type Operation } from '../../bridges/operations.js';
import { ahpPaths } from '../../bridges/data.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { hostSaid } from '../../bridges/said.js';
import { inputForPut, inputSchema } from '../connectors/form.js';
import { SECRET_RENDERERS } from '../connectors/SecretInput.js';
import { JsonCodeEditor } from '../editor/JsonCodeEditor.js';
import { SETTINGS_VIEWS } from '../editor/yamlView.js';
import { OPERATION_DIALOG, openMade, refusedTitle, type OpenDialog } from './run.js';

type Bag = Record<string, unknown>;

const bagOf = (value: unknown): Bag => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Bag) : {});

/** The held settings the schema has a field for; a field it does not name would be refused. */
function heldFor(schema: Bag, held: Bag): Bag {
  const fields = bagOf(schema.properties);
  return Object.fromEntries(Object.entries(held).filter(([field]) => field in fields));
}

/**
 * The operation's form, asked of the host for this connection first: a choice
 * that depends on who asks, such as an owner, comes filled from there. Until it
 * answers, nothing is drawn; a host that serves no such command answers at once.
 */
function OperationForm({ open, onClose }: { open: OpenDialog; onClose: () => void }): ReactElement | null {
  const offers = useStore<Offers>(ahpPaths(open.host).offers) ?? NO_OFFERS;
  const [operation, setOperation] = useState<Operation | null>(null);
  useEffect(() => {
    let live = true;
    void operationForm(open.host, offers.methods, open.channel, open.operation, open.target).then((one) => { if (live) setOperation(one); });
    return () => { live = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open.host, open.channel, open.operation.id, open.target]);
  if (operation === null) return null;
  return <FilledForm open={{ ...open, operation }} onClose={onClose} />;
}

function FilledForm({ open, onClose }: { open: OpenDialog; onClose: () => void }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const input = open.operation.input ?? {};
  const held = heldFor(input, open.held ?? {});
  // The host decides which other secrets a field may name: a list's kind may allow one it is bound to.
  // A secret one level down, as in a connector's config, draws as saved too.
  const schema = inputSchema(input, held);
  // A kept secret stays its `{ $secret }` reference, which the fields view draws as saved.
  const [start] = useState<Bag>(() => startingInput(input, held));
  const [value, setValue] = useState<Bag>(start);
  const [jsonValid, setJsonValid] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const label = labelOf(open.operation);

  const send = async (): Promise<void> => {
    if (!(await askFirst(open.operation))) return;
    setBusy(true);
    setFailure(null);
    try {
      const answer = await invokeOperation(open.host, open.channel, open.operation, open.target, inputForPut(value, input, held));
      onClose();
      openMade(scena, open, answer);
    } catch (error) {
      setFailure(hostSaid(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open maximizable width={576} title={label} onClose={onClose}>
      <Column gap="var(--oo-spacing-sm)" align="stretch">
        {open.operation.description === undefined ? null : <Note>{open.operation.description}</Note>}
        <SchemaForm schema={schema} formatRenderers={SECRET_RENDERERS} value={value} baseline={start} onChange={setValue} views={SETTINGS_VIEWS} jsonEditor={JsonCodeEditor} onJsonValidChange={setJsonValid} fieldActions />
        {failure === null ? null : <Alert tone="danger" title={refusedTitle(open.operation)} message={failure} />}
        <Row justify="end" gap="var(--oo-spacing-sm)">
          <Button label={t('operations/cancel')} variant="ghost" onClick={onClose} />
          <Button label={label} variant="primary" disabled={busy || !jsonValid} {...(jsonValid ? {} : { title: t('host/settings/fixJson') })} onClick={() => void send()} />
        </Row>
      </Column>
    </Modal>
  );
}

/** The form of the operation open in `OPERATION_DIALOG`, over the page, drawn from the operation's `input` schema. */
export default function OperationDialog(): ReactElement | null {
  const scena = useScena();
  const open = useStore<OpenDialog | null>(OPERATION_DIALOG);
  if (open === undefined || open === null) return null;
  return (
    <OperationForm
      key={`${open.host}\u{0000}${open.channel}\u{0000}${open.target ?? ''}\u{0000}${open.operation.id}`}
      open={open}
      onClose={() => scena.store.set(OPERATION_DIALOG, null)}
    />
  );
}
