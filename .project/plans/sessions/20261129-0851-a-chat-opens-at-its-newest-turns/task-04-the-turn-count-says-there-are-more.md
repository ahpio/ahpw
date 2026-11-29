---
title: The turn count says there are more
status: todo
depends: [task-01-a-chat-subscribe-names-a-view.md]
layer: "sessions"
refs:
  - "[code://src/resources/sessions/facts.tsx#L142](../../../../src/resources/sessions/facts.tsx#L142) - the count with `+`, the pattern"
  - "[code://src/resources/sessions/Summary.tsx#L40](../../../../src/resources/sessions/Summary.tsx#L40) - `Summary` and its props"
  - "[code://src/resources/sessions/Summary.tsx#L60](../../../../src/resources/sessions/Summary.tsx#L60) - the Turns figure"
---

## Objective

The summary's Turns figure reads `20+` while the chat has older turns not loaded, as the details' count already does.

## Files

- `UPDATE: src/resources/sessions/Summary.tsx:40-60` - `Summary` takes `more: boolean`, and the Turns figure adds `+` when it is true.
- `UPDATE: src/resources/sessions/HeaderInfo.tsx` - passes `more`, which it already computes from `turnsNextCursor`.

## Steps

1. Add `more?: boolean` to the props of `Summary`.
2. Add `+` to the Turns value when `more` is true, as `facts.tsx` does.
3. Pass `more` from each caller of `Summary` that holds the chat state.

## Validation

- `pnpm typecheck` and `pnpm test` pass.
- By hand: a chat of more than 20 turns shows `20+` in the summary.
- With every older page in, the summary shows the total with no `+`.

## Resume
