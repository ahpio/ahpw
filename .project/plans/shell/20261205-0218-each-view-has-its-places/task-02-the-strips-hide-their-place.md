---
title: The strips hide their place
status: done
depends: []
layer: "shell, i18n"
refs:
  - "[code://src/shell/commands.ts](../../../../src/shell/commands.ts) - the hide commands"
---

## Objective

A right-click on the right sidebar's strip offers "Hide right sidebar", and on the panel's strip "Hide panel".
scena's "Move to" rows read in the chosen language.

## Files

- `UPDATE: src/shell/commands.ts` - `sidebar.hideRight` and `panel.hideFromMenu` in `tab-group:context`.
- `UPDATE: src/i18n/en.json` - the two rows and scena's `layout/moveTo*` strings.
- `UPDATE: src/i18n/es.json` - the same in Spanish.
- `UPDATE: src/i18n/pt.json` - the same in Portuguese.
- `UPDATE: src/shell/commands.test.ts` - the rows show on their own strip only.

## Steps

1. Register `sidebar.hideRight` in `tab-group:context`, shown while the menu names `sidebar:right`.
2. Register `panel.hideFromMenu` in `tab-group:context`, shown while the menu names `panel:bottom`.
3. Add `shell/commands/hideRight`, `shell/commands/hidePanel` and `layout/moveToLeft`, `moveToRight`, `moveToPanel` in the three languages.

## Validation

- `src/shell/commands.test.ts` shows each row on its own strip, and not on `main`.
- `AHPW_SCENA=/github/scena pnpm test` passes.

## Resume
