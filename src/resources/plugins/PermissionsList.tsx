import type { ReactElement } from 'react';
import { useI18n, useStore } from '@softov/scena/react';
import { ahpPaths } from '../../bridges/data.js';
import { grantParts } from '../../bridges/grants.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { useOwnGrants } from '../../bridges/own-grants.js';
import type { PluginRow } from '../../bridges/plugins.js';
import { mayRestart } from '../../bridges/restart.js';
import { Button, DetailList, Note, Row, Text } from '../../ui/index.js';
import { EMOJIcon } from '../emojis.js';
import { mayRevoke, revokeOne } from './actions.js';
import { grantsBySubject } from './permissions.js';
import './PermissionsList.css';

/** Remove beside each grant of a list: its name for a grant, and what it does with the grant as written. */
interface RemoveEach {
  label: (grant: string) => string;
  run: (grant: string) => void;
}

/**
 * One list of grants, a subject a line with the host's words for it on hover.
 * A grant in `missing` is marked as one the plugin's entry does not hold yet.
 * With `remove`, each grant has Remove, given the grant as the list wrote it.
 */
function GrantList({ title, grants, offers, missing, notGranted, remove }: {
  title: string;
  grants: readonly string[];
  offers: Offers;
  missing?: ReadonlySet<string>;
  notGranted?: string;
  remove?: RemoveEach;
}): ReactElement {
  // Each operation drawn, back to the grant as written, which is what a revoke names.
  const written = new Map(grants.map((grant) => {
    const parts = grantParts(grant);
    return [`${parts.subject}:${parts.operation}`, grant] as const;
  }));
  const chip = (subject: string, operation: string): ReactElement => {
    const code = missing?.has(`${subject}:${operation}`) === true
      ? <code className="web-grant--missing" title={notGranted}>{operation}</code>
      : <code>{operation}</code>;
    const grant = written.get(`${subject}:${operation}`);
    if (remove === undefined || grant === undefined) return <span key={operation}>{code}</span>;
    return (
      <span key={operation} className="web-grant">
        {code}
        <Button variant="tool" size="xs" shape="icon" title={remove.label(grant)} ariaLabel={remove.label(grant)} onClick={() => remove.run(grant)}>
          {EMOJIcon.close}
        </Button>
      </span>
    );
  };
  return (
    <DetailList
      inline
      title={title}
      items={grantsBySubject(grants, offers.catalog ?? {}).map((one) => ({
        label: <span title={one.description === '' ? undefined : one.description}>{one.title}</span>,
        value: (
          <Row wrap gap="4px var(--oo-spacing-sm)">
            {one.operations.map((operation) => chip(one.subject, operation))}
          </Row>
        ),
      }))}
    />
  );
}

/**
 * An installed plugin's permissions: the grants its manifest asks for, with
 * the ones its entry lacks marked, which the notice under the page's head
 * offers to allow; the grants its entry gives its own connection, each with
 * Remove for a reader who may take it back; and the ones its manifest says a
 * role that uses it must hold.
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
        <GrantList title={t('plugins/page/asksFor')} grants={asked} offers={offers} missing={new Set(ungranted)} notGranted={t('plugins/page/notGranted')} />
      )}
      {granted.length === 0 ? <Note>{t('plugins/page/grantedNothing')}</Note> : (
        <GrantList
          title={t('plugins/page/granted')}
          grants={granted}
          offers={offers}
          {...(mayRevoke(offers, own) ? {
            remove: {
              label: (grant: string) => t('plugins/revoke/label', { grant }),
              run: (grant: string) => void revokeOne(host, id, row.title ?? id, grant, asked.includes(grant), mayRestart(offers)),
            },
          } : {})}
        />
      )}
      {callers.length === 0 ? null : <GrantList title={t('plugins/page/callerGrants')} grants={callers} offers={offers} />}
    </>
  );
}
