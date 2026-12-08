---
title: The active session follows focus in any surface
status: done
depends: []
layer: "sessions"
refs:
  - "[code://src/resources/sessions/focus.ts#L20-L37](../../../../src/resources/sessions/focus.ts#L20-L37) - `followFocus` reads the layout's main surface"
  - "[code://src/resources/sessions/Page.tsx#L279-L296](../../../../src/resources/sessions/Page.tsx#L279-L296) - the pointer handler sets main's active key"
  - npm://@softov/scena@0.10.4 - `scena.events.on('scena:mount:focused')` and `surfaces.focus(key)`
---

## Objective

`ACTIVE_SESSION` follows the session last focused in any surface.
A session focused in the right sidebar becomes active.
A session focused in main becomes active again, and any other focused tab leaves it in place.

## Files

- `UPDATE: src/resources/sessions/focus.ts:20-37` - replace the layout subscription with a `scena:mount:focused` listener and a seed from main's active tab.
- `UPDATE: src/resources/sessions/Page.tsx:279-296` - focus the session's mount with `scena.surfaces.focus`, wherever the tab is.
- `UPDATE: src/resources/sessions/index.ts:302-310` - the comment no longer says the right sidebar open leaves the focus alone.
- `UPDATE: src/resources/sessions/focus.test.ts` - cases for a right sidebar focus, a main focus, a non-session tab and the seed.

## Steps

1. In `followFocus`, keep `sessionOfKey` and replace the layout callback with a `follow(key)` helper.
2. Subscribe with `scena.events.on('scena:mount:focused', ({ key }) => follow(key))`.
3. Seed once from `scena.layout.get().surfaces.main?.activeContainerKey`.
4. Write `ACTIVE_SESSION` only when the focused session differs from the stored one.
5. In `SessionPage`, replace the layout write with `scena.surfaces.focus(key)`.
6. Update the right sidebar comment in `ahp.openSession` to say the open focuses its tab.
7. Rewrite the `followFocus` case to emit `scena:mount:focused` for `sidebar:right`, `main` and a non-session key.

## Validation

- `focus.test.ts`: a right sidebar session becomes `ACTIVE_SESSION`.
- `focus.test.ts`: a main session switches it back, a non-session key leaves it, and the seed reads main.
- Each case fails against the old `followFocus`.
- `pnpm typecheck` and `pnpm test` pass.

## Resume

Done on 2026-12-08. `followFocus` listens to `scena:mount:focused` and seeds from main's active tab.
`SessionPage` focuses its mount with `scena.surfaces.focus`.
The three new `focus.test.ts` cases fail against the old layout subscription.
