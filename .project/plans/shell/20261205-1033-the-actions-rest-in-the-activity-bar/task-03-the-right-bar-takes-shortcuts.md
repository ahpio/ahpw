---
title: The right bar takes shortcuts
status: done
depends:
  - task-02-actions-drag-to-and-from-the-bar.md
layer: "ahpw shell/dock, scena ui/layout"
refs:
  - "[code://src/shell/dock/bar.ts](../../../../src/shell/dock/bar.ts) - the bars' shortcuts, their drops and their drags"
---

## Objective

The right sidebar's bar holds shortcuts as the activity bar does, and a drag out of a bar shows where it would rest.

## Files

- `UPDATE: src/shell/dock/actions.ts` - each action in a bar keeps its side and, on the right, its group.
- `UPDATE: src/shell/dock/bar.ts` - both bars in `barSpot`, `markBarSpot` and `toBar`; the drag's preview; the strip menu's row.
- `UPDATE: src/shell/dock/DockLayer.tsx` - draws the preview of a shortcut's drag; the menu row for the right bar.
- `UPDATE: src/shell/tabs.ts` - a shortcut is not kept as a tab.
- `UPDATE: src/i18n/en.json` - the new row.
- `UPDATE: src/i18n/es.json` - the new row.
- `UPDATE: src/i18n/pt.json` - the new row.
- `UPDATE: src/shell/dock/bar.test.ts` - tests for the right bar and the preview.

## Steps

1. Keep the side and the group of each action in a bar.
2. Mount a right sidebar shortcut with a `command` in its props, which scena's bar runs.
3. Find and mark a drop spot in either bar.
4. Show the edge a shortcut's drag would rest on, through the store.

## Validation

- `AHPW_SCENA=/github/scena pnpm test` passes.

## Resume

Done 2026-12-05.
