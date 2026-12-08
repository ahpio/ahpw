---
title: The docs say it
status: done
depends: [task-01-a-waiting-grant-shows-on-page-and-list.md, task-02-each-granted-grant-has-remove.md, task-03-update-and-change-version.md]
layer: "docs"
refs:
  - "[code://docs/subjects/PLUGINS.md](../../../../docs/subjects/PLUGINS.md) - the plugins page and list"
  - "[code://CHANGELOG.md](../../../../CHANGELOG.md) - *Unreleased*"
---

## Objective

The plugins docs say how a person allows and removes a grant and changes a version. The changelog has one line for each.

## Files

- `UPDATE: docs/subjects/PLUGINS.md` - the waiting mark, the notice, Remove, Update, Change version and the grant they need.
- `UPDATE: CHANGELOG.md` - lines under *Unreleased*.

## Steps

1. Add the waiting group and the newer mark to *The list*, and the row menu's new entries.
2. Add the notice, Update and Change version to *The page*.
3. Add a *Permissions* part with Allow and Remove.
4. Add the changelog lines under *Added*.
5. Run `pnpm build`.

## Validation

- `pnpm build` passes.
- The prose lint finds nothing in the lines added.

## Resume

- **Done 2026-12-08:** `PLUGINS.md` has the waiting group, the newer mark, the menu's new entries, the notice, *Versions* and *Permissions*. The changelog has three lines under *Added*.
- **Checked:** `pnpm typecheck`, `pnpm test` (217 files, 1398 tests) and `pnpm build` pass. The prose lint finds only two lines that were there before.
