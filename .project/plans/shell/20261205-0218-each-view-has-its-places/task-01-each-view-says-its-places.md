---
title: Each view says its places
status: done
depends: []
layer: "shell, resources"
refs:
  - "[code://src/shell/right-sidebar.ts#L181-L247](../../../../src/shell/right-sidebar.ts#L181-L247) - `mountRight`"
---

## Objective

Each mount and each opened page of ahpw carries `policy.places` from the table in the plan's *Answers*.

## Files

- `CREATE: src/shell/places.ts` - `LIST_PLACES`, `ANYWHERE`, `PAGE_PLACES` and `PANEL_PLACES`.
- `UPDATE: src/resources/*/index.ts` - each list view adds `places: LIST_PLACES` to its policy.
- `UPDATE: src/shell/right-sidebar.ts:181-247` - each view mounts with `places: ANYWHERE`.
- `UPDATE: src/resources/sessions/index.ts:266-315` - a session and the New session page open with `PAGE_PLACES`.
- `UPDATE: src/resources/canvases/index.ts` - a canvas opens with `PAGE_PLACES`.
- `UPDATE: src/resources/host/place.ts` - host settings open with `PAGE_PLACES`.
- `UPDATE: src/shell/panel/index.ts:36-62` - the log opens with `PANEL_PLACES`.
- `UPDATE: src/resources/terminals/index.ts:61-67` - a terminal opens with `PANEL_PLACES`.
- `CREATE: src/shell/places.test.ts` - tests for the four lists.

## Steps

1. Write the four lists in `places.ts`, each with a comment that names its views.
2. Add `places: LIST_PLACES` to each list view's policy, beside `closable: false`.
3. Add `policy: { places: ANYWHERE }` to `mountRight`'s mount and to its `main` tab.
4. Add `policy: { places: PAGE_PLACES }` to each page's `surfaces.open`.
5. Add `policy: { places: PANEL_PLACES }` to the log's and each terminal's `surfaces.open`.

## Validation

- `src/shell/places.test.ts` checks each list against the table.
- `AHPW_SCENA=/github/scena pnpm test` passes.

## Resume
