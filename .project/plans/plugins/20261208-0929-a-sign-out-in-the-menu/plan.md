---
title: Sign out in the menu
domain: plugins
status: active
priority: medium
created: 2026-12-08
revalidated: 2026-12-08
requires:
  - plans/plugins/20261208-0321-the-page-acts-by-sign-in-state/plan.md
refs:
  - git://fff3f2412f8bd59c7ce97373becef8c913229b45 - the commit of ahpw this plan was read at
  - file:///github/ahpd/packages/agent-acp/src/initialize.ts - the ACP `auth.logout` capability that the matching ahpd change reads
  - "[code://src/resources/agents/main-actions.ts](../../../../src/resources/agents/main-actions.ts) - `agentActions`, `agentMenu` and `agentMenuItems`, which split a row's operations into the page's actions and the menu"
  - "[code://src/resources/agents/Explorer.tsx#L111-L137](../../../../src/resources/agents/Explorer.tsx#L111-L137) - the row's menu, built from `runnableBy(rowOperations(listed, record), mine)`"
  - "[code://src/bridges/operations.ts#L103-L147](../../../../src/bridges/operations.ts#L103-L147) - `invokeOperation`, `askBefore`, `askFirst` and `sayRefused`, the invoke and the refusal in the host's words"
  - "[code://src/bridges/own-grants.ts#L61-L68](../../../../src/bridges/own-grants.ts#L61-L68) - `runnableBy`, which drops an operation the person may not run"
  - "[code://src/resources/operations/run.ts#L50-L102](../../../../src/resources/operations/run.ts#L50-L102) - `runOperation` and `operationItems`"
  - "[code://src/resources/agents/main-actions.test.ts](../../../../src/resources/agents/main-actions.test.ts) - the node test of the split and the menu"
  - "[code://src/i18n/en.json](../../../../src/i18n/en.json) - the `agents/signIn` messages, beside `again`"
---

## Goal

An agent that is signed in offers **Sign out** in its row's menu in the agents list, in the same group as **Sign in again**. A person may sign out only when the row offers `logout` and their grants allow it. Sign out asks the host's confirmation first, then runs the operation. A refusal shows the host's words. Sign out is never a main action on the agent's page and never in the danger zone, and the page's one-sign-in-action rule holds after it. A host that does not offer `logout` shows nothing new.

## Reconnaissance

The files read and the patterns to reuse are the `refs` in the frontmatter, each with its note.

The matching ahpd change is not in the ahpd checkout this plan reads. Its wire comes from Softov's answer of 2026-12-08. On `x-ahpd-agents://` it adds a `logout` operation. The operation has the label "Sign out", a `confirmation` and the grant `config:change`. A row offers it only while the agent supports ACP logout and its `signIn` is `ready` or `verify`.

### Searches performed

- `rg "logout" src` - nothing; ahpw draws no sign-out action today.
- `rg "agentMenuItems|agentMenu|agentActions" src` - the row's menu and the page's actions come from `main-actions.ts`.
- `rg "runnableBy" src/resources/agents` - `Explorer.tsx` and `Page.tsx` filter a record's operations by the person's grants before they draw them.
- `rg "sayRefused|askBefore" src` - `runOperation` asks the host's confirmation and says a refusal in the host's words.
- `rg "signIn" src/bridges/agents.ts` - `AgentRow.signIn` is `required`, `verify` or `ready`.

### Runtime path

```
row.operations with logout -> runnableBy(grants) -> agentMenu (signOut) -> agentMenuItems ("Sign out", last group)
  -> runAgentOperation -> runOperation -> askBefore (the host's confirmation) -> invokeOperation x-ahpd/invokeOperation logout
  -> answer -> the host publishes the row -> signIn: required -> the page shows Log in
  -> refusal -> sayRefused -> the host's words in an alert
```

### Gaps

- `agentActions` has no `logout` rule, and a `confirmation` operation falls into the danger zone.
- `agentMenu` and `agentMenuItems` have no place for a second sign-in action.
- No message names Sign out in any locale.
- No test pins the menu item, its grant, the confirmation, the invoke or the page placement.

## Answers

| What | Source | Task |
| --- | --- | --- |
| Sign out sits in the agents list row's menu, next to Sign in again, in the same group | Softov, 2026-12-08: "Sign out in the menu" | 01 |
| It shows only when the row's operations hold `logout` and the person's grants allow it, as `runnableBy` says | Softov, 2026-12-08, the wire of the matching ahpd change | 01 |
| It asks the host's `confirmation` first, then sends `x-ahpd/invokeOperation { channel: "x-ahpd-agents://", operationId: "logout", target: { id } }` | Softov, 2026-12-08 | 01 |
| A refusal shows the host's words | Softov, 2026-12-08 | 01 |
| On success the host sets the row's `signIn` to `required`, so the page shows Log in | Softov, 2026-12-08, the wire of the matching ahpd change | 01 |
| `logout` is never a main action on the page and never in the danger zone | Softov, 2026-12-08 | 01 |
| With a host that does not offer `logout`, nothing changes | Softov, 2026-12-08 | 01 |
| The menu's title is translated in every locale ahpw ships: en, es and pt | Softov, 2026-12-08 | 01 |
| The menu titles it Sign out, as it titles `login` Sign in again, rather than the host's label | (defaulted: the same shape as Sign in again) | 01 |

## Proposed architecture

- **Data flow** - `runnableBy` drops a `logout` the person may not run. `agentMenu` takes the offered `logout` out of the page's actions and names it `signOut`. `agentMenuItems` puts it after Sign in again in the last group, with its translated title, and sends it through `runAgentOperation`.
- **Event flow** - `runOperation` asks the host's confirmation, sends the invoke and says a refusal. The host publishes the changed row and any `logout` alert; the page and the list redraw from the channel.
- **State flow** - no new state. The sign-in state stays the row's.
- **Layer responsibilities** - resources agents: the split, the menu's order and its title. i18n: the three messages. bridges operations: the existing ask, invoke and refusal, unchanged.
- **Source-of-truth files** - [`code://src/resources/agents/main-actions.ts`](../../../../src/resources/agents/main-actions.ts).

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - a-sign-out-in-the-menu](task-01-a-sign-out-in-the-menu.md) | done | - |
| [02 - the-docs-say-it](task-02-the-docs-say-it.md) | done | 01 |

## Risks and tradeoffs

- The menu item uses ahpw's translation while the host's confirmation and refusal use the host's label. A host that labels the operation differently still reads Sign out in the menu, as Sign in again reads today.
- A host that offers `logout` with no `confirmation` gets the generic question. The agreed wire gives it one.

## Resume state

- **Done so far:** tasks 01 and 02, 2026-12-08.
- **Next action:** Softov's review of the branch on a host with the matching ahpd change.
- **Open questions:** none.
- **Watch out for:** keep `logout` out of both page placements, and keep its menu item out of red by treating it as a leading operation.

## Final verification checklist

- [ ] `pnpm typecheck` passes.
- [ ] `pnpm test` passes.
- [ ] `pnpm build` passes.
- [ ] The tests pin the offer, the grant, the confirmation, the invoke and the page placement.
- [ ] `scripts/lint-prose.mjs` passes on this plan's folder.
