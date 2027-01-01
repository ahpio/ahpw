import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Alert, Button, Column, DetailList, Modal, Note, Row, SchemaForm, Text } from '../../ui/index.js';
import { askFirst, invokeOperation, labelOf, operationForm, startingInput, type Operation } from '../../bridges/operations.js';
import { ahpPaths } from '../../bridges/data.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { hostSaid } from '../../bridges/said.js';
import { inputForPut, inputSchema } from '../connectors/form.js';
import { SECRET_RENDERERS } from '../connectors/SecretInput.js';
import { JsonCodeEditor } from '../editor/JsonCodeEditor.js';
import { SETTINGS_VIEWS } from '../editor/yamlView.js';
import { JSON_OBJECT_RENDERERS, JsonObjectValidity } from './JsonObjectField.js';
import { withJsonObjectFields } from './json-object.js';
import { savedValues, withoutReadOnlyFields, withoutReadOnlyValues } from './read-only.js';
import { formatFieldValue } from '../lists/lists.js';
import { OPERATION_DIALOG, openMade, refusedTitle, type OpenDialog } from './run.js';

/** The renderers an operation's form draws its fields with. */
const FORM_RENDERERS = { ...SECRET_RENDERERS, ...JSON_OBJECT_RENDERERS };

type Bag = Record<string, unknown>;

const bagOf = (value: unknown): Bag => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Bag) : {});

/** The held settings the schema has a field for; a field it does not name would be refused. */
function heldFor(schema: Bag, held: Bag): Bag {
  // A schema that says `x-prefill: false` has its own parameters, which only share names with the record's fields.
  if (schema['x-prefill'] === false) return {};
  const fields = bagOf(schema.properties);
  return Object.fromEntries(Object.entries(held).filter(([field]) => field in fields));
}

/**
 * The operation's form. It is drawn at once; the host is asked for this
 * connection's own, since a choice that depends on who asks, such as an owner,
 * comes filled from there, and the form takes it when it differs.
 */
function OperationForm({ open, onClose }: { open: OpenDialog; onClose: () => void }): ReactElement | null {
  const offers = useStore<Offers>(ahpPaths(open.host).offers) ?? NO_OFFERS;
  // Drawn at once from the operation as the list gave it; the host's answer replaces it only when it differs.
  const [operation, setOperation] = useState<Operation>(open.operation);
  useEffect(() => {
    let live = true;
    void operationForm(open.host, offers.methods, open.channel, open.operation, open.target).then((one) => {
      if (live && JSON.stringify(one.input) !== JSON.stringify(open.operation.input)) setOperation(one);
    });
    return () => { live = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open.host, open.channel, open.operation.id, open.target]);
  return <FilledForm open={{ ...open, operation }} onClose={onClose} />;
}

function FilledForm({ open, onClose }: { open: OpenDialog; onClose: () => void }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const input = open.operation.input ?? {};
  const allHeld = heldFor(input, open.held ?? {});
  // A record operation is an update; the read-only fields are the host's, derived from what was saved. A create
  // draws none of them, an update draws those that hold a value apart, and neither sends them.
  const updating = open.target !== undefined;
  const saved = updating ? savedValues(input, allHeld) : [];
  const held = withoutReadOnlyValues(allHeld, input);
  // The host decides which other secrets a field may name: a list's kind may allow one it is bound to.
  // A secret one level down, as in a connector's config, draws as saved too.
  const schema = withJsonObjectFields(withoutReadOnlyFields(inputSchema(input, held)));
  // A kept secret stays its `{ $secret }` reference, which the fields view draws as saved.
  const [start] = useState<Bag>(() => startingInput(input, held));
  const [value, setValue] = useState<Bag>(start);
  const [jsonValid, setJsonValid] = useState(true);
  // The free object fields whose text does not parse; none may be sent while there is one.
  const [unparsed, setUnparsed] = useState<ReadonlySet<string>>(new Set());
  const reportObject = useCallback((id: string, valid: boolean): void => {
    setUnparsed((held) => {
      if (valid === !held.has(id)) return held;
      const next = new Set(held);
      if (valid) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);
  const sendable = jsonValid && unparsed.size === 0;
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const label = labelOf(open.operation);

  const send = async (): Promise<void> => {
    if (!(await askFirst(open.operation))) return;
    setBusy(true);
    setFailure(null);
    try {
      const answer = await invokeOperation(open.host, open.channel, open.operation, open.target, withoutReadOnlyValues(inputForPut(value, input, held), input));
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
        {saved.length === 0 ? null : (
          <>
            <Text variant="h3" text="Saved values" />
            {open.target === undefined ? null : <DetailList items={[{ label: 'Id', value: `${open.channel.replace(/^x-ahpd-/, '')}${open.target}` }]} columns={1} />}
            <DetailList items={saved.map((one) => ({ label: one.label, value: formatFieldValue(one.value, one.field) }))} columns={2} />
          </>
        )}
        <JsonObjectValidity.Provider value={reportObject}>
          <SchemaForm schema={schema} formatRenderers={FORM_RENDERERS} value={value} baseline={start} onChange={setValue} views={SETTINGS_VIEWS} jsonEditor={JsonCodeEditor} onJsonValidChange={setJsonValid} fieldActions />
        </JsonObjectValidity.Provider>
        {failure === null ? null : <Alert tone="danger" title={refusedTitle(open.operation)} message={failure} />}
        <Row justify="end" gap="var(--oo-spacing-sm)">
          <Button label={t('operations/cancel')} variant="ghost" onClick={onClose} />
          <Button label={label} variant="primary" disabled={busy || !sendable} {...(sendable ? {} : { title: t('host/settings/fixJson') })} onClick={() => void send()} />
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
