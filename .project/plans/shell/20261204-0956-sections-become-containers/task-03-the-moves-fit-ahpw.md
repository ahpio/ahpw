---
title: The moves fit ahpw
status: done
depends: []
layer: "shell, i18n"
refs:
  - "[code://src/i18n/en.json#L2775-L2780](../../../../src/i18n/en.json#L2775-L2780) - scena's `layout` strings in ahpw"
  - "[code://src/shell/register-shell.tsx#L324-L328](../../../../src/shell/register-shell.tsx#L324-L328) - the `manage:nav` mount"
---

## Objective

"Reset location", from the scena plan that moves views, shows in English, Spanish and Portuguese.
Manage drags like every other activity item.

## Files

- `UPDATE: src/i18n/en.json:2775-2780` - `layout/resetLocation`.
- `UPDATE: src/i18n/es.json` - the same key in Spanish.
- `UPDATE: src/i18n/pt.json` - the same key in Portuguese.
- `UPDATE: src/shell/register-shell.tsx:324-328` - `manage:nav` keeps no `movable: false`, so it drags.

## Steps

1. Add `layout/resetLocation` as "Reset location" in English.
2. Add it as "Restablecer ubicación" in Spanish.
3. Add it as "Redefinir local" in Portuguese.
4. Leave `manage:nav` with no `movable: false`, so it drags.

## Validation

- `src/i18n/locales.test.ts` passes, with the three files holding the same keys.
- `pnpm test` passes.
- Check by hand: Manage drags, as Softov asked on 2026-12-04.

## Resume

Done 2026-12-04 against the local scena.
