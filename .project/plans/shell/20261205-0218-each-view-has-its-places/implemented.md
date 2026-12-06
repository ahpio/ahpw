---
title: Each view has its places - implemented
date: 2026-12-05
refs:
  - git://5d8c3d0 - the merge of PR 176, which ships it
  - "[code://src/shell/right-sidebar.ts](../../../../src/shell/right-sidebar.ts)"
  - "[code://src/shell/commands.ts](../../../../src/shell/commands.ts)"
---

Every view and page of ahpw lists the places it may go to, as Softov's table of 2026-12-05 sets.
The strip menus of the right sidebar and the panel offer to hide their place.

## What was built

- Each view and page mounts with `policy.places`.
  The lists go to the sidebars and the panel, and a session's views go anywhere.
  A session goes to `main` and the right sidebar; a terminal and the log go to the panel and `main`.
- [`code://src/shell/right-sidebar.ts`](../../../../src/shell/right-sidebar.ts) - a right sidebar view carries its icon in its props, and `ahp.view.<key>` shows a view where it is now.
- [`code://src/shell/commands.ts`](../../../../src/shell/commands.ts) - "Hide right sidebar" and "Hide panel" in `tab-group:context`.
- `src/i18n/en.json`, `es.json` and `pt.json` - scena's "Move to" rows.

## Verified

- `places.test.ts` and `right-sidebar.test.ts` hold the cases. `pnpm typecheck` and `pnpm test` pass, 1297 tests, on scena 0.10.1 from npm.
- Softov checked the places and the strip menus in a browser on 2026-12-05.

## Departures from the plan

- The right sidebar's views became containers of their own afterwards, in [`20261205-0913`](../20261205-0913-the-right-sidebar-views-are-containers/plan.md), so `ahp.view.<key>` now shows a view's container where it is hosted.
