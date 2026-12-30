---
title: The palette has modes, as VS Code's
domain: shell
status: done
priority: medium
created: 2026-12-30
revalidated: 2026-12-30
requires:
  - plans/shell/20261230-0233-at-in-the-palette-opens-a-file/plan.md
changes: []
creates: []
refs:
  - git://45ca9b9 - the commit of this repository this plan was checked at
  - "[code://src/shell/CommandPalette.tsx](../../../../src/shell/CommandPalette.tsx) - the palette, whose `@` searches files today"
  - "[code://src/shell/palette-files.ts](../../../../src/shell/palette-files.ts) - the file search, which becomes the palette's first mode"
  - "[code://src/shell/commands.ts#L99-L112](../../../../src/shell/commands.ts#L99-L112) - Ctrl+P and Ctrl+Shift+P, which both open the command list today"
  - "[code://src/shell/dock/actions.ts#L37](../../../../src/shell/dock/actions.ts#L37) - the search box of the title bar, which runs `workbench.showCommands`"
  - "[code://src/resources/files/index.ts](../../../../src/resources/files/index.ts) - `ahp.openFile`, which takes a line and records a recent file"
  - https://code.visualstudio.com/docs/getstarted/tips-and-tricks#_quick-open - VS Code's Quick Open, the model of the modes
---

## Goal

The palette opens in a mode, and its first character picks the mode, as VS Code's Quick Open.
Ctrl+P searches files, Ctrl+Shift+P lists commands, and a click on the title bar's search box shows the modes and the recent files.
`@` no longer searches files; it is kept for symbols.

## Reconnaissance

The files read and the patterns to reuse are the `refs` above, each with its note.

### Searches performed

- `rg "openPalette\(" src/` - ten callers open a list of their own; only the two shortcuts open the command list.
- `rg "workbench.showCommands" src/` - the title bar's search box and its menu run it.
- `rg "reveal\(" src/resources/editor/` - the editor moves to a new `line` prop, so a file opened again with a line goes there.

### Runtime path

```
Ctrl+P / Ctrl+Shift+P / search box -> openPalette with a mode -> the first character -> files, >, ?, @, %, : -> rows -> ahp.openFile or a command
```

### Gaps

- A mode for each first character: there is only `@`.
- A list of recent files: nothing records them.
- A search of the text inside files: the protocol has none, and ahpd's `completions` matches names only.

## Answers

| What | Source | Task |
| --- | --- | --- |
| Ctrl+P opens the files mode: empty the first time or with no recent file, else the recent files | Softov, 2026-12-30 | 01 |
| Ctrl+Shift+P opens the commands, with `>` typed; typing `>` in the files mode lists the commands | Softov, 2026-12-30 | 01 |
| A click on the title bar's search box shows Go to File, Show and Run Commands, Search for Text, New session and More, then the recent files | Softov, 2026-12-30 | 01 |
| `@` no longer searches files; it says that no symbols are offered, as VS Code says | Softov, 2026-12-30 | 01 |
| `:` goes to a line: `name:42` opens the file there, `:42` moves the active file | Softov, 2026-12-30 | 01 |
| `?` lists every first character and what it does | Softov, 2026-12-30 | 01 |
| `%` searches the text inside files in the next scope; it is pending work | Softov, 2026-12-30 | - |
| The Quick Chat row of VS Code is New session, which opens the normal new session box | Softov, 2026-12-30 | 01 |
| Until `%` exists, its row stays, and `%` says that text search is not offered yet | (defaulted: as `@` says it has no symbols) | 01 |
| The recent files are kept in the browser, as the tabs are, 30 at most, newest first | (defaulted: where the tabs are kept) | 01 |
| A word typed in the files mode shows the recent files that match it first | (defaulted: as VS Code) | 01 |
| The title bar's search box shows Ctrl+P and reads Search | (defaulted: it opens the files mode's start) | 01 |

## Proposed architecture

- **Data flow** - `ahp.openFile` records each file it opens; the files mode reads that list.
- **State flow** - the palette's mode is the first character of its box, so typing and deleting change the mode with no state of their own.
- **Layer responsibilities** - `palette-mode.ts`: the modes and their rows · `palette-files.ts`: the file search · `recent-files.ts`: the recent files · `CommandPalette.tsx`: the box.
- **Source-of-truth files** - [`code://src/shell/CommandPalette.tsx`](../../../../src/shell/CommandPalette.tsx)

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - the palette has modes](task-01-the-palette-has-modes.md) | done | - |

## Risks and tradeoffs

- Ctrl+P now opens the files mode. The file search loads with the first word typed, and the empty box shows the recent files without it.
- `@` for files shipped in #256 and was not released, so no person learned it.

## Resume state

- **Done so far:** task 01; see [implemented.md](implemented.md).
- **Next action:** none.
- **Open questions:** none.
- **Watch out for:** `%` waits on a text search the host offers; see [deferred.md](deferred.md).

## Final verification checklist

- [x] Ctrl+P shows the recent files, or nothing the first time.
- [x] Ctrl+Shift+P shows the commands with `>`, and deleting `>` goes back to the files.
- [x] The search box shows the five rows and the recent files.
- [x] `?`, `@`, `%` and `:` each do what the Answers say.
- [x] Opening the palette and a tab switch are not slower than on main.
- [x] `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- [x] `plans/index.md` updated.
