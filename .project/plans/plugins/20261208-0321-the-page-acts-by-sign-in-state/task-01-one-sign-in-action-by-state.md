---
title: One sign-in action by state
status: done
depends: []
layer: "bridges, resources operations, resources agents"
refs:
  - "[code://src/resources/agents/main-actions.ts](../../../../src/resources/agents/main-actions.ts) - `agentActions` and `menuOperations`"
  - "[code://src/resources/agents/Page.tsx#L88-L95](../../../../src/resources/agents/Page.tsx#L88-L95) - the page's main actions"
  - "[code://src/resources/agents/Explorer.tsx#L65-L70](../../../../src/resources/agents/Explorer.tsx#L65-L70) - the row's menu"
  - "[code://src/bridges/agents.ts](../../../../src/bridges/agents.ts) - `AgentRow`"
---

## Objective

The page shows Log in, "Open verification page" or neither, by the row's `signIn`. The row's menu holds "Sign in again" while the agent is in `verify` or `ready`. A row with no `signIn` draws what it draws today.

## Files

- `UPDATE: src/bridges/agents.ts` - `AgentRow.signIn` and the `SignInState` type.
- `UPDATE: src/resources/agents/main-actions.ts` - `agentActions` takes the state; `agentMenu` orders the menu; `agentMenuItems` names "Sign in again".
- `UPDATE: src/resources/agents/main-actions.test.ts` - each state's button set and menu.
- `UPDATE: src/resources/operations/Buttons.tsx` - `OperationButtons` takes how a button runs.
- `UPDATE: src/resources/agents/Page.tsx` - passes `signIn`, and runs the head's buttons through `runAgentOperation`.
- `UPDATE: src/resources/agents/Explorer.tsx` - the menu from `agentMenu`.
- `UPDATE: src/i18n/en.json` - `agents/signIn/again`.
- `UPDATE: src/i18n/es.json` - the same key.
- `UPDATE: src/i18n/pt.json` - the same key.

## Steps

1. Add `signIn?: 'required' | 'verify' | 'ready'` to `AgentRow`.
2. Make `agentActions` take the state and keep today's split when it is absent.
3. With a state, put `login` in `main` for `required`, `verify` for `verify`, and neither for `ready`.
4. With a state, keep `login` and `verify` out of `plain` and `danger`.
5. Return `login` as `again` for `verify` and `ready`.
6. Write `agentMenu` to order the menu as main, then `again`, then the rest, leaving out `loginCode`.
7. Let `OperationButtons` take a `run`, as `MainOperations` does.
8. On the page, pass the row's `signIn` and run the head's buttons through `runAgentOperation`.
9. In the agents list, title `again` "Sign in again" and put it first in the last group.
10. Keep "Sign in again" out of red.
11. Add `agents/signIn/again` to every locale.

## Validation

- `src/resources/agents/main-actions.test.ts`: `required` and absent give Log in, `verify` gives "Open verification page", `ready` gives neither.
- `src/resources/agents/main-actions.test.ts`: no state shows `login` or `verify` twice, and absent keeps today's split.
- `src/resources/agents/main-actions.test.ts`: the menu has "Sign in again" in `verify` and `ready`, and only when the row offers `login`.
- `pnpm typecheck` and `pnpm test` pass.

## Resume

Done 2026-12-08. The menu's items are built by `agentMenuItems` in `main-actions.ts`, not in `Explorer.tsx`, so the title and group of "Sign in again" are tested in node.
