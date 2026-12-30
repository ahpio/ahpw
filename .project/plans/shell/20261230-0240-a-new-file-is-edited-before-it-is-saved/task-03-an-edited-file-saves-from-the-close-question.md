---
title: An edited file saves from the close question
status: done
depends: [task-01-ahpw-draws-its-own-close-question.md]
layer: "ahpw files"
refs:
  - "[code://src/resources/files/FilePage.tsx#L54](../../../../src/resources/files/FilePage.tsx#L54) - the guard of a plain file"
  - "[code://src/resources/files/SharedFilePage.tsx#L156](../../../../src/resources/files/SharedFilePage.tsx#L156) - the guard of a shared file with manual save"
---

## Objective

An edited file's tab asks Save, Don't save or Keep open on close, as an untitled tab does.
Save writes the file, and the tab closes only when the write lands.

## Files

- `UPDATE: src/resources/files/FilePage.tsx:54` - the guard passes a save that answers whether the write landed.
- `UPDATE: src/resources/files/SharedFilePage.tsx:156` - the guard passes the manual save of the shared file.

## Steps

1. Make `save` in `PlainFilePage` answer a promise of whether the write landed.
2. Pass that save to `useCloseGuard`, with the editor's text now.
3. Pass the shared file's manual save to its guard, and answer whether the host took it.
4. Keep the tab open, with the page's error, when the host refuses the write.

## Validation

- `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- By hand: edit a file, close its tab, and pick Save, then Don't save, then Keep open.

## Resume

Built on 2026-12-30.
`SharedDocument.saveAll` answers once the host has every edit, and false when the host refuses one or the document closes.
