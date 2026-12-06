---
title: A skill completion is a link to its file - implemented
date: 2026-12-06
refs:
  - git://a2e520d - the commit that built both tasks, merged into main by ahpw PR #172 (d6d2a99)
  - "[code://src/resources/sessions/host-commands.ts](../../../../src/resources/sessions/host-commands.ts) - `hostCommands` reads both shapes, and `registerHostCommands` attaches a picked skill's link"
  - "[code://src/resources/sessions/Composer.tsx#L280](../../../../src/resources/sessions/Composer.tsx#L280) - the composer passes its `attach` to the registration"
  - https://github.com/ahpio/ahpw/pull/172 - the pull request that shipped it
---

ahpw's `/` list reads a skill that a host answers as a link to its file, in VS Code's resource shape, beside the command shape.
A skill keeps its name, description and hint in the list.
A picked skill writes `/name ` into the box once and attaches its file, so the message carries the link.
Every other command reads and picks as before, and attaches nothing.

## What was built

- [`code://src/resources/sessions/host-commands.ts`](../../../../src/resources/sessions/host-commands.ts) - `HostCommand` has `attachment?: MessageAttachment`. `hostCommands` reads a `resource` item with `displayKind: 'skill'` as `/name` with its label, `_meta.description` and `_meta.argumentHint`. `registerHostCommands` takes the composer's `attach`, writes `${insert.trimEnd()} ` and attaches a command's link when it has one.
- [`code://src/resources/sessions/Composer.tsx#L280`](../../../../src/resources/sessions/Composer.tsx#L280) - the registration gets `COMPOSER_SLOT` and the composer's `attach`, and `attach` is in the effect's dependencies.
- [`code://src/resources/sessions/host-commands.test.ts`](../../../../src/resources/sessions/host-commands.test.ts) - the cases for both shapes and a pick of each.

## Verified

- `host-commands.test.ts` covers a skill resource, a command item, no items, and a pick of each shape; it passes.
- `pnpm typecheck` and `pnpm test` passed on 2026-12-02, and CI passed on PR #172.
- Softov closed the plan on 2026-12-06.

## Departures from the plan

- None in the code.
- The plan waited for ahpd PR #599 as well. ahpw reads both shapes, so it shipped first.
- A host without that PR answers every item in the command shape, which reads as before.
- The checklist item about `plans/index.md` no longer applies: the plans are listed by `plans.mjs`, not by a file kept by hand.

## Left for later

- None.
