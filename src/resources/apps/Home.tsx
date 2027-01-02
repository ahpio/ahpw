import { useMemo, type ReactElement } from 'react';
import { useScena, useStore } from '@softov/scena/react';
import { Note } from '../../ui/index.js';
import { ahpPaths } from '../../bridges/data.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { useOwnGrants } from '../../bridges/own-grants.js';
import { ExplorerList, type Row } from '../../shell/explorer/ExplorerList.js';
import { navViews, UNAVAILABLE_WORDS, viewAvailability } from './apps.js';
import { AppToolbar } from './Toolbar.js';
import { useApp } from './useApp.js';
import '../lists/explorer.css';

/**
 * The views of an application that are not lists, as rows that open them: a record's page, a form, or a served
 * page. An unavailable one stays listed, dimmed, with the reason.
 */
export default function AppHome({ host, app: appId }: { host: string; app: string }): ReactElement {
  const scena = useScena();
  const app = useApp(host, appId);
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const grants = useOwnGrants(host, offers);
  const views = useMemo(() => (app === undefined ? [] : navViews(app).filter((one) => one.type !== 'list')), [app]);
  if (app === undefined) return <Note inset>This application is no longer available.</Note>;
  const open = (view: string): void => void scena.commands.execute('ahp.openAppView', { host, app: appId, view });
  const rows: Row[] = views.map((view) => {
    const availability = viewAvailability(app, view, offers, grants);
    return {
      key: view.id,
      dot: availability === 'ok' ? 'ok' : 'off',
      dotLabel: availability === 'ok' ? view.type : 'Unavailable',
      title: view.title,
      lines: [availability === 'ok' ? view.type : UNAVAILABLE_WORDS[availability]],
      menu: [{ title: 'Open', onSelect: (menu) => { menu.closeMenu(); open(view.id); } }],
    };
  });
  return (
    <div className="web-plugin-list">
      <AppToolbar host={host} app={app} viewIds={views.map((one) => one.id)} />
      <div className="web-plugin-list__body">
        <ExplorerList
          label={app.title}
          rows={rows}
          selected={null}
          onOpen={open}
          notice={rows.length === 0 ? <Note inset>This application has no views.</Note> : null}
          filterLabel={`Filter ${app.title.toLowerCase()}`}
        />
      </div>
    </div>
  );
}
