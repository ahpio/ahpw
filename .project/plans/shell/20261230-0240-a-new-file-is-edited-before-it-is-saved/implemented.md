---
title: A new file is edited before it is saved - implemented
date: 2026-12-30
refs:
  - git://feat/new-file-before-save
  - "[code://src/resources/files/untitled.ts](../../../../src/resources/files/untitled.ts)"
  - "[code://src/resources/files/untitled-save.ts](../../../../src/resources/files/untitled-save.ts)"
  - "[code://src/resources/files/UntitledPage.tsx](../../../../src/resources/files/UntitledPage.tsx)"
---

A person opens a new file from the main strip or the palette, and types in it before anything is on the host.
The text survives a reload, the first save asks a folder and a name, and the file's own tab takes its place.
A new file with text and an edited file both ask Save, Don't save or Keep open on close.

## What was built

- [`code://src/resources/files/untitled.ts`](../../../../src/resources/files/untitled.ts) - the kept texts per host, the names, the tab's key, the strip listener, and the text a closed tab loses.
- [`code://src/resources/files/untitled-save.ts`](../../../../src/resources/files/untitled-save.ts) - the first save: the folder picker, the name box and the write with `createOnly`.
- [`code://src/resources/files/UntitledPage.tsx`](../../../../src/resources/files/UntitledPage.tsx) - the editor of a new file, its Save and its close guard.
- [`code://src/resources/files/index.ts`](../../../../src/resources/files/index.ts) - the page, `ahp.newFile` in the palette's Files group, and the two listeners.
- [`code://src/resources/files/FilePage.tsx`](../../../../src/resources/files/FilePage.tsx) - the guard of an edited file passes its save.
- [`code://src/resources/files/document.ts`](../../../../src/resources/files/document.ts) - `saveAll`, which a shared file's guard waits on.
- [`code://src/shell/close/question.ts`](../../../../src/shell/close/question.ts) - ahpw's close question, asked in its own dialog.
- [`code://src/resources/folders/pick.ts`](../../../../src/resources/folders/pick.ts) - `askFolder` takes the name of its button.

## Verified

- `src/resources/files/untitled.dom.test.ts` holds 9 cases: the names, the kept texts, a late write, a moved tab, the strip, and the first save.
- `src/resources/files/document.test.ts` holds 2 new cases for `saveAll`.
- `pnpm typecheck` and `pnpm test` pass on scena's change, 246 files and 1662 tests.
- In a browser on the dev host, a double click on the strip opened Untitled-1, and its text came back after a reload.
- The close question showed Save, Don't save and Keep open, and Save hid the question under the folder picker.
- New File in the palette opened Untitled-2, which closed without a question while empty.
- Don't save closed Untitled-1 and removed its text from the browser.
- The write on the host was not run, since the dev host is only read in these checks.

## Departures from the plan

- The folder picker names its button, as Save here; the plan did not name the button.

## Left for later

- Nothing.
