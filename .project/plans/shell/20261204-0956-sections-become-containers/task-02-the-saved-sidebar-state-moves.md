---
title: The saved sidebar state moves
status: done
depends: [task-01-each-section-is-a-container.md]
layer: "shell"
refs:
  - "[code://src/shell/surfaces.ts](../../../../src/shell/surfaces.ts) - the left sidebar's defaults"
---

## Objective

A person's Explorer keeps its hidden panes, divider sizes and pane order from before the change.

## Files

- `UPDATE: src/shell/containers.ts` - `moveSidebarState`, which moves the old state once.
- `UPDATE: src/shell/register-shell.tsx` - calls it at start.
- `UPDATE: src/shell/containers.test.ts` - tests for the move.

## Steps

1. Write `moveSidebarState(scena)`, which reads `stack` and `split` from the `sidebar:left` state.
2. Copy them to the `ahp:folders` surface's state, when that surface has no `stack` of its own.
3. Remove `stack` and `split` from the `sidebar:left` state, so the move runs once.
4. Call it at start, after the saved layout has loaded.

## Validation

- In `src/shell/containers.test.ts`, the old state moves to the Explorer.
- A second run changes nothing.
- A saved Explorer state stays as it is.
- `pnpm typecheck` and `pnpm test` pass.

## Resume

Done 2026-12-04 against the local scena.
