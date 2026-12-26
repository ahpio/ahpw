---
title: The subagents are a view beside the session
status: done
depends: []
layer: "ahpw sessions"
refs:
  - "[code://src/resources/sessions/header.ts#L38-L82](../../../../src/resources/sessions/header.ts#L38-L82) - `subagentsOf`, the rows of the view"
  - "[code://src/resources/sessions/SkillsView.tsx](../../../../src/resources/sessions/SkillsView.tsx) - the shape of a view: the head, the empty note, the panel"
  - "[code://src/resources/sessions/index.ts#L382-L393](../../../../src/resources/sessions/index.ts#L382-L393) - `registerSessionTooling`, where the tab is mounted"
  - "[code://src/resources/sessions/active.ts#L17-L24](../../../../src/resources/sessions/active.ts#L17-L24) - `useActiveSession`, the focused session a view follows"
  - "[code://src/resources/sessions/status.ts#L25-L95](../../../../src/resources/sessions/status.ts#L25-L95) - `activityOf` and `ACTIVITY_TONE`, the state of a chat and its colour"
---

## Objective

The right sidebar has a Subagents tab, beside Tools, MCP servers, Plugins and Skills.
It lists the focused session's subagents, each with its state and a click that opens it.
An opened row says what its subagent is doing and how long it has run.

## Files

- `CREATE: src/resources/sessions/SubagentsView.tsx` - the view: the head, a row a subagent, and what an opened row holds.
- `CREATE: src/resources/sessions/subagents.css` - the rows and the detail under an opened one.
- `CREATE: src/resources/sessions/subagents.test.ts` - the rows a catalogue and a set of turns give.
- `UPDATE: src/resources/sessions/header.ts:38-82` - `Subagent` gains the chat's state, so a row draws a dot rather than a word.
- `UPDATE: src/resources/sessions/index.ts:382-393` - register `SessionSubagents` and mount it beside the other four.
- `UPDATE: src/resources/emojis.ts` - the glyph of the tab, which the diamond button already uses.
- `UPDATE: src/i18n/en.json` - the tab, the empty note, the states and the words of a row.
- `UPDATE: src/i18n/es.json` - the same keys.
- `UPDATE: src/i18n/pt.json` - the same keys.

## Steps

1. Add the chat's `Activity` to `Subagent` in `header.ts`, from `activityOf` on the catalogue's status.
2. Keep `running` as it is, since the diamond button counts it.
3. Create `SubagentsView.tsx`, which reads the focused session with `useActiveSession`.
4. Read the session's default chat with `useChannel`, for the turns `subagentsOf` takes.
5. Draw one `ItemRow` a subagent: a `StatusDot` in `ACTIVITY_TONE`, its title, and its chat's own figures.
6. Open a row on a click, and subscribe to that subagent's chat only while it is open.
7. Show the opened row's step now and its working time, from the chat's active turn.
8. Run `ahp.openSession` with the subagent's chat when a person clicks the row's title.
9. Register the component and `mountRight` the tab in `registerSessionTooling`.
10. Add the words of the tab, the empty note and a row to the three locales.

## Validation

- `src/resources/sessions/subagents.test.ts` holds the rows a catalogue gives, the state of each, and a chat with no origin.
- `pnpm -s typecheck`, `pnpm -s test` and `pnpm -s build` pass.
- By hand: a session with subagents shows the tab, and the count matches the diamond button.

## Resume

