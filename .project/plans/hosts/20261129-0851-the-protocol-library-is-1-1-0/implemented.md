---
title: The protocol library is 1.1.0 - implemented
date: 2026-11-29
refs:
  - git://5ec08fe
  - "[code://package.json#L92](../../../../package.json#L92)"
  - "[code://src/bridges/protocol-versions.ts#L31-L39](../../../../src/bridges/protocol-versions.ts#L31-L39)"
  - "[code://src/resources/sessions/pending.ts](../../../../src/resources/sessions/pending.ts)"
  - "[code://src/resources/sessions/Composer.tsx#L163-L164](../../../../src/resources/sessions/Composer.tsx#L163-L164)"
---

ahpw now builds on `@microsoft/agent-host-protocol` 1.1.0 with one copy in the lockfile. It offers 1.1.0 first in every `initialize`, and shows a steering message once in the composer's queue.

## What was built

- [`code://package.json#L92`](../../../../package.json#L92) - the specifier `^1.1.0`, with one 1.1.0 entry in the lockfile shared with `@ahpd/sdk`.
- [`code://src/bridges/protocol-versions.ts#L31-L39`](../../../../src/bridges/protocol-versions.ts#L31-L39) - `OFFERED_PROTOCOL_VERSIONS` starts with `PROTOCOL_VERSION`, so the offer is `1.1.0`, `1.0.0`, `0.10.0`, `0.9.0`.
- [`code://src/resources/sessions/pending.ts`](../../../../src/resources/sessions/pending.ts) - `pendingOf(queued, steering)`, the split of a 1.0.0 or a 1.1.0 chat state.
- [`code://src/resources/sessions/Composer.tsx#L163-L164`](../../../../src/resources/sessions/Composer.tsx#L163-L164) - the composer calls `pendingOf`, so a steering entry draws once and counts once.
- [`code://src/resources/canvases/canvases.ts#L27-L30`](../../../../src/resources/canvases/canvases.ts#L27-L30) - the cast widened for the removed `url` field.

## Verified

- `pnpm typecheck` and `pnpm test` pass: 194 test files, 1183 tests.
- `pending.test.ts` covers the 1.0.0 state, the 1.1.0 state and an entry with no `kind`.
- `protocol-versions.test.ts` pins the offer as `1.1.0`, `1.0.0`, `0.10.0`, `0.9.0`.
- `pnpm why @microsoft/agent-host-protocol` reports 1.1.0 only.
- The by-hand checks were not run: no live host was reachable from this worktree.

## Departures from the plan

- `canvasUriOf` widened its cast to `CanvasState & { uri?: string; url?: string }` because 1.1.0 removed `CanvasState.url`. The read of `uri` before `url` is unchanged, so *Answers* "the canvas code stays as it is" still holds in behaviour.

## Left for later

- None.
