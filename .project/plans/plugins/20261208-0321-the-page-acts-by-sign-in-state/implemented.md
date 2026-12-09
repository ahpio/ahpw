---
title: An agent's page acts by its sign-in state - implemented
date: 2026-12-09
refs:
  - git://fb265cd - the merge of PR 184, which ships it
  - "[code://src/bridges/agents.ts](../../../../src/bridges/agents.ts) - `AgentRow.signIn` and `SignInState`"
  - "[code://src/resources/agents/main-actions.ts](../../../../src/resources/agents/main-actions.ts) - the split by state, Sign in again, and `actOnVerify`"
  - "[code://src/resources/agents/sign-in.ts](../../../../src/resources/agents/sign-in.ts) - `signInLink`, `openSignInPage` and `verifyAnswer`"
  - "[code://src/resources/operations/run.ts](../../../../src/resources/operations/run.ts) - the read-only operation's skipped question"
  - "[code://src/bridges/operations.ts](../../../../src/bridges/operations.ts) - `READ_ONLY` and `readsOnly`"
  - "[code://src/resources/sessions/TurnError.tsx](../../../../src/resources/sessions/TurnError.tsx) - the chat error's verification link"
  - "[code://src/resources/sessions/turn-error.ts](../../../../src/resources/sessions/turn-error.ts) - `verificationLinkOf`, the link an error offers"
  - "[code://src/resources/log/wire.ts](../../../../src/resources/log/wire.ts) - `redactedLink` and the frame mask"
---

An agent's page shows one sign-in action by the row's sign-in state. It shows Log in while the agent needs a sign-in. It shows Open verification page while its account waits on a verification, and neither once it is ready. Open verification page asks nothing first and opens the `https:` page the host answers. A chat that stops on a verification offers the same link. The page redraws its models, account, state and alerts after a login, with no reload.

## What was built

- [`code://src/bridges/agents.ts`](../../../../src/bridges/agents.ts) - `AgentRow.signIn?: 'required' | 'verify' | 'ready'` and the `SignInState` type.
- [`code://src/resources/agents/main-actions.ts`](../../../../src/resources/agents/main-actions.ts) - `agentActions` chooses the one sign-in action. `agentMenu` and `agentMenuItems` put Sign in again in the menu. `actOnVerify` opens or reports the answer.
- [`code://src/resources/agents/sign-in.ts`](../../../../src/resources/agents/sign-in.ts) - `verifyAnswer` reads `{ verified, link }` through `signInLink`, and `openSignInPage` opens only an `https:` link.
- [`code://src/resources/operations/run.ts`](../../../../src/resources/operations/run.ts) and [`code://src/bridges/operations.ts`](../../../../src/bridges/operations.ts) - `runOperation` skips `askBefore` for a `READ_ONLY` `verify` unless the host gives a `confirmation`.
- [`code://src/resources/sessions/TurnError.tsx`](../../../../src/resources/sessions/TurnError.tsx) and [`code://src/resources/sessions/turn-error.ts`](../../../../src/resources/sessions/turn-error.ts) - an `authRequired` error with an `https:` `x-ahpd.link` draws an Open verification page button.
- [`code://src/resources/log/wire.ts`](../../../../src/resources/log/wire.ts) - `redactedLink` drops the query and fragment under `link` and `x-ahpd.link`, in every frame.
- The i18n strings are in English, Spanish and Portuguese. `docs/subjects/AGENTS.md` and `CHANGELOG.md` say what the plan adds.

## Verified

- `main-actions.test.ts`, `Page.dom.test.ts`, `run.test.ts`, `log.test.ts` and `turn-error.test.ts` hold the cases.
- `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- PR #184 merged with its `check` CI passing on 2026-12-08.
- Accepted as built by Softov on 2026-12-09.

## Departures from the plan

- Menu items are built by `agentMenuItems` in `main-actions.ts`, not in `Explorer.tsx`, so the title and group of Sign in again are tested in node.
- `actOnVerify` acts on `verify`'s answer. The wire log copies ahpd's `redactedLink`, which drops the fragment with the query, and the mask runs on every frame.
- The redraw test found no stale value, so task 04 left `Page.tsx` as task 01 changed it.
- A Models 0 readout after a login was ahpd's gap, closed by ahpd #712.
- The bot chat draws its errors as text in `bots/chat/mark.ts` and offers no link.

## Left for later

- None.
