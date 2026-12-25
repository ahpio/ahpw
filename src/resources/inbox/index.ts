import type { BindingPath, Disposable, Scena } from '@softov/scena/types';
import { combineDisposables, type ModusClass } from '@softov/scena';
import { PALETTE_SLOT } from '../../shell/CommandPalette.js';
import { LIST_PLACES } from '../../shell/places.js';
import { ahpPaths, channelPath, hostBridge } from '../../bridges/data.js';
import { HOST_FILTER_ACTION, onEachHost, shownHosts } from '../../bridges/hosts.js';
import type { Offers } from '../../bridges/offers.js';
import { trackServed } from '../../bridges/served.js';
import { EMOJIcon } from '../emojis.js';
import { hideOverlaidSidebar } from '../sessions/index.js';
import {
  ACTIVE_CONVERSATION, INBOX_SCHEME, INBOX_SECTION, INBOX_SERVED, INBOX_UNREAD, INBOX_URI,
  conversationOfRow, inboxReducer, type InboxState,
} from './inbox.js';

const MODUS_CLASS = '$/modus/class' as BindingPath;

export interface OpenConversationArgs {
  host: string;
  id: string;
  title?: string;
  sessionUri?: string;
}

const servingHosts = (scena: Scena): string[] =>
  shownHosts(scena.store).filter((host) => scena.store.get<Offers>(ahpPaths(host).offers)?.channels.includes(INBOX_SCHEME) === true);

/** Watches `x-ahpd-conversations://` across hosts to keep the activity-bar unread badge live. */
function watchInboxUnread(scena: Scena): Disposable {
  const counts = new Map<string, number>();
  const publish = (): void => {
    let total = 0;
    for (const n of counts.values()) total += n;
    scena.store.set(INBOX_UNREAD, total > 0 ? total : undefined);
  };

  return onEachHost(scena, (host) => {
    const offersPath = ahpPaths(host).offers;
    const chPath = channelPath(host, INBOX_URI);
    let stopFollow: (() => void) | undefined;
    let subChannel: Disposable | undefined;

    const readCount = (): void => {
      const state = scena.store.get<InboxState>(chPath);
      const total = (state?.records ?? []).reduce((sum, row) => sum + conversationOfRow(row).unreadCount, 0);
      counts.set(host, total);
      publish();
    };

    const sync = (): void => {
      const serves = scena.store.get<Offers>(offersPath)?.channels.includes(INBOX_SCHEME) === true;
      if (serves && stopFollow === undefined) {
        stopFollow = hostBridge(host).follow(INBOX_URI, inboxReducer);
        subChannel = scena.store.subscribe(chPath, readCount);
        readCount();
      } else if (!serves && stopFollow !== undefined) {
        subChannel?.dispose();
        subChannel = undefined;
        stopFollow();
        stopFollow = undefined;
        counts.delete(host);
        publish();
      }
    };

    sync();
    const subOffers = scena.store.subscribe(offersPath, sync);
    return {
      dispose: () => {
        subOffers.dispose();
        subChannel?.dispose();
        stopFollow?.();
        counts.delete(host);
        publish();
      },
    };
  });
}

/** Registers the dedicated Conversations Inbox sidebar, chat page, unread counter, and commands. */
export function registerInbox(scena: Scena): Disposable {
  return combineDisposables(
    trackServed(scena, INBOX_SCHEME, INBOX_SERVED, []),
    watchInboxUnread(scena),
    scena.components.register({
      component: 'InboxExplorer',
      category: 'page',
      renderer: { kind: 'react', load: () => import('./Explorer.js') },
      props: {
        title: 'Inbox',
        actions: [
          { command: 'inbox.reload', icon: EMOJIcon.reload, label: 'Reload' },
          HOST_FILTER_ACTION,
        ],
      },
    }),
    scena.components.register({
      component: 'InboxChatPage',
      category: 'page',
      props: { icon: EMOJIcon.inbox },
      renderer: { kind: 'react', load: () => import('./Page.js') },
    }),
    scena.commands.register({
      id: 'inbox.reload',
      title: () => 'Reload Inbox',
      run: (ctx) => Promise.all(servingHosts(ctx.scena).map((host) => hostBridge(host).refresh(INBOX_URI))),
    }),
    scena.commands.register({
      id: 'ahp.showInbox',
      title: () => 'Show Inbox',
      icon: EMOJIcon.inbox,
      category: 'Inbox',
      slots: [PALETTE_SLOT],
      when: () => scena.store.get<boolean>(INBOX_SERVED) === true,
      run: (ctx) => ctx.commands.execute('sidebar.activate', { section: INBOX_SECTION }),
    }),
    scena.commands.register({
      id: 'ahp.openConversation',
      title: () => 'Open Conversation',
      run: (ctx, args) => {
        const target = args as OpenConversationArgs | undefined;
        if (target?.id === undefined) return;
        ctx.store.set(ACTIVE_CONVERSATION, { host: target.host, id: target.id });
        ctx.surfaces.open({
          surface: 'main',
          key: `inbox:${target.host}:${target.id}`,
          resource: { component: 'InboxChatPage', host: target.host, conversationId: target.id },
          props: { title: target.title ?? target.id },
        });
        hideOverlaidSidebar(ctx.scena, ctx.store.get<ModusClass>(MODUS_CLASS) ?? 'large');
      },
    }),
    scena.surfaces.mount({
      surface: INBOX_SECTION,
      key: 'inbox:explorer',
      resource: { component: 'InboxExplorer' },
      policy: { closable: false, places: LIST_PLACES },
    }),
  );
}

export { INBOX_SECTION, INBOX_SERVED, INBOX_UNREAD };
