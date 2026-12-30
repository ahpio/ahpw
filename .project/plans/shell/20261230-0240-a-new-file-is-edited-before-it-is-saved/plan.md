---
title: A new file is edited before it is saved
domain: shell
status: active
priority: medium
created: 2026-12-30
revalidated: 2026-12-30
requires: []
changes: []
creates: []
refs:
  - git://026ca50 - the commit of this repository this plan was checked at
  - "[code://src/resources/files/index.ts#L104-L122](../../../../src/resources/files/index.ts#L104-L122) - `ahp.openFile`, which opens a saved file's tab"
  - "[code://src/resources/files/FilePage.tsx#L54](../../../../src/resources/files/FilePage.tsx#L54) - the close guard of an edited file, which asks Keep open or Close"
  - "[code://src/resources/files/SharedFilePage.tsx#L156](../../../../src/resources/files/SharedFilePage.tsx#L156) - the same guard on a shared file with manual save"
  - "[code://src/bridges/data.ts#L455-L457](../../../../src/bridges/data.ts#L455-L457) - `writeResource` with `createOnly`, which the first save uses"
  - "[code://src/resources/folders/pick.ts#L32](../../../../src/resources/folders/pick.ts#L32) - `askFolder`, the walk to a folder on the host"
  - "[code://src/resources/folders/ask.ts#L42](../../../../src/resources/folders/ask.ts#L42) - `askName`, the name box"
  - "[code://src/resources/folders/actions.ts#L70-L75](../../../../src/resources/folders/actions.ts#L70-L75) - the explorer's New file, which writes with `createOnly` the same way"
  - "[code://src/lib/storage-keys.ts](../../../../src/lib/storage-keys.ts) - `perHostKey`, the browser key of what one host has"
  - "[code://src/app.css#L54](../../../../src/app.css#L54) - `.tab-bar__strip`, the strip a double click opens a new file from"
  - npm://@softov/scena@^0.10.10 - `DefaultShell`'s `closeConfirm`, and a guard's `detail` carried on the ask
  - https://github.com/softov/scena/pull/60 - the scena change that lets ahpw draw its own close question
  - https://code.visualstudio.com/docs/editing/codebasics#_hot-exit - VS Code's hot exit, which keeps an unsaved file across a restart
---

## Goal

A person opens a new file with no name and no place on the host, as VS Code's Untitled.
A double click on the empty part of the main area's tab strip opens one, and so does New File in the palette.
The person types in it, and nothing is written on the host until the first save.
The first save asks for a folder and a name, writes the file, and the tab becomes that file.
The text survives a reload of the page, and closing the tab asks Save, Don't save or Keep open.
An edited file's tab asks the same three on close.

## Reconnaissance

The files read and the patterns to reuse are the `refs` above, each with its note.

### Searches performed

- `rg "useCloseGuard" src/` - `FilePage.tsx`, `SharedFilePage.tsx` and `New.tsx` guard a close.
- `rg "CloseConfirm|guardClose" ../scena/packages/scena/src` - the dialog and the queue of asked closes are scena's.
- `rg "tab-bar__strip" ../scena/packages/scena/src` - the strip is drawn by scena's `TabLayout`, inside the surface's `data-surface` element.
- `rg "askFolder\(" src/` - three callers, each starting at the host's default folder.
- `rg "createOnly" src/` - the explorer's New file and its uploads.

### Runtime path

```
dblclick on main's strip, or ahp.newFile -> UntitledPage tab -> text kept in localStorage per host
Mod-s or Save -> askFolder -> askName -> resourceWrite createOnly -> ahp.openFile in place of the tab
close -> useCloseGuard with { reason, detail: { save } } -> CloseQuestion -> ask: Save, Don't save, Keep open
```

### Gaps

- A tab whose file is not on the host: there is none.
- Save in the close question: scena's `CloseConfirm` has only Keep open and Close, and an app cannot draw its own.
- A handler for a double click on a tab strip: scena's strip has none, so ahpw listens on the document.

## Answers

| What | Source | Task |
| --- | --- | --- |
| A double click on the empty part of the tab strip opens an untitled tab, and so does New File in the palette | Softov, 2026-12-28 | 02 |
| Nothing is written on the host until the first save | Softov, 2026-12-28 | 02 |
| The first save asks for a folder on the host and a name, then writes with `createOnly`; later saves write in place | Softov, 2026-12-28 | 02 |
| The unsaved text survives a reload of the page, as VS Code's hot exit | Softov, 2026-12-28 | 02 |
| Closing an unsaved tab asks Save, Don't save or Keep open | Softov, 2026-12-28 | 01, 02 |
| An edited file's tab also gets Save, so both tabs ask the same way | Softov, 2026-12-28 | 01, 03 |
| Save in the close question is a scena change, in its own pull request, released only once Softov approves | Softov, 2026-12-28 | 01 |
| scena holds no business logic: it lets the app draw its own close question and carries the guard's data (option B) | Softov, 2026-12-30 | 01 |
| The text is kept in the browser's `localStorage`, per host, and removed on a save or on Don't save; a sign-out keeps it | Softov, 2026-12-30 | 02 |
| The first save walks with the folder picker, then asks the name in the name box | Softov, 2026-12-30 | 02 |
| Only the main area's tab strip opens a new file on a double click | Softov, 2026-12-30 | 02 |
| The new file belongs to the focused session's host, else the window's host | Softov, 2026-12-30 | 02 |
| The folder picker starts in the focused session's folder, else the host's default folder | Softov, 2026-12-30 | 02 |
| An untitled tab with no text closes without a question, as in VS Code | (defaulted: an empty tab loses nothing) | 02 |
| An untitled tab is named `Untitled-<n>`, with `n` one more than the highest kept | (defaulted: VS Code's names) | 02 |
| A save from the close question writes the file and does not open it; Save in the tab opens it in place of the tab | (defaulted: as VS Code) | 02 |
| A name the host already has is refused by `createOnly`, and the tab stays open with the error | (defaulted: a first save never writes over a file) | 02 |

## Proposed architecture

- **Data flow** - the tab's text goes to `localStorage` under `perHostKey('ahpw.untitled', host)`, a map from the tab's number to its text.
- **Event flow** - a `dblclick` listener on the document opens a tab when its target is the strip of the `main` surface.
- **State flow** - the scena mount `untitled:<host>:<n>` holds the host and the number; a reload restores the mount, and the page reads the text back.
- **Layer responsibilities** - scena: the queue of closes · `CloseQuestion`: the question · `untitled.ts`: the first save · `UntitledPage.tsx`: the editor · `index.ts`: the command and the listener.
- **Source-of-truth files** - [`code://src/resources/files/index.ts`](../../../../src/resources/files/index.ts)

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - ahpw draws its own close question](task-01-ahpw-draws-its-own-close-question.md) | doing | - |
| [02 - an untitled tab is edited before it is saved](task-02-an-untitled-tab-is-edited-before-it-is-saved.md) | done | 01 |
| [03 - an edited file saves from the close question](task-03-an-edited-file-saves-from-the-close-question.md) | done | 01 |

## Risks and tradeoffs

- The text sits in the browser's storage, unencrypted, and a person who uses the same browser profile can read it. Softov chose this on 2026-12-30.
- `localStorage` holds about 5 MB for an origin. A text over that is not kept across a reload, and the tab says so.
- The listener on the document runs on every double click. It reads one class and one attribute, so it costs nothing a person can see.
- The tab is closed from code after a save, so its guard does not ask. The text is removed once the file is written.

## Resume state

- **Done so far:** task 01 waits on scena's pull request 60; tasks 02 and 03 were built on 2026-12-30, see [implemented.md](implemented.md).
- **Next action:** move ahpw to the scena release that has `closeConfirm`, once Softov approves it, and close task 01.
- **Open questions:** none.
- **Watch out for:** ahpw's checks need the scena release with `closeConfirm`; until then they run with `AHPW_SCENA`.

## Final verification checklist

- [ ] A double click on the main strip's empty part opens `Untitled-1`, and a second opens `Untitled-2`.
- [ ] New File in the palette opens one.
- [ ] The text comes back after a reload.
- [ ] The first save asks for a folder and a name, writes the file, and the tab becomes the file.
- [ ] Closing an unsaved tab asks Save, Don't save or Keep open, and each does what it says.
- [ ] An edited file's tab asks the same three.
- [ ] A tab switch and a menu are not slower than on main.
- [ ] `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- [ ] `plans/index.md` updated.
