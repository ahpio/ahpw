import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactElement } from 'react';
import type { HostCtx, ListSpec, PickerAction, Scena } from '@softov/scena/types';
import { useI18n, useScena } from '@softov/scena/react';
import { ActionList, type ActionListController } from '@softov/scena/ui/menu';
import { ahpPaths } from '../bridges/data.js';
import { useEach, useEveryHost } from '../bridges/hosts.js';
import { terminalItems } from '../resources/terminals/rows.js';
import { TextField } from '../ui/control/TextField.js';
import type { FileFinder } from './palette-files.js';
import { paletteMode, type PaletteMode } from './palette-mode.js';
import { modeRows } from './palette-rows.js';
import { fileTabOf } from '../resources/files/viewers.js';
import './command-palette.css';

/** The slot a command joins to be listed in the palette. */
export const PALETTE_SLOT = 'ahp:palette';

/** The overlay mount the palette lives in while it is open. */
export const PALETTE_KEY = 'command-palette';

/**
 * The groups, in the order the palette lists them: what a person came to do
 * first — their sessions, what runs on its own, then the agents and the rest of
 * the host — and the window's own commands after them. A group named by none of
 * these follows, in the order its commands were registered.
 */
const PALETTE_GROUPS: readonly string[] = [
  'Sessions', 'Session', 'Automations', 'Bots', 'Agents', 'Agent', 'Inbox', 'Terminals', 'Files',
  'Computers', 'Clients', 'Users', 'Teams', 'Connectors', 'Plugins', 'Policies', 'Tunnels',
  'Host', 'Usage', 'Notifications', 'Settings', 'account', 'Interface', 'View',
  'page', 'chrome', 'host', 'app', 'inline',
];

/** The list the next palette opens on, when a command asks for one; the command list otherwise. */
let opening: ListSpec | null = null;

/** How the next palette opens on the command list: the files, the commands, or the start of the search box. */
export type PaletteOpening = 'files' | 'commands' | 'start';
let openingAt: PaletteOpening = 'files';

/** The open palette's way to start over on another list; null while it is closed. */
let restart: ((list: ListSpec | null, at: PaletteOpening) => void) | null = null;

/** What the box holds when the palette opens in `at`: `>` for the commands, else nothing. */
const firstSearch = (at: PaletteOpening): string => (at === 'commands' ? '>' : '');

/** The palette's first frame: `list`, or the commands. */
function firstFrame(list: ListSpec | null): ListSpec {
  if (list !== null) return { ...list, footerHints: true };
  return { query: { slot: PALETTE_SLOT }, groupOrder: [...PALETTE_GROUPS], footerHints: true };
}

/**
 * Opens the palette, on `list` when given (a title bar button opening the
 * layout menu). An open palette starts over on it: closed and opened in one
 * go, the overlay keeps the same component, and with it the old list.
 */
export function openPalette(scena: Scena, list?: ListSpec, at: PaletteOpening = 'commands'): void {
  if (restart !== null) {
    restart(list ?? null, list === undefined ? at : 'files');
    return;
  }
  opening = list ?? null;
  openingAt = list === undefined ? at : 'files';
  scena.surfaces.open({ surface: 'overlay', key: PALETTE_KEY, resource: { component: 'CommandPalette' } });
}

/** How long the last file rows stay while the next ones are on their way, before the list says it searches. */
const SLOW_FILES_MS = 300;

/** Lower case without accents, so "portugues" finds "Português". */
function folded(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/** A sub-list's rows that match what is typed; ActionList filters only slot queries itself. */
function matching(items: PickerAction[], search: string): PickerAction[] {
  const typed = folded(search.trim());
  if (typed === '') return items;
  return items.filter((item) => 'title' in item && folded(`${item.title} ${item.description ?? ''}`).includes(typed));
}

// Ported from web-next's shell/CommandPalette.tsx: the ActionList picker engine
// over the palette slot, with a stack so a command can open a sub-list
// (languages, layouts). ahpw adds the host's terminals to the command list.
export default function CommandPalette(): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const [search, setSearch] = useState(() => firstSearch(openingAt));
  // Opened from the title bar's search box: the empty box shows the modes over the recent files.
  const [start, setStart] = useState(() => openingAt === 'start');
  // The file tab active in main when the palette opened, which `:42` moves.
  const [activeFile] = useState(() => fileTabOf(scena.layout.get().surfaces.main?.activeContainerKey));
  const [stack, setStack] = useState<ListSpec[]>(() => {
    const first = opening;
    opening = null;
    return [firstFrame(first)];
  });
  useEffect(() => {
    restart = (list, at) => {
      setStack([firstFrame(list)]);
      setSearch(firstSearch(at));
      setStart(at === 'start');
    };
    return () => {
      restart = null;
    };
  }, []);
  const ref = useRef<ActionListController>(null);
  const close = useCallback(() => scena.surfaces.close(PALETTE_KEY), [scena]);

  const host = useMemo<HostCtx>(
    () => ({
      pushList: (s) => { setStack((c) => [...c, s]); setSearch(''); },
      replaceList: (s) => setStack((c) => [...c.slice(0, -1), s]),
      openInline: () => undefined,
      openPopover: () => undefined,
      back: () => { setStack((c) => (c.length > 1 ? c.slice(0, -1) : c)); setSearch(''); },
      closeMenu: close,
      keepOpen: () => undefined,
      insertAtCursor: () => undefined,
      replaceActiveToken: () => undefined,
      query: '',
    }),
    [close],
  );

  // On the root list the box's first character picks the mode, as in VS Code: none for files, `>` for commands.
  const root = stack.length === 1 && stack[0]!.query?.slot === PALETTE_SLOT;
  const mode: PaletteMode = root ? paletteMode(search) : { kind: 'commands', text: search };
  // A word in the files mode searches the host. Its code loads with the first word, so the command list never pays for it.
  const [found, setFound] = useState<PickerAction[] | null>(null);
  const finder = useRef<Promise<FileFinder> | null>(null);
  const files = mode.kind === 'files' && mode.text !== '';
  useEffect(() => {
    if (!files) setFound(null);
  }, [files]);
  useEffect(() => {
    if (!files) return undefined;
    const stop = new AbortController();
    // The last rows stay while the next ones come, unless the host is slow to answer.
    const slow = setTimeout(() => setFound(null), SLOW_FILES_MS);
    finder.current ??= import('./palette-files.js').then((module) => module.fileFinder(scena, { setSearch }));
    void finder.current
      .then((one) => one.rows(search, stop.signal))
      .then((rows) => {
        if (stop.signal.aborted || rows === null) return;
        clearTimeout(slow);
        setFound(rows);
      });
    return () => {
      clearTimeout(slow);
      stop.abort();
    };
  }, [scena, files, search]);

  // Every host's facts, so the terminals among the commands follow each host's list.
  const facts = useEach<unknown>(useEveryHost().map((host) => ahpPaths(host).host));
  const depth = stack.length;
  const top = stack[depth - 1]!;
  // The command list, with the terminals; a list opened on its own (a language, a theme) is only that list.
  const commands = top.query?.slot === PALETTE_SLOT;
  const spec = useMemo<ListSpec>(() => {
    if (mode.kind !== 'commands') return { items: modeRows(scena, mode, { start, found, activeFile, setSearch, setStart }), footerHints: true };
    const text = mode.text;
    const searched: ListSpec = top.query
      ? { ...top, query: { ...top.query, q: text } }
      : top.items !== undefined ? { ...top, items: matching(top.items, text) } : top;
    return commands ? { ...searched, extraItems: terminalItems(scena, text) } : searched;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scena, top, commands, search, facts, found, start, t]);

  function onKeyDown(e: ReactKeyboardEvent<HTMLInputElement>): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (depth > 1) host.back();
      else close();
      return;
    }
    // Arrow/Enter/Tab go to the list; everything else is typing.
    ref.current?.handleKey(e);
  }

  return (
    <div className="web-palette" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="web-palette__box" role="dialog" aria-modal="true" aria-label={t('shell/commands/palette')}>
        <TextField
          autoFocus
          value={search}
          placeholder={root && mode.kind !== 'commands' ? t('shell/palette/placeholderFiles') : commands ? t('shell/palette/placeholder') : top.title ?? t('shell/palette/placeholder')}
          ariaLabel={t('shell/commands/palette')}
          onChange={setSearch}
          onKeyDown={onKeyDown}
        />
        <ActionList ref={ref} spec={spec} hostCtx={host} {...(depth > 1 ? { onBack: host.back } : {})} manageKeys={false} />
      </div>
    </div>
  );
}
