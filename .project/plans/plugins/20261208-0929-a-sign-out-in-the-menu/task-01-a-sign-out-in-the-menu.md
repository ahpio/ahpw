---
title: A Sign out in the menu
status: done
depends: []
layer: "resources agents, i18n"
refs:
  - "[code://src/resources/agents/main-actions.ts](../../../../src/resources/agents/main-actions.ts) - `agentActions`, `agentMenu` and `agentMenuItems`, where the split and the menu are built"
  - "[code://src/resources/agents/Explorer.tsx#L111-L137](../../../../src/resources/agents/Explorer.tsx#L111-L137) - the row's menu, already filtered by `runnableBy`"
  - "[code://src/bridges/operations.ts#L103-L147](../../../../src/bridges/operations.ts#L103-L147) - `invokeOperation`, `askBefore` and `sayRefused`"
  - "[code://src/resources/agents/main-actions.test.ts](../../../../src/resources/agents/main-actions.test.ts) - the test of the split and the menu"
  - "[code://src/i18n/en.json](../../../../src/i18n/en.json) - the `agents/signIn` messages"
---

## Objective

The agents list row's menu offers **Sign out** when the row offers `logout` and the person may run it. It sits after **Sign in again** in the last group, out of red. It asks the host's confirmation first and sends the `logout` invoke. A refusal shows the host's words. The agent page never draws `logout` as a main action or in its danger zone.

## Files

- `UPDATE: src/resources/agents/main-actions.ts` - `LOGOUT_ACTION`, `AgentMenu.signOut`, the exclusion from the page's actions, and the menu's order and title.
- `UPDATE: src/resources/agents/main-actions.test.ts` - the offer, the grant, the confirmation, the invoke, the refusal and the page placement.
- `UPDATE: src/i18n/en.json` - `agents/signIn/signOut`.
- `UPDATE: src/i18n/es.json` - the same key.
- `UPDATE: src/i18n/pt.json` - the same key.

## Steps

1. Add `LOGOUT_ACTION = 'logout'` to `main-actions.ts`.
2. Keep `logout` out of `main`, `plain` and `danger` in `agentActions`.
3. Add `signOut?: Operation` to `AgentMenu`, found among the offered operations.
4. Put `signOut` after `again` among the leading menu operations in `agentMenuItems`.
5. Title the item with `translate('agents/signIn/signOut')` and put it in the last group.
6. Add `agents/signIn/signOut` with "Sign out" to English, Spanish and Portuguese.
7. Add a test that the item appears only with `logout` offered and its grant held.
8. Add a test that picking the item asks the host's confirmation and sends the `logout` invoke.
9. Add a test that the page's actions hold no `logout`.
10. Add a test that a refusal draws the host's words.

## Validation

- `src/resources/agents/main-actions.test.ts`: Sign out sits beside Sign in again, in the last group and out of red.
- `src/resources/agents/main-actions.test.ts`: no Sign out without `logout` or without `config:change`.
- `src/resources/agents/main-actions.test.ts`: the item asks the host's confirmation, sends `x-ahpd/invokeOperation` with `operationId: 'logout'` and the target, and sends nothing on a no.
- `src/resources/agents/main-actions.test.ts`: `agentActions` draws no `logout`, and a refusal goes to `failed` with the host's words.
- `pnpm typecheck` and `pnpm test` pass.

## Resume

Done 2026-12-08. `agentActions` drops `logout`, `agentMenu` returns it as `signOut`, and `agentMenuItems` titles it "Sign out" in the last group. The tests pin the offer, the grant, the confirmation, the invoke, the refusal and the page placement. `pnpm typecheck` and `pnpm test` pass.
