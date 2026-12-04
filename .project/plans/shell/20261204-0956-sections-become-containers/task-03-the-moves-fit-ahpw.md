---
title: The moves fit ahpw
status: todo
depends: []
layer: "shell, i18n"
refs:
  - "[code://src/i18n/en.json#L2775-L2780](../../../../src/i18n/en.json#L2775-L2780) - scena's `layout` strings in ahpw"
  - "[code://src/shell/register-shell.tsx#L324-L328](../../../../src/shell/register-shell.tsx#L324-L328) - the `manage:nav` mount"
---

## Objective

"Reset location", from the scena plan that moves views, shows in English, Spanish and Portuguese.
Manage does not drag, and stays last in the activity bar.

## Files

- `UPDATE: src/i18n/en.json:2775-2780` - `layout/resetLocation`.
- `UPDATE: src/i18n/es.json` - the same key in Spanish.
- `UPDATE: src/i18n/pt.json` - the same key in Portuguese.
- `UPDATE: src/shell/register-shell.tsx:324-328` - `manage:nav` gets `policy: { movable: false }`.

## Steps

1. Add `layout/resetLocation` as "Reset location" in English.
2. Add it as "Restablecer ubicación" in Spanish.
3. Add it as "Redefinir local" in Portuguese.
4. Give `manage:nav` the policy `{ movable: false }`.

## Validation

- `src/i18n/locales.test.ts` passes, with the three files holding the same keys.
- `pnpm test` passes.
- Check by hand: Manage does not drag, and no item drops after it.

## Resume

Waits for [`layout/20261204-0956-views-and-activity-items-move`](file:///github/scena/.project/plans/layout/20261204-0956-views-and-activity-items-move/plan.md).
