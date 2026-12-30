---
title: The explorer's selected row is in the store
status: done
depends: []
layer: "ahpw folders"
refs:
  - "[code://src/resources/folders/Explorer.tsx#L31-L88](../../../../src/resources/folders/Explorer.tsx#L31-L88) - the selected row, kept in React state today"
  - "[code://src/resources/sessions/Files.tsx](../../../../src/resources/sessions/Files.tsx) - a second user of `HostFolders`, which keeps its own selected row"
---

## Objective

The explorer keeps its selected row in the store, with the file or folder the row stands for.
The palette reads the row from the store, with no subscription.

## Files

- `CREATE: src/resources/folders/selected.ts` - `EXPLORER_SELECTED`, `ExplorerSelection`, and `selectedFolder`, the folder a row names.
- `UPDATE: src/resources/folders/Explorer.tsx:31-88` - the row goes to the store, and `onSelected` gives the row's URI and whether it is a folder.

## Steps

1. Create `selected.ts` with the store path and the type of a selected row.
2. Write `selectedFolder`, which gives a folder itself and the folder that holds a file.
3. Replace the `useState` of `FolderExplorer` with `useStore` on `EXPLORER_SELECTED`.
4. Give `onSelected` a second argument, the URI and the folder flag of the row.
5. Pass that argument where `HostFolders` selects a row: a click, a right-click, a revealed folder and a root.
6. Keep the `Files` view of a session on its own state.

## Validation

- `src/shell/palette-files.test.ts` holds `selectedFolder` for a file, a folder and a file at the root.
- `pnpm -s typecheck` passes.
- By hand: a click on a row in the explorer selects it as before.

## Resume

Built on 2026-12-30.
The store holds the row's key for the tree, and its URI and folder flag for the palette.
A row with no flag, such as a revealed folder, counts as a folder.
