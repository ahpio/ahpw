---
title: The actions rest in the activity bar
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
  - git://a43e82a - the commit of ahpw this plan was checked at
  - "[code://src/shell/dock/actions.ts](../../../../src/shell/dock/actions.ts) - `DOCK_ACTIONS`, `laidOut` and the action's settings"
  - "[code://src/shell/dock/DockLayer.tsx](../../../../src/shell/dock/DockLayer.tsx) - the dock's drag, its drop with `snapDock`, and the action's menu"
  - "[code://src/shell/dock/moves.ts](../../../../src/shell/dock/moves.ts) - `resetActions`"
  - "[code://src/shell/register-shell.tsx](../../../../src/shell/register-shell.tsx) - the activity bar's items, the pattern for a shortcut's mount"
---

## Goal

The dock's two actions, `+` and the command palette, can rest in the activity bar as shortcuts, and go back to a dock.
A shortcut is an activity item that runs its command on a click and holds no views.
It builds *Activity items and shortcuts share the bar and the docks*, in the brief [*Views and their containers move*](../../../briefs/views-move-between-the-sidebars-and-the-panel.md).

## Answers

| What | Source | Task |
| --- | --- | --- |
| `+` and the palette action can rest in the activity bar as shortcuts | Softov, 2026-12-04: "more like a shortcut" | 01 |
| A click on a shortcut runs the command its dock button runs | (defaulted: as the brief says) | 01 |
| A shortcut merges with nothing and opens nothing on rest | (defaulted: it holds no views, as the brief says) | 01 |
| A dock drag dropped over the activity bar puts its actions there, before or after the item under the pointer; a bot never goes there | (defaulted: as an activity item lands) | 02 |
| A shortcut dragged out of the activity bar becomes a dock where it is dropped, snapped to an edge or floating | Softov, 2026-12-05: chose "Where it is dropped" | 02 |
| The action's dock menu has "Move to the activity bar"; the activity bar's menu has "Move <name> to a dock" for each shortcut there | (defaulted: a drag and a menu row make the same move, as the brief says) | 01 |
| An action's hidden and locked settings hold in the activity bar too: a hidden one is not drawn, a locked one does not drag | (defaulted: one setting for the action, wherever it is) | 01 |
| "Reset actions" brings the shortcuts back to their first dock | (defaulted: it puts the actions back) | 01 |
| The right sidebar's bar takes shortcuts too, in the group it is dropped in; a shortcut moves between the two bars by a drag | Softov, 2026-12-05: "I could not drag it to the right activity bar" | 03 |
| A shortcut dragged out of a bar shows the edge it would rest on, as a dock drag does | Softov, 2026-12-05: "it does not show the bar that show when drag the floating" | 03 |
| The action's dock menu has "Move to the right sidebar's bar" too, and the right sidebar's strip menu sends a shortcut there to a dock | (defaulted: as the activity bar's rows) | 03 |
| A right sidebar shortcut is not kept as a tab; the dock's state draws it again | (defaulted: one place keeps it) | 03 |
| Which actions are in the activity bar is kept in the browser, as the docks are | (defaulted: as `ahpw.dock.*`) | 01 |

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - The bar holds the actions](task-01-the-bar-holds-the-actions.md) | done | - |
| [02 - Actions drag to and from the bar](task-02-actions-drag-to-and-from-the-bar.md) | done | 01 |
| [03 - The right bar takes shortcuts](task-03-the-right-bar-takes-shortcuts.md) | done | 02 |

## Resume state

- **Done so far:** the three tasks, 2026-12-05. `AHPW_SCENA=/github/scena pnpm test` passes. A dock drag over the bar marks where it lands, as the bar's own drops do.
- **Next action:** none. Built and shipped in ahpw's PR 176, merged on 2026-12-05; [implemented.md](implemented.md) says what exists.
- **Open questions:** none.
- **Watch out for:** the dock drags with pointer events, and the activity bar with the browser's drag and drop. Each reads the other by the pointer's place. A drag out of the bar cancelled with Escape also makes a dock where it ends. Its end looks like a drop that nothing took.

## Final verification checklist

- [x] `AHPW_SCENA=/github/scena pnpm test` passes.
- [ ] `+` dragged onto the activity bar lands between the items there, and a click starts a new session.
- [ ] The palette shortcut dragged out of the bar becomes a dock where it is dropped.
- [ ] Both menu rows move an action, and "Reset actions" brings it back.
