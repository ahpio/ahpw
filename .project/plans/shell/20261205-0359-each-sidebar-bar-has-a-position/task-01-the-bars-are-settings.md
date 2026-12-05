---
title: The bars are settings
status: done
depends: []
layer: "shell, i18n"
refs:
  - "[code://src/shell/ui-settings/settings.ts](../../../../src/shell/ui-settings/settings.ts) - the UI settings"
---

## Objective

Four UI settings and the bars' menu rows set each sidebar's bar.

## Files

- `CREATE: src/shell/bars.ts` - the bar's state helpers and its menu rows.
- `UPDATE: src/shell/ui-settings/settings.ts` - the four settings.
- `UPDATE: src/resources/host/sections.ts` - the settings in the Layout section.
- `UPDATE: src/shell/register-shell.tsx` - registers the rows.
- `UPDATE: src/i18n/en.json` - the strings.
- `UPDATE: src/i18n/es.json` - the strings in Spanish.
- `UPDATE: src/i18n/pt.json` - the strings in Portuguese.
- `CREATE: src/shell/bars.test.ts` - tests for the rows and the settings.

## Steps

1. Write the helpers that read and set a bar's position and labels.
2. Register a row per other position and a labels row in each bar's menu.
3. Add the four settings, each read from and written to the layout state.
4. Add the strings in the three languages.

## Validation

- `src/shell/bars.test.ts` covers the rows and the settings.
- `AHPW_SCENA=/github/scena pnpm test` passes.

## Resume

Done 2026-12-05 against the local scena.
