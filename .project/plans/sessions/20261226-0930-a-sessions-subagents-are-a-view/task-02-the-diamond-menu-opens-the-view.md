---
title: The diamond menu opens the view, and says each state in its colour
status: todo
depends: ["task-01-the-subagents-are-a-view-beside-the-session.md"]
layer: "ahpw sessions"
refs:
  - "[code://src/resources/sessions/SessionHeader.tsx#L115-L120](../../../../src/resources/sessions/SessionHeader.tsx#L115-L120) - `subagentMenu`, which gains its first item"
  - "[code://src/resources/sessions/status.ts#L83-L95](../../../../src/resources/sessions/status.ts#L83-L95) - `ACTIVITY_TONE`, the colour of a state"
---

## Objective

The diamond button's menu opens with Open agent activity, which shows the Subagents tab.
Each row below it carries its state as a coloured dot, in place of the word `running`.

## Files

- `UPDATE: src/resources/sessions/SessionHeader.tsx:115-120` - the first item, and a dot a row.
- `UPDATE: src/i18n/en.json` - the words of the first item.
- `UPDATE: src/i18n/es.json` - the same key.
- `UPDATE: src/i18n/pt.json` - the same key.

## Steps

1. Add the first item of `subagentMenu`, which runs `ahp.view.session:subagents` and closes the menu.
2. Put a separator after it, so the subagents keep their own group.
3. Give each row an `icon` from the dot of its state, in the tone `ACTIVITY_TONE` names.
4. Remove the `running` description, since the dot says it.
5. Add the words of the first item to the three locales.

## Validation

- `pnpm -s typecheck`, `pnpm -s test` and `pnpm -s build` pass.
- By hand: the menu opens the tab, and a running subagent's dot is the colour the sessions list uses.

## Resume

