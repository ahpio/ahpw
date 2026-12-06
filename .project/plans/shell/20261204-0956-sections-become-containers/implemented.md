---
title: The sections become containers - implemented
date: 2026-12-05
refs:
  - git://5d8c3d0 - the merge of PR 176, which ships it
  - npm://@softov/scena@^0.10.1 - the scena release with containers
  - "[code://src/shell/containers.ts](../../../../src/shell/containers.ts)"
  - "[code://src/shell/register-shell.tsx](../../../../src/shell/register-shell.tsx)"
  - "[code://src/shell/commands.ts](../../../../src/shell/commands.ts)"
---

Each section of the left sidebar is a container, a scena surface named by its section id, such as `ahp:sessions`.
The left sidebar draws the active section's container with its title strip, and a person moves views and activity items between containers by a drag.

## What was built

- [`code://src/shell/containers.ts`](../../../../src/shell/containers.ts) - `holdContainer` gives a container its layout state when the left sidebar shows it.
  `holderOf` finds the container that holds a section's views.
  `moveSidebarState` moves the old sidebar stack state to the Explorer's container once.
- [`code://src/shell/register-shell.tsx`](../../../../src/shell/register-shell.tsx) - the left sidebar's layout is `containers`, and the Explorer keeps its strip title.
- [`code://src/shell/commands.ts`](../../../../src/shell/commands.ts) - `sidebar.activate` shows the container that holds a section's views now.
- Each section's views mount on their container's surface, with `policy: { closable: false }` and no `when`.
- `src/i18n/en.json`, `es.json` and `pt.json` - scena's `layout` strings, "Reset location" among them.

## Verified

- `containers.test.ts` and `commands.test.ts` hold the cases. `pnpm typecheck` and `pnpm test` pass, 1297 tests, on scena 0.10.1 from npm.
- Softov checked the containers, their strips and the drags in a browser during 2026-12-04 and 2026-12-05.

## Departures from the plan

- None.
