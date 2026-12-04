---
title: Each pane adds its own rows to its menu
created: 2026-12-04
refs:
  - "[code://src/resources/folders/index.ts#L96-L112](../../src/resources/folders/index.ts#L96-L112) - the Open Editors and Folders panes"
  - file:///github/scena/.project/plans/layout/20261118-0318-panes-and-the-rail-have-menus/plan.md - the scena plan that opens the `pane:context` slot, with `$/pane/key` in its context
---

scena's pane menu ends with the `pane:context` slot, and its context names the pane in `$/pane/key`.
So ahpw can give each pane rows of its own, as VS Code does.
Open Editors could offer "Close all" now, and "Save all" once files can be saved.
Folders could offer more rows later, and a "Collapse all" button beside its refresh button.
Softov named these on 2026-12-04, while checking the scena menus in ahpw.
The menus for the sidebar itself are in [`shell/20261118-0318-the-sidebar-and-rail-menus-hold-layout`](../plans/shell/20261118-0318-the-sidebar-and-rail-menus-hold-layout/plan.md).
