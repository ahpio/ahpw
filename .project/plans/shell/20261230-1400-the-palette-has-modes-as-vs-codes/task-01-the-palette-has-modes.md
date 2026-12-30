---
title: The palette has modes
status: done
depends: []
layer: "ahpw shell"
refs:
  - "[code://src/shell/CommandPalette.tsx](../../../../src/shell/CommandPalette.tsx) - the box and its rows"
  - "[code://src/shell/palette-files.ts](../../../../src/shell/palette-files.ts) - the file search, with no `@`"
---

## Objective

The first character of the palette's box picks its mode: none for files, `>`, `?`, `@`, `%` and `:`.
Ctrl+P, Ctrl+Shift+P and the title bar's search box each open the palette in their own mode.

## Files

- `CREATE: src/shell/palette-mode.ts` - the modes, and the line a `:` names.
- `CREATE: src/shell/palette-rows.ts` - the rows of each mode but the commands: the start, `?`, `@`, `%` and `:`.
- `CREATE: src/shell/palette-rows.test.ts` - the rows of each mode, and what a click on each does.
- `CREATE: src/shell/palette-recent.ts` - the recent files as rows, apart from the file search so Ctrl+P does not load it.
- `CREATE: src/shell/palette-mode.test.ts` - the mode of each first character, and the line of `name:42`.
- `CREATE: src/resources/files/recent-files.ts` - the recent files, kept in the browser.
- `CREATE: src/resources/files/recent-files.test.ts` - the order, the limit and a file opened twice.
- `UPDATE: src/shell/CommandPalette.tsx` - the mode of the box, and the opening mode.
- `UPDATE: src/shell/palette-files.ts` - the search takes the box with no `@`, and a file row takes a line.
- `UPDATE: src/shell/palette-files.test.ts` - the same tests, with no `@`.
- `UPDATE: src/shell/commands.ts:99-112` - Ctrl+P opens the files, Ctrl+Shift+P the commands, and a command opens the start.
- `UPDATE: src/shell/dock/actions.ts:37` - the search box opens the start.
- `UPDATE: src/resources/files/index.ts` - `ahp.openFile` records a recent file.
- `UPDATE: src/i18n/en.json` - the modes, their rows and the box's words.
- `UPDATE: src/i18n/es.json` - the same keys.
- `UPDATE: src/i18n/pt.json` - the same keys.
- `UPDATE: docs/use/PALETTE.md` - the modes.
- `UPDATE: CHANGELOG.md` - the entry of #256 becomes the modes.

## Steps

1. Read the mode from the first character of the box, when the palette shows its root list.
2. List the commands for `>`, with the rest of the box as the search.
3. Show the file search for no prefix, and the recent files when the box is empty.
4. Show the start rows above the recent files when the search box opened the palette.
5. List each prefix for `?`, and write the prefix into the box on a click.
6. Show one row for `@` and one for `%`, each saying what the host does not offer.
7. Move the active file to the line `:42` names, and open `name:42` at its line.
8. Record each file `ahp.openFile` opens, 30 at most, newest first.
9. Bind Ctrl+P to the files, Ctrl+Shift+P to the commands, and the search box to the start.
10. Add the words to the three locales, the docs and the changelog.

## Validation

- `src/shell/palette-mode.test.ts` holds each mode and each form of `:`.
- `src/resources/files/recent-files.test.ts` holds the order, the limit and a repeat.
- `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- By hand: each opening, each prefix, and the time to open the palette against main.

## Resume
