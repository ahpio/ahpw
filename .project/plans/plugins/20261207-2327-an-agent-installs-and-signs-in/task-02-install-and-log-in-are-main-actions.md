---
title: Install and Log in are main actions
status: done
depends: [task-01-a-progress-frame-is-a-notification.md]
layer: "bridges, resources operations, resources agents"
refs:
  - "[code://src/bridges/operations.ts#L43-L51](../../../../src/bridges/operations.ts#L43-L51) - `rowOperations`, which learns the row's running call"
  - "[code://src/resources/operations/run.ts](../../../../src/resources/operations/run.ts) - `runOperation`, which answers what the host answered"
  - "[code://src/resources/operations/Buttons.tsx](../../../../src/resources/operations/Buttons.tsx) - the head buttons and the danger zone"
  - "[code://src/resources/agents/Page.tsx#L140](../../../../src/resources/agents/Page.tsx#L140) - the standby notice"
  - "[code://src/resources/agents/Explorer.tsx#L112](../../../../src/resources/agents/Explorer.tsx#L112) - the row's menu"
---

## Objective

An agent that offers Install or Log in shows it as a primary button. The button sits on the standby notice, else in the head, and first in the menu. It asks the host's question, is off while the row runs it, and shows only to a person whose grants allow it.

## Files

- `UPDATE: src/bridges/operations.ts:43-51` - `rowOperations` marks the operation the row's `operation` names as `running`.
- `UPDATE: src/bridges/operations.test.ts` - the running case.
- `UPDATE: src/resources/operations/run.ts` - `runOperation` answers the host's answer; `operationItems` takes the ids that lead.
- `UPDATE: src/resources/operations/Buttons.tsx` - `OperationButtons` and `DangerOperations` leave out the ids drawn elsewhere; `MainOperations` draws the leading ones as primary buttons.
- `CREATE: src/resources/agents/main-actions.ts` - `MAIN_ACTIONS`, `agentActions`, `menuOperations`, `settleAnswer` and `runAgentOperation`.
- `CREATE: src/resources/agents/main-actions.css` - the notice's buttons, which wrap on a phone.
- `CREATE: src/resources/agents/main-actions.test.ts` - the split, the grants, the running state, the install answer.
- `UPDATE: src/resources/agents/Page.tsx` - the notice or the head carries the main actions; the danger zone keeps Remove.
- `UPDATE: src/resources/agents/Explorer.tsx` - Install and Log in lead the menu.
- `UPDATE: src/i18n/en.json` - the missing program notice.
- `UPDATE: src/i18n/es.json` - the same key.
- `UPDATE: src/i18n/pt.json` - the same key.

## Steps

1. Make `rowOperations` set `status: 'running'` on the operation whose id the record's `operation` names with `status: 'running'`.
2. Make `runOperation` answer the host's answer, and `undefined` when nothing ran.
3. Give `operationItems` an optional list of leading ids, drawn first and out of the red group.
4. Write `agentActions` to split runnable operations into main (`install`, `login`), code (`loginCode`), plain and danger.
5. Write `settleAnswer` to pass an ended run's `ok` and `output` to `settleProgress`.
6. Write `MainOperations` in `Buttons.tsx`, primary buttons that run through `runOperation` and are off while running.
7. On the agent page, draw the main actions in the standby notice when it shows, else in the head.
8. Leave `loginCode` out of the head and the danger zone; task 03 draws it.
9. Say the program is missing on a standby notice of an agent that offers Install.
10. In the agents list, pass the main ids to `operationItems`.

## Validation

- `src/bridges/operations.test.ts`: a row running `install` makes Install `running`, and only it.
- `src/resources/agents/main-actions.test.ts`: a person without `config:change` gets no main action.
- `src/resources/agents/main-actions.test.ts`: Remove stays danger, and `loginCode` is never a button.
- `src/resources/agents/main-actions.test.ts`: a failed install answer settles its token as failed.
- `src/resources/operations/run.test.ts`: `runOperation` answers the host's answer and asks the host's question first.
- `pnpm typecheck` and `pnpm test` pass.

## Resume

Done 2026-12-07. `settleInstall` became `settleAnswer`, since a sign-in that ends before its link answers `ok` too. `operationItems` also takes how an item runs, so the agents menu runs through `runAgentOperation`. The menu leaves `loginCode` out, which only the page takes.

