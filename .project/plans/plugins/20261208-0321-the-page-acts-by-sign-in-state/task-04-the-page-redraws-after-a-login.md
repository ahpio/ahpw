---
title: The page redraws after a login
status: done
depends: [task-01-one-sign-in-action-by-state.md]
layer: "resources agents"
refs:
  - "[code://src/bridges/data.ts#L776-L779](../../../../src/bridges/data.ts#L776-L779) - a root action publishes the host's agents"
  - "[code://src/resources/agents/Page.tsx](../../../../src/resources/agents/Page.tsx) - reads the agents with `useStore` and the row with `useChannel`"
  - "[code://src/resources/sessions/Explorer.test.ts](../../../../src/resources/sessions/Explorer.test.ts) - the jsdom pattern"
---

## Objective

A test pins that the agent page redraws from `root/agentsChanged` and from a row change. That covers its models, its account, its state, its alerts and its sign-in action. What the test finds missing is fixed.

## Files

- `CREATE: src/resources/agents/Page.dom.test.ts` - the page in jsdom, fed by the store.
- `UPDATE: src/resources/agents/Page.tsx` - only if the test finds a stale value.

## Steps

1. Render `AgentPage` in jsdom with a store that holds the host's agents and the agents channel.
2. Write the agents list again, as `publishHost` does on `root/agentsChanged`, with models.
3. Check that the Models tab counts them.
4. Write the row again with `signIn: 'ready'`, a new state and no alert, and check the page.
5. Fix in `Page.tsx` any value that does not follow.

## Validation

- `src/resources/agents/Page.dom.test.ts`: a new agents list shows its models with no remount.
- `src/resources/agents/Page.dom.test.ts`: a row moving from `required` to `ready` takes Log in away and shows the new state.
- `src/resources/agents/Page.dom.test.ts`: each state's head shows its one sign-in button.
- `pnpm typecheck` and `pnpm test` pass.

## Resume

Done 2026-12-08. The page already followed both writes, so `Page.tsx` is unchanged. The test mocks `useChannel` to read the store, as the host's frames write it. With the state ignored, two of its four cases fail. "Models 0" after a login was the host's gap, which ahpd's #712 closed.
