---
title: The docs say it
status: done
depends: [task-01-a-sign-out-in-the-menu.md]
layer: "docs"
refs:
  - "[code://docs/subjects/AGENTS.md](../../../../docs/subjects/AGENTS.md) - the agent page's doc"
  - "[code://CHANGELOG.md](../../../../CHANGELOG.md) - the unreleased list"
---

## Objective

The agents doc says where Sign out is and when it shows. The changelog lists the change under Unreleased.

## Files

- `UPDATE: docs/subjects/AGENTS.md` - Sign out beside Sign in again, its grant, its confirmation and its state.
- `UPDATE: CHANGELOG.md` - an entry under Unreleased, Added.

## Steps

1. Say in *One sign-in action at a time* that Sign out is beside Sign in again and what it needs.
2. Say that Sign out asks the host's confirmation and that the page shows Log in after it.
3. Add the changelog entry.

## Validation

- `pnpm docs:build` passes.

## Resume

Done 2026-12-08. *One sign-in action at a time* names Sign out, its grant and the page after it. The changelog has its entry under Unreleased, Added. `pnpm docs:build` passes.
