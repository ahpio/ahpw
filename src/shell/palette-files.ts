import type { DirectoryEntry, MessageAttachment, SessionSummary } from '@microsoft/agent-host-protocol';
import { translate } from '@softov/scena';
import type { PickerAction, ReactiveStore, Scena } from '@softov/scena/types';
import { hostBridge, ROOT, summaryPath, windowHost } from '../bridges/data.js';
import { everyHost } from '../bridges/hosts.js';
import { folderLabel, folderName, folderUri } from '../bridges/words.js';
import { EMOJIcon } from '../resources/emojis.js';
import { iconOf } from '../resources/files/icons.js';
import { childUri, orderEntries } from '../resources/folders/roots.js';
import { EXPLORER_SELECTED, selectedFolder, type ExplorerSelection } from '../resources/folders/selected.js';
import { attachmentPath } from '../resources/sessions/attachments.js';
import { folderMentions, isAbsolute } from '../resources/sessions/folder-mentions.js';
import { ACTIVE_SESSION, type ActiveSession } from '../resources/sessions/state.js';
import { recentFiles } from '../resources/files/recent-files.js';
import { recentRows } from './palette-recent.js';
import { withLine } from './palette-mode.js';

// The palette's files mode: search the host's files and open one. Loaded
// only once the palette shows that mode, so the command list never pays for it.

/** What the box holds in the files mode: a path, which lists one folder, or a word, which searches. */
export type FileQuery =
  | { kind: 'path'; path: string; absolute: boolean }
  | { kind: 'search'; word: string };

/**
 * Reads the box in the files mode. A path holds a `/`, or is empty, and lists the
 * folder it names, as the composer's `@` walks; a word with no `/` searches.
 */
export function fileQuery(typed: string): FileQuery {
  const text = typed.trim().replace(/\\/g, '/');
  if (text === '' || text.includes('/')) return { kind: 'path', path: text, absolute: isAbsolute(text) };
  return { kind: 'search', word: text };
}

/** Where a search with no path looks: a folder on a host, and the session's chat when a session is focused. */
export interface FileScope {
  host: string;
  folder: string;
  chat?: string;
}

/**
 * The folder `@` searches: the focused session's folder, else the folder of
 * the explorer's selected row; null when there is neither.
 */
export function fileScope(store: ReactiveStore): FileScope | null {
  const active = store.get<ActiveSession>(ACTIVE_SESSION);
  if (active !== undefined && active !== null) {
    const summary = store.get<SessionSummary>(summaryPath(active.host, active.resource));
    const folder = summary?.workingDirectories?.[0];
    if (folder !== undefined) return { host: active.host, folder, ...(summary?.defaultChat === undefined ? {} : { chat: summary.defaultChat }) };
  }
  const selected = store.get<ExplorerSelection | null>(EXPLORER_SELECTED);
  if (selected !== undefined && selected !== null) return { host: selected.host, folder: selectedFolder(selected) };
  return null;
}

/** The host a typed path opens on when no folder is in scope: the window's host, else the first host shown. */
function pathHost(store: ReactiveStore): string | undefined {
  try {
    return windowHost();
  } catch {
    return everyHost(store)[0];
  }
}

/** Folders a walk never enters: version control, packages and caches, which hold many files nobody opens by hand. */
export const SKIPPED_FOLDERS: ReadonlySet<string> = new Set([
  '.git', '.hg', '.svn', 'node_modules', 'bower_components', 'vendor', '__pycache__', '.venv', 'venv',
  '.cache', '.next', '.nuxt', '.turbo', '.yarn', '.pnpm-store', '.gradle', '.idea',
]);

/** How far a walk goes: the levels it lists, and the entries it keeps. */
export interface WalkLimits {
  depth: number;
  entries: number;
}

/** A few levels and a few hundred entries, so a walk asks the host for tens of folders at most. */
export const WALK_LIMITS: WalkLimits = { depth: 4, entries: 400 };

/** How many folders a walk lists at once. */
const WALK_PARALLEL = 6;

/** An entry a walk found: its URI, and its path under the folder the walk started in. */
export interface WalkedEntry {
  name: string;
  uri: string;
  path: string;
  folder: boolean;
}

/**
 * The entries under `root`, breadth first: each level is listed before the
 * next, so a near file is found before a deep one. Stops at `limits`, skips
 * `SKIPPED_FOLDERS`, and leaves out a folder the host cannot read.
 */
export async function walkFolders(list: (uri: string) => Promise<readonly DirectoryEntry[]>, root: string, limits: WalkLimits = WALK_LIMITS): Promise<WalkedEntry[]> {
  const found: WalkedEntry[] = [];
  let level: { uri: string; path: string }[] = [{ uri: root, path: '' }];
  for (let depth = 0; depth < limits.depth && level.length > 0 && found.length < limits.entries; depth++) {
    const next: { uri: string; path: string }[] = [];
    for (let at = 0; at < level.length && found.length < limits.entries; at += WALK_PARALLEL) {
      const chunk = level.slice(at, at + WALK_PARALLEL);
      const listed = await Promise.all(chunk.map((folder) => list(folder.uri).then(orderEntries, () => [] as DirectoryEntry[])));
      chunk.forEach((folder, index) => {
        for (const entry of listed[index] ?? []) {
          if (found.length >= limits.entries) return;
          const isFolder = entry.type === 'directory';
          if (isFolder && SKIPPED_FOLDERS.has(entry.name)) continue;
          const uri = childUri(folder.uri, entry.name);
          const path = folder.path === '' ? entry.name : `${folder.path}/${entry.name}`;
          found.push({ name: entry.name, uri, path, folder: isFolder });
          if (isFolder) next.push({ uri, path });
        }
      });
    }
    level = next;
  }
  return found;
}

/** Lower case without accents, so "cancao" finds "canção.md". */
const folded = (text: string): string => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** How many rows a search shows. */
const MAX_ROWS = 50;

/**
 * The walked entries that match `word`, best first: the whole name, then a
 * name that starts with it, then a name that holds it, then a path that holds
 * it. Of two alike, the shorter path comes first.
 */
export function matchWalked(entries: readonly WalkedEntry[], word: string, max = MAX_ROWS): WalkedEntry[] {
  const typed = folded(word);
  const rank = (entry: WalkedEntry): number => {
    const name = folded(entry.name);
    if (name === typed) return 0;
    if (name.startsWith(typed)) return 1;
    if (name.includes(typed)) return 2;
    return folded(entry.path).includes(typed) ? 3 : -1;
  };
  return entries
    .map((entry) => ({ entry, rank: rank(entry) }))
    .filter((one) => one.rank >= 0)
    .sort((a, b) => a.rank - b.rank || a.entry.path.length - b.entry.path.length || a.entry.path.localeCompare(b.entry.path))
    .slice(0, max)
    .map((one) => one.entry);
}

/** What the palette gives the finder: a way to write the field, so a folder is walked into. */
export interface FinderHost {
  setSearch: (text: string) => void;
}

/** The file search of one open palette, with the walks it made kept for its next keystrokes. */
export interface FileFinder {
  /** The rows for the box; null when `signal` was aborted before they were ready. A `:42` at the end opens the file at that line. */
  rows(typed: string, signal: AbortSignal): Promise<PickerAction[] | null>;
}

/** How long a word waits for the next keystroke before it is sent to the host's `completions`. */
const COMPLETIONS_WAIT_MS = 120;

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** A row that says something and does nothing. */
const note = (title: string, description?: string): PickerAction => ({
  title,
  ...(description === undefined ? {} : { description }),
  disabled: true,
  onSelect: () => undefined,
});

/**
 * The finder of one open palette. The scope is read once, when the files mode
 * first shows. A walk of a folder is made once and filtered on each keystroke.
 */
export function fileFinder(scena: Scena, palette: FinderHost): FileFinder {
  const scope = fileScope(scena.store);
  const walks = new Map<string, Promise<WalkedEntry[]>>();
  // A host that refused `completions` once is not asked again while the palette is open.
  let completions = scope?.chat !== undefined;

  const list = (host: string) => async (uri: string): Promise<readonly DirectoryEntry[]> =>
    ((await hostBridge(host).request('resourceList', { channel: ROOT, uri } as never)) as { entries: DirectoryEntry[] }).entries;

  const walked = (host: string, root: string): Promise<WalkedEntry[]> => {
    const key = `${host}\n${root}`;
    let walk = walks.get(key);
    if (walk === undefined) {
      walk = walkFolders(list(host), root);
      walks.set(key, walk);
    }
    return walk;
  };

  /** The line the box names after the file, as `notes.md:42`, for the rows of this keystroke. */
  let line: number | null = null;
  /** Each file row's URI, so a recent file is not listed twice. */
  const uris = new WeakMap<PickerAction, string>();

  const fileRow = (host: string, uri: string, name: string, description?: string): PickerAction => {
    const at = line;
    const row: PickerAction = {
      title: name,
      ...(description === undefined || description === '' ? {} : { description }),
      icon: iconOf(uri),
      onSelect: (ctx) => {
        ctx.closeMenu();
        void scena.commands.execute('ahp.openFile', { host, uri, ...(at === null ? {} : { line: at }) });
      },
    };
    uris.set(row, uri);
    return row;
  };

  const folderRow = (name: string, path: string, description?: string): PickerAction => ({
    title: `${name}/`,
    ...(description === undefined || description === '' ? {} : { description }),
    icon: EMOJIcon.folder,
    onSelect: (ctx) => {
      // A folder is walked into: its path becomes the field, and the list follows it.
      ctx.keepOpen();
      palette.setSearch(`${path.replace(/\/+$/, '')}/`);
    },
  });

  /** One folder's entries, as the composer's `@` lists them; a file named in full comes first. */
  const pathRows = async (host: string, folder: string, path: string): Promise<PickerAction[]> => {
    let found;
    try {
      found = await folderMentions(host, folder, path);
    } catch {
      const name = path.replace(/\/+$/, '').split('/').pop() ?? '';
      // A file the host would not list for its folder still opens, as typed.
      if (isAbsolute(path) && !path.endsWith('/') && name !== '') {
        return [fileRow(host, folderUri(path), name, translate('shell/palette/files/asTyped', { path }))];
      }
      return [note(translate('shell/palette/files/unreadable'))];
    }
    const last = path.slice(path.lastIndexOf('/') + 1);
    const rows = found.map((one) => {
      const target = one.insert.replace(/^@/, '');
      const uri = (one.attachment as (MessageAttachment & { uri?: string }) | undefined)?.uri;
      return {
        exact: !one.folder && one.title === last,
        row: one.folder || uri === undefined ? folderRow(one.title.replace(/\/$/, ''), target) : fileRow(host, uri, one.title),
      };
    });
    return [...rows.filter((one) => one.exact), ...rows.filter((one) => !one.exact)].map((one) => one.row);
  };

  /** The host's `completions` for a word, as rows; null when it has none to give. */
  const completed = async (at: FileScope, word: string): Promise<PickerAction[] | null> => {
    if (!completions || at.chat === undefined) return null;
    const text = `@${word}`;
    try {
      const answer = await hostBridge(at.host).request('completions', { kind: 'userMessage', channel: at.chat, text, offset: text.length } as never);
      const items = (answer as { items?: { attachment: MessageAttachment }[] }).items ?? [];
      const rows = items.flatMap((item) => {
        const uri = (item.attachment as MessageAttachment & { uri?: string }).uri;
        return uri === undefined ? [] : [fileRow(at.host, uri, folderName(uri), attachmentPath(item.attachment, at.folder))];
      });
      return rows.length === 0 ? null : rows;
    } catch {
      completions = false;
      return null;
    }
  };

  /** A word searched in the walk of the scope's folder. */
  const walkRows = async (at: FileScope, word: string): Promise<PickerAction[]> => {
    const entries = await walked(at.host, at.folder);
    return matchWalked(entries, word).map((entry) => {
      const where = entry.path.includes('/') ? entry.path.slice(0, entry.path.lastIndexOf('/')) : '';
      return entry.folder ? folderRow(entry.name, folderLabel(entry.uri), where) : fileRow(at.host, entry.uri, entry.name, where);
    });
  };

  return {
    async rows(box, signal) {
      const named = withLine(box);
      line = named.line;
      const rows = await searched(named.text, signal);
      if (rows === null) return null;
      const query = fileQuery(named.text);
      if (query.kind !== 'search') return rows;
      // The recent files that match come first, as in VS Code.
      const recent = recentRows((file) => void scena.commands.execute('ahp.openFile', { host: file.host, uri: file.uri, ...(file.line === null ? {} : { line: file.line }) }), query.word, named.line);
      const seen = new Set(recentFiles().map((one) => one.uri));
      return [...recent, ...rows.filter((row) => !seen.has(uris.get(row) ?? ''))];
    },
  };

  /** The rows of the host's files for the box, with no line. */
  async function searched(typed: string, signal: AbortSignal): Promise<PickerAction[] | null> {
    const query = fileQuery(typed);
    if (query.kind === 'path') {
      if (query.absolute) {
        const host = scope?.host ?? pathHost(scena.store);
        if (host === undefined) return [note(translate('shell/palette/files/askPath'))];
        return pathRows(host, scope?.folder ?? '', query.path);
      }
      if (scope === null) return [note(translate('shell/palette/files/askPath'), translate('shell/palette/files/askPathWhy'))];
      return pathRows(scope.host, scope.folder, query.path);
    }
    if (scope === null) return [note(translate('shell/palette/files/askPath'), translate('shell/palette/files/askPathWhy'))];
    if (completions) {
      await wait(COMPLETIONS_WAIT_MS);
      if (signal.aborted) return null;
      const rows = await completed(scope, query.word);
      if (rows !== null) return rows;
    }
    return walkRows(scope, query.word);
  }
}
