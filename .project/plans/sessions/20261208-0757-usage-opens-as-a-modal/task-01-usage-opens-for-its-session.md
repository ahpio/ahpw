---
title: Usage opens for its session
status: done
depends: []
layer: "sessions"
refs:
  - "[code://src/resources/sessions/Usage.tsx#L163-L174](../../../../../src/resources/sessions/Usage.tsx#L163-L174) - `UsageDialog`, which gets the session's name and is portaled"
  - "[code://src/resources/sessions/Page.tsx#L319-L320](../../../../../src/resources/sessions/Page.tsx#L319-L320) - the page's `usageOpen` flag, replaced by the hook"
  - "[code://src/resources/sessions/Page.tsx#L517](../../../../../src/resources/sessions/Page.tsx#L517) - `openUsage`, now read from the hook"
  - "[code://src/resources/sessions/Page.tsx#L619](../../../../../src/resources/sessions/Page.tsx#L619) - the dialog the page draws"
  - "[code://src/resources/sessions/Gallery.tsx#L60-L81](../../../../../src/resources/sessions/Gallery.tsx#L60-L81) - the portal pattern"
  - "[code://src/i18n/en.json#L2193](../../../../../src/i18n/en.json#L2193) - the Usage strings"
---

## Objective

A click on Usage opens that session's panel as a modal over the window, in every layout.
The modal is titled with the session's name.

## Files

- `CREATE: src/resources/sessions/Usage.dom.test.ts` - the two cards' open path and the portaled modal.
- `UPDATE: src/resources/sessions/Usage.tsx:163-174` - `UsageDialog` takes `name`, portals to the body and titles the modal from the catalog; add `useUsageDialog`.
- `UPDATE: src/resources/sessions/Page.tsx:319-320` - remove the page's `usageOpen` state.
- `UPDATE: src/resources/sessions/Page.tsx:517` - take `openUsage` from `useUsageDialog`.
- `UPDATE: src/resources/sessions/Page.tsx:619` - draw the hook's `dialog`.
- `UPDATE: src/i18n/en.json:2193` - add `sessions/usage/titled`.
- `UPDATE: src/i18n/es.json` - add `sessions/usage/titled` beside `title`.
- `UPDATE: src/i18n/pt.json` - add `sessions/usage/titled` beside `title`.

## Steps

1. Import `createPortal` from `react-dom` in `Usage.tsx`.
2. Take a `name` prop in `UsageDialog` and set the Modal title to `t('sessions/usage/titled', { name })`.
3. Return `createPortal(<Modal ...>...</Modal>, document.body)` from `UsageDialog`.
4. Add `useUsageDialog(usage, name)`: it keeps the open flag and returns `openUsage` and `dialog`.
5. Add `titled` to the three catalogs as `Usage · {name}`, `Uso · {name}` and `Uso · {name}`.
6. Replace the `usageOpen` state and `openUsage` in `Page.tsx` with the hook, passing the summary's title or the untitled word.
7. Draw the hook's `dialog` where the page drew `UsageDialog`.
8. Write `Usage.dom.test.ts` with two cards and a button each, both using the hook.
9. In the test, focus card A and click card B's button.
10. In the test, assert the overlay is a child of `document.body` and not of either card.

## Validation

- `pnpm typecheck` passes.
- `pnpm test` passes, including `Usage.dom.test.ts`.
- `pnpm build` passes.
- By hand in the Spatial layout: open two sessions and click Usage in the second.

## Resume

Done 2026-12-08. `UsageDialog` takes `name`, portals to `document.body` and titles the modal `sessions/usage/titled`. `useUsageDialog` holds one card's open flag and its dialog. `Page.tsx` gives it the page's own usage and `sessionName`. `Usage.dom.test.ts` passes with two cards: B opens while A is focused, and the overlay is fixed and outside both cards.
