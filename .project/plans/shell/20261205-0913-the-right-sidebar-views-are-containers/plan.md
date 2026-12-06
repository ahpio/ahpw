---
title: The right sidebar's views are containers
domain: shell
status: built
priority: medium
created: 2026-12-05
revalidated: 2026-12-05
requires:
  - file:///github/scena/.project/plans/layout/20261205-0913-the-right-sidebar-holds-containers/plan.md
changes: []
creates: []
refs:
  - git://81c57c8 - the commit of ahpw this plan was checked at
  - "[code://src/shell/right-sidebar.ts](../../../../src/shell/right-sidebar.ts) - `mountRight`, `showView` and the setting that places a session's views"
  - "[code://src/shell/ui-settings/settings.ts](../../../../src/shell/ui-settings/settings.ts) - `ui.sessionViewsPlace`"
  - "[code://src/shell/tabs.ts](../../../../src/shell/tabs.ts) - the kept tabs skip the right sidebar's views"
---

## Goal

Each view of the right sidebar is a container: Session Info, Changes, Files, Tools, MCP servers, Plugins and the Browser.
A person stacks, merges and moves them as the left sidebar's containers.
A session opened on the right stays a tab of its own, with a close.
This is the ahpw part of step 2 in the brief [*Views and their containers move between the sidebars and the panel*](../../../briefs/views-move-between-the-sidebars-and-the-panel.md).

## Answers

| What | Source | Task |
| --- | --- | --- |
| `mountRight` declares each view in its own container, `view:<key>`, whose default place is the right sidebar | (defaulted: scena's `policy.defaultPlace`) | 01 |
| A closed view comes back where its container is, from the "..." menu's "Show" row and from the palette | (defaulted: as today, in the container's place) | 01 |
| The setting `ui.sessionViewsPlace` is removed; a drag or "Move to" places a view, and the place is kept | Softov, 2026-12-05: chose "Remove it" | 02 |
| A person who chose `tab` gets the views in the right sidebar once; the kept value is ignored | (defaulted: the setting is gone) | 02 |
| An agent reads the layout with the client tool `getLayout`, read-only as `listCommands`, so it can help find a layout fault | Softov, 2026-12-05: "add a tool to share with the agent some current state of ui" | 03 |
| The panel's log and terminals are a later plan | (defaulted: step 2 is the right sidebar) | - |

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - Each right view is a container](task-01-each-right-view-is-a-container.md) | done | - |
| [02 - The session views place goes](task-02-the-session-views-place-goes.md) | done | 01 |
| [03 - An agent reads the layout](task-03-an-agent-reads-the-layout.md) | done | - |

## Resume state

- **Done so far:** both tasks, 2026-12-05, against the local scena. `AHPW_SCENA=/github/scena pnpm test` passes. `sidebar.activate` reads scena's `hostOf`, so a view hosted by its default place shows there. Kept tabs drop a view on load as well as on save.
- **Next action:** none. Built and shipped in ahpw's PR 176, merged on 2026-12-05; [implemented.md](implemented.md) says what exists.
- **Open questions:** none.
- **Watch out for:** test against the local scena, with `AHPW_SCENA=/github/scena pnpm test`. The dev server watches the scena checkout only since `vite.config.ts` adds it; before, a scena file changed after the start was served as it was.

## Final verification checklist

- [x] `AHPW_SCENA=/github/scena pnpm test` passes.
- [ ] Each view shows in the right sidebar's bar after a clean start.
- [ ] Two views stack on the right, and stay stacked after F5.
- [ ] A closed view comes back from the "..." menu and the palette.
