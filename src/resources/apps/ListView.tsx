import { lazy, Suspense, type ReactElement } from 'react';
import { useStore } from '@softov/scena/react';
import { Note } from '../../ui/index.js';
import { ahpPaths } from '../../bridges/data.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { useOwnGrants } from '../../bridges/own-grants.js';
import { listNamed, splitChannel, UNAVAILABLE_WORDS, viewAvailability } from './apps.js';
import { AppToolbar } from './Toolbar.js';
import { useApp } from './useApp.js';
import '../lists/explorer.css';

const Explorer = lazy(() => import('../lists/Explorer.js'));

/**
 * One `list` view of an application: the generic list explorer over the view's channel and query on the
 * application's host. A view whose resource the host does not advertise, or the reader may not read, says so
 * in its place and does nothing else.
 */
export default function AppListView({ host, app: appId, view: viewId }: { host: string; app: string; view: string }): ReactElement {
  const app = useApp(host, appId);
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const grants = useOwnGrants(host, offers);
  const view = app?.views.find((one) => one.id === viewId);
  if (app === undefined || view === undefined) return <Note inset>This view is no longer part of the application.</Note>;
  const availability = viewAvailability(app, view, offers, grants);
  if (availability !== 'ok' || !('channel' in view.source)) {
    return <Note inset>{UNAVAILABLE_WORDS[availability === 'ok' ? 'not-advertised' : availability]}</Note>;
  }
  const { scheme, query } = splitChannel(view.source.channel, view.source.query);
  const listed = listNamed(offers, scheme);
  const resolved = listed?.scheme ?? scheme;
  return (
    <div className="web-plugin-list">
      <AppToolbar host={host} app={app} viewIds={[view.id]} list={{ scheme: resolved, channelUri: `${resolved}://${query}`, title: listed?.list.title ?? view.title }} />
      <div className="web-plugin-list__body">
        <Suspense fallback={null}>
          <Explorer scheme={resolved} query={query} host={host} />
        </Suspense>
      </div>
    </div>
  );
}
