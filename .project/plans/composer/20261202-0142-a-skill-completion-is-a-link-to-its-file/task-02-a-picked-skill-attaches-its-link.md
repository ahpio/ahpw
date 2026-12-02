---
title: A picked skill attaches its link
status: done
depends:
  - task-01-a-skill-link-reads-as-a-skill.md
layer: "composer"
refs:
  - "[code://src/resources/sessions/host-commands.ts#L47-L62](../../../../src/resources/sessions/host-commands.ts#L47-L62) - `registerHostCommands`, which this task changes"
  - "[code://src/resources/sessions/Composer.tsx#L218-L221](../../../../src/resources/sessions/Composer.tsx#L218-L221) - the composer's `attach`, passed to the registration"
  - "[code://src/resources/sessions/Composer.tsx#L279-L282](../../../../src/resources/sessions/Composer.tsx#L279-L282) - the registration's effect, which gains `attach`"
---

## Objective

A picked skill writes its text with one trailing space and attaches its link.
A picked command writes its text with one trailing space and attaches nothing.

## Files

- `UPDATE: src/resources/sessions/host-commands.ts:47-62` - `registerHostCommands` takes the composer's `attach`, writes one space and attaches a picked skill's link.
- `UPDATE: src/resources/sessions/Composer.tsx:279-282` - the registration receives `COMPOSER_SLOT` and the composer's `attach`.
- `UPDATE: src/resources/sessions/host-commands.test.ts` - a pick of each shape.

## Steps

1. Add an optional `attach` argument to `registerHostCommands`, after `slot`.
2. Write `${command.insert.trimEnd()} ` in `run`, so one trailing space goes into the box.
3. Call `attach(command.attachment)` when the command has one.
4. Pass `COMPOSER_SLOT` and the composer's `attach` at the call in `Composer.tsx`.
5. Add `attach` to that effect's dependencies.
6. Add a test with a stub `Scena` for a pick of each shape.

## Validation

- `host-commands.test.ts`: a resource skill writes `/name ` and attaches its link; a command shape writes `/compact ` and attaches nothing.
- `pnpm vitest run src/resources/sessions/host-commands.test.ts` passes.
- `pnpm typecheck` passes.

## Resume

Done 2026-12-02. `registerHostCommands` takes the composer's `attach` after `slot`, writes `${command.insert.trimEnd()} `, and attaches a command's link when it has one.
`Composer.tsx` passes `COMPOSER_SLOT` and its `attach` to the registration, and `attach` is in the effect's dependencies.
The pick of each shape is covered in `host-commands.test.ts`, and `pnpm typecheck` and `pnpm test` pass.
