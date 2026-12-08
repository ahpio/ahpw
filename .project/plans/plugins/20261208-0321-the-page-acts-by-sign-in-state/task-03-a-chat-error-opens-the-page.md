---
title: A chat error opens the verification page
status: done
depends: [task-02-verify-opens-its-page.md]
layer: "resources sessions"
refs:
  - "[code://src/resources/sessions/Parts.tsx#L257-L258](../../../../src/resources/sessions/Parts.tsx#L257-L258) - the error part"
  - "[code://src/resources/agents/sign-in.ts#L48-L69](../../../../src/resources/agents/sign-in.ts#L48-L69) - `signInLink` and `openSignInPage`"
---

## Objective

A turn that ends with `errorType: 'authRequired'` and an `https:` `_meta["x-ahpd.link"]` shows its message and an "Open verification page" link. Any other error shows as it does today.

## Files

- `CREATE: src/resources/sessions/TurnError.tsx` - the error part, with the link when it has one.
- `CREATE: src/resources/sessions/turn-error.ts` - `verificationLinkOf`, the link an error offers.
- `CREATE: src/resources/sessions/turn-error.test.ts` - the link rule and the markup.
- `UPDATE: src/resources/sessions/Parts.tsx:257-258` - draws `TurnError`.
- `UPDATE: src/i18n/en.json` - the link's label.
- `UPDATE: src/i18n/es.json` - the same key.
- `UPDATE: src/i18n/pt.json` - the same key.

## Steps

1. Write `verificationLinkOf` to answer the `https:` `x-ahpd.link` of an `authRequired` error, else nothing.
2. Write `TurnError` to draw the message, and a link button that calls `openSignInPage` when it has a link.
3. Draw `TurnError` from the `error` case of `Part`.
4. Add `sessions/error/openVerification` to every locale.

## Validation

- `src/resources/sessions/turn-error.test.ts`: an `authRequired` error with an `https:` link offers it.
- `src/resources/sessions/turn-error.test.ts`: another `errorType`, an `http:` link and no `_meta` offer none.
- `src/resources/sessions/turn-error.test.ts`: the markup holds the button and no `href` with the link.
- `pnpm typecheck` and `pnpm test` pass.

## Resume

Done 2026-12-08. The button sits inside the alert after the message, as a link button. The bot chat draws its errors as text in `bots/chat/mark.ts` and offers no link.
