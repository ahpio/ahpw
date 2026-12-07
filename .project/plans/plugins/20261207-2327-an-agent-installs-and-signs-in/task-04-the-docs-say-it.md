---
title: The docs say it
status: done
depends: [task-01-a-progress-frame-is-a-notification.md, task-02-install-and-log-in-are-main-actions.md, task-03-the-page-signs-in-with-a-link-and-code.md]
layer: "docs"
refs:
  - "[code://docs/subjects/AGENTS.md](../../../../docs/subjects/AGENTS.md) - the agent page's doc"
  - "[code://CHANGELOG.md](../../../../CHANGELOG.md) - the unreleased list"
---

## Objective

The agents doc says where Install and Log in are, what the notification shows, and how the sign-in works. The changelog lists the change.

## Files

- `UPDATE: docs/subjects/AGENTS.md` - Install, Log in, the progress notification and the sign-in.
- `UPDATE: CHANGELOG.md` - one Added entry under Unreleased.

## Steps

1. Add an *Install and sign in* section to `AGENTS.md` after *The page*.
2. Say that Remove stays in Settings.
3. Add the changelog entry.

## Validation

- `pnpm docs:build` passes.

## Resume

Done 2026-12-07. `pnpm docs:build` passes.

