---
title: Footer items move as activity items do
created: 2026-12-28
refs:
  - "[code://src/resources/approvals/index.ts#L48-L54](../../src/resources/approvals/index.ts#L48-L54) - the approvals count, fixed at the right end of the status bar"
  - "[code://src/bridges/index.ts#L68-L72](../../src/bridges/index.ts#L68-L72) - the connection status, fixed at the left end"
  - "[code://src/shell/dock/nav.ts](../../src/shell/dock/nav.ts) - how an activity item moves out of the bar to a dock and back"
  - "npm://@softov/scena@^0.10.7 - its `bar` layout places a status bar item by its `slot` alone"
---

The status bar holds the connection status at the left and the approvals count at the right.
Each sits at the end its mount names, and a person cannot move it.
Softov asked on 2026-12-28 for the approvals count to be movable, as the activity items are.
An activity item moves by a drag to a dock and back, and the bar keeps its order and its docked items in the layout.
scena's status bar has no drag: its `bar` layout reads each item's `slot` and draws the item at that end.
A movable footer item needs scena to drag a status bar item, or ahpw to keep each item's end in the layout.
The same move could put a footer item in a dock, as a docked activity item opens its section.
