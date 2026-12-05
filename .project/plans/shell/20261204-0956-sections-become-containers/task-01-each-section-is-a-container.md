---
title: Each section is a container
status: done
depends: []
layer: "shell, resources"
refs:
  - "[code://src/shell/register-shell.tsx#L94-L132](../../../../src/shell/register-shell.tsx#L94-L132) - `SECTION_SHELL` and `applySidebarShell`"
  - "[code://src/shell/commands.ts#L67-L81](../../../../src/shell/commands.ts#L67-L81) - `sidebar.activate`"
  - "[code://src/shell/surfaces.ts#L12](../../../../src/shell/surfaces.ts#L12) - the left sidebar's defaults"
---

## Objective

Each view of the left sidebar mounts on its section's container surface.
The left sidebar draws the active container, and `sidebar.activate` finds a section's views where they are.

## Files

- `UPDATE: src/shell/surfaces.ts:12` - the left sidebar's layout is `containers`.
- `CREATE: src/shell/containers.ts` - `containerDefaults`, each container's layout state, and `holderOf`, the container that holds a section's views.
- `UPDATE: src/shell/register-shell.tsx:94-132` - `SECTION_SHELL` and `applySidebarShell` give way to `containerDefaults`.
- `UPDATE: src/shell/commands.ts:67-81` - `sidebar.activate` shows `holderOf(section)`.
- `UPDATE: src/resources/folders/index.ts:96-112` - the two views mount on `FOLDERS_SECTION`, with no `when`.
- `UPDATE: src/resources/sessions/index.ts:319-324` - the same for the session list.
- `UPDATE: src/resources/agents/index.ts` - the same.
- `UPDATE: src/resources/automations/index.ts` - the same.
- `UPDATE: src/resources/bots/index.ts` - the same.
- `UPDATE: src/resources/clients/index.ts` - the same.
- `UPDATE: src/resources/computers/index.ts` - the same.
- `UPDATE: src/resources/connectors/index.ts` - the same.
- `UPDATE: src/resources/plugins/index.ts` - the same.
- `UPDATE: src/resources/policies/index.ts` - the same.
- `UPDATE: src/resources/teams/index.ts` - the same.
- `UPDATE: src/resources/tunnels/index.ts` - the same.
- `UPDATE: src/resources/usage/index.ts` - the same.
- `UPDATE: src/resources/users/index.ts` - the same.
- `UPDATE: src/resources/commands/index.ts:195-230` - a plugin section's view mounts on `sectionId(name)`.
- `CREATE: src/shell/containers.test.ts` - tests for `holderOf` and the defaults.

## Steps

1. Set `layout: 'containers'` in the left sidebar's defaults, beside `drops: false`.
2. Write `containerDefaults(surface)`, which gives `{ layout: 'stack', drops: false, visible: true }`.
3. Set the Explorer's `stack.container` from `SECTION_SHELL`, with its title in the chosen language, again on a language change.
4. Apply `containerDefaults` to each section's surface when its view mounts, keeping any saved state.
5. Change each view's mount to `surface: <its section id>`, and remove its `when`.
6. Do the same for a plugin section's view in `registerSections`.
7. Write `holderOf(scena, section)`, which returns the section's surface when it has a view.
8. Make `holderOf` return the container of a view whose `homeOf` is the section otherwise.
9. Make `sidebar.activate` set `section` to `holderOf(section)`, and keep its toggle as it is.
10. Remove `applySidebarShell` and its subscriptions.

## Validation

- `src/shell/containers.test.ts` holds these cases: `holderOf` returns the section itself; after a move of its view, the container that holds it.
- `src/shell/commands.test.ts` still passes, and a new case shows the moved section's holder.
- `pnpm typecheck` and `pnpm test` pass.
- Check by hand: each activity item opens its container, and the Explorer shows its two panes.

## Resume

Done 2026-12-04 against the local scena. `holdContainer` runs when the left sidebar's section changes, in `registerContainers`, not at each mount.
