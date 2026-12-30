---
title: At in the palette finds and opens a file
status: done
depends: ["task-01-the-explorers-selected-row-is-in-the-store.md"]
layer: "ahpw shell"
refs:
  - "[code://src/shell/CommandPalette.tsx#L114-L120](../../../../src/shell/CommandPalette.tsx#L114-L120) - the spec of the top list, which `@` replaces"
  - "[code://src/resources/sessions/folder-mentions.ts](../../../../src/resources/sessions/folder-mentions.ts) - `folderMentions`, reused to list one folder"
  - "[code://src/resources/sessions/Composer.tsx#L242-L262](../../../../src/resources/sessions/Composer.tsx#L242-L262) - the `completions` request this task sends the same way"
  - "[code://src/resources/files/index.ts#L111-L127](../../../../src/resources/files/index.ts#L111-L127) - `ahp.openFile`, which a picked file runs"
---

## Objective

A palette search that starts with `@` shows files and folders on the host in place of the commands.
A picked file opens in a tab, and a picked folder is walked into.

## Files

- `CREATE: src/shell/palette-files.ts` - `fileQuery`, `fileScope`, `walkFolders`, `matchWalked` and `fileFinder`, loaded with the first `@`.
- `CREATE: src/shell/palette-files.test.ts` - the query, the scope, the walk and its limits, the match, and the finder with a mocked host.
- `UPDATE: src/shell/CommandPalette.tsx:71-120` - the rows of `@` replace the spec while the top list's search starts with `@`.
- `UPDATE: src/resources/sessions/folder-mentions.ts` - `isAbsolute` is exported for the palette.

## Steps

1. Write `fileQuery`, which reads a text with a `/` as a path, and a word as a search.
2. Write `fileScope` from `ACTIVE_SESSION` and the session's summary, else from `EXPLORER_SELECTED`.
3. Write `walkFolders`, breadth first, 6 listings at a time, within `WALK_LIMITS`, without `SKIPPED_FOLDERS`.
4. Write `matchWalked`, which ranks the whole name, its start, the name, then the path.
5. Write `fileFinder`, which keeps each walk and stops asking `completions` after the host refuses it.
6. List a path with `folderMentions`, and put the file of the whole typed name first.
7. Load `palette-files.ts` with `import()` in the palette at the first `@`, and keep the finder while the palette is open.
8. Stop the search of the last key with an `AbortController`, and keep its rows until the next ones come.
9. Show a row that says the palette searches when the answer takes more than 300 ms.

## Validation

- `src/shell/palette-files.test.ts` holds each case of the objective, the limits of the walk and a search overtaken by a key.
- `pnpm -s test` passes.
- By hand, type `@`, a word, `@/home/` and a full path, with a session, a selected row, or neither.
- Measure the time to open the palette and to filter the commands, before and after.

## Resume

Built on 2026-12-30.
The palette reads the scope once, when the first `@` of an open palette loads the finder.
The rows of the last key stay for 300 ms at most, so a host that does not answer shows the searching row.
The session's `@` was not tried by hand, since a session that opens can be marked read on the host.
