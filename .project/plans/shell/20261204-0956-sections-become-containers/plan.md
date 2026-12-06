---
title: The sections become containers
domain: shell
status: built
priority: medium
created: 2026-12-04
revalidated: 2026-12-04
requires:
  - file:///github/scena/.project/plans/layout/20261204-0956-a-container-is-a-surface/plan.md
changes: []
creates: []
refs:
  - git://f47eaef - the commit of this repository the plan was checked at, with the menu changes of 2026-12-04 uncommitted on top
  - "[code://src/shell/register-shell.tsx#L94-L96](../../../../src/shell/register-shell.tsx#L94-L96) - `SECTION_SHELL`, the Explorer's strip title and icon"
  - "[code://src/shell/register-shell.tsx#L123-L132](../../../../src/shell/register-shell.tsx#L123-L132) - `applySidebarShell`, which sets the left sidebar's layout per section"
  - "[code://src/shell/register-shell.tsx#L140](../../../../src/shell/register-shell.tsx#L140) - a first visit shows the sessions"
  - "[code://src/shell/commands.ts#L67-L81](../../../../src/shell/commands.ts#L67-L81) - `sidebar.activate`, which sets the left sidebar's `section`"
  - "[code://src/shell/surfaces.ts#L12](../../../../src/shell/surfaces.ts#L12) - the left sidebar's defaults, which a saved layout merges over"
  - "[code://src/resources/folders/index.ts#L96-L112](../../../../src/resources/folders/index.ts#L96-L112) - the two Explorer views, joined by a `when`"
  - "[code://src/resources/sessions/index.ts#L319-L324](../../../../src/resources/sessions/index.ts#L319-L324) - the session list, one of the fifteen fixed views"
  - "[code://src/resources/commands/index.ts#L195-L230](../../../../src/resources/commands/index.ts#L195-L230) - a plugin's sections, mounted while its manifest is served"
  - "[code://src/shell/explorer/ExplorerList.tsx#L66-L70](../../../../src/shell/explorer/ExplorerList.tsx#L66-L70) - a view's title and buttons are declared on its component"
---

## Goal

Each section of the left sidebar becomes a container, a scena surface that holds its views.
The left sidebar draws the container of the active section, with its title strip, as VS Code does.
Nothing moves yet; the moves come with [`layout/20261204-0956-views-and-activity-items-move`](file:///github/scena/.project/plans/layout/20261204-0956-views-and-activity-items-move/plan.md).
This is the ahpw part of the brief [*Views and their containers move between the sidebars and the panel*](../../../briefs/views-move-between-the-sidebars-and-the-panel.md).

## Reconnaissance

The files read and the patterns to reuse are the `refs` in the frontmatter, each with its note.

### Searches performed

- `rg -n "surface: 'sidebar:left'" src` - fifteen fixed views in fourteen files, each with a `when` on `$/layout/surfaces/sidebar:left/section`; each plugin section adds one.
- `rg -n "sidebar.activate" src` - eighteen callers pass a section id, such as `SESSIONS_SECTION`.
- `rg -n "_SECTION = " src` - every section id is `ahp:<name>`; a plugin section is `sectionId(name)`.

### Runtime path

```
activity item (section: ahp:sessions) -> sidebar.activate -> sidebar:left section = ahp:sessions -> containers layout -> surface ahp:sessions -> SessionExplorer
```

### Gaps

- A view's section is fixed by its `when`, so scena cannot move it.
- `Not found: a way to find where a section's views went - searched homeOf, placed in src.`

## Answers

| What | Source | Task |
| --- | --- | --- |
| A container's surface is named by its section id, such as `ahp:sessions` | (defaulted: the activity items, `sidebar.activate` and a saved `section` keep working with no change of name) | 01 |
| Each view mounts on its section's surface, with no `when` | Softov, 2026-12-04: chose "Each container a surface" | 01 |
| The left sidebar's layout is `containers`, set in its defaults over any saved layout | (defaulted: a saved `stack` or `single` from before would draw the host's empty mounts) | 01 |
| Each container's layout is `stack`, and it takes no dropped tab or row | (defaulted: a container holds views, and `main` refuses them in turn) | 01 |
| The Explorer keeps its strip title, "Explorer"; every other container's strip shows its view's title | (defaulted: scena's strip falls back to the first view's title) | 01 |
| `sidebar.activate` shows the container that holds the section's views now, when the section's own container is empty | (defaulted: "Show sessions" still shows the sessions after a merge, as VS Code focuses a view where it lives) | 01 |
| A container gets its layout state when the left sidebar shows it, not where its view mounts | (defaulted: a section change is the one way a container shows, and it covers plugin sections and sections with no activity item) | 01 |
| "Hide left sidebar" shows in the menu of the container the left sidebar shows, as the menu names that container | (defaulted: a pane's menu names its own surface, which is now the container) | 01 |
| Each view mounts with `policy: { closable: false }`: it hides from its menu and never closes | Softov, 2026-12-04: "I closed session inside session and it now cannot be reoppend" | 01 |
| The saved stack state of the left sidebar, its hidden panes, sizes and order, moves once to the Explorer's container | (defaulted: only the Explorer stacked before, so the state is its) | 02 |
| `layout/resetLocation` is in English, Spanish and Portuguese | (defaulted: ahpw translates scena's `layout` strings) | 03 |
| `manage:nav` drags like every other activity item | Softov, 2026-12-04: "manage does not drag but I wanted it to drag also" | 03 |

## Proposed architecture

- **Data flow** - each view's mount names its container surface. scena's `placed` holds where a person moved it.
- **Event flow** - nothing new: an activity item still calls `sidebar.activate` with its section.
- **State flow** - `sidebar:left` keeps `section`. Each container keeps its own `stack` state in the saved layout.
- **Layer responsibilities** - scena: containers, the host layout, moves · ahpw: which containers exist, their views, the Explorer's title, `sidebar.activate`.
- **Source-of-truth files** - [`code://src/shell/register-shell.tsx`](../../../../src/shell/register-shell.tsx), [`code://src/shell/commands.ts`](../../../../src/shell/commands.ts)

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - Each section is a container](task-01-each-section-is-a-container.md) | done | - |
| [02 - The saved sidebar state moves](task-02-the-saved-sidebar-state-moves.md) | done | 01 |
| [03 - The moves fit ahpw](task-03-the-moves-fit-ahpw.md) | done | - |

## Risks and tradeoffs

- Every container gains the strip, so each section looks a little different from today's header. Softov chose this; the strip carries the same title and buttons.
- A plugin section that goes away leaves its views' moves in `placed`. They apply again if it comes back.
- Task 03 waits for the scena plan that adds "Reset location" and the rail drag.

## Resume state

- **Done so far:** tasks 01 and 02, 2026-12-04, against the local scena with `AHPW_SCENA`. `AHPW_SCENA=/github/scena pnpm test` passes. Plain `pnpm typecheck` and two tests fail on the installed scena 0.9.3, which has no `place` or `homeOf`.
- **Next action:** none. Built and shipped in ahpw's PR 176, merged on 2026-12-05; [implemented.md](implemented.md) says what exists.
- **Open questions:** none.
- **Watch out for:** the Explorer's `when` on `FOLDERS_SECTION` is in two mounts; both move to the `ahp:folders` surface.

## Final verification checklist

- [ ] `pnpm typecheck` and `pnpm test` pass, once `@softov/scena` is the release with containers.
- [ ] Each activity item opens its container, with its title and buttons on the strip.
- [ ] The Explorer keeps its hidden panes and divider sizes from before.
- [ ] A plugin section opens, and a section that goes away sends the sidebar to the sessions.
