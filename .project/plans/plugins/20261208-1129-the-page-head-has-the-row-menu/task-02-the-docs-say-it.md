---
title: The docs say it
status: done
depends: [task-01-the-page-head-menu.md]
layer: "docs"
refs:
  - "[code://docs/subjects/AGENTS.md](../../../../docs/subjects/AGENTS.md) - the agent page's doc"
  - "[code://CHANGELOG.md](../../../../CHANGELOG.md) - the unreleased list"
---

## Objective

The agents doc says where the page's menu is and what it holds. The changelog lists the change under Unreleased.

## Files

- `UPDATE: docs/subjects/AGENTS.md` - the page head's '⋯', its items and the buttons it replaces.
- `UPDATE: CHANGELOG.md` - an entry under Unreleased, Added.

## Steps

1. Say in *The page* that the head ends with a '⋯' menu.
2. Say in *One sign-in action at a time* that the page's menu holds Sign in again and Sign out.
3. Say that the plain operations moved from the head to the menu, and that Remove stays in Settings.
4. Add the changelog entry under Unreleased, Added.

## Validation

- `pnpm docs:build` passes.

## Resume

Done 2026-12-08.
*The page* names the head's '⋯' menu.
*Install and sign in* says the page menu leaves the main actions to its buttons.
*One sign-in action at a time* says Sign in again and Sign out are in both menus.
It also says the page's menu holds the former head buttons.
The changelog has its entry under Unreleased, Added.
