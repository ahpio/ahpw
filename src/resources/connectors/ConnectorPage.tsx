import { useMemo, useState, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Alert, Badge, type BadgeTone, Button, DangerZone, Modal, Page, PageActions, PageHead, Text } from '../../ui/index.js';
import { KeptTabs } from '../../ui/navigation/KeptTabs.js';
import { useChannel } from '../../bridges/channel.js';
import { ADAPTERS, adaptersReducer, CONNECTORS, connectorsReducer, type AdapterRow, type ConnectorRow, type ConnectorState } from '../../bridges/connectors.js';
import { ahpPaths } from '../../bridges/data.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import type { PeopleState } from '../../bridges/people.js';
import { PageAlert } from '../../ui/display/PageAlert.js';
import { EMOJIcon } from '../emojis.js';
import { connectorOff, deleteConnector, mayTurn, turnConnector, turnMethod } from './actions.js';
import { useOwnGrants } from '../../bridges/own-grants.js';
import { labelOf, rowOperations, type Operation, type OperationsState } from '../../bridges/operations.js';
import { runnableBy } from '../../bridges/own-grants.js';
import { DangerOperations, OperationButtons } from '../operations/Buttons.js';
import { runOperation } from '../operations/run.js';
import { SignInDialog } from './SignInDialog.js';
import { ConnectorForm } from './ConnectorForm.js';
import { Models } from './Models.js';
import { Overview } from './Overview.js';
import { connectorTab, connectorTabKey, keepConnectorTabKey } from './state.js';
import { PageTitle } from '../../shell/HostIcon.js';
import { PageSpinner } from '../../ui/display/PageSpinner.js';

/** The operation a record offers when its adapter signs in. */
const SIGNIN_OPERATION = 'connector/signin';

/** The operation that edits a record; ahpw draws it with the Settings form, which knows owners, secrets and the fixed adapter. */
const UPDATE_OPERATION = 'connector/update';

const TONE: Record<ConnectorState, BadgeTone> = {
  ready: 'success',
  invalid: 'warning',
  unauthorized: 'warning',
  unavailable: 'danger',
  failed: 'danger',
  disabled: 'default',
};

/** A button's tooltip, when the host says what its command does. */
const said = (text: string | undefined): { title?: string } => (text === undefined ? {} : { title: text });

/** One connector: its head with its state, over Overview, Models when its adapter serves models, and Settings with Delete at its bottom. */
export default function ConnectorPage({ host, connector: id }: { host: string; connector: string }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const grants = useOwnGrants(host, offers);
  const { state, error } = useChannel<OperationsState<ConnectorRow>>(host, CONNECTORS.channel, connectorsReducer);
  const adapters = useChannel<PeopleState<AdapterRow>>(host, ADAPTERS.channel, adaptersReducer).state;
  const connectors = useMemo(() => (state?.records ?? []).map((one) => one.record), [state]);
  // The record's own Sign in, open in its dialog; null when none is.
  const [signing, setSigning] = useState<Operation | null>(null);
  // The record's own Edit, open in its dialog; null when none is.
  const [editing, setEditing] = useState<Operation | null>(null);

  if (error !== null) return <PageAlert tone="danger" title={t('connectors/notices/none')} message={error} />;
  if (state === undefined) return <PageSpinner label={t('connectors/notices/reading')} />;
  const row = connectors.find((one) => one.id === id);
  if (row === undefined) return <PageAlert tone="warning" message={t('connectors/page/gone')} />;
  const adapter = adapters?.records.find((one) => one.id === row.adapter)?.record;
  const title = row.title || id;
  // The host lists models only for an open connector; one that is not ready has none to show.
  const servesModels = row.state === 'ready' && (adapter?.capabilities ?? []).some((one) => one.type === 'models');
  const chosen = connectorTabKey();
  // A host that lists the connectors' operations draws the buttons from them; an older host gets ahpw's own.
  const operations = state.operations === undefined ? undefined : runnableBy(rowOperations(state, row), grants);
  const place = { host, channel: CONNECTORS.channel, target: row.id, held: row as unknown as Record<string, unknown> };

  return (
    <Page>
      <PageHead>
        <PageTitle
          icons={adapter?.icons}
          emoji={EMOJIcon.connectors}
          title={title}
          uri={`${CONNECTORS.channel}${id}`}
          state={<Badge tone={TONE[row.state]} text={t(`connectors/states/${row.state}`)} />}
        />
        {operations !== undefined ? (
          <OperationButtons
            place={place}
            operations={operations}
            // Sign in shows the page or the code and waits, which no plain call does; Edit is the Settings form.
            run={(operation) => (operation.id === SIGNIN_OPERATION ? setSigning(operation)
              : operation.id === UPDATE_OPERATION ? setEditing(operation)
                : void runOperation(scena, place, operation))}
          />
        ) : mayTurn(offers, row, grants) ? (
          <PageActions>
            <Button
              label={t(connectorOff(row) ? 'connectors/actions/enable' : 'connectors/actions/disable')}
              {...said(offers.described[turnMethod(row)])}
              onClick={() => void turnConnector(host, row)}
            />
          </PageActions>
        ) : null}
      </PageHead>
      {row.state === 'ready' || row.state === 'failed' ? null : (
        <Alert tone={row.state === 'disabled' ? 'info' : row.state === 'unavailable' ? 'danger' : 'warning'} message={row.adapter === undefined ? t('connectors/page/noAdapter') : t(`connectors/stateNotes/${row.state}`, { adapter: row.adapter })} />
      )}
      <KeptTabs
        tabs={[
          { key: 'overview', title: t('connectors/page/overview'), child: <Overview host={host} row={row} adapter={adapter} /> },
          ...(servesModels ? [{ key: 'models', title: t('connectors/page/models'), child: <Models host={host} id={id} /> }] : []),
          { key: 'settings', title: t('connectors/page/settings'), child: (
            <>
              <ConnectorForm host={host} connector={row} />
              {operations !== undefined ? <DangerOperations place={place} operations={operations} /> : (
                <DangerZone
                  label={t('connectors/actions/delete')}
                  onConfirm={() => void deleteConnector(host, row).then((gone) => { if (gone) scena.surfaces.close(connectorTab(host, id)); })}
                />
              )}
            </>
          ) },
        ]}
        defaultValue={chosen === 'models' && !servesModels ? 'overview' : chosen}
        onChange={keepConnectorTabKey}
      />
      {/* Over the whole window, not the page's pane, which is narrower than the form. */}
      {editing === null ? null : createPortal(
        <Modal open maximizable width={640} title={labelOf(editing)} onClose={() => setEditing(null)}>
          <ConnectorForm host={host} connector={row} onSaved={() => setEditing(null)} />
        </Modal>,
        document.body,
      )}
      {signing === null || adapter === undefined ? null : (
        <SignInDialog host={host} row={row} adapter={adapter} operation={signing} onClose={() => setSigning(null)} />
      )}
    </Page>
  );
}
