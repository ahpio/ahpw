---
title: The dependency is 1.1.0
status: todo
depends: []
layer: "deps"
refs:
  - "[code://package.json#L92](../../../../package.json#L92) - the specifier that moves to `^1.1.0`"
  - "[code://pnpm-lock.yaml#L105-L107](../../../../pnpm-lock.yaml#L105-L107) - ahpw's resolution, 1.0.0 today"
  - npm://@microsoft/agent-host-protocol@1.1.0 - the release
---

## Objective

ahpw depends on `@microsoft/agent-host-protocol` `^1.1.0`, and the lockfile resolves one copy, 1.1.0, for ahpw and for `@ahpd/sdk`.
`pnpm typecheck` and `pnpm test` pass against it.

## Files

- `UPDATE: package.json:92` - `"@microsoft/agent-host-protocol": "^1.1.0"`; it is `^1.0.0` now.
- `UPDATE: pnpm-lock.yaml` - one `@microsoft/agent-host-protocol@1.1.0` entry; the 1.0.0 entry goes.
- `UPDATE: CHANGELOG.md` - a line under *Unreleased*, *Changed*.

## Steps

1. Run `pnpm install`, so `node_modules` matches the lockfile before the change.
2. Set the specifier in `package.json` to `^1.1.0`.
3. Run `pnpm install`.
4. Check that `pnpm-lock.yaml` has no `@microsoft/agent-host-protocol@1.0.0` entry.
5. Run `pnpm typecheck`, and fix each error the 1.1.0 types raise.
6. Run `pnpm test`, and fix each failure other than the two that tasks 02 and 03 own.
7. Add the changelog line: ahpw builds on AHP 1.1.0, one copy shared with `@ahpd/sdk`.

## Validation

- `pnpm why @microsoft/agent-host-protocol` lists 1.1.0 only.
- `pnpm typecheck` passes.
- `pnpm test` passes, except `protocol-versions.test.ts` cases that task 03 changes.

## Resume
