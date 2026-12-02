---
title: A skill link reads as a skill in the list
status: done
depends: []
layer: "composer"
refs:
  - "[code://src/resources/sessions/host-commands.ts#L10-L41](../../../../src/resources/sessions/host-commands.ts#L10-L41) - `HostCommand` and `hostCommands`, which this task changes"
  - "[code://src/resources/sessions/host-commands.test.ts](../../../../src/resources/sessions/host-commands.test.ts) - the cases for both shapes"
---

## Objective

`hostCommands` reads a skill answered as a `resource` with `displayKind: 'skill'` into a `/name` command with its description, hint and attachment.
An item in the command shape reads as today.

## Files

- `UPDATE: src/resources/sessions/host-commands.ts:10-41` - `HostCommand` gains the skill's attachment; `hostCommands` reads the resource shape.
- `UPDATE: src/resources/sessions/host-commands.test.ts` - a resource skill beside command items.

## Steps

1. Import `MessageAttachment` from `@microsoft/agent-host-protocol` in `host-commands.ts`.
2. Add `attachment?: MessageAttachment` to `HostCommand`, for the skill's file.
3. Read an item whose attachment is a `resource` with `displayKind: 'skill'`.
4. Take its label from `attachment.label`, and its detail and hint from `attachment._meta`.
5. Keep the attachment as answered on the command, and read every other item as today.
6. Add the cases to `host-commands.test.ts`.

## Validation

- `host-commands.test.ts`: a skill resource keeps `/name`, its description, its hint and its attachment.
- `host-commands.test.ts`: a command item reads as today, and no items answers none.
- `pnpm vitest run src/resources/sessions/host-commands.test.ts` passes.
- `pnpm typecheck` passes.

## Resume

Done 2026-12-02. `HostCommand` has `attachment?: MessageAttachment`, and `hostCommands` reads a `resource` item with `displayKind: 'skill'` as `/name` with the attachment's label, `_meta.description` and `_meta.argumentHint`.
The cases for both shapes are in `host-commands.test.ts`, and they pass.
`pnpm typecheck` passes.
