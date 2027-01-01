---
title: A large chat is shown without a restyle
created: 2027-01-01
refs:
  - git://67f142b - the commit of this repository the facts were checked at
  - git://69d9407 - the commit of scena checked
  - https://github.com/softov/scena/blob/69d9407/packages/scena/src/ui/layout/mount-style.ts - `mountStyle`: a hidden tab keeps its layout with `content-visibility: hidden`
  - "[code://src/resources/sessions/active.ts](../../src/resources/sessions/active.ts) - the side views follow the active session in a transition"
---

Switching to the tab of a large chat still costs about 60 ms in the production build.
The time is style recalculation when the hidden tab is shown, measured on 2026-12-29 in headless Chromium.
scena keeps a hidden tab with `content-visibility: hidden`, which keeps its layout but not its styles.
Keeping hidden tabs styled would make every page-wide style change restyle all of them, so that was not done.
React's `<Activity>` would defer a hidden tab's updates, but it tears down its effects, such as channel and terminal subscriptions.
A fix may be a lighter chat body, fewer selectors, or a long chat that draws only the turns near the view.
Softov asked on 2027-01-01 that it be recorded for later work.
