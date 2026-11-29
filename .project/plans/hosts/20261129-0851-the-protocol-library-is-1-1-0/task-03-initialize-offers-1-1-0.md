---
title: Initialize offers 1.1.0
status: done
depends: [task-01-the-dependency-is-1-1-0.md]
layer: "bridges"
refs:
  - "[code://src/bridges/protocol-versions.ts#L1-L22](../../../../src/bridges/protocol-versions.ts#L1-L22) - the comment that says why ahpw rewrites the offer"
  - "[code://src/bridges/protocol-versions.ts#L30-L36](../../../../src/bridges/protocol-versions.ts#L30-L36) - `OFFERED_PROTOCOL_VERSIONS`"
  - "[code://src/bridges/protocol-versions.test.ts#L31-L33](../../../../src/bridges/protocol-versions.test.ts#L31-L33) - the test of the order"
  - npm://@microsoft/agent-host-protocol@1.1.0 - `PROTOCOL_VERSION` is `1.1.0`; `SUPPORTED_PROTOCOL_VERSIONS` is `1.0.0`, `0.9.0`
  - https://github.com/microsoft/vscode/blob/1.148.0/src/vs/platform/agentHost/common/state/protocol/version/registry.ts - VS Code 1.148's host supports `^1.0.0` and `0.9.0`, and picks the highest version offered
---

## Objective

Every `initialize` offers `1.1.0`, `1.0.0`, `0.10.0` and `0.9.0`, in that order.
A 1.1.0 host and a VS Code 1.148 host answer `1.1.0`; a VS Code 1.141 host still answers `0.10.0`.

## Files

- `UPDATE: src/bridges/protocol-versions.ts:30-36` - the list starts with `PROTOCOL_VERSION` when the supported list does not hold it.
- `UPDATE: src/bridges/protocol-versions.ts:1-22` - the comment says why `PROTOCOL_VERSION` is added, and what VS Code 1.148's host answers.
- `UPDATE: src/bridges/protocol-versions.test.ts:31-33` - the expected order gains `1.1.0` first.
- `UPDATE: CHANGELOG.md` - a line under *Unreleased*, *Changed*.

## Steps

1. Import `PROTOCOL_VERSION` from `@microsoft/agent-host-protocol` in `protocol-versions.ts`.
2. Put `PROTOCOL_VERSION` first in `OFFERED_PROTOCOL_VERSIONS` when `SUPPORTED_PROTOCOL_VERSIONS` does not hold it.
3. Keep `0.10.0` after `1.0.0`, as today.
4. Add a sentence to the module comment: the library's supported list leaves out its own `PROTOCOL_VERSION`.
5. Say in the module comment that VS Code 1.148 answers the highest `^1.0.0` offered, and `0.10.0` serves only 1.141.
6. Change the test title and its expected list to `1.1.0`, `1.0.0`, `0.10.0`, `0.9.0`.
7. Add the changelog line.

## Validation

- `protocol-versions.test.ts`: the offer is `['1.1.0', '1.0.0', '0.10.0', '0.9.0']`, with no duplicate.
- `pnpm test` passes.
- By hand: against ahpd 0.16 and VS Code 1.148, the status bar reads `AHP 1.1.0`.
- By hand: against VS Code 1.141, it reads `AHP 0.10.0`.

## Resume

Done. `OFFERED_PROTOCOL_VERSIONS` starts with `PROTOCOL_VERSION` when `SUPPORTED_PROTOCOL_VERSIONS` does not hold it, so the offer is `1.1.0`, `1.0.0`, `0.10.0`, `0.9.0` with no duplicate. The module comment says the supported list leaves out its own `PROTOCOL_VERSION`, and that VS Code 1.148 answers the highest `^1.0.0` offered. `0.10.0` serves only 1.141. The test title and expected order changed, and the changelog gained a line. `pnpm typecheck` and `pnpm test` pass. The by-hand checks against ahpd 0.16 and VS Code hosts were not run: no live host is reachable from this worktree.
