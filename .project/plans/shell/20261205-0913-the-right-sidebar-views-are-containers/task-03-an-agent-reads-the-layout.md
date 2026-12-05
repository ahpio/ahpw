---
title: An agent reads the layout
status: done
depends: []
layer: "ahpw agent-tools"
refs:
  - "[code://src/resources/agent-tools/tools.ts](../../../../src/resources/agent-tools/tools.ts) - the tools this browser announces"
---

## Objective

The client tool `getLayout` returns scena's layout state and the mounts open on each surface.

## Files

- `UPDATE: src/resources/agent-tools/tools.ts` - `getLayout` in `TOOLS`, and `layoutNow`.
- `UPDATE: src/resources/agent-tools/agent-tools.test.ts` - a test of `getLayout` and of the announcement.

## Steps

1. Add `getLayout` to `TOOLS` with `readOnlyHint`.
2. Return the layout and each surface's mounts from `runTool`.

## Validation

- `AHPW_SCENA=/github/scena pnpm test` passes.

## Resume

Done 2026-12-05.
