---
title: ahpw draws its own close question
status: doing
depends: []
layer: "scena and ahpw shell"
refs:
  - https://github.com/softov/scena/pull/60 - the scena change, option B
  - https://github.com/softov/scena/pull/58 - the revert of a first change that put saving into scena
  - "[code://src/shell/notify/confirm.ts](../../../../src/shell/notify/confirm.ts) - `ask`, ahpw's dialog with any buttons, which the question reuses"
  - "[code://src/App.tsx](../../../../src/App.tsx) - where `DefaultShell` is drawn"
---

## Objective

scena lets an app draw its own close question, and carries the guard's data to it untouched.
ahpw draws the question in its own dialog: Save, Don't save and Keep open when the page gives a save.

## Files

- `UPDATE: packages/scena/src/react/DefaultShell.tsx` - `closeConfirm` takes the app's question, or false, in scena.
- `UPDATE: packages/scena/src/sdk/mount-surface.ts` - a guard may answer `{ reason, detail }`, and the ask carries `detail`, in scena.
- `CREATE: src/shell/close/question.ts` - `CloseDetail`, the buttons, and the answer to one asked close.
- `CREATE: src/shell/close/CloseQuestion.tsx` - follows scena's queue and asks each close in ahpw's dialog.
- `CREATE: src/shell/close/question.test.ts` - the buttons, a kept save, a refused save and the other answers.
- `UPDATE: src/App.tsx` - `DefaultShell` draws `CloseQuestion`.
- `UPDATE: package.json` - the scena version that has the change.

## Steps

1. Add `closeConfirm` to `DefaultShell`, and `detail` to a guard's answer, in scena.
2. Ask each close scena hands out with `ask`, one at a time.
3. Run the page's save after the dialog goes, so the save can ask a folder and a name.
4. Answer `answerClose(true)` only when the save answers true.
5. Ask Softov to approve the scena release, then move ahpw to that version.

## Validation

- `src/shell/close/question.test.ts` holds the buttons, a kept save, a refused save, Don't save and Keep open.
- `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- By hand: close an unsaved tab, and see Save, Don't save and Keep open in ahpw's dialog.

## Resume

The scena change is pull request 60, which waits for Softov.
