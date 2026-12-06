---
title: Toasts in a top corner sit under the title bar, as tall as it is
created: 2026-12-06
refs:
  - "[code://src/shell/notify/toaster.css#L16-L19](../../src/shell/notify/toaster.css#L16-L19) - a top corner places the toasts 48 px down, a fixed number"
  - "[code://src/shell/dock/DockLayer.tsx#L106-L127](../../src/shell/dock/DockLayer.tsx#L106-L127) - `useBarHeights`, which measures the title bar and the status bar for the docks"
---

Since ahpw PR #177, the toasts can stack in a top corner, and they sit a fixed 48 px from the top of the window.
A title bar of another height or an embedded ahpw with no title bar leaves them too low or too high.
A dock on the top edge can sit under them.
The toaster can measure the title bar as the dock layer does with `useBarHeights`, and keep clear of a dock on the same edge.
A bottom corner has the same fixed 40 px over the status bar.
