---
title: The page head has the row menu - implemented
date: 2026-12-09
refs:
  - git://eaa2b2b - the merge of PR 189, which ships it
  - "[code://src/resources/agents/main-actions.ts](../../../../src/resources/agents/main-actions.ts) - `menuItemsOf` and `agentPageMenuItems`"
  - "[code://src/resources/agents/Page.tsx](../../../../src/resources/agents/Page.tsx) - the '⋯' button and its `ContextMenu`"
  - "[code://src/resources/agents/main-actions.test.ts](../../../../src/resources/agents/main-actions.test.ts) - the page menu's items, order, grant and confirmations"
  - "[code://src/resources/agents/Page.dom.test.ts](../../../../src/resources/agents/Page.dom.test.ts) - the head's button, the menu it opens, and nothing drawn twice"
  - "[code://docs/subjects/AGENTS.md](../../../../docs/subjects/AGENTS.md) - the page's menu and the buttons it replaces"
---

An agent's page head ends with a '⋯' button that opens the same menu as the agent's row. The menu holds Sign in again, Sign out and the row menu's rest. It never holds Open, because the page is already open, and it shows only what the person may run. The main sign-in action stays a button, the plain head buttons move into the menu, and no operation is drawn twice. A row with no sign-in state keeps today's head and gets no menu.

## What was built

- [`code://src/resources/agents/main-actions.ts`](../../../../src/resources/agents/main-actions.ts) - `menuItemsOf` builds both menus from an `AgentMenu`, and `agentPageMenuItems` drops the main actions and the danger operations.
- [`code://src/resources/agents/Page.tsx`](../../../../src/resources/agents/Page.tsx) - the `variant="tool"` '⋯' over a `ContextMenu`, fed by `agentPageMenuItems` for a row with a `signIn` state. `OperationButtons` stays for a row with no state.
- [`code://src/i18n/en.json`](../../../../src/i18n/en.json), [`code://src/i18n/es.json`](../../../../src/i18n/es.json) and [`code://src/i18n/pt.json`](../../../../src/i18n/pt.json) - `agents/page/menu`.
- [`code://docs/subjects/AGENTS.md`](../../../../docs/subjects/AGENTS.md) and `CHANGELOG.md` say where the menu is and what it holds.

## Verified

- `main-actions.test.ts` pins the page menu's items, order, grant and confirmations.
- `Page.dom.test.ts` opens the head's menu and finds the secondary items once each.
- `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- PR #189 merged with its `check` CI passing on 2026-12-09.
- Accepted as built by Softov on 2026-12-09.

## Departures from the plan

- None.

## Left for later

- None.
