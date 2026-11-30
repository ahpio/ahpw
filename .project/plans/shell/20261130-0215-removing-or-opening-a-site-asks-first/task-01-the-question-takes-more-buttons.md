---
title: The question takes more buttons
status: done
depends: []
layer: "shell notify"
refs:
  - "[code://src/shell/notify/confirm.ts](../../../../src/shell/notify/confirm.ts) - the question's request and its answers"
  - "[code://src/shell/notify/ConfirmDialog.tsx](../../../../src/shell/notify/ConfirmDialog.tsx) - the modal that draws the request"
---

## Objective

`ask` shows a question with any list of buttons, and a URL that copies on a click, always in the modal.
It answers the id of the button, or `null` when the question closes.

## Files

- `UPDATE: src/shell/notify/confirm.ts` - add `ConfirmButton`, `buttons` and `link` on the request, and `ask`.
- `UPDATE: src/shell/notify/ConfirmDialog.tsx` - draw the request's buttons and its URL.
- `UPDATE: src/shell/notify/notify.test.ts` - cases for `ask`.
- `UPDATE: src/i18n/en.json` - the URL's copy hint.
- `UPDATE: src/i18n/es.json` - the same string in Spanish.
- `UPDATE: src/i18n/pt.json` - the same string in Portuguese.

## Steps

1. Add `ConfirmButton` with `id`, `label` and `tone` of `default`, `primary` or `danger` to `confirm.ts`.
2. Add `buttons` and `link` as optional fields of `ConfirmRequest`.
3. Let `settle` take a button id as well as `true`, `false` and `null`.
4. Add `ask`, which always sets the request on the store and answers a button id or `null`.
5. Draw `request.buttons` in `ConfirmDialog` if the request has them, else draw the two buttons of today.
6. Draw `request.link` in `ConfirmDialog` as a button that calls `copyText` and says it copied.

## Validation

- `notify.test.ts`: `ask` answers the id that `settle` gives, and `null` on a close.
- `notify.test.ts`: `ask` uses the modal also in the native style.
- `notify.test.ts`: `confirm` still answers `true` only on yes.
- Run `pnpm vitest run src/shell/notify`; every case passes.

## Resume

Done 2026-11-30. `ask` lives beside `choose`; the dialog draws its buttons and a URL that copies on a click.

