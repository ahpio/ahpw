import type { Disposable, Scena } from '@softov/scena/types';
import { combineDisposables, translate } from '@softov/scena';
import { PALETTE_SLOT } from '../../shell/CommandPalette.js';
import { LIST_PLACES } from '../../shell/places.js';
import { english } from '../../i18n/locales.js';
import { EMOJIcon } from '../emojis.js';
import { APPROVALS_COUNT, APPROVALS_SECTION, APPROVALS_SERVED, APPROVALS_WAITING, watchApprovals } from './approvals.js';

/**
 * The approvals: the list a host keeps of what waits for the person, in its
 * own left sidebar section, a count of it in the status bar while anything
 * waits, and the command that shows it. Each shows only while a host offers
 * this connection the list.
 * The activity bar's item and the Manage menu's entry are registered with
 * their siblings, in `register-shell.tsx` and `manage.ts`.
 */
export function registerApprovals(scena: Scena): Disposable {
  return combineDisposables(
    watchApprovals(scena),
    scena.components.register({
      component: 'ApprovalsExplorer',
      category: 'page',
      renderer: { kind: 'react', load: () => import('./Explorer.js') },
      props: { title: { t: 'approvals/explorer/title' } },
    }),
    scena.components.register({
      component: 'ApprovalsStatus',
      category: 'inline',
      renderer: { kind: 'react', load: () => import('./Status.js') },
    }),
    scena.commands.register({
      id: 'ahp.showApprovals',
      title: () => translate('approvals/commands/show'),
      keywords: [english('approvals/commands/show')],
      icon: EMOJIcon.approvals,
      category: 'Approvals',
      slots: [PALETTE_SLOT],
      when: () => scena.store.get<boolean>(APPROVALS_SERVED) === true,
      run: (ctx) => ctx.commands.execute('sidebar.activate', { section: APPROVALS_SECTION }),
    }),
    scena.surfaces.mount({
      surface: APPROVALS_SECTION,
      key: 'approvals:explorer',
      resource: { component: 'ApprovalsExplorer' },
      // A view hides from its menu; it never closes, as in VS Code.
      policy: { closable: false, places: LIST_PLACES },
    }),
    // The footer's right end, only while something waits; fixed there, as scena's status bar has no drag.
    scena.surfaces.mount({
      surface: 'statusbar',
      key: 'approvals:status',
      when: `${APPROVALS_SERVED} == true && ${APPROVALS_WAITING} == true`,
      resource: { component: 'ApprovalsStatus', slot: 'right' },
    }),
  );
}

export { APPROVALS_COUNT, APPROVALS_SECTION, APPROVALS_SERVED };
