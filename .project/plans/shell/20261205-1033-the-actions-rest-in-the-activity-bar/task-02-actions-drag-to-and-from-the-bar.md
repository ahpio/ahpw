---
title: Actions drag to and from the bar
status: done
depends:
  - task-01-the-bar-holds-the-actions.md
layer: "ahpw shell/dock"
refs:
  - "[code://src/shell/dock/DockLayer.tsx](../../../../src/shell/dock/DockLayer.tsx) - the dock drag's `up`"
  - "[code://src/shell/dock/docks.ts](../../../../src/shell/dock/docks.ts) - `snapDock`"
---

## Objective

A dock drag dropped over the activity bar puts its actions there.
A shortcut dragged out of the bar becomes a dock where it is dropped.

## Files

- `UPDATE: src/shell/dock/DockLayer.tsx` - a drop over the activity bar moves the held actions there, at the item under the pointer.
- `UPDATE: src/shell/dock/bar.ts` - the place in the bar under a point, and the drag end of a shortcut outside the bar.
- `UPDATE: src/shell/dock/bar.test.ts` - tests for both drops.

## Steps

1. Find the activity bar and the item under a point, with `elementFromPoint`.
2. Move the held actions to the bar on a dock drop there, when the drag holds no bot.
3. Listen for the end of a shortcut's drag, and make a dock at its point outside the bar.

## Validation

- `AHPW_SCENA=/github/scena pnpm test` passes.

## Resume

Done 2026-12-05.
