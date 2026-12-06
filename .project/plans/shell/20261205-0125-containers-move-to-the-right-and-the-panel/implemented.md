---
title: Containers move to the right sidebar and the panel - implemented
date: 2026-12-05
refs:
  - git://5d8c3d0 - the merge of PR 176, which ships it
  - "[code://src/shell/tabs.ts](../../../../src/shell/tabs.ts)"
  - "[code://src/shell/commands.ts](../../../../src/shell/commands.ts)"
---

A container moved to the right sidebar or the panel opens there again after a reload, once.
"Show sessions" focuses the sessions where their container is.

## What was built

- [`code://src/shell/tabs.ts`](../../../../src/shell/tabs.ts) - `kept` leaves out a `container:` tab, so scena's `hosted` alone reopens it.
- [`code://src/shell/commands.ts`](../../../../src/shell/commands.ts) - `sidebar.activate` reads scena's `hostOf`, shows that place, makes the container's tab active and focuses it.

## Verified

- `tabs.test.ts` and `commands.test.ts` hold the cases. `pnpm typecheck` and `pnpm test` pass, 1297 tests, on scena 0.10.1 from npm.
- Softov checked a container on the right sidebar after F5 in a browser on 2026-12-05.

## Departures from the plan

- `kept` also leaves out a `shortcut:` tab and a right sidebar view, as the later plans [`20261205-0913`](../20261205-0913-the-right-sidebar-views-are-containers/plan.md) and [`20261205-1033`](../20261205-1033-the-actions-rest-in-the-activity-bar/plan.md) need.
- `sidebar.activate` reads `hostOf` and `containerKey` from `@softov/scena/ui`, in place of a lookup of its own.
