import { useEffect, useState, type MouseEvent, type ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Button, ContextMenu, Note } from '../../ui/index.js';
import type { PickerAction } from '@softov/scena/types';
import type { AgentInfo, ChatState, SessionState, SessionSummary, TerminalState } from '@microsoft/agent-host-protocol';
import { ahpPaths, hostBridge, type HostFacts } from '../../bridges/data.js';
import { plural } from '../../i18n/locales.js';
import { EMOJIcon } from '../emojis.js';
import { inFolder } from '../terminals/terminal.js';
import type { BotMark } from '../bots/chat/mark.js';
import { viewEntries } from '../../shell/right-sidebar.js';
import { claimedTerminals, subagentChats, subagentsOf } from './header.js';
import { canvasName, canvasUriOf, useCanvasAutoOpen, useChatCanvases } from '../canvases/canvases.js';
import { refKey } from '../../bridges/hosts.js';
import { sessionActs } from './acts.js';
import { canNest, newNestedSession } from './new-nested.js';
import { sessionKey } from './focus.js';
import { SESSIONS_PINS, togglePin } from './pins.js';
import { otherClients } from './tooling.js';
import { ACTIVITY_COLOR, activityLabel } from './status.js';
import '../files/diff-page.css';
import './session-head.css';

/**
 * The session's terminals: the ones it holds by claim, and the others whose
 * directory is in its folder, which is how a terminal opened from ahpw for the
 * session is found. The directories are read once per change of the list.
 */
function useSessionTerminals(host: string, session: string, folder: string | undefined): string[] {
  const facts = useStore<HostFacts | null>(ahpPaths(host).host);
  const terminals = facts?.terminals ?? [];
  const claimed = claimedTerminals(terminals, session);
  const others = terminals.map((info) => info.resource).filter((uri) => !claimed.includes(uri));
  const othersKey = others.join('\n');
  const [inside, setInside] = useState<string[]>([]);
  useEffect(() => {
    if (folder === undefined || others.length === 0) {
      setInside([]);
      return undefined;
    }
    let live = true;
    void Promise.all(others.map((uri) => hostBridge(host).readOnce<TerminalState>(uri)
      .then((state) => (inFolder(state?.cwd, folder) ? uri : null), () => null)))
      .then((found) => { if (live) setInside(found.filter((uri): uri is string => uri !== null)); });
    return () => { live = false; };
  // `others` is read through its key, so a list of the same terminals does not read them again.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host, othersKey, folder]);
  return [...claimed, ...inside];
}

/**
 * The header's buttons, each shown only when it has something to count:
 * changed files, terminals, the subagents (one per chat its calls hand work
 * to, each opened from its menu), the canvases of the chat (each opened from
 * its menu, or by itself as `ui.canvasAutoOpen` says), the session's own
 * chats, a way back from a subagent's chat, and a menu: the views that show
 * the session, a new terminal in its folder, the bot a chat is with, and how
 * the chat reads: the filter, the Raw view, and the calls hidden. Each of
 * those, while on, shows its icon, which turns it off. The menu is apart
 * from the buttons, for a narrow header to place.
 */
export function SessionHeaderTools({ host, summary, session, chat, home, chatUri, onChat, onSubagent, raw, onRaw, info, calls, bot, onUsage, filter, pageKey }: {
  host: string;
  summary: SessionSummary;
  /** The session's own chat, where the page shows another: the subagents are the session's, so every page of it counts the same ones. */
  home?: ChatState;
  /** The mount key of the page these tools are on, which a page opened for one chat names that chat in. */
  pageKey?: string;
  session: SessionState | undefined;
  chat: ChatState | undefined;
  chatUri: string | undefined;
  onChat: (uri: string) => void;
  /** Opens a subagent's chat: here when it is this session's, else its own session. */
  onSubagent: (chat: string) => void;
  raw: boolean;
  onRaw: (on: boolean) => void;
  /** Whether the session's info shows in place of the chat, and its toggle, which the other-clients button calls. */
  info?: { open: boolean; onToggle: () => void };
  /** Whether the chat hides its calls, on a page that draws them. */
  calls?: { hidden: boolean; onHidden: (hidden: boolean) => void };
  /** The bot the session is a chat with. */
  bot?: BotMark;
  /** Opens the session's Usage view, when the session says its usage. */
  onUsage?: () => void;
  /** Whether the chat's filter is open, and its toggle, on a page that draws one. */
  filter?: { open: boolean; onToggle: () => void };
}): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const [menu, setMenu] = useState<{ x: number; y: number; items: PickerAction[] } | null>(null);
  const changes = summary.changes;
  const folder = summary.workingDirectories?.[0];
  const terminals = useSessionTerminals(host, summary.resource, folder);
  const chats = session?.chats ?? [];
  const counted = home ?? chat;
  const subagents = subagentsOf(counted?.turns ?? [], counted?.activeTurn, chats, counted?.backgroundWork);
  const running = subagents.filter((one) => one.running).length;
  // The switcher counts the session's own chats; a subagent's chat is reached from its button.
  const spawned = subagentChats(chats);
  const own = chats.filter((one) => !spawned.includes(one));
  const ownAt = own.findIndex((one) => one.resource === chatUri);
  const inSubagent = spawned.some((one) => one.resource === chatUri);
  const run = (command: string, args?: unknown): void => { void scena.commands.execute(command, args); };
  const others = otherClients(session, hostBridge(host).clientId());
  const canvasRefs = chat === undefined ? undefined : chat.canvases ?? [];
  const canvases = useChatCanvases(host, canvasRefs);
  const openCanvas = (resource: string): void => { if (chatUri !== undefined) run('ahp.openCanvas', { host, chat: chatUri, resource }); };
  useCanvasAutoOpen(chatUri, canvasRefs, openCanvas);

  /** A menu under the button that clicked it. */
  const show = (event: MouseEvent<HTMLButtonElement>, items: PickerAction[]): void => {
    const box = event.currentTarget.getBoundingClientRect();
    setMenu({ x: box.left, y: box.bottom, items });
  };
  const ownMenu = (event: MouseEvent<HTMLButtonElement>): void => show(event, own.map((one, at) => ({
    title: one.title === '' ? t('sessions/header/chatN', { n: at + 1 }) : one.title,
    active: one.resource === chatUri,
    onSelect: (picked) => { picked.closeMenu(); onChat(one.resource); },
  })));
  // The view first, then one row a subagent, each with its state as a dot in the colour the sessions list gives it.
  const subagentMenu = (event: MouseEvent<HTMLButtonElement>): void => show(event, [
    {
      title: t('sessions/subagents/activity'),
      icon: EMOJIcon.subagent,
      onSelect: (picked) => { picked.closeMenu(); run('ahp.view.session:subagents'); },
    },
    ...subagents.map((one, at): PickerAction => ({
      title: one.title === '' ? t('sessions/header/subagentN', { n: at + 1 }) : one.title,
      group: plural('sessions/header/subagents', subagents.length),
      icon: EMOJIcon.dot,
      color: ACTIVITY_COLOR[one.state],
      // The dot carries the colour, the line under the title the word, so a menu says what it is doing without being read for colour alone.
      ...(one.state === 'idle' ? {} : { description: activityLabel(one.state) }),
      active: one.chat === chatUri,
      onSelect: (picked) => { picked.closeMenu(); onSubagent(one.chat); },
    })),
  ]);
  const canvasMenu = (event: MouseEvent<HTMLButtonElement>): void => show(event, canvases.map((one, at) => {
    const about = [one.state?.status, one.state !== undefined && canvasUriOf(one.state) === undefined ? t('canvases/unavailable') : undefined].filter((part) => part !== undefined && part !== '');
    return {
      title: canvasName(one.state) ?? t('canvases/canvasN', { n: at + 1 }),
      ...(about.length === 0 ? {} : { description: about.join(' \u{00B7} ') }),
      onSelect: (picked) => { picked.closeMenu(); openCanvas(one.resource); },
    };
  }));
  const views = t('sessions/header/views');
  const reads = t('sessions/header/reads');
  const pinKey = refKey(host, summary.resource);
  const agents = useStore<AgentInfo[]>(ahpPaths(host).agents);
  const pinned = (useStore<string[]>(SESSIONS_PINS) ?? []).includes(pinKey);
  const nests = canNest(agents, summary.provider);
  const acts = sessionActs(host, summary, {
    pinned,
    pin: () => togglePin(scena.store, pinKey),
    onDeleted: () => scena.surfaces.close(pageKey ?? sessionKey(host, summary.resource)),
    ...(nests ? { nest: () => void newNestedSession(scena, host, summary.resource) } : {}),
  }).map((act): PickerAction => ({ ...act, group: 'Session' }));
  const viewMenu = (event: MouseEvent<HTMLButtonElement>): void => show(event, [
    ...viewEntries(scena).map((one): PickerAction => ({ title: one.title, icon: one.icon, group: views, onSelect: (picked) => { picked.closeMenu(); run(`ahp.view.${one.key}`); } })),
    ...(folder === undefined ? [] : [{ title: t('sessions/header/newTerminal'), icon: EMOJIcon.terminal, group: views, onSelect: (picked) => { picked.closeMenu(); run('ahp.newTerminal', { host, cwd: folder }); } } satisfies PickerAction]),
    ...(bot === undefined ? [] : [{ title: t('bots/commands/open'), icon: EMOJIcon.bots, group: reads, onSelect: (picked) => { picked.closeMenu(); run('ahp.openBot', { host, slug: bot.bot, name: bot.name }); } } satisfies PickerAction]),
    ...(onUsage === undefined ? [] : [{ title: t('sessions/usage/title'), icon: EMOJIcon.usage, group: reads, onSelect: (picked) => { picked.closeMenu(); onUsage(); } } satisfies PickerAction]),
    { title: t('sessions/raw/button'), icon: EMOJIcon.data, group: reads, active: raw, onSelect: () => onRaw(!raw) },
    // The filter is a button too, which a narrow header leaves out for this.
    ...(filter === undefined ? [] : [{ title: t(filter.open ? 'sessions/filter/close' : 'sessions/filter/open'), icon: EMOJIcon.filter, group: reads, active: filter.open, onSelect: (picked) => { picked.closeMenu(); filter.onToggle(); } } satisfies PickerAction]),
    ...(calls === undefined ? [] : [{ title: t('sessions/header/hideCalls'), icon: EMOJIcon.callsHidden, group: reads, active: calls.hidden, onSelect: () => calls.onHidden(!calls.hidden) }]),
    ...acts,
  ]);

  // The changed files, the other buttons and the menu are apart, so a narrow header can put the files on the line under the title.
  return (
    <div className="web-session-tools">
      {changes?.files === undefined || changes.files === 0 ? null : (
        <div className="web-session-tools__files">
          <Button variant="tool" title={plural('sessions/header/files', changes.files)} onClick={() => run('ahp.showRight.changes:explorer')}>
            <span>{`${EMOJIcon.file} ${String(changes.files)}`}</span>
            <span className="web-diff--add">+{changes.additions ?? 0}</span>
            <Note inline tone="danger">{'\u{2212}'}{changes.deletions ?? 0}</Note>
          </Button>
        </div>
      )}
      <div className="web-session-tools__buttons">
        {others.length === 0 || info === undefined ? null : (
          <Button variant="tool" active={info.open} title={plural('sessions/clients/others', others.length)} onClick={info.onToggle}>
            {`${EMOJIcon.clients} ${String(others.length)}`}
          </Button>
        )}
        {terminals.length === 0 ? null : (
          <Button variant="tool" title={plural('sessions/header/terminals', terminals.length)} onClick={() => (terminals.length === 1 || info === undefined ? run('ahp.openTerminal', { uri: terminals[0] }) : info.open ? undefined : info.onToggle())}>
            {`${EMOJIcon.terminal} ${String(terminals.length)}`}
          </Button>
        )}
        {subagents.length === 0 ? null : (
          <Button variant="tool" tone={running > 0 ? 'accent' : undefined} active={inSubagent} title={running > 0 ? t('sessions/header/subagentsRunning', { running, total: subagents.length }) : plural('sessions/header/subagents', subagents.length)} hasPopup="menu" onClick={subagentMenu}>
            {`${EMOJIcon.subagent} ${running > 0 ? `${String(running)}/${String(subagents.length)}` : String(subagents.length)}`}
          </Button>
        )}
        {canvases.length === 0 ? null : (
          <Button variant="tool" title={plural('sessions/header/canvases', canvases.length)} hasPopup="menu" onClick={canvasMenu}>
            {`${EMOJIcon.canvas} ${String(canvases.length)}`}
          </Button>
        )}
        {inSubagent && own[0] !== undefined ? (
          <Button variant="tool" title={t('sessions/header/backToChat')} onClick={() => onChat(session?.defaultChat ?? own[0]!.resource)}>
            {'\u{21A9}'}
          </Button>
        ) : null}
        {own.length < 2 ? null : (
          <Button variant="tool" title={t('sessions/header/chats')} hasPopup="menu" onClick={ownMenu}>
            {`${ownAt < 0 ? '\u{2013}' : String(ownAt + 1)}/${String(own.length)} \u{25BE}`}
          </Button>
        )}
        {calls?.hidden === true ? (
          <Button variant="tool" active title={t('sessions/header/showCalls')} onClick={() => calls.onHidden(false)}>
            {EMOJIcon.callsHidden}
          </Button>
        ) : null}
        {raw ? (
          <Button variant="tool" active title={t('sessions/raw/back')} onClick={() => onRaw(false)}>
            {EMOJIcon.data}
          </Button>
        ) : null}
        {filter === undefined ? null : (
          <span className="web-session-tools__filter">
            <Button variant="tool" active={filter.open} pressed={filter.open} title={t(filter.open ? 'sessions/filter/close' : 'sessions/filter/open')} onClick={filter.onToggle}>
              {EMOJIcon.filter}
            </Button>
          </span>
        )}
      </div>
      <div className="web-session-tools__more">
        <Button variant="tool" title={t('sessions/header/view')} hasPopup="menu" onClick={viewMenu}>
          {EMOJIcon.more}
        </Button>
      </div>
      {menu === null ? null : <ContextMenu spec={{ items: menu.items }} x={menu.x} y={menu.y} onClose={() => setMenu(null)} />}
    </div>
  );
}
