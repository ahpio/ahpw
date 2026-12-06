---
title: Each sidebar's bar has a position and labels - implemented
date: 2026-12-05
refs:
  - git://5d8c3d0 - the merge of PR 176, which ships it
  - "[code://src/shell/bars.ts](../../../../src/shell/bars.ts)"
  - "[code://src/shell/ui-settings/settings.ts](../../../../src/shell/ui-settings/settings.ts)"
---

A person sets each sidebar's bar vertical, at the top or at the bottom, with labels or icons only.
Settings and the bar's own menu both set it.

## What was built

- [`code://src/shell/ui-settings/settings.ts`](../../../../src/shell/ui-settings/settings.ts) - `ui.leftBar`, `ui.leftBarLabels`, `ui.rightBar` and `ui.rightBarLabels` in the Layout section.
- [`code://src/shell/bars.ts`](../../../../src/shell/bars.ts) - `setBarPosition`, `barLabels`, `setBarLabels`, and the position and label rows in the activity bar's menu and the right sidebar's strip menu.
- The settings' strings are in English, Spanish and Portuguese.

## Verified

- `bars.test.ts` and `settings.test.ts` hold the cases. `pnpm typecheck` and `pnpm test` pass, 1297 tests, on scena 0.10.1 from npm.
- Softov checked both bars in each position in a browser on 2026-12-05: "1 its working".

## Departures from the plan

- None.

## Left for later

- Whether a bar shows labels by default - see [deferred.md](deferred.md).
