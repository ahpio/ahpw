---
title: At in the palette opens a file on the host - implemented
date: 2026-12-30
refs:
  - git://577f0d6 - the plan, before the build
  - "[code://src/shell/palette-files.ts](../../../../src/shell/palette-files.ts)"
  - "[code://src/shell/CommandPalette.tsx](../../../../src/shell/CommandPalette.tsx)"
  - "[code://src/resources/folders/selected.ts](../../../../src/resources/folders/selected.ts)"
---

A person types `@` in the command palette, and the palette lists files and folders on the host in place of the commands.
A picked file opens in a tab on the host that was searched, and a picked folder is walked into.
The search covers the focused session's folder, else the folder of the explorer's selected row, and asks for a path with neither.

## What was built

- [`code://src/shell/palette-files.ts`](../../../../src/shell/palette-files.ts) - the query, the scope, the walk, the match and the rows, in a chunk of 4 kB that loads with the first `@`.
- [`code://src/shell/CommandPalette.tsx`](../../../../src/shell/CommandPalette.tsx) - the rows of `@` replace the spec of the top list while its search starts with `@`.
- [`code://src/resources/folders/selected.ts`](../../../../src/resources/folders/selected.ts) - `EXPLORER_SELECTED`, the explorer's selected row in the store.
- [`code://src/resources/folders/Explorer.tsx`](../../../../src/resources/folders/Explorer.tsx) - the explorer writes its selected row to the store.
- [`code://src/resources/sessions/folder-mentions.ts`](../../../../src/resources/sessions/folder-mentions.ts) - `isAbsolute` is exported.
- The words of the box and the rows are in en, es and pt.
- `docs/use/PALETTE.md` has a Files section, `docs/subjects/FILES.md` has a line, and the changelog has an entry.

## Verified

- `src/shell/palette-files.test.ts` holds 15 tests: the query, the scope, `selectedFolder`, the walk and its limits, the match, and the finder with a mocked host.
- `pnpm typecheck`, `pnpm test` (245 files, 1662 tests) and `pnpm build` pass.
- By hand on a dev host, with a selected row: `@READ` listed `README.md` first, and `@pack` listed `packages/` and `package.json`.
- The walk of that folder made 22 `resourceList` requests once, and the next keys and the next search made none.
- With nothing in scope, `@` asked for a path, `@/home/` listed `/home`, and Enter on `@/etc/hostname` opened the file.
- A search that does not start with `@` did not load the chunk.
- Playwright, against the dev host, 40 opens and 240 keys a run, the median of each run.
  The time from Ctrl+P to the first row: 170 to 188 ms before, and 176 to 187 ms after.
  The time from a key to the last change of the palette's rows: 25 to 31 ms before, and 29 to 35 ms after.
  The ranges of the two overlap, and each run of either varied by 5 ms.

## Departures from the plan

- A row that says the palette searches shows when the rows of a key take more than 300 ms. Without it, a host that did not answer left the rows of the key before.

## Left for later

- The rows of `@` have no *Go back* row and no *Use this folder* row, as the composer's brief describes.
