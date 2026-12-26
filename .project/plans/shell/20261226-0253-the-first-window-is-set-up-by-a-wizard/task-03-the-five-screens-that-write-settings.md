---
title: The five screens that write settings
status: done
depends: ["task-02-the-wizard-page-and-its-frame.md"]
layer: "shell"
refs:
  - "[code://src/shell/ui-settings/settings.ts#L94-L213](../../../../src/shell/ui-settings/settings.ts#L94-L213) - `UI_SETTINGS`, `writeUi` and `readUi`"
  - "[code://src/resources/agent-tools/registry.ts#L112-L123](../../../../src/resources/agent-tools/registry.ts#L112-L123) - `toolSettings`, one setting per marked command"
  - "[code://src/resources/sessions/view-settings.ts#L46-L52](../../../../src/resources/sessions/view-settings.ts#L46-L52) - `TOOLS_EXPANDED` and `SESSION_OPENS`"
  - "[code://src/shell/notify/settings.ts#L14-L17](../../../../src/shell/notify/settings.ts#L14-L17) - the toast corner and the sticky time"
  - "[code://src/shell/notify/push.ts](../../../../src/shell/notify/push.ts) - `pushOn` and `pushSupported`, which the push answer waits for"
  - "[code://src/shell/view/layouts.ts](../../../../src/shell/view/layouts.ts) - `MAIN_LAYOUTS`, the answers of the last screen"
  - "[code://src/i18n/locales.ts](../../../../src/i18n/locales.ts) - `LOCALES`, the answers of the first screen"
---

## Objective

Five of the six screens ask Softov's questions and write the settings that own the answers.
Each answer applies as it is made, so the window and the page follow it.

## Files

- `CREATE: src/shell/setup/screens.tsx` - the five screens: words and colours, sessions, agent tools, notifications, the main area.
- `CREATE: src/shell/setup/screens.test.ts` - what each screen writes.
- `UPDATE: src/shell/setup/Setup.tsx` - list the screens in Softov's order.
- `UPDATE: src/i18n/en.json` - each screen's answers and their hints.
- `UPDATE: src/i18n/es.json` - the same block in Spanish.
- `UPDATE: src/i18n/pt.json` - the same block in Portuguese.

## Steps

1. Draw the language answers with `ChoiceCards`, from `LOCALES`, and write `ui.language`.
2. Draw the themes with `Swatches`, from `listThemes`, and the mode with `Segments`, writing `ui.theme` and `ui.themeMode`.
3. Draw the sessions screen with two `Segments`: compact or verbose, and the main area or the sidebar.
4. Write `ui.toolsExpanded` as `collapsed` for compact and `expanded` for verbose.
5. Write `ui.sessionOpens` as `main` or `right`, and open the right sidebar when the answer is the sidebar.
6. Draw the agent tools screen with `ChoiceCards` over the four modes, and write every `ui.agentTools.<command>` to the mode picked.
7. Draw the notifications screen with `Checks` for alerts and push, and `Segments` for the corner.
8. Keep the push answer without asking the browser, and leave the prompt to the first send.
9. Draw the main area screen with `ChoiceCards` over `MAIN_LAYOUTS`, and write `ui.layout` through its command.
10. Read each screen's first value from the setting itself, so a second run starts where the window stands.

## Validation

- `src/shell/setup/screens.test.ts`: each screen writes its own setting.
- The same file: the tools screen writes every mark, and the push answer raises no browser prompt.
- `pnpm typecheck` and `pnpm test` pass.
- By hand: the theme and the language change while the wizard is open.

## Resume
