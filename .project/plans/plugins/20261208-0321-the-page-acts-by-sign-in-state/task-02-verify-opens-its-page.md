---
title: Open verification page opens its page
status: done
depends: [task-01-one-sign-in-action-by-state.md]
layer: "bridges, resources operations, resources agents, resources log"
refs:
  - "[code://src/resources/operations/run.ts#L55-L70](../../../../src/resources/operations/run.ts#L55-L70) - `runOperation`, which asks first"
  - "[code://src/bridges/operations.ts#L114-L127](../../../../src/bridges/operations.ts#L114-L127) - `askBefore`"
  - "[code://src/resources/agents/sign-in.ts#L48-L69](../../../../src/resources/agents/sign-in.ts#L48-L69) - `signInLink` and `openSignInPage`"
  - "[code://src/resources/log/wire.ts#L185](../../../../src/resources/log/wire.ts#L185) - `masked`"
  - "[code://src/shell/notify/say.ts](../../../../src/shell/notify/say.ts) - `done` and `warn`"
---

## Objective

"Open verification page" runs `verify` with no question of ahpw's own, and opens the `https:` link the host answers. A verified account and an answer with no page are said in words. The link is never kept, and the wire log hides its query.

## Files

- `UPDATE: src/bridges/operations.ts` - `READ_ONLY` by channel and `readsOnly`.
- `UPDATE: src/resources/operations/run.ts` - `runOperation` asks nothing before a read-only operation with no `confirmation`.
- `UPDATE: src/resources/operations/run.test.ts` - the read-only case, and a `confirmation` that still asks.
- `UPDATE: src/resources/agents/main-actions.ts` - `runAgentOperation` acts on `verify`'s answer through `actOnVerify`.
- `UPDATE: src/resources/agents/sign-in.ts` - `verifyAnswer` reads `{ verified, link }`.
- `UPDATE: src/resources/agents/main-actions.test.ts` - opened, verified, no link, a link that is not `https:`.
- `UPDATE: src/resources/log/wire.ts` - masks the query of a `link` or `x-ahpd.link`.
- `UPDATE: src/resources/log/log.test.ts` - the mask.
- `UPDATE: src/i18n/en.json` - verified and no page.
- `UPDATE: src/i18n/es.json` - the same keys.
- `UPDATE: src/i18n/pt.json` - the same keys.

## Steps

1. Write `READ_ONLY` in `bridges/operations.ts`, `{ 'x-ahpd-agents://': ['verify'] }`, and `readsOnly(channel, operation)`.
2. Make `runOperation` skip `askBefore` for a read-only operation without `confirmation`.
3. Write `verifyAnswer` to read `verified` and an `https:` `link` from an answer, through `signInLink`.
4. Make `runAgentOperation` open a `verify` answer's link with `openSignInPage`.
5. Say "verified" with `done` for `verified: true`, and "no page" with `warn` for no link.
6. Keep the link out of the store, React state and any text a person reads.
7. In `masked`, replace the query and fragment of a link under a `link` or `x-ahpd.link` key with `<redacted>`.
8. Add the words to every locale.

## Validation

- `src/resources/operations/run.test.ts`: `verify` invokes with no question, and a `verify` with a `confirmation` asks it.
- `src/resources/operations/run.test.ts`: another operation without `confirmation` still asks.
- `src/resources/agents/main-actions.test.ts`: an `https:` link opens through `openSite` with `noopener,noreferrer`.
- `src/resources/agents/main-actions.test.ts`: `http:`, `javascript:` and `data:` links open nothing and say there is no page.
- `src/resources/agents/main-actions.test.ts`: `verified: true` says so, and the store holds no link.
- `src/resources/log/log.test.ts`: a `verify` answer and a chat error keep their links' hosts and lose their queries.
- `pnpm typecheck` and `pnpm test` pass.

## Resume

Done 2026-12-08. `actOnVerify` in `main-actions.ts` acts on the answer. The wire log copies ahpd's `redactedLink`, which drops the fragment with the query, so the step says both. The mask runs on every frame, so the login link and a chat error's link lose their queries too.
