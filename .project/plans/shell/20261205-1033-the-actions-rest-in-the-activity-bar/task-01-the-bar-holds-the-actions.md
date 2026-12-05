---
title: The bar holds the actions
status: done
depends: []
layer: "ahpw shell/dock"
refs:
  - "[code://src/shell/dock/actions.ts](../../../../src/shell/dock/actions.ts) - `DOCK_ACTIONS` and `laidOut`"
---

## Objective

The actions a person put in the activity bar are drawn there as shortcuts and leave the docks, with the menu rows that move them.

## Files

- `CREATE: src/shell/dock/bar.ts` - which actions are in the bar, the moves to and from it, and the shortcuts' mounts.
- `UPDATE: src/shell/dock/actions.ts` - `laidOut` leaves out the actions in the bar.
- `UPDATE: src/shell/dock/DockLayer.tsx` - the docks leave out the actions in the bar; the action's menu moves it there.
- `UPDATE: src/shell/dock/moves.ts` - `resetActions` takes the actions out of the bar.
- `UPDATE: src/shell/dock/index.ts` - registers the shortcuts and the activity bar's menu rows.
- `UPDATE: src/i18n/en.json` - the new rows.
- `UPDATE: src/i18n/es.json` - the new rows.
- `UPDATE: src/i18n/pt.json` - the new rows.
- `CREATE: src/shell/dock/bar.test.ts` - tests for the moves and the mounts.

## Steps

1. Keep the ids of the actions in the bar in the store and in `localStorage`.
2. Mount a shortcut on `activitybar` for each shown action in the bar.
3. Leave the actions in the bar out of the docks.
4. Add "Move to the activity bar" to the action's menu.
5. Add "Move <name> to a dock" to the activity bar's menu for each shortcut there.
6. Take the actions out of the bar in `resetActions`.

## Validation

- `AHPW_SCENA=/github/scena pnpm test` passes, with `bar.test.ts`.

## Resume

Done 2026-12-05.
