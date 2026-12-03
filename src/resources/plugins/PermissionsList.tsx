import type { ReactElement } from 'react';
import { useI18n, useStore } from '@softov/scena/react';
import { ahpPaths } from '../../bridges/data.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { useOwnGrants } from '../../bridges/own-grants.js';
import type { PluginRow } from '../../bridges/plugins.js';
import { Button, DetailList, Note, Row, Text } from '../../ui/index.js';
import { grantOne, mayGrant } from './actions.js';
import { grantsBySubject } from './permissions.js';
import './PermissionsList.css';

/**
 * One list of grants, a subject a line with the host's words for it on hover.
 * A grant in `missing` is marked as one the plugin's entry does not hold yet.
 */
function GrantList({ title, grants, offers, missing, notGranted }: {
  title: string;
  grants: readonly string[];
  offers: Offers;
  missing?: ReadonlySet<string>;
  notGranted?: string;
}): ReactElement {
  return (
    <DetailList
      inline
      title={title}
      items={grantsBySubject(grants, offers.catalog ?? {}).map((one) => ({
        label: <span title={one.description === '' ? undefined : one.description}>{one.title}</span>,
        value: (
          <Row wrap gap="4px var(--oo-spacing-sm)">
            {one.operations.map((operation) => (missing?.has(`${one.subject}:${operation}`) === true
              ? <code key={operation} className="web-grant--missing" title={notGranted}>{operation}</code>
              : <code key={operation}>{operation}</code>))}
          </Row>
        ),
      }))}
    />
  );
}

/**
 * An installed plugin's permissions: the grants its manifest asks for, with
 * the ones its entry lacks marked and *Allow* to grant them; the grants its
 * entry gives its own connection; and the ones its manifest says a role that
 * uses it must hold.
 */
export function PermissionsList({ host, id, row }: { host: string; id: string; row: PluginRow }): ReactElement {
  const { t } = useI18n();
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const own = useOwnGrants(host, offers);
  const asked = row.manifest?.grants ?? [];
  const ungranted = row.ungranted ?? [];
  const granted = typeof row.spec === 'object' ? row.spec.grants ?? [] : [];
  const callers = row.manifest?.callerGrants ?? [];
  return (
    <>
      <Text variant="h3" text={t('plugins/page/permissions')} />
      {asked.length === 0 ? null : (
        <>
          <GrantList title={t('plugins/page/asksFor')} grants={asked} offers={offers} missing={new Set(ungranted)} notGranted={t('plugins/page/notGranted')} />
          {ungranted.length === 0 || !mayGrant(offers, own) ? null : (
            <Row>
              <Button variant="primary" onClick={() => void grantOne(host, id, row.title ?? id, ungranted)}>{t('plugins/grant/allow')}</Button>
            </Row>
          )}
        </>
      )}
      {granted.length === 0 ? <Note>{t('plugins/page/grantedNothing')}</Note> : <GrantList title={t('plugins/page/granted')} grants={granted} offers={offers} />}
      {callers.length === 0 ? null : <GrantList title={t('plugins/page/callerGrants')} grants={callers} offers={offers} />}
    </>
  );
}
