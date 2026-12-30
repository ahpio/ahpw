---
title: An untitled tab is edited before it is saved
status: done
depends: [task-01-ahpw-draws-its-own-close-question.md]
layer: "ahpw files"
refs:
  - "[code://src/resources/files/index.ts#L104-L122](../../../../src/resources/files/index.ts#L104-L122) - where the component and the command are registered"
  - "[code://src/resources/folders/actions.ts#L36-L44](../../../../src/resources/folders/actions.ts#L36-L44) - `addFolder`, the start of the folder picker to copy"
  - "[code://src/resources/files/FilePage.tsx](../../../../src/resources/files/FilePage.tsx) - the editor page whose head and editor are reused"
---

## Objective

A double click on the main strip's empty part, or New File in the palette, opens an untitled tab.
Its text is kept in the browser until the first save writes it on the host.

## Files

- `CREATE: src/resources/files/untitled.ts` - the kept texts, the next name, the tab's key and the first save.
- `CREATE: src/resources/files/untitled.test.ts` - the kept texts, the names, the strip test and the first save.
- `CREATE: src/resources/files/UntitledPage.tsx` - the editor of an untitled tab, its Save and its close guard.
- `UPDATE: src/resources/files/index.ts` - the component, `ahp.newFile` in the palette, and the double click listener.
- `UPDATE: src/i18n/en.json` - the command, the tab's name, the save questions and the close words.
- `UPDATE: src/i18n/es.json` - the same keys.
- `UPDATE: src/i18n/pt.json` - the same keys.
- `UPDATE: docs/subjects/FILES.md` - a new file and its first save.
- `UPDATE: CHANGELOG.md` - the entry under Unreleased.

## Steps

1. Keep each tab's text in `localStorage` under `perHostKey('ahpw.untitled', host)`, keyed by the tab's number.
2. Name a new tab `Untitled-<n>`, with `n` one more than the highest number kept for the host.
3. Open the tab in `main` with the mount key `untitled:<host>:<n>`, and keep an empty text at once.
4. Draw `CodeEditor` with the kept text, and keep each change after a short rest.
5. Guard the close with the text's reason and a save, and let an empty tab close at once.
6. Ask the folder with `askFolder`, from the focused session's folder or the host's default folder.
7. Ask the name with `askName`, and write the file with `createOnly`.
8. Open the saved file with `ahp.openFile`, then close the untitled tab from code.
9. Remove the kept text when the tab closes, and not when it moves.
10. Listen for `dblclick` on the document, and open a tab when the target is the strip of `main`.
11. Register `ahp.newFile` in the palette's Files group.
12. Add the words to the three locales, the docs and the changelog.

## Validation

- `src/resources/files/untitled.test.ts` holds the names, the kept texts per host, the strip test and a refused first save.
- `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- By hand: open, type, reload, save to a folder, and close an unsaved tab with each answer.

## Resume

Built on 2026-12-30.
The folder picker takes the name of its button, so the first save reads Save here, not Add.
The save itself lives in `untitled-save.ts`, which loads with the page, so the window's start does not load the explorer's actions for it.
