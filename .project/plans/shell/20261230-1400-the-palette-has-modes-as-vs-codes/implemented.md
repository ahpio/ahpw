---
title: The palette has modes, as VS Code's - implemented
date: 2026-12-30
refs:
  - "[code://src/shell/CommandPalette.tsx](../../../../src/shell/CommandPalette.tsx)"
  - "[code://src/shell/palette-mode.ts](../../../../src/shell/palette-mode.ts)"
  - "[code://src/shell/palette-rows.ts](../../../../src/shell/palette-rows.ts)"
  - "[code://src/resources/files/recent-files.ts](../../../../src/resources/files/recent-files.ts)"
---

The first character of the palette's box picks what the palette lists, as in VS Code.
Ctrl+P opens the files, Ctrl+Shift+P opens the commands with `>`, and the title bar's **Search** opens the modes over the recent files.

## What was built

- [`code://src/shell/palette-mode.ts`](../../../../src/shell/palette-mode.ts) - the mode of the box, and the line at the end of a name.
- [`code://src/shell/palette-rows.ts`](../../../../src/shell/palette-rows.ts) - the rows of the start, `?`, `@`, `%`, `:` and the empty files mode.
- [`code://src/shell/palette-recent.ts`](../../../../src/shell/palette-recent.ts) - the recent files as rows, apart from the file search.
- [`code://src/resources/files/recent-files.ts`](../../../../src/resources/files/recent-files.ts) - 30 recent files for each host, in the browser; `ahp.openFile` records each.
- [`code://src/shell/palette-files.ts`](../../../../src/shell/palette-files.ts) - the search takes the box with no `@` and puts the recent files that match first. A file opens at the line after its name.
- [`code://src/shell/CommandPalette.tsx`](../../../../src/shell/CommandPalette.tsx) - `openPalette` takes the opening, and the root list shows the rows of its mode.
- `ahp.palette` opens the files, `workbench.showCommands` opens the commands, and the new `ahp.searchStart` opens the start; the title bar's **Search** runs it and shows Ctrl+P.
- `:42` moves the file of the active tab in main, as `activeContainerKey` names it when the palette opens.
- The words are in en, es and pt; `docs/use/PALETTE.md` and the changelog say what each mode does.

## Verified

- `palette-mode.test.ts`, `palette-rows.test.ts`, `recent-files.test.ts` and `palette-files.test.ts` hold 36 tests.
- `pnpm typecheck`, `pnpm test` (250 files, 1698 tests) and `pnpm build` pass.
- By hand on the dev host:
  - Ctrl+P showed nothing, then the file opened from a typed path with `:5`.
  - Ctrl+Shift+P showed `>` and the commands. Backspace showed the recent file.
  - `?`, `@x`, `%x` and `:3` showed their rows, and `:3` moved the cursor to line 3.
  - **Search** showed the five rows over the recent file.
- Medians of three runs, in ms, this branch against main:

| Action | Branch | Main |
| --- | --- | --- |
| Tab switch | 54-61 | 57-65 |
| Ctrl+Shift+P | 87-95 | 91-96 |
| Ctrl+P | 86-90 | 89-93 |
| The strip's menu | 55-60 | 55-57 |
