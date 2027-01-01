import type { ReactElement } from 'react';
import { useScena, useStore } from '@softov/scena/react';
import { Button, Row } from '../../ui/index.js';
import { ahpPaths, hostBridge } from '../../bridges/data.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { runnableBy, useOwnGrants } from '../../bridges/own-grants.js';
import { EMOJIcon } from '../emojis.js';
import { createChoices, startCreate } from '../lists/create.js';
import { actionOperation, actionsOn, type AppDescriptor } from './apps.js';
import { runAppAction } from './run-action.js';

export interface AppToolbarProps {
  host: string;
  app: AppDescriptor;
  /** The view ids this bar is for; the actions that name one of them, or none, show here. */
  viewIds: readonly string[];
  /** The list the bar makes records in and reloads, when it is a list view's. */
  list?: { scheme: string; channelUri: string; title: string };
}

/**
 * A view's header: New and Reload for a list view, and the application's actions that appear on the view.
 * An action runs its operation through the generic path; it is disabled when the host does not offer the
 * operation or the reader may not run it. No command is registered for it.
 */
export function AppToolbar({ host, app, viewIds, list }: AppToolbarProps): ReactElement | null {
  const scena = useScena();
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const grants = useOwnGrants(host, offers);
  const actions = actionsOn(app, viewIds);
  const creating = list === undefined ? [] : createChoices(scena, list.scheme, list.channelUri, [host], false);
  if (list === undefined && actions.length === 0) return null;
  return (
    <div className="web-plugin-list__controls" role="toolbar" aria-label={`${app.title} actions`}>
      <Row gap="var(--oo-spacing-xs)">
        {list !== undefined && creating.length > 0 ? (
          <Button label={`New ${list.title}`} variant="ghost" onClick={() => startCreate(scena, list.title, creating)} />
        ) : null}
        {list === undefined ? null : (
          <Button label={EMOJIcon.reload} title="Reload" ariaLabel="Reload" variant="ghost" onClick={() => void hostBridge(host).refresh(list.channelUri)} />
        )}
        {actions.map((action) => {
          const found = actionOperation(action, offers);
          const allowed = found !== undefined && runnableBy([found.operation], grants).length > 0;
          return (
            <Button
              key={action.id}
              label={action.label}
              variant="ghost"
              disabled={!allowed || found.operation.status === 'running'}
              {...(allowed ? {} : { title: found === undefined ? 'This host does not offer this operation.' : 'You may not run this operation.' })}
              onClick={() => { if (allowed) void runAppAction(scena, host, action, found); }}
            />
          );
        })}
      </Row>
    </div>
  );
}
