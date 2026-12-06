---
title: The actions rest in the activity bar - implemented
date: 2026-12-05
refs:
  - git://5d8c3d0 - the merge of PR 176, which ships it
  - "[code://src/shell/dock/bar.ts](../../../../src/shell/dock/bar.ts)"
  - "[code://src/shell/dock/actions.ts](../../../../src/shell/dock/actions.ts)"
  - "[code://src/shell/dock/DockLayer.tsx](../../../../src/shell/dock/DockLayer.tsx)"
---

The dock's two actions, `+` and the command palette, rest in either sidebar's bar as shortcuts, and go back to a dock.
A shortcut runs its command on a click, drags along and between the bars, and becomes a dock where it is dropped outside them.

## What was built

- [`code://src/shell/dock/actions.ts`](../../../../src/shell/dock/actions.ts) - `barPlaces` and `setBarPlaces` keep each action's bar, its side and group, in `ahpw.dock.inBar`; `dockedActions` and `laidOut` leave a bar's actions out of the docks.
- [`code://src/shell/dock/bar.ts`](../../../../src/shell/dock/bar.ts) - `registerBarShortcuts` mounts a shortcut on the activity bar or the right sidebar's bar, with the menus' `dock.toDock.<id>` rows.
  `barSpot` and `markBarSpot` find and mark where a dock drag lands on a bar.
  `toBar` and `toDock` move an action.
- [`code://src/shell/dock/DockLayer.tsx`](../../../../src/shell/dock/DockLayer.tsx) - a dock drag over a bar lands its actions there, and the dock menu has two rows for it.
  It draws the snap preview of a shortcut dragged out of a bar.
- `moves.ts` - "Reset actions" brings the shortcuts back to their first dock.

## Verified

- `bar.test.ts` and `docks.test.ts` hold the cases. `pnpm typecheck` and `pnpm test` pass, 1297 tests, on scena 0.10.1 from npm.
- Softov checked the shortcuts in a browser on 2026-12-05: "the + can be drag on and out", and the snap preview after task 03.

## Departures from the plan

- A list kept by the first version of `ahpw.dock.inBar` reads as the activity bar, since task 03 changed it to a map of places.

## Left for later

- The activity items as shortcuts in the docks - see [deferred.md](deferred.md).
