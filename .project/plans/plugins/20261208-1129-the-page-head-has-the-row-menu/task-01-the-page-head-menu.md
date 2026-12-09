---
title: The page head menu
status: done
depends: []
layer: "resources agents, i18n"
refs:
  - "[code://src/resources/agents/main-actions.ts](../../../../src/resources/agents/main-actions.ts) - `agentMenu` and `agentMenuItems`, where the shared menu builder goes"
  - "[code://src/resources/agents/Page.tsx#L140-L146](../../../../src/resources/agents/Page.tsx#L140-L146) - the head, where the '⋯' button and its `ContextMenu` go"
  - "[code://src/resources/sessions/SessionHeader.tsx#L199-L202](../../../../src/resources/sessions/SessionHeader.tsx#L199-L202) - the session head's '⋯' button, the pattern to copy"
  - "[code://src/resources/agents/Explorer.tsx](../../../../src/resources/agents/Explorer.tsx) - the row's menu, which calls `agentMenuItems` with `runnableBy`"
  - "[code://src/resources/agents/main-actions.test.ts](../../../../src/resources/agents/main-actions.test.ts) - the node test of the split, the menu and Sign out"
  - "[code://src/resources/agents/Page.dom.test.ts](../../../../src/resources/agents/Page.dom.test.ts) - the jsdom test of the page's buttons"
  - "[code://src/i18n/en.json](../../../../src/i18n/en.json) - the `agents/page` messages"
---

## Objective

The agent page head ends with a '⋯' button that opens the agent's menu under it. The menu holds Sign in again, Sign out and the row menu's plain operations, built by the same function as the row's menu. The page keeps its main sign-in action as a button. Its plain operation buttons move into the menu, and Remove stays in the Settings danger zone. No operation is drawn twice.

## Files

- `UPDATE: src/resources/agents/main-actions.ts` - a shared menu builder, `agentPageMenuItems`, and the page's split.
- `UPDATE: src/resources/agents/Page.tsx` - the '⋯' button and its `ContextMenu`, and the plain buttons that leave the head.
- `UPDATE: src/resources/agents/main-actions.test.ts` - the page menu's items, its order, its grant and its confirmations.
- `UPDATE: src/resources/agents/Page.dom.test.ts` - the head's button, the menu it opens, and nothing drawn twice.
- `UPDATE: src/i18n/en.json` - `agents/page/menu`.
- `UPDATE: src/i18n/es.json` - the same key.
- `UPDATE: src/i18n/pt.json` - the same key.

## Steps

1. Add `agents/page/menu` with "More actions" to English, Spanish and Portuguese.
2. Move the item building of `agentMenuItems` into a `menuItemsOf` that takes an `AgentMenu`.
3. Keep `agentMenuItems` as `menuItemsOf` over `agentMenu`.
4. Add `agentPageMenuItems`, which takes `agentMenu` and drops its main actions and its danger operations.
5. Add a test that the page menu holds the row menu minus the main actions, the danger operations and Open.
6. Add a test that Sign out shows only with `logout` offered and its grant held.
7. Add a test that a page menu item asks and sends through `runAgentOperation`.
8. Import `ContextMenu` and `PickerAction` in `Page.tsx`, and add the menu's state.
9. For a row that sends a `signIn` state, replace the head's `OperationButtons` with `PageActions`.
10. Draw the main action, New session and the '⋯' button in that `PageActions`.
11. Draw the '⋯' button as `variant="tool"` over a `ContextMenu`, with the items from `agentPageMenuItems`.
12. Keep `OperationButtons` for a row that sends no `signIn`, so today's buttons and places stay.
13. Add a jsdom test that opens the head's menu and finds the row's secondary items, once each.

## Validation

- `src/resources/agents/main-actions.test.ts`: the page menu is the row menu without its main actions, Remove and Open, and no title repeats.
- `src/resources/agents/main-actions.test.ts`: no Sign in again without `login`, and no Sign out without `logout` or without `config:change`.
- `src/resources/agents/main-actions.test.ts`: Sign out from the page menu asks the host's confirmation and sends the `logout` invoke.
- `src/resources/agents/Page.dom.test.ts`: the head's '⋯' opens Sign in again, Sign out and Check, and not Log in or Remove.
- `src/resources/agents/Page.dom.test.ts`: Check is not also a head button.
- `pnpm typecheck` and `pnpm test` pass.

## Resume

Done 2026-12-08. `menuItemsOf` now builds both menus from an `AgentMenu`, and `agentPageMenuItems` drops the main actions and the danger operations. `Page.tsx` draws the '⋯' over a `ContextMenu` for a row with a `signIn` state. The plain buttons move into it, and `OperationButtons` stays for a row with no state. The tests pin the items, the grant, the confirmation and the single draw. `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
