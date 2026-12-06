---
title: Containers move to the right sidebar and the panel
domain: shell
status: built
priority: medium
created: 2026-12-05
revalidated: 2026-12-05
requires:
  - file:///github/scena/.project/plans/layout/20261205-0125-a-container-moves-to-the-right-or-panel/plan.md
changes: []
creates: []
refs:
  - git://23fa72a - the commit of this repository the plan was checked at, with the drag changes uncommitted on top
  - "[code://src/shell/tabs.ts#L12-L20](../../../../src/shell/tabs.ts#L12-L20) - `keptSurface` and `kept`, the tabs ahpw saves"
  - "[code://src/shell/commands.ts#L67-L82](../../../../src/shell/commands.ts#L67-L82) - `sidebar.activate`, which shows a section in the left sidebar"
  - "[code://src/shell/containers.ts](../../../../src/shell/containers.ts) - `holderOf`, the container that holds a section"
---

## Goal

ahpw lets scena move its containers to the right sidebar and the panel.
ahpw's own saved tabs leave a container's tab to scena, and "Show sessions" opens the sessions wherever their container is.
This is the ahpw part of the brief [*Views and their containers move between the sidebars and the panel*](../../../briefs/views-move-between-the-sidebars-and-the-panel.md).

## Reconnaissance

The files read and the patterns to reuse are the `refs` in the frontmatter, each with its note.

### Searches performed

- `rg -n "keptSurface|isView" src/shell/tabs.ts` - ahpw saves the tabs of `main`, the right sidebar and each window, and reopens them with `surfaces.open`.

### Runtime path

```
sidebar.activate(section) -> holderOf -> hostOf(container) -> focus container:<c> on its place, or show it in the left sidebar
```

### Gaps

- A container's tab on the right sidebar would be saved by `keepTabs` and opened twice, once by scena's `hosted`.

## Answers

| What | Source | Task |
| --- | --- | --- |
| `keepTabs` leaves out a tab whose key starts with `container:` | (defaulted: scena reopens it from `hosted`) | 01 |
| `sidebar.activate` focuses a container's tab where it is hosted, and shows that place | (defaulted: "Show sessions" shows the sessions where they are) | 01 |

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - A hosted container opens where it is](task-01-a-hosted-container-opens-where-it-is.md) | done | - |

## Risks and tradeoffs

- An activity item's click toggles the left sidebar; a container hosted elsewhere has no item, so no click reaches it there.

## Resume state

- **Done so far:** task 01, 2026-12-05, against the local scena. `AHPW_SCENA=/github/scena pnpm test` passes.
- **Next action:** none. Built and shipped in ahpw's PR 176, merged on 2026-12-05; [implemented.md](implemented.md) says what exists.
- **Open questions:** none.
- **Watch out for:** `holderOf` finds the container of a section's views; `hostOf` finds where that container shows.

## Final verification checklist

- [x] `pnpm test` passes with `AHPW_SCENA` on the scena of `requires`.
- [ ] Sessions on the right sidebar stays there after F5, opened once.
- [ ] Ctrl+Shift+P "Show sessions" focuses the Sessions tab on the right sidebar.
