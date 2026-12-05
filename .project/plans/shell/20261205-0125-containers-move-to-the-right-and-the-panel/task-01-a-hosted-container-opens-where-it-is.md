---
title: A hosted container opens where it is
status: done
depends: []
layer: "shell"
refs:
  - "[code://src/shell/tabs.ts#L12-L20](../../../../src/shell/tabs.ts#L12-L20) - the tabs ahpw saves"
  - "[code://src/shell/commands.ts#L67-L82](../../../../src/shell/commands.ts#L67-L82) - `sidebar.activate`"
---

## Objective

A container's tab is saved once, by scena, and `sidebar.activate` opens a container where it is hosted.

## Files

- `UPDATE: src/shell/tabs.ts:12-20` - `kept` leaves out `container:` keys.
- `UPDATE: src/shell/commands.ts:67-82` - `sidebar.activate` focuses a hosted container.
- `UPDATE: src/shell/tabs.test.ts` - a case for a container's tab.
- `UPDATE: src/shell/containers.test.ts` - a case for a hosted section.

## Steps

1. Make `kept` return false for a key that starts with `container:`.
2. In `sidebar.activate`, read `hostOf(scena, holderOf(section))`.
3. When the host is not the left sidebar, show the host and focus `container:<c>`.

## Validation

- `src/shell/tabs.test.ts` shows a container's tab is not saved.
- `src/shell/containers.test.ts` shows `sidebar.activate` focuses the hosted tab.
- `AHPW_SCENA=/github/scena pnpm test` passes.

## Resume
