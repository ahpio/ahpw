---
title: The page head has the row menu
domain: plugins
status: built
priority: medium
created: 2026-12-08
revalidated: 2026-12-08
requires:
  - plans/plugins/20261208-0929-a-sign-out-in-the-menu/plan.md
refs:
  - git://d95295f139bb0f878b3293db1020dd265915edeb - the commit of ahpw this plan was read at
  - "[code://src/resources/agents/main-actions.ts](../../../../src/resources/agents/main-actions.ts) - `agentMenu` and `agentMenuItems`, which split a row's operations into its page's actions and its menu"
  - "[code://src/resources/agents/Page.tsx#L140-L146](../../../../src/resources/agents/Page.tsx#L140-L146) - the head, which draws the main actions and every plain operation as buttons"
  - "[code://src/resources/agents/Explorer.tsx#L111-L137](../../../../src/resources/agents/Explorer.tsx#L111-L137) - the row's menu, built from `runnableBy(rowOperations(listed, record), mine)`"
  - "[code://src/resources/sessions/SessionHeader.tsx#L199-L202](../../../../src/resources/sessions/SessionHeader.tsx#L199-L202) - the session head's '⋯', a `variant=\"tool\"` button over a `ContextMenu`"
  - "[code://src/resources/plugins/ListedPluginPage.tsx#L118-L132](../../../../src/resources/plugins/ListedPluginPage.tsx#L118-L132) - a page head that opens a `ContextMenu` under its button"
  - "[code://src/resources/agents/main-actions.test.ts](../../../../src/resources/agents/main-actions.test.ts) - the node test of the split, the menu and Sign out"
  - "[code://src/resources/agents/Page.dom.test.ts](../../../../src/resources/agents/Page.dom.test.ts) - the jsdom test of the page's buttons"
  - "[code://src/bridges/own-grants.ts#L88-L92](../../../../src/bridges/own-grants.ts#L88-L92) - `runnableBy`, which drops an operation the person may not run"
  - "[code://src/i18n/en.json](../../../../src/i18n/en.json) - `agents/signIn/again` and `agents/signIn/signOut`"
  - "[code://src/ui/layout/Page.tsx#L17](../../../../src/ui/layout/Page.tsx#L17) - `PageActions`, the row the page's head buttons sit in"
---

## Goal

An agent's page ends its head with a '⋯' button that opens the same menu as the agent's row in the list. The menu holds **Sign in again**, **Sign out** and the row menu's rest. A person signs in again or out without going back to the list. It never holds **Open**, because the page is already open, and it shows only what the person may run. The page keeps one main sign-in action, as a button, and no operation is drawn twice on the page.

## Reconnaissance

The files read and the patterns to reuse are the `refs` in the frontmatter, each with its note.

### Searches performed

- `rg "agentMenuItems|agentMenu" src` - the row's menu comes from `main-actions.ts`; the page does not use it.
- `rg "hasPopup" src` - a page head opens a menu with `ContextMenu`, as the session head and a listed plugin's head do.
- `rg "⋯|EMOJIcon.more" src` - `EMOJIcon.more` is the '⋯' the session head draws.
- `rg "OperationButtons" src/resources/agents` - the page draws every plain operation as a head button.
- `rg "DangerOperations" src/resources/agents` - the page draws its danger operations in the Settings tab's zone.
- `rg "agents/signIn" src/i18n` - Sign in again and Sign out are already translated in en, es and pt.

### Runtime path

```
row.operations -> runnableBy(grants) -> agentPageMenuItems -> agentMenu -> ContextMenu under the head's '⋯'
  -> Sign in again | Sign out | a plain operation -> runAgentOperation -> askBefore -> invokeOperation
```

### Gaps

- `Page.tsx` has no menu of its own; Sign in again and Sign out are only in the list row's menu.
- `agentMenuItems` has no way to leave out the main actions, which the page draws as buttons.
- No command, string or test names the page's menu.

## Answers

| What | Source | Task |
| --- | --- | --- |
| The agent page head ends with a '⋯' button that opens the agent's menu | Softov, 2026-12-08: "'⋯' menu on the page head" | 01 |
| The page's menu comes from the same builder as the row's menu, so the two never differ | Softov, 2026-12-08: "'⋯' menu on the page head" | 01 |
| It holds Sign in again, Sign out and the row menu's rest, and never Open, because the page is already open | Softov, 2026-12-08 | 01 |
| It shows only the operations `runnableBy` keeps, and asks the same confirmations | Softov, 2026-12-08 | 01 |
| The main sign-in action stays a button, and the menu holds only the secondary actions | Softov, 2026-12-08 | 01 |
| The page's plain operation buttons move into the menu, because the menu now holds them | (defaulted: they would otherwise appear twice in the head) | 01 |
| Remove stays in the Settings danger zone and the page menu leaves it out | (defaulted: the danger zone is the page's place for a destructive operation, and the answer allows no removal outside the head) | 01 |
| The button is a `variant="tool"` button over a `ContextMenu`, as the session head's '⋯' | (defaulted: reuse the page-head menu ahpw already has) | 01 |
| The button's title is translated in en, es and pt | (defaulted: every string ahpw draws is translated) | 01 |
| An older host with no operations list, or no `signIn`, keeps today's head and gets no '⋯' | (defaulted: the row menu also falls back to ahpw's own actions there, and plan plugins/20261208-0321 keeps today's places for a host with no `signIn`) | 01 |

## Proposed architecture

- **Data flow** - `runnableBy` drops every operation the person may not run. `agentMenu` splits the rest into main, Sign in again, Sign out and the rest. `agentPageMenuItems` drops the main actions and the danger operations, then the shared menu builder titles and groups the items.
- **Event flow** - a pick asks the host's question through `runAgentOperation`, as the row's menu does, and the host publishes the changed row.
- **State flow** - no new state. The open menu holds its position and items, as the session head's does.
- **Layer responsibilities** - resources agents: the page menu, the head button and the tests. i18n: the button's title.
- **Source-of-truth files** - [`code://src/resources/agents/main-actions.ts`](../../../../src/resources/agents/main-actions.ts) and [`code://src/resources/agents/Page.tsx`](../../../../src/resources/agents/Page.tsx).

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - the-page-head-menu](task-01-the-page-head-menu.md) | done | - |
| [02 - the-docs-say-it](task-02-the-docs-say-it.md) | done | 01 |

## Risks and tradeoffs

- Pause, Disable and Check leave the head for the menu, so they take one more click. The answer puts the row menu's rest there, and the head keeps its main action and New session.
- Remove is in the row's menu and not in the page's, because the Settings danger zone already draws it with the host's note.
- A host that lists no operations keeps its mode buttons in the head. A host that sends no `signIn` keeps its Log in and Open verification page buttons, as today. Neither gets the menu.

## Resume state

- **Done so far:** tasks 01 and 02, 2026-12-08. `pnpm typecheck`, `pnpm test` and `pnpm build` pass. Accepted as built by Softov on 2026-12-09.
- **Next action:** none. The plan is built.
- **Open questions:** none.
- **Watch out for:** keep Remove in the Settings danger zone, and keep today's head for a row that sends no `signIn`.

## Final verification checklist

- [x] `pnpm typecheck` passes.
- [x] `pnpm test` passes.
- [x] `pnpm build` passes.
- [x] The tests pin the page menu's items, the grant on Sign out, and that no operation is drawn twice.
- [x] `scripts/lint-prose.mjs` passes on this plan's folder, or each finding is kept on purpose.
- [ ] Softov sees the '⋯' menu in a page head on a host with the matching ahpd change.
