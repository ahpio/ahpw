import type { ReactElement } from 'react';
import { useScena, useStore } from '@softov/scena/react';
import { plural } from '../../i18n/locales.js';
import { EMOJIcon } from '../emojis.js';
import { APPROVALS_COUNT } from './approvals.js';
import './status.css';

/**
 * The status bar's approvals item: how many items wait for the person, on
 * every host that offers the list. It is mounted only while something waits,
 * and draws nothing at 0 besides.
 */
export default function ApprovalsStatus(): ReactElement | null {
  const scena = useScena();
  const count = useStore<number>(APPROVALS_COUNT) ?? 0;
  if (count === 0) return null;
  const said = plural('approvals/status/waiting', count);
  return (
    <button
      type="button"
      className="web-approvals-status"
      title={said}
      aria-label={said}
      onClick={() => void scena.commands.execute('ahp.showApprovals')}
    >
      <span aria-hidden="true">{EMOJIcon.approvals}</span>
      <span className="web-approvals-status__count" aria-hidden="true">{count}</span>
    </button>
  );
}
