---
title: The setup state, the command and the empty window
status: done
depends: []
layer: "shell"
refs:
  - "[code://src/shell/register-shell.tsx#L235-L332](../../../../src/shell/register-shell.tsx#L235-L332) - the activity items whose keys the empty window hides"
  - "[code://src/shell/arrange.ts#L60-L98](../../../../src/shell/arrange.ts#L60-L98) - `resetActivityBar` and `resetInterface`, the pattern for writing the rail"
  - "[code://src/lib/storage-keys.ts#L10-L13](../../../../src/lib/storage-keys.ts#L10-L13) - `hostKey`, which the mark is kept under"
  - "[code://src/shell/embed/index.ts](../../../../src/shell/embed/index.ts) - `embedder` and `embedMode`, which say when the window is embedded"
  - "[code://src/shell/CommandPalette.tsx#L12](../../../../src/shell/CommandPalette.tsx#L12) - `PALETTE_SLOT`, the slot the command joins"
---

## Objective

ahpw knows whether this host's window was set up, can empty the window, and can put it back.
`ahp.setup` runs the wizard at any time. An embedded window never runs it.

## Files

- `CREATE: src/shell/setup/setup.ts` - the mark, the empty window, the full window, and `registerSetup`.
- `CREATE: src/shell/setup/setup.test.ts` - the mark and the two windows.
- `UPDATE: src/shell/register-shell.tsx` - register the setup beside the other shell parts.
- `UPDATE: src/i18n/en.json` - the `shell/setup` block: the command's title and its keywords.
- `UPDATE: src/i18n/es.json` - the same block in Spanish.
- `UPDATE: src/i18n/pt.json` - the same block in Portuguese.

## Steps

1. Add `SETUP_KEY = 'ahpd-web.setup.v1'` and read it through `hostKey`, as the layout does.
2. Add `wasSetUp()` and `markSetUp()`, each guarded against a browser that keeps nothing.
3. Add `emptyWindow(scena)`, which hides every activity item in `rail.hidden`, closes both sidebars and the panel, and leaves the main area.
4. Keep the Manage gear out of the hidden list, since it is not hideable.
5. Add `fullWindow(scena)`, which calls `resetActivityBar` and opens the sidebars, for a skip and for an error.
6. Add `registerSetup(scena)`, which opens the wizard page when `wasSetUp()` is false and the window is not embedded.
7. Register `ahp.setup` in the palette under `Interface`, which empties the window and opens the page again.
8. Call `registerSetup` at the end of `registerShell`, once every section has a mount.

## Validation

- `src/shell/setup/setup.test.ts`: the mark, false on a clean store and true after `markSetUp`.
- The same file: `emptyWindow` hides every item but the gear, and `fullWindow` puts them all back.
- `pnpm typecheck` and `pnpm test` pass.
- By hand: a clean browser opens on an empty window; `localStorage` holds the mark after a run.

## Resume
