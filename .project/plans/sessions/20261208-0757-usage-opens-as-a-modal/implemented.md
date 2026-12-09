---
title: Usage opens as a modal for its session - implemented
date: 2026-12-09
refs:
  - git://fff3f24 - the merge of PR 187, which ships it
  - "[code://src/resources/sessions/Usage.tsx](../../../../src/resources/sessions/Usage.tsx) - `UsageDialog` and `useUsageDialog`"
  - "[code://src/resources/sessions/Page.tsx](../../../../src/resources/sessions/Page.tsx) - the page's own usage and the session's name"
  - "[code://src/resources/sessions/Usage.dom.test.ts](../../../../src/resources/sessions/Usage.dom.test.ts) - the two cards' open path and the portaled modal"
  - "[code://docs/subjects/SESSIONS.md](../../../../docs/subjects/SESSIONS.md) - the buttons that open Usage, over the page and titled"
---

Usage opens from a session's context readout or its header's Usage item as a modal over the whole window. It does so in every layout, the Spatial layout included. The modal is titled with the session's name and shows that session's data, never another's. Its content and close behavior stay as before.

## What was built

- [`code://src/resources/sessions/Usage.tsx`](../../../../src/resources/sessions/Usage.tsx) - `UsageDialog` takes `name`, portals the `Modal` to `document.body`, and titles it `sessions/usage/titled`. `useUsageDialog` holds one card's open flag and its dialog.
- [`code://src/resources/sessions/Page.tsx`](../../../../src/resources/sessions/Page.tsx) - each page gives the hook its own usage and `sessionName`. The page's `usageOpen` state and `openUsage` are gone.
- [`code://src/i18n/en.json`](../../../../src/i18n/en.json), [`code://src/i18n/es.json`](../../../../src/i18n/es.json) and [`code://src/i18n/pt.json`](../../../../src/i18n/pt.json) - `sessions/usage/titled` as `Usage · {name}`, `Uso · {name}` and `Uso · {name}`.
- [`code://docs/subjects/SESSIONS.md`](../../../../docs/subjects/SESSIONS.md) and `CHANGELOG.md` say how the panel opens, its title and the Spatial fault it fixes.

## Verified

- `Usage.dom.test.ts` opens card B while card A is focused, and finds the overlay outside both cards.
- `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- PR #187 merged with its `check` CI passing on 2026-12-08.
- Accepted as built by Softov on 2026-12-09.

## Departures from the plan

- None.

## Left for later

- None.
