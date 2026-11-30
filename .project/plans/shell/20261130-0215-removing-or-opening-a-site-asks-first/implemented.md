---
title: Removing an entry or opening a site asks first - implemented
date: 2026-11-30
refs:
  - git://01af4f1
  - "[code://src/shell/sites/open.ts](../../../../src/shell/sites/open.ts)"
  - "[code://src/shell/sites/guard.ts](../../../../src/shell/sites/guard.ts)"
---

ahpw asks before it opens a site outside the page, unless the person trusted that site.
It also asks before it removes a session's pull request, artifact or reference.
The link question shows the URL, which copies on a click, and offers No, Copy, Trust site and Open.
Settings > Interface lists the trusted sites, each with Forget.

## What was built

- [`code://src/shell/notify/confirm.ts`](../../../../src/shell/notify/confirm.ts) - `ask`, a question with any buttons and a URL, always in the modal.
- [`code://src/shell/notify/ConfirmDialog.tsx`](../../../../src/shell/notify/ConfirmDialog.tsx) - draws the buttons of `ask` and the URL that copies on a click.
- [`code://src/shell/sites/trusted.ts`](../../../../src/shell/sites/trusted.ts) - the trusted sites, in the store and in `localStorage`.
- [`code://src/shell/sites/open.ts`](../../../../src/shell/sites/open.ts) - `openSite`, which asks and opens.
- [`code://src/shell/sites/guard.ts`](../../../../src/shell/sites/guard.ts) - the document listener for every outside `<a>`.
- [`code://src/resources/sessions/Composer.tsx`](../../../../src/resources/sessions/Composer.tsx) - Remove asks with `confirm` first.
- [`code://src/resources/host/Trusted.tsx`](../../../../src/resources/host/Trusted.tsx) - `TrustedSites`, drawn on the Interface tab.

## Verified

- `pnpm vitest run`: 198 files and 1223 tests pass before task 04, with 19 new cases in `sites.dom.test.ts` and 4 in `notify.test.ts`.
- `pnpm tsc -b` passes.
- In the dev server with headless Chromium, a click on an outside link asked with the URL and the four buttons, and opened no tab.
- Trust site opened the tab and kept `https://example.com`; the next click opened at once with no question.
- Settings > Interface listed the site; Forget asked, and its answer emptied the list.

## Departures from the plan

- Task 02's test file is `sites.dom.test.ts`, since the listener needs a document.

## Left for later

- Remove asking first is checked by its test and the typecheck only. The dev daemon refused the browser's token, so no session was open in the run.
