import type { ReactElement } from 'react';
import { useI18n, useStore } from '@softov/scena/react';
import { ahpPaths } from '../../bridges/data.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import type { PluginRow } from '../../bridges/plugins.js';
import { DetailList, Note, Row, Text } from '../../ui/index.js';
import { grantsBySubject } from './permissions.js';

/** One list of grants, a subject a line with the host's words for it on hover. */
function GrantList({ title, grants, offers }: { title: string; grants: readonly string[]; offers: Offers }): ReactElement {
  return (
    <DetailList
      inline
      title={title}
      items={grantsBySubject(grants, offers.catalog ?? {}).map((one) => ({
        label: <span title={one.description === '' ? undefined : one.description}>{one.title}</span>,
        value: (
          <Row wrap gap="4px var(--oo-spacing-sm)">
            {one.operations.map((operation) => <code key={operation}>{operation}</code>)}
          </Row>
        ),
      }))}
    />
  );
}

/**
 * An installed plugin's permissions: the grants its entry gives its own
 * connection, and the ones its manifest says a role that uses it must hold.
 */
export function PermissionsList({ host, row }: { host: string; row: PluginRow }): ReactElement {
  const { t } = useI18n();
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const granted = typeof row.spec === 'object' ? row.spec.grants ?? [] : [];
  const callers = row.manifest?.callerGrants ?? [];
  return (
    <>
      <Text variant="h3" text={t('plugins/page/permissions')} />
      {granted.length === 0 ? <Note>{t('plugins/page/grantedNothing')}</Note> : <GrantList title={t('plugins/page/granted')} grants={granted} offers={offers} />}
      {callers.length === 0 ? null : <GrantList title={t('plugins/page/callerGrants')} grants={callers} offers={offers} />}
    </>
  );
}
