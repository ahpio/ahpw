---
title: Each view has its places
domain: shell
status: built
priority: medium
created: 2026-12-05
revalidated: 2026-12-05
requires:
  - file:///github/scena/.project/plans/layout/20261205-0218-views-go-only-where-they-may/plan.md
changes: []
creates: []
refs:
  - "[code://src/shell/right-sidebar.ts#L181-L247](../../../../src/shell/right-sidebar.ts#L181-L247) - `mountRight`, the right sidebar's views"
  - "[code://src/resources/sessions/index.ts#L283-L315](../../../../src/resources/sessions/index.ts#L283-L315) - `ahp.openSession`, a session page on `main` or the right sidebar"
  - "[code://src/shell/panel/index.ts#L36-L62](../../../../src/shell/panel/index.ts#L36-L62) - the log and `openInPanel`"
  - "[code://src/resources/terminals/index.ts#L61-L67](../../../../src/resources/terminals/index.ts#L61-L67) - a terminal's tab"
  - "[code://src/shell/commands.ts](../../../../src/shell/commands.ts) - the hide commands"
---

## Goal

Every view and page of ahpw says which places it may go to, as Softov's table of 2026-12-05 sets.
The strip menus of the right sidebar and the panel hide their place.

## Answers

| What | Source | Task |
| --- | --- | --- |
| The lists (Sessions, the Explorer's panes, Automations, Agents, Computers, Bots, Usage, Policies, Plugins, Connectors, Users, Teams, Clients, Tunnels, a plugin's sections) go to the left sidebar, the right sidebar and the panel | Softov, 2026-12-05: chose "Proposed table" | 01 |
| A session's views (Session Info, Files, Tools, MCP servers, the session's plugins, Changes, Browser) go anywhere | Softov, 2026-12-05: chose "Proposed table" | 01 |
| A session, the New session page and a canvas go to `main` and the right sidebar | Softov, 2026-12-05: chose "Proposed table" | 01 |
| A terminal and the log go to the panel and `main` | Softov, 2026-12-05: chose "Proposed table" | 01 |
| Host settings go to `main`, the right sidebar and the panel | (defaulted: its own setting opens it in the panel, which the table left out) | 01 |
| `tab-group:context` holds "Hide right sidebar" on the right sidebar and "Hide panel" on the panel | Softov, 2026-12-05: "right sidebar is missing the context menu" | 02 |
| scena's "Move to" rows are in English, Spanish and Portuguese | (defaulted: ahpw translates scena's `layout` strings) | 02 |
| A right sidebar view carries its icon in its props, so its tab and an activity item show it | Softov, 2026-12-05: "It just does not have icon" | 01 |
| `ahp.view.<key>` shows a view a person moved where it is now, through `sidebar.activate` | Softov, 2026-12-05: "click on mcp servers on session. it does not show the left sidebar with it" | 01 |

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - Each view says its places](task-01-each-view-says-its-places.md) | done | - |
| [02 - The strips hide their place](task-02-the-strips-hide-their-place.md) | done | - |

## Resume state

- **Done so far:** both tasks, 2026-12-05, against the local scena. `AHPW_SCENA=/github/scena pnpm test` passes.
- **Next action:** none. Built and shipped in ahpw's PR 176, merged on 2026-12-05; [implemented.md](implemented.md) says what exists.
- **Open questions:** none.
- **Watch out for:** a tab window counts as `main` in scena.

## Final verification checklist

- [x] `AHPW_SCENA=/github/scena pnpm test` passes.
- [ ] Sessions cannot be dropped on `main`; Changes can.
- [ ] A right-click on the right sidebar's strip offers "Hide right sidebar".
