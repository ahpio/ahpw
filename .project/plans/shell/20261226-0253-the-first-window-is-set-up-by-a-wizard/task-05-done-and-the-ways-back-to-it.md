---
title: Done, and the ways back to the wizard
status: done
depends: ["task-03-the-five-screens-that-write-settings.md", "task-04-what-you-came-for-fills-the-window.md"]
layer: "shell"
refs:
  - "[code://src/shell/arrange.ts#L88-L98](../../../../src/shell/arrange.ts#L88-L98) - `resetInterface`, which loads the page again"
  - "[code://src/ui/display/DetailList.tsx](../../../../src/ui/display/DetailList.tsx) - the summary's rows"
  - "[code://src/resources/sessions/index.ts](../../../../src/resources/sessions/index.ts) - `ahp.showSessions` and `ahp.newSession`, what the end opens"
  - "[code://docs/use/INTERFACE.md](../../../../docs/use/INTERFACE.md) - where the window's settings are written for a reader"
---

## Objective

The last screen says what was set and where each is changed.
Finishing marks the setup done, opens the sessions explorer and a new session, and closes the wizard.
*Reset the interface* ends at the wizard, so a person can start over.

## Files

- `UPDATE: src/shell/setup/screens.tsx` - the Done screen and its summary.
- `UPDATE: src/shell/setup/setup.ts` - finish: mark, open the sessions explorer and the New session page, close the tab.
- `UPDATE: src/shell/arrange.ts:88-98` - the interface reset clears the setup mark before it loads the page again.
- `UPDATE: src/i18n/en.json` - the Done screen, and the words of the reset that now names the wizard.
- `UPDATE: src/i18n/es.json` - the same block in Spanish.
- `UPDATE: src/i18n/pt.json` - the same block in Portuguese.
- `UPDATE: docs/use/INTERFACE.md` - a section on the setup: when it runs, and how to run it again.
- `UPDATE: CHANGELOG.md` - one line under Added.

## Steps

1. Draw the summary with `DetailList`, one row per answer: the question, the value, and where to change it.
2. Name *Customize layout*, the settings window and `ahp.setup` in that list.
3. On finish, call `markSetUp`, run `ahp.showSessions`, open the New session page, and close the wizard tab.
4. Make `resetInterface` remove the setup mark with the other keys, so the next load opens the wizard.
5. Say in the reset's words that the window starts from the setup again.
6. Write the docs section, with a shot of the first screen.
7. Add the CHANGELOG line under Added.

## Validation

- `src/shell/setup/setup.test.ts`: finishing writes the mark; the reset clears it.
- `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- By hand: finish on a clean browser, then reload and compare the window with the one left behind.

## Resume
