---
title: The docs say it
status: todo
depends: [task-01-one-sign-in-action-by-state.md, task-02-verify-opens-its-page.md, task-03-a-chat-error-opens-the-page.md, task-04-the-page-redraws-after-a-login.md]
layer: "docs"
refs:
  - "[code://docs/subjects/AGENTS.md](../../../../docs/subjects/AGENTS.md) - the agent page's doc"
  - "[code://CHANGELOG.md](../../../../CHANGELOG.md) - the unreleased list"
---

## Objective

The agents doc says which sign-in action the page shows in each state, where "Sign in again" is, and what "Open verification page" does. The changelog lists the change.

## Files

- `UPDATE: docs/subjects/AGENTS.md` - the sign-in states, Sign in again, the verification page.
- `UPDATE: CHANGELOG.md` - entries under Unreleased.

## Steps

1. Add the sign-in states to *Install and sign in* in `AGENTS.md`.
2. Say where "Sign in again" is, and what a chat error offers.
3. Add the changelog entries.

## Validation

- `pnpm docs:build` passes.

## Resume
