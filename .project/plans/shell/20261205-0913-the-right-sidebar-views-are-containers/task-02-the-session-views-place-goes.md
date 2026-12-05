---
title: The session views place goes
status: done
depends:
  - task-01-each-right-view-is-a-container.md
layer: "ahpw shell, settings, i18n"
refs:
  - "[code://src/shell/ui-settings/settings.ts](../../../../src/shell/ui-settings/settings.ts) - `placeSetting`, `ui.sessionViewsPlace`"
  - "[code://src/resources/host/sections.ts](../../../../src/resources/host/sections.ts) - the Layout section lists the setting"
---

## Objective

The setting `ui.sessionViewsPlace` and the code that places views by it are removed.

## Files

- `UPDATE: src/shell/right-sidebar.ts` - remove `Placing`, `placing`, `SESSION_VIEWS`, `VIEWS_PLACES`, `besideSession`, `openBeside` and `move`.
- `UPDATE: src/shell/ui-settings/settings.ts` - remove `placeSetting` and `ui.sessionViewsPlace`.
- `UPDATE: src/shell/ui-settings/settings.test.ts` - remove the setting's tests.
- `UPDATE: src/resources/host/sections.ts` - remove the setting from the Layout section.
- `UPDATE: src/resources/sessions/index.ts` - remove `placed: SESSION_VIEWS` from each `mountRight`.
- `UPDATE: src/i18n/en.json` - remove the setting's strings.
- `UPDATE: src/i18n/es.json` - remove the setting's strings.
- `UPDATE: src/i18n/pt.json` - remove the setting's strings.
- `UPDATE: src/shell/right-sidebar.test.ts` - remove the tests of `besideSession` and of the setting.

## Steps

1. Remove the setting from the settings, the Layout section and the three locales.
2. Remove the placing code from `right-sidebar.ts` and its callers.
3. Remove the tests of the removed code.

## Validation

- `AHPW_SCENA=/github/scena pnpm test` passes.
- `grep -rn sessionViewsPlace src` prints nothing.

## Resume

Done 2026-12-05.
