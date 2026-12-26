---
title: The card counts the running subagents
status: done
depends: []
layer: "ahpw sessions"
refs:
  - "[code://src/resources/sessions/Card.tsx#L56-L78](../../../../src/resources/sessions/Card.tsx#L56-L78) - the card's facts, built from the summary alone"
  - "[code://src/resources/sessions/header.ts#L14-L23](../../../../src/resources/sessions/header.ts#L14-L23) - `subagentChats` and `chatRunning`, which read a catalogue alone"
---

## Objective

The card a session's row shows under the pointer says how many subagents it holds, and how many still run.
The card asks the host nothing, as it does today.

## Files

- `UPDATE: src/resources/sessions/Card.tsx:56-78` - a fact for the subagents, from `summary.chats`.
- `UPDATE: src/resources/sessions/card.test.ts` - the count a catalogue gives.
- `UPDATE: src/i18n/en.json` - the label and the count.
- `UPDATE: src/i18n/es.json` - the same keys.
- `UPDATE: src/i18n/pt.json` - the same keys.

## Steps

1. Read `summary.chats` in `SessionCard` with `subagentChats`.
2. Count the ones `chatRunning` says are at work.
3. Add the fact after Changes, with the diamond glyph, and leave it out when the catalogue holds none.
4. Say `3 of 5 running` when any runs, and the total alone when none does.
5. Add the words to the three locales.

## Validation

- `src/resources/sessions/card.test.ts` covers a catalogue with none, with some, and with every one at rest.
- `pnpm -s typecheck`, `pnpm -s test` and `pnpm -s build` pass.

## Resume

