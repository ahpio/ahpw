---
title: Sign out in the menu - implemented
date: 2026-12-09
refs:
  - git://d95295f - the merge of PR 188, which ships it
  - "[code://src/resources/agents/main-actions.ts](../../../../src/resources/agents/main-actions.ts) - `LOGOUT_ACTION`, `AgentMenu.signOut` and the menu item"
  - "[code://src/resources/agents/main-actions.test.ts](../../../../src/resources/agents/main-actions.test.ts) - the offer, the grant, the confirmation, the invoke, the refusal and the placement"
  - "[code://docs/subjects/AGENTS.md](../../../../docs/subjects/AGENTS.md) - where Sign out is and when it shows"
---

An agent that is signed in offers Sign out in its row's menu, beside Sign in again and in the same group. It shows only when the row offers `logout` and the person's grants allow it. It asks the host's confirmation first and sends the `logout` invoke. A refusal shows the host's words. The agent's page never draws it as a main action or in the danger zone.

## What was built

- [`code://src/resources/agents/main-actions.ts`](../../../../src/resources/agents/main-actions.ts) - `LOGOUT_ACTION`, `logout` kept out of `main`, `plain` and `danger`, and `AgentMenu.signOut`. The menu item is titled `agents/signIn/signOut`, sits in the last group, stays out of red, and runs through `runAgentOperation`.
- [`code://src/i18n/en.json`](../../../../src/i18n/en.json), [`code://src/i18n/es.json`](../../../../src/i18n/es.json) and [`code://src/i18n/pt.json`](../../../../src/i18n/pt.json) - `agents/signIn/signOut`.
- [`code://docs/subjects/AGENTS.md`](../../../../docs/subjects/AGENTS.md) and `CHANGELOG.md` say where Sign out is, its grant, its confirmation and the page after it.

## Verified

- `main-actions.test.ts` pins the offer, the grant, the confirmation, the invoke, the refusal and the page placement.
- `pnpm typecheck` and `pnpm test` pass, and `pnpm docs:build` passes.
- PR #188 merged with its `check` CI passing on 2026-12-08.
- Accepted as built by Softov on 2026-12-09.

## Departures from the plan

- None.

## Left for later

- None.
