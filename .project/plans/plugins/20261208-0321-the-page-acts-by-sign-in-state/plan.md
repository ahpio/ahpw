---
title: An agent's page acts by its sign-in state
domain: plugins
status: active
priority: high
created: 2026-12-08
revalidated: 2026-12-08
requires:
  - plans/plugins/20261207-2327-an-agent-installs-and-signs-in/plan.md
refs:
  - git://c634fc8 - the commit of ahpw this plan was read at
  - git://8f6fcb8b9 - the commit of ahpd whose wire this plan reads, with the `signIn` field the matching ahpd change adds
  - file:///github/ahpd/.project/plans/acp/20261208-0015-a-login-refreshes-and-verification-links/deferred.md - the rows ahpd left to ahpw - the `verify` alert and operation, its answer, the chat error's link, the redraw
  - file:///github/ahpd/packages/sdk/src/agents/channel.ts - `offersOf` offers `verify` while the `verify` alert stands; `verifyOne` answers `{ verified, link?, row }`
  - "[code://src/resources/agents/main-actions.ts](../../../../src/resources/agents/main-actions.ts) - `agentActions` and `runAgentOperation`, where an agent's operations are split and run"
  - "[code://src/resources/agents/Page.tsx#L88-L95](../../../../src/resources/agents/Page.tsx#L88-L95) - the page's main actions: Install and Log in, on the standby notice or in the head"
  - "[code://src/resources/agents/Explorer.tsx#L65-L70](../../../../src/resources/agents/Explorer.tsx#L65-L70) - `agentItems`, the row's menu"
  - "[code://src/resources/operations/run.ts#L55-L70](../../../../src/resources/operations/run.ts#L55-L70) - `runOperation`, which asks before every operation with no form"
  - "[code://src/bridges/operations.ts#L114-L127](../../../../src/bridges/operations.ts#L114-L127) - `askBefore`, which draws the description as the question's note"
  - "[code://src/resources/operations/Buttons.tsx](../../../../src/resources/operations/Buttons.tsx) - `OperationButtons`, which runs every head button through `runOperation`"
  - "[code://src/resources/agents/sign-in.ts#L48-L69](../../../../src/resources/agents/sign-in.ts#L48-L69) - `signInLink` and `openSignInPage`: the `https:` rule and `openSite`, reused for the verification link"
  - "[code://src/resources/sessions/Parts.tsx#L257-L258](../../../../src/resources/sessions/Parts.tsx#L257-L258) - a turn's `error` part, drawn as its message alone"
  - "[code://src/resources/log/wire.ts#L185](../../../../src/resources/log/wire.ts#L185) - `masked`, the wire log's mask"
  - "[code://src/bridges/data.ts#L776-L779](../../../../src/bridges/data.ts#L776-L779) - a root action, such as `root/agentsChanged`, publishes the host's agents again"
  - "[code://src/resources/sessions/Explorer.test.ts](../../../../src/resources/sessions/Explorer.test.ts) - the jsdom pattern a page's redraw test copies"
---

## Goal

An agent's page shows one sign-in action at a time, chosen by the agent's sign-in state. Today the page shows "Log in" and "Open verification page" together, and "Open verification page" asks a question with the operation's description, then does nothing. After this plan, the page shows "Log in" while the agent needs a sign-in. It shows "Open verification page" while its account waits on a verification, and nothing once it is ready. The row's menu keeps "Sign in again" for a signed-in agent. "Open verification page" opens the page the host answers, and a chat that ends on a verification offers the same link. The page shows the models a login reads without a reload.

## Reconnaissance

The files read and the patterns to reuse are the `refs` in the frontmatter, each with its note. The facts were checked at ahpw `c634fc8` and ahpd `8f6fcb8b9`.

### Searches performed

- `rg "signIn" src/bridges/agents.ts` - `AgentRow` has no sign-in state.
- `rg "verify" src` - nothing; `verify` has no `confirmation`, so `agentActions` puts it in the head's plain buttons.
- `rg "askBefore" src` - `runOperation` asks before every operation without a form, with the description as the note.
- `rg "interface KindOperation" /github/ahpd/packages/sdk/src/types/kinds.ts` - an operation names no read-only flag; `confirmation` alone says it is destructive.
- `rg "case 'error'" src/resources/sessions/Parts.tsx` - a turn's error is drawn as its message; `_meta` is not read.
- `rg "channel === ROOT" src/bridges/data.ts` - a root action publishes `host.agents` again, which the page reads with `useStore`.
- `rg "menu" src/resources/agents/Page.tsx` - the agent page has no menu of its own.

### Runtime path

```
x-ahpd-agents row { signIn, operations } -> agentActions(operations, signIn) -> one main sign-in action
  -> Open verification page -> runOperation (no question) -> invokeOperation verify
  -> { verified, link?, row } -> openSignInPage(link) | "verified" | "no page" in words
chat/error { errorType: authRequired, _meta["x-ahpd.link"] } -> error part -> Open verification page link
root/agentsChanged -> publishHost -> ahpPaths(host).agents -> page redraws models and account
```

### Gaps

- The row's `signIn` is not read, so Log in and the verification show together.
- `verify` asks a question it does not need and drops its answer.
- A chat's `authRequired` error shows no link.
- No test pins that the page redraws from `root/agentsChanged` and the row.

## Answers

| What | Source | Task |
| --- | --- | --- |
| The page shows one main sign-in action by the row's `signIn`; a person signs in again from the row's menu | Softov, 2026-12-08: "One by state, re-login in menu" | 01 |
| Build the sign-in state and the verification together | Softov, 2026-12-08: "Build both now" | 01, 02, 03, 04 |
| A row may carry `signIn: 'required' \| 'verify' \| 'ready'`, absent before the first check; `login` is offered whenever the agent can sign in, `verify` only while `signIn` is `verify` | Softov, 2026-12-08, the wire of the matching ahpd change | 01 |
| Log in shows when `signIn` is `required` or absent; "Open verification page" when it is `verify`; none when it is `ready` | Softov, 2026-12-08 | 01 |
| When `signIn` is `verify` or `ready` and `login` is offered, the row's menu holds "Sign in again", which runs `login`; the page has no menu, so it holds none | Softov, 2026-12-08 | 01 |
| A host that sends no `signIn` keeps today's buttons and places | Softov, 2026-12-08: "With an older host that sends no `signIn`, keep today's behavior" | 01 |
| "Open verification page" runs `verify` with no question unless the host gives a `confirmation` | Softov, 2026-12-08 | 02 |
| An answer's `link` opens only when it is `https:`, through `openSignInPage`, and is kept nowhere; `{ verified: true }` says the account is verified; `{ verified: false }` with no link says so in words | Softov, 2026-12-08 | 02 |
| A chat error with `errorType: 'authRequired'` and an `https:` `_meta["x-ahpd.link"]` shows an "Open verification page" link under its message | Softov, 2026-12-08 | 03 |
| The page redraws its models, account, state and alerts from `root/agentsChanged` and from row changes | Softov, 2026-12-08 | 04 |
| An operation is read-only when ahpw lists it so by channel, and today the list is `verify` on `x-ahpd-agents://`; every other operation without `confirmation` still asks | (defaulted: the wire names no read-only flag, and "every action asks first" is Softov's own choice of 2026-11-19, `git://405ce40`) | 02 |
| With `signIn` set, `verify` and `login` show nowhere else on the page: not in the head, not in the danger zone | (defaulted: "exactly one main sign-in action") | 01 |
| The `verify` alert draws no button of its own; its text stays in the alert list | (defaulted: a second "Open verification page" on the same page breaks the one-action rule) | 01 |
| With no `signIn`, an offered `verify` stays a head button, and runs as task 02 says | (defaulted: today's place, with the click that works) | 01, 02 |
| In the menu, the main sign-in action leads beside Install, and "Sign in again" opens the last group, not in red | (defaulted: the last group holds what a person does less often; red says destructive) | 01 |
| A link that is not `https:` reads as no link: the page says there is no verification page to open | (defaulted: the same words as an answer with no link) | 02 |
| The wire log replaces the query and fragment of a link under a `link` or `x-ahpd.link` key, in any frame, as ahpd's `--wire` capture does | (defaulted: "never keeping it"; the login link is masked too) | 02 |
| "Open verification page" in a chat is a link button under the error's message, beside nothing else | (defaulted: the error part is an alert; a button inside it matches the sign-in panel) | 03 |

## Proposed architecture

- **Data flow** - the row's `signIn` and `operations` reach `agentActions` and `agentMenu`, which choose the main sign-in action and "Sign in again". `verify`'s answer goes from `runAgentOperation` to `openSignInPage` or to a notification, and nowhere else. A chat error's link goes from the part to `openSignInPage`.
- **Event flow** - a row change and `root/agentsChanged` write the store, and the page redraws from it.
- **State flow** - no new state. The link lives in the answer, or in the chat's own state, until it is opened.
- **Layer responsibilities** - the layers split the work this way:
  - bridges: `AgentRow.signIn`, the read-only list.
  - resources operations: `runOperation` skips the question of a read-only operation; `OperationButtons` takes how a button runs.
  - resources agents: the split by state, the menu, the verify answer, the redraw test.
  - resources sessions: the chat error's link.
  - resources log: the link's query masked.
- **Source-of-truth files** - [`code://src/resources/agents/main-actions.ts`](../../../../src/resources/agents/main-actions.ts) and [`code://src/bridges/operations.ts`](../../../../src/bridges/operations.ts).

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - one-sign-in-action-by-state](task-01-one-sign-in-action-by-state.md) | done | - |
| [02 - verify-opens-its-page](task-02-verify-opens-its-page.md) | done | 01 |
| [03 - a-chat-error-opens-the-page](task-03-a-chat-error-opens-the-page.md) | done | 02 |
| [04 - the-page-redraws-after-a-login](task-04-the-page-redraws-after-a-login.md) | done | 01 |
| [05 - the-docs-say-it](task-05-the-docs-say-it.md) | done | 01, 02, 03, 04 |

## Risks and tradeoffs

- On the page, a signed-in agent offers no Log in. A person signs in again from the row's menu in the agents list.
- A host that offers `verify` without `signIn`, such as ahpd `8f6fcb8b9`, still shows Log in and the verification together. Only `signIn` tells them apart.
- The read-only list is ahpw's own. A host operation that only reads still asks until the list names it.

## Resume state

- **Done so far:** tasks 01 to 05, 2026-12-08.
- **Next action:** Softov's review of the branch on a host with the matching ahpd change; then `implemented.md` and `status: built` by whoever closes the plan.
- **Open questions:** none.
- **Watch out for:** the verification link never goes in the store, React state, a log line or an error text.

## Final verification checklist

- [ ] `pnpm typecheck` passes.
- [ ] `pnpm test` passes.
- [ ] `pnpm build` passes.
- [ ] Each link rule has a test: `https:` only, never kept, never logged with its query.
- [ ] `scripts/lint-prose.mjs` passes on this plan's folder, or each finding is kept on purpose.
- [ ] Each state checked by hand on a host with the matching ahpd change.
