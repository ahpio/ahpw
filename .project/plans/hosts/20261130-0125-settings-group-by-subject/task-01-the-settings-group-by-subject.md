---
title: The settings group by subject
status: done
depends: []
layer: "resources/host"
refs:
  - "[code://src/resources/host/sections.ts](../../../../src/resources/host/sections.ts) - the groups and sections to replace"
  - "[code://src/resources/host/sections.test.ts](../../../../src/resources/host/sections.test.ts) - the tests to update"
---

## Objective

The Host tab draws twelve subject groups, from General to Plugins, with the sections and keys the mockup shows.
The Interface tab draws General, Sessions, Files, Bots and Tools, and every key of both tabs has a section.

## Files

- `UPDATE: src/resources/host/sections.ts` - replace `HOST`, `DAEMON`, `VSCODE` and `UI` with one list of subject groups per tab, each group with its sections.
- `UPDATE: src/resources/host/sections.test.ts` - test the groups, the 88 keys, the Interface keys, and that no key is named twice.
- `UPDATE: src/i18n/en.json` - the group and section titles under `host.settings.groups`, `host.settings.sections` and `host.settings.ui.sections`; remove the titles no section uses.
- `UPDATE: src/i18n/es.json` - the same keys in Spanish.
- `UPDATE: src/i18n/pt.json` - the same keys in Portuguese.
- `UPDATE: CHANGELOG.md` - one Changed line.

## Steps

1. Copy the groups, sections and keys from `HOST` and `UI` in `.scratch/mockups/settings-groups.html` into `sections.ts`.
2. Keep `http` in the Listener section beside `httpApi`.
3. Keep the Interface Actions section on `DOCK_KEYS` and the Tools section on `toolSettings()`.
4. Give each group and section an id, and its title the key `host/settings/groups/<id>` or `host/settings/sections/<id>`.
5. Keep the Plugins group last on the Host tab, with one section per `plugins.<id>` key, as today.
6. Write the titles in en, es and pt, and remove the old titles no section uses.
7. Put the 88 keys of the test daemon in `sections.test.ts`, and test that each one is in exactly one section.
8. Add the CHANGELOG line.

## Validation

- `src/resources/host/sections.test.ts`:
  - The Host groups are the twelve subjects, in the mockup's order.
  - Each of the 88 keys is in exactly one section.
  - Every Interface key from `uiSettings()` is in exactly one section.
  - A plugin key gets a section of its own, titled by its id.
  - The view puts a key that no section names in *Other*.
- Run `pnpm typecheck` and `pnpm test`. Expect both to pass.
- On a test daemon, compare both tabs with the mockup at 1280 and 760, light and dark.

## Resume

Done on 2026-11-30. `pnpm typecheck` and the suite pass, 1206 tests. On a test daemon at ahpd 7f6fe14c8, neither tab has an *Other* group.
Both trees match the mockup at 1280 and 760, light and dark.

