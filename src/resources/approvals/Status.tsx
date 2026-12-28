import type { ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { plural } from '../../i18n/locales.js';
import { EMOJIcon } from '../emojis.js';
import { APPROVALS_COUNT } from './approvals.js';
import './status.css';

/**
 * The status bar's approvals item: how many items wait for the person, on
 * every host that offers the list. Like an activity bar badge, it writes no 0;
 * the item stays, so the list is one click away.
 */
export default function ApprovalsStatus(): ReactElement {
  const { t } = useI18n();
  const scena = useScena();
  const count = useStore<number>(APPROVALS_COUNT) ?? 0;
  const said = count === 0 ? t('approvals/status/none') : plural('approvals/status/waiting', count);
  return (
    <button
      type="button"
      className="web-approvals-status"
      data-waiting={count > 0}
      title={said}
      aria-label={said}
      onClick={() => void scena.commands.execute('ahp.showApprovals')}
    >
      <span aria-hidden="true">{EMOJIcon.approvals}</span>
      {count === 0 ? null : <span className="web-approvals-status__count" aria-hidden="true">{count}</span>}
    </button>
  );
}
