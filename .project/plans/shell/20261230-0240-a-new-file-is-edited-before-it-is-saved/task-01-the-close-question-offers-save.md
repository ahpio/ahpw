---
title: The close question offers Save
status: doing
depends: []
layer: "scena"
refs:
  - https://github.com/softov/scena/pull/57 - the change
  - "[code://src/resources/files/FilePage.tsx#L54](../../../../src/resources/files/FilePage.tsx#L54) - the guard that gains a save"
---

## Objective

scena's close question asks Save, Don't save or Keep open when the guard can save.
A guard that gives only a reason asks Keep open or Close, as before.

## Files

- `UPDATE: packages/scena/src/sdk/mount-surface.ts` - `CloseGuardAnswer`, `CloseAsk.canSave` and `saveAndClose`, in scena.
- `UPDATE: packages/scena/src/core/graph/mount-surface.ts` - the queue keeps a save, and `saveAndClose` runs it, in scena.
- `UPDATE: packages/scena/src/react/hooks/useCloseGuard.ts` - the hook takes `{ save }`, in scena.
- `UPDATE: packages/scena/src/react/CloseConfirm.tsx` - the three buttons, in scena.
- `UPDATE: package.json` - the scena version that has the change, in ahpw.

## Steps

1. Add `CloseGuardAnswer` and `canSave` to scena's contract.
2. Hide the question while the save runs, so the save can ask a folder and a name.
3. Close the mount when the save answers true, and keep it open otherwise.
4. Draw Save, Don't save and Keep open when the asked close can save.
5. Ask Softov to approve the release, then move ahpw to that version.

## Validation

- `test/core/close-guard.test.ts` holds a kept save, a save that fails, a save that throws, and the queue that waits.
- `test/react/CloseConfirm.test.tsx` holds the three buttons and Don't save.
- `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build` pass in scena.

## Resume

The change is in scena's pull request 57; the release waits for Softov.
