import { translate } from '@softov/scena';
import type { PickerAction } from '@softov/scena/types';
import type { SessionSummary, StateAction } from '@microsoft/agent-host-protocol';
import type { NestedChat } from './nested.js';
import { deletedHere, hostBridge } from '../../bridges/data.js';
import { confirm, failed } from '../../shell/notify/index.js';
import { copyText } from '../../ui/control/CopyButton.js';
import { EMOJIcon } from '../emojis.js';
import { isArchived, isRead } from './status.js';

/** What a session's acts are given besides the session: its pin, and what to do once it is deleted. */
export interface ActsOf {
  pinned: boolean;
  pin: () => void;
  /** Runs once the host has disposed of the session. */
  onDeleted?: () => void;
  /** Starts a nested session in this one; left out for an agent that holds one chat, which the menu then does not offer. */
  nest?: () => void;
}

/**
 * What can be done to one session, in the order a menu offers it: start a
 * nested session in it, pin, rename, mark read, archive, then copy its link
 * and delete it under *More*. The session list's menu and the open session's
 * `...` menu both draw these.
 */
export function sessionActs(host: string, session: SessionSummary, { pinned, pin, onDeleted, nest }: ActsOf): PickerAction[] {
  const read = isRead(session.status);
  const archived = isArchived(session.status);
  const say = (action: StateAction): void => hostBridge(host).dispatch(session.resource, action);
  return [
    ...(nest === undefined ? [] : [{ title: translate('sessions/explorer/newNested'), icon: '+', onSelect: (menu) => { menu.closeMenu(); nest(); } } satisfies PickerAction]),
    { title: translate(pinned ? 'sessions/explorer/unpin' : 'sessions/explorer/pin'), icon: EMOJIcon.pin, onSelect: (menu) => { menu.closeMenu(); pin(); } },
    {
      title: translate('sessions/explorer/rename'),
      icon: EMOJIcon.edit,
      onSelect: (menu) => {
        menu.closeMenu();
        const title = window.prompt(translate('sessions/explorer/renamePrompt'), session.title)?.trim();
        if (title !== undefined && title !== '' && title !== session.title) say({ type: 'session/titleChanged', title } as StateAction);
      },
    },
    { title: translate(read ? 'sessions/explorer/markUnread' : 'sessions/explorer/markRead'), icon: read ? EMOJIcon.dot : EMOJIcon.check, onSelect: (menu) => { menu.closeMenu(); say({ type: 'session/isReadChanged', isRead: !read } as StateAction); } },
    { title: translate(archived ? 'sessions/explorer/unarchive' : 'sessions/explorer/archive'), icon: archived ? EMOJIcon.reopen : EMOJIcon.archive, onSelect: (menu) => { menu.closeMenu(); say({ type: 'session/isArchivedChanged', isArchived: !archived } as StateAction); } },
    { title: translate('sessions/explorer/copyLink'), group: 'more', icon: EMOJIcon.link, onSelect: (menu) => { menu.closeMenu(); void copyText(session.resource); } },
    {
      title: translate('sessions/explorer/delete'),
      group: 'more',
      icon: EMOJIcon.trash,
      color: 'red',
      onSelect: (menu) => {
        menu.closeMenu();
        const title = session.title || translate('sessions/untitled');
        void confirm({ title: translate('sessions/explorer/deleteTitle', { title }), body: translate('sessions/explorer/deleteBody'), confirmLabel: translate('sessions/explorer/delete'), tone: 'danger' }).then((yes) => {
          if (!yes) return;
          hostBridge(host).request('disposeSession', { channel: session.resource }).then(
            () => {
              // Every tab of it closes, and nothing more is sent on it, whichever page asked.
              deletedHere(host, session.resource);
              onDeleted?.();
            },
            (error: unknown) => failed(translate('sessions/explorer/deleteFailed'), error),
          );
        });
      },
    },
  ];
}

/**
 * What can be done to one nested chat, in the order a menu offers it: rename
 * it, mark it read, archive it, then copy its link and delete it under *More*.
 * A chat is not pinned on its own, since its session is.
 *
 * A rename is `session/titleChanged` on the chat's own channel, not on the
 * session's: a host reads the channel it came on, renaming that chat and, for
 * a default chat, its session with it. The reference host does the same.
 */
export function chatActs(host: string, chat: NestedChat, onDeleted?: () => void): PickerAction[] {
  const status = chat.status ?? 0;
  const read = isRead(status);
  const archived = isArchived(status);
  const say = (action: StateAction): void => hostBridge(host).dispatch(chat.resource, action);
  return [
    {
      title: translate('sessions/explorer/rename'),
      icon: EMOJIcon.edit,
      onSelect: (menu) => {
        menu.closeMenu();
        const title = window.prompt(translate('sessions/explorer/renamePrompt'), chat.title)?.trim();
        if (title !== undefined && title !== '' && title !== chat.title) say({ type: 'session/titleChanged', title } as StateAction);
      },
    },
    { title: translate(read ? 'sessions/explorer/markUnread' : 'sessions/explorer/markRead'), icon: read ? EMOJIcon.dot : EMOJIcon.check, onSelect: (menu) => { menu.closeMenu(); say({ type: 'chat/isReadChanged', isRead: !read } as StateAction); } },
    { title: translate(archived ? 'sessions/explorer/unarchive' : 'sessions/explorer/archive'), icon: archived ? EMOJIcon.reopen : EMOJIcon.archive, onSelect: (menu) => { menu.closeMenu(); say({ type: 'chat/isArchivedChanged', isArchived: !archived } as StateAction); } },
    { title: translate('sessions/explorer/copyLink'), group: 'more', icon: EMOJIcon.link, onSelect: (menu) => { menu.closeMenu(); void copyText(chat.resource); } },
    {
      title: translate('sessions/explorer/delete'),
      group: 'more',
      icon: EMOJIcon.trash,
      color: 'red',
      onSelect: (menu) => {
        menu.closeMenu();
        const title = chat.title || translate('sessions/untitled');
        void confirm({ title: translate('sessions/explorer/deleteTitle', { title }), body: translate('sessions/explorer/deleteNestedBody'), confirmLabel: translate('sessions/explorer/delete'), tone: 'danger' }).then((yes) => {
          if (!yes) return;
          hostBridge(host).request('disposeChat', { channel: chat.resource }).then(
            () => onDeleted?.(),
            (error: unknown) => failed(translate('sessions/explorer/deleteFailed'), error),
          );
        });
      },
    },
  ];
}
