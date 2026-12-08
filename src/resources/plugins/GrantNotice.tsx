import type { ReactElement } from 'react';
import { useI18n, useStore } from '@softov/scena/react';
import { ahpPaths } from '../../bridges/data.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { useOwnGrants } from '../../bridges/own-grants.js';
import type { PluginRow } from '../../bridges/plugins.js';
import { Alert, Button } from '../../ui/index.js';
import { grantOne, mayGrant } from './actions.js';
import { grantNotice } from './permissions.js';
import './PermissionsList.css';

/**
 * The notice under a plugin's head while its manifest asks for grants its
 * entry lacks: what it asks for, in the host's words, and Allow for a reader
 * who may grant it, as an agent's standby notice carries Install.
 */
export function GrantNotice({ host, id, row }: { host: string; id: string; row: PluginRow }): ReactElement | null {
  const { t } = useI18n();
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const own = useOwnGrants(host, offers);
  const notice = grantNotice(id, row, offers.catalog ?? {});
  if (notice === undefined) return null;
  const { title } = notice;
  const ungranted = row.ungranted ?? [];
  return (
    <Alert tone="warning">
      <span>{t('plugins/grant/asks', notice)}</span>
      {mayGrant(offers, own) ? (
        <span className="web-grant-actions">
          <Button size="sm" variant="primary" label={t('plugins/grant/allow')} onClick={() => void grantOne(host, id, title, ungranted)} />
        </span>
      ) : null}
    </Alert>
  );
}
