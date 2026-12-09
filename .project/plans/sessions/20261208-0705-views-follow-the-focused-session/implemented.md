---
title: The session views follow the last focused session - implemented
date: 2026-12-09
refs:
  - git://5fc6fa8 - the merge of PR 186, which ships it
  - "[code://src/resources/sessions/focus.ts](../../../../src/resources/sessions/focus.ts) - `followFocus`, `sessionOfKey` and the seed from main"
  - "[code://src/resources/sessions/index.ts](../../../../src/resources/sessions/index.ts) - `ahp.openSession` focuses the tab it opens"
  - "[code://src/resources/sessions/Page.tsx](../../../../src/resources/sessions/Page.tsx) - the pointer handler that focuses a session's mount"
  - "[code://src/resources/sessions/focus.test.ts](../../../../src/resources/sessions/focus.test.ts) - the right sidebar, main, non-session and seed cases"
---

The session panels follow the session a person focused last, in the main area or in the right sidebar. A click on a session tab or inside its page makes its session active, wherever the tab is. Any other focused tab leaves the active session in place. On a reload before any focus, the session active in main is the active one.

## What was built

- [`code://src/resources/sessions/focus.ts`](../../../../src/resources/sessions/focus.ts) - `followFocus` listens to `scena:mount:focused`, writes `ACTIVE_SESSION` only when the session differs, and seeds from main's active tab.
- [`code://src/resources/sessions/Page.tsx`](../../../../src/resources/sessions/Page.tsx) - a pointer down anywhere in a session page focuses its mount with `scena.surfaces.focus(sessionKey(host, resource))`.
- [`code://src/resources/sessions/index.ts`](../../../../src/resources/sessions/index.ts) - `ahp.openSession` focuses the tab it opens, wherever it is, so the panels follow it.
- `docs/subjects/SESSIONS.md`, `docs/subjects/CHANGES.md`, `docs/use/WINDOW.md` and `CHANGELOG.md` say that the views follow the last focused session.

## Verified

- `focus.test.ts` holds the cases, and the three new ones fail against the old layout subscription.
- The `check` CI job on PR #186 passed, with the typecheck, the tests and the build.
- Accepted as built by Softov on 2026-12-09.

## Departures from the plan

- The plan closed `.project/problems/the-session-views-follow-only-the-main-session.md`, so the problem file was deleted.
- The session key's comment no longer names `main`, because a key names no surface.

## Left for later

- None.
