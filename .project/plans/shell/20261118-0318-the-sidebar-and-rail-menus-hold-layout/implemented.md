---
title: The sidebar and activity bar menus hold the layout rows - implemented
date: 2026-12-06
refs:
  - git://23fa72a - the commit that built steps 2 to 8 of task 01
  - git://f264d17 - main with ahpw on `@softov/scena` 0.10.3, after ahpw PR #178
  - "[code://src/shell/commands.ts#L137](../../../../src/shell/commands.ts#L137) - `sidebar.hideLeft`, in the pane, surface and rail menus"
  - "[code://src/shell/commands.ts#L180](../../../../src/shell/commands.ts#L180) - `view.hideActivityBar`, in the rail menu"
  - "[code://src/shell/register-shell.tsx#L305](../../../../src/shell/register-shell.tsx#L305) - `manage:nav`, with `hideable: false`"
---

The menus that scena added to a stack's background and to the activity bar hold ahpw's layout rows.
A person hides the left sidebar from the menu of the left sidebar, a pane or the activity bar.
The activity bar's menu also hides the activity bar.
The Manage gear has no tick in the activity bar's menu and never hides, so the layout menu and the settings stay reachable.

## What was built

- [`code://src/shell/commands.ts#L137`](../../../../src/shell/commands.ts#L137) - `sidebar.hideLeft` in `pane:context`, `surface:context` and `rail:context`, shown while the left sidebar is visible, and in `surface:context` only on the left sidebar.
- [`code://src/shell/commands.ts#L180`](../../../../src/shell/commands.ts#L180) - `view.hideActivityBar` in `rail:context`.
- [`code://src/shell/register-shell.tsx#L305`](../../../../src/shell/register-shell.tsx#L305) - `manage:nav` with `hideable: false`.
- `shell/commands/hideLeft` and `shell/commands/hideActivityBar` in English, Spanish and Portuguese.
- [`code://src/shell/commands.test.ts`](../../../../src/shell/commands.test.ts) - each command hides its surface and shows in its slots.

## Verified

- `pnpm typecheck` and `pnpm test` pass, on the local scena first and on `@softov/scena` 0.10.3 from npm since ahpw PR #178.
- Softov checked the menus in ahpw on 2026-12-04, as the plan's *Final verification checklist* lists them.

## Departures from the plan

- Step 1 waited for the scena release instead of landing with the other steps. The menus shipped in scena 0.10.0, and ahpw moved to it with the containers work in ahpw PR #176.

## Left for later

- None.
