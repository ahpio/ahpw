---
title: At in the palette opens a file on the host
domain: shell
status: planned
priority: medium
created: 2026-12-30
revalidated: 2026-12-30
requires: []
changes: []
creates: []
refs:
  - git://026ca50 - the commit of this repository this plan was checked at
  - "[code://src/shell/CommandPalette.tsx#L71-L120](../../../../src/shell/CommandPalette.tsx#L71-L120) - the palette, whose top list is the commands and the terminals"
  - "[code://src/resources/sessions/folder-mentions.ts](../../../../src/resources/sessions/folder-mentions.ts) - `folderMentions`, which lists one folder with `resourceList`, as the composer's `@` walks"
  - "[code://src/resources/sessions/Composer.tsx#L242-L262](../../../../src/resources/sessions/Composer.tsx#L242-L262) - `mentions`, which asks the host's `completions` for an `@` word"
  - "[code://src/resources/sessions/state.ts#L3-L10](../../../../src/resources/sessions/state.ts#L3-L10) - `ACTIVE_SESSION`, the focused session"
  - "[code://src/resources/folders/Explorer.tsx#L31-L88](../../../../src/resources/folders/Explorer.tsx#L31-L88) - the explorer's selected row, which is local state"
  - "[code://src/resources/files/index.ts#L111-L127](../../../../src/resources/files/index.ts#L111-L127) - `ahp.openFile`, which opens a file in a tab on a host"
  - "[code://src/bridges/data.ts#L130-L133](../../../../src/bridges/data.ts#L130-L133) - `windowHost`, the host of a window with one host"
  - "[../../../briefs/at-walks-the-hosts-folders.md](../../../briefs/at-walks-the-hosts-folders.md) - the same walk in a session's composer, and what ahpd's `completions` answers"
---

## Goal

A person types `@` in the command palette to find a file on the host and open it in a tab.
A word searches the files of the folder the person works in.
A path lists the folder it names, and a folder in the list is walked into, as the composer's `@` walks.
A full path to a file opens that file.
The command list must not get slower to open or to filter.

## Reconnaissance

The files read and the patterns to reuse are the `refs` above, each with its note.

### Searches performed

- `rg "completions" src/` - only the composer asks the host's `completions`, with the session's chat as its channel.
- `rg "folderMentions" src/` - the new session box walks one folder at a time with it.
- `rg "ACTIVE_SESSION" src/` - `followFocus` keeps it on the session whose tab took the focus last.
- `rg "setSelected" src/resources/folders/` - the explorer keeps its selected row in React state, which nothing else reads.
- `rg "ahp.openFile" src/` - every file in a tab opens through this command, with a host and a URI.

### Runtime path

```
palette field "@..." -> palette-files.ts (loaded on the first @) -> completions or resourceList on the host -> rows -> ahp.openFile -> a tab in main
```

### Gaps

- The palette lists commands and terminals only. It has no file search.
- The explorer's selected row is local state, so the palette cannot read it.
- No code walks a folder more than one level, with limits.

## Answers

| What | Source | Task |
| --- | --- | --- |
| With no path, the search covers the focused session's folder | Softov, 2026-12-28 | 02 |
| With no session, the search covers the folder of the explorer's selected row: the folder itself, or the folder that holds the selected file | Softov, 2026-12-30 | 01, 02 |
| The explorer's selected row moves to the store, so the palette reads it with no new render of a heavy view | Softov, 2026-12-30 | 01 |
| With neither a session nor a selected row, the palette asks for a path such as `@/path` | Softov, 2026-12-30 | 02 |
| A word asks the host's `completions` on the session's chat, when a session is focused | Softov, 2026-12-28 | 02 |
| With no session, when `completions` fails, or when it answers nothing, a walk with `resourceList` replaces it | Softov, 2026-12-30 | 02 |
| The walk goes breadth first, for a few levels and a few hundred entries, and skips `node_modules`, `.git` and similar folders | Softov, 2026-12-30 | 02 |
| The walk is made once for each folder while the palette is open, and each key filters it in the browser | Softov, 2026-12-30 | 02 |
| A file opens on the host of the folder that was searched, else on the window's host for a typed path | Softov, 2026-12-30 | 02 |
| The code of `@` loads with the first `@`, so the command list does not pay for it | Softov, 2026-12-30 | 02 |
| The walk stops at 4 levels and 400 entries | (defaulted: "a few levels and a few hundred entries") | 02 |
| The walk also skips `.hg`, `.svn`, `bower_components`, `vendor`, `__pycache__`, `.venv`, `venv`, `.cache`, `.next`, `.nuxt`, `.turbo`, `.yarn`, `.pnpm-store`, `.gradle` and `.idea` | (defaulted: folders of packages, caches and tools, which a person seldom opens) | 02 |
| A text with a `/`, or `@` alone, lists one folder; a word with no `/` searches | (defaulted: the composer's `@` walks a path the same way) | 02 |
| A word matches a name or a path that holds it, without accents or case, best first: the whole name, its start, the name, the path | (defaulted: a plain match that a person can predict) | 02 |
| A typed path lists its folder, with the file of that whole name first, so Enter opens it | (defaulted: one way for a path, whether it names a file or a folder) | 02 |
| A typed absolute path searches on the session's or the selected row's host, when there is one | (defaulted: the host of the folder in scope, as the search does) | 02 |
| In a window with every host, a typed path with nothing in scope opens on the first host shown | (defaulted: such a window has no window host) | 02 |
| A path whose folder the host cannot list still offers to open the file as typed | (defaulted: the file can exist where its folder cannot be listed) | 02 |
| The words of the box say `@` exists: "Type a command or a terminal, or @ and a file" | (defaulted: a person finds `@` from the box) | 03 |
| The rows of `@` show no host name in a window with every host | (defaulted: the search covers one folder on one host) | 02 |

## Proposed architecture

- **Data flow** - `fileScope` reads `ACTIVE_SESSION` and the session's summary, else `EXPLORER_SELECTED`. `fileFinder` asks `completions` or walks with `resourceList`, and keeps each walk.
- **Event flow** - each change of the field starts one search and stops the one before it. A word waits 120 ms before it goes to `completions`.
- **State flow** - the explorer writes its selected row to `EXPLORER_SELECTED`. The palette reads it once, at the first `@`, and does not subscribe.
- **Layer responsibilities** - `palette-files.ts`: the scope, the walk and the rows · `CommandPalette.tsx`: when `@` starts · `Explorer.tsx`: the selected row.
- **Source-of-truth files** - [`code://src/shell/palette-files.ts`](../../../../src/shell/palette-files.ts)

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - the explorer's selected row is in the store](task-01-the-explorers-selected-row-is-in-the-store.md) | todo | - |
| [02 - at in the palette finds and opens a file](task-02-at-in-the-palette-finds-and-opens-a-file.md) | todo | 01 |
| [03 - the words and the docs say what at does](task-03-the-words-and-the-docs-say-what-at-does.md) | todo | 02 |

## Risks and tradeoffs

- A walk of a large folder asks the host for many listings. The limits keep it to tens of `resourceList` requests, and it is made once while the palette is open.
- `completions` goes to the host on a word, so each word costs a request. The wait of 120 ms leaves out the words a person types past.
- `ACTIVE_SESSION` stays on the last session after its tab loses the focus. So the explorer's row counts only when no session was focused at all.
- The palette must not get slower. The `@` code is a chunk of its own, and the command list runs no new code but one check of the first character.

## Resume state

- **Done so far:** nothing.
- **Next action:** [task-01-the-explorers-selected-row-is-in-the-store.md](task-01-the-explorers-selected-row-is-in-the-store.md).
- **Open questions:**
  1. Whether a session tab that loses the focus stops being the scope - proposed: no, as `followFocus` keeps the last session.
- **Watch out for:** the session's `Files` view also uses `HostFolders` with its own selected row. Only the explorer writes the store.

## Final verification checklist

- [ ] `@` lists the focused session's files, else the selected row's folder, else asks for a path.
- [ ] A picked file opens in a tab on the host that was searched.
- [ ] A folder in the list is walked into, and a typed path opens its file.
- [ ] The time to open the palette and to filter the commands is measured before and after.
- [ ] `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- [ ] `plans/index.md` updated.
