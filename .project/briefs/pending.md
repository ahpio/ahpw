---
title: What is pending after the views and docks work
created: 2026-12-06
refs:
  - git://f264d17 - ahpw main when the list was made, on scena 0.10.3
---

# What is pending after the views and docks work

The list Softov asked for on 2026-12-06, when the session that built ahpw #176 to #178 and scena #38 to #42 closed.
Each row names the file that holds its detail.

## Features waiting for a start

| What | Where its detail is |
|---|---|
| A PDF opens in a viewer. It needs a check of the browser's own viewer in an `<iframe>` on each browser and phone, and a choice of pdf.js as the fallback. | [a-pdf-opens-in-a-viewer.md](a-pdf-opens-in-a-viewer.md) |
| Which bars show their labels by default. | [`deferred.md`](../plans/shell/20261205-0359-each-sidebar-bar-has-a-position/deferred.md) of the bar position plan |
| The panel's log and terminals as containers, so they move as the other views. | [`deferred.md`](../plans/shell/20261205-0913-the-right-sidebar-views-are-containers/deferred.md) of the right sidebar plan |
| An icon-only strip for the panel. | scena's `deferred.md` of `layout/20261205-0125-a-container-moves-to-the-right-or-panel` |
| Moves on a small screen or by touch, and one button that opens the activity items as a menu. | [views brief](views-move-between-the-sidebars-and-the-panel.md), *Open points* |
| "Move left sidebar right", which swaps the two sidebars. | [views brief](views-move-between-the-sidebars-and-the-panel.md), *The left sidebar's menu* |

## Follow-ups of the last changes

| What | Where its detail is |
|---|---|
| A docked activity item over the right sidebar's bar, Manage in a dock, and the counts on a phone. | [views brief](views-move-between-the-sidebars-and-the-panel.md), *Open points* |
| Toasts in a top corner sit a fixed 48 px down, not under the title bar as tall as it is. | [the toast idea](../ideas/toasts-in-a-top-corner-sit-under-the-title-bar.md) |

## Housekeeping

- About 20 briefs wait in this folder. Some may be covered by work already built and can be deleted, as the do-spec rules say.
- scena has three older plans still `active`: `forms/20261103-0949`, `layout/20261103-0700` and `ui/20261130-0321`.
- scena's checkout has uncommitted changes in `packages/scena/src/ui/forms/SchemaForm.tsx` and its test that this session did not make. They were left as they are.
