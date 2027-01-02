import { oneEmoji } from '../one-emoji.js';
import { ValueTree } from './ValueTree.js';
import { useMemo, type ReactElement } from 'react';
import { useScena, useStore } from '@softov/scena/react';
import { Alert, Badge, Button, type DetailItem, DetailList, Page, PageHead, Text } from '../../ui/index.js';
import { useChannel } from '../../bridges/channel.js';
import { ahpPaths } from '../../bridges/data.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { runnableBy, useOwnGrants } from '../../bridges/own-grants.js';
import { embedMode } from '../../shell/embed/index.js';
import { HostTag } from '../../shell/explorer/HostLines.js';
import { PageTitle } from '../../shell/HostIcon.js';
import { PageAlert } from '../../ui/display/PageAlert.js';
import { PageSpinner } from '../../ui/display/PageSpinner.js';
import { DangerOperations, OperationButtons } from '../operations/Buttons.js';
import { runOperation } from '../operations/run.js';
import type { Operation } from '../../bridges/operations-state.js';
import { channelPath } from '../../bridges/data.js';
import { INBOX_URI, conversationOfRow, type InboxState } from '../inbox/inbox.js';
import {
  formatFieldValue, iconForList, pluginListReducer, rowScopeOperations,
  titleOfRow, type PluginListState,
} from './lists.js';

type Bag = Record<string, unknown>;

/** Generic schema-driven detail page for any row in a plugin `registerList` channel. */
export default function PluginListPage({ host, scheme, recordId }: { host: string; scheme: string; recordId?: string }): ReactElement {
  const scena = useScena();
  const channelUri = `${scheme}://`;
  const reducer = useMemo(() => pluginListReducer(scheme), [scheme]);
  const { state, error } = useChannel<PluginListState>(host, channelUri, reducer);
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const grants = useOwnGrants(host, offers);
  const listMeta = offers.listChannels?.[scheme];
  const entry = state?.records.find((one) => one.id === recordId);

  if (error !== null) return <PageAlert tone="danger" title={`Could not read ${listMeta?.title ?? scheme}`} message={error} />;
  if (state === undefined) return <PageSpinner label={`Loading ${listMeta?.title ?? scheme}…`} />;
  if (entry === undefined || recordId === undefined) return <PageAlert tone="warning" message="This record is no longer present." />;

  const kindMeta = entry.kind !== undefined ? listMeta?.kinds[entry.kind] : Object.values(listMeta?.kinds ?? {})[0];
  const schemaProps = typeof kindMeta?.schema?.properties === 'object' && kindMeta?.schema?.properties !== null
    ? kindMeta.schema.properties as Record<string, Bag>
    : undefined;
  const title = titleOfRow(entry, listMeta?.display);
  const operations = runnableBy(rowScopeOperations(listMeta, state, entry), grants);
  const place = { host, channel: channelUri, target: entry.id, held: entry.record };
  const badgeField = listMeta?.display?.badge;
  const badgeText = badgeField ? formatFieldValue(entry.record[badgeField], schemaProps?.[badgeField]) : '';
  const openHint = listMeta?.open;
  const sessionUri = openHint?.kind === 'session'
    ? entry.record[openHint.field ?? 'sessionUri']
    : undefined;

  const details: DetailItem[] = [];
  if (embedMode() === 'multi') details.push({ label: 'Host', value: <HostTag host={host} /> });
  if (entry.kind !== undefined) details.push({ label: 'Kind', value: kindMeta?.title ?? entry.kind });
  if (entry.owner !== undefined) details.push({ label: 'Owner', value: entry.owner });

  const fields = schemaProps !== undefined
    ? Object.entries(schemaProps).map(([key, def]) => ({
        key,
        label: typeof def.title === 'string' && def.title !== '' ? def.title : key,
        def,
        value: entry.record[key],
      }))
    : Object.entries(entry.record).map(([key, value]) => ({ key, label: key, def: undefined, value }));

  const simpleDetails: DetailItem[] = [...details];
  const complexBlocks: { label: string; value: unknown }[] = [];
  for (const field of fields) {
    if (field.value === undefined || field.value === null || field.value === '') continue;
    if (typeof field.value === 'object' && !Array.isArray(field.value)) {
      if (Object.keys(field.value as Bag).length === 0) continue;
      complexBlocks.push({ label: field.label, value: field.value });
      continue;
    }
    // A list of objects, such as a collection's lists, reads as a tree, not as one line of JSON.
    if (Array.isArray(field.value) && field.value.some((one) => typeof one === 'object' && one !== null)) {
      complexBlocks.push({ label: field.label, value: field.value });
      continue;
    }
    simpleDetails.push({ label: field.label, value: formatFieldValue(field.value, field.def) });
  }

  const runRowOp = async (operation: Operation): Promise<void> => {
    const answer = await runOperation(scena, place, operation);
    // When `contact/open` runs, jump straight into its Inbox conversation.
    if (scheme === 'x-ahpd-contacts' && operation.id.endsWith('/open')) {
      const inbox = scena.store.get<InboxState>(channelPath(host, INBOX_URI));
      const matched = (inbox?.records ?? [])
        .map(conversationOfRow)
        .find((c) => c.contactId === entry.id);
      if (matched !== undefined) {
        void scena.commands.execute('ahp.openConversation', {
          host,
          id: matched.id,
          title: matched.title,
          ...(matched.sessionUri === undefined ? {} : { sessionUri: matched.sessionUri }),
        });
        return;
      }
      const returnedId = typeof answer === 'string' && answer !== ''
        ? answer
        : typeof answer === 'object' && answer !== null && typeof (answer as Bag).id === 'string' && String((answer as Bag).id) !== ''
          ? String((answer as Bag).id)
          : undefined;
      if (returnedId !== undefined) {
        if (returnedId.startsWith('ahp-session:')) {
          void scena.commands.execute('ahp.openSession', { host, resource: returnedId });
        } else {
          void scena.commands.execute('ahp.openConversation', { host, id: returnedId, title });
        }
      }
    }
  };

  return (
    <Page>
      <PageHead>
        <PageTitle
          emoji={oneEmoji(entry.record.emoji) ?? iconForList(listMeta?.icon, scheme, listMeta?.emoji)}
          title={title}
          uri={`${listMeta?.name ?? scheme}://${entry.id}`}
          {...(badgeText === '' ? {} : { state: <Badge tone="info" text={badgeText} /> })}
        />
        <OperationButtons place={place} operations={operations} run={runRowOp}>
          {typeof sessionUri === 'string' && sessionUri !== '' ? (
            <Button
              label="Open chat"
              variant="primary"
              onClick={() => void scena.commands.execute('ahp.openSession', { host, resource: sessionUri })}
            />
          ) : null}
        </OperationButtons>
      </PageHead>

      {entry.operation?.status === 'error' ? (
        <Alert tone="danger" title={`Operation ${entry.operation.id} failed`} message={entry.operation.error ?? ''} />
      ) : null}

      <DetailList items={simpleDetails} columns={2} />

      {complexBlocks.map((block) => (
        <div key={block.label} style={{ marginTop: 12 }}>
          <Text variant="h3" text={block.label} />
          <ValueTree value={block.value} />
        </div>
      ))}

      <DangerOperations place={place} operations={operations} />
    </Page>
  );
}
