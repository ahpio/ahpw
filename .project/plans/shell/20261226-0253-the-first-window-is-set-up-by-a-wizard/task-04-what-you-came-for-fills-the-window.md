---
title: What you came for fills the window
status: done
depends: ["task-02-the-wizard-page-and-its-frame.md"]
layer: "shell"
refs:
  - "[briefs/a-wizard-builds-the-window-from-what-a-person-chooses.md](../../../briefs/a-wizard-builds-the-window-from-what-a-person-chooses.md) - the draft table of answers to sections"
  - "[code://src/shell/register-shell.tsx#L235-L332](../../../../src/shell/register-shell.tsx#L235-L332) - the activity items, by key"
  - "[code://src/resources/sessions/index.ts#L355-L395](../../../../src/resources/sessions/index.ts#L355-L395) - the right sidebar views of a session"
  - "[code://src/shell/dock/nav.ts#L36-L98](../../../../src/shell/dock/nav.ts#L36-L98) - how an item is moved, and where the rail keeps its lists"
---

## Objective

The second screen asks what a person came for, and each answer shows its sections and its views at once.
A section nobody picked stays hidden, and the palette still reaches it.

## Files

- `CREATE: src/shell/setup/aims.ts` - the answers, and the sections and views each turns on.
- `CREATE: src/shell/setup/aims.test.ts` - the mapping, and what an empty pick leaves.
- `UPDATE: src/shell/setup/screens.tsx` - the screen that draws the answers.
- `UPDATE: src/i18n/en.json` - the answers and their hints.
- `UPDATE: src/i18n/es.json` - the same block in Spanish.
- `UPDATE: src/i18n/pt.json` - the same block in Portuguese.

## Steps

1. Write `AIMS`, one entry per answer, each with its activity item keys and its right sidebar view keys.
2. Take the brief's table as the first content of `AIMS`, with sessions as the answer picked by default.
3. Draw the answers with `ChoiceCards` in its many mode, numbered, with a hint under each.
4. On every change, write `rail.hidden` with the keys no picked answer names.
5. Order the shown items as `AIMS` names them, so the first answer's sections lead the bar.
6. Show the Manage gear whatever the answer is.
7. Close the views no answer names, and leave the others as they are.
8. Hide nothing while the answer is empty, so an empty bar never greets a person.

## Validation

- `src/shell/setup/aims.test.ts`: each answer names only mounted keys; an empty pick hides nothing; the gear is never hidden.
- `pnpm typecheck` and `pnpm test` pass.
- By hand: ticking an answer shows its items in the bar while the wizard is open.

## Resume
