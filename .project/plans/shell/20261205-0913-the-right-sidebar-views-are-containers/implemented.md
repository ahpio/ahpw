---
title: The right sidebar's views are containers - implemented
date: 2026-12-05
refs:
  - git://5d8c3d0 - the merge of PR 176, which ships it
  - "[code://src/shell/right-sidebar.ts](../../../../src/shell/right-sidebar.ts)"
  - "[code://src/shell/commands.ts](../../../../src/shell/commands.ts)"
  - "[code://src/shell/tabs.ts](../../../../src/shell/tabs.ts)"
  - "[code://src/resources/agent-tools/tools.ts](../../../../src/resources/agent-tools/tools.ts)"
  - "[code://vite.config.ts](../../../../vite.config.ts)"
---

Session Info, Changes, Files, Tools, MCP servers, Plugins and the Browser are each a container whose default place is the right sidebar.
A person stacks, merges and moves them as the left sidebar's containers, and they stay where they were left after F5.
An agent reads the layout with the client tool `getLayout`.

## What was built

- [`code://src/shell/right-sidebar.ts`](../../../../src/shell/right-sidebar.ts) - `mountRight` declares each view on `view:<key>` with its icon and `policy: { places, defaultPlace: 'sidebar:right' }`; `showView` mounts a closed view again and shows it where it is.
- [`code://src/shell/commands.ts`](../../../../src/shell/commands.ts) - `sidebar.activate` reads scena's `hostOf` and `containerKey`, so a view hosted by its default place shows there.
- [`code://src/shell/tabs.ts`](../../../../src/shell/tabs.ts) - kept tabs leave out a right sidebar view on save and on load.
- The setting `ui.sessionViewsPlace` and its strings are gone, with the code that placed the views beside a session.
- [`code://src/resources/agent-tools/tools.ts`](../../../../src/resources/agent-tools/tools.ts) - `getLayout`, read-only, returns scena's layout state and the mounts open on each surface.
- [`code://vite.config.ts`](../../../../vite.config.ts) - `watchScena`, which makes the dev server watch the scena checkout that `AHPW_SCENA` names.

## Verified

- `right-sidebar.test.ts`, `settings.test.ts` and `agent-tools.test.ts` hold the cases. `pnpm typecheck` and `pnpm test` pass, 1297 tests, on scena 0.10.1 from npm.
- Softov checked the right sidebar's views, their merges and F5 in a browser on 2026-12-05. `getLayout` read the live layout that found the F5 fault.

## Departures from the plan

- `watchScena` was not planned. A scena file changed after the dev server started was served stale, which looked like an F5 fault.

## Left for later

- The panel's log and terminals as containers - see [deferred.md](deferred.md).
