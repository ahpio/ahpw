---
title: Each right view is a container
status: done
depends: []
layer: "ahpw shell"
refs:
  - "[code://src/shell/right-sidebar.ts](../../../../src/shell/right-sidebar.ts) - `mountRight` and `showView`"
---

## Objective

`mountRight` declares each view in its own container, and the right sidebar shows that container.

## Files

- `UPDATE: src/shell/right-sidebar.ts` - the view's surface is `view:<key>`, with `defaultPlace: 'sidebar:right'`; `showView` shows the container.
- `UPDATE: src/shell/tabs.ts` - the kept tabs skip container tabs and views by their new surface.
- `UPDATE: src/shell/right-sidebar.test.ts` - tests for the declared container and for `showView`.

## Steps

1. Declare each view of `mountRight` on `view:<key>`, with `defaultPlace: 'sidebar:right'`.
2. Make `showView` run `sidebar.activate` with the view's container.
3. Keep the "Show" row and the palette command, with the container's place.
4. Make `tabs.ts` skip every view when it keeps tabs.

## Validation

- `AHPW_SCENA=/github/scena pnpm test` passes.
- The typecheck against the local scena shows no error under `src/`.

## Resume

Done 2026-12-05.
